import React, { useEffect, useRef, useState } from "react";
import { GameStats } from "../classes/GameEngine";
import { CharacterType } from "../shared/types/PlayerTypes";
import { GameControllerService } from "../services/GameControllerService";
import { StatsService } from "../services/StatsService";

interface GameTestComponentProps {
  selectedCharacter?: CharacterType;
}

export const GameTestComponent: React.FC<GameTestComponentProps> = ({
  selectedCharacter = "Wizard",
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameControllerRef = useRef<GameControllerService>(new GameControllerService());
  const [stats, setStats] = useState<GameStats>({
    fps: 0,
    frameTime: 0,
    lastUpdate: 0,
  });
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    if (!containerRef.current) return;

    // Initialize game with controller service
    gameControllerRef.current.initialize(
      containerRef.current,
      {
        width: 800,
        height: 600,
        playerSpeed: 200, // pixels per second
        targetFPS: 60,
      },
      selectedCharacter
    );

    return () => {
      gameControllerRef.current.cleanup();
    };
  }, [selectedCharacter]);

  useEffect(() => {
    // Start stats updates with service
    gameControllerRef.current.startStatsUpdates(setStats);

    return () => {
      gameControllerRef.current.cleanup();
    };
  }, []);

  const handleStart = () => {
    if (!isRunning) {
      gameControllerRef.current.start();
      setIsRunning(true);
    }
  };

  const handleStop = () => {
    if (isRunning) {
      gameControllerRef.current.stop();
      setIsRunning(false);
    }
  };

  const performanceStatus = StatsService.getPerformanceStatus(stats.fps);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "20px",
        padding: "20px",
        backgroundColor: "#1a1a1a",
        minHeight: "100vh",
        color: "white",
      }}
    >
      <h1>🎮 Game Engine Test</h1>

      {/* Controls */}
      <div
        style={{
          display: "flex",
          gap: "10px",
          alignItems: "center",
        }}
      >
        <button
          onClick={handleStart}
          disabled={isRunning}
          style={{
            padding: "10px 20px",
            backgroundColor: isRunning ? "#666" : "#00aa00",
            color: "white",
            border: "none",
            borderRadius: "5px",
            cursor: isRunning ? "not-allowed" : "pointer",
          }}
        >
          {isRunning ? "▶️ Running" : "▶️ Start Game"}
        </button>

        <button
          onClick={handleStop}
          disabled={!isRunning}
          style={{
            padding: "10px 20px",
            backgroundColor: !isRunning ? "#666" : "#aa0000",
            color: "white",
            border: "none",
            borderRadius: "5px",
            cursor: !isRunning ? "not-allowed" : "pointer",
          }}
        >
          ⏹️ Stop
        </button>
      </div>

      {/* Performance Stats */}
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
        }}
      >
        <div>
          <div style={{ fontSize: "12px", opacity: 0.7 }}>FPS</div>
          <div
            style={{
              fontSize: "24px",
              fontWeight: "bold",
              color: performanceStatus.color,
            }}
          >
            {stats.fps}
          </div>
          <div style={{ fontSize: "10px", color: performanceStatus.color }}>
            {performanceStatus.status}
          </div>
        </div>

        <div>
          <div style={{ fontSize: "12px", opacity: 0.7 }}>Frame Time</div>
          <div style={{ fontSize: "18px", fontWeight: "bold" }}>{stats.frameTime.toFixed(1)}ms</div>
          <div style={{ fontSize: "10px", opacity: 0.7 }}>Target: &lt;16.7ms</div>
        </div>

        <div>
          <div style={{ fontSize: "12px", opacity: 0.7 }}>Character</div>
          <div style={{ fontSize: "18px", fontWeight: "bold" }}>{selectedCharacter}</div>
          <div style={{ fontSize: "10px", opacity: 0.7 }}>{selectedCharacter.charAt(0)}</div>
        </div>
      </div>

      {/* Game Container */}
      <div style={{ position: "relative" }}>
        <div
          ref={containerRef}
          style={{
            border: "3px solid #555",
            borderRadius: "8px",
            boxShadow: "0 4px 12px rgba(0,0,0,0.5)",
          }}
        />
      </div>
    </div>
  );
};
