"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { BOT_DIFFICULTIES, getBotAnswerDelay } = require("../bot-timing");
const { getQuestionTimeLimit } = require("../question-timing");

test("bot delays increase with question difficulty and decrease with bot difficulty", () => {
  const expectedRanges = {
    easy: { e: { min: 28000, max: 42000 }, h: { min: 45000, max: 65000 } },
    medium: { e: { min: 20000, max: 32000 }, h: { min: 34000, max: 52000 } },
    hard: { e: { min: 14000, max: 22000 }, h: { min: 24000, max: 38000 } },
  };
  const questionDifficulties = ["e", "h"];
  const botDifficulties = ["easy", "medium", "hard"];

  assert.ok(BOT_DIFFICULTIES.easy.accuracy < BOT_DIFFICULTIES.medium.accuracy);
  assert.ok(BOT_DIFFICULTIES.medium.accuracy < BOT_DIFFICULTIES.hard.accuracy);
  assert.ok(BOT_DIFFICULTIES.hard.accuracy <= 0.7);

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
      assert.ok(expectedRange.min >= 14000);
      assert.ok(expectedRange.max < getQuestionTimeLimit(questionDifficulty));
      assert.deepEqual(difficulty.delays[questionDifficulty], expectedRange);
    }
    assert.deepEqual(selectedRanges, questionDifficulties.map(questionDifficulty =>
      difficulty.delays[questionDifficulty]));
  }

  for (const botDifficulty of botDifficulties) {
    const ranges = questionDifficulties.map(questionDifficulty =>
      expectedRanges[botDifficulty][questionDifficulty]);
    assert.ok(ranges[0].min < ranges[1].min && ranges[0].max < ranges[1].max);
  }
  for (const questionDifficulty of questionDifficulties) {
    const ranges = botDifficulties.map(botDifficulty =>
      expectedRanges[botDifficulty][questionDifficulty]);
    assert.ok(ranges[0].min > ranges[1].min && ranges[1].min > ranges[2].min);
    assert.ok(ranges[0].max > ranges[1].max && ranges[1].max > ranges[2].max);
  }
});
