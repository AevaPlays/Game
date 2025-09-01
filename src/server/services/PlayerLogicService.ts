import { EventEmitter } from "events";
import { Player, CharacterType } from "../../shared/types/PlayerTypes";
import { ResourceType } from "../../shared/types/ResourceTypes";
import { GridUtils } from "../../utils/GridUtils.ts";

import { addResourceToPlayer, getInventorySummary } from "../../shared/gameLogic/playerUtils";
import { GridService } from "./GridService.ts";
import { ResourceLogicService } from "./ResourceLogicService.ts";
/**
 * PlayerLogicService handles player state management, movement logic, and game rules (server-side)
 * NO DOM operations - pure data and logic
 */
export class PlayerLogicService extends EventEmitter {
  private players: Map<number, Player> = new Map();
  private gridService: GridService;
  private resourceLogicService: ResourceLogicService;
  private isGamePaused = false;
  private pausingPlayerId: number | null = null;

  constructor(gridService: GridService, resourceLogicService: ResourceLogicService) {
    super();
    this.gridService = gridService;
    this.resourceLogicService = resourceLogicService;
  }

  /**
   * Add a new player to the game
   */
  public addPlayer(
    characterType: CharacterType,
    playerId: number,
    gridX?: number,
    gridY?: number
  ): Player {
    console.log(`[Server] Adding player ${playerId} (${characterType})`);

    // Remove existing player if present
    if (this.players.has(playerId)) {
      console.log(`[Server] Removing existing player ${playerId}`);
      this.removePlayer(playerId);
    }

    // Find position for player
    let playerGridPos: { x: number; y: number };
    if (gridX !== undefined && gridY !== undefined) {
      // Use provided position if available and free
      if (this.gridService.isCellFree(gridX, gridY)) {
        playerGridPos = { x: gridX, y: gridY };
      } else {
        // Find alternative position
        playerGridPos = this.gridService.findFreeCell(gridX, gridY);
      }
    } else {
      // Find any free position
      const { width, height } = this.gridService.getGridDimensions();
      const preferredX = Math.floor(width / 2);
      const preferredY = Math.floor(height / 2);
      playerGridPos = this.gridService.findFreeCell(preferredX, preferredY);
    }

    // Convert grid position to pixel position
    const pixelPosition = GridUtils.gridToPixel(
      playerGridPos.x,
      playerGridPos.y,
      this.gridService.getGridDimensions().cellSize
    );

    // Create player object
    const player: Player = {
      id: playerId,
      charactername: characterType,
      position: pixelPosition,
      gridPosition: playerGridPos,
      score: 0,
      inventory: [],
      isHost: this.players.size === 0, // First player is host
      isConnected: true,
    };

    // Occupy the grid cell
    this.gridService.occupyCell(playerGridPos.x, playerGridPos.y, playerId);

    // Store player
    this.players.set(playerId, player);

    console.log(
      `[Server] Player ${playerId} added at (${playerGridPos.x}, ${playerGridPos.y}). Total players:`,
      this.players.size
    );
    return player;
  }

  /**
   * Remove a player from the game
   */
  public removePlayer(playerId: number): boolean {
    const player = this.players.get(playerId);
    if (player) {
      // Free the grid cell
      this.gridService.freeCell(player.gridPosition.x, player.gridPosition.y);
    }

    const removed = this.players.delete(playerId);
    console.log(`[Server] Player ${playerId} removed:`, removed);
    return removed;
  }

  /**
   * Pauses the game and records which player initiated the pause.
   */
  public pauseGame(playerId: number): boolean {
    if (this.isGamePaused) {
      return false; // Game is already paused
    }
    this.isGamePaused = true;
    this.pausingPlayerId = playerId; // Record the player who paused
    console.log(`PlayerLogicService: Game paused by ${playerId}.`);
    return true;
  }

  /**
   * Resumes the game, but only if the correct player requests it.
   */
  public resumeGame(playerId: number): boolean {
    // Fail if the game isn't paused OR if a different player tries to resume
    if (!this.isGamePaused || this.pausingPlayerId !== playerId) {
      return false;
    }
    this.isGamePaused = false;
    this.pausingPlayerId = null; // Clear the pausing player
    console.log(`PlayerLogicService: Game resumed by ${playerId}.`);
    return true;
  }

  public getIsGamePaused(): boolean {
    return this.isGamePaused;
  }

  /**
   * Process player input and attempt to move player
   * Returns the updated player if move was successful, null if invalid
   */
  public processPlayerMovement(
    playerId: number,
    direction: string,
    isMoving: boolean
  ): Player | null {
    if (!isMoving || !direction) return null;

    const player = this.players.get(playerId);
    if (!player) {
      console.log(`[Server] Player ${playerId} not found for movement`);
      return null;
    }

    // Calculate new position
    const oldGridPos = { ...player.gridPosition };
    const newGridPos = { ...player.gridPosition };
    const { width, height } = this.gridService.getGridDimensions();

    switch (direction) {
      case "up":
        if (newGridPos.y > 0) newGridPos.y--;
        break;
      case "down":
        if (newGridPos.y < height) newGridPos.y++;
        break;
      case "left":
        if (newGridPos.x > 0) newGridPos.x--;
        break;
      case "right":
        if (newGridPos.x < width - 1) newGridPos.x++;
        break;
      default:
        console.log(`[Server] Invalid direction: ${direction}`);
        return null;
    }

    // Validate and execute move using GridService
    const moveSuccessful = this.gridService.moveEntity(
      player.gridPosition.x,
      player.gridPosition.y,
      newGridPos.x,
      newGridPos.y,
      playerId
    );

    if (moveSuccessful) {
      // Update player position
      const updatedPlayer = this.updatePlayerPosition(playerId, newGridPos);
      console.log(
        `[Server] Player ${playerId} moved from (${oldGridPos.x}, ${oldGridPos.y}) to (${newGridPos.x}, ${newGridPos.y})`
      );
      // Resource collection logic
      const resource = this.resourceLogicService.hasResourceAtPosition(newGridPos);
      if (resource && !resource.isCollected) {
        this.collectResourceForPlayer(playerId, resource.id);
      }
      return updatedPlayer;
    } else {
      console.log(
        `[Server] Move blocked for player ${playerId} to (${newGridPos.x}, ${newGridPos.y})`
      );
      return null;
    }
  }

  /**
   * Collect a resource for a player
   */
  public collectResourceForPlayer(playerId: number, resourceId: number): void {
    const resource = this.resourceLogicService.getResource(resourceId);
    if (!resource) return;

    // Update player inventory and score
    const updatedPlayer = this.addResourceToPlayer(playerId, resource.resourceType, resource.value);

    if (updatedPlayer) {
      // Remove the resource from map
      this.resourceLogicService.removeResource(resourceId);

      // Check for win condition
      if (updatedPlayer.score >= 100) {
        // Emit a game_win event with the winner's details, including all players
        this.emit("game_win", {
          winnerId: updatedPlayer.id,
          winnerScore: updatedPlayer.score,
          players: this.getPlayers(),
        });
      }

      // Get inventory summary for detailed logging
      const inventorySummary = this.getPlayerInventorySummary(playerId);
      if (inventorySummary) {
        const inventoryString = inventorySummary.inventory
          .map((item) => `${item.config.symbol} ${item.config.name}: ${item.count}`)
          .join(", ");

        //TODO: check if there is a better place for this emit
        console.log(
          `Player ${playerId} collected ${resource.resourceType} for ${resource.value} points!`
        );
        console.log(`Total score: ${updatedPlayer.score}`);
        console.log(`Inventory: ${inventoryString || "Empty"}`);
        this.emit("inventory_updated", {
          playerId,
          inventory: inventorySummary.inventory,
          totalScore: inventorySummary.totalScore,
        });
      }
    }
  }

  /**
   * Update player's position (internal method)
   */
  private updatePlayerPosition(
    playerId: number,
    newGridPos: { x: number; y: number }
  ): Player | null {
    const player = this.players.get(playerId);
    if (!player) return null;

    // Update grid position and calculate new pixel position
    player.gridPosition = newGridPos;
    player.position = GridUtils.gridToPixel(
      newGridPos.x,
      newGridPos.y,
      this.gridService.getGridDimensions().cellSize
    );

    // Update the player in the map
    this.players.set(playerId, player);

    return player;
  }

  /**
   * Get all players
   */
  public getPlayers(): Player[] {
    return Array.from(this.players.values());
  }

  /**
   * Get a player by ID
   */
  public getPlayer(playerId: number): Player | undefined {
    return this.players.get(playerId);
  }

  /**
   * Add a resource to a player's inventory and update their score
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
   * Get inventory summary for a player
   */
  public getPlayerInventorySummary(playerId: number) {
    const player = this.players.get(playerId);
    if (!player) return null;

    return {
      inventory: getInventorySummary(player),
      totalScore: player.score,
    };
  }

  /**
   * Get total number of players
   */
  public getPlayerCount(): number {
    return this.players.size;
  }

  /**
   * Get all players at a specific grid position
   */
  public getPlayersAtPosition(gridX: number, gridY: number): Player[] {
    return this.getPlayers().filter(
      (player) => player.gridPosition.x === gridX && player.gridPosition.y === gridY
    );
  }

  /**
   * Check if a player can move to a specific position
   */
  public canPlayerMoveTo(playerId: number, gridX: number, gridY: number): boolean {
    const player = this.players.get(playerId);
    if (!player) return false;

    // Check bounds
    if (!this.gridService.isInBounds(gridX, gridY)) return false;

    // Check if cell is free or occupied by this player
    const occupantId = this.gridService.getEntityAtCell(gridX, gridY);
    return occupantId === undefined || occupantId === playerId;
  }

  /**
   * Clear all players
   */
  public clear(): void {
    // Free all occupied cells
    this.players.forEach((player) => {
      this.gridService.freeCell(player.gridPosition.x, player.gridPosition.y);
    });

    this.players.clear();
  }

  /**
   * Reset game state for restart (keep players but reset their game state)
   */
  public resetForRestart(): void {
    this.players.forEach((player) => {
      // Reset player game state
      player.score = 0;
      player.inventory = []; // Reset inventory to empty array

      // Free current position and find new spawn position
      this.gridService.freeCell(player.gridPosition.x, player.gridPosition.y);
      const spawnPosition = this.gridService.findFreeCell();

      // Update player position
      player.gridPosition = spawnPosition;
      player.position = {
        x: spawnPosition.x * 32, // gridSize is 32
        y: spawnPosition.y * 32,
      };

      // Occupy new position
      this.gridService.occupyCell(spawnPosition.x, spawnPosition.y, player.id);
    });

    // Reset game state flags
    this.isGamePaused = false;
    this.pausingPlayerId = null;

    console.log(
      `[PlayerLogicService] Game state reset for restart. ${this.players.size} players repositioned.`
    );
  }

  /**
   * Get game state summary for broadcasting
   */
  public getGameState(): { players: Player[]; playerCount: number; timestamp: number } {
    return {
      players: this.getPlayers(),
      playerCount: this.getPlayerCount(),
      timestamp: Date.now(),
    };
  }

  /**
   * Checks for a winner based on the highest score after the timer runs out.
   * Emits a game_win event with the winner's details.
   */
  public checkTimeUpWinner(): void {
    const players = this.getPlayers();
    if (players.length === 0) {
      return;
    }

    // Sort players by score in descending order
    const sortedPlayers = [...players].sort((a, b) => b.score - a.score);
    const winner = sortedPlayers[0];

    this.emit("game_win", {
      winnerId: winner.id,
      winnerScore: winner.score,
      players: players,
    });
  }
}
