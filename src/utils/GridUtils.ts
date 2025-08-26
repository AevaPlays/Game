import { Position } from "../shared/types/PlayerTypes";

export class GridUtils {
  /**
   * Convert grid coordinates to a unique string key
   */
  static gridToKey(x: number, y: number): string {
    return `${x},${y}`;
  }

  /**
   * Convert a grid key string back to coordinates
   */
  static keyToGrid(key: string): { x: number; y: number } {
    const [x, y] = key.split(",").map(Number);
    return { x, y };
  }

  /**
   * Convert grid coordinates to pixel position (centered in cell)
   */
  static gridToPixel(gridX: number, gridY: number, gridSize: number): Position {
    return {
      x: gridX * gridSize + gridSize / 2,
      y: gridY * gridSize + gridSize / 2,
    };
  }

  /**
   * Convert pixel coordinates to grid position
   */
  static pixelToGrid(x: number, y: number, gridSize: number): { x: number; y: number } {
    return {
      x: Math.floor(x / gridSize),
      y: Math.floor(y / gridSize),
    };
  }
}
