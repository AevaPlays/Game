/**
 * TileRenderingService handles rendering a tile-based floor using DOM elements.
 * Each tile is 32x32px and uses a tile sheet image.
 */
export interface Tile {
  x: number;
  y: number;
  type: string; // e.g., "top-left", "middle", "bottom-right"
}

export class TileRenderingService {
  private container: HTMLElement;
  private tileElements: HTMLElement[][] = [];
  private tileWidth: number = 46;
  private tileHeight: number = 48;
  private tileSheetUrl: string = "images/TileSets/Hills.png";

  private tileMap: Record<string, { sx: number; sy: number }> = {
    // 3x3 grid
    "top-left": { sx: 0, sy: 0 },
    top: { sx: 46, sy: 0 },
    "top-right": { sx: 92, sy: 0 },
    left: { sx: 0, sy: 48 },
    middle: { sx: 46, sy: 48 },
    right: { sx: 92, sy: 48 },
    "bottom-left": { sx: 0, sy: 96 },
    bottom: { sx: 46, sy: 96 },
    "bottom-right": { sx: 92, sy: 96 },
  };

  constructor(container: HTMLElement) {
    this.container = container;
    this.container.style.position = "relative";
  }

  /**
   * Render a floor grid of specified width and height.
   * @param width The number of tiles wide the floor should be.
   * @param height The number of tiles high the floor should be.
   */
  public renderFloor(): void {
    const width = 18; // Adjusted to fit your game area
    const height = 12; // Adjusted to fit your game area

    for (let y = 0; y < height; y++) {
      const row: HTMLElement[] = [];
      for (let x = 0; x < width; x++) {
        const tileType = this.getTileType(x, y, width, height);
        const el = this.createTileElement(tileType, x, y);
        this.container.appendChild(el);
        row.push(el);
      }
      this.tileElements.push(row);
    }
  }

  /**
   * Determine which tile type to use based on position
   */
  private getTileType(x: number, y: number, width: number, height: number): string {
    // Top row
    if (y === 0) {
      if (x === 0) return "top-left";
      if (x === width - 1) return "top-right";
      return "top";
    }
    
    // Bottom row
    if (y === height - 1) {
      if (x === 0) return "bottom-left";
      if (x === width - 1) return "bottom-right";
      return "bottom";
    }

    // Middle rows
    if (x === 0) return "left";
    if (x === width - 1) return "right";
    return "middle";
  }

  private createTileElement(type: string, x: number, y: number): HTMLElement {
    const el = document.createElement("div");
    el.style.position = "absolute";
    el.style.width = `${this.tileWidth}px`;
    el.style.height = `${this.tileHeight}px`;
    el.style.left = `${x * this.tileWidth}px`;
    el.style.top = `${y * this.tileHeight}px`;
    el.style.zIndex = "0";

    const coords = this.tileMap[type];
    if (!coords) {
      console.error(`Unknown tile type: ${type}`);
      return el;
    }

    el.style.backgroundImage = `url(${this.tileSheetUrl})`;
    el.style.backgroundPosition = `-${coords.sx}px -${coords.sy}px`;
    el.style.backgroundSize = `${this.tileWidth * 3}px ${this.tileHeight * 3}px`;

    return el;
  }
}