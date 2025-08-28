import { ResourceType } from "../../shared/types/ResourceTypes";

export interface InventoryItem {
  type: ResourceType;
  count: number;
  config: {
    symbol: string;
    name: string;
    color: string;
  };
}

export class InventoryRenderingService {
  private container: HTMLElement;

  constructor(container: HTMLElement) {
    this.container = container;
    this.renderInitialInventory();
  }

  /**
   * Renders the initial state of the inventory with all items at 0.
   */
  public renderInitialInventory(): void {
    this.renderInventory([], 0);
  }

  /**
   * Render inventory and score for the player
   */
  public renderInventory(inventory: InventoryItem[], totalScore: number): void {
    // Update score display
    const scoreDiv = document.querySelector<HTMLElement>("#inventory-score");
    if (scoreDiv) {
      scoreDiv.textContent = `Score: ${totalScore}`;
    }

    const inventoryMap = new Map<ResourceType, number>();
    inventory.forEach((item) => {
      inventoryMap.set(item.type, item.count);
    });

    Object.values(ResourceType).forEach((resourceType) => {
      const count = inventoryMap.get(resourceType) || 0;
      const itemSpan = document.querySelector<HTMLElement>(`#inventory-item-${resourceType}`);
      if (itemSpan) {
        itemSpan.textContent = `${count}`;
      }
    });
  }

  /**
   * Clean up inventory UI
   */
  public cleanup(): void {
    this.renderInventory([], 0);
  }
}
