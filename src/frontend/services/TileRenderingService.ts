// TileRenderingService handles rendering a tile-based floor using DOM elements.
export interface Tile {
  x: number;
  y: number;
  type: string; // e.g., "top-left", "middle", "bottom-right"
}

export interface TileRenderingOptions {
  tileWidth?: number;
  tileHeight?: number;
  tileSheetUrl?: string;
}

export class TileRenderingService {
  private container: HTMLElement;
  private tileElements: HTMLElement[][] = [];
  private tileWidth: number;
  private tileHeight: number;
  private tileSheetUrl: string;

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

  constructor(container: HTMLElement, options: TileRenderingOptions = {}) {
    this.container = container;
    this.container.style.position = "relative";

    // Allow overrides
    this.tileWidth = options.tileWidth ?? 46;
    this.tileHeight = options.tileHeight ?? 48;
    this.tileSheetUrl = options.tileSheetUrl ?? "images/TileSets/Hills.png";
  }

  /**
   * Render a floor grid of specified width and height.
   */
  public renderFloor(): void {
    const width = 18; // Adjust to fit game area
    const height = 13;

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

  private getTileType(x: number, y: number, width: number, height: number): string {
    if (y === 0) {
      if (x === 0) return "top-left";
      if (x === width - 1) return "top-right";
      return "top";
    }
    if (y === height - 1) {
      if (x === 0) return "bottom-left";
      if (x === width - 1) return "bottom-right";
      return "bottom";
    }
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

  /**
   * Cleanup tiles from container
   */
  public cleanup(): void {
    this.container.innerHTML = "";
    this.tileElements = [];
  }
}
