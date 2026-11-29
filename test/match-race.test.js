"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const {
  createRaceState,
  addLaughPenalty,
  submitAnswer,
  lockAnswer,
  finishPlayerEarly,
  questionResolved,
  advanceQuestion,
  raceComplete,
  shouldPlayTiebreaker,
  matchWinner,
} = require("../match-race");

test("wrong answers lock a player out without advancing either player", () => {
  const state = createRaceState();

  assert.equal(submitAnswer(state, "host", false, 5, 1000), true);
  assert.equal(submitAnswer(state, "host", true, 5, 2000), false);
  assert.equal(state.answers.host, "locked");
  assert.equal(questionResolved(state), false);
  assert.deepEqual(state.progress, { host: 0, guest: 0 });
  assert.equal(state.scores.host, 0);

  assert.equal(submitAnswer(state, "guest", true, 5, 3000), true);
  assert.equal(questionResolved(state), true);
  assert.equal(advanceQuestion(state, 5, 3000), true);
  assert.deepEqual(state.progress, { host: 1, guest: 1 });
  assert.deepEqual(state.scores, { host: 0, guest: 1 });
  assert.deepEqual(state.answers, { host: null, guest: null });
});

test("both locked-out players can advance immediately", () => {
  const state = createRaceState();

  assert.equal(lockAnswer(state, "host", 5, 1000), true);
  assert.equal(lockAnswer(state, "guest", 5, 1500), true);
  assert.equal(questionResolved(state), true);
  assert.equal(advanceQuestion(state, 5, 1500), true);
  assert.deepEqual(state.progress, { host: 1, guest: 1 });
  assert.deepEqual(state.scores, { host: 0, guest: 0 });
});

test("the first correct final answer finishes that player for sudden death", () => {
  const state = createRaceState();
  state.progress.host = 4;
  state.progress.guest = 4;
  assert.equal(submitAnswer(state, "host", true, 5, 12000), true);

  assert.equal(finishPlayerEarly(state, "host", 5), true);
  assert.deepEqual(state.progress, { host: 5, guest: 4 });
  assert.equal(state.finishedAt.host, 12000);
  assert.equal(finishPlayerEarly(state, "guest", 5), false);
});

test("most correct answers win; finish time breaks ties", () => {
  const state = createRaceState();

  state.scores = { host: 3, guest: 4 };
  state.finishedAt = { host: 50000, guest: 60000 };
  assert.equal(matchWinner(state), "guest");

  state.scores = { host: 4, guest: 4 };
  assert.equal(matchWinner(state), "host");
});

test("the completed player wins a score tie if the sudden-death opponent times out", () => {
  const state = createRaceState();
  state.progress.host = 5;
  state.progress.guest = 3;
  state.scores = { host: 2, guest: 2 };
  state.finishedAt.host = 50000;

  assert.equal(matchWinner(state), "host");

  state.scores = { host: 2, guest: 3 };
  assert.equal(matchWinner(state), "guest");
});

test("laughing adds half a second to the player's finish time", () => {
  const state = createRaceState();
  addLaughPenalty(state, "host");
  addLaughPenalty(state, "host");

  for (let index = 0; index < 5; index++) {
    submitAnswer(state, "host", true, 5, (index + 1) * 1000);
    submitAnswer(state, "guest", false, 5, (index + 1) * 1000);
    advanceQuestion(state, 5, (index + 1) * 1000);
  }
  assert.equal(state.finishedAt.host, 6000);
  assert.equal(state.laughPenaltyMs.host, 1000);

  addLaughPenalty(state, "host");
  state.scores = { host: 3, guest: 3 };
  state.finishedAt.guest = 6200;
  assert.equal(state.finishedAt.host, 6500);
  assert.equal(matchWinner(state), "guest");
});

test("the match completes only after both players finish all questions", () => {
  const state = createRaceState();
  for (let index = 0; index < 5; index++) {
    submitAnswer(state, "host", true, 5, (index + 1) * 1000);
    assert.equal(raceComplete(state, 5), false);
    submitAnswer(state, "guest", true, 5, (index + 2) * 1000);
    advanceQuestion(state, 5, (index + 2) * 1000);
  }
  assert.equal(state.finishedAt.host, 5000);
  assert.equal(state.finishedAt.guest, 6000);
  assert.equal(raceComplete(state, 5), true);
});

test("a tiebreaker is only needed when both players finish tied", () => {
  const state = createRaceState();
  state.progress = { host: 5, guest: 5 };
  state.scores = { host: 3, guest: 3 };

  assert.equal(shouldPlayTiebreaker(state, 5, true), true);
  assert.equal(shouldPlayTiebreaker(state, 5, false), false);

  state.scores.guest = 2;
  assert.equal(shouldPlayTiebreaker(state, 5, true), false);
  state.progress.guest = 4;
  state.scores.guest = 3;
  assert.equal(shouldPlayTiebreaker(state, 5, true), false);
});

test("the first correct tiebreaker answer breaks a tied score", () => {
  const state = createRaceState();
  state.progress = { host: 5, guest: 5 };
  state.scores = { host: 3, guest: 3 };

  assert.equal(submitAnswer(state, "guest", true, 6, 50000), true);
  assert.equal(matchWinner(state), "guest");
});
