import { Player } from "../../shared/types/PlayerTypes";

export class LeaderboardRenderingService {
  constructor() {}

  public renderInitialLeaderboard(): void {
    this.renderLeaderboard([]);
  }

  public renderLeaderboard(players: Player[]): void {
    for (let i = 0; i < 4; i++) {
      const player = players[i];
      const nameSpan = document.querySelector<HTMLElement>(`#leaderboard-name-${i}`);
      const scoreSpan = document.querySelector<HTMLElement>(`#leaderboard-score-${i}`);

      if (nameSpan && scoreSpan) {
        if (player) {
          nameSpan.textContent = player.charactername;
          scoreSpan.textContent = `${player.score}`;
        } else {
          nameSpan.textContent = "-";
          scoreSpan.textContent = "-";
        }
      }
    }
  }

  public cleanup(): void {
    this.renderLeaderboard([]);
  }
}
