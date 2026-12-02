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
  if (question.diagram !== undefined) entry.diagram = question.diagram;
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

function isQuestionAnswerCorrect(entry, value) {
  if (value === null || value === undefined) return false;
  if (entry.t === "m") return value === entry.correctAnswer;
  return typeof value === "number" && Number.isFinite(value) &&
    Math.abs(value - entry.correctAnswer) <= (entry.tolerance || 0) * Math.abs(entry.correctAnswer);
}

function questionsForPlayer(entries, role, options = {}) {
  const includeOpponentSplits = Boolean(options.includeOpponentSplits);
  const otherRole = role === "host" ? "guest" : "host";
  return entries.map(entry => {
    const { playerAnswers, playerResponseTimesMs, ...question } = entry;
    const responseTimeMs = playerResponseTimesMs?.[role];
    const result = {
      ...question,
      playerAnswer: playerAnswers[role] ?? null,
      ...(Number.isFinite(responseTimeMs) ? { responseTimeMs } : {}),
    };
    if (includeOpponentSplits) {
      const oppValue = playerAnswers?.[otherRole] ?? null;
      const oppTime = playerResponseTimesMs?.[otherRole];
      result.opponentSplit = {
        answered: oppValue !== null,
        correct: isQuestionAnswerCorrect(entry, oppValue),
        responseTimeMs: Number.isFinite(oppTime) ? oppTime : null,
      };
    }
    return result;
  });
}

function visibleMatchHistory(history, canReviewQuestions) {
  return history.map(match => {
    const { questions, watchId, ...summary } = match;
    if (!canReviewQuestions) return summary;
    return {
      ...summary,
      ...(watchId ? { watchId } : {}),
      ...(Array.isArray(questions) ? { questions } : {}),
    };
  });
}

function formatMatchScore(match) {
  if (match.mode === "practice") {
    const total = Number.isSafeInteger(match.total) && match.total > 0
      ? match.total
      : Number.isSafeInteger(match.opponentScore) && match.opponentScore > 0
        ? match.opponentScore
        : Array.isArray(match.questions) && match.questions.length > 0
          ? match.questions.length
          : null;
    return total === null ? String(match.score) : `${match.score}/${total}`;
  }
  return `${match.score} - ${match.opponentScore}`;
}

module.exports = {
  createQuestionHistoryEntry,
  formatMatchScore,
  isQuestionAnswerCorrect,
  recordPlayerAnswer,
  questionsForPlayer,
  visibleMatchHistory,
};
