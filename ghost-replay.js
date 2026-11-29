"use strict";

const DIFFICULTIES = new Set(["e", "h", "a"]);

function isReplayableQuestion(question) {
  if (!question || typeof question.prompt !== "string" || !question.prompt.trim() ||
      !DIFFICULTIES.has(question.difficulty)) return false;
  if (question.playerAnswer !== null &&
      !(question.t === "m"
        ? Number.isInteger(question.playerAnswer) &&
          question.playerAnswer >= 0 && question.playerAnswer < (question.choices || []).length
        : question.t === "f" && Number.isFinite(question.playerAnswer))) return false;
  if (question.t === "m") {
    return Array.isArray(question.choices) && question.choices.length >= 2 &&
      question.choices.every(choice => typeof choice === "string") &&
      Number.isInteger(question.correctAnswer) &&
      question.correctAnswer >= 0 && question.correctAnswer < question.choices.length;
  }
  return question.t === "f" && Number.isFinite(question.correctAnswer) &&
    Number.isFinite(question.tolerance) && question.tolerance >= 0;
}

function replayableMatches(history) {
  return (Array.isArray(history) ? history : []).filter(match =>
    Array.isArray(match?.questions) && [5, 6].includes(match.questions.length) &&
    match.questions.every(isReplayableQuestion));
}

function selectGhostMatch(history, random = Math.random) {
  const matches = replayableMatches(history);
  if (!matches.length) return null;
  const selection = Math.floor(random() * matches.length);
  const match = matches[Math.min(Math.max(selection, 0), matches.length - 1)];
  return {
    match,
    questions: match.questions.map(question => ({
      ...question,
      difficulty: question.difficulty === "a" ? "h" : question.difficulty,
      choices: Array.isArray(question.choices) ? question.choices.slice() : [],
    })),
  };
}

function ghostAnswerDelay(question, durationMs, fallbackDelayMs) {
  if (Number.isFinite(question.responseTimeMs) && question.responseTimeMs >= 0) {
    return Math.min(question.responseTimeMs, durationMs);
  }
  if (question.playerAnswer === null) return durationMs;
  return Math.min(Math.max(0, fallbackDelayMs), Math.max(0, durationMs - 1));
}

module.exports = { ghostAnswerDelay, replayableMatches, selectGhostMatch };
