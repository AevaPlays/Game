/**
 * Service to manage the game animation loop
 */
export class GameLoopService {
  private isRunning: boolean = false;
  private animationFrameId: number | null = null;
  private lastUpdate: number = performance.now();
  private updateCallback: (deltaTime: number) => void;
  private updateInterval: number;

  /**
   * Initialize the GameLoopService
   * @param updateCallback Function to call on each update cycle
   * @param updatesPerSecond Number of updates per second (for movement)
   */
  constructor(updateCallback: (deltaTime: number) => void, updatesPerSecond: number = 10) {
    this.updateCallback = updateCallback;
    this.updateInterval = 1000 / updatesPerSecond;
  }

  /**
   * Start the game loop
   */
  public start(): void {
    if (this.isRunning) return;

    this.isRunning = true;
    this.lastUpdate = performance.now();
    this.animationFrameId = requestAnimationFrame(this.gameLoop);
    console.log("GameLoop started");
  }

  /**
   * Stop the game loop
   */
  public stop(): void {
    this.isRunning = false;
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    console.log("GameLoop stopped");
  }

  /**
   * Check if the game loop is running
   */
  public isActive(): boolean {
    return this.isRunning;
  }

  /**
   * Get the timestamp of the last update
   */
  public getLastUpdateTime(): number {
    return this.lastUpdate;
  }

  /**
   * The main game loop that runs on each animation frame
   */
  private gameLoop = (currentTime: number): void => {
    if (!this.isRunning) return;

    const deltaTime = currentTime - this.lastUpdate;
    this.lastUpdate = currentTime;

    // Call the update function provided by GameEngine
    this.updateCallback(deltaTime);

    // Schedule next frame with throttling for grid-based movement
    setTimeout(() => {
      this.animationFrameId = requestAnimationFrame(this.gameLoop);
    }, this.updateInterval);
  };
}
