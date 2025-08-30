import { Player } from "../../shared/types/PlayerTypes";

export class LeaderboardLogicService {
  /**
   * Sorts players by score in descending order.
   * @param players - The array of players to sort.
   * @returns A new array of players sorted by score.
   */
  public getSortedPlayers(players: Player[]): Player[] {
    return [...players].sort((a, b) => b.score - a.score);
  }
}
