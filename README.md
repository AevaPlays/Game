# Multiplayer DOM Resource-Gathering Game 🍎💰🍄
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

## What the game is 🎮

- Type: real-time, simultaneous multiplayer resource-gathering arena.
- Players: 2–4 human players, each in their own browser.
- Goal: collect spawned resources that have different point values; Winner is the one with highest score after 2 mins of play or the first one to reach 100 points - whichever is earlier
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

## Room code generation & capacity 🎪

- When a host creates a room the server generates a short alphanumeric room code and stores the room record.
- On join, the server enforces:
  - room exists,
  - current player count < 4,
  - requested player name is unique within that room.
  - game has not started yet  (players are still in the lobby)
- If any check fails the join is rejected and the client shows a descriptive error (<span style="color:#c00">room not found / full / name taken</span>).

Room-related code: `server/websocket/ServerGameSocketEvents.ts`, types in `server/types/GameRoom.ts`.

## Character selection & equality 👤

- Players can pick one of several character skins/avatars (visuals only).
- All characters are mechanically equal (same movement, hitboxes, scoring rules).
- The UI/server enforce uniqueness: two players in the same room cannot select the same character at the same time. Attempts to pick an already-taken character are rejected.

Selection and validation code lives in `src/components/Menu.tsx`, `server/websocket/ServerGameSocketEvents.ts` and `server/services/PlayerLogicService.ts`.

## Resources collection & spawning 🪙

- Resources are collectible items with different point values.
- Spawn behavior:
  - Spawning is authoritative on the server. Resources are created at random coordinates inside map bounds.
  - Mushrooms have a special logic on top, they are removed after 10 seconds if not collected. 
  - The server broadcasts spawned resources (id, type, position, value) to all clients.
  - Clients render resources as DOM elements and listen for server messages to add/remove them from the scene.
- Collection flow:
   - The server validates the pickup based on player movement(collision with a resource), awards points, removes the resource, and broadcasts the updated state of resources and score changes.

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
  1.  Clients send input messages (movement, events: pause/resume/reset etc).
  2.  Server processes inputs, updates authoritative state, validates events, and computes changes.
  3.  Server broadcasts updated state to all clients.
  4.  Clients update DOM and animate with `requestAnimationFrame`.

![Communication Flow](readmeimages/communicationflow.png)


Files to review for the client loop and services: `frontend/services/GameLoopService.ts`, `frontend/services/PlayerRenderingService.ts`, `frontend/services/ResourceRenderingService.ts`.


## Controls, menus & global messages ⌨️

- Controls: responsive keyboard mapping handled by `frontend/services/InputService.ts` (movement keys mapped in the UI and input handler).
- In-game menu: Pause, Resume, Quit (available to all players). Host additionally sees Start/Restart.
- All menu actions are broadcast so every client sees who paused/resumed/quit/restarted.

## Audio  🔊

- Audio clips live in `public/audio/` and are played client-side for non-blocking feedback (pickup, button, main menu music).

## How is the game exposed over Internet 🌐
We had the luxury to have access to a friend's server, and thus used that to expose the game over internet.

1. **DNS Resolution**: Domain `www.resourcee.fh2.ch` resolves to the server's public IP
2. **HTTP Initial Load**: Players visit the URL and receive the game's HTML, CSS, and JavaScript files
3. **WebSocket Upgrade**: Client JavaScript creates a WebSocket connection to the same server
4. **Real-time Communication**: HTTP connection upgrades to WebSocket for low-latency multiplayer gameplay

![Internet Exposure](readmeimages/internetexposure.png)


## Beyond the core requirements ⭐⭐⭐
We tried to implement many extra features beyond the basic testing requirements to ensure a logical and fair game play:

- Some game features are shown dynamically based on the game mode, such as proceed to game/start/reset. Since we wanted the lead player to have authority over these events, these buttons are only visible to the host. This ensure a smoooth game play, as well as better UI experience - so players are not confused to see buttons that they actually can't use. 
- Join logic has checks not only to ensure uniquness of characters, but also check the state of the game to restrict entry once players have already proceeded to the game play. 
- Only the player who pauses the game, is the one able to resume it, the button is disabled for others. This ensures fairness by restricting an unfair resume event, while the player (who paused it) is not yet ready.
- Any player can quit and the game would smoothly conitnue with existing players while displaying the message on the screen about the player who left. If no player is left in the room, the room would automatically close.
- Similar as above logic is applied in case of sudden socket disconnections (closing/refreshing the tab), game will continue smoothly with existing players.
- Incorporated wide range of sound effects, background audio as well as audios trigged by certain actions such as button clicks, resources pick ups etc.
- Cute characters to play with - players can remain anonymous, so no biases of letting your friend pick up the resource  😂  --> ok we know this one is lame!!

## Future Expansion/Improvements 🎇
- Due to time constraints, we couldn't add a lot of features to make the game more comprehensive, however we feel that our structure is decent enough to support many additions such as more resources, a life property to the player interface which is decreased - let's say by consuming a certain type of resource or colliding with other players etc. 



## Where to look in the codebase 👀

- WebSocket server and room handling: `server/websocket/wsServer.ts`
- Server events: `server/websocket/ServerGameSocketEvents.ts`
- Client socket wrapper/events: `frontend/websocket/ClientGameSocketEvents.ts`
- Server services: `server/services/ResourceManager.ts`, `server/services/ResourceLogicService.ts`, `server/services/PlayerLogicService.ts`, `server/services/LeaderboardLogicService.ts`
- Client services: `frontend/services/GameLoopService.ts`, `frontend/services/PlayerRenderingService.ts`, `frontend/services/ResourceRenderingService.ts`, `frontend/services/InputService.ts`
