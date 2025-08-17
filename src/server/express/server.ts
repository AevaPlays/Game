import dotenv from "dotenv";
dotenv.config();
import { createServer } from "http";
import app from "./restApi.ts";
import { commonExample } from "@/utils/utils.ts";
import { createWebSocketServer, setIO } from "../websocket/wsServer";
import { GameControllerService } from "../../services/GameControllerService";
import { registerGameSocketEvents } from "../websocket/gameSocketEvents";

commonExample();

// Create HTTP server
const server = createServer(app);

// Initialize WebSocket server
const io = createWebSocketServer(server);
setIO(io);

// Initialize game controller
const gameController = new GameControllerService();

// Wire socket events
registerGameSocketEvents(io, gameController);

server.listen(9001, () => {
  console.log(`API v1 (re)started`);
  console.log(`WebSocket server running on port 9001`);
});