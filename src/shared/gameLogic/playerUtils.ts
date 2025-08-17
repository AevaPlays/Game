import { Player, Position } from "../types/PlayerTypes";
import { ResourceType } from "../types/ResourceTypes";

/** Functions that a player can perform */

export function movePlayer(
  player: Player,
  direction: "up" | "down" | "left" | "right",
  speed: number = 5
): Player {
  const newPosition = { ...player.position };
  switch (direction) {
    case "up":
      newPosition.y -= speed;
      break;
    case "down":
      newPosition.y += speed;
      break;
    case "left":
      newPosition.x -= speed;
      break;
    case "right":
      newPosition.x += speed;
      break;
  }
  return { ...player, position: newPosition };
}

/**
 * Adds a resource to player's inventory and updates score
 */
export function addResourceToPlayer(
  player: Player, 
  resourceType: ResourceType, 
  resourceValue: number
): Player {
  return {
    ...player,
    inventory: [...player.inventory, resourceType],
    score: player.score + resourceValue,
  };
}
export function updatePlayerPosition(player: Player, newPosition: Position): Player {
  return { ...player, position: { ...newPosition } };
}

export function setPlayerConnection(player: Player, isConnected: boolean): Player {
  return { ...player, isConnected };
}


/**
 * Gets count of specific resource type in player's inventory
 */
export function getResourceCount(player: Player, resourceType: ResourceType): number {
  return player.inventory.filter(item => item === resourceType).length;
}