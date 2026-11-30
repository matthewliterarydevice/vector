"use strict";

const TICK_ACCELERATION_START_MS = 15_000;
const SLOW_TICK_INTERVAL_MS = 1000;
const FAST_TICK_INTERVAL_MS = 125;

function getQuestionTickIntervalMs(remainingMs) {
  const progress = Math.max(
    0,
    Math.min(1, (TICK_ACCELERATION_START_MS - remainingMs) / TICK_ACCELERATION_START_MS),
  );
  return Math.round(
    SLOW_TICK_INTERVAL_MS -
      progress * (SLOW_TICK_INTERVAL_MS - FAST_TICK_INTERVAL_MS),
  );
}

module.exports = {
  FAST_TICK_INTERVAL_MS,
  getQuestionTickIntervalMs,
  SLOW_TICK_INTERVAL_MS,
  TICK_ACCELERATION_START_MS,
};
