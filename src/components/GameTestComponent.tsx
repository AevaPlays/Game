import React, { useEffect, useRef, useState } from "react";
import { setupGameContainer } from "../frontend/utils/setupGameContainer";
import { PlayerRenderingService } from "../frontend/services/PlayerRenderingService";
import { ClientGameSocketEvents } from "../frontend/websocket/ClientGameSocketEvents";
import { StatsService, FpsData } from "../frontend/services/StatsService";
import { ResourceRenderingService } from "@/frontend/services/ResourceRenderingService";
import { InputService } from "@/frontend/services/InputService";
import { InventoryRenderingService } from "@/frontend/services/InventoryRenderingService";
import { MenuContainer } from "./Menu";

export const GameTestComponent: React.FC = () => {
  const [selectedCharacter, setSelectedCharacter] = useState<string | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(true);
   const [menuStep, setMenuStep] = useState<'mode' | 'join' | 'select' | 'lobby'>('mode');
  const [isRunning, setIsRunning] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const playerRenderingServiceRef = useRef<PlayerRenderingService | null>(null);
  const resourceRenderingServiceRef = useRef<ResourceRenderingService | null>(null);
  const inventoryRenderingServiceRef = useRef<InventoryRenderingService | null>(null);
  const clientSocketRef = useRef<ClientGameSocketEvents | null>(null);
  const inputServiceRef = useRef<InputService | null>(null);
  const [stats, setStats] = useState<FpsData>({ fps: 0, lastUpdate: 0 });
  const statsServiceRef = useRef<StatsService | null>(null);

  useEffect(() => {
    if (isMenuOpen || !containerRef.current || !selectedCharacter) return;

    // Setup container before rendering services
    setupGameContainer(containerRef.current, { width: 800, height: 600 });

    // Initialize rendering services and socket events
    playerRenderingServiceRef.current = new PlayerRenderingService(containerRef.current);
    resourceRenderingServiceRef.current = new ResourceRenderingService(containerRef.current);
    inventoryRenderingServiceRef.current = new InventoryRenderingService(containerRef.current);
    clientSocketRef.current = new ClientGameSocketEvents(
      playerRenderingServiceRef.current,
      resourceRenderingServiceRef.current,
      inventoryRenderingServiceRef.current
    );

    // Wire up InputService callback to socket
    inputServiceRef.current = new InputService(
      containerRef.current,
      (_playerId, direction, isMoving) => {
        // Only send if direction is a string
        if (typeof direction === "string") {
          clientSocketRef.current?.sendPlayerInput(direction, isMoving);
        }
      }
    );

    // Listen for socket connection status using public methods
    clientSocketRef.current.onConnect(() => {
      setIsConnected(true);
      console.log("Connected to WebSocket server");
    });

    clientSocketRef.current.onDisconnect(() => {
      setIsConnected(false);
      console.log("Disconnected from WebSocket server");
    });

    // Initialize StatsService and start measuring FPS
    statsServiceRef.current = new StatsService((newStats: FpsData) => {
      setStats(newStats);
    });
    statsServiceRef.current.startMeasuring();

    return () => {
      playerRenderingServiceRef.current?.cleanup();
      clientSocketRef.current?.disconnect();
      statsServiceRef.current?.stopMeasuring();
    };
  }, [isMenuOpen, selectedCharacter]);

  // Handler for starting the game from the menu
  const handleMenuStart = (
    character: string,
  ) => {
    setSelectedCharacter(character);
    setIsMenuOpen(false);
  };

  const handleStart = () => {
    if (!isRunning && clientSocketRef.current && selectedCharacter) {
      clientSocketRef.current.emitGameStart({
        characterType: selectedCharacter,
      });
      setIsRunning(true);
      console.log("Sent game_start event to server", { selectedCharacter });
    }
  };

const handleStop = () => {
  if (isRunning && clientSocketRef.current && selectedCharacter) {
    clientSocketRef.current.emitGameStopped({
      characterType: selectedCharacter,
    });
    setTimeout(() => {
      playerRenderingServiceRef.current?.cleanup();
      resourceRenderingServiceRef.current?.cleanup?.();
      inventoryRenderingServiceRef.current?.cleanup?.();
      inputServiceRef.current?.cleanup?.();
      setIsRunning(false);
      setMenuStep('mode');
      setIsMenuOpen(true);
    }, 100); // 100ms delay to allow socket event to transmit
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
  );
};
