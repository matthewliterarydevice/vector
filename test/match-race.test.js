"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { createRaceState, addLaughPenalty, submitAnswer, raceComplete, matchWinner } = require("../match-race");

test("players advance independently and incorrect answers still count as completed", () => {
  const state = createRaceState();

  submitAnswer(state, "host", true, 5, 1000);
  submitAnswer(state, "host", false, 5, 2000);

  assert.deepEqual(state.progress, { host: 2, guest: 0 });
  assert.deepEqual(state.scores, { host: 1, guest: 0 });
  assert.equal(raceComplete(state, 5), false);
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
  }

  assert.equal(state.finishedAt.host, 5000);
  assert.equal(state.finishedAt.guest, null);
  assert.equal(raceComplete(state, 5), false);
  for (let index = 0; index < 5; index++) {
    submitAnswer(state, "guest", true, 5, (index + 2) * 1000);
  }
  assert.equal(raceComplete(state, 5), true);
});
