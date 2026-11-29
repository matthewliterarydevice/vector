"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { ghostAnswerDelay, replayableMatches, selectGhostMatch } = require("../ghost-replay");

function question(index, overrides = {}) {
  return {
    t: "m",
    prompt: `Question ${index}`,
    choices: ["A", "B"],
    difficulty: "h",
    correctAnswer: 1,
    playerAnswer: 0,
    ...overrides,
  };
}

test("ghost selection chooses one complete replayable match at random", () => {
  const older = { questions: Array.from({ length: 5 }, (_, index) => question(index)) };
  const newer = { questions: Array.from({ length: 5 }, (_, index) => question(index + 5)) };
  const tiebreaker = { questions: Array.from({ length: 6 }, (_, index) => question(index + 10)) };
  const invalid = { questions: [question(10)] };
  const legacyAp = { questions: Array.from({ length: 5 }, (_, index) => question(index, { difficulty: "a" })) };

  assert.deepEqual(replayableMatches([older, invalid, newer, tiebreaker, legacyAp]), [older, newer, tiebreaker, legacyAp]);
  assert.equal(selectGhostMatch([older, invalid, newer, tiebreaker], () => 0.75).match, tiebreaker);
  assert.ok(selectGhostMatch([legacyAp], () => 0).questions.every(item => item.difficulty === "h"));
});

test("older matches replay without recorded timing and unanswered questions wait out the limit", () => {
  const savedQuestion = question(0);
  assert.equal(ghostAnswerDelay(savedQuestion, 120_000, 6_000), 6_000);
  assert.equal(ghostAnswerDelay(question(1, { playerAnswer: null }), 45_000, 6_000), 45_000);
  assert.equal(ghostAnswerDelay(question(2, { responseTimeMs: 8_000 }), 45_000, 6_000), 8_000);
});
