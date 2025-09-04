// Represent position of the resource in the game world
export interface Position {
  x: number;
  y: number;
}

// Enum for different resource types
export enum ResourceType {
  GOLD = "gold",
  FOOD = "food",
  MUSHROOM = "mushroom",
}

// Resource configuration for each type
export interface ResourceConfig {
  name: string;
  baseValue: number;
  color: string; // For DOM styling
  symbol: string; // Visual representation
}

// Configuration for each resource type
export const RESOURCE_CONFIGS: Record<ResourceType, ResourceConfig> = {
  [ResourceType.GOLD]: {
    name: "Gold",
    baseValue: 10,
    color: "#FFD700", // Gold color
    symbol: "💰",
  },
  [ResourceType.FOOD]: {
    name: "Food",
    baseValue: 5,
    color: "#f0073aff", // Red color
    symbol: "🍎",
  },
  [ResourceType.MUSHROOM]: {
    name: "Mushroom",
    baseValue: -15,
    color: "#dfbbbbff", // Beige color
    symbol: "🍄",
  },
};

export interface Resource {
  id: number;
  resourceType: ResourceType;
  position: Position;
  gridPosition: Position;
  value: number;
  isCollected: boolean; // Indicates if the resource has been collected
  spawnTime: number; // Timestamp when the resource was spawned
  totalPausedTime: number; // Total time spent paused (in milliseconds)
}
