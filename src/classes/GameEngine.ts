import { Player, PlayerMovement, CharacterType } from "../shared/types/PlayerTypes";
import { GridUtils } from "../utils/GridUtils";
import { PlayerService } from "../services/PlayerService";

export interface GameConfig {
  width: number; // game world width
  height: number; // game world height
  targetFPS: number; // target frames per second
  playerSpeed: number; // player movement speed
}

export interface GameStats {
  fps: number; // Visual rendering FPS (target: 60+ FPS)
  lastUpdate: number;
}
export class GameEngine {
  private container: HTMLElement;
  private config: GameConfig;
  private isRunning: boolean = false;
  private animationFrameId: number | null = null;

  // Services
  private playerService: PlayerService;

  // Grid system
  private gridSize: number = 32; // Size of each cell in pixels
  private gridWidth: number;
  private gridHeight: number;
  private grid: Map<string, number> = new Map(); // Track occupied cells: "x,y" -> playerId

  // Game state (local references for compatibility)
  private players: Map<number, Player> = new Map();

  // Input handling
  private pressedKeys: Set<string> = new Set();
  private currentPlayerId: number = 1; // For single player MVP

  // Time tracking
  private lastUpdate: number = performance.now();

  constructor(container: HTMLElement, config: Partial<GameConfig> = {}) {
    this.container = container;
    this.config = {
      width: 800,
      height: 600,
      targetFPS: 60,
      playerSpeed: 5,
      ...config,
    };

    // Calculate grid dimensions
    this.gridWidth = Math.floor(this.config.width / this.gridSize);
    this.gridHeight = Math.floor(this.config.height / this.gridSize);

    this.setupContainer();
    this.setupInputHandlers();

    // Initialize services
    this.playerService = new PlayerService(this.container, this.gridSize);
  }

  private setupContainer(): void {
    console.log(
      "Setting up container, existing game-player elements:",
      this.container.querySelectorAll(".game-player").length
    );

    // Clear any existing game elements
    this.container.innerHTML = "";

    this.container.style.position = "relative";
    this.container.style.width = `${this.config.width}px`;
    this.container.style.height = `${this.config.height}px`;
    this.container.style.backgroundColor = "#00AA00"; // Plain green screen
    this.container.style.overflow = "hidden";
    this.container.style.border = "2px solid #333";
    this.container.tabIndex = 0; // Make focusable for keyboard events

    console.log(
      "Container setup complete, elements after clear:",
      this.container.querySelectorAll(".game-player").length
    );
  }

  private setupInputHandlers(): void {
    // Keyboard event listeners
    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      this.pressedKeys.add(e.code);
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      e.preventDefault();
      this.pressedKeys.delete(e.code);
    };

    // Focus container and add listeners
    this.container.addEventListener("keydown", handleKeyDown);
    this.container.addEventListener("keyup", handleKeyUp);

    // Cleanup stored for later
    this.cleanup = () => {
      this.container.removeEventListener("keydown", handleKeyDown);
      this.container.removeEventListener("keyup", handleKeyUp);
      if (this.animationFrameId) {
        cancelAnimationFrame(this.animationFrameId);
      }
    };
  }

  public addPlayer(characterType: CharacterType, playerId: number = this.currentPlayerId): Player {
    console.log(
      `Adding player ${playerId} (${characterType}). Current players:`,
      this.players.size
    );

    // Check if player already exists and remove it
    if (this.players.has(playerId)) {
      console.log(`Removing existing player ${playerId}`);
      this.removePlayer(playerId);
    }

    // Start player at center of grid
    const gridX = Math.floor(this.gridWidth / 2);
    const gridY = Math.floor(this.gridHeight / 2);

    // Use PlayerService to create the player
    const player = this.playerService.addPlayer(characterType, playerId, gridX, gridY);

    // Mark grid cell as occupied
    this.grid.set(GridUtils.gridToKey(gridX, gridY), playerId);

    // Keep a reference in the local players map for compatibility
    this.players.set(playerId, player);

    console.log(`Player ${playerId} added. Total players:`, this.players.size);

    return player;
  }

  public removePlayer(playerId: number): void {
    // Get player before removing to access grid position
    const player = this.players.get(playerId);
    if (player) {
      // Free grid cell
      this.grid.delete(GridUtils.gridToKey(player.gridPosition.x, player.gridPosition.y));
    }

    // Use PlayerService to remove the player's visual element
    this.playerService.removePlayer(playerId);

    // Remove from local players map
    this.players.delete(playerId);
  }

  private getCurrentMovement(): PlayerMovement {
    let direction: "up" | "down" | "left" | "right" | null = null;

    // Priority system for diagonal movement (last pressed wins)
    if (this.pressedKeys.has("ArrowUp") || this.pressedKeys.has("KeyW")) {
      direction = "up";
    }
    if (this.pressedKeys.has("ArrowDown") || this.pressedKeys.has("KeyS")) {
      direction = "down";
    }
    if (this.pressedKeys.has("ArrowLeft") || this.pressedKeys.has("KeyA")) {
      direction = "left";
    }
    if (this.pressedKeys.has("ArrowRight") || this.pressedKeys.has("KeyD")) {
      direction = "right";
    }

    return {
      direction,
      isMoving: direction !== null,
    };
  }

  private updatePlayer(playerId: number, _deltaTime: number): void {
    const player = this.players.get(playerId);
    if (!player) return;

    const movement = this.getCurrentMovement();
    if (movement.isMoving && movement.direction) {
      // Calculate new grid position based on direction
      const newGridPos = { ...player.gridPosition };

      switch (movement.direction) {
        case "up":
          if (newGridPos.y > 0) newGridPos.y--;
          break;
        case "down":
          if (newGridPos.y < this.gridHeight - 1) newGridPos.y++;
          break;
        case "left":
          if (newGridPos.x > 0) newGridPos.x--;
          break;
        case "right":
          if (newGridPos.x < this.gridWidth - 1) newGridPos.x++;
          break;
      }

      // Check if the new cell is free
      const gridKey = GridUtils.gridToKey(newGridPos.x, newGridPos.y);
      if (this.grid.has(gridKey) && this.grid.get(gridKey) !== player.id) {
        // Cell is occupied by another entity, don't move
        return;
      }

      // Update grid map - remove from old position
      this.grid.delete(GridUtils.gridToKey(player.gridPosition.x, player.gridPosition.y));

      // Use PlayerService to update player position
      this.playerService.updatePlayerPosition(playerId, newGridPos);

      // Update our local reference
      const updatedPlayer = this.playerService.getPlayer(playerId);
      if (updatedPlayer) {
        this.players.set(playerId, updatedPlayer);
      }

      // Mark new grid cell as occupied
      this.grid.set(gridKey, player.id);
    }
  }

  // FPS measurement moved to StatsService

  private gameLoop = (currentTime: number): void => {
    if (!this.isRunning) return;

    const deltaTime = currentTime - this.lastUpdate;
    this.lastUpdate = currentTime;

    // Update all players
    this.players.forEach((_, playerId) => {
      this.updatePlayer(playerId, deltaTime);
    });

    // Schedule next frame with a slight delay to limit grid movement frequency
    // This helps prevent overwhelming input and gives CSS transitions time to complete
    setTimeout(() => {
      this.animationFrameId = requestAnimationFrame(this.gameLoop);
    }, 1000 / 10); // Limit grid movements to about 10 per second
  };

  public start(): void {
    if (this.isRunning) return;

    this.isRunning = true;
    this.container.focus(); // Enable keyboard input
    this.lastUpdate = performance.now();

    // Start the game logic loop
    this.animationFrameId = requestAnimationFrame(this.gameLoop);

    console.log("GameEngine started");
  }

  public stop(): void {
    this.isRunning = false;
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    console.log("GameEngine stopped");
  }

  public getStats(): GameStats {
    // This method remains for compatibility, but FPS tracking is now in StatsService
    return {
      fps: 0,
      lastUpdate: this.lastUpdate,
    };
  }

  public getPlayers(): Player[] {
    // Use PlayerService to get all players
    return this.playerService.getPlayers();
  }

  public cleanup(): void {
    this.stop();

    // Use PlayerService to clean up player elements
    this.playerService.cleanup();

    // Clear our local references
    this.players.clear();

    // Clear grid
    this.grid.clear();
  }
}
