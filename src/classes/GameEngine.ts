import { Player, CharacterType } from "../shared/types/PlayerTypes";
import { PlayerService } from "../services/PlayerService";
import { GridService } from "../services/GridService";
import { GameLoopService } from "../services/GameLoopService";
import { InputService } from "../services/InputService";
import { ResourceService } from "../services/ResourceService";
import { ResourceManager } from "../services/ResourceManager";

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

  // Services
  private playerService: PlayerService;
  private gridService: GridService;
  private gameLoopService: GameLoopService;
  private inputService: InputService;
  private resourceService: ResourceService;
  private resourceManager: ResourceManager;

  // Game state (local references for compatibility)
  private players: Map<number, Player> = new Map();
  private currentPlayerId: number = 1; // For single player MVP

  constructor(
    container: HTMLElement,
    config: Partial<GameConfig> = {},
    onInputChange?: (playerId: number, direction: string | null, isMoving: boolean) => void
  ) {
    this.container = container;
    this.config = {
      width: 800,
      height: 600,
      targetFPS: 60,
      playerSpeed: 5,
      ...config,
    };

    this.setupContainer();

    // Initialize services
    this.gridService = new GridService(this.config.width, this.config.height, 32);
    this.playerService = new PlayerService(this.container, 32);
    this.inputService = new InputService(this.container, onInputChange);
    this.gameLoopService = new GameLoopService(this.updateGame.bind(this), 10);
    this.resourceService = new ResourceService(this.container, 32);
    this.resourceManager = new ResourceManager(
      this.resourceService,
      this.gridService,
      this.playerService,
      {
        spawnInterval: 3000,
        maxResourcesOnMap: 8,
      }
    );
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

    // Find a free cell in the center of the grid
    const { width, height } = this.gridService.getGridDimensions();
    const preferredX = Math.floor(width / 2);
    const preferredY = Math.floor(height / 2);
    const { x: gridX, y: gridY } = this.gridService.findFreeCell(preferredX, preferredY);

    // Use PlayerService to create the player
    const player = this.playerService.addPlayer(characterType, playerId, gridX, gridY);

    // Mark grid cell as occupied
    this.gridService.occupyCell(gridX, gridY, playerId);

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
      this.gridService.freeCell(player.gridPosition.x, player.gridPosition.y);
    }

    // Use PlayerService to remove the player's visual element
    this.playerService.removePlayer(playerId);

    // Remove from local players map
    this.players.delete(playerId);
  }

  /**
   * Update game state - called by the game loop service
   * @param deltaTime Time since last update
   */
  private updateGame(deltaTime: number): void {
    /* TEMPORARY TEST: Create artificial load to test FPS counter
    const iterations = 2000000; 
    let _temp = 0;
    for (let i = 0; i < iterations; i++) {
      _temp += Math.sin(i) * Math.cos(i);
    } */

    // Update all players
    this.players.forEach((_, playerId) => {
      this.updatePlayer(playerId, deltaTime);
    });

    // Handle all resource logic
    this.resourceManager.update(this.players);
  }

  private updatePlayer(playerId: number, _deltaTime: number): void {
    const player = this.players.get(playerId);
    if (!player) return;

    // Get movement for this specific player
    const movement = this.inputService.getPlayerMovement(playerId);
    if (movement.isMoving && movement.direction) {
      // Calculate new grid position based on direction
      const newGridPos = { ...player.gridPosition };
      const { width, height } = this.gridService.getGridDimensions();

      switch (movement.direction) {
        case "up":
          if (newGridPos.y > 0) newGridPos.y--;
          break;
        case "down":
          if (newGridPos.y < height - 1) newGridPos.y++;
          break;
        case "left":
          if (newGridPos.x > 0) newGridPos.x--;
          break;
        case "right":
          if (newGridPos.x < width - 1) newGridPos.x++;
          break;
      }

      // Try to move the player on the grid
      if (
        this.gridService.moveEntity(
          player.gridPosition.x,
          player.gridPosition.y,
          newGridPos.x,
          newGridPos.y,
          playerId
        )
      ) {
        // Use PlayerService to update player position
        this.playerService.updatePlayerPosition(playerId, newGridPos);

        // Update our local reference
        const updatedPlayer = this.playerService.getPlayer(playerId);
        if (updatedPlayer) {
          this.players.set(playerId, updatedPlayer);
        }
      }
    }
  }

  public start(): void {
    // Focus the input container to capture keyboard input
    this.inputService.focus();

    // Start the game loop service
    this.gameLoopService.start();

    console.log("GameEngine started");
  }

  public stop(): void {
    // Stop the game loop service
    this.gameLoopService.stop();

    console.log("GameEngine paused");
  }

  public getStats(): GameStats {
    // This method remains for compatibility, but FPS tracking is now in StatsService
    return {
      fps: 0,
      lastUpdate: this.gameLoopService.getLastUpdateTime(),
    };
  }

  public getPlayers(): Player[] {
    // Use PlayerService to get all players
    return this.playerService.getPlayers();
  }

  /**
   * Set remote player input (from network)
   * @param playerId The player ID to set input for
   * @param direction The movement direction
   * @param isMoving Whether the player is moving
   */
  public setRemotePlayerInput(playerId: number, direction: string | null, isMoving: boolean): void {
    this.inputService.setRemotePlayerMovement(playerId, {
      direction: direction as "up" | "down" | "left" | "right" | null,
      isMoving,
    });
  }

  public cleanup(): void {
    this.stop();

    // Clean up all services
    this.playerService.cleanup();
    this.inputService.cleanup();

    // Clear our local references
    this.players.clear();

    // Clear grid
    this.gridService.clear();
  }
}
