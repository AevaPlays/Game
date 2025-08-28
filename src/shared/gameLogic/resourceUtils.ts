import { Resource, ResourceType, Position, RESOURCE_CONFIGS } from "../types/ResourceTypes";

/**
 * Marks a resource as collected
 */
export function collectResource(resource: Resource): Resource {
  return {
    ...resource,
    isCollected: true,
  };
}

/**
 * Checks if a resource can be collected (not already collected)
 */
export function canCollectResource(resource: Resource): boolean {
  return !resource.isCollected;
}

/**
 * Gets resource configuration for a given type
 */
export function getResourceConfig(resourceType: ResourceType) {
  return RESOURCE_CONFIGS[resourceType];
}

/**
 * Generates a random resource type to be rendered on the map
 */
export function getRandomResourceType(): ResourceType {
  const types = Object.values(ResourceType);
  return types[Math.floor(Math.random() * types.length)];
}

/**
 * Checks if two positions are the same for collision detection
 */
export function isAtSamePosition(pos1: Position, pos2: Position): boolean {
  return pos1.x === pos2.x && pos1.y === pos2.y;
}
