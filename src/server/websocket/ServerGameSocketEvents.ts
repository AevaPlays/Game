// src/server/websocket/ServerGameSocketEvents.ts

import { Server, Socket } from "socket.io";
import { PlayerLogicService } from "../services/PlayerLogicService";
import { GridService } from "../services/GridService";
import { ResourceLogicService } from "../services/ResourceLogicService";
import { ResourceManager } from "../services/ResourceManager";
import { GameRoom } from "../types/GameRoom";
import { AVAILABLE_CHARACTERS, CharacterType } from "../../shared/types/PlayerTypes";
import { LeaderboardLogicService } from "../services/LeaderboardLogicService";

// The constant for the game duration (2 minutes in milliseconds)
const GAME_DURATION = 2 * 60 * 1000;

export function registerServerGameSocketEvents(io: Server): void {
  const rooms = new Map<string, GameRoom>();

  // Helper to generate a unique room code
  const generateRoomCode = (): string => {
    let code;
    do {
      code = Math.random().toString(36).substring(2, 7).toUpperCase();
    } while (rooms.has(code));
    return code;
  };

  io.on("connection", (socket: Socket) => {
    console.log("WS connected:", socket.id);

    socket.on(
      "join_game",
      (data: { mode: "host" | "join"; roomCode?: string; characterType: CharacterType }) => {
        const { mode, characterType } = data;
        let { roomCode } = data;

        // Validate the character type on the server as a security measure
        if (!AVAILABLE_CHARACTERS.includes(characterType)) {
          return socket.emit("join_error", { message: "Invalid character selected." });
        }

        if (mode === "host") {
          roomCode = generateRoomCode();
          const gridService = new GridService(800, 600, 32);
          const resourceLogicService = new ResourceLogicService(32);
          const playerLogicService = new PlayerLogicService(gridService, resourceLogicService);
          const resourceManager = new ResourceManager(resourceLogicService, gridService, {
            spawnInterval: 2000,
            maxResourcesOnMap: 8,
            mushroomExpirationTime: 10000, // 10 seconds
          });
          const leaderboardLogicService = new LeaderboardLogicService();

          rooms.set(roomCode, {
            playerLogicService,
            resourceLogicService,
            resourceManager,
            leaderboardLogicService,
            gameStateInterval: null,
            resourceSpawnInterval: null,
            gameEndTimer: null,
            gameStarted: false,
            resourceSpawnLoopStarted: false,
            socketPlayerMap: new Map(),
            isWin: false,
            proceededFromLobby: false,
          });
          console.log(`[Server] New room created: ${roomCode}`);
          socket.emit("room_created", { roomCode });

          // Add a listener for the game_win event from the PlayerLogicService
          playerLogicService.on("game_win", (payload) => {
            const room = rooms.get(roomCode!);
            if (room && !room.isWin) {
              room.isWin = true;
              // Clear game loops
              if (room.gameStateInterval) {
                clearInterval(room.gameStateInterval);
                room.gameStateInterval = null;
              }
              if (room.resourceSpawnInterval) {
                clearInterval(room.resourceSpawnInterval);
                room.resourceSpawnInterval = null;
              }
              // Clear the game end timer
              if (room.gameEndTimer) {
                clearTimeout(room.gameEndTimer);
                room.gameEndTimer = null;
              }
              // Broadcast the win event to all clients
              io.to(roomCode!).emit("game_win", payload);
              console.log(`[Server] Game ended in room ${roomCode}. Winner: ${payload.winnerId}`);
            }
          });
        }

        if (!roomCode || !rooms.has(roomCode)) {
          return socket.emit("join_error", { message: "Room not found." });
        }

        const room = rooms.get(roomCode)!;
        if (room.playerLogicService.getPlayerCount() >= 4) {
          return socket.emit("join_error", { message: "Room is full." });
        }

        // Check if the game has already proceeded from lobby
        if (room.proceededFromLobby) {
          return socket.emit("join_error", {
            message: "Cannot join: Game has already started.",
          });
        }

        // Check if character is already taken
        const existingPlayers = room.playerLogicService.getPlayers();
        const isCharacterTaken = existingPlayers.some(
          (player) => player.charactername === characterType
        );
        if (isCharacterTaken) {
          return socket.emit("join_error", {
            message: "Character already taken. Please select a different character.",
          });
        }

        socket.join(roomCode);
        // Store room and player info on the socket for easy access
        socket.data.roomCode = roomCode;
        const playerId = Date.now() + Math.random();
        room.socketPlayerMap.set(socket.id, playerId);
        socket.data.playerId = playerId;

        // Send the player their ID
        socket.emit("player_id", { playerId });

        const newPlayer = room.playerLogicService.addPlayer(characterType, playerId);
        // Notify others in the room about the new player
        socket.to(roomCode).emit("player_joined", { player: newPlayer });
        // Send the full list of current players to everyone in the room
        const players = room.playerLogicService.getPlayers();
        console.log(
          "[Server] Emitting lobby_state with players:",
          JSON.stringify(players, null, 2)
        );
        io.to(roomCode).emit("lobby_state", { players: players });

        console.log(`[Server] Player ${playerId} joined room ${roomCode}`);
      }
    );

    socket.on("proceed_to_game", (data: { roomCode: string }) => {
      const { roomCode } = data;
      const room = rooms.get(roomCode);
      if (!room) return;

      console.log(`[Server] Proceeding to game in room ${roomCode}`);

      // Mark that the game has proceeded from lobby
      room.proceededFromLobby = true;

      // Broadcast proceed_to_game to all players in the room
      io.to(roomCode).emit("proceeded_to_game");
    });

    socket.on("get_room_info", (data: { roomCode: string }) => {
      const { roomCode } = data;
      const room = rooms.get(roomCode);

      if (!room) {
        return socket.emit("room_info_error", { message: "Room not found." });
      }

      const players = room.playerLogicService.getPlayers();
      const takenCharacters = players.map((player) => player.charactername);

      socket.emit("room_info", {
        roomCode,
        takenCharacters,
        playerCount: players.length,
        maxPlayers: 4,
      });
    });

    socket.on("game_start", (data: { roomCode: string }) => {
      const { roomCode } = data;
      const room = rooms.get(roomCode);
      if (!room || room.isWin) return;

      const { playerLogicService, resourceLogicService, resourceManager } = room;
      room.gameStarted = true;

      // Clear any existing timer and set a new one
      if (room.gameEndTimer) {
        clearTimeout(room.gameEndTimer);
      }
      room.gameEndTimer = setTimeout(() => {
        console.log(`[Server] Game timer ended for room ${roomCode}. Checking for winner...`);
        playerLogicService.checkTimeUpWinner();
      }, GAME_DURATION);

      // Send game notification about who started the game
      const actorPlayer = room.playerLogicService
        .getPlayers()
        .find((p) => p.id === socket.data.playerId);
      if (actorPlayer) {
        io.to(roomCode).emit("gameNotification", {
          message: `${actorPlayer.charactername} has started the game.`,
        });
      }

      io.to(roomCode).emit("game_started", {
        gameState: playerLogicService.getGameState(),
        ts: Date.now(),
        actor: socket.data.playerId,
      });

      // Start game loops for this room
      if (!room.resourceSpawnLoopStarted) {
        room.resourceSpawnInterval = setInterval(() => {
          const isGamePaused = playerLogicService.getIsGamePaused();
          if (isGamePaused) return;
          if (resourceLogicService.getActiveResources().length < 8) {
            resourceManager.update(isGamePaused);
            io.to(roomCode).emit("resources_updated", {
              resources: resourceLogicService.getActiveResources(),
            });
          }
        }, 4000);
        room.resourceSpawnLoopStarted = true;
      }

      if (!room.gameStateInterval) {
        room.gameStateInterval = setInterval(() => {
          if (playerLogicService.getIsGamePaused()) return;
          io.to(roomCode).emit("game_state_updated", {
            gameState: playerLogicService.getGameState(),
          });
        }, 1000 / 60);
      }
    });

    // Handler for game_pause event
    socket.on("game_pause", () => {
      const roomCode = socket.data.roomCode;
      const room = rooms.get(roomCode);
      const playerId = socket.data.playerId;
      if (room && playerId && !room.isWin && room.playerLogicService.pauseGame(playerId)) {
        // Notify resource service about the pause
        room.resourceLogicService.onGamePaused();

        const actorPlayer = room.playerLogicService.getPlayers().find((p) => p.id === playerId);
        if (actorPlayer) {
          io.to(roomCode).emit("gameNotification", {
            message: `${actorPlayer.charactername} has paused the game.`,
          });
        }
        io.to(roomCode).emit("game_paused", {
          gameState: room.playerLogicService.getGameState(),
          actor: playerId,
          ts: Date.now(),
        });
      }
    });

    // Handler for game_resume event
    socket.on("game_resume", () => {
      const roomCode = socket.data.roomCode;
      const room = rooms.get(roomCode);
      const playerId = socket.data.playerId;
      if (room && playerId && !room.isWin && room.playerLogicService.resumeGame(playerId)) {
        // Notify resource service about the resume
        room.resourceLogicService.onGameResumed();

        const actorPlayer = room.playerLogicService.getPlayers().find((p) => p.id === playerId);
        if (actorPlayer) {
          io.to(roomCode).emit("gameNotification", {
            message: `${actorPlayer.charactername} has resumed the game.`,
          });
        }
        io.to(roomCode).emit("game_resumed", {
          gameState: room.playerLogicService.getGameState(),
          actor: playerId,
          ts: Date.now(),
        });
      } else {
        socket.emit("resume_failed", { reason: "Only the player who paused the game can resume." });
      }
    });

    // Handler for game_restart event
    socket.on("game_restart", () => {
      const roomCode = socket.data.roomCode;
      const room = rooms.get(roomCode);
      const playerId = socket.data.playerId;
      if (!room || !playerId) return;

      console.log(`[Server] Game restart requested by player ${playerId} in room ${roomCode}`);

      // Clear all timers
      if (room.gameStateInterval) clearInterval(room.gameStateInterval);
      if (room.resourceSpawnInterval) clearInterval(room.resourceSpawnInterval);
      if (room.gameEndTimer) clearTimeout(room.gameEndTimer);

      // Reset timers to null
      room.gameStateInterval = null;
      room.resourceSpawnInterval = null;
      room.gameEndTimer = null;

      // Reset all services
      room.playerLogicService.resetForRestart();
      room.resourceLogicService.cleanup();
      room.resourceManager.reset();

      room.gameStarted = false;
      room.resourceSpawnLoopStarted = false;
      room.isWin = false;

      const actorPlayer = room.playerLogicService.getPlayers().find((p) => p.id === playerId);
      if (actorPlayer) {
        io.to(roomCode).emit("gameNotification", {
          message: `${actorPlayer.charactername} has restarted the game.`,
        });
      }

      // Broadcast restart event to all clients
      io.to(roomCode).emit("game_restarted", {
        gameState: room.playerLogicService.getGameState(),
        actor: playerId,
        ts: Date.now(),
      });

      console.log(`[Server] Game successfully restarted in room ${roomCode}`);
    });

    socket.on("player_input", (data) => {
      const roomCode = socket.data.roomCode;
      const room = rooms.get(roomCode);
      if (!room || !room.gameStarted || room.playerLogicService.getIsGamePaused() || room.isWin)
        return;

      const playerId = room.socketPlayerMap.get(socket.id);
      if (playerId === undefined) return;

      const { direction, isMoving } = data;
      console.log(
        `[Server] Player input in room ${roomCode}: ${playerId} -> ${direction}, moving: ${isMoving}`
      );

      const updatedPlayer = room.playerLogicService.processPlayerMovement(
        playerId,
        direction,
        isMoving
      );

      if (updatedPlayer) {
        // Broadcast successful move to all clients in the room
        io.to(roomCode).emit("player_moved", {
          playerId: updatedPlayer.id,
          newPosition: updatedPlayer.gridPosition,
          direction,
          gameState: room.playerLogicService.getGameState(),
          timestamp: Date.now(),
        });
        // Emit updated resource state to all clients in the room
        io.to(roomCode).emit("resources_updated", {
          resources: room.resourceLogicService.getActiveResources(),
        });

        // Get player inventory summary
        const inventorySummary = room.playerLogicService.getPlayerInventorySummary(playerId);
        if (inventorySummary) {
          console.log(
            `[Server] Broadcasting inventory_updated for player ${playerId} to room ${roomCode}:`
          );

          // Broadcast inventory update to all players in the room
          io.to(roomCode).emit("inventory_updated", {
            playerId: playerId,
            inventory: inventorySummary.inventory,
            totalScore: inventorySummary.totalScore,
          });

          // Get sorted players and broadcast leaderboard update
          const sortedPlayers = room.leaderboardLogicService.getSortedPlayers(
            room.playerLogicService.getPlayers()
          );
          io.to(roomCode).emit("leaderboard_updated", { players: sortedPlayers });
        }
      } else {
        // Optionally, send move rejection to the specific client
        socket.emit("move_rejected", {
          playerId: playerId,
          direction,
          reason: "Invalid move",
        });
      }
    });

    socket.on("disconnect", () => {
      console.log("WS disconnected:", socket.id);
      const roomCode = socket.data.roomCode;
      const room = rooms.get(roomCode);
      if (!room) return;

      const playerId = room.socketPlayerMap.get(socket.id);
      if (playerId !== undefined) {
        const quittingPlayer = room.playerLogicService.getPlayers().find((p) => p.id === playerId);

        room.playerLogicService.removePlayer(playerId);
        room.socketPlayerMap.delete(socket.id);
        io.to(roomCode).emit("player_left", { playerId });

        if (quittingPlayer) {
          io.to(roomCode).emit("gameNotification", {
            message: `${quittingPlayer.charactername} has left the room.`,
          });
        }
      }

      // If room is empty, clean it up
      if (room.playerLogicService.getPlayerCount() === 0) {
        if (room.gameStateInterval) clearInterval(room.gameStateInterval);
        if (room.resourceSpawnInterval) clearInterval(room.resourceSpawnInterval);
        rooms.delete(roomCode);
        console.log(`[Server] Room ${roomCode} is empty and has been closed.`);
      }
    });

    // Handle game_quit event from client
    socket.on("game_quit", () => {
      const roomCode = socket.data.roomCode;
      const room = rooms.get(roomCode);
      if (!room) return;

      const playerId = socket.data.playerId;
      const quittingPlayer = room.playerLogicService.getPlayers().find((p) => p.id === playerId);

      // Remove the quitting player from the game state
      if (playerId !== undefined) {
        room.playerLogicService.removePlayer(playerId);
        room.socketPlayerMap.delete(socket.id);

        // Emit player_left event so frontend removes the player
        io.to(roomCode).emit("player_left", { playerId });
      }

      // Send notification about who quit the game
      if (quittingPlayer) {
        io.to(roomCode).emit("gameNotification", {
          message: `${quittingPlayer.charactername} has left the game.`,
        });
      }

      // Broadcast game_quitted event with updated game state (without the quitting player)
      io.to(roomCode).emit("game_quitted", {
        gameState: room.playerLogicService.getGameState(),
        actor: playerId,
        quittingPlayer: quittingPlayer, // Include the quitting player info
        ts: Date.now(),
      });

      // Only stop the game completely if no players remain
      if (room.playerLogicService.getPlayerCount() === 0) {
        // Stop the game loop if running
        if (room.gameStateInterval) {
          clearInterval(room.gameStateInterval);
          room.gameStateInterval = null;
        }
        room.gameStarted = false;
        // Clear resource spawn interval
        if (room.resourceSpawnInterval) {
          clearInterval(room.resourceSpawnInterval);
          room.resourceSpawnInterval = null;
          room.resourceSpawnLoopStarted = false;
        }
        // Clear the game end timer
        if (room.gameEndTimer) {
          clearTimeout(room.gameEndTimer);
          room.gameEndTimer = null;
        }
        // Clear server-side state (players/resources)
        if (room.playerLogicService && typeof room.playerLogicService.clear === "function") {
          room.playerLogicService.clear();
        }
        if (room.resourceLogicService && typeof room.resourceLogicService.cleanup === "function") {
          room.resourceLogicService.cleanup();
        }
        console.log(`Game ended in room ${roomCode} - no players remaining.`);
      } else {
        console.log(
          `Player ${playerId} (${quittingPlayer?.charactername}) left room ${roomCode}. Game continues with ${room.playerLogicService.getPlayerCount()} players.`
        );
      }
    });
  });
}
