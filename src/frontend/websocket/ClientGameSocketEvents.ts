import { io, Socket } from "socket.io-client";
import { PlayerRenderingService } from "../services/PlayerRenderingService";
import { ResourceRenderingService } from "../services/ResourceRenderingService";
import { InventoryRenderingService } from "../services/InventoryRenderingService";
import { LeaderboardRenderingService } from "../services/LeaderboardRenderingService";

const SERVER_URL = undefined; //this will default to window.location
export class ClientGameSocketEvents {
  private socket: Socket;
  // Services are now nullable and initialized later
  private playerRenderingService: PlayerRenderingService | null = null;
  private resourceRenderingService: ResourceRenderingService | null = null;
  private inventoryRenderingService: InventoryRenderingService | null = null;
  private leaderboardRenderingService: LeaderboardRenderingService | null = null;
  private setPaused: ((isPaused: boolean) => void) | null = null;
  private setPausedBy: ((pausedBy: number | null) => void) | null = null;
  private localPlayerId: number | null = null; // Store player ID locally

  constructor() {
    // The constructor's only job is to establish the connection.
    // This happens the moment 'new ClientGameSocketEvents()' is called.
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
  public disconnect() {
    this.socket.disconnect();
  }

  public registerPauseHandlers(
    setPaused: (isPaused: boolean) => void,
    setPausedBy: (pausedBy: number | null) => void
  ) {
    this.setPaused = setPaused;
    this.setPausedBy = setPausedBy;
  }

  /**
   * Emit game_start event to server with characterType only
   */
  public emitGameStart(data: { characterType: string }): void {
    this.socket.emit("game_start", data);
  }

  /**
   * Emit game_stopped event to server
   */
  public emitGameStopped(data: { characterType: string }): void {
    this.socket.emit("game_stopped", data);
  }
  // Emit game pause event
  public emitGamePause(data: { characterType: string }): void {
    this.socket.emit("game_pause", data);
  }

  // Emit game resume event
  public emitGameResume(data: { characterType: string }): void {
    this.socket.emit("game_resume", data);
  }

  private registerGameEvents(): void {
    // Initial game state from server
    this.socket.on("game_started", (data) => {
      if (data.gameState && data.gameState.players) {
        if (this.playerRenderingService) {
          this.playerRenderingService.renderPlayers(data.gameState.players);
        }
        if (this.leaderboardRenderingService) {
          this.leaderboardRenderingService.renderLeaderboard(data.gameState.players);
        }
      }
    });

    // Game state updates from the server broadcast
    this.socket.on("game_state_updated", (data) => {
      if (data.gameState && data.gameState.players && this.playerRenderingService) {
        this.playerRenderingService.renderPlayers(data.gameState.players);
        if (this.leaderboardRenderingService) {
          this.leaderboardRenderingService.renderLeaderboard(data.gameState.players);
        }
      }
    });

    // Optionally handle move rejections
    this.socket.on("move_rejected", (data) => {
      console.warn("Move rejected:", data);
    });

    this.socket.on("game_paused", (data: { pausedBy: number }) => {
      console.log(`Game paused by ${data.pausedBy}`);
      if (this.setPaused) this.setPaused(true);
      if (this.setPausedBy) this.setPausedBy(data.pausedBy);
    });

    this.socket.on("game_resumed", () => {
      console.log(`Game resumed`);
      if (this.setPaused) this.setPaused(false);
      if (this.setPausedBy) this.setPausedBy(null);
    });

    this.socket.on("resources_updated", (data) => {
      if (data.resources && this.resourceRenderingService) {
        this.resourceRenderingService.renderResources(data.resources);
      }
    });

    // Handle inventory updates
    this.socket.on("inventory_updated", (data) => {
      if (data.inventory && this.inventoryRenderingService) {
        // Assume totalScore is available in data or calculate from inventory
        const totalScore = data.totalScore || 0;
        this.inventoryRenderingService.renderInventory(data.inventory, totalScore);
      }
    });

    // Handle new player creation from server
    this.socket.on("player_created", (data) => {
      if (data.player && this.playerRenderingService) {
        this.playerRenderingService.createPlayerElement(data.player);
      }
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