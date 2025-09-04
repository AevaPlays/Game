import React from "react";
import { ResourceType, RESOURCE_CONFIGS } from "../shared/types/ResourceTypes";

export interface InventoryItem {
  type: ResourceType;
  count: number;
}

interface InventoryProps {
  inventory?: InventoryItem[];
  totalScore?: number;
}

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

const Inventory: React.FC<InventoryProps> = ({ inventory = [], totalScore = 0 }) => {
  // Create a map for quick lookup of inventory counts
  const inventoryMap = new Map<ResourceType, number>();
  inventory.forEach((item) => {
    inventoryMap.set(item.type, item.count);
  });

  // Get count for each resource type, defaulting to 0
  const getCount = (resourceType: ResourceType) => inventoryMap.get(resourceType) || 0;

  return (
    <div style={inventoryContainerStyle}>
      <h2 style={inventoryTitleStyle}>Inventory</h2>
      <div style={inventoryItemStyle}>Score: {totalScore}</div>
      {Object.values(ResourceType).map((resourceType) => {
        const config = RESOURCE_CONFIGS[resourceType];
        const count = getCount(resourceType);

        return (
          <div key={resourceType} style={inventoryItemStyle}>
            <span role="img" aria-label={config.name.toLowerCase()}>
              {config.symbol}
            </span>{" "}
            {config.name}: <span>{count}</span>
          </div>
        );
      })}
    </div>
  );
};

export default Inventory;
