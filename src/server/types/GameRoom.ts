import { PlayerLogicService } from "../services/PlayerLogicService";
import { ResourceLogicService } from "../services/ResourceLogicService";
import { ResourceManager } from "../services/ResourceManager";
import { LeaderboardLogicService } from "../services/LeaderboardLogicService";

export interface GameRoom {
  playerLogicService: PlayerLogicService;
  resourceLogicService: ResourceLogicService;
  resourceManager: ResourceManager;
  leaderboardLogicService: LeaderboardLogicService;
  gameStateInterval: NodeJS.Timeout | null;
  resourceSpawnInterval: NodeJS.Timeout | null;
  gameStarted: boolean;
  resourceSpawnLoopStarted: boolean;
  socketPlayerMap: Map<string, number>;
  isWin: boolean;
  gameEndTimer: NodeJS.Timeout | null;
  proceededFromLobby: boolean;
}
