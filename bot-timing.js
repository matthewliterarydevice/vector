const BOT_DIFFICULTIES = {
  easy: {
    label: "Easy",
    accuracy: 0.45,
    delays: {
      m: { min: 6000, max: 10000 },
      f: { min: 18000, max: 30000 },
    },
  },
  medium: {
    label: "Medium",
    accuracy: 0.7,
    delays: {
      m: { min: 3500, max: 6500 },
      f: { min: 14000, max: 24000 },
    },
  },
  hard: {
    label: "Hard",
    accuracy: 0.9,
    delays: {
      m: { min: 1500, max: 3500 },
      f: { min: 10000, max: 18000 },
    },
  },
};

function getBotAnswerDelay(difficulty, questionType, randomInt) {
  const { min, max } = difficulty.delays[questionType];
  return randomInt(min, max);
}

module.exports = { BOT_DIFFICULTIES, getBotAnswerDelay };
