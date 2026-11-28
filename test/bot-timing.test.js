"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { BOT_DIFFICULTIES, getBotAnswerDelay } = require("../bot-timing");

test("FRQ bots wait the configured fixed time for each difficulty", () => {
  const expectedFrqDelays = { easy: 120000, medium: 60000, hard: 30000 };
  for (const [level, difficulty] of Object.entries(BOT_DIFFICULTIES)) {
    const selectedRanges = [];
    const randomInt = (min, max) => {
      selectedRanges.push({ min, max });
      return min;
    };

    assert.equal(getBotAnswerDelay(difficulty, "m", randomInt), difficulty.delays.m.min);
    assert.equal(getBotAnswerDelay(difficulty, "f", randomInt), expectedFrqDelays[level]);
    assert.deepEqual(selectedRanges, [difficulty.delays.m, difficulty.delays.f]);
    assert.deepEqual(difficulty.delays.f, {
      min: expectedFrqDelays[level],
      max: expectedFrqDelays[level],
    });
    assert.ok(difficulty.delays.f.min > difficulty.delays.m.max);
  }
});
