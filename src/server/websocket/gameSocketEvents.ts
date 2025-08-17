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

    socket.on("disconnect", () => {
      console.log("WS disconnected:", socket.id);
    });
  });
}
