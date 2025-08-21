import { Server, Socket } from "socket.io";
import { PlayerLogicService } from "../services/PlayerLogicService";
import { GridService } from "../services/GridService";
import { ResourceLogicService } from "../services/ResourceLogicService";
import { ResourceManager } from "../services/ResourceManager";

export function registerServerGameSocketEvents(io: Server): void {
  // Map socket.id to playerId
  const socketPlayerMap: Map<string, number> = new Map();

  // Initialize server services with const, following dependency order
  const gridWidth = 800;
  const gridHeight = 600;
  const gridSize = 32;

  const gridService = new GridService(gridWidth, gridHeight, gridSize);
  const resourceLogicService = new ResourceLogicService(gridSize);
  // PlayerLogicService now only depends on GridService and ResourceLogicService
  const playerLogicService = new PlayerLogicService(gridService, resourceLogicService);
  const resourceManager = new ResourceManager(
    resourceLogicService,
    gridService,
    playerLogicService, // PlayerLogicService is used here, but doesn't depend on ResourceManager in its constructor
    {
      spawnInterval: 4000,
      maxResourcesOnMap: 8,
    }
  );

  // These variables need to be 'let' because their values change
  let gameStarted = false;
  let isGamePaused = false;
  let resourceSpawnLoopStarted = false;
  let resourceSpawnInterval: NodeJS.Timeout | null = null;
  let gameStateInterval: NodeJS.Timeout | null = null;

  io.on("connection", (socket: Socket) => {
    console.log("WS connected:", socket.id);

    socket.on("game_start", (data) => {
      console.log("game_start received:", data);

      try {
        const playerId =
          typeof data?.playerId === "number" ? data.playerId : Date.now() + Math.random();
        socketPlayerMap.set(socket.id, playerId);

        const newPlayer = playerLogicService.addPlayer(data?.characterType || "Wizard", playerId);
        io.emit("player_created", { player: newPlayer });

        io.emit("game_started", {
          by: socket.id,
          characterType: data?.characterType || "Wizard",
          gameState: playerLogicService.getGameState(),
          ts: Date.now(),
        });

        gameStarted = true;
        console.log("[Server] Game started, total players:", playerLogicService.getPlayerCount());
        emitResourceState();

        // Start resource spawning loop only after game started
        if (!resourceSpawnLoopStarted) {
          resourceSpawnInterval = setInterval(() => {
            if (isGamePaused) return;
            const activeResources = resourceLogicService.getActiveResources();
            if (activeResources.length < 8) {
              resourceManager.update(); // ResourceManager handles spawning new resources
              io.emit("resources_updated", {
                resources: resourceLogicService.getActiveResources(),
              });
            }
          }, 4000);
          resourceSpawnLoopStarted = true;
        }

        if (!gameStateInterval) {
          gameStateInterval = setInterval(() => {
            if (isGamePaused) return;
            io.emit("game_state_updated", { gameState: playerLogicService.getGameState() });
          }, 1000 / 60); // Broadcast state 60 times per second
        }
      } catch (error) {
        console.error("Error in game_start handler:", error);
        const errorMessage =
          typeof error === "object" && error !== null && "message" in error
            ? (error as { message?: string }).message
            : String(error);
        socket.emit("game_start_error", { error: errorMessage });
      }
    });
    // Handler for game_pause event
    socket.on("game_pause", () => {
      if (!gameStarted || isGamePaused) return;
      console.log("game_pause received from:", socket.id);
      isGamePaused = true;
      io.emit("game_paused_ack", { by: socket.id, ts: Date.now() });
      console.log("Game paused.");
    });

    //Handler for game_resume event
    socket.on("game_resume", () => {
      if (!gameStarted || !isGamePaused) return;
      console.log("game_resume received from:", socket.id);
      isGamePaused = false;
      io.emit("game_resumed_ack", { by: socket.id, ts: Date.now() });
      console.log("Game resumed.");
    });

    // Emits the current state of resources to all clients
    function emitResourceState() {
      if (resourceLogicService && typeof resourceLogicService.getActiveResources === "function") {
        io.emit("resources_updated", { resources: resourceLogicService.getActiveResources() });
      }
    }

    socket.on("player_input", (data) => {
      if (!gameStarted || isGamePaused) return;

      const mappedPlayerId = socketPlayerMap.get(socket.id);
      const { direction, isMoving } = data;
      console.log(`[Server] Player input: ${mappedPlayerId} -> ${direction}, moving: ${isMoving}`);

      // Process movement using PlayerLogicService. It now handles resource collection internally.
      const updatedPlayer =
        mappedPlayerId !== undefined
          ? playerLogicService.processPlayerMovement(mappedPlayerId, direction, isMoving)
          : null;

      if (updatedPlayer) {
        // Broadcast successful move to all clients
        io.emit("player_moved", {
          playerId: updatedPlayer.id,
          newPosition: updatedPlayer.gridPosition,
          direction,
          gameState: playerLogicService.getGameState(), // Send updated game state
          timestamp: Date.now(),
        });
        // Emit updated resource state to all clients (reflects collected resources)
        emitResourceState();
      } else {
        // Optionally, send move rejection to the specific client
        socket.emit("move_rejected", {
          playerId: mappedPlayerId,
          direction,
          reason: "Invalid move",
        });
      }
    });

    socket.on("disconnect", () => {
      console.log("WS disconnected:", socket.id);

      // Remove player on disconnect
      const mappedPlayerId = socketPlayerMap.get(socket.id);
      if (mappedPlayerId !== undefined) {
        playerLogicService.removePlayer(mappedPlayerId);
        socketPlayerMap.delete(socket.id);
      }
    });

    // Handle game_stopped event from client
    socket.on("game_stopped", (data) => {
      console.log("game_stopped received from:", data);
      // Stop the game loop if running
      if (gameStateInterval) {
        clearInterval(gameStateInterval);
        gameStateInterval = null;
      }
      gameStarted = false;
      isGamePaused = false;
      // Clear resource spawn interval
      if (resourceSpawnInterval) {
        clearInterval(resourceSpawnInterval);
        resourceSpawnInterval = null;
        resourceSpawnLoopStarted = false;
      }
      // Clear server-side state (players/resources)
      if (playerLogicService && typeof playerLogicService.clear === "function") {
        playerLogicService.clear();
      }
      if (resourceLogicService && typeof resourceLogicService.cleanup === "function") {
        resourceLogicService.cleanup();
      }
      io.emit("game_stopped_ack", { by: socket.id, ts: Date.now() });
      console.log("Game loop stopped and all services cleared.");
    });
  });
}
