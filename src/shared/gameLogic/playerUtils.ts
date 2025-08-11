import { Player, Position } from "../types/PlayerTypes";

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

export function collectResource(player: Player, resourceType: string, points: number): Player {
  return {
    ...player,
    inventory: [...player.inventory, resourceType],
    score: player.score + points,
  };
}

export function updatePlayerPosition(player: Player, newPosition: Position): Player {
  return { ...player, position: { ...newPosition } };
}

export function setPlayerConnection(player: Player, isConnected: boolean): Player {
  return { ...player, isConnected };
}
