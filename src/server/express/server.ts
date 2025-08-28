import dotenv from "dotenv";
dotenv.config();
import { createServer } from "http";
import app from "./restApi.ts";
import { commonExample } from "@/utils/utils.ts";
import { createWebSocketServer, setIO } from "../websocket/wsServer";

import { registerServerGameSocketEvents } from "../websocket/ServerGameSocketEvents.ts";

commonExample();

// Create HTTP server
const server = createServer(app);

// Initialize WebSocket server
const io = createWebSocketServer(server);
setIO(io);


// Wire socket events
registerServerGameSocketEvents(io);

server.listen(9001, () => {
  console.log(`API v1 (re)started`);
  console.log(`WebSocket server running on port 9001`);
});
