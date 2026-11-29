"use strict";

const LAUGH_PENALTY_MS = 500;

function createRaceState() {
  return {
    progress: { host: 0, guest: 0 },
    scores: { host: 0, guest: 0 },
    answers: { host: null, guest: null },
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
  if (state.progress[role] >= total || state.answers[role] !== null) return false;
  state.answers[role] = correct ? "correct" : "locked";
  if (correct) state.scores[role]++;
  if (correct && state.progress[role] === total - 1) {
    state.finishedAt[role] = elapsedMs + state.laughPenaltyMs[role];
  }
  return true;
}

function lockAnswer(state, role, total, elapsedMs) {
  if (state.progress[role] >= total || state.answers[role] !== null) return false;
  state.answers[role] = "locked";
  return true;
}

function finishPlayerEarly(state, role, total) {
  if (state.progress[role] !== total - 1 || state.answers[role] !== "correct") return false;
  state.progress[role] = total;
  return true;
}

function questionResolved(state) {
  return state.answers.host !== null && state.answers.guest !== null;
}

function advanceQuestion(state, total, elapsedMs) {
  if (!questionResolved(state)) return false;
  for (const role of ["host", "guest"]) {
    if (state.progress[role] >= total) continue;
    state.progress[role]++;
    if (state.progress[role] === total && state.finishedAt[role] === null) {
      state.finishedAt[role] = elapsedMs + state.laughPenaltyMs[role];
    }
  }
  state.answers = { host: null, guest: null };
  return true;
}

function raceComplete(state, total) {
  return state.progress.host >= total && state.progress.guest >= total;
}

function shouldPlayTiebreaker(state, total, hasTiebreaker) {
  return hasTiebreaker && raceComplete(state, total) &&
    state.scores.host === state.scores.guest;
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

module.exports = {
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
};
