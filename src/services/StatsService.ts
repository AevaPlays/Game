import { GameStats } from "../classes/GameEngine";

export class StatsService {
  /**
   * Format FPS value for display
   */
  static formatFPS(stats: GameStats): string {
    return `${Math.round(stats.fps)}`;
  }

  /**
   * Format frame time with fixed precision
   */
  static formatFrameTime(stats: GameStats): string {
    return `${stats.frameTime.toFixed(2)}ms`;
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
}
