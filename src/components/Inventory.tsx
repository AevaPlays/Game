import React from "react";

const inventoryContainerStyle: React.CSSProperties = {
  width: "220px",
  backgroundColor: "#1e1e1e",
  borderRadius: "8px",
  padding: "20px",
  color: "#e5e7eb",
  fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
  border: "1px solid #3a5a52",
  boxShadow: "0 4px 8px rgba(0, 0, 0, 0.2)",
};

const inventoryTitleStyle: React.CSSProperties = {
  marginTop: 0,
  textAlign: "center",
  borderBottom: "1px solid #3a5a52",
  paddingBottom: "10px",
  fontSize: "1.5rem",
  color: "white",
};

const inventoryItemStyle: React.CSSProperties = {
  marginTop: "10px",
  fontSize: "1rem",
};

const Inventory = () => {
  return (
    <div style={inventoryContainerStyle}>
      <h2 style={inventoryTitleStyle}>Inventory</h2>
      <div style={inventoryItemStyle}>Score: 0</div>
      <div style={inventoryItemStyle}>
        <span role="img" aria-label="gold">
          💰
        </span>{" "}
        Gold: 0
      </div>
      <div style={inventoryItemStyle}>
        <span role="img" aria-label="food">
          🍎
        </span>{" "}
        Food: 0
      </div>
    </div>
  );
};

export default Inventory;
