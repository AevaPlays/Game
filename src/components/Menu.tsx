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
  const [step, setStep] = useState<"mode" | "join" | "select" | "lobby">(initialStep);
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

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100vw",
        height: "100vh",
        background: "rgba(0, 0, 0, 0.7)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
      }}
    >
      {step === "mode" && (
        <div style={basePopupStyle}>
          <h1 aria-label="Bramble and Bounty" style={{ color: "#228B22" }}>
            <span aria-hidden="true" style={{ marginRight: 8 }}>
              🌲🧺
            </span>
            Bramble and Bounty
          </h1>
          <div style={{ display: "flex", flexDirection: "column", gap: "20px", marginTop: "40px" }}>
            <button
              style={{
                padding: "25px 90px",
                background: "#00aa00",
                color: "white",
                border: "none",
                borderRadius: "6px",
                fontSize: "25px",
                cursor: "pointer",
              }}
              onClick={() => {
                playButtonSound();
                playMusic(); // Start music on user interaction
                setMode("host");
                setTakenCharacters([]); // Hosts start with no taken characters
                setJoinError(""); // Clear any errors
                setStep("select");
              }}
            >
              Host Game
            </button>
            <button
              style={{
                padding: "25px 90px",
                background: "#0077cc",
                color: "white",
                border: "none",
                borderRadius: "6px",
                fontSize: "25px",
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
          </div>
        </div>
      )}

      {step === "join" && (
        <div style={basePopupStyle}>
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
          <div style={{ display: "flex", gap: "20px", marginTop: "30px" }}>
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
                  setJoinError(""); // Clear any previous errors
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
        <div style={basePopupStyle}>
          <div
            style={{
              position: "absolute",
              top: "10px",
              left: "10px",
              background: "#111",
              padding: "6px 12px",
              borderRadius: "6px",
            }}
          ></div>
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
                setJoinError(""); // Clear any previous errors
                attemptedCharacterRef.current = selectedCharacter; // Track the character we're trying to join with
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
            textAlign: "center",
            background: "rgba(0, 0, 0, 0.8)",
            padding: "30px",
            borderRadius: "12px",
            width: "100%",
            maxWidth: "450px",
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
          <div style={{ margin: "20px 0", textAlign: "left" }}>
            <h4>Players in lobby:</h4>
            <ul style={{ listStyle: "none", padding: 0 }}>
              {players.map((player, index) => (
                <li key={player.id} style={{ padding: "5px 0" }}>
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