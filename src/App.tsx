import React, { useState } from "react";
import { GameTestComponent } from "./components/GameTestComponent";
import { MenuContainer } from "./components/Menu";

const App: React.FC = () => {
  const [gameStarted, setGameStarted] = useState(false);
  const [selectedCharacter, setSelectedCharacter] = useState<string | undefined>();
  const [mode, setMode] = useState<"host" | "join" | undefined>();
  const [roomCode, setRoomCode] = useState<string | undefined>();

  const handleStart = (character: string, mode: "host" | "join", roomCode?: string) => {
    setSelectedCharacter(character);
    setMode(mode);
    setRoomCode(roomCode);
    setGameStarted(true);
  };

  return (
    <>
      {!gameStarted && <MenuContainer onStart={handleStart} />}
      {gameStarted && (
        <GameTestComponent
          selectedCharacter={selectedCharacter as any}
          mode={mode}
          roomCode={roomCode}
        />
      )}
    </>
  );
};

export default App;