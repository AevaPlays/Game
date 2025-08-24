import React, { useCallback, useEffect, useRef, useState } from "react";
import { setupGameContainer } from "../frontend/utils/setupGameContainer";
import { PlayerRenderingService } from "../frontend/services/PlayerRenderingService";
import { clientSocketService } from "../frontend/websocket/ClientGameSocketEvents";
import { StatsService, FpsData } from "../frontend/services/StatsService";
import { ResourceRenderingService } from "@/frontend/services/ResourceRenderingService";
import { InputService } from "@/frontend/services/InputService";
import { InventoryRenderingService } from "@/frontend/services/InventoryRenderingService";
import { MenuContainer } from "./Menu";
import { GameLoopService } from "@/frontend/services/GameLoopService";

export const GameTestComponent: React.FC = () => {
  const [selectedCharacter, setSelectedCharacter] = useState<string | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(true);
  const [menuStep, setMenuStep] = useState<"mode" | "join" | "select" | "lobby">("mode");
  const [isRunning, setIsRunning] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const isPausedRef = useRef(isPaused);
  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  const containerRef = useRef<HTMLDivElement>(null);
  const playerRenderingServiceRef = useRef<PlayerRenderingService | null>(null);
  const resourceRenderingServiceRef = useRef<ResourceRenderingService | null>(null);
  const inventoryRenderingServiceRef = useRef<InventoryRenderingService | null>(null);
  const inputServiceRef = useRef<InputService | null>(null);
  const gameLoopServiceRef = useRef<GameLoopService | null>(null);
  const [stats, setStats] = useState<FpsData>({ fps: 0, lastUpdate: 0 });
  const statsServiceRef = useRef<StatsService | null>(null);

  // useCallback to prevent stale isPaused state in the input handler
  const sendInputCallback = useCallback(
    (direction: string | null, isMoving: boolean) => {
      if (!isPausedRef.current && direction) {
        clientSocketService.sendPlayerInput(direction, isMoving);
      }
    },
    [] // No dependency on isPaused, relies on isPausedRef
  );

  useEffect(() => {
    // Listen for socket connection status
    clientSocketService.onConnect(() => {
      setIsConnected(true);
      console.log("Connected to WebSocket server");
    });

    clientSocketService.onDisconnect(() => {
      setIsConnected(false);
      console.log("Disconnected from WebSocket server");
    });
  }, []);

  useEffect(() => {
    if (isMenuOpen || !containerRef.current) return;

    setupGameContainer(containerRef.current, { width: 800, height: 600 });

    // Initialize rendering services
    playerRenderingServiceRef.current = new PlayerRenderingService(containerRef.current);
    resourceRenderingServiceRef.current = new ResourceRenderingService(containerRef.current);
    inventoryRenderingServiceRef.current = new InventoryRenderingService(containerRef.current);

    // Register rendering services with the singleton socket service
    clientSocketService.registerServices(
      playerRenderingServiceRef.current,
      resourceRenderingServiceRef.current,
      inventoryRenderingServiceRef.current
    );

    // Wire up InputService callback to socket
    inputServiceRef.current = new InputService(
      containerRef.current,
      (_playerId, direction, isMoving) => {
        sendInputCallback(direction, isMoving);
      }
    );

    // Initialize StatsService
    statsServiceRef.current = new StatsService((newStats: FpsData) => {
      setStats(newStats);
    });
    statsServiceRef.current.startMeasuring();

    // TODO: Initialize GameLoopService
    gameLoopServiceRef.current = new GameLoopService(() => {
      // The rendering loop is driven by requestAnimationFrame, but for now,
      // the core logic is event-driven from the server.
    });
    gameLoopServiceRef.current.start();

    return () => {
      playerRenderingServiceRef.current?.cleanup();
      resourceRenderingServiceRef.current?.cleanup();
      inventoryRenderingServiceRef.current?.cleanup();
      inputServiceRef.current?.cleanup();
      statsServiceRef.current?.stopMeasuring();
      gameLoopServiceRef.current?.stop();
    }
  }, [isMenuOpen, sendInputCallback]); // Effect now runs once on mount

  // Handler for starting the game from the menu
  const handleMenuStart = (character: string) => {
    setSelectedCharacter(character);
    setIsMenuOpen(false);
  };

  const handleStart = () => {
    if (!isRunning && selectedCharacter) {
      clientSocketService.emitGameStart({
        characterType: selectedCharacter,
      });
      setIsRunning(true);
      console.log("Sent game_start event to server", { selectedCharacter });
    }
  };

  const handleStop = () => {
    if (isRunning && selectedCharacter) {
      clientSocketService.emitGameStopped({
        characterType: selectedCharacter,
      });
      setTimeout(() => {
        playerRenderingServiceRef.current?.cleanup();
        resourceRenderingServiceRef.current?.cleanup?.();
        inventoryRenderingServiceRef.current?.cleanup?.();
        inputServiceRef.current?.cleanup?.();
        setIsRunning(false);
        setIsPaused(false);
        setMenuStep("mode");
        setIsMenuOpen(true);
      }, 100); // 100ms delay to allow socket event to transmit
    }
  };

  //Handler for the new pause button
  const handlePauseToggle = () => {
    if (!isRunning || !selectedCharacter) return;

    const newPausedState = !isPaused;
    setIsPaused(newPausedState);
    if (newPausedState) {
      clientSocketService.emitGamePause({
        characterType: selectedCharacter,
      });
      gameLoopServiceRef.current?.pause();
    } else {
      clientSocketService.emitGameResume({
        characterType: selectedCharacter,
      });
      gameLoopServiceRef.current?.resume();
    }
  };

  const performanceStatus = StatsService.getPerformanceStatus(stats.fps);

  // Render menu or game UI based on state
  if (isMenuOpen) {
    return <MenuContainer onStart={handleMenuStart} initialStep={menuStep} />;
  }

  // Game UI
return (
  <div
    style={{
      display: "flex",
      flexDirection: "row",
      gap: "20px",
      padding: "20px",
      backgroundColor: "#1a1a1a",
      minHeight: "100vh",
      color: "white",
    }}
  >
      {/*Inventory*/}
    <div
      style={{
        width: "300px",
        height: "908px",
        backgroundColor: "#424242ff",
        borderRadius: "8px",
        boxShadow: "0 4px 12px rgba(0,0,0,0.5)",
        padding: "10px",
        display: "flex",
        justifyContent: "flex-start",
        alignItems: "flex-start",
        fontWeight: "bold",
        fontSize: "16px",
        flexDirection: "column",
      }}
    >
      <h2 style={{ alignSelf: "center" }}>Inventory</h2>
      <p>Apples: </p>
      <p>Money bags: </p>
      <p>_____________________</p>
      <p>Total Points: </p>
    </div>
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "20px",
        flexGrow: 1,
      }}
    >
      <h1>🎮 Game Engine Test</h1>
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
      <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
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
          onClick={handlePauseToggle}
          disabled={!isRunning}
          style={{
            padding: "10px 20px",
            backgroundColor: !isRunning ? "#666" : isPaused ? "#007acc" : "#f0ad4e",
            color: "white",
            border: "none",
            borderRadius: "5px",
            cursor: !isRunning ? "not-allowed" : "pointer",
          }}
        >
          {isPaused ? "⏯️ Resume" : "⏸️ Pause"}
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
          ⏹️ Quit
        </button>
      </div>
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
          <div style={{ fontSize: "10px", opacity: 0.7 }}>{selectedCharacter?.charAt(0)}</div>
        </div>
      </div>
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

    {/*Leaderboard */}
    <div
      style={{
        width: "300px",
        height: "908px",
        backgroundColor: "#424242ff",
        borderRadius: "8px",
        boxShadow: "0 4px 12px rgba(0,0,0,0.5)",
        padding: "10px",
        display: "flex",
        justifyContent: "flex-start",
        alignItems: "flex-start",
        fontWeight: "bold",
        fontSize: "16px",
        flexDirection: "column",
      }}
    >
      <h2 style={{ alignSelf: "center" }}>Leaderboard</h2>
      <p>1. Player</p>
      <p>2. Player</p>
      <p>3. Player</p>
      <p>4. Player</p>
      <p>5. Player</p>
      <p>6. Player</p>
    </div>
  </div>
  );
};
