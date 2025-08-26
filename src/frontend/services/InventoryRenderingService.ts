import { RESOURCE_CONFIGS, ResourceType } from "../../shared/types/ResourceTypes";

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
    const initialInventory: InventoryItem[] = [
      {
        type: ResourceType.GOLD,
        count: 0,
        config: RESOURCE_CONFIGS[ResourceType.GOLD],
      },
      {
        type: ResourceType.FOOD,
        count: 0,
        config: RESOURCE_CONFIGS[ResourceType.FOOD],
      },
    ];
    this.renderInventory(initialInventory, 0);
  }

  /**
   * Render inventory and score for the player
   */
  public renderInventory(inventory: InventoryItem[], totalScore: number): void {
    // Clear previous inventory
    this.container.innerHTML = `
      <h2 style="margin-top: 0; text-align: center; border-bottom: 1px solid #444; padding-bottom: 10px;">
        Inventory
      </h2>
    `;

    // Create score display
    const scoreDiv = document.createElement("div");
    scoreDiv.className = "inventory-score";
    scoreDiv.textContent = `Score: ${totalScore}`;
    scoreDiv.style.fontWeight = "bold";
    scoreDiv.style.fontSize = "18px";
    scoreDiv.style.marginBottom = "10px";
    this.container.appendChild(scoreDiv);

    // Create inventory list
    const list = document.createElement("ul");
    list.className = "inventory-list";
    list.style.listStyle = "none";
    list.style.padding = "0";
    list.style.margin = "0";

    const inventoryMap = new Map<ResourceType, number>();
    inventory.forEach((item) => {
      inventoryMap.set(item.type, item.count);
    });

    Object.values(ResourceType).forEach((resourceType) => {
      const itemConfig = RESOURCE_CONFIGS[resourceType];
      const count = inventoryMap.get(resourceType) || 0;

      const li = document.createElement("li");
      li.style.display = "flex";
      li.style.alignItems = "center";
      li.style.marginBottom = "6px";
      li.style.color = itemConfig.color;
      li.innerHTML = `<span style='font-size:20px;margin-right:8px;'>${itemConfig.symbol}</span> <span style='font-weight:bold;'>${itemConfig.name}</span>: <span>${count}</span>`;
      list.appendChild(li);
    });

    this.container.appendChild(list);
  }

  /**
   * Clean up inventory UI
   */
  public cleanup(): void {
    this.container.innerHTML = "";
  }
}