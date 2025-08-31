import { Player, CharacterType } from "../../shared/types/PlayerTypes";

/**
 * PlayerRenderingService handles player visual representation (client-side)
 * Separates state management from DOM rendering
 */
export class PlayerRenderingService {
  private playerElements: Map<number, HTMLElement> = new Map();
  private container: HTMLElement;
  private currentPlayerId: number | null = null;
  // Internal state - updated by socket events, read by render loop
  private playersState: Map<number, Player> = new Map();

  constructor(container: HTMLElement) {
    this.container = container;
  }

  /**
   * Updates internal player state based on server data.
   */
  public updatePlayerState(players: Player[]): void {
    // Clear existing state
    this.playersState.clear();

    // Update internal state with new player data
    players.forEach((player) => {
      this.playersState.set(player.id, { ...player }); // Deep copy to avoid reference issues
    });
  }

  /**
   * Renders all players based on current internal state.
   * Called by the game loop via rAF.
   */
  public renderPlayers(): void {
    const players = Array.from(this.playersState.values());
    const serverPlayerIds = new Set(players.map((p) => p.id));

    // Update or create player visuals
    players.forEach((player) => {
      if (!this.playerElements.has(player.id)) {
        this.createPlayerElement(player);
      } else {
        this.updatePlayerElement(player);
      }
    });

    // Remove visuals for players no longer present
    this.playerElements.forEach((_, playerId) => {
      if (!serverPlayerIds.has(playerId)) {
        this.removePlayerElement(playerId);
      }
    });
  }

  /**
   * Updates state for a single player (for individual events like player_joined)
   */
  public updateSinglePlayerState(player: Player): void {
    this.playersState.set(player.id, { ...player });
  }

  /**
   * Removes a player from internal state (for player_left events)
   */
  public removeSinglePlayerState(playerId: number): void {
    this.playersState.delete(playerId);
  }

  public setCurrentPlayer(playerId: number): void {
    this.currentPlayerId = playerId;
  }

  public getCurrentPlayerId(): number | null {
    return this.currentPlayerId;
  }

  /**
   * Create visual element for a player
   */
  public createPlayerElement(player: Player): void {
    console.log(`[Client] Creating visual element for player ${player.id}`);

    // Remove existing element if present
    this.removePlayerElement(player.id);

    const element = document.createElement("div");
    element.className = "game-player";
    element.style.position = "absolute";
    element.style.width = "30px";
    element.style.height = "30px";
    element.style.borderRadius = "50%";
    element.style.backgroundColor = this.getPlayerColor(player.charactername);
    element.style.border = "3px solid #333";

    // Center the element by subtracting half its size
    element.style.transform = `translate3d(${player.position.x - 15}px, ${player.position.y - 15}px, 0)`;
    element.style.transition = "transform 0.2s ease-out";
    element.style.willChange = "transform";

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

  /**
   * Update visual element for a player
   */
  public updatePlayerElement(player: Player): void {
    const element = this.playerElements.get(player.id);
    if (element) {
      // Use transform3d for GPU acceleration, centered positioning
      element.style.transform = `translate3d(${player.position.x - 15}px, ${player.position.y - 15}px, 0)`;
    }
  }

  /**
   * Remove visual element for a player
   */
  public removePlayerElement(playerId: number): void {
    const element = this.playerElements.get(playerId);
    if (element) {
      element.remove();
    }
    this.playerElements.delete(playerId);
  }

  /**
   * Get the color for a player based on character type
   */
  private getPlayerColor(characterType: CharacterType): string {
    const colors = {
      Wizard: "#8A2BE2",
      Knight: "#4682B4",
      Archer: "#228B22",
      Warrior: "#DC143C",
      Cleric: "#FFD700",
      Werebear: "#8B4513",
    };
    return colors[characterType] || "#FF0000";
  }

  /**
   * Clean up all player elements and internal state
   */
  public cleanup(): void {
    // Remove all player elements from DOM
    this.playerElements.forEach((element) => {
      if (element.parentNode) {
        element.parentNode.removeChild(element);
      }
    });
    this.playerElements.clear();
    this.playersState.clear(); // Clear internal state as well

    // Clear all game-player elements as backup cleanup
    const existingPlayers = this.container.querySelectorAll(".game-player");
    existingPlayers.forEach((element) => {
      if (element.parentNode) {
        element.parentNode.removeChild(element);
      }
    });
  }
}
