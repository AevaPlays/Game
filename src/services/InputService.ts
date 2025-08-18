import { PlayerMovement } from "../shared/types/PlayerTypes";

/**
 * Service to handle user input for the game
 */
export class InputService {
  private container: HTMLElement;
  private pressedKeys: Set<string> = new Set();
  private cleanupFunction: () => void = () => {};

  // Track movement state for multiple players
  private playerMovements: Map<number, PlayerMovement> = new Map();
  private currentPlayerId: number = 1; // Default local player ID

  // Callback for when local player input changes (for WebSocket events)
  private onLocalInputChange?: (
    playerId: number,
    direction: string | null,
    isMoving: boolean
  ) => void;

  /**
   * Initialize the InputService
   * @param container The DOM element to attach input listeners to
   * @param onLocalInputChange Optional callback for when local player input changes
   */
  constructor(
    container: HTMLElement,
    onLocalInputChange?: (playerId: number, direction: string | null, isMoving: boolean) => void
  ) {
    this.container = container;
    this.onLocalInputChange = onLocalInputChange;
    this.setupInputHandlers();

    // Initialize default local player movement state
    this.playerMovements.set(this.currentPlayerId, {
      isMoving: false,
      direction: null,
    });
  }

  /**
   * Set up keyboard event handlers
   */
  private setupInputHandlers(): void {
    // Keyboard event listeners
    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      this.pressedKeys.add(e.code);
      this.updateLocalPlayerMovement();
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      e.preventDefault();
      this.pressedKeys.delete(e.code);
      this.updateLocalPlayerMovement();
    };

    // Focus container and add listeners
    this.container.addEventListener("keydown", handleKeyDown);
    this.container.addEventListener("keyup", handleKeyUp);

    // Store cleanup function
    this.cleanupFunction = () => {
      this.container.removeEventListener("keydown", handleKeyDown);
      this.container.removeEventListener("keyup", handleKeyUp);
    };
  }

  /**
   * Get the current movement based on pressed keys
   * @returns The current movement direction and state
   */
  public getCurrentMovement(): PlayerMovement {
    return this.getPlayerMovement(this.currentPlayerId);
  }

  /**
   * Get current movement for a specific player
   * @param playerId The player ID to get movement for
   * @returns The current movement direction and state for that player
   */
  public getPlayerMovement(playerId: number): PlayerMovement {
    return this.playerMovements.get(playerId) || { isMoving: false, direction: null };
  }

  /**
   * Set movement for remote player (from WebSocket)
   * @param playerId The player ID to set movement for
   * @param movement The movement state to set
   */
  public setRemotePlayerMovement(playerId: number, movement: PlayerMovement): void {
    this.playerMovements.set(playerId, movement);
  }

  /**
   * Update local player movement based on current pressed keys
   */
  private updateLocalPlayerMovement(): void {
    let direction: "up" | "down" | "left" | "right" | null = null;

    // Priority system for diagonal movement (last pressed wins)
    if (this.pressedKeys.has("ArrowUp") || this.pressedKeys.has("KeyW")) {
      direction = "up";
    }
    if (this.pressedKeys.has("ArrowDown") || this.pressedKeys.has("KeyS")) {
      direction = "down";
    }
    if (this.pressedKeys.has("ArrowLeft") || this.pressedKeys.has("KeyA")) {
      direction = "left";
    }
    if (this.pressedKeys.has("ArrowRight") || this.pressedKeys.has("KeyD")) {
      direction = "right";
    }

    const isMoving = direction !== null;

    // Get previous state to check if it changed
    const previousMovement = this.playerMovements.get(this.currentPlayerId);
    const hasChanged =
      !previousMovement ||
      previousMovement.direction !== direction ||
      previousMovement.isMoving !== isMoving;

    // Update local player movement state
    this.playerMovements.set(this.currentPlayerId, {
      direction,
      isMoving,
    });

    // Notify callback if state changed (for WebSocket events)
    if (hasChanged && this.onLocalInputChange) {
      this.onLocalInputChange(this.currentPlayerId, direction, isMoving);
    }
  }

  /**
   * Focus the input container to capture keyboard events
   */
  public focus(): void {
    this.container.focus();
  }

  /**
   * Clean up event listeners
   */
  public cleanup(): void {
    this.cleanupFunction();
  }
}
