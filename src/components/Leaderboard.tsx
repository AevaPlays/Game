import React from "react";
import { Player } from "../shared/types/PlayerTypes";

interface LeaderboardEntry {
  name: string;
  score: number | string;
}

interface LeaderboardProps {
  entries?: Player[];
}

const leaderboardContainerStyle: React.CSSProperties = {
  width: "220px",
  backgroundColor: "#1e1e1e",
  borderRadius: "8px",
  padding: "20px",
  color: "#e5e7eb",
  fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
  border: "1px solid #3a5a52",
  boxShadow: "0 4px 8px rgba(0, 0, 0, 0.2)",
};

const leaderboardTitleStyle: React.CSSProperties = {
  marginTop: 0,
  textAlign: "center",
  borderBottom: "1px solid #3a5a52",
  paddingBottom: "10px",
  fontSize: "1.5rem",
  color: "white",
};

const leaderboardListStyle: React.CSSProperties = {
  listStyle: "none",
  padding: 0,
  margin: 0,
};

const leaderboardListItemStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  padding: "8px 0",
  borderBottom: "1px solid #3a5a52",
};

const Leaderboard: React.FC<LeaderboardProps> = ({ entries = [] }) => {
  // Always show 4 slots, pad with empty entries
  const displayEntries: LeaderboardEntry[] = [
    ...entries.slice(0, 4).map((player) => ({ name: player.charactername, score: player.score })),
    ...Array(Math.max(0, 4 - entries.length)).fill({ name: "-", score: "-" }),
  ].slice(0, 4);

  return (
    <div style={leaderboardContainerStyle}>
      <h2 style={leaderboardTitleStyle}>Leaderboard</h2>
      <ul style={leaderboardListStyle}>
        {displayEntries.map((entry, index) => (
          <li
            key={index}
            style={{
              ...leaderboardListItemStyle,
              ...(index === 3 ? { borderBottom: "none" } : {}),
            }}
          >
            <span>{index + 1}. </span>
            <span>{entry.name}</span>
            <span>{entry.score}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default Leaderboard;
