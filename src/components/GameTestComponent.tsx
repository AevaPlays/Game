import React, { useCallback, useEffect, useRef, useState } from "react";
import { setupGameContainer } from "../frontend/utils/setupGameContainer";
import { PlayerRenderingService } from "../frontend/services/PlayerRenderingService";
import { ResourceRenderingService } from "@/frontend/services/ResourceRenderingService";
import { InventoryRenderingService } from "@/frontend/services/InventoryRenderingService";
import { LeaderboardRenderingService } from "@/frontend/services/LeaderboardRenderingService";
import { TileRenderingService } from "@/frontend/services/TileRenderingService";
import { clientSocketService } from "../frontend/websocket/ClientGameSocketEvents";
import { StatsService, FpsData } from "@/frontend/services/StatsService";
import { InputService } from "@/frontend/services/InputService";
import { MenuContainer } from "./Menu";
import { GameLoopService } from "@/frontend/services/GameLoopService";

export const GameTestComponent: React.FC = () => {
  const [selectedCharacter, setSelectedCharacter] = useState<string | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(true);
  const [menuStep, setMenuStep] = useState<"mode" | "join" | "select" | "lobby">("mode");
  const [isRunning, setIsRunning] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [pausedBy, setPausedBy] = useState<number | null>(null);
  const isPausedRef = useRef(isPaused);

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  // --- Container refs ---
  const gameContainerRef = useRef<HTMLDivElement>(null);
  const inventoryContainerRef = useRef<HTMLDivElement>(null);
  const leaderboardContainerRef = useRef<HTMLDivElement>(null);

  // --- Service refs ---
  const tileRenderingServiceRef = useRef<TileRenderingService | null>(null);
  const playerRenderingServiceRef = useRef<PlayerRenderingService | null>(null);
  const resourceRenderingServiceRef = useRef<ResourceRenderingService | null>(null);
  const inventoryRenderingServiceRef = useRef<InventoryRenderingService | null>(null);
  const leaderboardRenderingServiceRef = useRef<LeaderboardRenderingService | null>(null);
  const inputServiceRef = useRef<InputService | null>(null);
  const gameLoopServiceRef = useRef<GameLoopService | null>(null);
  const statsServiceRef = useRef<StatsService | null>(null);

  const [stats, setStats] = useState<FpsData>({ fps: 0, lastUpdate: 0 });

  // --- Input callback ---
  const sendInputCallback = useCallback(
    (direction: string | null, isMoving: boolean) => {
      if (!isPausedRef.current && direction) {
        clientSocketService.sendPlayerInput(direction, isMoving);
      }
    },
    []
  );

  // --- Reset game state ---
  const resetGameState = useCallback(() => {
    tileRenderingServiceRef.current = null;
    playerRenderingServiceRef.current?.cleanup();
    resourceRenderingServiceRef.current?.cleanup?.();
    inventoryRenderingServiceRef.current?.cleanup?.();
    leaderboardRenderingServiceRef.current?.cleanup?.();
    inputServiceRef.current?.cleanup?.();
    statsServiceRef.current?.stopMeasuring();
    gameLoopServiceRef.current?.stop();
    setIsRunning(false);
    setIsPaused(false);
    setPausedBy(null);
    setMenuStep("mode");
    setIsMenuOpen(true);
  }, []);

  // --- WebSocket connection ---
  useEffect(() => {
    clientSocketService.onConnect(() => setIsConnected(true));
    clientSocketService.onDisconnect(() => {
      setIsConnected(false);
      resetGameState();
    });
    return () => clientSocketService.onDisconnect(() => {});
  }, [resetGameState]);

  useEffect(() => {
    const handleBeforeUnload = () => clientSocketService.disconnect();
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, []);

  // --- Initialize game & services ---
  useEffect(() => {
    if (isMenuOpen || !gameContainerRef.current || !inventoryContainerRef.current || !leaderboardContainerRef.current)
      return;

    setupGameContainer(gameContainerRef.current, { width: 828, height: 576 });

    // --- Tile Rendering ---
    tileRenderingServiceRef.current = new TileRenderingService(gameContainerRef.current);
    tileRenderingServiceRef.current.renderFloor();

    // --- Other Rendering Services ---
    playerRenderingServiceRef.current = new PlayerRenderingService(gameContainerRef.current);
    resourceRenderingServiceRef.current = new ResourceRenderingService(gameContainerRef.current);
    inventoryRenderingServiceRef.current = new InventoryRenderingService(inventoryContainerRef.current);
    leaderboardRenderingServiceRef.current = new LeaderboardRenderingService(leaderboardContainerRef.current);

    inventoryRenderingServiceRef.current.renderInitialInventory();
    leaderboardRenderingServiceRef.current.renderInitialLeaderboard();

    clientSocketService.registerServices(
      playerRenderingServiceRef.current,
      resourceRenderingServiceRef.current,
      inventoryRenderingServiceRef.current,
      leaderboardRenderingServiceRef.current
    );
    clientSocketService.registerPauseHandlers(setIsPaused, setPausedBy);

    // Input
    inputServiceRef.current = new InputService(gameContainerRef.current, (_id, dir, moving) =>
      sendInputCallback(dir, moving)
    );

    // Stats
    statsServiceRef.current = new StatsService(setStats);
    statsServiceRef.current.startMeasuring();

    // Game loop
    gameLoopServiceRef.current = new GameLoopService(() => {});
    gameLoopServiceRef.current.start();

    return () => {
      tileRenderingServiceRef.current = null;
      playerRenderingServiceRef.current?.cleanup();
      resourceRenderingServiceRef.current?.cleanup();
      inventoryRenderingServiceRef.current?.cleanup();
      leaderboardRenderingServiceRef.current?.cleanup();
      inputServiceRef.current?.cleanup();
      statsServiceRef.current?.stopMeasuring();
      gameLoopServiceRef.current?.stop();
    };
  }, [isMenuOpen, sendInputCallback]);

  // --- Menu Handlers ---
  const handleMenuStart = (character: string) => {
    setSelectedCharacter(character);
    setIsMenuOpen(false);
  };
  const handleStart = () => {
    if (!isRunning && selectedCharacter) {
      clientSocketService.emitGameStart({ characterType: selectedCharacter });
      setIsRunning(true);
    }
  };
  const handleStop = () => {
    if (isRunning && selectedCharacter) {
      clientSocketService.emitGameStopped({ characterType: selectedCharacter });
      setTimeout(resetGameState, 100);
    }
  };
  const handlePauseToggle = () => {
    if (!isRunning || !selectedCharacter) return;
    const newPausedState = !isPaused;
    if (newPausedState) {
      clientSocketService.emitGamePause({ characterType: selectedCharacter });
      gameLoopServiceRef.current?.pause();
    } else {
      clientSocketService.emitGameResume({ characterType: selectedCharacter });
      gameLoopServiceRef.current?.resume();
    }
  };

  const currentPlayerId = playerRenderingServiceRef.current?.getCurrentPlayerId();
  const canControlPause = !isPaused || (isPaused && pausedBy === currentPlayerId);
  const performanceStatus = StatsService.getPerformanceStatus(stats.fps);

  // --- Render ---
  if (isMenuOpen) return <MenuContainer onStart={handleMenuStart} initialStep={menuStep} />;

  //Game UI
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        padding: "20px",
        minHeight: "100vh",
        color: "white",
        gap: "20px",
        alignItems: "flex-start",
        position: "relative",
        backgroundImage: "url('/images/TileSets/Water.png')",
        backgroundSize: "cover",
        backgroundRepeat: "no-repeat",
        backgroundPosition: "center",
      }}
    >
      {/* Black, semi-transparent overlay on top of the background image */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          backgroundColor: "rgba(0, 0, 0, 0.25)",
          zIndex: 0,
        }}
      ></div>

      {/* Inventory */}
      <div
        ref={inventoryContainerRef}
        className="inventory"
        style={{
          width: "220px",
          backgroundColor: "rgba(30, 30, 30, 0.5)",
          borderRadius: "8px",
          padding: "20px",
          color: "#e5e7eb",
          fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
          position: "relative",
          zIndex: 1,
        }}
      >
        <h2
          style={{
            marginTop: 0,
            textAlign: "center",
            borderBottom: "1px solid #444",
            paddingBottom: "10px",
          }}
        >
          Inventory
        </h2>
      </div>

      {/* Center Column */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "20px",
          flexGrow: 1,
          position: "relative",
          zIndex: 1,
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

        {/* Buttons */}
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
            disabled={!isRunning || !canControlPause}
            style={{
              padding: "10px 20px",
              backgroundColor: !isRunning || !canControlPause ? "#666" : isPaused ? "#007acc" : "#f0ad4e",
              color: "white",
              border: "none",
              borderRadius: "5px",
              cursor: !isRunning || !canControlPause ? "not-allowed" : "pointer",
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

        {/* Stats & Info */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
            gap: "15px",
            padding: "15px",
            backgroundColor: "rgba(51, 51, 51, 0.5)",
            borderRadius: "8px",
            width: "100%",
            maxWidth: "500px",
            textAlign: "center",
            fontFamily: "monospace",
            position: "relative",
            zIndex: 1,
          }}
        >
          <div>
            <div style={{ fontSize: "12px", opacity: 0.7 }}>FPS</div>
            <div style={{ fontSize: "24px", fontWeight: "bold", color: performanceStatus.color }}>{stats.fps}</div>
            <div style={{ fontSize: "10px", color: performanceStatus.color }}>{performanceStatus.status}</div>
          </div>
          <div>
            <div style={{ fontSize: "12px", opacity: 0.7 }}>Character</div>
            <div style={{ fontSize: "18px", fontWeight: "bold" }}>{selectedCharacter}</div>
            <div style={{ fontSize: "10px", opacity: 0.7 }}>{selectedCharacter?.charAt(0)}</div>
          </div>
        </div>

        {/* Game Canvas */}
        <div
          ref={gameContainerRef}
          style={{
            boxShadow: "0 4px 12px rgba(0,0,0,0.5)",
            position: "relative",
            width: "828px",
            height: "624px",
          }}
        />
      </div>

      {/* Leaderboard */}
      <div
        ref={leaderboardContainerRef}
        className="leaderboard"
        style={{
          width: "220px",
          backgroundColor: "rgba(30, 30, 30, 0.5)",
          borderRadius: "8px",
          padding: "20px",
          color: "#e5e7eb",
          fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
          position: "relative",
          zIndex: 1,
        }}
      >
        <h2
          style={{
            marginTop: 0,
            textAlign: "center",
            borderBottom: "1px solid #444",
            paddingBottom: "10px",
          }}
        >
          Leaderboard
        </h2>
      </div>
    </div>
  );
}