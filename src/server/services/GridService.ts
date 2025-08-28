import { GridUtils } from "../../utils/GridUtils";

export class GridService {
  private gridSize: number;
  private gridWidth: number;
  private gridHeight: number;
  private grid: Map<string, number> = new Map(); // Track occupied cells: "x,y" -> entityId

  constructor(width: number, height: number, gridSize: number = 32) {
    this.gridSize = gridSize;
    this.gridWidth = Math.floor(width / gridSize);
    this.gridHeight = Math.floor(height / gridSize);
  }

  /**
   * Check if a grid cell is free
   */
  public isCellFree(x: number, y: number): boolean {
    return !this.grid.has(GridUtils.gridToKey(x, y));
  }

  /**
   * Get entity ID at grid position, if any
   */
  public getEntityAtCell(x: number, y: number): number | undefined {
    return this.grid.get(GridUtils.gridToKey(x, y));
  }

  /**
   * Occupy a grid cell with an entity
   */
  public occupyCell(x: number, y: number, entityId: number): void {
    this.grid.set(GridUtils.gridToKey(x, y), entityId);
  }

  /**
   * Free a grid cell
   */
  public freeCell(x: number, y: number): void {
    this.grid.delete(GridUtils.gridToKey(x, y));
  }

  /**
   * Find a free cell, starting from a preferred position
   */
  public findFreeCell(preferredX?: number, preferredY?: number): { x: number; y: number } {
    // If preferred position is specified and free, use it
    if (
      preferredX !== undefined &&
      preferredY !== undefined &&
      this.isCellFree(preferredX, preferredY)
    ) {
      return { x: preferredX, y: preferredY };
    }

    // Otherwise, start from center
    let gridX = Math.floor(this.gridWidth / 2);
    let gridY = Math.floor(this.gridHeight / 2);

    // If center occupied, try expanding outward
    if (!this.isCellFree(gridX, gridY)) {
      // Simple spiral search pattern
      for (let radius = 1; radius < Math.max(this.gridWidth, this.gridHeight); radius++) {
        // Try cells in a square pattern at current radius
        for (let dx = -radius; dx <= radius; dx++) {
          for (let dy = -radius; dy <= radius; dy++) {
            // Only check cells at the current radius (perimeter of square)
            if (Math.abs(dx) === radius || Math.abs(dy) === radius) {
              const testX = gridX + dx;
              const testY = gridY + dy;

              // Check if in bounds and free
              if (
                testX >= 0 &&
                testX < this.gridWidth &&
                testY >= 0 &&
                testY < this.gridHeight &&
                this.isCellFree(testX, testY)
              ) {
                return { x: testX, y: testY };
              }
            }
          }
        }
      }
    }

    // If somehow we didn't find any free cell, return center
    return { x: gridX, y: gridY };
  }

  /**
   * Get grid dimensions
   */
  public getGridDimensions(): { width: number; height: number; cellSize: number } {
    return {
      width: this.gridWidth,
      height: this.gridHeight,
      cellSize: this.gridSize,
    };
  }

  /**
   * Check if position is within grid bounds
   */
  public isInBounds(x: number, y: number): boolean {
    return x >= 0 && x < this.gridWidth && y >= 0 && y < this.gridHeight;
  }

  /**
   * Move entity from one cell to another
   */
  public moveEntity(
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    entityId: number
  ): boolean {
    if (!this.isInBounds(toX, toY)) return false;

    // Check if destination is free or occupied by this entity
    const destKey = GridUtils.gridToKey(toX, toY);
    const currentOccupant = this.grid.get(destKey);
    if (currentOccupant !== undefined && currentOccupant !== entityId) {
      return false; // Destination occupied by different entity
    }

    // Free old cell
    this.freeCell(fromX, fromY);

    // Occupy new cell
    this.occupyCell(toX, toY, entityId);

    return true;
  }

  /**
   * Clear the entire grid
   */
  public clear(): void {
    this.grid.clear();
  }
}
