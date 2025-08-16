import { Player, Position, PlayerMovement, CharacterType } from "../shared/types/PlayerTypes";
import { movePlayer, updatePlayerPosition } from "../shared/gameLogic/playerUtils";

export interface GameConfig {
  width: number; // game world width
  height: number; // game world height
  targetFPS: number; // target frames per second
  playerSpeed: number; // player movement speed
}

export interface GameStats {
  fps: number;
  frameTime: number;
  lastUpdate: number;
}

export class GameEngine {
  private container: HTMLElement;
  private config: GameConfig;
  private isRunning: boolean = false;
  private animationFrameId: number | null = null;

  // Game state
  private players: Map<number, Player> = new Map();
  private playerElements: Map<number, HTMLElement> = new Map();

  // Input handling
  private pressedKeys: Set<string> = new Set();
  private currentPlayerId: number = 1; // For single player MVP

  // Performance monitoring
  private stats: GameStats = {
    fps: 0,
    frameTime: 0,
    lastUpdate: performance.now(),
  };
  private frameCount: number = 0;
  private lastFpsUpdate: number = performance.now();

  constructor(container: HTMLElement, config: Partial<GameConfig> = {}) {
    this.container = container;
    this.config = {
      width: 800,
      height: 600,
      targetFPS: 60,
      playerSpeed: 5,
      ...config,
    };

    this.setupContainer();
    this.setupInputHandlers();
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

    const player: Player = {
      id: playerId,
      charactername: characterType,
      position: { x: this.config.width / 2, y: this.config.height / 2 },
      score: 0,
      inventory: [],
      isHost: playerId === 1,
      isConnected: true,
    };

    this.players.set(playerId, player);
    this.createPlayerElement(player);

    console.log(`Player ${playerId} added. Total players:`, this.players.size);
    console.log(
      `DOM elements with .game-player:`,
      this.container.querySelectorAll(".game-player").length
    );

    return player;
  }

  public removePlayer(playerId: number): void {
    const element = this.playerElements.get(playerId);
    if (element) {
      element.remove();
    }
    this.playerElements.delete(playerId);
    this.players.delete(playerId);
  }

  private createPlayerElement(player: Player): void {
    const element = document.createElement("div");
    element.className = "game-player";
    element.style.position = "absolute";
    element.style.width = "30px";
    element.style.height = "30px";
    element.style.borderRadius = "50%";
    element.style.backgroundColor = this.getPlayerColor(player.charactername as CharacterType);
    element.style.border = "3px solid #333";
    // Center the element by subtracting half its size
    element.style.transform = `translate3d(${player.position.x - 15}px, ${player.position.y - 15}px, 0)`;
    element.style.transition = "none"; // Disable CSS transitions for smooth movement
    element.style.willChange = "transform"; // Optimize for frequent changes

    // Add character indicator
    element.textContent = player.charactername.charAt(0);
    element.style.display = "flex";
    element.style.alignItems = "center";
    element.style.justifyContent = "center";
    element.style.fontWeight = "bold";
    element.style.fontSize = "16px";
    element.style.color = "white";
    element.style.textShadow = "1px 1px 2px rgba(0,0,0,0.8)";

    this.container.appendChild(element);
    this.playerElements.set(player.id, element);
  }

  private getPlayerColor(characterType: CharacterType): string {
    const colors = {
      Wizard: "#8A2BE2",
      Knight: "#4682B4",
      Archer: "#228B22",
      Warrior: "#DC143C",
      Mage: "#9932CC",
      Rogue: "#2F4F4F",
    };
    return colors[characterType] || "#FF0000";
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

  private constrainPosition(position: Position): Position {
    const playerRadius = 15; // Half of player width/height
    return {
      x: Math.max(playerRadius, Math.min(this.config.width - playerRadius, position.x)),
      y: Math.max(playerRadius, Math.min(this.config.height - playerRadius, position.y)),
    };
  }

  private updatePlayer(playerId: number, deltaTime: number): void {
    const player = this.players.get(playerId);
    if (!player) return;

    const movement = this.getCurrentMovement();
    if (movement.isMoving && movement.direction) {
      // Calculate speed based on delta time for consistent movement
      const speed = this.config.playerSpeed * (deltaTime / 16.67); // Normalize to 60 FPS
      const updatedPlayer = movePlayer(player, movement.direction, speed);

      // Apply boundary constraints
      const constrainedPosition = this.constrainPosition(updatedPlayer.position);
      const finalPlayer = updatePlayerPosition(updatedPlayer, constrainedPosition);

      this.players.set(playerId, finalPlayer);
      this.updatePlayerElement(finalPlayer);
    }
  }

  private updatePlayerElement(player: Player): void {
    const element = this.playerElements.get(player.id);
    if (element) {
      // Use transform3d for GPU acceleration, centered positioning
      element.style.transform = `translate3d(${player.position.x - 15}px, ${player.position.y - 15}px, 0)`;
    }
  }

  // Visual FPS measurement
  private measureVisualFps = (timestamp: number): void => {
    // Update stats directly as this runs at browser's natural refresh rate
    this.frameCount++;
    const deltaTime = currentTime - this.stats.lastUpdate;
    this.stats.frameTime = deltaTime;

    // Update FPS every second
    if (timestamp - this.lastFpsUpdate >= 1000) {
      this.stats.fps = Math.round((this.frameCount * 1000) / (timestamp - this.lastFpsUpdate));
      this.frameCount = 0;
      this.lastFpsUpdate = timestamp;
    }

    // Request next frame (runs at browser's natural refresh rate)
    if (this.isRunning) {
      requestAnimationFrame(this.measureVisualFps);
    }
  };

  private gameLoop = (currentTime: number): void => {
    if (!this.isRunning) return;

    const deltaTime = currentTime - this.stats.lastUpdate;

    // Update all players
    this.players.forEach((_, playerId) => {
      this.updatePlayer(playerId, deltaTime);
    });

    // Update performance stats
    this.updateStats(currentTime);

    // Schedule next frame
    this.animationFrameId = requestAnimationFrame(this.gameLoop);
  };

  public start(): void {
    if (this.isRunning) return;

    this.isRunning = true;
    this.container.focus(); // Enable keyboard input
    this.stats.lastUpdate = performance.now();
    this.lastFpsUpdate = performance.now();

    // Start the game logic loop
    this.animationFrameId = requestAnimationFrame(this.gameLoop);

    // Start the separate visual FPS measurement
    requestAnimationFrame(this.measureVisualFps);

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
    return { ...this.stats };
  }

  public getPlayers(): Player[] {
    return Array.from(this.players.values());
  }

  public cleanup(): void {
    this.stop();
    // Remove all player elements from DOM
    this.playerElements.forEach((element) => {
      if (element.parentNode) {
        element.parentNode.removeChild(element);
      }
    });
    this.playerElements.clear();
    this.players.clear();

    // Clear all game-player elements as backup cleanup
    const existingPlayers = this.container.querySelectorAll(".game-player");
    existingPlayers.forEach((element) => {
      if (element.parentNode) {
        element.parentNode.removeChild(element);
      }
    });
  }
}
