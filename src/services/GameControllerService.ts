import { GameEngine, GameConfig } from "../classes/GameEngine";
import { CharacterType, Player } from "../shared/types/PlayerTypes";
import { StatsService, FpsData } from "./StatsService";

export class GameControllerService {
  private gameEngine: GameEngine | null = null;
  private statsService: StatsService = new StatsService();
  /**
   * Initialize a new game engine instance
   */
  initialize(
    container: HTMLElement,
    config: Partial<GameConfig> = {},
    characterType: CharacterType = "Wizard"
  ): GameEngine {
    // Clean up any existing engine
    this.cleanup();

    // Create new engine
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
    // Set the callback on our stats service
    this.statsService.setFpsUpdateCallback(callback);

    // Start measuring FPS
    this.statsService.startMeasuring();
  }

  /**
   * Clean up all resources
   */
  cleanup(): void {
    // Stop measuring FPS
    this.statsService.stopMeasuring();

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
    if (this.gameEngine) {
      this.gameEngine.start();
    }
  }

  /**
   * Stop the game engine
   */
  stop(): void {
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
    return this.gameEngine ? this.gameEngine.getPlayers() : [];
  }
}
