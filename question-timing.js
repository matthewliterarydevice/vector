"use strict";

const QUESTION_TIME_LIMITS_MS = {
  e: 45_000,
  h: 120_000,
  a: 180_000,
};
const GRACE_PERIOD_MS = 12_000;

function getQuestionTimeLimit(difficulty) {
  const durationMs = QUESTION_TIME_LIMITS_MS[difficulty];
  if (!durationMs) throw new Error(`Unknown question difficulty: ${difficulty}`);
  return durationMs;
}

function getGracePeriodMs(deadlineAt, now = Date.now()) {
  return Math.min(GRACE_PERIOD_MS, Math.max(0, deadlineAt - now));
}

module.exports = {
  QUESTION_TIME_LIMITS_MS,
  GRACE_PERIOD_MS,
  getQuestionTimeLimit,
  getGracePeriodMs,
};
