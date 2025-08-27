import { Player, CharacterType } from "../../shared/types/PlayerTypes";

/**
 * PlayerRenderingService handles player visual representation (client-side)
 * Only handles DOM operations and rendering
 */
export class PlayerRenderingService {
  private playerElements: Map<number, HTMLElement> = new Map();
  private container: HTMLElement;
  private currentPlayerId: number | null = null;

  constructor(container: HTMLElement) {
    this.container = container;
  }

  /**
   * Renders all players based on the current game state.
   * Creates, updates, or removes player elements as needed.
   */
  public renderPlayers(players: Player[]): void {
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
    element.style.zIndex = "1";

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
    const colors: Record<CharacterType, string> = {
      Wizard: "#8A2BE2",
      Knight: "#4682B4",
      Archer: "#228B22",
      Warrior: "#DC143C",
      Cleric: "#9932CC",
      Werebear: "#2F4F4F",
    };
    return colors[characterType] || "#FF0000";
  }

  /**
   * Clean up all player elements
   */
  public cleanup(): void {
    // Remove all player elements from DOM
    this.playerElements.forEach((element) => {
      if (element.parentNode) {
        element.parentNode.removeChild(element);
      }
    });
    this.playerElements.clear();

    // Clear all game-player elements as backup cleanup
    const existingPlayers = this.container.querySelectorAll(".game-player");
    existingPlayers.forEach((element) => {
      if (element.parentNode) {
        element.parentNode.removeChild(element);
      }
    });
  }
}