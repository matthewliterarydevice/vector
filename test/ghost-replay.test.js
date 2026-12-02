"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { findReplayableRunById, ghostAnswerDelay, ghostableMatches, isValidRunId, replayableMatches, selectGhostMatch, toGhostReplayItems } = require("../ghost-replay");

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

test("ghost selection requires recorded timing, chooses randomly from the 8 most recent matches, and skips weak performances", () => {
  const recent = Array.from({ length: 10 }, (_, idx) => ({
    id: idx,
    questions: Array.from({ length: 5 }, (_, q) =>
      question(idx * 5 + q, { playerAnswer: idx === 1 ? 0 : 1 })),
  }));
  const untimedLegacy = {
    questions: Array.from({ length: 5 }, (_, q) => question(q, { responseTimeMs: undefined })),
  };
  const invalid = { questions: [question(99)] };
  const legacyAp = { questions: Array.from({ length: 5 }, (_, index) =>
    question(index, { difficulty: "a", playerAnswer: 1 })) };

  assert.equal(replayableMatches([recent[0], untimedLegacy, invalid, recent[1], legacyAp]).length, 3);
  assert.equal(selectGhostMatch([untimedLegacy]), null);
  // Only the 8 most recent timed matches (indices 0..7) are considered, and weak index 1 is skipped.
  assert.deepEqual(ghostableMatches([recent[0], untimedLegacy, invalid, ...recent.slice(1)]).map(match => match.id),
    [0, 2, 3, 4, 5, 6, 7]);
  assert.equal(selectGhostMatch([recent[0], untimedLegacy, invalid, ...recent.slice(1)], () => 0).match, recent[0]);
  assert.equal(selectGhostMatch([recent[0], untimedLegacy, invalid, ...recent.slice(1)], () => 0.25).match, recent[2]);
  assert.equal(selectGhostMatch([recent[0], untimedLegacy, invalid, ...recent.slice(1)], () => 0.99).match, recent[7]);
  assert.ok(selectGhostMatch([legacyAp], () => 0).questions.every(item => item.difficulty === "h"));
});

test("ghost eligibility requires 3 of the first 5 correct, excluding the tiebreaker", () => {
  const weak = {
    id: "weak",
    questions: Array.from({ length: 5 }, (_, idx) =>
      question(idx, { playerAnswer: idx < 2 ? 1 : 0 })),
  };
  const weakWithCorrectTiebreaker = {
    id: "weak-tiebreaker",
    questions: [
      ...Array.from({ length: 5 }, (_, idx) =>
        question(idx, { playerAnswer: idx < 2 ? 1 : 0 })),
      question(5, { playerAnswer: 1 }),
    ],
  };
  const qualifying = {
    id: "qualifying",
    questions: Array.from({ length: 5 }, (_, idx) =>
      question(idx, { playerAnswer: idx < 3 ? 1 : 0 })),
  };

  assert.deepEqual(ghostableMatches([weak, weakWithCorrectTiebreaker, qualifying]), [qualifying]);
  assert.equal(selectGhostMatch([weak, weakWithCorrectTiebreaker]), null);
  assert.equal(selectGhostMatch([weak, qualifying], () => 0).match, qualifying);
});

test("ghost replay uses exact recorded timing and unanswered questions wait out the limit", () => {
  assert.equal(ghostAnswerDelay(question(1, { playerAnswer: null, responseTimeMs: undefined }), 45_000), 45_000);
  assert.equal(ghostAnswerDelay(question(2, { responseTimeMs: 8_000 }), 45_000), 8_000);
  assert.equal(ghostAnswerDelay(question(3, { responseTimeMs: 90_000 }), 45_000), 44_000);
  assert.equal(ghostAnswerDelay(question(4, { responseTimeMs: 44_900 }), 45_000), 44_000);
});

test("ghost replay preserves saved diagrams on questions it sends to the match", () => {
  const diagram = { type: "vector-addition", x: 3, y: 4 };
  const [item] = toGhostReplayItems([question(1, { diagram })]);

  assert.deepEqual(item.question.diagram, diagram);
  assert.equal(item.question.q, "Question 1");
  assert.equal(item.question.answer, 1);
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
