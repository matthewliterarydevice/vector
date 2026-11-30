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

test("ghost selection chooses randomly from the 5 most recent replayable matches and skips 0-score matches when better recent ones exist", () => {
  const recent = Array.from({ length: 7 }, (_, idx) => ({
    id: idx,
    questions: Array.from({ length: 5 }, (_, q) =>
      question(idx * 5 + q, { playerAnswer: idx === 1 ? 0 : 1 })),
  }));
  const invalid = { questions: [question(99)] };
  const legacyAp = { questions: Array.from({ length: 5 }, (_, index) => question(index, { difficulty: "a" })) };

  assert.equal(replayableMatches([recent[0], invalid, recent[1], legacyAp]).length, 3);
  // Only the 5 most recent (indices 0..4) are eligible, and 0-score index 1 is skipped -> pool is [0, 2, 3, 4]
  assert.equal(selectGhostMatch([recent[0], invalid, ...recent.slice(1)], () => 0).match, recent[0]);
  assert.equal(selectGhostMatch([recent[0], invalid, ...recent.slice(1)], () => 0.25).match, recent[2]);
  assert.equal(selectGhostMatch([recent[0], invalid, ...recent.slice(1)], () => 0.99).match, recent[4]);
  assert.ok(selectGhostMatch([legacyAp], () => 0).questions.every(item => item.difficulty === "h"));
});

test("older matches replay without recorded timing and unanswered questions wait out the limit", () => {
  const savedQuestion = question(0);
  assert.equal(ghostAnswerDelay(savedQuestion, 120_000, 6_000), 6_000);
  assert.equal(ghostAnswerDelay(question(1, { playerAnswer: null }), 45_000, 6_000), 45_000);
  assert.equal(ghostAnswerDelay(question(2, { responseTimeMs: 8_000 }), 45_000, 6_000), 8_000);
});
