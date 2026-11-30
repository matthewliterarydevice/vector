const BOT_DIFFICULTIES = {
  easy: {
    label: "Easy",
    accuracy: 0.25,
    delays: {
      e: { min: 18000, max: 26000 },
      m: { min: 38000, max: 54000 },
      h: { min: 74000, max: 106000 },
    },
  },
  hard: {
    label: "Hard",
    accuracy: 0.5,
    delays: {
      e: { min: 11000, max: 17000 },
      m: { min: 26000, max: 38000 },
      h: { min: 50000, max: 74000 },
    },
  },
  expert: {
    label: "Expert",
    accuracy: 0.7,
    delays: {
      e: { min: 6000, max: 10000 },
      m: { min: 16000, max: 26000 },
      h: { min: 32000, max: 48000 },
    },
  },
};

function getBotAnswerDelay(difficulty, questionDifficulty, randomInt) {
  const { min, max } = difficulty.delays[questionDifficulty];
  return randomInt(min, max);
}

module.exports = { BOT_DIFFICULTIES, getBotAnswerDelay };
