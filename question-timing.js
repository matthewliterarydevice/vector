"use strict";

const QUESTION_TIME_LIMITS_MS = {
  e: 30_000,
  m: 60_000,
  h: 120_000,
};
const GRACE_PERIOD_MS = 15_000;
const GRACE_PERIOD_BY_DIFFICULTY_MS = {
  e: 10_000,
  m: 15_000,
  h: 25_000,
};

function getQuestionTimeLimit(difficulty) {
  const durationMs = QUESTION_TIME_LIMITS_MS[difficulty];
  if (!durationMs) throw new Error(`Unknown question difficulty: ${difficulty}`);
  return durationMs;
}

function getGracePeriodMs(difficulty) {
  if (difficulty && GRACE_PERIOD_BY_DIFFICULTY_MS[difficulty]) {
    return GRACE_PERIOD_BY_DIFFICULTY_MS[difficulty];
  }
  return GRACE_PERIOD_MS;
}

module.exports = {
  QUESTION_TIME_LIMITS_MS,
  GRACE_PERIOD_MS,
  GRACE_PERIOD_BY_DIFFICULTY_MS,
  getQuestionTimeLimit,
  getGracePeriodMs,
};
