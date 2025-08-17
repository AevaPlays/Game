import { ResourceService } from "./ResourceService";
import { GridService } from "./GridService";
import { PlayerService } from "./PlayerService";
import { Player } from "../shared/types/PlayerTypes";
import { getRandomResourceType } from "../shared/gameLogic/resourceUtils";

export interface ResourceManagerConfig {
  spawnInterval: number;
  maxResourcesOnMap: number;
}

export class ResourceManager {
  private resourceService: ResourceService;
  private gridService: GridService;
  private playerService: PlayerService;
  private config: ResourceManagerConfig;
  private lastResourceSpawn: number = 0;

  constructor(
    resourceService: ResourceService,
    gridService: GridService,
    playerService: PlayerService,
    config: ResourceManagerConfig
  ) {
    this.resourceService = resourceService;
    this.gridService = gridService;
    this.playerService = playerService;
    this.config = config;
  }

  /**
   * Called every frame to handle resource spawning and collection
   */
  update(players: Map<number, Player>): void {
    this.handleResourceSpawning();
    this.handleResourceCollection(players);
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
        !this.gridService.isCellOccupied(x, y) &&
        !this.resourceService.hasResourceAtPosition({ x, y })
      ) {
        const resourceType = getRandomResourceType();
        this.resourceService.spawnResource(resourceType, { x, y });
        break;
      }
    }
  }

  private handleResourceCollection(players: Map<number, Player>): void {
    players.forEach((player, playerId) => {
      const resource = this.resourceService.hasResourceAtPosition(player.gridPosition);

      if (resource && !resource.isCollected) {
        this.collectResourceForPlayer(playerId, resource.id);
      }
    });
  }

  private collectResourceForPlayer(playerId: number, resourceId: number): void {
    const resource = this.resourceService.getResource(resourceId);

    if (!resource) return;


    // TODO: Add inventory/score updates when UI is ready
    this.resourceService.removeResource(resourceId);

    console.log(
      `Player ${playerId} collected ${resource.resourceType} for ${resource.value} points!`
    );
    // TODO: Add sound effect, visual feedback, score update
  }

  updateConfig(config: Partial<ResourceManagerConfig>): void {
    this.config = { ...this.config, ...config };
  }
}
