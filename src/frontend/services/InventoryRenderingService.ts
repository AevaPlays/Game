export interface InventoryItem {
  resourceType: string;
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
  }

  /**
   * Render inventory and score for the player
   */
  public renderInventory(inventory: InventoryItem[], totalScore: number): void {
    // Clear previous inventory
    this.container.innerHTML = "";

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

    inventory.forEach((item) => {
      const li = document.createElement("li");
      li.style.display = "flex";
      li.style.alignItems = "center";
      li.style.marginBottom = "6px";
      li.style.color = item.config.color;
      li.innerHTML = `<span style='font-size:20px;margin-right:8px;'>${item.config.symbol}</span> <span style='font-weight:bold;'>${item.config.name}</span>: <span>${item.count}</span>`;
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
