"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { BOT_DIFFICULTIES, getBotAnswerDelay } = require("../bot-timing");

test("FRQ bots wait substantially longer than multiple-choice bots", () => {
  for (const difficulty of Object.values(BOT_DIFFICULTIES)) {
    const selectedRanges = [];
    const randomInt = (min, max) => {
      selectedRanges.push({ min, max });
      return min;
    };

    assert.equal(getBotAnswerDelay(difficulty, "m", randomInt), difficulty.delays.m.min);
    assert.equal(getBotAnswerDelay(difficulty, "f", randomInt), difficulty.delays.f.min);
    assert.deepEqual(selectedRanges, [difficulty.delays.m, difficulty.delays.f]);
    assert.ok(difficulty.delays.f.min >= 10000);
    assert.ok(difficulty.delays.f.min > difficulty.delays.m.max);
  }
});
