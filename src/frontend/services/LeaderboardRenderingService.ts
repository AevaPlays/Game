import { Player } from "../../shared/types/PlayerTypes";

export class LeaderboardRenderingService {
  private container: HTMLElement;

  constructor(container: HTMLElement) {
    this.container = container;
  }

  public renderInitialLeaderboard(): void {
    this.container.innerHTML = `
      <h2 style="margin-top: 0; text-align: center; border-bottom: 1px solid #444; padding-bottom: 10px;">
        Leaderboard
      </h2>
    `;
    const list = document.createElement("ul");
    list.className = "leaderboard-list";
    list.style.listStyle = "none";
    list.style.padding = "0";
    list.style.margin = "0";

    for (let i = 1; i <= 4; i++) {
      const li = document.createElement("li");
      li.style.display = "flex";
      li.style.justifyContent = "space-between";
      li.style.padding = "8px 0";
      li.style.borderBottom = "1px solid #333";
      li.innerHTML = `<span>${i}. </span><span style="font-weight: bold;">-</span>`;
      list.appendChild(li);
    }
    this.container.appendChild(list);
  }

  public renderLeaderboard(players: Player[]): void {
    // Clear previous leaderboard
    this.container.innerHTML = `
      <h2 style="margin-top: 0; text-align: center; border-bottom: 1px solid #444; padding-bottom: 10px;">
        Leaderboard
      </h2>
    `;

    // Create leaderboard list
    const list = document.createElement("ul");
    list.className = "leaderboard-list";
    list.style.listStyle = "none";
    list.style.padding = "0";
    list.style.margin = "0";

    // Sort players by score in descending order
    const sortedPlayers = [...players].sort((a, b) => b.score - a.score);

    for (let i = 0; i < 4; i++) {
      const player = sortedPlayers[i];
      const li = document.createElement("li");
      li.style.display = "flex";
      li.style.justifyContent = "space-between";
      li.style.padding = "8px 0";
      li.style.borderBottom = "1px solid #333";

      if (player) {
        li.innerHTML = `
          <span>${i + 1}. ${player.charactername}</span>
          <span style="font-weight: bold;">${player.score}</span>
        `;
      } else {
        li.innerHTML = `<span>${i + 1}. </span><span style="font-weight: bold;">-</span>`;
      }
      list.appendChild(li);
    }

    this.container.appendChild(list);
  }

  public cleanup(): void {
    this.container.innerHTML = "";
  }
}