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
  private pauseStartTime: number | null = null;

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
      spawnTime: Date.now(),
      totalPausedTime: 0,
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

  /**
   * Removes expired mushrooms (mushrooms that have been on the map for more than the specified duration)
   * Uses effective time (actual time minus paused time)
   */
  removeExpiredMushrooms(expirationTimeMs: number = 10000): number {
    const now = Date.now();
    let removedCount = 0;

    for (const [id, resource] of this.resources.entries()) {
      if (resource.resourceType === ResourceType.MUSHROOM && !resource.isCollected) {
        // Calculate effective time (total time - paused time)
        const effectiveTime = now - resource.spawnTime - resource.totalPausedTime;

        if (effectiveTime >= expirationTimeMs) {
          this.resources.delete(id);
          removedCount++;
          console.log(
            `[ResourceLogicService] Expired mushroom removed at (${resource.gridPosition.x}, ${resource.gridPosition.y})`
          );
        }
      }
    }

    return removedCount;
  }

  /**
   * Called when the game is paused - records pause start time
   */
  onGamePaused(): void {
    this.pauseStartTime = Date.now();

  }

  /**
   * Called when the game is resumed - adds paused duration to all active resources
   */
  onGameResumed(): void {
    if (this.pauseStartTime !== null) {
      const pauseDuration = Date.now() - this.pauseStartTime;


      // Add pause duration to all active resources
      for (const resource of this.resources.values()) {
        if (!resource.isCollected) {
          resource.totalPausedTime += pauseDuration;
        }
      }

      this.pauseStartTime = null;
    }
  }

  cleanup(): void {
    this.resources.clear();
    this.resourceIdCounter = 1;
    this.pauseStartTime = null;
  }
}
