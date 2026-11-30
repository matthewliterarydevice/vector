const { getQuestionTimeLimit } = require("./question-timing");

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

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function isCorrectHistoryAnswer(question) {
  if (!question || question.playerAnswer === null || question.playerAnswer === undefined) return false;
  if (question.t === "m") return question.playerAnswer === question.correctAnswer;
  return Number.isFinite(question.playerAnswer) &&
    Number.isFinite(question.correctAnswer) &&
    Math.abs(question.playerAnswer - question.correctAnswer) <=
      (question.tolerance || 0) * Math.abs(question.correctAnswer);
}

function createPersonalizedBotDifficulty(history) {
  const recentMatches = (Array.isArray(history) ? history : []).slice(0, 15);
  const byDiff = { e: [], m: [], h: [] };
  const okByDiff = { e: [], m: [], h: [] };
  let totalQuestions = 0;
  let totalCorrect = 0;

  for (const match of recentMatches) {
    for (const q of (Array.isArray(match?.questions) ? match.questions : [])) {
      totalQuestions++;
      const ok = isCorrectHistoryAnswer(q);
      if (ok) totalCorrect++;
      const diff = q.difficulty === "a" ? "h" : q.difficulty;
      if (!byDiff[diff]) continue;
      if (Number.isFinite(q.responseTimeMs) && q.responseTimeMs >= 0) {
        byDiff[diff].push(q.responseTimeMs);
        if (ok) okByDiff[diff].push(q.responseTimeMs);
      }
    }
  }

  const avg = arr => (arr.length ? arr.reduce((sum, v) => sum + v, 0) / arr.length : null);
  const playerAccuracy = totalQuestions >= 5 ? totalCorrect / totalQuestions : 0.45;
  const accuracy = Number(clamp(playerAccuracy + 0.08, 0.35, 0.85).toFixed(2));

  // Estimate an overall pace ratio vs Hard bot for any tier the player hasn't seen yet
  const paceRatios = [];
  for (const diff of ["e", "m", "h"]) {
    const tierAvg = avg(okByDiff[diff]) ?? avg(byDiff[diff]);
    if (tierAvg !== null) {
      const refMid = (BOT_DIFFICULTIES.hard.delays[diff].min + BOT_DIFFICULTIES.hard.delays[diff].max) / 2;
      paceRatios.push(tierAvg / refMid);
    }
  }
  const fallbackRatio = paceRatios.length ? clamp(avg(paceRatios), 0.45, 1.55) : 1;

  const delays = {};
  for (const diff of ["e", "m", "h"]) {
    const limit = getQuestionTimeLimit(diff);
    const refMid = (BOT_DIFFICULTIES.hard.delays[diff].min + BOT_DIFFICULTIES.hard.delays[diff].max) / 2;
    const playerAvg = avg(okByDiff[diff]) ?? avg(byDiff[diff]) ?? (refMid * fallbackRatio);
    // ~12% faster than the player's own average, with natural ±18% jitter
    const target = clamp(Math.round(playerAvg * 0.88), 3500, limit - 3000);
    const min = clamp(Math.round(target * 0.82), 3000, limit - 3500);
    const max = clamp(Math.round(target * 1.18), min + 1000, limit - 1500);
    delays[diff] = { min, max };
  }

  return {
    label: "Tailored",
    accuracy,
    delays,
  };
}

function getBotAnswerDelay(difficulty, questionDifficulty, randomInt) {
  const { min, max } = difficulty.delays[questionDifficulty];
  return randomInt(min, max);
}

module.exports = { BOT_DIFFICULTIES, createPersonalizedBotDifficulty, getBotAnswerDelay };
