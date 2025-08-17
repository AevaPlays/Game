import { Resource, ResourceType, Position, RESOURCE_CONFIGS } from "../shared/types/ResourceTypes";

export class ResourceService {
  private resources: Map<number, Resource> = new Map();
  private container: HTMLElement;
  private gridSize: number;
  private resourceIdCounter = 1;

  constructor(container: HTMLElement, gridSize: number) {
    this.container = container;
    this.gridSize = gridSize;
  }

  /**
   * Spawns a single resource at specified grid position
   */
  spawnResource(resourceType: ResourceType, gridPosition: Position): Resource {
    const config = RESOURCE_CONFIGS[resourceType];
    
    const resource: Resource = {
      id: this.resourceIdCounter++,
      resourceType,
      position: {
        x: gridPosition.x * this.gridSize,
        y: gridPosition.y * this.gridSize
      },
      gridPosition: { ...gridPosition },
      value: config.baseValue,
      isCollected: false
    };

    this.resources.set(resource.id, resource);
    this.createResourceElement(resource);
    
    return resource;
  }

  /**
   * Removes a resource by ID
   */
  removeResource(resourceId: number): boolean {
    const resource = this.resources.get(resourceId);
    if (!resource) return false;

    // Remove DOM element
    const element = this.container.querySelector(`[data-resource-id="${resourceId}"]`);
    if (element) {
      element.remove();
    }

    // Remove from state
    this.resources.delete(resourceId);
    return true;
  }

  /**
   * Gets all active (non-collected) resources
   */
  getActiveResources(): Resource[] {
    return Array.from(this.resources.values()).filter(r => !r.isCollected);
  }

  /**
   * Gets resource by ID
   */
  getResource(resourceId: number): Resource | undefined {
    return this.resources.get(resourceId);
  }

  /**
   * Checks if a grid position has a resource
   */
  hasResourceAtPosition(gridPosition: Position): Resource | null {
    for (const resource of this.resources.values()) {
      if (!resource.isCollected && 
          resource.gridPosition.x === gridPosition.x && 
          resource.gridPosition.y === gridPosition.y) {
        return resource;
      }
    }
    return null;
  }

  private createResourceElement(resource: Resource): void {
    const config = RESOURCE_CONFIGS[resource.resourceType];
    const element = document.createElement('div');
    
    element.className = 'game-resource';
    element.dataset.resourceId = resource.id.toString();
    element.textContent = config.symbol;
    element.style.position = 'absolute';
    element.style.left = `${resource.position.x}px`;
    element.style.top = `${resource.position.y}px`;
    element.style.color = config.color;
    element.style.fontSize = '20px';
    element.style.userSelect = 'none';
    element.style.pointerEvents = 'none';
    element.style.zIndex = '1';
    
    this.container.appendChild(element);
  }

  cleanup(): void {
    // Remove all DOM elements
    this.container.querySelectorAll('.game-resource').forEach(el => el.remove());
    
    // Clear state
    this.resources.clear();
    this.resourceIdCounter = 1;
  }
}