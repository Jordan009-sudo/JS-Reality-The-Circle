import { useState } from "react";

const questionBank = [
  {
    question: "What is the main purpose of The Circle?",
    answers: ["A cooking competition", "A social strategy game", "A talent show", "A sports competition"],
    correct: 1,
  },
  {
    question: "What is a catfish?",
    answers: ["A fake online identity", "A game challenge", "An influencer", "A private message"],
    correct: 0,
  },
  {
    question: "What is an influencer usually able to do?",
    answers: ["Leave the game", "Block another player", "Change the rules", "Choose the winner"],
    correct: 1,
  },
  {
    question: "How do contestants communicate in The Circle?",
    answers: ["Face-to-face meetings only", "Through a social media-style platform", "By telephone", "Through letters"],
    correct: 1,
  },
  {
    question: "What does blocking normally mean?",
    answers: ["Winning immunity", "Being removed from the game", "Becoming an influencer", "Winning a challenge"],
    correct: 1,
  },
  {
    question: "What is an alliance?",
    answers: ["A secret partnership", "A voting result", "A game penalty", "A profile picture"],
    correct: 0,
  },
  {
    question: "What is a rating?",
    answers: ["A popularity ranking", "A private message", "A team challenge", "A profile description"],
    correct: 0,
  },
  {
    question: "Why might someone play as a catfish?",
    answers: ["To hide their real identity", "To become Production", "To skip challenges", "To control the game"],
    correct: 0,
  },
  {
    question: "What is a group chat?",
    answers: ["A conversation between multiple players", "A private profile", "A voting ceremony", "A game penalty"],
    correct: 0,
  },
  {
    question: "What is strategy important for in The Circle?",
    answers: ["Building relationships and staying in the game", "Changing your username", "Designing the app", "Choosing the background"],
    correct: 0,
  },
  {
    question: "What does popularity help determine?",
    answers: ["How players are rated", "The weather", "The game soundtrack", "The number of messages"],
    correct: 0,
  },
  {
    question: "What is a private message?",
    answers: ["A message sent directly to someone", "A public announcement", "A voting result", "A game challenge"],
    correct: 0,
  },
  {
    question: "What is a profile used for?",
    answers: ["Introducing yourself to other players", "Blocking contestants", "Counting votes", "Running challenges"],
    correct: 0,
  },
  {
    question: "What is a strategic move?",
    answers: ["A decision intended to improve your position", "A random emoji", "Changing your profile colour", "Leaving a group chat"],
    correct: 0,
  },
  {
    question: "What is the goal of most contestants?",
    answers: ["To be the last player standing", "To become Production", "To delete their profile", "To avoid all conversations"],
    correct: 0,
  },
];

function getRoundQuestions() {
  return [...questionBank]
    .sort(() => Math.random() - 0.5)
    .slice(0, 10);
}

export default function CircleQuiz({ onBack }) {
  const [questions, setQuestions] = useState(getRoundQuestions);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const question = questions[currentQuestion];

  function chooseAnswer(index) {
    if (selectedAnswer !== null) return;

    setSelectedAnswer(index);

    if (index === question.correct) {
      setScore((previous) => previous + 1);
    }
  }

  function nextQuestion() {
    if (currentQuestion === questions.length - 1) {
      setFinished(true);
    } else {
      setCurrentQuestion((previous) => previous + 1);
      setSelectedAnswer(null);
    }
  }

  function playAgain() {
    setQuestions(getRoundQuestions());
    setCurrentQuestion(0);
    setSelectedAnswer(null);
    setScore(0);
    setFinished(false);
  }

  return (
    <div className="circle-quiz-page">
      <button className="quiz-back-button" onClick={onBack}>
        ← Back to Arcade
      </button>

      {!finished ? (
        <>
          <div className="quiz-heading">
            <span>🧠</span>
            <h1>CIRCLE QUIZ</h1>
            <p>How well do you know The Circle?</p>
          </div>

          <div className="quiz-progress">
            <span>
              QUESTION {currentQuestion + 1} OF {questions.length}
            </span>

            <span>SCORE: {score}</span>
          </div>

          <div className="quiz-progress-bar">
            <div
              style={{
                width: `${((currentQuestion + 1) / questions.length) * 100}%`,
              }}
            />
          </div>

          <div className="quiz-question-card">
            <h2>{question.question}</h2>

            <div className="quiz-answers">
              {question.answers.map((answer, index) => {
                let className = "quiz-answer";

                if (selectedAnswer !== null) {
                  if (index === question.correct) {
                    className += " correct";
                  } else if (index === selectedAnswer) {
                    className += " incorrect";
                  }
                }

                return (
                  <button
                    key={index}
                    className={className}
                    onClick={() => chooseAnswer(index)}
                    disabled={selectedAnswer !== null}
                  >
                    <span>{String.fromCharCode(65 + index)}</span>
                    {answer}
                  </button>
                );
              })}
            </div>

            {selectedAnswer !== null && (
              <div className="quiz-feedback">
                {selectedAnswer === question.correct
                  ? "🎉 Correct answer!"
                  : "❌ Not quite! Better luck next time."}
              </div>
            )}

            {selectedAnswer !== null && (
              <button className="quiz-next-button" onClick={nextQuestion}>
                {currentQuestion === questions.length - 1
                  ? "SEE MY RESULTS"
                  : "NEXT QUESTION →"}
              </button>
            )}
          </div>
        </>
      ) : (
        <div className="quiz-results">
          <div className="quiz-result-icon">
            {score >= 8 ? "🏆" : score >= 5 ? "⭐" : "🎮"}
          </div>

          <span>QUIZ COMPLETE</span>

          <h1>
            {score >= 8
              ? "Circle Superstar!"
              : score >= 5
              ? "Well Played!"
              : "Keep Practising!"}
          </h1>

          <div className="quiz-final-score">
            {score}<span>/10</span>
          </div>

          <p>You got {score} out of 10 questions correct.</p>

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