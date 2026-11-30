"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const {
  FAST_TICK_INTERVAL_MS,
  getQuestionTickIntervalMs,
  SLOW_TICK_INTERVAL_MS,
  TICK_ACCELERATION_START_MS,
} = require("../question-tick-schedule");

test("question ticks gradually accelerate once 15 seconds remain", () => {
  assert.equal(getQuestionTickIntervalMs(TICK_ACCELERATION_START_MS + 5000), SLOW_TICK_INTERVAL_MS);
  assert.equal(getQuestionTickIntervalMs(TICK_ACCELERATION_START_MS), SLOW_TICK_INTERVAL_MS);
  assert.equal(getQuestionTickIntervalMs(7_500), 563);
  assert.equal(getQuestionTickIntervalMs(0), FAST_TICK_INTERVAL_MS);

  const intervals = [15_000, 11_250, 7_500, 3_750, 0].map(getQuestionTickIntervalMs);
  assert.deepEqual(intervals, [1000, 781, 563, 344, 125]);
});
