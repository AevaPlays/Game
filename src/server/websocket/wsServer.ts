import { Server as HttpServer } from "http";
import { Server } from "socket.io";

// Store reference to IO for external access
let ioInstance: Server;

/**
 * Creates and initializes a WebSocket server
 * @param httpServer HTTP Server instance to attach the WebSocket server to
 * @returns Socket.io Server instance
 */
export function createWebSocketServer(httpServer: HttpServer): Server {
  const io = new Server(httpServer, {
    cors: {
      origin: "*", 
      methods: ["GET", "POST"],
    },
  });


  console.log("WebSocket server initialized");
  return io;
}

/**
 * Store reference to IO for external access
 * @param io Socket.io Server instance
 */
export function setIO(io: Server): void {
  ioInstance = io;
}

/**
 * Returns the Socket.io instance
 */
export function getIO(): Server {
  return ioInstance;
}
