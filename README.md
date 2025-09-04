# Multiplayer DOM Resource-Gathering Game 🎮

A small real-time browser multiplayer resource-gathering game for 2–4 players. The game uses DOM elements only (no canvas), runs a requestAnimationFrame-based render loop, and synchronizes state between clients and a Node WebSocket server.

## Quickstart — clone, install, run ⚡

Replace <repository-url> with this repository's URL then:

```bash
git clone <repository-url>
cd game
# install dependencies
npm install

npm run build

npm start

#If there are any issues regarding the howl library, type the following command after npm install
npm install howler
```

## What the game is

- Type: real-time, simultaneous multiplayer resource-gathering arena.
- Players: 2–4 human players, each in their own browser.
- Goal: collect spawned resources that have different point values; the highest score (or configured win condition) wins at round end.
- Rendering: DOM-only visuals and animations driven by `requestAnimationFrame` to target smooth 60 FPS rendering.
- Timer & Scoreboard: a visible game timer and a real-time scoreboard shown to all players.
- Sound: short client-side audio cues in `public/audio/` (start/menu/pickup).

## Lobby, Host & Join modes 🏁

- Landing / Join screen: Players can either create (host) or join a room.
- Host:
  - Creates a room; server generates a room code.
  - Can start the game when ready.
  - Has authoritative controls for starting/restarting the match.
- Joiner:
  - Joins by entering a room code and a player name.
  - Can pause and resume the game while in the room.
  - Cannot start or force restart a match.
- Pause/Resume etiquette: the UI expects the player who paused the game to be the one to resume it; pause/resume actions are broadcast with the actor's name.

Files to inspect for lobby/host code: `src/components/Menu.tsx`, `server/websocket/ServerGameSocketEvents.ts`.

## Room code generation & capacity

- When a host creates a room the server generates a short alphanumeric room code and stores the room record.
- On join, the server enforces:
  - room exists,
  - current player count < 4,
  - requested player name is unique within that room.
- If any check fails the join is rejected and the client shows a descriptive error (<span style="color:#c00">room not found / full / name taken</span>).

Room-related code: `server/websocket/ServerGameSocketEvents.ts`, types in `server/types/GameRoom.ts`.

## Character selection & equality

- Players can pick one of several character skins/avatars (visuals only).
- All characters are mechanically equal (same movement, hitboxes, scoring rules).
- The UI/server enforce uniqueness: two players in the same room cannot select the same character at the same time. Attempts to pick an already-taken character are rejected.

Selection and validation code lives in `src/components/Menu.tsx`, `server/websocket/ServerGameSocketEvents.ts` and `server/services/PlayerLogicService.ts`.

## Resources & spawning 🪙

- Resources are collectible items with different point values.
- Spawn behavior:
  - Spawning is authoritative on the server. Resources are created at random coordinates inside map bounds.
  - The server broadcasts spawned resources (id, type, position, value) to all clients.
  - Clients render resources as DOM elements and listen for server messages to add/remove them from the scene.
- Collection flow:
  - When a client detects a pickup attempt it sends a collect event to the server.
  - The server validates the pickup (collision/ownership rules), awards points, removes the resource, and broadcasts the updated state and score changes.

Server-side spawn logic and rules: `server/services/ResourceManager.ts`, `server/services/ResourceLogicService.ts`.

## Frontend ↔ Backend communication (overview) 🔁

- Transport: WebSockets provide low-latency, bidirectional messages between clients and the server.
- Event contracts and structure:
  - Server event definitions: `server/websocket/ServerGameSocketEvents.ts`
  - Client event definitions: `frontend/websocket/ClientGameSocketEvents.ts`
  - WebSocket server entry point: `server/websocket/wsServer.ts`
- Responsibilities:
  - Server: authoritative game state, room & player management, spawn logic, collision/validation, score updates, timer, and broadcasting global notifications (pause/resume/quit/restart/results).
  - Client: input capture (`frontend/services/InputService.ts`), local interpolation and smoothing, DOM rendering (`frontend/services/*RenderingService.ts`), playing audio, and presenting UI (lobby, scoreboard, timer).
- Typical flow:
  1.  Clients send input messages (movement, actions, pause/resume, collect attempts).
  2.  Server processes inputs, updates authoritative state, validates events, and computes changes.
  3.  Server broadcasts diffs / updated state to all clients.
  4.  Clients update DOM and animate with `requestAnimationFrame`.

Files to review for the client loop and services: `frontend/services/GameLoopService.ts`, `frontend/services/PlayerRenderingService.ts`, `frontend/services/ResourceRenderingService.ts`, `frontend/services/LeaderboardRenderingService.ts`, `frontend/services/InventoryRenderingService.ts`.

## Controls, menus & global messages ⌨️

- Controls: responsive keyboard mapping handled by `frontend/services/InputService.ts` (movement keys mapped in the UI and input handler).
- In-game menu: Pause, Resume, Quit (available to all players). Host additionally sees Start/Restart.
- All menu actions are broadcast so every client sees who paused/resumed/quit/restarted.

## Audio & accessibility 🔊

- Audio clips live in `public/audio/` and are played client-side for non-blocking feedback (pickup, button, main menu music).
- The app attempts graceful degradation if audio is blocked.
- Accessibility: the UI uses semantic elements and ARIA where appropriate (see `src/components/*`), and character selection is designed so color/accessibility alternatives can be added.

## Development notes & troubleshooting

- Project layout highlights:

  - `src/` — React/TSX frontend app and UI components
  - `frontend/services/` — client game loop, input and rendering services
  - `server/` — express endpoints and WebSocket server + game services
  - `public/` — images and audio assets

- If you cannot join a room, confirm the host created it and the room code is correct. If the room is full, you will be blocked (max 4 players).
- If audio doesn't play, the browser may require a user gesture; try clicking the page or enabling sound in the browser settings.

## Where to look in the codebase

- WebSocket server and room handling: `server/websocket/wsServer.ts`
- Server events: `server/websocket/ServerGameSocketEvents.ts`
- Client socket wrapper/events: `frontend/websocket/ClientGameSocketEvents.ts`
- Server services: `server/services/ResourceManager.ts`, `server/services/ResourceLogicService.ts`, `server/services/PlayerLogicService.ts`, `server/services/LeaderboardLogicService.ts`
- Client services: `frontend/services/GameLoopService.ts`, `frontend/services/PlayerRenderingService.ts`, `frontend/services/ResourceRenderingService.ts`, `frontend/services/InputService.ts`
