import React from "react";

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

const Leaderboard = () => {
  return (
    <div style={leaderboardContainerStyle}>
      <h2 style={leaderboardTitleStyle}>Leaderboard</h2>
      <ul id="leaderboard-list" style={leaderboardListStyle}>
        {[...Array(4)].map((_, index) => (
          <li
            key={index}
            style={{
              ...leaderboardListItemStyle,
              ...(index === 3 ? { borderBottom: "none" } : {}),
            }}
          >
            <span>{index + 1}. </span>
            <span id={`leaderboard-name-${index}`}>-</span>
            <span id={`leaderboard-score-${index}`}>-</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default Leaderboard;
