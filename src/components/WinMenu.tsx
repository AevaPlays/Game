import React, { useEffect, useRef } from "react";
import { Player } from "../shared/types/PlayerTypes";
import { Howl } from "howler";
import ButtonSound from "../public/audio/Button.mp3";
import WinnerSound from "../public/audio/Winner.mp3";
import LoserSound from "../public/audio/Loser.mp3";

interface WinMenuProps {
  winnerId: number;
  winnerScore: number;
  currentPlayerId: number | null;
  players: Player[];
  onPlayAgain: () => void;
}

const WinMenu: React.FC<WinMenuProps> = ({
  winnerId,
  winnerScore,
  currentPlayerId,
  players,
  onPlayAgain,
}) => {
  const isWinner = winnerId === currentPlayerId;
  const winner = players.find((p) => p.id === winnerId);
  const winnerCharacterName = winner?.charactername ?? "Unknown";

  // Refs for audio functionality
  const winnerSoundRef = useRef<Howl | null>(null);
  const loserSoundRef = useRef<Howl | null>(null);
  const buttonSoundRef = useRef<Howl | null>(null);

  // Initialize and play sounds based on win/loss state
  useEffect(() => {
    winnerSoundRef.current = new Howl({
      src: [WinnerSound],
      volume: 0.5,
      html5: true,
    });

    loserSoundRef.current = new Howl({
      src: [LoserSound],
      volume: 0.5,
      html5: true,
    });
    
    buttonSoundRef.current = new Howl({
      src: [ButtonSound],
      volume: 0.5,
      html5: true,
    });
    
    // Play the win or lose sound when the component mounts
    if (isWinner) {
      winnerSoundRef.current?.play();
    } else {
      loserSoundRef.current?.play();
    }

    // Cleanup function to unload sounds when the component unmounts
    return () => {
      winnerSoundRef.current?.unload();
      loserSoundRef.current?.unload();
      buttonSoundRef.current?.unload();
    };
  }, [isWinner]);

  // Function to play button sound
  const playButtonSound = () => {
    buttonSoundRef.current?.play();
  };

  // Sort players for leaderboard
  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);

  return (
    <div
      style={{
        position: "absolute",
        top: "50%",
        left: "50%",
        transform: "translate(-50%, -50%)",
        backgroundColor: "rgba(0, 0, 0, 0.85)",
        padding: "40px",
        borderRadius: "15px",
        textAlign: "center",
        zIndex: 10,
        boxShadow: "0 0 20px rgba(255, 255, 255, 0.25)",
        width: "400px",
      }}
    >
      <h2
        style={{
          fontSize: "3rem",
          marginBottom: "20px",
          color: isWinner ? "#4CAF50" : "#F44336",
        }}
      >
        {isWinner ? "🏆 You Win! 🏆" : "Better Luck Next Time..."}
      </h2>
      <p style={{ fontSize: "1.5rem", color: "#FFFFFF" }}>
        {winnerCharacterName} is the winner with a score of {winnerScore}!
      </p>
      
      {/* Leaderboard section */}
      <div style={{ marginTop: "20px" }}>
        <h3 style={{ fontSize: "1.2rem", marginBottom: "10px" }}>Final Scores</h3>
        <ul style={{ listStyle: "none", padding: 0 }}>
          {sortedPlayers.map((player) => (
            <li
              key={player.id}
              style={{
                padding: "8px",
                backgroundColor: player.id === winnerId ? "#444" : "transparent",
                borderRadius: "5px",
                marginBottom: "5px",
                fontWeight: player.id === winnerId ? "bold" : "normal",
              }}
            >
              <span style={{ color: "#fff" }}>{player.charactername}</span>:{" "}
              <span style={{ color: "#ffd700" }}>{player.score}</span> points
            </li>
          ))}
        </ul>
      </div>

      <button
        onClick={() => {
          playButtonSound();
          onPlayAgain();
        }}
        style={{
          marginTop: "30px",
          padding: "12px 24px",
          backgroundColor: "#2196F3",
          color: "white",
          border: "none",
          borderRadius: "8px",
          cursor: "pointer",
          fontSize: "1rem",
          transition: "background-color 0.2s ease",
        }}
        onMouseOver={(e) =>
          ((e.target as HTMLButtonElement).style.backgroundColor = "#1976D2")
        }
        onMouseOut={(e) =>
          ((e.target as HTMLButtonElement).style.backgroundColor = "#2196F3")
        }
      >
        Play Again
      </button>
    </div>
  );
};

export default WinMenu;