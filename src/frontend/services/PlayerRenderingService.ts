import { Player, CharacterType } from "../../shared/types/PlayerTypes";

/**
 * Map each character type to their idle and walking spritesheet
 */
const CHARACTER_ASSETS: Record<CharacterType, { idle: string; moving: string; frameWidth: number; totalFrames: number }> = {
  Wizard: { idle: "/images/SpriteSheets/Wizard_idle.png", moving: "/images/SpriteSheets/Wizard_walk.png", frameWidth: 32, totalFrames: 4 },
  Knight: { idle: "/images/SpriteSheets/Knight_idle.png", moving: "/images/SpriteSheets/Knight_walk.png", frameWidth: 32, totalFrames: 4 },
  Archer: { idle: "/images/SpriteSheets/Archer_idle.png", moving: "/images/SpriteSheets/Archer_walk.png", frameWidth: 32, totalFrames: 4 },
  Warrior: { idle: "/images/SpriteSheets/Orc_idle.png", moving: "/images/SpriteSheets/Orc_walk.png", frameWidth: 32, totalFrames: 4 },
  Cleric: { idle: "/images/SpriteSheets/Priest_idle.png", moving: "/images/SpriteSheets/Priest_walk.png", frameWidth: 32, totalFrames: 4 },
  Werebear: { idle: "/images/SpriteSheets/Werebear_idle.png", moving: "/images/SpriteSheets/Werebear_walk.png", frameWidth: 32, totalFrames: 4 },
};

interface PlayerAnimation {
  idleSrc: string;
  movingSrc: string;
  frameIndex: number;
  frameTimer: number;
  frameWidth: number;
  totalFrames: number;
  lastPosition?: { x: number; y: number };
}

export class PlayerRenderingService {
  private playerElements: Map<number, HTMLElement> = new Map();
  private playerAnimations: Map<number, PlayerAnimation> = new Map();
  private container: HTMLElement;
  private animationFrameId: number | null = null;
  private latestPlayers: Player[] = [];

  constructor(container: HTMLElement) {
    this.container = container;
    this.startAnimationLoop();
  }

  public renderPlayers(players: Player[]): void {
    this.latestPlayers = players; // store latest snapshot for movement detection

    const serverPlayerIds = new Set(players.map((p) => p.id));

    players.forEach((player) => {
      if (!this.playerElements.has(player.id)) {
        this.createPlayerElement(player);
      } else {
        this.updatePlayerElement(player);
      }
    });

    this.playerElements.forEach((_, playerId) => {
      if (!serverPlayerIds.has(playerId)) {
        this.removePlayerElement(playerId);
      }
    });
  }

  private createPlayerElement(player: Player): void {
    this.removePlayerElement(player.id);

    const element = document.createElement("div");
    this.container.appendChild(element);
    this.playerElements.set(player.id, element);
    element.className = "game-player";
    element.style.position = "absolute";
    element.style.width = "32px";
    element.style.height = "32px";
    element.style.transition = "transform 0.2s ease-out";
    element.style.willChange = "transform";

    element.textContent = player.charactername.charAt(0);
    element.style.display = "flex";
    element.style.alignItems = "center";
    element.style.justifyContent = "center";
    element.style.fontWeight = "bold";
    element.style.fontSize = "16px";
    element.style.color = "white";
    element.style.textShadow = "1px 1px 2px rgba(0,0,0,0.8)";

    const assets = CHARACTER_ASSETS[player.charactername as CharacterType];
    const animation: PlayerAnimation = {
      idleSrc: assets.idle,
      movingSrc: assets.moving,
      frameIndex: 0,
      frameTimer: 0,
      frameWidth: assets.frameWidth,
      totalFrames: assets.totalFrames,
    };
    this.playerAnimations.set(player.id, animation);

    element.style.backgroundSize = `${animation.frameWidth * animation.totalFrames}px auto`;
    element.style.backgroundImage = `url(${animation.idleSrc})`;
  }

  private updatePlayerElement(player: Player): void {
    const element = this.playerElements.get(player.id);
    if (!element) return;

    element.style.transform = `translate3d(${player.position.x - 16}px, ${player.position.y - 16}px, 0)`;
  }

  private startAnimationLoop(): void {
    const loop = () => {
      this.playerElements.forEach((element, playerId) => {
        const animation = this.playerAnimations.get(playerId);
        if (!animation) return;

        const player = this.latestPlayers.find((p) => p.id === playerId);
        if (!player) return;

        // Movement detection by comparing last position to current
        const moved =
          !animation.lastPosition ||
          animation.lastPosition.x !== player.position.x ||
          animation.lastPosition.y !== player.position.y;

        animation.lastPosition = { x: player.position.x, y: player.position.y };

        if (moved) {
          animation.frameTimer += 1;
          if (animation.frameTimer > 10) {
            animation.frameTimer = 0;
            animation.frameIndex = (animation.frameIndex + 1) % animation.totalFrames;
            element.style.backgroundImage = `url(${animation.movingSrc})`;
            element.style.backgroundPosition = `-${animation.frameIndex * animation.frameWidth}px 0px`;
          }
        } else {
          element.style.backgroundImage = `url(${animation.idleSrc})`;
          element.style.backgroundPosition = "0px 0px";
          animation.frameIndex = 0;
          animation.frameTimer = 0;
        }
      });

      this.animationFrameId = requestAnimationFrame(loop);
    };

    this.animationFrameId = requestAnimationFrame(loop);
  }

  public removePlayerElement(playerId: number): void {
    const element = this.playerElements.get(playerId);
    if (element) element.remove();
    this.playerElements.delete(playerId);
    this.playerAnimations.delete(playerId);
  }

  public cleanup(): void {
    this.playerElements.forEach((el) => el.remove());
    this.playerElements.clear();
    this.playerAnimations.clear();
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    const existingPlayers = this.container.querySelectorAll(".game-player");
    existingPlayers.forEach((element) => {
      if (element.parentNode) element.parentNode.removeChild(element);
    });
  }
}
