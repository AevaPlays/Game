import { Player, Position } from "../types/PlayerTypes";
import { ResourceType, RESOURCE_CONFIGS } from "../types/ResourceTypes";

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
 * Gets a summary of player's inventory with counts for display
 */
export function getInventorySummary(player: Player): {
  type: ResourceType;
  count: number;
  config: { name: string; symbol: string; color: string; baseValue: number };
}[] {
  const counts: Record<ResourceType, number> = {
    [ResourceType.GOLD]: 0,
    [ResourceType.FOOD]: 0,
  };

  // Count each resource type
  player.inventory.forEach((resourceType) => {
    counts[resourceType]++;
  });

  // Return formatted for display - only include resources with count > 0
  return Object.entries(counts)
    .filter(([_, count]) => count > 0)
    .map(([type, count]) => ({
      type: type as ResourceType,
      count,
      config: RESOURCE_CONFIGS[type as ResourceType],
    }));
}
