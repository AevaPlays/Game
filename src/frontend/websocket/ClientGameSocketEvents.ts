import { io, Socket } from "socket.io-client";
import { Player } from "../../shared/types/PlayerTypes";
import { PlayerRenderingService } from "../services/PlayerRenderingService";
import { ResourceRenderingService } from "../services/ResourceRenderingService";

const SERVER_URL = "http://localhost:9001";
export class ClientGameSocketEvents {
  /**
   * Emit game_start event to server with characterType only
   */
  public emitGameStart(data: { characterType: string }): void {
    this.socket.emit("game_start", data);
  }
  private socket: Socket;
  private playerRenderingService: PlayerRenderingService;
  private resourceRenderingService: ResourceRenderingService;
  private inventoryRenderingService: any;

  constructor(
    playerRenderingService: PlayerRenderingService,
    resourceRenderingService: ResourceRenderingService,
    inventoryRenderingService: any
  ) {
    this.playerRenderingService = playerRenderingService;
    this.resourceRenderingService = resourceRenderingService;
    this.inventoryRenderingService = inventoryRenderingService;
    this.socket = io(SERVER_URL);

    this.registerEvents();
  }

  /**
   * Emit game_stopped event to server
   */
  public emitGameStopped(data: { characterType: string }): void {
    this.socket.emit("game_stopped", data);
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

  // Emit game pause event
  public emitGamePause(): void {
    this.socket.emit("game_pause");
  }

  // Emit game resume event
  public emitGameResume(): void {
    this.socket.emit("game_resume");
  }

  private registerEvents(): void {
    // Initial game state from server
    this.socket.on("game_started", (data) => {
      if (data.gameState && data.gameState.players) {
        this.playerRenderingService.renderPlayers(data.gameState.players);
      }
    });

    // Game state updates from the server broadcast
    this.socket.on("game_state_updated", (data) => {
      if (data.gameState && data.gameState.players) {
        this.playerRenderingService.renderPlayers(data.gameState.players);
      }
    });

    // Optionally handle move rejections
    this.socket.on("move_rejected", (data) => {
      console.warn("Move rejected:", data);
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

    //TODO: probably don't need this anymore
  /**
   * Update visuals based on server state
   */
  private applyServerState(players: Player[]): void {
    // Track which players are present
    const serverPlayerIds = new Set(players.map((p) => p.id));

    // Update or create player visuals
    players.forEach((player) => {
      if (this.playerRenderingService) {
        // Always call createPlayerElement for new players
        if (!this.playerRenderingService["playerElements"]?.has(player.id)) {
          this.playerRenderingService.createPlayerElement(player);
        } else {
          this.playerRenderingService.updatePlayerElement(player);
        }
      }
    });

    // Remove visuals for players no longer present
    if (this.playerRenderingService) {
      this.playerRenderingService["playerElements"]?.forEach((_, playerId) => {
        if (!serverPlayerIds.has(playerId)) {
          this.playerRenderingService.removePlayerElement(playerId);
        }
      });
    }
  }
}
