const BOT_DIFFICULTIES = {
  easy: {
    label: "Easy",
    accuracy: 0.3,
    delays: {
      e: { min: 28000, max: 42000 },
      h: { min: 45000, max: 65000 },
    },
  },
  medium: {
    label: "Medium",
    accuracy: 0.5,
    delays: {
      e: { min: 20000, max: 32000 },
      h: { min: 34000, max: 52000 },
    },
  },
  hard: {
    label: "Hard",
    accuracy: 0.7,
    delays: {
      e: { min: 14000, max: 22000 },
      h: { min: 24000, max: 38000 },
    },
  },
};

function getBotAnswerDelay(difficulty, questionDifficulty, randomInt) {
  const { min, max } = difficulty.delays[questionDifficulty];
  return randomInt(min, max);
}

module.exports = { BOT_DIFFICULTIES, getBotAnswerDelay };
