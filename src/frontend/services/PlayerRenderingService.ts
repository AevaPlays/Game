// src/frontend/services/PlayerRenderingService.ts

import { Player, CharacterType } from "../../shared/types/PlayerTypes";

/**
 * PlayerRenderingService handles player visual representation (client-side)
 * Separates state management from DOM rendering
 */
export class PlayerRenderingService {
  // Wrapper DIV for position/animation
  private playerWrappers: Map<number, HTMLElement> = new Map();
  // Inner IMG for the sprite (flip only)
  private playerImages: Map<number, HTMLImageElement> = new Map();

  private container: HTMLElement;
  private currentPlayerId: number | null = null;

  // Internal state - updated by socket events, read by render loop
  private playersState: Map<number, Player> = new Map();

  // Track last X positions to infer left/right movement
  private lastXPositions: Map<number, number> = new Map();

  // Dimensions for each character's sprite sheet
  private characterDimensions: { [key in CharacterType]: { width: number; height: number } } = {
    Wizard: { width: 27, height: 37 },
    Knight: { width: 45, height: 37 },
    Archer: { width: 39, height: 37 },
    Warrior: { width: 40, height: 37 },
    Cleric: { width: 37, height: 37 },
    Werebear: { width: 36, height: 37 },
  };

  constructor(container: HTMLElement) {
    this.container = container;
  }

  /**
   * Updates internal player state based on server data.
   */
  public updatePlayerState(players: Player[]): void {
    this.playersState.clear();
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

    players.forEach((player) => {
      if (!this.playerWrappers.has(player.id)) {
        this.createPlayerElement(player);
      } else {
        this.updatePlayerElement(player);
      }
    });

    // Remove visuals for players no longer present
    this.playerWrappers.forEach((_, playerId) => {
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
   * Wrapper (div) handles translate/animation; inner img handles flip.
   */
  public createPlayerElement(player: Player): void {
    this.removePlayerElement(player.id); // ensure clean

    const imageUrl = this.getCharacterImage(player.charactername);
    const dimensions = this.characterDimensions[player.charactername];

    // Wrapper for movement (translated & animated)
    const wrapper = document.createElement("div");
    wrapper.className = "game-player";
    wrapper.style.position = "absolute";
    wrapper.style.width = `${dimensions.width}px`;
    wrapper.style.height = `${dimensions.height}px`;
    wrapper.style.willChange = "transform";
    wrapper.style.transition = "transform 0.15s ease-out"; // animate movement only

    // Position wrapper (centered on coordinates)
    wrapper.style.transform = `translate3d(${player.position.x - dimensions.width / 2}px, ${
      player.position.y - dimensions.height / 2
    }px, 0)`;

    // Inner image for sprite + flipping (NO transition here)
    const img = document.createElement("img");
    img.src = imageUrl;
    img.alt = player.charactername;
    img.style.width = "100%";
    img.style.height = "100%";
    img.style.display = "block";
    img.style.imageRendering = "pixelated";
    img.style.transformOrigin = "center";
    // Start facing right
    img.style.transform = "scaleX(1)";

    wrapper.appendChild(img);
    this.container.appendChild(wrapper);

    this.playerWrappers.set(player.id, wrapper);
    this.playerImages.set(player.id, img);
    this.lastXPositions.set(player.id, player.position.x);
  }

  /**
   * Update visual element for a player
   */
  public updatePlayerElement(player: Player): void {
    const wrapper = this.playerWrappers.get(player.id);
    const img = this.playerImages.get(player.id);
    if (!wrapper || !img) return;

    const dimensions = this.characterDimensions[player.charactername];

    // Move wrapper with animation
    wrapper.style.transform = `translate3d(${player.position.x - dimensions.width / 2}px, ${
      player.position.y - dimensions.height / 2
    }px, 0)`;

    // Flip image instantly based on horizontal movement
    const lastX = this.lastXPositions.get(player.id) ?? player.position.x;
    if (player.position.x < lastX) {
      // moving left
      img.style.transform = "scaleX(-1)";
    } else if (player.position.x > lastX) {
      // moving right
      img.style.transform = "scaleX(1)";
    }
    this.lastXPositions.set(player.id, player.position.x);
  }

  /**
   * Remove visual element for a player
   */
  public removePlayerElement(playerId: number): void {
    const wrapper = this.playerWrappers.get(playerId);
    if (wrapper) wrapper.remove();
    this.playerWrappers.delete(playerId);

    this.playerImages.delete(playerId);
    this.lastXPositions.delete(playerId);
  }

  /**
   * Get the image path for a player based on character type
   */
  private getCharacterImage(characterType: CharacterType): string {
    const images = {
      Wizard: "images/Wizard-Menu.png",
      Knight: "images/Knight-Menu.png",
      Archer: "images/Archer-Menu.png",
      Warrior: "images/Warrior-Menu.png",
      Cleric: "images/Cleric-Menu.png",
      Werebear: "images/Werebear-Menu.png",
    };
    return images[characterType] || "";
  }

  /**
   * Clean up all player elements and internal state
   */
  public cleanup(): void {
    this.playerWrappers.forEach((wrapper) => {
      if (wrapper.parentNode) wrapper.parentNode.removeChild(wrapper);
    });
    this.playerWrappers.clear();
    this.playerImages.clear();
    this.playersState.clear();
    this.lastXPositions.clear();

    // Backup cleanup if anything remains
    const leftovers = this.container.querySelectorAll(".game-player");
    leftovers.forEach((el) => el.parentNode?.removeChild(el));
  }
}
