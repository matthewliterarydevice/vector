"use strict";

const DIFFICULTIES = new Set(["e", "m", "h", "a"]);
const RECENT_GHOST_MATCH_LIMIT = 8;
const MIN_GHOST_MATCH_SCORE = 3;
const GHOST_ANSWER_DEADLINE_BUFFER_MS = 1_000;
const RUN_ID_RE = /^[A-Za-z0-9_-]{6,24}$/;

function isValidRunId(runId) {
  return typeof runId === "string" && RUN_ID_RE.test(runId);
}

function isReplayableQuestion(question) {
  if (!question || typeof question.prompt !== "string" || !question.prompt.trim() ||
      !DIFFICULTIES.has(question.difficulty)) return false;
  if (question.playerAnswer !== null) {
    if (!Number.isFinite(question.responseTimeMs) || question.responseTimeMs < 0) return false;
    const validAnswer = question.t === "m"
      ? Number.isInteger(question.playerAnswer) &&
        question.playerAnswer >= 0 && question.playerAnswer < (question.choices || []).length
      : question.t === "f" && Number.isFinite(question.playerAnswer);
    if (!validAnswer) return false;
  }
  if (question.t === "m") {
    return Array.isArray(question.choices) && question.choices.length >= 2 &&
      question.choices.every(choice => typeof choice === "string") &&
      Number.isInteger(question.correctAnswer) &&
      question.correctAnswer >= 0 && question.correctAnswer < question.choices.length;
  }
  return question.t === "f" && Number.isFinite(question.correctAnswer) &&
    Number.isFinite(question.tolerance) && question.tolerance >= 0;
}

function isCorrectReplayAnswer(question) {
  if (question.playerAnswer === null) return false;
  if (question.t === "m") return question.playerAnswer === question.correctAnswer;
  return Math.abs(question.playerAnswer - question.correctAnswer) <=
    question.tolerance * Math.abs(question.correctAnswer);
}

function replayableMatches(history) {
  return (Array.isArray(history) ? history : []).filter(match =>
    Array.isArray(match?.questions) && [5, 6].includes(match.questions.length) &&
    match.questions.every(isReplayableQuestion));
}

function ghostableMatches(history) {
  return replayableMatches(history)
    .slice(0, RECENT_GHOST_MATCH_LIMIT)
    .filter(match => match.questions.slice(0, 5).filter(isCorrectReplayAnswer).length >= MIN_GHOST_MATCH_SCORE)
}

function selectGhostMatch(history, random = Math.random) {
  const pool = ghostableMatches(history);
  if (!pool.length) return null;
  const selection = Math.floor(random() * pool.length);
  const match = pool[Math.min(Math.max(selection, 0), pool.length - 1)];
  return {
    match,
    questions: match.questions.map(question => ({
      ...question,
      difficulty: question.difficulty === "a" ? "h" : question.difficulty,
      choices: Array.isArray(question.choices) ? question.choices.slice() : [],
    })),
  };
}

function toGhostReplayItems(questions) {
  return questions.map(question => ({
    t: question.t,
    diff: question.difficulty,
    ...(question.topic ? { topic: question.topic } : {}),
    question: {
      q: question.prompt,
      choices: question.choices,
      answer: question.correctAnswer,
      diff: question.difficulty,
      unitLabel: question.unit || "",
      tolerance: question.tolerance,
      ...(question.topic ? { topic: question.topic } : {}),
      ...(question.diagram === undefined ? {} : { diagram: question.diagram }),
    },
  }));
}

function ghostAnswerDelay(question, durationMs) {
  if (question.playerAnswer === null) return durationMs;
  if (Number.isFinite(question.responseTimeMs) && question.responseTimeMs >= 0) {
    const latestSafeAnswerMs = Math.max(0, durationMs - GHOST_ANSWER_DEADLINE_BUFFER_MS);
    return Math.min(question.responseTimeMs, latestSafeAnswerMs);
  }
  return durationMs;
}

function findReplayableRunById(usersById, runId) {
  if (!isValidRunId(runId)) return null;
  for (const user of Object.values(usersById || {})) {
    if (!Array.isArray(user?.history)) continue;
    const match = user.history.find(entry =>
      entry?.runId === runId && replayableMatches([entry]).length === 1);
    if (!match) continue;
    const questions = match.questions.map(question => ({
      ...question,
      difficulty: question.difficulty === "a" ? "h" : question.difficulty,
      choices: Array.isArray(question.choices) ? question.choices.slice() : [],
    }));
    const baseQuestions = questions.slice(0, 5);
    const totalTimeMs = baseQuestions.reduce(
      (sum, question) => sum + (Number.isFinite(question.responseTimeMs) ? question.responseTimeMs : 0),
      0,
    );
    return {
      user,
      match,
      questions,
      summary: {
        runId: match.runId,
        username: user.username,
        unitKey: match.unitKey || null,
        mode: match.mode || "casual",
        score: baseQuestions.filter(isCorrectReplayAnswer).length,
        total: baseQuestions.length,
        totalTimeMs,
        playedAt: match.playedAt || null,
      },
    };
  }
  return null;
}

module.exports = {
  RECENT_GHOST_MATCH_LIMIT,
  findReplayableRunById,
  ghostAnswerDelay,
  ghostableMatches,
  isValidRunId,
  replayableMatches,
  selectGhostMatch,
  toGhostReplayItems,
};
