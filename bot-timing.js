const BOT_DIFFICULTIES = {
  easy: {
    label: "Easy",
    accuracy: 0.45,
    delays: {
      e: { min: 6000, max: 6000 },
      h: { min: 8000, max: 8000 },
      a: { min: 10000, max: 10000 },
    },
  },
  medium: {
    label: "Medium",
    accuracy: 0.7,
    delays: {
      e: { min: 4000, max: 4000 },
      h: { min: 6000, max: 6000 },
      a: { min: 8000, max: 8000 },
    },
  },
  hard: {
    label: "Hard",
    accuracy: 0.9,
    delays: {
      e: { min: 2000, max: 2000 },
      h: { min: 4000, max: 4000 },
      a: { min: 6000, max: 6000 },
    },
  },
};

function getBotAnswerDelay(difficulty, questionDifficulty, randomInt) {
  const { min, max } = difficulty.delays[questionDifficulty];
  return randomInt(min, max);
}

module.exports = { BOT_DIFFICULTIES, getBotAnswerDelay };
