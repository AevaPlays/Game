import { PlayerRenderingService } from "./PlayerRenderingService";
import { ResourceRenderingService } from "./ResourceRenderingService";

/**
 * Service to manage the game animation loop and coordinate rendering
 * Only handles game world objects that need smooth rAF-based rendering
 */
export class GameLoopService {
  private isRunning: boolean = false;
  private animationFrameId: number | null = null;
  private lastUpdate: number = performance.now();
  private updateCallback: (deltaTime: number) => void;
  private updateInterval: number;

  // Rendering services for game world objects only
  private playerRenderingService: PlayerRenderingService | null = null;
  private resourceRenderingService: ResourceRenderingService | null = null;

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
   * Register rendering services that need rAF-based rendering
   */
  public registerRenderingServices(
    playerRenderingService: PlayerRenderingService,
    resourceRenderingService: ResourceRenderingService
  ): void {
    this.playerRenderingService = playerRenderingService;
    this.resourceRenderingService = resourceRenderingService;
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
   * Pause the game loop
   */
  public pause(): void {
    if (!this.isRunning) return;
    this.isRunning = false;
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    console.log("GameLoop paused");
  }

  /**
   * Resume the game loop
   */
  public resume(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    this.lastUpdate = performance.now(); // Reset to avoid large deltaTime
    this.animationFrameId = requestAnimationFrame(this.gameLoop);
    console.log("GameLoop resumed");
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

    // Call the update callback for any logic updates
    if (deltaTime >= this.updateInterval) {
      this.lastUpdate = currentTime - (deltaTime % this.updateInterval);
      this.updateCallback(deltaTime);
    }

    // Always render on every frame for smooth 60fps
    this.renderFrame();

    // Always schedule the next frame immediately
    this.animationFrameId = requestAnimationFrame(this.gameLoop);
  };

  // Render all game world elements
  private renderFrame(): void {
    this.resourceRenderingService?.renderResources();
    this.playerRenderingService?.renderPlayers();
  }
}
