"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const {
  QUESTION_TIME_LIMITS_MS,
  GRACE_PERIOD_MS,
  getQuestionTimeLimit,
  getGracePeriodMs,
} = require("../question-timing");

test("question time limits increase by difficulty tier", () => {
  assert.deepEqual(QUESTION_TIME_LIMITS_MS, { e: 45000, h: 120000, a: 180000 });
  assert.equal(getQuestionTimeLimit("e"), 45000);
  assert.equal(getQuestionTimeLimit("h"), 120000);
  assert.equal(getQuestionTimeLimit("a"), 180000);
  assert.throws(() => getQuestionTimeLimit("unknown"), /Unknown question difficulty/);
});

test("grace period is capped by the remaining question deadline", () => {
  assert.equal(getGracePeriodMs(30000, 10000), GRACE_PERIOD_MS);
  assert.equal(getGracePeriodMs(10500, 10000), 500);
  assert.equal(getGracePeriodMs(9000, 10000), 0);
});
