import { ResourceLogicService } from "./ResourceLogicService";
import { GridService } from "./GridService";

import { getRandomResourceType } from "../../shared/gameLogic/resourceUtils";

export interface ResourceManagerConfig {
  spawnInterval: number;
  maxResourcesOnMap: number;
  mushroomExpirationTime: number; // Time in milliseconds after which mushrooms expire
}

export class ResourceManager {
  private resourceService: ResourceLogicService;
  private gridService: GridService;

  private config: ResourceManagerConfig;
  private lastResourceSpawn: number = 0;

  constructor(
    resourceService: ResourceLogicService,
    gridService: GridService,
    config: ResourceManagerConfig
  ) {
    this.resourceService = resourceService;
    this.gridService = gridService;

    this.config = config;
  }

  /**
   * Called every frame to handle resource spawning and collection
   */
  update(isGamePaused: boolean = false): void {
    if (!isGamePaused) {
      this.handleMushroomExpiration();
    }
    this.handleResourceSpawning();
  }

  private handleMushroomExpiration(): void {
    const removedCount = this.resourceService.removeExpiredMushrooms(
      this.config.mushroomExpirationTime
    );
    if (removedCount > 0) {
      console.log(`[ResourceManager] Removed ${removedCount} expired mushrooms`);
    }
  }

  private handleResourceSpawning(): void {
    const now = Date.now();
    const activeResources = this.resourceService.getActiveResources();

    if (
      now - this.lastResourceSpawn >= this.config.spawnInterval &&
      activeResources.length < this.config.maxResourcesOnMap
    ) {
      this.spawnRandomResource();
      this.lastResourceSpawn = now;
    }
  }

  private spawnRandomResource(): void {
    const { width, height } = this.gridService.getGridDimensions();

    for (let attempts = 0; attempts < 50; attempts++) {
      const x = Math.floor(Math.random() * width);
      const y = Math.floor(Math.random() * height);

      if (
        this.gridService.isCellFree(x, y) &&
        !this.resourceService.hasResourceAtPosition({ x, y })
      ) {
        const resourceType = getRandomResourceType();
        this.resourceService.spawnResource(resourceType, { x, y });
        break;
      }
    }
  }

  updateConfig(config: Partial<ResourceManagerConfig>): void {
    this.config = { ...this.config, ...config };
  }

  reset(): void {
    this.lastResourceSpawn = 0;
  }
}
