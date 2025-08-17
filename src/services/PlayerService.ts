import { Player, CharacterType } from "../shared/types/PlayerTypes";
import { ResourceType } from "../shared/types/ResourceTypes";
import { GridUtils } from "../utils/GridUtils";
import { addResourceToPlayer, getInventorySummary } from "../shared/gameLogic/playerUtils";

/**
 * PlayerService handles player creation, management, and rendering
 */
export class PlayerService {
  private players: Map<number, Player> = new Map();
  private playerElements: Map<number, HTMLElement> = new Map();
  private gridSize: number;
  private container: HTMLElement;

  /**
   * Initialize the PlayerService
   * @param container The DOM container to render players in
   * @param gridSize The size of grid cells in pixels
   */
  constructor(container: HTMLElement, gridSize: number = 32) {
    this.container = container;
    this.gridSize = gridSize;
  }

  /**
   * Add a new player to the game
   * @param characterType The character type for the player
   * @param playerId The unique ID for the player
   * @param gridX The grid X position to place the player
   * @param gridY The grid Y position to place the player
   * @returns The created player object
   */
  public addPlayer(
    characterType: CharacterType,
    playerId: number,
    gridX: number,
    gridY: number
  ): Player {
    console.log(
      `Adding player ${playerId} (${characterType}). Current players:`,
      this.players.size
    );

    // Check if player already exists and remove it
    if (this.players.has(playerId)) {
      console.log(`Removing existing player ${playerId}`);
      this.removePlayer(playerId);
    }

    // Convert grid position to pixel position (center of cell)
    const pixelPosition = GridUtils.gridToPixel(gridX, gridY, this.gridSize);

    // Create player object
    const player: Player = {
      id: playerId,
      charactername: characterType,
      position: pixelPosition,
      gridPosition: { x: gridX, y: gridY },
      score: 0,
      inventory: [],
      isHost: playerId === 1,
      isConnected: true,
    };

    // Store player and create visual element
    this.players.set(playerId, player);
    this.createPlayerElement(player);

    console.log(`Player ${playerId} added. Total players:`, this.players.size);
    console.log(
      `DOM elements with .game-player:`,
      this.container.querySelectorAll(".game-player").length
    );

    return player;
  }

  /**
   * Remove a player from the game
   * @param playerId The ID of the player to remove
   */
  public removePlayer(playerId: number): void {
    const element = this.playerElements.get(playerId);
    if (element) {
      element.remove();
    }
    this.playerElements.delete(playerId);
    this.players.delete(playerId);
  }

  /**
   * Create the visual element for a player
   * @param player The player to create an element for
   */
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
    element.style.transition = "transform 0.2s ease-out"; // Enable CSS transitions for smooth movement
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

  /**
   * Get the color for a player based on character type
   * @param characterType The character type
   * @returns The color as a hex string
   */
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

  /**
   * Update player's position and visual element
   * @param playerId The ID of the player to update
   * @param newGridPos The new grid position
   */
  public updatePlayerPosition(playerId: number, newGridPos: { x: number; y: number }): void {
    const player = this.players.get(playerId);
    if (!player) return;

    // Update grid position and calculate new pixel position
    player.gridPosition = newGridPos;
    player.position = GridUtils.gridToPixel(newGridPos.x, newGridPos.y, this.gridSize);

    // Update the player in the map and update the visual element
    this.players.set(playerId, player);
    this.updatePlayerElement(player);
  }

  /**
   * Update the visual element for a player
   * @param player The player to update
   */
  public updatePlayerElement(player: Player): void {
    const element = this.playerElements.get(player.id);
    if (element) {
      // Use transform3d for GPU acceleration, centered positioning
      element.style.transform = `translate3d(${player.position.x - 15}px, ${player.position.y - 15}px, 0)`;
    }
  }

  /**
   * Get all players
   * @returns Array of all player objects
   */
  public getPlayers(): Player[] {
    return Array.from(this.players.values());
  }

  /**
   * Get a player by ID
   * @param playerId The ID of the player to get
   * @returns The player object or undefined if not found
   */
  public getPlayer(playerId: number): Player | undefined {
    return this.players.get(playerId);
  }

  /**
   * Add a resource to a player's inventory and update their score
   * @param playerId The ID of the player
   * @param resourceType The type of resource to add
   * @param resourceValue The value of the resource
   * @returns The updated player object or undefined if player not found
   */
  public addResourceToPlayer(
    playerId: number,
    resourceType: ResourceType,
    resourceValue: number
  ): Player | undefined {
    const player = this.players.get(playerId);
    if (!player) return undefined;

    // Use the utility function to update player data
    const updatedPlayer = addResourceToPlayer(player, resourceType, resourceValue);

    // Update the stored player
    this.players.set(playerId, updatedPlayer);

    return updatedPlayer;
  }

  /**
   * Get inventory summary for a player (useful for UI display)
   * @param playerId The ID of the player
   * @returns Array of inventory items with counts and configs
   */
  public getPlayerInventorySummary(playerId: number) {
    const player = this.players.get(playerId);
    if (!player) return [];

    return getInventorySummary(player);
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
