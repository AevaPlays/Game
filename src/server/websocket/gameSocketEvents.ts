import { Server, Socket } from "socket.io";
import { GameControllerService } from "../../services/GameControllerService";

export function registerGameSocketEvents(io: Server, controller: GameControllerService): void {
  io.on("connection", (socket: Socket) => {
    console.log("WS connected:", socket.id);

    socket.on("game_start", (data) => {
      console.log("game_start received:", data);

      // Server-side controller will gracefully handle no DOM
      controller.initialize(
        undefined,
        {
          width: 800,
          height: 600,
          targetFPS: 60,
          playerSpeed: 200,
        },
        data?.characterType || "Wizard"
      );

      // This will log "Server mode: Game logic would start here"
      controller.start();

      // Broadcast to all clients
      io.emit("game_started", {
        by: socket.id,
        characterType: data?.characterType || "Wizard",
        ts: Date.now(),
      });
    });

    // Handle player input from clients
    socket.on("player_input", (data) => {
      const { playerId, direction, isMoving } = data;
      console.log(`Player input from ${socket.id}:`, { playerId, direction, isMoving });

      // Update the server-side game state
      controller.setRemotePlayerInput(playerId, direction, isMoving);

      // Broadcast the input to all other clients
      socket.broadcast.emit("remote_player_input", {
        playerId,
        direction,
        isMoving,
        socketId: socket.id,
      });
    });

    // Handle player movement updates
    socket.on("player_moved", (data) => {
      const { playerId, x, y, direction } = data;
      console.log(`Player moved from ${socket.id}:`, { playerId, x, y, direction });

      // Broadcast the movement to all other clients
      socket.broadcast.emit("remote_player_moved", {
        playerId,
        x,
        y,
        direction,
        socketId: socket.id,
      });
    });

    socket.on("disconnect", () => {
      console.log("WS disconnected:", socket.id);
    });
  });
}
