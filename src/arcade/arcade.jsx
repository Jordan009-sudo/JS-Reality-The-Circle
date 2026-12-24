import CircleQuiz from "./games/CircleQuiz";
import WordChallenge from "./games/WordChallenge";
import React, { useState } from "react";
import "./arcade.css";

const arcadeGames = [
  {
    id: "quiz",
    name: "Circle Quiz",
    description: "Test your knowledge of The Circle.",
    icon: "🧠",
    status: "Play Now",
  },
  {
    id: "words",
    name: "Word Challenge",
    description: "Can you solve the daily word puzzle?",
    icon: "🔤",
    status: "Play Now",
  },
  {
    id: "memory",
    name: "Memory Match",
    description: "Match the cards and test your memory.",
    icon: "🃏",
    status: "Coming Soon",
  },
  {
    id: "reaction",
    name: "Reaction Race",
    description: "How quick are your reactions?",
    icon: "⚡",
    status: "Coming Soon",
  },
];

export default function Arcade() {
    const [activeGame, setActiveGame] = useState(null);

if (activeGame === "quiz") {
  return <CircleQuiz onBack={() => setActiveGame(null)} />;
}

if (activeGame === "words") {
  return <WordChallenge onBack={() => setActiveGame(null)} />;
}
  return (
    <div className="arcade-page">
      <div className="arcade-hero">
        <div className="arcade-hero-icon">🎮</div>

        <span className="arcade-eyebrow">JS REALITY PRESENTS</span>

        <h1>CIRCLE ARCADE</h1>

        <p>
          Take a break from the game, challenge yourself and have some fun!
        </p>

        <div className="arcade-entertainment-tag">
          ✨ JUST FOR FUN · NO GAME ADVANTAGES
        </div>
      </div>

      <div className="arcade-section-heading">
        <div>
          <span className="arcade-eyebrow">PLAY SOMETHING</span>
          <h2>Mini Games</h2>
        </div>

        <span className="arcade-game-count">
          {arcadeGames.length} GAMES
        </span>
      </div>

      <div className="arcade-games-grid">
        {arcadeGames.map((game) => (
          <div className="arcade-game-card" key={game.id}>
            <div className="arcade-game-icon">{game.icon}</div>

            <div className="arcade-game-info">
              <h3>{game.name}</h3>
              <p>{game.description}</p>
            </div>

            <div className="arcade-game-footer">
              <span className="arcade-coming-soon">
                {game.status}
              </span>

              <button
  disabled={game.id !== "quiz" && game.id !== "words"}
  onClick={() => setActiveGame(game.id)}
>
  {game.id === "quiz" || game.id === "words" ? "Play Now" : "Coming Soon"}
</button>
            </div>
          </div>
        ))}
      </div>

      <div className="arcade-footer-message">
        <span>🎉</span>
        <p>Relax, have fun and enjoy the Circle Arcade!</p>
      </div>
    </div>
  );
}