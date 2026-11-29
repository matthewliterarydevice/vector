"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { BOT_DIFFICULTIES, getBotAnswerDelay } = require("../bot-timing");
const { getQuestionTimeLimit } = require("../question-timing");

test("bot delays increase with question difficulty and decrease with bot difficulty", () => {
  const expectedDelays = {
    easy: { e: 6000, h: 8000, a: 10000 },
    medium: { e: 4000, h: 6000, a: 8000 },
    hard: { e: 2000, h: 4000, a: 6000 },
  };
  const questionDifficulties = ["e", "h", "a"];
  const botDifficulties = ["easy", "medium", "hard"];

  for (const [level, difficulty] of Object.entries(BOT_DIFFICULTIES)) {
    const selectedRanges = [];
    const randomInt = (min, max) => {
      selectedRanges.push({ min, max });
      return min;
    };

    for (const questionDifficulty of questionDifficulties) {
      const expectedDelay = expectedDelays[level][questionDifficulty];
      assert.equal(getBotAnswerDelay(difficulty, questionDifficulty, randomInt), expectedDelay);
      assert.ok(expectedDelay < getQuestionTimeLimit(questionDifficulty));
      assert.ok(expectedDelay < 12000);
      assert.deepEqual(difficulty.delays[questionDifficulty], {
        min: expectedDelay,
        max: expectedDelay,
      });
    }
    assert.deepEqual(selectedRanges, questionDifficulties.map(questionDifficulty =>
      difficulty.delays[questionDifficulty]));
  }

  for (const botDifficulty of botDifficulties) {
    const delays = questionDifficulties.map(questionDifficulty =>
      expectedDelays[botDifficulty][questionDifficulty]);
    assert.ok(delays[0] < delays[1] && delays[1] < delays[2]);
  }
  for (const questionDifficulty of questionDifficulties) {
    const delays = botDifficulties.map(botDifficulty =>
      expectedDelays[botDifficulty][questionDifficulty]);
    assert.ok(delays[0] > delays[1] && delays[1] > delays[2]);
  }
});
