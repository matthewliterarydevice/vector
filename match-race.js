"use strict";

const LAUGH_PENALTY_MS = 500;

function createRaceState() {
  return {
    progress: { host: 0, guest: 0 },
    scores: { host: 0, guest: 0 },
    finishedAt: { host: null, guest: null },
    laughPenaltyMs: { host: 0, guest: 0 },
  };
}

function addLaughPenalty(state, role) {
  state.laughPenaltyMs[role] += LAUGH_PENALTY_MS;
  if (state.finishedAt[role] !== null) state.finishedAt[role] += LAUGH_PENALTY_MS;
  return state.laughPenaltyMs[role];
}

function submitAnswer(state, role, correct, total, elapsedMs) {
  if (state.progress[role] >= total) return false;
  state.progress[role]++;
  if (correct) state.scores[role]++;
  if (state.progress[role] === total) {
    state.finishedAt[role] = elapsedMs + state.laughPenaltyMs[role];
  }
  return true;
}

function raceComplete(state, total) {
  return state.progress.host >= total && state.progress.guest >= total;
}

function matchWinner(state) {
  if (state.scores.host !== state.scores.guest) {
    return state.scores.host > state.scores.guest ? "host" : "guest";
  }
  const hostTime = state.finishedAt.host ?? Infinity;
  const guestTime = state.finishedAt.guest ?? Infinity;
  if (hostTime === guestTime) return null;
  return hostTime < guestTime ? "host" : "guest";
}

module.exports = { createRaceState, addLaughPenalty, submitAnswer, raceComplete, matchWinner };
