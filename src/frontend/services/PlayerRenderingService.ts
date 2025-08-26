import { Player, CharacterType } from "../../shared/types/PlayerTypes";

/**
 * Handles rendering players on the game container.
 */
export class PlayerRenderingService {
  private playerElements: Map<number, HTMLElement> = new Map();
  private container: HTMLElement;
  private currentPlayerId: number | null = null;

  constructor(container: HTMLElement) {
    this.container = container;
  }

  public renderPlayers(players: Player[]): void {
    const serverPlayerIds = new Set(players.map(p => p.id));

    players.forEach(player => {
      if (!this.playerElements.has(player.id)) {
        this.createPlayerElement(player);
      } else {
        this.updatePlayerElement(player);
      }
    });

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

  private createPlayerElement(player: Player): void {
    this.removePlayerElement(player.id);

    const element = document.createElement("div");
    element.className = "game-player";
    element.style.position = "absolute";
    element.style.width = "30px";
    element.style.height = "30px";
    element.style.borderRadius = "50%";
    element.style.backgroundColor = this.getPlayerColor(player.charactername as CharacterType);
    element.style.border = "3px solid #333";
    element.style.transform = `translate3d(${player.position.x - 15}px, ${player.position.y - 15}px, 0)`;
    element.style.transition = "transform 0.2s ease-out";
    element.style.willChange = "transform";
    element.style.display = "flex";
    element.style.alignItems = "center";
    element.style.justifyContent = "center";
    element.style.fontWeight = "bold";
    element.style.fontSize = "16px";
    element.style.color = "white";
    element.style.textShadow = "1px 1px 2px rgba(0,0,0,0.8)";
    element.style.zIndex = "1";

    element.textContent = player.charactername.charAt(0);

    this.container.appendChild(element);
    this.playerElements.set(player.id, element);
  }

  private updatePlayerElement(player: Player): void {
    const element = this.playerElements.get(player.id);
    if (element) {
      element.style.transform = `translate3d(${player.position.x - 15}px, ${player.position.y - 15}px, 0)`;
    }
  }

  private removePlayerElement(playerId: number): void {
    const element = this.playerElements.get(playerId);
    if (element) {
      element.remove();
      this.playerElements.delete(playerId);
    }
  }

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

  public cleanup(): void {
    this.playerElements.forEach(el => el.remove());
    this.playerElements.clear();
  }
}
