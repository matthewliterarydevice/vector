"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { BOT_DIFFICULTIES, getBotAnswerDelay } = require("../bot-timing");
const { getQuestionTimeLimit } = require("../question-timing");

test("bot delays increase with question difficulty and decrease with bot difficulty", () => {
  const expectedRanges = {
    easy: { e: { min: 18000, max: 26000 }, m: { min: 38000, max: 54000 }, h: { min: 74000, max: 106000 } },
    hard: { e: { min: 11000, max: 17000 }, m: { min: 26000, max: 38000 }, h: { min: 50000, max: 74000 } },
    expert: { e: { min: 6000, max: 10000 }, m: { min: 16000, max: 26000 }, h: { min: 32000, max: 48000 } },
  };
  const questionDifficulties = ["e", "m", "h"];
  const botDifficulties = ["easy", "hard", "expert"];

  assert.ok(BOT_DIFFICULTIES.easy.accuracy < BOT_DIFFICULTIES.hard.accuracy);
  assert.ok(BOT_DIFFICULTIES.hard.accuracy < BOT_DIFFICULTIES.expert.accuracy);
  assert.ok(BOT_DIFFICULTIES.expert.accuracy <= 0.7);

  for (const [level, difficulty] of Object.entries(BOT_DIFFICULTIES)) {
    const selectedRanges = [];
    const randomInt = (min, max) => {
      selectedRanges.push({ min, max });
      return Math.round((min + max) / 2);
    };

    for (const questionDifficulty of questionDifficulties) {
      const expectedRange = expectedRanges[level][questionDifficulty];
      const delay = getBotAnswerDelay(difficulty, questionDifficulty, randomInt);
      assert.ok(delay >= expectedRange.min && delay <= expectedRange.max);
      assert.ok(expectedRange.min >= 6000);
      assert.ok(expectedRange.max < getQuestionTimeLimit(questionDifficulty));
      assert.deepEqual(difficulty.delays[questionDifficulty], expectedRange);
    }
    assert.deepEqual(selectedRanges, questionDifficulties.map(questionDifficulty =>
      difficulty.delays[questionDifficulty]));
  }

  for (const botDifficulty of botDifficulties) {
    const ranges = questionDifficulties.map(questionDifficulty =>
      expectedRanges[botDifficulty][questionDifficulty]);
    assert.ok(ranges[0].min < ranges[1].min && ranges[1].min < ranges[2].min);
    assert.ok(ranges[0].max < ranges[1].max && ranges[1].max < ranges[2].max);
  }
  for (const questionDifficulty of questionDifficulties) {
    const ranges = botDifficulties.map(botDifficulty =>
      expectedRanges[botDifficulty][questionDifficulty]);
    assert.ok(ranges[0].min > ranges[1].min && ranges[1].min > ranges[2].min);
    assert.ok(ranges[0].max > ranges[1].max && ranges[1].max > ranges[2].max);
  }
});
