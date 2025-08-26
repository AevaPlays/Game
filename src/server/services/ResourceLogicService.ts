import {
  Resource,
  ResourceType,
  Position,
  RESOURCE_CONFIGS,
} from "../../shared/types/ResourceTypes";

export class ResourceLogicService {
  private resources: Map<number, Resource> = new Map();
  private gridSize: number;
  private resourceIdCounter = 1;

  constructor(gridSize: number) {
    this.gridSize = gridSize;
  }

  spawnResource(resourceType: ResourceType, gridPosition: Position): Resource {
    const config = RESOURCE_CONFIGS[resourceType];
    console.log(
      `[ResourceLogicService] Spawning resource ${resourceType} at (${gridPosition.x}, ${gridPosition.y})`
    );
    const resource: Resource = {
      id: this.resourceIdCounter++,
      resourceType,
      position: {
        x: gridPosition.x * this.gridSize,
        y: gridPosition.y * this.gridSize,
      },
      gridPosition: { ...gridPosition },
      value: config.baseValue,
      isCollected: false,
    };
    this.resources.set(resource.id, resource);
    return resource;
  }

  removeResource(resourceId: number): boolean {
    return this.resources.delete(resourceId);
  }

  getActiveResources(): Resource[] {
    return Array.from(this.resources.values()).filter((r) => !r.isCollected);
  }

  getResource(resourceId: number): Resource | undefined {
    return this.resources.get(resourceId);
  }

  hasResourceAtPosition(gridPosition: Position): Resource | null {
    for (const resource of this.resources.values()) {
      if (
        !resource.isCollected &&
        resource.gridPosition.x === gridPosition.x &&
        resource.gridPosition.y === gridPosition.y
      ) {
        return resource;
      }
    }
    return null;
  }

  markResourceCollected(resourceId: number): void {
    const resource = this.resources.get(resourceId);
    if (resource) {
      resource.isCollected = true;
    }
  }

  getAllResources(): Resource[] {
    return Array.from(this.resources.values());
  }

  cleanup(): void {
    this.resources.clear();
    this.resourceIdCounter = 1;
  }
}
