"use strict";

const crypto = require("node:crypto");

const WATCH_ID_RE = /^[A-Za-z0-9_-]{8,32}$/;
const VALID_DIFFICULTIES = new Set(["e", "m", "h"]);

function isValidWatchId(watchId) {
  return typeof watchId === "string" && WATCH_ID_RE.test(watchId);
}

function isValidReplayQuestion(question) {
  if (!question || typeof question.prompt !== "string" || !question.prompt.trim()) return false;
  if (question.t === "m") {
    return Array.isArray(question.choices) &&
      question.choices.length >= 2 &&
      question.choices.every(choice => typeof choice === "string") &&
      Number.isInteger(question.correctAnswer) &&
      question.correctAnswer >= 0 &&
      question.correctAnswer < question.choices.length;
  }
  return question.t === "f" && Number.isFinite(question.correctAnswer);
}

function canShareMatchForRewatch(match) {
  return Boolean(
    Array.isArray(match?.questions) &&
    match.questions.length > 0 &&
    match.questions.every(isValidReplayQuestion),
  );
}

function createUniqueWatchId(usersById, generate = () => crypto.randomBytes(9).toString("base64url")) {
  const existing = new Set();
  for (const user of Object.values(usersById || {})) {
    if (!Array.isArray(user?.history)) continue;
    for (const entry of user.history) {
      if (isValidWatchId(entry?.watchId)) existing.add(entry.watchId);
    }
  }
  for (let attempt = 0; attempt < 100; attempt++) {
    const candidate = generate();
    if (isValidWatchId(candidate) && !existing.has(candidate)) return candidate;
  }
  throw new Error("Could not generate a unique watchId.");
}

function ensureMatchWatchId(usersById, user, selector = {}, generate) {
  if (!user || !Array.isArray(user.history)) return { status: "not-found" };
  let match = null;
  if (typeof selector.runId === "string" && selector.runId) {
    match = user.history.find(entry => entry?.runId === selector.runId) || null;
  } else if (Number.isInteger(selector.historyIndex) && selector.historyIndex >= 0 && selector.historyIndex < user.history.length) {
    const candidate = user.history[selector.historyIndex];
    if (!selector.playedAt || candidate?.playedAt === selector.playedAt) {
      match = candidate || null;
    }
  }
  if (!match) return { status: "not-found" };
  if (!canShareMatchForRewatch(match)) return { status: "unreplayable" };
  if (isValidWatchId(match.watchId)) return { status: "existing", watchId: match.watchId };
  match.watchId = createUniqueWatchId(usersById, generate);
  return { status: "created", watchId: match.watchId };
}

function sanitizeReplayQuestion(question) {
  const normalizedDiff = question.difficulty === "a"
    ? "h"
    : VALID_DIFFICULTIES.has(question.difficulty)
      ? question.difficulty
      : "m";
  return {
    t: question.t,
    prompt: question.prompt,
    choices: Array.isArray(question.choices) ? question.choices.slice() : [],
    unit: question.unit || "",
    topic: question.topic || null,
    difficulty: normalizedDiff,
    ...(question.diagram === undefined ? {} : { diagram: question.diagram }),
    correctAnswer: question.correctAnswer,
    ...(question.t === "f" && Number.isFinite(question.tolerance) ? { tolerance: question.tolerance } : {}),
    playerAnswer: question.playerAnswer ?? null,
    responseTimeMs: Number.isFinite(question.responseTimeMs) ? question.responseTimeMs : null,
    opponentSplit: question.opponentSplit
      ? {
          answered: Boolean(question.opponentSplit.answered),
          correct: Boolean(question.opponentSplit.correct),
          responseTimeMs: Number.isFinite(question.opponentSplit.responseTimeMs)
            ? question.opponentSplit.responseTimeMs
            : null,
        }
      : null,
  };
}

function findSharedReplayByWatchId(usersById, watchId) {
  if (!isValidWatchId(watchId)) return null;
  for (const user of Object.values(usersById || {})) {
    if (!Array.isArray(user?.history)) continue;
    const match = user.history.find(entry =>
      entry?.watchId === watchId && canShareMatchForRewatch(entry));
    if (!match) continue;
    return {
      user,
      match,
      questions: match.questions.map(sanitizeReplayQuestion),
    };
  }
  return null;
}

module.exports = {
  WATCH_ID_RE,
  canShareMatchForRewatch,
  createUniqueWatchId,
  ensureMatchWatchId,
  findSharedReplayByWatchId,
  isValidWatchId,
};
