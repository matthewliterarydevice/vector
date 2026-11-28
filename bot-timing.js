const BOT_DIFFICULTIES = {
  easy: {
    label: "Easy",
    accuracy: 0.45,
    delays: {
      m: { min: 6000, max: 10000 },
      f: { min: 120000, max: 120000 },
    },
  },
  medium: {
    label: "Medium",
    accuracy: 0.7,
    delays: {
      m: { min: 3500, max: 6500 },
      f: { min: 60000, max: 60000 },
    },
  },
  hard: {
    label: "Hard",
    accuracy: 0.9,
    delays: {
      m: { min: 1500, max: 3500 },
      f: { min: 30000, max: 30000 },
    },
  },
};

function getBotAnswerDelay(difficulty, questionType, randomInt) {
  const { min, max } = difficulty.delays[questionType];
  return randomInt(min, max);
}

module.exports = { BOT_DIFFICULTIES, getBotAnswerDelay };
