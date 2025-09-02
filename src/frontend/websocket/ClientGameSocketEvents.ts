import { io, Socket } from "socket.io-client";
import { PlayerRenderingService } from "../services/PlayerRenderingService";
import { ResourceRenderingService } from "../services/ResourceRenderingService";
import { InventoryRenderingService } from "../services/InventoryRenderingService";
import { LeaderboardRenderingService } from "../services/LeaderboardRenderingService";
import { CharacterType, Player, GameWinEvent } from "../../shared/types/PlayerTypes";

type GameStartedEventData = {
  gameState: { players: Player[]; playerCount: number; timestamp: number };
  actor: number;
};

type GamePausedEventData = {
  gameState: { players: Player[] };
  actor: number;
};

type GameResumedEventData = {
  gameState: { players: Player[] };
  actor: number;
};

type GameQuittedEventData = {
  gameState: { players: Player[] };
  actor: number;
  quittingPlayer: Player;
};

type GameRestartedEventData = {
  gameState: { players: Player[] };
  actor: number;
};

const SERVER_URL = undefined; //this will default to window.location
export class ClientGameSocketEvents {
  private socket: Socket;
  // Services are now nullable and initialized later
  private playerRenderingService: PlayerRenderingService | null = null;
  private resourceRenderingService: ResourceRenderingService | null = null;
  private inventoryRenderingService: InventoryRenderingService | null = null;
  private leaderboardRenderingService: LeaderboardRenderingService | null = null;
  private setPaused: ((isPaused: boolean) => void) | null = null;
  private setActor: ((actor: number | null) => void) | null = null;
  private setIsRunning: ((isRunning: boolean) => void) | null = null;
  private localPlayerId: number | null = null; // Store player ID locally
  private roomCode: string | null = null;
  private onGameWinCallback: ((payload: GameWinEvent) => void) | null = null;

  constructor() {
    // The constructor's only job is to establish the connection.
    this.socket = io(SERVER_URL, {
      reconnectionAttempts: 5,
      reconnectionDelay: 3000,
    });

    // Listen for the player_id event immediately upon connection.
    this.socket.on("player_id", (data: { playerId: number }) => {
      console.log(`[Client] Player ID received: ${data.playerId}`);
      this.localPlayerId = data.playerId;

      // If the rendering service is already registered, set the player ID immediately.
      if (this.playerRenderingService) {
        this.playerRenderingService.setCurrentPlayer(this.localPlayerId);
        console.log(`[Client] Player ID set on rendering service: ${this.localPlayerId}`);
      }
    });

    this.socket.on("room_created", (data: { roomCode: string }) => {
      this.roomCode = data.roomCode;
      console.log(`[Client] Room created with code: ${this.roomCode}`);
      // The UI can listen for this event to display the room code
    });

    this.socket.on("join_error", (data: { message: string }) => {
      console.error(`[Client] Failed to join room: ${data.message}`);
      // The Menu component will handle displaying the error
    });

    this.socket.on("lobby_state", (data) => {
      if (data.players) {
        console.log("[Client] Received lobby state:", data.players);
        // Dispatch a custom event with the player list
        const event = new CustomEvent("lobbyStateUpdate", { detail: data.players });
        window.dispatchEvent(event);
        if (this.playerRenderingService) {
          this.playerRenderingService.updatePlayerState(data.players);
        }
      }
    });

    // Listen for proceed_to_game event from server
    this.socket.on("proceeded_to_game", () => {
      console.log("[Client] Received proceed_to_game event, transitioning to game");
      // Dispatch a custom event to notify the Menu component to close
      const event = new CustomEvent("proceededToGame");
      window.dispatchEvent(event);
    });
  }

  /**
   * Registers services and sets up event handlers that need them.
   * This is called later, after the game canvas is ready.
   */
  public registerServices(
    playerRenderingService: PlayerRenderingService,
    resourceRenderingService: ResourceRenderingService,
    inventoryRenderingService: InventoryRenderingService,
    leaderboardRenderingService: LeaderboardRenderingService
  ): void {
    this.playerRenderingService = playerRenderingService;
    this.resourceRenderingService = resourceRenderingService;
    this.inventoryRenderingService = inventoryRenderingService;
    this.leaderboardRenderingService = leaderboardRenderingService;
    // TODO: check later if this is really for race conditions or is redundant
    // If the player ID was already received, set it on the rendering service now.
    if (this.localPlayerId !== null && this.playerRenderingService) {
      this.playerRenderingService.setCurrentPlayer(this.localPlayerId);
      console.log(
        `[Client] Player ID set on rendering service during registration: ${this.localPlayerId}`
      );
    }

    // Now that services are available, we can safely register the events.
    this.registerGameEvents();
  }

  /**
   * Expose socket connection events for React component
   */
  public onConnect(callback: () => void) {
    this.socket.on("connect", callback);
  }
  public onDisconnect(callback: () => void) {
    this.socket.on("disconnect", callback);
  }
  public on(eventName: string, callback: (data: any) => void) {
    this.socket.on(eventName, callback);
  }

  public off(eventName: string, callback: (data: any) => void) {
    this.socket.off(eventName, callback);
  }
  public disconnect() {
    this.socket.disconnect();
  }

  public registerPauseHandlers(
    setPaused: (isPaused: boolean) => void,
    setActor: (actor: number | null) => void
  ) {
    this.setPaused = setPaused;
    this.setActor = setActor;
  }

  public registerIsRunningHandler(setIsRunning: (isRunning: boolean) => void) {
    this.setIsRunning = setIsRunning;
  }

  public onGameWin(callback: (payload: GameWinEvent) => void) {
    this.onGameWinCallback = callback;
  }

  public getRoomInfo(roomCode: string): void {
    this.socket.emit("get_room_info", { roomCode });
  }

  public joinGame(data: {
    mode: "host" | "join";
    roomCode?: string;
    characterType: CharacterType;
  }): void {
    if (data.mode === "join" && data.roomCode) {
      this.roomCode = data.roomCode;
    }
    this.socket.emit("join_game", data);
  }

  /**
   * Emit game_start event to server
   */
  public emitGameStart(): void {
    if (this.roomCode) {
      this.socket.emit("game_start", { roomCode: this.roomCode });
    } else {
      console.error("Cannot start game, not in a room.");
    }
  }

  /**
   * Emit game_quit event to server
   */
  public emitGameQuit(): void {
    if (this.roomCode) {
      this.socket.emit("game_quit", { roomCode: this.roomCode });
    } else {
      console.error("Cannot quit game, not in a room.");
    }
  }
  // Emit game pause event
  public emitGamePause(): void {
    if (this.roomCode) {
      this.socket.emit("game_pause", { roomCode: this.roomCode });
    } else {
      console.error("Cannot pause game, not in a room.");
    }
  }

  // Emit game resume event
  public emitGameResume(): void {
    if (this.roomCode) {
      this.socket.emit("game_resume", { roomCode: this.roomCode });
    } else {
      console.error("Cannot resume game, not in a room.");
    }
  }

  // Emit game restart event
  public emitGameRestart(): void {
    if (this.roomCode) {
      this.socket.emit("game_restart", { roomCode: this.roomCode });
    } else {
      console.error("Cannot restart game, not in a room.");
    }
  }

  /**
   * Emit proceed_to_game event to server
   */
  public emitProceedToGame(): void {
    if (this.roomCode) {
      this.socket.emit("proceed_to_game", { roomCode: this.roomCode });
    } else {
      console.error("Cannot proceed to game, not in a room.");
    }
  }

  private findPlayerById(players: Player[], playerId: number): Player | undefined {
    return players.find((p) => p.id === playerId);
  }

  private registerGameEvents(): void {
    // Initial game state from server
    this.socket.on("game_started", (data: GameStartedEventData) => {
      const host = this.findPlayerById(data.gameState.players, data.actor);
      console.log(`Player ${host?.charactername} started the game`);
      if (this.setIsRunning) {
        this.setIsRunning(true);
      }

      if (data.gameState && data.gameState.players) {
        if (this.playerRenderingService) {
          this.playerRenderingService.updatePlayerState(data.gameState.players);
        }
      }
    });

    // Game state updates from the server broadcast
    this.socket.on("game_state_updated", (data) => {
      if (data.gameState && data.gameState.players && this.playerRenderingService) {
        this.playerRenderingService.updatePlayerState(data.gameState.players);
      }
    });

    this.socket.on("player_created", (data) => {
      if (data.player && this.playerRenderingService) {
        this.playerRenderingService.updateSinglePlayerState(data.player);
      }
    });

    this.socket.on("player_joined", (data) => {
      if (data.player && this.playerRenderingService) {
        console.log("[Client] Another player joined:", data.player);
        this.playerRenderingService.updateSinglePlayerState(data.player);
      }
    });

    this.socket.on("player_left", (data) => {
      if (data.playerId && this.playerRenderingService) {
        console.log("[Client] Player left:", data.playerId);
        this.playerRenderingService.removeSinglePlayerState(data.playerId);
      }
    });

    // Optionally handle move rejections
    this.socket.on("move_rejected", (data) => {
      console.warn("Move rejected:", data);
    });

    this.socket.on("game_paused", (data: GamePausedEventData) => {
      const player = this.findPlayerById(data.gameState.players, data.actor);
      console.log(`Game paused by ${player?.charactername}`);
      if (this.setPaused) this.setPaused(true);
      if (this.setActor) this.setActor(data.actor);
    });

    this.socket.on("game_resumed", (data: GameResumedEventData) => {
      const player = this.findPlayerById(data.gameState.players, data.actor);
      console.log(`Game resumed by ${player?.charactername}`);
      if (this.setPaused) this.setPaused(false);
      if (this.setActor) this.setActor(null);
    });

    this.socket.on("game_quitted", (data: GameQuittedEventData) => {
      console.log(`Game quit by ${data.quittingPlayer?.charactername}`);
    });

    this.socket.on("resources_updated", (data) => {
      if (data.resources && this.resourceRenderingService) {
        this.resourceRenderingService.updateResourceState(data.resources);
      }
    });

    // Handle inventory updates
    this.socket.on("inventory_updated", (data) => {
      if (
        data.playerId === this.localPlayerId &&
        data.inventory &&
        this.inventoryRenderingService
      ) {
        // Assume totalScore is available in data or calculate from inventory
        const totalScore = data.totalScore || 0;
        this.inventoryRenderingService.renderInventory(data.inventory, totalScore);
      }
    });

    this.socket.on("leaderboard_updated", (data: { players: Player[] }) => {
      if (data.players && this.leaderboardRenderingService) {
        this.leaderboardRenderingService.renderLeaderboard(data.players);
      }
    });

    this.socket.on("game_win", (data: GameWinEvent) => {
      console.log(`Game has a winner! Player ID: ${data.winnerId} with score: ${data.winnerScore}`);
      if (this.onGameWinCallback) {
        this.onGameWinCallback(data);
      }
    });

    this.socket.on("game_restarted", (data: GameRestartedEventData) => {
      const player = this.findPlayerById(data.gameState.players, data.actor);
      console.log(`Game restarted by ${player?.charactername}`);
      // Dispatch custom event to trigger restart behavior in components
      window.dispatchEvent(new CustomEvent("gameRestarted", { detail: data }));
    });
  }

  /**
   * Send player input to server
   */
  public sendPlayerInput(direction: string, isMoving: boolean): void {
    this.socket.emit("player_input", { direction, isMoving });
  }
}

// The connection is initiated the moment this file is loaded.
export const clientSocketService = new ClientGameSocketEvents();
