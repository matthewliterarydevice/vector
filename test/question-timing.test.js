"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const {
  QUESTION_TIME_LIMITS_MS,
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

test("a correct opponent answer grants the full grace period", () => {
  assert.equal(getGracePeriodMs(), 15000);
});
