"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const {
  QUESTION_TIME_LIMITS_MS,
  getQuestionTimeLimit,
  getGracePeriodMs,
} = require("../question-timing");

test("question time limits increase by difficulty tier", () => {
  assert.deepEqual(QUESTION_TIME_LIMITS_MS, { e: 30000, m: 60000, h: 120000 });
  assert.equal(getQuestionTimeLimit("e"), 30000);
  assert.equal(getQuestionTimeLimit("m"), 60000);
  assert.equal(getQuestionTimeLimit("h"), 120000);
  assert.throws(() => getQuestionTimeLimit("a"), /Unknown question difficulty/);
  assert.throws(() => getQuestionTimeLimit("unknown"), /Unknown question difficulty/);
});

test("grace periods scale cleanly by difficulty tier", () => {
  assert.equal(getGracePeriodMs(), 15000);
  assert.equal(getGracePeriodMs("e"), 10000);
  assert.equal(getGracePeriodMs("m"), 15000);
  assert.equal(getGracePeriodMs("h"), 25000);
});
