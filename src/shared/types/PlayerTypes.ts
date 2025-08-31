import { ResourceType } from "./ResourceTypes";

// Represents a position of the player in the game world
export interface Position {
  x: number;
  y: number;
}

export interface Player {
  id: number;
  charactername: CharacterType;
  position: Position;
  gridPosition: Position; // Grid coordinates (x,y)
  score: number;
  inventory: ResourceType[]; // Array of resource types collected
  isHost: boolean;
  isConnected: boolean;
}

export interface PlayerMovement {
  direction: "up" | "down" | "left" | "right" | null;
  isMoving: boolean;
}

// Available character types
export const AVAILABLE_CHARACTERS = [
  "Wizard",
  "Knight",
  "Archer",
  "Warrior",
  "Cleric",
  "Werebear",
] as const;

export type CharacterType = (typeof AVAILABLE_CHARACTERS)[number];

export interface GameWinEvent {
  winnerId: number;
  winnerScore: number;
  players: Player[];
}