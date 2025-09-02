// src/components/GameStats.tsx

import React, { useState, useEffect } from "react";
import { FpsData, StatsService } from "../frontend/services/StatsService";
import { CharacterType } from "../shared/types/PlayerTypes";
import { clientSocketService } from "../frontend/websocket/ClientGameSocketEvents";

interface GameStatsProps {
  stats: FpsData;
  elapsedTime: number;
  isPaused: boolean;
  selectedCharacter: CharacterType | null;
  formatTime: (milliseconds: number) => string;
}

export const GameStats: React.FC<GameStatsProps> = ({
  stats,
  elapsedTime,
  isPaused,
  selectedCharacter,
  formatTime,
}) => {
  const [notification, setNotification] = useState<string | null>(null);
  const performanceStatus = StatsService.getPerformanceStatus(stats.fps);

  useEffect(() => {
    const handleNotification = ({ message }: { message: string }) => {
      setNotification(message);
      const timer = setTimeout(() => {
        setNotification(null);
      }, 5000);
      return () => clearTimeout(timer);
    };

    clientSocketService.on("gameNotification", handleNotification);

    return () => {
      clientSocketService.off("gameNotification", handleNotification);
    };
  }, []);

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
        <div style={{ fontSize: "10px", opacity: 0.7 }}>
          {isPaused ? "Paused" : "Running"}
        </div>
      </div>
      <div>
        <div style={{ fontSize: "12px", opacity: 0.7 }}>Character</div>
        <div style={{ fontSize: "18px", fontWeight: "bold" }}>{selectedCharacter}</div>
        <div style={{ fontSize: "10px", opacity: 0.7 }}>{selectedCharacter?.charAt(0)}</div>
      </div>
      {notification && (
        <div style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          backgroundColor: "rgba(0, 0, 0, 0.7)",
          color: "white",
          padding: "10px 20px",
          borderRadius: "5px",
          zIndex: 10,
        }}>
          {notification}
        </div>
      )}
    </div>
  );
};