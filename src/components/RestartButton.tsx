import React from "react";
import { clientSocketService } from "../frontend/websocket/ClientGameSocketEvents";
import { CharacterType } from "@/shared/types/PlayerTypes";

interface RestartButtonProps {
  mode: "host" | "join" | null;
  isWin: boolean;
  selectedCharacter: CharacterType | null;
  onButtonClick: () => void;
}

const RestartButton: React.FC<RestartButtonProps> = ({
  mode,
  isWin,
  selectedCharacter,
  onButtonClick,
}) => {
  // Handler for the restart button (only host can restart)
  const handleRestart = () => {
    onButtonClick();
    if (isWin) return;
    if (!selectedCharacter) return;

    clientSocketService.emitGameRestart();
  };

  // Only show button for hosts
  if (mode !== "host") {
    return null;
  }

  return (
    <button
      onClick={handleRestart}
      disabled={isWin}
      style={{
        padding: "10px 20px",
        backgroundColor: isWin ? "#666" : "#ff9500",
        color: "white",
        border: "none",
        borderRadius: "5px",
        cursor: isWin ? "not-allowed" : "pointer",
      }}
    >
      🔄 Restart
    </button>
  );
};

export default RestartButton;
