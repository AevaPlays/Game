import { GameStats } from "../../classes/GameEngine";

export interface FpsData {
  fps: number;
  lastUpdate: number;
}

export class StatsService {
  // Static methods for general stats
  /**
   * Format FPS value for display
   */
  static formatFPS(stats: GameStats | FpsData): string {
    return `${Math.round(stats.fps)}`;
  }

  /**
   * Get performance status based on FPS
   */
  static getPerformanceStatus(fps: number): { color: string; status: string } {
    if (fps >= 55) return { color: "#00ff00", status: "Excellent" };
    if (fps >= 45) return { color: "#ffff00", status: "Good" };
    if (fps >= 30) return { color: "#ff8800", status: "Fair" };
    return { color: "#ff0000", status: "Poor" };
  }

  // Instance properties and methods for FPS measurement
  private frameCount: number = 0;
  private lastFpsUpdate: number = performance.now();
  private isRunning: boolean = false;
  private stats: FpsData = {
    fps: 0,
    lastUpdate: performance.now(),
  };
  private onFpsUpdate: ((stats: FpsData) => void) | null = null;

  constructor(onFpsUpdate?: (stats: FpsData) => void) {
    this.onFpsUpdate = onFpsUpdate || null;
  }

  /**
   * Get current FPS data
   */
  getStats(): FpsData {
    return { ...this.stats };
  }

  /**
   * Set callback for FPS updates
   */
  setFpsUpdateCallback(callback: (stats: FpsData) => void): void {
    this.onFpsUpdate = callback;
  }

  /**
   * Start measuring FPS
   */
  startMeasuring(): void {
    this.isRunning = true;
    this.frameCount = 0;
    this.lastFpsUpdate = performance.now();
    this.stats.lastUpdate = performance.now();
    requestAnimationFrame(this.measureFrame);
  }

  /**
   * Stop measuring FPS
   */
  stopMeasuring(): void {
    this.isRunning = false;
  }

  /**
   * Reset FPS counter
   */
  reset(): void {
    this.frameCount = 0;
    this.stats.fps = 0;
    this.lastFpsUpdate = performance.now();
    this.stats.lastUpdate = performance.now();
  }

  /**
   * Measure visual FPS using requestAnimationFrame
   */
  private measureFrame = (timestamp: number): void => {
    // Update stats directly as this runs at browser's natural refresh rate
    this.frameCount++;

    // Update FPS every second
    if (timestamp - this.lastFpsUpdate >= 1000) {
      this.stats.fps = Math.round((this.frameCount * 1000) / (timestamp - this.lastFpsUpdate));
      this.frameCount = 0;
      this.lastFpsUpdate = timestamp;

      // Notify listeners if any
      if (this.onFpsUpdate) {
        this.onFpsUpdate(this.getStats());
      }
    }

    this.stats.lastUpdate = timestamp;

    // Request next frame (runs at browser's natural refresh rate)
    if (this.isRunning) {
      requestAnimationFrame(this.measureFrame);
    }
  };
}
