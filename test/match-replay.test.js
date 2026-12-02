"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { visibleMatchHistory } = require("../match-history");
const {
  canShareMatchForRewatch,
  createUniqueWatchId,
  ensureMatchWatchId,
  findSharedReplayByWatchId,
  isValidWatchId,
} = require("../match-replay");

function sampleMatch(overrides = {}) {
  return {
    runId: "runABC12",
    playedAt: "2026-12-01T10:00:00.000Z",
    mode: "casual",
    unitKey: "K",
    opponent: "Newton",
    opponentUsername: "Newton",
    score: 4,
    opponentScore: 3,
    total: 5,
    result: "win",
    questions: [
      {
        t: "m",
        topic: "K-motion",
        prompt: "Question 1",
        choices: ["1 m/s", "2 m/s"],
        unit: "",
        difficulty: "a",
        correctAnswer: 1,
        playerAnswer: 1,
        responseTimeMs: 3200,
        opponentSplit: { answered: true, correct: false, responseTimeMs: 4100 },
      },
      {
        t: "f",
        topic: "K-freefall",
        prompt: "Question 2",
        choices: [],
        unit: "m",
        difficulty: "m",
        correctAnswer: 20,
        tolerance: 0.02,
        playerAnswer: null,
        responseTimeMs: null,
      },
    ],
    ...overrides,
  };
}

test("ensureMatchWatchId mints unique watchId for replayable matches and is idempotent", () => {
  const existing = sampleMatch({ watchId: "takenWatch01" });
  const target = sampleMatch({ runId: "runTarget1" });
  const users = {
    u1: { id: "u1", username: "Galileo", history: [existing, target] },
  };
  let calls = 0;
  const generated = ["takenWatch01", "freshWatch02"];
  const first = ensureMatchWatchId(users, users.u1, { runId: "runTarget1" }, () => generated[calls++]);
  assert.equal(first.status, "created");
  assert.equal(first.watchId, "freshWatch02");
  assert.equal(target.watchId, "freshWatch02");

  const repeat = ensureMatchWatchId(users, users.u1, { runId: "runTarget1" });
  assert.equal(repeat.status, "existing");
  assert.equal(repeat.watchId, "freshWatch02");

  const byIndex = ensureMatchWatchId(users, users.u1, { historyIndex: 1, playedAt: target.playedAt });
  assert.equal(byIndex.status, "existing");
  assert.equal(byIndex.watchId, "freshWatch02");
});

test("ensureMatchWatchId rejects missing and legacy unreplayable matches", () => {
  const legacy = { result: "win", playedAt: "2026-11-01T00:00:00.000Z" };
  const users = { u1: { id: "u1", username: "Curie", history: [legacy] } };
  assert.equal(canShareMatchForRewatch(legacy), false);
  assert.equal(ensureMatchWatchId(users, users.u1, { historyIndex: 0 }).status, "unreplayable");
  assert.equal(ensureMatchWatchId(users, users.u1, { historyIndex: 5 }).status, "not-found");
});

test("findSharedReplayByWatchId returns sanitized questions and normalizes legacy diff", () => {
  const match = sampleMatch({ watchId: "shareReplay99" });
  const users = { u1: { id: "u1", username: "Faraday", history: [match] } };
  assert.equal(findSharedReplayByWatchId(users, "bad"), null);
  assert.equal(findSharedReplayByWatchId(users, "unknownId99"), null);

  const found = findSharedReplayByWatchId(users, "shareReplay99");
  assert.ok(found);
  assert.equal(found.user.username, "Faraday");
  assert.equal(found.questions.length, 2);
  assert.equal(found.questions[0].difficulty, "h");
  assert.deepEqual(found.questions[0].opponentSplit, {
    answered: true,
    correct: false,
    responseTimeMs: 4100,
  });
  assert.equal(found.questions[1].playerAnswer, null);
  assert.equal(found.questions[1].tolerance, 0.02);
});

test("visibleMatchHistory strips watchId from public profiles and preserves it for the owner", () => {
  const history = [sampleMatch({ watchId: "privateWatch12" })];
  const publicView = visibleMatchHistory(history, false);
  assert.equal(publicView[0].watchId, undefined);
  assert.equal(publicView[0].questions, undefined);

  const ownerView = visibleMatchHistory(history, true);
  assert.equal(ownerView[0].watchId, "privateWatch12");
  assert.equal(Array.isArray(ownerView[0].questions), true);
  assert.ok(isValidWatchId(createUniqueWatchId({})));
});
