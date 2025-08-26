import React, { useState } from "react";

interface MenuContainerProps {
  onStart: (character: string, mode: "host" | "join", roomCode?: string) => void;
  initialStep?: "mode" | "join" | "select" | "lobby";
}

interface Character {
  name: string;
  img: string;
}

export const MenuContainer: React.FC<MenuContainerProps> = ({ onStart, initialStep = "mode" }) => {
  const [step, setStep] = useState<"mode" | "join" | "select" | "lobby">(initialStep);
  const [selectedCharacter, setSelectedCharacter] = useState<string | null>(null);
  const [mode, setMode] = useState<"host" | "join" | null>(null);
  const [roomCode, setRoomCode] = useState<string>("");

  const characters: Character[] = [
    { name: "Wizard", img: "images/Wizard-Menu.png" },
    { name: "Knight", img: "images/Knight-Menu.png" },
    { name: "Archer", img: "images/Archer-Menu.png" },
    { name: "Warrior", img: "images/Warrior-Menu.png" },
    { name: "Cleric", img: "images/Cleric-Menu.png" },
    { name: "Werebear", img: "images/Werebear-Menu.png" },
  ];

  const handleSelect = (name: string) => setSelectedCharacter(name);

  const basePopupStyle: React.CSSProperties = {
    background: "#222",
    padding: "40px",
    borderRadius: "12px",
    boxShadow: "0 8px 24px rgba(0, 0, 0, 0.6)",
    textAlign: "center",
    minWidth: "800px",
    minHeight: "700px",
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
          <h1>GAME NAME HERE</h1>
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
                setMode("host");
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
                setRoomCode("");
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
              onClick={() => roomCode.trim() && setStep("select")}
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
          >
            Room: <strong>{mode === "join" ? roomCode : "RoomCodeHere"}</strong>
          </div>
          <h2>Choose Your Character</h2>
          <p>Select who you want to play as:</p>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: "20px",
              marginTop: "30px",
            }}
          >
            {characters.map((char) => (
              <div key={char.name} style={{ textAlign: "center" }}>
                <button
                  onClick={() => handleSelect(char.name)}
                  style={{
                    padding: "12px 32px",
                    background: selectedCharacter === char.name ? "#00aa00" : "#555",
                    color: "white",
                    border: "none",
                    borderRadius: "6px",
                    fontSize: "16px",
                    cursor: "pointer",
                    width: "100%",
                  }}
                >
                  {char.name}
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
                  }}
                />
              </div>
            ))}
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
            onClick={() => selectedCharacter && setStep("lobby")}
            disabled={!selectedCharacter}
          >
            Continue
          </button>
        </div>
      )}

      {step === "lobby" && (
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
          >
            Room: <strong>{mode === "join" ? roomCode : "RoomCodeHere"}</strong>
          </div>
          <h2>Game Lobby</h2>
          <p>
            Mode: <strong>{mode}</strong>
          </p>
          <p>
            Character: <strong>{selectedCharacter}</strong>
          </p>
          <div
            style={{
              marginTop: "30px",
              background: "#333",
              borderRadius: "8px",
              padding: "20px",
              width: "100%",
              maxWidth: "600px",
              minHeight: "200px",
              textAlign: "left",
              overflowY: "auto",
            }}
          >
            <h3 style={{ marginTop: 0 }}>Players in Lobby:</h3>
            <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
              <li>You ({selectedCharacter})</li>
              <li style={{ opacity: 0.5 }}>Waiting for other players...</li>
            </ul>
          </div>
          <button
            style={{
              marginTop: "40px",
              padding: "12px 32px",
              background: "#00aa00",
              color: "white",
              border: "none",
              borderRadius: "6px",
              fontSize: "16px",
              cursor: "pointer",
            }}
            onClick={() => selectedCharacter && mode && onStart(selectedCharacter, mode, roomCode)}
          >
            Proceed to Game
          </button>
        </div>
      )}
    </div>
  );
};
