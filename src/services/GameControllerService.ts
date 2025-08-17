import { GameEngine, GameConfig } from "../classes/GameEngine";
import { CharacterType, Player } from "../shared/types/PlayerTypes";
import { StatsService, FpsData } from "./StatsService";

export class GameControllerService {
  private gameEngine: GameEngine | null = null;
  private statsService: StatsService = new StatsService();
  private isServer: boolean;

  constructor() {
    // Detect if running on server (Node.js) vs client (browser)
    this.isServer = typeof window === "undefined" && typeof document === "undefined";
  }

  /**
   * Initialize a new game engine instance
   */
  initialize(
    container?: HTMLElement, // Make optional for server
    config: Partial<GameConfig> = {},
    characterType: CharacterType = "Wizard"
  ): GameEngine | null {
    // Clean up any existing engine
    this.cleanup();

    if (this.isServer) {
      console.log("Server mode: Skipping GameEngine creation (no DOM available)");
      return null;
    }

    if (!container) {
      console.warn("Client mode: Container required for GameEngine");
      return null;
    }

    // Create new engine (client-side only)
    this.gameEngine = new GameEngine(container, config);
    this.gameEngine.addPlayer(characterType);

    // Initialize stats service
    this.statsService = new StatsService();

    return this.gameEngine;
  }

  /**
   * Start periodic stats updates with callback
   */
  startStatsUpdates(callback: (stats: FpsData) => void): void {
    if (this.isServer) {
      console.log("Server mode: Skipping stats updates (no rendering)");
      return;
    }

    // Set the callback on our stats service
    this.statsService.setFpsUpdateCallback(callback);

    // Start measuring FPS
    this.statsService.startMeasuring();
  }

  /**
   * Clean up all resources
   */
  cleanup(): void {
    if (!this.isServer) {
      // Stop measuring FPS
      this.statsService.stopMeasuring();
    }

    // Clean up game engine
    if (this.gameEngine) {
      this.gameEngine.cleanup();
      this.gameEngine = null;
    }
  }

  /**
   * Start the game engine
   */
  start(): void {
    if (this.isServer) {
      console.log("Server mode: Game logic would start here");
      return;
    }

    if (this.gameEngine) {
      this.gameEngine.start();
    }
  }

  /**
   * Stop the game engine
   */
  stop(): void {
    if (this.isServer) {
      console.log("Server mode: Game logic would stop here (future implementation)");
      return;
    }

    if (this.gameEngine) {
      this.gameEngine.stop();
    }
  }

  /**
   * Get the current game engine instance
   */
  getEngine(): GameEngine | null {
    return this.gameEngine;
  }

  /**
   * Get the current players
   */
  getPlayers(): Player[] {
    if (this.isServer) {
      // Future: return server-side player data
      return [];
    }
    return this.gameEngine ? this.gameEngine.getPlayers() : [];
  }

  /**
   * Check if running on server
   */
  isServerMode(): boolean {
    return this.isServer;
  }
}
