"use strict";

function createQuestionHistoryEntry(item, question) {
  const entry = {
    t: item.t,
    prompt: question.q,
    choices: item.t === "m" && Array.isArray(question.choices) ? question.choices.slice() : [],
    unit: question.unitLabel || "",
    difficulty: question.diff,
    correctAnswer: question.answer,
    playerAnswers: { host: null, guest: null },
    playerResponseTimesMs: { host: null, guest: null },
  };
  const topic = item.topic || question.topic;
  if (topic) entry.topic = topic;
  if (item.t === "f" && Number.isFinite(question.tolerance)) {
    entry.tolerance = question.tolerance;
  }
  return entry;
}

function recordPlayerAnswer(entry, role, value, responseTimeMs = null) {
  const validAnswer = entry.t === "m"
    ? Number.isInteger(value) && value >= 0 && value < entry.choices.length
    : typeof value === "number" && Number.isFinite(value);
  entry.playerAnswers[role] = validAnswer ? value : null;
  entry.playerResponseTimesMs[role] = Number.isFinite(responseTimeMs) && responseTimeMs >= 0
    ? Math.round(responseTimeMs)
    : null;
}

function questionsForPlayer(entries, role) {
  return entries.map(({ playerAnswers, playerResponseTimesMs, ...question }) => {
    const responseTimeMs = playerResponseTimesMs?.[role];
    return {
      ...question,
      playerAnswer: playerAnswers[role] ?? null,
      ...(Number.isFinite(responseTimeMs) ? { responseTimeMs } : {}),
    };
  });
}

function visibleMatchHistory(history, canReviewQuestions) {
  return history.map(match => {
    const { questions, ...summary } = match;
    return canReviewQuestions && Array.isArray(questions) ? { ...summary, questions } : summary;
  });
}

module.exports = {
  createQuestionHistoryEntry,
  recordPlayerAnswer,
  questionsForPlayer,
  visibleMatchHistory,
};
