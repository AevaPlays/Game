import React, { useEffect, useRef, useState } from "react";
import { GameEngine, GameStats } from "../classes/GameEngine";
import { CharacterType } from "../shared/types/PlayerTypes";

interface GameTestComponentProps {
  selectedCharacter?: CharacterType;
}

export const GameTestComponent: React.FC<GameTestComponentProps> = ({
  selectedCharacter = "Wizard",
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameEngineRef = useRef<GameEngine | null>(null);
  const [stats, setStats] = useState<GameStats>({
    fps: 0,
    frameTime: 0,
    lastUpdate: 0,
  });
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    if (!containerRef.current) return;

    // Clean up any previous game engine
    if (gameEngineRef.current) {
      gameEngineRef.current.cleanup();
      gameEngineRef.current = null;
    }

    // Initialize new game engine
    const gameEngine = new GameEngine(containerRef.current, {
      width: 800,
      height: 600,
      playerSpeed: 200, // pixels per second
      targetFPS: 60,
    });

    gameEngineRef.current = gameEngine;

    // Add player with selected character
    gameEngine.addPlayer(selectedCharacter);

    return () => {
      if (gameEngineRef.current) {
        gameEngineRef.current.cleanup();
        gameEngineRef.current = null;
      }
    };
  }, [selectedCharacter]);

  useEffect(() => {
    // Stats update interval
    const statsInterval = setInterval(() => {
      if (gameEngineRef.current) {
        setStats(gameEngineRef.current.getStats());
      }
    }, 100);

    return () => clearInterval(statsInterval);
  }, []);

  const handleStart = () => {
    if (gameEngineRef.current && !isRunning) {
      gameEngineRef.current.start();
      setIsRunning(true);
    }
  };

  const handleStop = () => {
    if (gameEngineRef.current && isRunning) {
      gameEngineRef.current.stop();
      setIsRunning(false);
    }
  };

  const getPerformanceStatus = () => {
    if (stats.fps >= 55) return { color: "#00ff00", status: "Excellent" };
    if (stats.fps >= 45) return { color: "#ffff00", status: "Good" };
    if (stats.fps >= 30) return { color: "#ff8800", status: "Fair" };
    return { color: "#ff0000", status: "Poor" };
  };

  const performanceStatus = getPerformanceStatus();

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
