import { PlayerLogicService } from "../services/PlayerLogicService";
import { ResourceLogicService } from "../services/ResourceLogicService";
import { ResourceManager } from "../services/ResourceManager";

export interface GameRoom {
  playerLogicService: PlayerLogicService;
  resourceLogicService: ResourceLogicService;
  resourceManager: ResourceManager;
  gameStateInterval: NodeJS.Timeout | null;
  resourceSpawnInterval: NodeJS.Timeout | null;
  gameStarted: boolean;
  resourceSpawnLoopStarted: boolean;
  socketPlayerMap: Map<string, number>;
}
