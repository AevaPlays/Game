import { GameEngine } from "../classes/GameEngine";
import { AVAILABLE_CHARACTERS } from "../shared/types/PlayerTypes";

export class GameDemo {
  private gameEngine: GameEngine | null = null;
  private statsElement: HTMLElement | null = null;

  public init(): void {
    // Create game container
    const gameContainer = document.createElement("div");
    gameContainer.id = "game-container";
    gameContainer.style.margin = "20px auto";
    gameContainer.style.display = "block";

    // Create stats display
    this.statsElement = document.createElement("div");
    this.statsElement.id = "game-stats";
    this.statsElement.style.padding = "10px";
    this.statsElement.style.fontFamily = "monospace";
    this.statsElement.style.backgroundColor = "#333";
    this.statsElement.style.color = "#00ff00";
    this.statsElement.style.marginBottom = "10px";
    this.statsElement.style.textAlign = "center";

    // Create instructions
    const instructions = document.createElement("div");
    instructions.innerHTML = `
      <h3>Game Demo - Movement Test</h3>
      <p><strong>Controls:</strong> Arrow Keys or WASD to move</p>
      <p><strong>Character:</strong> ${AVAILABLE_CHARACTERS[0]} (Wizard)</p>
      <p>Click on the green game area and use keyboard to move the character.</p>
    `;
    instructions.style.textAlign = "center";
    instructions.style.marginBottom = "10px";

    // Add to page
    document.body.appendChild(instructions);
    document.body.appendChild(this.statsElement);
    document.body.appendChild(gameContainer);

    // Initialize game engine
    this.gameEngine = new GameEngine(gameContainer, {
      width: 800,
      height: 600,
      playerSpeed: 200, // pixels per second
    });

    // Add a player (Wizard by default)
    this.gameEngine.addPlayer(AVAILABLE_CHARACTERS[0]);

    // Start the game
    this.gameEngine.start();

    // Start stats update loop
    this.updateStats();

    console.log("Game demo initialized successfully");
  }

  private updateStats(): void {
    if (!this.gameEngine || !this.statsElement) return;

    const stats = this.gameEngine.getStats();
    const players = this.gameEngine.getPlayers();

    this.statsElement.innerHTML = `
      FPS: ${stats.fps} | Frame Time: ${stats.frameTime.toFixed(2)}ms | 
      Players: ${players.length} | 
      ${players.length > 0 ? `Position: (${Math.round(players[0].position.x)}, ${Math.round(players[0].position.y)})` : ""}
    `;

    // Update every 100ms for smooth stats display
    setTimeout(() => this.updateStats(), 100);
  }

  public cleanup(): void {
    if (this.gameEngine) {
      this.gameEngine.cleanup();
      this.gameEngine = null;
    }
  }
}

// Auto-initialize if this script is loaded directly
if (typeof window !== "undefined") {
  const demo = new GameDemo();
  demo.init();

  // Cleanup on page unload
  window.addEventListener("beforeunload", () => {
    demo.cleanup();
  });
}
