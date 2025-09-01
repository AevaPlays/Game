import React from "react";
import { FpsData, StatsService } from "../frontend/services/StatsService";
import { CharacterType } from "../shared/types/PlayerTypes";

interface GameStatsProps {
  stats: FpsData;
  elapsedTime: number;
  isPaused: boolean;
  selectedCharacter: CharacterType | null;
  formatTime: (milliseconds: number) => string; // Accept formatted time from parent
}

export const GameStats: React.FC<GameStatsProps> = ({
  stats,
  elapsedTime,
  isPaused,
  selectedCharacter,
  formatTime,
}) => {
  const performanceStatus = StatsService.getPerformanceStatus(stats.fps);

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
        gap: "15px",
        padding: "15px",
        backgroundColor: "#333",
        borderRadius: "8px",
        minWidth: "400px",
        textAlign: "center",
        fontFamily: "monospace",
        position: "relative",
        zIndex: 2,
      }}
    >
      <div>
        <div style={{ fontSize: "12px", opacity: 0.7 }}>FPS</div>
        <div style={{ fontSize: "24px", fontWeight: "bold", color: performanceStatus.color }}>
          {stats.fps}
        </div>
        <div style={{ fontSize: "10px", color: performanceStatus.color }}>
          {performanceStatus.status}
        </div>
      </div>
      {/* Timer display */}
      <div>
        <div style={{ fontSize: "12px", opacity: 0.7 }}>Time</div>
        <div style={{ fontSize: "24px", fontWeight: "bold" }}>{formatTime(elapsedTime)}</div>
        <div style={{ fontSize: "10px", opacity: 0.7 }}>{isPaused ? "Paused" : "Running"}</div>
      </div>
      <div>
        <div style={{ fontSize: "12px", opacity: 0.7 }}>Character</div>
        <div style={{ fontSize: "18px", fontWeight: "bold" }}>{selectedCharacter}</div>
        <div style={{ fontSize: "10px", opacity: 0.7 }}>{selectedCharacter?.charAt(0)}</div>
      </div>
    </div>
  );
};
