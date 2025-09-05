import React, { useState, useEffect, useRef } from "react";
import { clientSocketService } from "../frontend/websocket/ClientGameSocketEvents";
import { CharacterType, Player } from "../shared/types/PlayerTypes";
import { Howl } from "howler";
import MainMenuSound from "../public/audio/MainMenu.mp3";
import Button from "../public/audio/Button.mp3";

interface MenuContainerProps {
  onStart: (character: CharacterType, mode: "host" | "join", roomCode?: string) => void;
  initialStep?: "mode" | "join" | "select" | "lobby";
}

interface Character {
  name: CharacterType;
  img: string;
}

export const MenuContainer: React.FC<MenuContainerProps> = ({ onStart, initialStep = "mode" }) => {
  const [step, setStep] = useState<"mode" | "join" | "select" | "lobby" | "help">(initialStep);
  const [selectedCharacter, setSelectedCharacter] = useState<CharacterType | null>(null);
  const [mode, setMode] = useState<"host" | "join" | null>(null);
  const [roomCode, setRoomCode] = useState<string>("");
  const [displayRoomCode, setDisplayRoomCode] = useState<string>("Generating...");
  const [players, setPlayers] = useState<Player[]>([]);
  const [takenCharacters, setTakenCharacters] = useState<CharacterType[]>([]);
  const [joinError, setJoinError] = useState<string>("");
  const attemptedCharacterRef = useRef<CharacterType | null>(null);
  const menuSoundRef = useRef<Howl | null>(null);
  const buttonSoundRef = useRef<Howl | null>(null);

  // Effect to initialize and clean up the sound
  useEffect(() => {
    // Initialize the sounds only once
    menuSoundRef.current = new Howl({
      src: [MainMenuSound],
      loop: true,
      volume: 0.3,
      html5: true,
    });

    buttonSoundRef.current = new Howl({
      src: [Button],
      loop: false,
      volume: 0.5,
      html5: true,
    });

    // The cleanup function will run when the component unmounts
    return () => {
      // Unload the sounds from memory
      if (menuSoundRef.current) {
        menuSoundRef.current.unload();
        menuSoundRef.current = null;
      }
      if (buttonSoundRef.current) {
        buttonSoundRef.current.unload();
        buttonSoundRef.current = null;
      }
    };
  }, []);

  // Function to start playing music if it's not already playing
  const playMusic = () => {
    const sound = menuSoundRef.current;
    if (sound && !sound.playing()) {
      sound.play();
    }
  };

  // Function to play the button sound
  const playButtonSound = () => {
    const sound = buttonSoundRef.current;
    if (sound) {
      sound.play();
    }
  };

  useEffect(() => {
    const handleRoomCreated = (data: { roomCode: string }) => {
      setDisplayRoomCode(data.roomCode);
      setRoomCode(data.roomCode); // Also set the join room code
    };

    const handleRoomInfo = (data: { roomCode: string; takenCharacters: CharacterType[] }) => {
      setTakenCharacters(data.takenCharacters);
      setStep("select");
    };

    const handleRoomInfoError = (data: { message: string }) => {
      setJoinError(data.message);
    };

    const handleJoinError = (data: { message: string }) => {
      const message = data.message;
      const charToMarkAsTaken = attemptedCharacterRef.current;
      console.log("Join error:", message);

      // If the error is about character being taken, add it to taken characters
      if (message.includes("already taken") && charToMarkAsTaken) {
        console.log("Adding character to taken list:", charToMarkAsTaken);
        setTakenCharacters((prev) => {
          // Avoid adding duplicates
          if (prev.includes(charToMarkAsTaken)) {
            return prev;
          }
          const newTaken = [...prev, charToMarkAsTaken];
          console.log("New taken characters list:", newTaken);
          return newTaken;
        });
      }

      setSelectedCharacter(null);
      attemptedCharacterRef.current = null; // Clear the attempted character
      setJoinError(message);
      setStep("select"); // Go back to character selection
    };
    clientSocketService.onConnect(() => {
      console.log("Socket connected for menu.");
    });
    clientSocketService.on("room_created", handleRoomCreated);
    clientSocketService.on("room_info", handleRoomInfo);
    clientSocketService.on("room_info_error", handleRoomInfoError);
    clientSocketService.on("join_error", handleJoinError);

    return () => {
      clientSocketService.off("room_created", handleRoomCreated);
      clientSocketService.off("room_info", handleRoomInfo);
      clientSocketService.off("room_info_error", handleRoomInfoError);
      clientSocketService.off("join_error", handleJoinError);
    };
  }, []);

  useEffect(() => {
    const handleLobbyUpdate = (event: Event) => {
      const customEvent = event as CustomEvent<Player[]>;
      setPlayers(customEvent.detail);
      // Successfully joined the game, transition to lobby
      if (step === "select") {
        setStep("lobby");
      }
    };

    const handleProceedToGame = () => {
      // When server broadcasts proceed_to_game, automatically close menu for all players
      if (selectedCharacter && mode) {
        onStart(selectedCharacter, mode, roomCode);
      }
    };

    window.addEventListener("lobbyStateUpdate", handleLobbyUpdate);
    window.addEventListener("proceededToGame", handleProceedToGame);

    return () => {
      window.removeEventListener("lobbyStateUpdate", handleLobbyUpdate);
      window.removeEventListener("proceededToGame", handleProceedToGame);
    };
  }, [selectedCharacter, mode, roomCode, onStart, step]);

  const characters: Character[] = [
    { name: "Wizard", img: "images/Wizard-Menu.png" },
    { name: "Knight", img: "images/Knight-Menu.png" },
    { name: "Archer", img: "images/Archer-Menu.png" },
    { name: "Warrior", img: "images/Warrior-Menu.png" },
    { name: "Cleric", img: "images/Cleric-Menu.png" },
    { name: "Werebear", img: "images/Werebear-Menu.png" },
  ];

  const handleSelect = (name: CharacterType) => setSelectedCharacter(name);

  const handleProceedToGame = () => {
    // Only host can trigger this
    if (mode === "host") {
      clientSocketService.emitProceedToGame();
    }
  };
  
  const handleShowHelp = () => {
    setStep('help');
  };

  const handleCloseHelp = () => {
    setStep('mode');
  };

  const basePopupStyle: React.CSSProperties = {
    background: "#222",
    padding: "40px",
    borderRadius: "12px",
    boxShadow: "0 8px 24px rgba(0, 0, 0, 0.6)",
    textAlign: "center",
    minWidth: "828px",
    minHeight: "576px",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  };

  // Menu UI
  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100vw",
        height: "100vh",
        minWidth: "100vw",
        minHeight: "100vh",
        background:
          step === "mode" ? "url('/images/TileSets/MainMenu.jpg') center/cover no-repeat" : "#5555",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
      }}
    >
      {step === "mode" && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "20px",
          }}
        >
          {/* Title Box */}
          <div
            style={{
              background: "rgba(0,0,0,0.7)",
              padding: "20px 40px",
              borderRadius: "10px",
              boxShadow: "0 4px 10px rgba(0,0,0,0.5)",
              textAlign: "center",
            }}
          >
            <h1
              aria-label="Bramble and Bounty"
              style={{
                color: "#228B22",
                fontSize: "50px",
              }}
            >
              <span aria-hidden="true" style={{ marginRight: 8 }}>
                🌲🧺
              </span>
              Bramble and Bounty
            </h1>
          </div>

          {/* Smaller Menu Box */}
          <div
            style={{
              background: "rgba(0,0,0,0.7)",
              padding: "40px",
              borderRadius: "10px",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "20px",
                alignItems: "center",
              }}
            >
              <button
                style={{
                  padding: "30px 110px",
                  background: "#00aa00",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  fontSize: "30px",
                  cursor: "pointer",
                }}
                onClick={() => {
                  playButtonSound();
                  playMusic();
                  setMode("host");
                  setTakenCharacters([]);
                  setJoinError("");
                  setStep("select");
                }}
              >
                Host Game
              </button>

              <button
                style={{
                  padding: "30px 110px",
                  background: "#0077cc",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  fontSize: "30px",
                  cursor: "pointer",
                }}
                onClick={() => {
                  playButtonSound();
                  playMusic(); // Start music on user interaction
                  setMode("join");
                  setStep("join");
                }}
              >
                Join Game
              </button>
              <button
                style={{
                  padding: "30px 105px",
                  background: "#555",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  fontSize: "30px",
                  cursor: "pointer",
                }}
                onClick={() => {
                  playButtonSound();
                  playMusic();
                  handleShowHelp();
                }}
              >
                How to play
              </button>
            </div>
          </div>
        </div>
      )}
      {step === 'help' && (
        <div
          style={{
            minWidth: "828px",
            maxWidth: "828px",
            minHeight: "576px",
            maxHeight: "576px",
            padding: '40px',
            borderRadius: '12px',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.6)',
            background: 'rgba(0,0,0,0.5)',
            justifyContent: 'flex-start',
            overflow: 'hidden',
            wordWrap: 'break-word',
          }}
        >
          <h1 style={{ marginBottom: '20px' }}>How to Play</h1>
          <div
            style={{
              overflowY: 'auto',
              maxHeight: '400px',
              paddingRight: '15px',
            }}
          >
            <h3 style={{ marginBottom: '10px', fontWeight: 'bold' }}>Objective</h3>
            <p style={{ marginBottom: '40px' }}>
              Collect resources to score points. Beware of the evil mushrooms, they deduct your points. The game ends after <strong>2 minutes</strong>, 
              or immediately if a player reaches <strong>100 points</strong>. The winner is the 
              player with the <strong>highest score</strong>.
            </p>

            <h3 style={{ marginBottom: '10px', fontWeight: 'bold' }}>Game Setup</h3>
            <p style={{ marginBottom: '10px' }}><strong>Players:</strong> 2–4</p>
            <p style={{ marginBottom: '10px' }}><strong>Join a Game:</strong></p>
            <p style={{ marginBottom: '10px' }}>• <strong>Host:</strong> Create a room and share the code with friends.</p>
            <p style={{ marginBottom: '10px' }}>• <strong>Joiner:</strong> Enter the host’s code to join.</p>
            <p style={{ marginBottom: '40px' }}><strong>Characters:</strong> Choose any character (all are mechanically equal).</p>

            <h3 style={{ marginBottom: '10px', fontWeight: 'bold' }}>Controls</h3>
            <p style={{ marginBottom: '10px' }}>Move your character using the <strong>wasd or the arrow keys</strong>.</p>
            <p style={{ marginBottom: '10px' }}>All players can: <strong>Pause, Resume, Quit</strong>.</p>
            <p style={{ marginBottom: '40px' }}>The host can also: <strong>Start</strong> and <strong>Restart</strong> the game.</p>
          </div>
          <button
            style={{
              marginTop: '45px',
              padding: '12px 32px',
              background: '#555',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              fontSize: '20px',
              fontWeight: 'bold',
              cursor: 'pointer',
            }}
            onClick={() => {
              playButtonSound();
              handleCloseHelp();
            }}
          >
            Back
          </button>
        </div>
      )}
      {step === "join" && (
        <div
          style={{
            ...basePopupStyle,
            background: "rgba(0,0,0,0.5)",
          }}
        >
          <h2>Join Game</h2>
          <p>Please enter the room code below:</p>
          <input
            type="text"
            placeholder="Enter room code..."
            value={roomCode}
            onChange={(e) => setRoomCode(e.target.value)}
            style={{
              marginTop: "20px",
              padding: "10px",
              fontSize: "16px",
              borderRadius: "6px",
              border: "1px solid #555",
              background: "#111",
              color: "white",
              width: "250px",
              textAlign: "center",
            }}
          />
          {joinError && (
            <div
              style={{
                marginTop: "15px",
                padding: "10px",
                background: "#660000",
                border: "1px solid #cc0000",
                borderRadius: "6px",
                color: "white",
                fontSize: "14px",
              }}
            >
              {joinError}
            </div>
          )}
          <div style={{ display: "flex", gap: "20px", marginTop: "45px" }}>
            <button
              style={{
                padding: "12px 32px",
                background: "#555",
                color: "white",
                border: "none",
                borderRadius: "6px",
                fontSize: "16px",
                cursor: "pointer",
              }}
              onClick={() => {
                playButtonSound();
                setRoomCode("");
                setJoinError("");
                setStep("mode");
              }}
            >
              Back
            </button>
            <button
              style={{
                padding: "12px 32px",
                background: roomCode.trim() ? "#00aa00" : "#003300",
                color: "white",
                border: "none",
                borderRadius: "6px",
                fontSize: "16px",
                cursor: roomCode.trim() ? "pointer" : "not-allowed",
              }}
              onClick={() => {
                if (roomCode.trim()) {
                  playButtonSound();
                  setJoinError("");
                  clientSocketService.getRoomInfo(roomCode);
                }
              }}
              disabled={!roomCode.trim()}
            >
              Continue
            </button>
          </div>
        </div>
      )}

      {step === "select" && (
        <div
          style={{
            ...basePopupStyle,
            background: "rgba(0,0,0,0.5)",
          }}
        >
          <h2>Choose Your Character</h2>
          <p>Select who you want to play as:</p>
          {joinError && (
            <div
              style={{
                marginTop: "15px",
                padding: "10px",
                background: "#660000",
                border: "1px solid #cc0000",
                borderRadius: "6px",
                color: "white",
                fontSize: "14px",
                textAlign: "center",
              }}
            >
              {joinError}
              {joinError.includes("Game has already started") && (
                <div style={{ marginTop: "10px" }}>
                  <button
                    style={{
                      padding: "8px 16px",
                      background: "#0077cc",
                      color: "white",
                      border: "none",
                      borderRadius: "4px",
                      fontSize: "14px",
                      cursor: "pointer",
                    }}
                    onClick={() => {
                      setJoinError("");
                      setSelectedCharacter(null);
                      setRoomCode("");
                      setTakenCharacters([]);
                      setMode(null);
                      setStep("mode");
                    }}
                  >
                    Back to Main Menu
                  </button>
                </div>
              )}
            </div>
          )}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: "20px",
              marginTop: "30px",
            }}
          >
            {characters.map((char) => {
              const isCharacterTaken = takenCharacters.includes(char.name);
              const isSelected = selectedCharacter === char.name;

              return (
                <div key={char.name} style={{ textAlign: "center" }}>
                  <button
                    onClick={() => {
                      playButtonSound();
                      !isCharacterTaken && handleSelect(char.name);
                    }}
                    disabled={isCharacterTaken}
                    style={{
                      padding: "12px 32px",
                      background: isCharacterTaken ? "#333" : isSelected ? "#00aa00" : "#555",
                      color: isCharacterTaken ? "#666" : "white",
                      border: "none",
                      borderRadius: "6px",
                      fontSize: "16px",
                      cursor: isCharacterTaken ? "not-allowed" : "pointer",
                      width: "100%",
                      opacity: isCharacterTaken ? 0.5 : 1,
                    }}
                  >
                    {char.name} {isCharacterTaken ? "(Taken)" : ""}
                  </button>
                  <img
                    src={char.img}
                    alt={char.name}
                    style={{
                      marginTop: "10px",
                      width: "80px",
                      height: "80px",
                      objectFit: "contain",
                      imageRendering: "pixelated",
                      opacity: isCharacterTaken ? 0.5 : 1,
                      filter: isCharacterTaken ? "grayscale(100%)" : "none",
                    }}
                  />
                </div>
              );
            })}
          </div>
          <button
            style={{
              marginTop: "40px",
              padding: "12px 32px",
              background: selectedCharacter ? "#00aa00" : "#003300ff",
              color: "white",
              border: "none",
              borderRadius: "6px",
              fontSize: "16px",
              cursor: selectedCharacter ? "pointer" : "not-allowed",
            }}
            onClick={() => {
              if (selectedCharacter && mode) {
                playButtonSound();
                setJoinError("");
                attemptedCharacterRef.current = selectedCharacter;
                clientSocketService.joinGame({
                  mode,
                  characterType: selectedCharacter,
                  roomCode: mode === "join" ? roomCode : undefined,
                });
              }
            }}
            disabled={!selectedCharacter}
          >
            Continue
          </button>
        </div>
      )}

      {step === "lobby" && (
        <div
          style={{
            ...basePopupStyle,
            background: "rgba(0,0,0,0.5)",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: "10px",
              left: "10px",
              background: "#111",
              padding: "6px 12px",
              borderRadius: "6px",
            }}
          >
            Room: <strong>{mode === "join" ? roomCode : displayRoomCode}</strong>
          </div>
          <h2>Game Lobby</h2>
          <p>
            {mode === "host" ? (
              <>
                You are the host! Click "Proceed to Game" when ready.
                <br />
                Share the room code with your friends!
              </>
            ) : (
              <>
                Waiting for the host to start the game.
                <br />
                Room code: {mode === "join" ? roomCode : displayRoomCode}
              </>
            )}
          </p>
          <div
            style={{
              margin: "20px 0",
              textAlign: "left",
              background: "#111",
              padding: "15px",
              borderRadius: "8px",
              height: "30vh",
              width: "60vw",
              maxWidth: "400px",
            }}
          >
            <h3
              style={{ marginBottom: "10px", borderBottom: "1px solid #333", paddingBottom: "5px" }}
            >
              Players in lobby:
            </h3>
            <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
              {players.map((player, index) => (
                <li key={player.id} style={{ padding: "5px 0", color: "white" }}>
                  {index + 1}. {player.charactername} {index === 0 ? "(Host)" : ""}
                </li>
              ))}
            </ul>
          </div>
          {mode === "host" && (
            <button
              style={{
                padding: "12px 24px",
                border: "none",
                background: "#4CAF50",
                color: "white",
                borderRadius: "6px",
                fontSize: "16px",
                cursor: "pointer",
              }}
              onClick={() => {
                playButtonSound();
                handleProceedToGame();
              }}
            >
              Proceed to Game
            </button>
          )}
        </div>
      )}
    </div>
  );
};