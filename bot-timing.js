const BOT_DIFFICULTIES = {
  easy: {
    label: "Easy",
    accuracy: 0.45,
    delays: {
      e: { min: 120000, max: 120000 },
      h: { min: 135000, max: 135000 },
      a: { min: 150000, max: 150000 },
    },
  },
  medium: {
    label: "Medium",
    accuracy: 0.7,
    delays: {
      e: { min: 60000, max: 60000 },
      h: { min: 75000, max: 75000 },
      a: { min: 90000, max: 90000 },
    },
  },
  hard: {
    label: "Hard",
    accuracy: 0.9,
    delays: {
      e: { min: 45000, max: 45000 },
      h: { min: 60000, max: 60000 },
      a: { min: 75000, max: 75000 },
    },
  },
};

function getBotAnswerDelay(difficulty, questionDifficulty, randomInt) {
  const { min, max } = difficulty.delays[questionDifficulty];
  return randomInt(min, max);
}

module.exports = { BOT_DIFFICULTIES, getBotAnswerDelay };
