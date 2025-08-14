import { GameEngine, GameConfig, GameStats } from "../classes/GameEngine";
import { CharacterType, Player } from "../shared/types/PlayerTypes";

export class GameControllerService {
  private gameEngine: GameEngine | null = null;
  private statsUpdateCallback: ((stats: GameStats) => void) | null = null;
  private statsInterval: number | null = null;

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

    return this.gameEngine;
  }

  /**
   * Start periodic stats updates with callback
   */
  startStatsUpdates(callback: (stats: GameStats) => void): void {
    this.statsUpdateCallback = callback;

    if (this.statsInterval) {
      clearInterval(this.statsInterval);
    }

    this.statsInterval = window.setInterval(() => {
      if (this.gameEngine && this.statsUpdateCallback) {
        this.statsUpdateCallback(this.gameEngine.getStats());
      }
    }, 100);
  }

  /**
   * Clean up all resources
   */
  cleanup(): void {
    if (this.statsInterval) {
      clearInterval(this.statsInterval);
      this.statsInterval = null;
    }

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
