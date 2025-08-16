import { PlayerMovement } from "../shared/types/PlayerTypes";

/**
 * Service to handle user input for the game
 */
export class InputService {
  private container: HTMLElement;
  private pressedKeys: Set<string> = new Set();
  private cleanupFunction: () => void = () => {};

  /**
   * Initialize the InputService
   * @param container The DOM element to attach input listeners to
   */
  constructor(container: HTMLElement) {
    this.container = container;
    this.setupInputHandlers();
  }

  /**
   * Set up keyboard event handlers
   */
  private setupInputHandlers(): void {
    // Keyboard event listeners
    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      this.pressedKeys.add(e.code);
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      e.preventDefault();
      this.pressedKeys.delete(e.code);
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

    return {
      direction,
      isMoving: direction !== null,
    };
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
