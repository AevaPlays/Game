import { Resource, RESOURCE_CONFIGS } from "../../shared/types/ResourceTypes";

export class ResourceRenderingService {
  private container: HTMLElement;
  private resourceElements: Map<number, HTMLElement> = new Map();
  // Internal state - updated by socket events, read by render loop
  private resourcesState: Map<number, Resource> = new Map();

  constructor(container: HTMLElement) {
    this.container = container;
  }

  /**
   * Updates internal resource state based on server data.
   */
  public updateResourceState(resources: Resource[]): void {
    // Clear existing state
    this.resourcesState.clear();

    // Update internal state with new resource data
    resources.forEach((resource) => {
      this.resourcesState.set(resource.id, { ...resource }); // Deep copy to avoid reference issues
    });
  }

  /**
   * Renders all resources based on current internal state.
   * Called by the game loop via rAF.
   */
  public renderResources(): void {
    const resources = Array.from(this.resourcesState.values());

    // Remove resources not present
    const resourceIds = new Set(resources.map((r) => r.id));
    this.resourceElements.forEach((el, id) => {
      if (!resourceIds.has(id)) {
        el.remove();
        this.resourceElements.delete(id);
      }
    });

    // Add or update resources
    resources.forEach((resource) => {
      if (resource.isCollected) {
        this.removeResourceElement(resource.id);
        return;
      }
      if (this.resourceElements.has(resource.id)) {
        this.updateResourceElement(resource);
      } else {
        this.createResourceElement(resource);
      }
    });
  }

  private createResourceElement(resource: Resource): void {
    const config = RESOURCE_CONFIGS[resource.resourceType];
    const element = document.createElement("div");
    element.className = "game-resource";
    element.dataset.resourceId = resource.id.toString();
    element.textContent = config.symbol;
    element.style.position = "absolute";
    element.style.left = `${resource.position.x}px`;
    element.style.top = `${resource.position.y}px`;
    element.style.color = config.color;
    element.style.fontSize = "20px";
    element.style.userSelect = "none";
    element.style.pointerEvents = "none";
    element.style.zIndex = "1";
    this.container.appendChild(element);
    this.resourceElements.set(resource.id, element);
  }

  private updateResourceElement(resource: Resource): void {
    const element = this.resourceElements.get(resource.id);
    if (element) {
      element.style.left = `${resource.position.x}px`;
      element.style.top = `${resource.position.y}px`;
    }
  }

  private removeResourceElement(resourceId: number): void {
    const element = this.resourceElements.get(resourceId);
    if (element) {
      element.remove();
      this.resourceElements.delete(resourceId);
    }
  }

  cleanup(): void {
    this.resourceElements.forEach((el) => el.remove());
    this.resourceElements.clear();
    this.resourcesState.clear(); // Clear internal state as well
    this.container.querySelectorAll(".game-resource").forEach((el) => el.remove());
  }
}
