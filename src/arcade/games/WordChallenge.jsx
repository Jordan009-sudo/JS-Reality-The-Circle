import { useState } from "react";

const wordBank = [
  { word: "INFLUENCER", hint: "A powerful position in The Circle." },
  { word: "CONTESTANT", hint: "Someone taking part in the season." },
  { word: "PROFILE", hint: "Your page where other players learn about you." },
  { word: "MESSAGES", hint: "How contestants communicate privately." },
  { word: "BLOCKING", hint: "When a player is removed from the game." },
  { word: "POPULARITY", hint: "How well-liked a contestant is." },
  { word: "STRATEGY", hint: "A plan to help you succeed." },
  { word: "ALLIANCE", hint: "A group of players working together." },
  { word: "RANKINGS", hint: "Where contestants rate each other." },
  { word: "CATFISH", hint: "A player pretending to be someone else." },
  { word: "SPECTATOR", hint: "Someone watching the season." },
  { word: "SEASON", hint: "A complete edition of The Circle." },
];

function scrambleWord(word) {
  let scrambled = word;

  while (scrambled === word) {
    scrambled = word
      .split("")
      .sort(() => Math.random() - 0.5)
      .join("");
  }

  return scrambled;
}

function getRoundWords() {
  return [...wordBank]
    .sort(() => Math.random() - 0.5)
    .slice(0, 10)
    .map((item) => ({
      ...item,
      scrambled: scrambleWord(item.word),
    }));
}

export default function WordChallenge({ onBack }) {
  const [words, setWords] = useState(getRoundWords);
  const [currentWord, setCurrentWord] = useState(0);
  const [answer, setAnswer] = useState("");
  const [score, setScore] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [finished, setFinished] = useState(false);

  const puzzle = words[currentWord];

  function checkAnswer(event) {
    event.preventDefault();

    if (!answer.trim() || submitted) return;

    setSubmitted(true);

    if (answer.trim().toUpperCase() === puzzle.word) {
      setScore((previous) => previous + 1);
    }
  }

  function nextWord() {
    if (currentWord === words.length - 1) {
      setFinished(true);
    } else {
      setCurrentWord((previous) => previous + 1);
      setAnswer("");
      setSubmitted(false);
    }
  }

  function playAgain() {
    setWords(getRoundWords());
    setCurrentWord(0);
    setAnswer("");
    setScore(0);
    setSubmitted(false);
    setFinished(false);
  }

  return (
    <div className="circle-quiz-page word-challenge-page">
      <button className="quiz-back-button" onClick={onBack}>
        ← Back to Arcade
      </button>

      {!finished ? (
        <>
          <div className="quiz-heading">
            <span>🔤</span>
            <h1>WORD CHALLENGE</h1>
            <p>Unscramble the words and test your Circle knowledge!</p>
          </div>

          <div className="quiz-progress">
            <span>
              WORD {currentWord + 1} OF {words.length}
            </span>
            <span>SCORE: {score}</span>
          </div>

          <div className="quiz-progress-bar">
            <div
              style={{
                width: `${((currentWord + 1) / words.length) * 100}%`,
              }}
            />
          </div>

          <div className="quiz-question-card word-question-card">
            <span className="word-hint-label">YOUR CLUE</span>
            <p className="word-hint">{puzzle.hint}</p>

            <div className="scrambled-word">
              {puzzle.scrambled.split("").map((letter, index) => (
                <span key={index}>{letter}</span>
              ))}
            </div>

            <form onSubmit={checkAnswer}>
              <input
                className="word-answer-input"
                type="text"
                placeholder="Type your answer..."
                value={answer}
                onChange={(event) => setAnswer(event.target.value)}
                disabled={submitted}
                autoComplete="off"
              />

              {!submitted && (
                <button
                  className="quiz-next-button"
                  type="submit"
                  disabled={!answer.trim()}
                >
                  CHECK ANSWER
                </button>
              )}
            </form>

            {submitted && (
              <>
                <div className="quiz-feedback">
                  {answer.trim().toUpperCase() === puzzle.word
                    ? "🎉 Correct! Brilliant work!"
                    : `❌ Not quite! The answer was ${puzzle.word}.`}
                </div>

                <button className="quiz-next-button" onClick={nextWord}>
                  {currentWord === words.length - 1
                    ? "SEE MY RESULTS"
                    : "NEXT WORD →"}
                </button>
              </>
            )}
          </div>
        </>
      ) : (
        <div className="quiz-results">
          <div className="quiz-result-icon">
            {score >= 8 ? "🏆" : score >= 5 ? "⭐" : "🔤"}
          </div>

          <span>CHALLENGE COMPLETE</span>

          <h1>
            {score >= 8
              ? "Word Wizard!"
              : score >= 5
              ? "Well Played!"
              : "Keep Practising!"}
          </h1>

          <div className="quiz-final-score">
            {score}<span>/10</span>
          </div>

          <p>
            You solved {score} out of 10 scrambled words!
          </p>

          <button className="quiz-next-button" onClick={playAgain}>
            PLAY AGAIN
          </button>

          <button className="quiz-back-button" onClick={onBack}>
            BACK TO ARCADE
          </button>
        </div>
      )}
    </div>
  );
}