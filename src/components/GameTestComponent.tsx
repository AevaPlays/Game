import React, { useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";
import { CharacterType } from "../shared/types/PlayerTypes";
import { GameControllerService } from "../services/GameControllerService";
import { StatsService, FpsData } from "../services/StatsService";

interface GameTestComponentProps {
  selectedCharacter?: CharacterType;
}

export const GameTestComponent: React.FC<GameTestComponentProps> = ({
  selectedCharacter = "Wizard",
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameControllerRef = useRef<GameControllerService>(new GameControllerService());
  const socketRef = useRef<Socket | null>(null);
  const [stats, setStats] = useState<FpsData>({
    fps: 0,
    lastUpdate: 0,
  });
  const [isRunning, setIsRunning] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const playerId = useRef(`player_${Math.floor(Math.random() * 1000)}`);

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

  // Set up socket connection
  useEffect(() => {
    // Connect to the socket server with explicit URL including protocol and port
    const socket = io("http://localhost:9001", {
      reconnectionAttempts: 5, // Try to reconnect 5 times
      reconnectionDelay: 1000, // Wait 1 second between reconnection attempts
      autoConnect: true, // Connect automatically
    });

    socketRef.current = socket;

    // Set up event listeners
    socket.on("connect", () => {
      setIsConnected(true);
      console.log("Connected to WebSocket server");

      // Set socket reference in game controller
      gameControllerRef.current.setSocket(socket);
    });

    socket.on("connect_error", (error) => {
      console.error("Connection error:", error);
      setIsConnected(false);
    });

    socket.on("disconnect", () => {
      setIsConnected(false);
      console.log("Disconnected from WebSocket server");
    });

    socket.on("game_started", (data) => {
      console.log("Game started event received:", data);
      // Auto-start the game when server sends game_started event
      if (!isRunning) {
        gameControllerRef.current.start();
        setIsRunning(true);
      }
    });

    // Handle remote player input
    socket.on("remote_player_input", (data) => {
      const { playerId, direction, isMoving } = data;
      console.log("Remote player input received:", { playerId, direction, isMoving });

      // Update the local game state with remote player input
      if (gameControllerRef.current) {
        gameControllerRef.current.setRemotePlayerInput(playerId, direction, isMoving);
      }
    });

    // Handle remote player movement
    socket.on("remote_player_moved", (data) => {
      const { playerId, x, y, direction } = data;
      console.log("Remote player moved:", { playerId, x, y, direction });

      // Future: Could be used for position synchronization if needed
    });

    // Clean up connection on unmount
    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, []); // Remove isRunning dependency!

  const handleStart = () => {
    if (!isRunning) {
      // Only send event to server
      if (socketRef.current) {
        socketRef.current.emit("game_start", {
          playerId: playerId.current,
          characterType: selectedCharacter,
        });
        console.log("Sent game_start event to server");
      }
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

      {/* Connection Status */}
      <div
        style={{
          padding: "5px 10px",
          backgroundColor: isConnected ? "#00aa00" : "#aa0000",
          color: "white",
          borderRadius: "5px",
          fontSize: "14px",
          marginBottom: "10px",
        }}
      >
        {isConnected ? "🟢 Connected" : "🔴 Disconnected"} - {selectedCharacter}
      </div>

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
          ⏹️ Pause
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
