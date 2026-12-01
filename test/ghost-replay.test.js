"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { findReplayableRunById, ghostAnswerDelay, isValidRunId, replayableMatches, selectGhostMatch } = require("../ghost-replay");

function question(index, overrides = {}) {
  return {
    t: "m",
    prompt: `Question ${index}`,
    choices: ["A", "B"],
    difficulty: "h",
    correctAnswer: 1,
    playerAnswer: 0,
    responseTimeMs: 8_000,
    ...overrides,
  };
}

test("ghost selection requires recorded timing, chooses randomly from the 5 most recent matches, and skips 0-score matches", () => {
  const recent = Array.from({ length: 7 }, (_, idx) => ({
    id: idx,
    questions: Array.from({ length: 5 }, (_, q) =>
      question(idx * 5 + q, { playerAnswer: idx === 1 ? 0 : 1 })),
  }));
  const untimedLegacy = {
    questions: Array.from({ length: 5 }, (_, q) => question(q, { responseTimeMs: undefined })),
  };
  const invalid = { questions: [question(99)] };
  const legacyAp = { questions: Array.from({ length: 5 }, (_, index) => question(index, { difficulty: "a" })) };

  assert.equal(replayableMatches([recent[0], untimedLegacy, invalid, recent[1], legacyAp]).length, 3);
  assert.equal(selectGhostMatch([untimedLegacy]), null);
  // Only the 5 most recent timed matches (indices 0..4) are eligible, and 0-score index 1 is skipped -> pool is [0, 2, 3, 4]
  assert.equal(selectGhostMatch([recent[0], untimedLegacy, invalid, ...recent.slice(1)], () => 0).match, recent[0]);
  assert.equal(selectGhostMatch([recent[0], untimedLegacy, invalid, ...recent.slice(1)], () => 0.25).match, recent[2]);
  assert.equal(selectGhostMatch([recent[0], untimedLegacy, invalid, ...recent.slice(1)], () => 0.99).match, recent[4]);
  assert.ok(selectGhostMatch([legacyAp], () => 0).questions.every(item => item.difficulty === "h"));
});

test("ghost replay uses exact recorded timing and unanswered questions wait out the limit", () => {
  assert.equal(ghostAnswerDelay(question(1, { playerAnswer: null, responseTimeMs: undefined }), 45_000), 45_000);
  assert.equal(ghostAnswerDelay(question(2, { responseTimeMs: 8_000 }), 45_000), 8_000);
  assert.equal(ghostAnswerDelay(question(3, { responseTimeMs: 90_000 }), 45_000), 45_000);
});

test("findReplayableRunById resolves valid runs with summary stats and skips invalid or untimed runs", () => {
  const users = {
    u1: {
      id: "u1",
      username: "Euler",
      history: [
        {
          runId: "run_abc123",
          mode: "practice",
          unitKey: "K",
          playedAt: "2026-11-30T10:00:00.000Z",
          questions: [
            question(1, { playerAnswer: 1, responseTimeMs: 4000 }),
            question(2, { playerAnswer: 0, responseTimeMs: 6000 }),
            question(3, { playerAnswer: 1, responseTimeMs: 5000 }),
            question(4, { playerAnswer: 1, responseTimeMs: 7000 }),
            question(5, { playerAnswer: 0, responseTimeMs: 3000 }),
          ],
        },
        {
          runId: "untimed99",
          questions: Array.from({ length: 5 }, (_, i) => question(i, { responseTimeMs: undefined })),
        },
      ],
    },
  };

  assert.equal(isValidRunId("run_abc123"), true);
  assert.equal(isValidRunId("bad/id"), false);
  assert.equal(findReplayableRunById(users, "missing99"), null);
  assert.equal(findReplayableRunById(users, "untimed99"), null);

  const found = findReplayableRunById(users, "run_abc123");
  assert.equal(found.user.username, "Euler");
  assert.equal(found.questions.length, 5);
  assert.deepEqual(found.summary, {
    runId: "run_abc123",
    username: "Euler",
    unitKey: "K",
    mode: "practice",
    score: 3,
    total: 5,
    totalTimeMs: 25000,
    playedAt: "2026-11-30T10:00:00.000Z",
  });
});
