import React, { useCallback, useEffect, useRef, useState } from "react";
import { setupGameContainer } from "../frontend/utils/setupGameContainer";
import { PlayerRenderingService } from "../frontend/services/PlayerRenderingService";
import { clientSocketService } from "../frontend/websocket/ClientGameSocketEvents";
import { StatsService, FpsData } from "../frontend/services/StatsService";
import { ResourceRenderingService } from "@/frontend/services/ResourceRenderingService";
import { InputService } from "@/frontend/services/InputService";
import { MenuContainer } from "./Menu";
import { GameLoopService } from "@/frontend/services/GameLoopService";
import { CharacterType, GameWinEvent, Player } from "@/shared/types/PlayerTypes";
import Inventory, { InventoryItem } from "./Inventory";
import Leaderboard from "./Leaderboard";
import { TileRenderingService } from "@/frontend/services/TileRenderingService";
import WinMenu from "./WinMenu";
import RestartButton from "./RestartButton";
import { GameStats } from "./GameStats";
import { Howl } from "howler"; // Import Howl
import ButtonSound from "../public/audio/Button.mp3"; // Import audio files
import GameThemeSound from "../public/audio/GameTheme.mp3";
import PickUpSound from "../public/audio/PickUp.mp3";

export const MainGameComponent: React.FC = () => {
  const [elapsedTime, setElapsedTime] = useState(0);
  const tileRenderingServiceRef = useRef<TileRenderingService | null>(null);
  const [selectedCharacter, setSelectedCharacter] = useState<CharacterType | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(true);
  const [menuStep, setMenuStep] = useState<"mode" | "join" | "select" | "lobby">("mode");
  const [mode, setMode] = useState<"host" | "join" | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [pausedBy, setPausedBy] = useState<number | null>(null);
  const isPausedRef = useRef(isPaused);
  const [isWin, setIsWin] = useState(false);
  const [winnerId, setWinnerId] = useState<number | null>(null);
  const [winnerScore, setWinnerScore] = useState<number | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [leaderboardData, setLeaderboardData] = useState<Player[]>([]);
  const [inventoryData, setInventoryData] = useState<{
    inventory: InventoryItem[];
    totalScore: number;
  }>({ inventory: [], totalScore: 0 });

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);
  const startTimeRef = useRef<number | null>(null);
  const accumulatedTimeRef = useRef(0);
  const animationFrameRef = useRef<number | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const playerRenderingServiceRef = useRef<PlayerRenderingService | null>(null);
  const resourceRenderingServiceRef = useRef<ResourceRenderingService | null>(null);
  const inputServiceRef = useRef<InputService | null>(null);
  const gameLoopServiceRef = useRef<GameLoopService | null>(null);
  const [stats, setStats] = useState<FpsData>({ fps: 0, lastUpdate: 0 });
  const statsServiceRef = useRef<StatsService | null>(null);
  // Refs for audio functionality
  const gameThemeSoundRef = useRef<Howl | null>(null);
  const buttonSoundRef = useRef<Howl | null>(null);
  const pickUpSoundRef = useRef<Howl | null>(null);
  // Ref to track previous score for pickup sound detection
  const previousScoreRef = useRef<number>(0);

  // Initialize and clean up audio
  useEffect(() => {
    gameThemeSoundRef.current = new Howl({
      src: [GameThemeSound],
      loop: true,
      volume: 0.2,
      html5: false,
    });

    buttonSoundRef.current = new Howl({
      src: [ButtonSound],
      volume: 0.5,
      html5: true,
    });

    // PickUpSound is now correctly initialized here
    pickUpSoundRef.current = new Howl({
      src: [PickUpSound],
      volume: 0.5,
      html5: false, // use Web Audio API for better performance
    });

    return () => {
      gameThemeSoundRef.current?.unload();
      buttonSoundRef.current?.unload();
      pickUpSoundRef.current?.unload();
    };
  }, []);

  const playButtonSound = () => {
    buttonSoundRef.current?.play();
  };

  const playThemeMusic = () => {
    if (gameThemeSoundRef.current && !gameThemeSoundRef.current.playing()) {
      gameThemeSoundRef.current.play();
    }
  };

  const stopThemeMusic = () => {
    gameThemeSoundRef.current?.stop();
  };

  const playPickUpSound = () => {
    // This will now correctly play the sound when called.
    pickUpSoundRef.current?.play();
  };

  // useCallback to prevent stale isPaused state in the input handler
  const sendInputCallback = useCallback(
    (direction: string | null, isMoving: boolean) => {
      if (!isPausedRef.current && direction) {
        clientSocketService.sendPlayerInput(direction, isMoving);
      }
    },
    [] // No dependency on isPaused, relies on isPausedRef
  );

  // A generic cleanup function to reset the game state immediately
  const resetGameState = useCallback(() => {
    playerRenderingServiceRef.current?.cleanup();
    resourceRenderingServiceRef.current?.cleanup?.();
    inputServiceRef.current?.cleanup?.();
    statsServiceRef.current?.stopMeasuring();
    gameLoopServiceRef.current?.stop();
    setElapsedTime(0);
    startTimeRef.current = null;
    accumulatedTimeRef.current = 0;
    if (animationFrameRef.current !== null) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    setIsRunning(false);
    setIsPaused(false);
    setPausedBy(null);
    setIsWin(false); // Reset win state
    setWinnerId(null); // Reset winner ID
    setWinnerScore(null); // Reset winner score
    setPlayers([]); // Reset players state
    setInventoryData({ inventory: [], totalScore: 0 }); // Reset inventory state
    setLeaderboardData([]); // Reset leaderboard state
    setMenuStep("mode");
    setIsMenuOpen(true);
  }, []); // Empty dependency array, this function is stable

  useEffect(() => {
    // Listen for socket connection status
    clientSocketService.onConnect(() => {
      setIsConnected(true);
      console.log("Connected to WebSocket server");
    });

    clientSocketService.onDisconnect(() => {
      setIsConnected(false);
      console.log("Disconnected from WebSocket server. Cleaning up immediately.");
      resetGameState(); // Call the cleanup function directly, no timeout needed.
    });

    // Clean up listeners when the component unmounts
    return () => {
      clientSocketService.onDisconnect(() => {}); // Deregister listener
    };
  }, [resetGameState]);

  useEffect(() => {
    /** This ensures that when the user closes or refreshes the tab,
     * we explicitly tell the server we are disconnecting.
     * This allows the server to clean up the player state immediately.
     */
    const handleBeforeUnload = () => {
      clientSocketService.disconnect();
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    // Cleanup the event listener when the component unmounts
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, []);

  // Separate useEffect for audio control to avoid recreating game services
  useEffect(() => {
    // Control game theme music based on isRunning and isPaused states
    if (isRunning && !isPaused) {
      playThemeMusic();
    } else {
      stopThemeMusic();
    }
  }, [isRunning, isPaused]);

  useEffect(() => {
    if (isMenuOpen || !containerRef.current || !rootRef.current) return;

    setupGameContainer(containerRef.current, { width: 828, height: 598 });

    tileRenderingServiceRef.current = new TileRenderingService(containerRef.current);
    tileRenderingServiceRef.current.renderFloor();

    // Initialize rendering services
    playerRenderingServiceRef.current = new PlayerRenderingService(containerRef.current);
    resourceRenderingServiceRef.current = new ResourceRenderingService(containerRef.current);

    // Register rendering services with the singleton socket service
    clientSocketService.registerServices(
      playerRenderingServiceRef.current,
      resourceRenderingServiceRef.current,
      setInventoryData, // Pass state setter instead of service
      setLeaderboardData // Pass state setter instead of service
    );
    clientSocketService.registerPauseHandlers(setIsPaused, setPausedBy);
    clientSocketService.registerIsRunningHandler(setIsRunning);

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

    gameLoopServiceRef.current = new GameLoopService(() => {
      // This callback can be used for game logic updates if needed
      // The actual rendering is handled by GameLoopService itself
    });

    // Register only the rendering services that need rAF
    gameLoopServiceRef.current.registerRenderingServices(
      playerRenderingServiceRef.current,
      resourceRenderingServiceRef.current
    );

    gameLoopServiceRef.current.start();

    return () => {
      playerRenderingServiceRef.current?.cleanup();
      resourceRenderingServiceRef.current?.cleanup();
      inputServiceRef.current?.cleanup();
      statsServiceRef.current?.stopMeasuring();
      gameLoopServiceRef.current?.stop();
    };
  }, [isMenuOpen, sendInputCallback]);

  // Handle pickup sound based on inventory score changes
  useEffect(() => {
    const currentScore = inventoryData.totalScore;
    const previousScore = previousScoreRef.current;

    // Play pickup sound if score changed (increase or decrease, indicating a resource was collected)
    if (currentScore !== previousScore) {
      playPickUpSound();
    }

    // Update the previous score reference
    previousScoreRef.current = currentScore;
  }, [inventoryData.totalScore]);

  useEffect(() => {
    const tick = () => {
      if (startTimeRef.current !== null) {
        const now = performance.now();
        const elapsed = accumulatedTimeRef.current + (now - startTimeRef.current);
        setElapsedTime(elapsed);
        animationFrameRef.current = requestAnimationFrame(tick);
      }
    };

    if (isRunning && !isPaused) {
      // Start or resume
      startTimeRef.current = performance.now();
      animationFrameRef.current = requestAnimationFrame(tick);
    } else {
      // Pause or stop
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
      if (startTimeRef.current !== null) {
        // Save elapsed time up to pause
        accumulatedTimeRef.current += performance.now() - startTimeRef.current;
        startTimeRef.current = null;
      }
    }

    return () => {
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isRunning, isPaused]);

  // Handler for starting the game from the menu
  const handleMenuStart = (character: CharacterType, gameMode: "host" | "join") => {
    setSelectedCharacter(character);
    setMode(gameMode);
    setIsMenuOpen(false);
  };

  const handleStart = () => {
    playButtonSound();
    if (isWin) return;
    if (!isRunning && selectedCharacter) {
      clientSocketService.emitGameStart();
      console.log("Sent game_start event to server", { selectedCharacter });
    }
  };

  const handleQuit = () => {
    playButtonSound();
    if (isRunning && selectedCharacter) {
      clientSocketService.emitGameQuit();

      setInventoryData({ inventory: [], totalScore: 0 });
      setLeaderboardData([]);
    }
  };

  // Handler for the pause button
  const handlePauseToggle = () => {
    playButtonSound();
    if (isWin) return;
    if (!isRunning || !selectedCharacter) return;

    const newPausedState = !isPaused;
    // Dont set state directly, rely on server event
    if (newPausedState) {
      clientSocketService.emitGamePause();
      gameLoopServiceRef.current?.pause();
    } else {
      clientSocketService.emitGameResume();
      gameLoopServiceRef.current?.resume();
    }
  };

  const currentPlayerId = playerRenderingServiceRef.current?.getCurrentPlayerId();
  const canControlPause = !isPaused || (isPaused && pausedBy === currentPlayerId);

  // Time formatting
  const formatTime = (milliseconds: number) => {
    const totalSeconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  };

  // Listen for the game_win event
  useEffect(() => {
    const onGameWin = (payload: GameWinEvent) => {
      console.log("GAME WIN EVENT", payload);
      setIsWin(true);
      setWinnerId(payload.winnerId);
      setWinnerScore(payload.winnerScore);
      setPlayers(payload.players);

      // Stop loop + cancel animations
      gameLoopServiceRef.current?.stop();
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
      setIsRunning(false);
      setIsPaused(false);

      // Clear UI state when game ends
      setInventoryData({ inventory: [], totalScore: 0 });
      setLeaderboardData([]);
    };

    clientSocketService.onGameWin(onGameWin);

    return () => {
      clientSocketService.off("game_win", onGameWin);
    };
  }, []);

  // Listen for the game_quitted event
  useEffect(() => {
    const onGameQuitted = (data: { actor: number }) => {
      console.log("GAME QUITTED EVENT", data);
      const currentPlayerId = playerRenderingServiceRef.current?.getCurrentPlayerId();

      // Only reset game state if the current player is the one who quit
      if (currentPlayerId === data.actor) {
        console.log("Current player quit - resetting to menu");
        resetGameState();
      } else {
        console.log("Another player quit - game continues");
        // Game continues for other players, player removal is handled by player_left event
      }
    };

    clientSocketService.on("game_quitted", onGameQuitted);

    return () => {
      clientSocketService.off("game_quitted", onGameQuitted);
    };
  }, [resetGameState]);

  // Listen for game restart event
  useEffect(() => {
    const handleGameRestarted = () => {
      // Reset only the game state, not the UI state - stay in game world
      setElapsedTime(0);
      startTimeRef.current = null;
      accumulatedTimeRef.current = 0;
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
      setIsRunning(false);
      setIsPaused(false);
      setPausedBy(null);
      setIsWin(false);
      setWinnerId(null);
      setWinnerScore(null);

      // Clear frontend UI displays
      setInventoryData({ inventory: [], totalScore: 0 });
      setLeaderboardData([]);
      resourceRenderingServiceRef.current?.cleanup?.();
      playerRenderingServiceRef.current?.cleanup();
    };

    window.addEventListener("gameRestarted", handleGameRestarted);

    return () => {
      window.removeEventListener("gameRestarted", handleGameRestarted);
    };
  }, []);

  // Render menu, game UI, or win screen based on state
  if (isMenuOpen) {
    return <MenuContainer onStart={handleMenuStart} initialStep={menuStep} />;
  }

  if (isWin) {
    return (
      <WinMenu
        winnerId={winnerId!}
        winnerScore={winnerScore!}
        currentPlayerId={playerRenderingServiceRef.current?.getCurrentPlayerId() ?? null}
        players={players}
        onPlayAgain={resetGameState}
      />
    );
  }

  // Game UI
  return (
    <div
      ref={rootRef}
      style={{
        minHeight: "100vh",
        padding: "20px",
        color: "white",
        display: "flex",
        justifyContent: "center",
        alignItems: "flex-start",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "row",
          alignItems: "flex-start",
          gap: "35px",
        }}
      >
        <div style={{ flexShrink: 0, marginTop: "235px" }}>
          <Inventory inventory={inventoryData.inventory} totalScore={inventoryData.totalScore} />
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            position: "relative",
            zIndex: 1,
            flexShrink: 0,
          }}
        >
          <h1
            aria-label="Bramble and Bounty"
            style={{ color: "#228B22", transform: "translateY(-30px)" }}
          >
            <span aria-hidden="true" style={{ marginRight: 8 }}>
              🌲🧺
            </span>
            Bramble and Bounty
          </h1>

          <div
            style={{
              padding: "5px 10px",
              backgroundColor: isConnected ? "#00aa00" : "#aa0000",
              color: "white",
              borderRadius: "5px",
              fontSize: "14px",
              marginBottom: "10px",
              transform: "translateY(-30px)",
            }}
          >
            {isConnected ? "🟢 Connected" : "🔴 Disconnected"} - {selectedCharacter}
          </div>

          <div
            style={{
              display: "flex",
              gap: "10px",
              alignItems: "center",
              transform: "translateY(-30px)",
              marginBottom: "10px",
            }}
          >
            {mode === "host" && (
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
            )}
            <button
              onClick={handlePauseToggle}
              disabled={!isRunning || !canControlPause}
              style={{
                padding: "10px 20px",
                backgroundColor:
                  !isRunning || !canControlPause ? "#666" : isPaused ? "#007acc" : "#f0ad4e",
                color: "white",
                border: "none",
                borderRadius: "5px",
                cursor: !isRunning || !canControlPause ? "not-allowed" : "pointer",
              }}
            >
              {isPaused ? "⏯️ Resume" : "⏸️ Pause"}
            </button>
            <RestartButton
              mode={mode}
              isWin={isWin}
              selectedCharacter={selectedCharacter}
              onButtonClick={playButtonSound}
            />
            <button
              onClick={handleQuit}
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

          <div style={{ transform: "translateY(-30px)", marginBottom: "-10px" }}>
            <GameStats
              stats={stats}
              elapsedTime={elapsedTime}
              isPaused={isPaused}
              selectedCharacter={selectedCharacter}
              formatTime={formatTime}
            />
          </div>

          <div
            style={{
              position: "absolute",
              width: "870px",
              height: "640px",
              top: "235px",
              backgroundImage: "url('/images/TileSets/Water.png')",
              backgroundSize: "cover",
              backgroundRepeat: "no-repeat",
              backgroundPosition: "center",
              borderRadius: "8px",
              zIndex: 0,
            }}
          />

          <div
            ref={containerRef}
            id="game-container"
            style={{
              position: "relative",
              width: "828px",
              height: "598px",
              marginTop: "10px",
              boxShadow: "0 3px 12px rgba(0,0,0,0.5)",
              border: "none",
              zIndex: 1,
            }}
          />
        </div>

        <div style={{ flexShrink: 0, marginTop: "235px" }}>
          <Leaderboard entries={leaderboardData} />
        </div>
      </div>
    </div>
  );
};

