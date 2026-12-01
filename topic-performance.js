"use strict";

const { TOPICS_BY_UNIT, TOPIC_BY_ID } = require("./question-topics");

function aggregateTopicPerformance(history) {
  const performance = new Map(
    Object.values(TOPICS_BY_UNIT).flat().map(topic => [topic.id, {
      ...topic,
      correct: 0,
      attempted: 0,
    }]),
  );

  for (const match of Array.isArray(history) ? history : []) {
    for (const question of Array.isArray(match.questions) ? match.questions : []) {
      const topic = TOPIC_BY_ID.get(question.topic);
      if (!topic || question.playerAnswer == null) continue;

      const isCorrect = question.t === "m"
        ? question.playerAnswer === question.correctAnswer
        : typeof question.playerAnswer === "number" &&
          Math.abs(question.playerAnswer - question.correctAnswer) <=
            (question.tolerance || 0) * Math.abs(question.correctAnswer);
      const result = performance.get(topic.id);
      result.attempted++;
      if (isCorrect) result.correct++;
    }
  }

  return [...performance.values()].map(result => ({
    ...result,
    accuracy: result.attempted ? result.correct / result.attempted : null,
  }));
}

function selectWeakestTopics(performance, { unit = null, allowedUnits = null, maxTopics = 2 } = {}) {
  const items = Array.isArray(performance) ? performance : [];
  const allowedSet = allowedUnits ? new Set(allowedUnits) : null;
  const byUnit = new Map();

  for (const topic of items) {
    if (!topic?.id || typeof topic.id !== "string") continue;
    const topicUnit = topic.id.split("-")[0];
    if (unit && topicUnit !== unit) continue;
    if (allowedSet && !allowedSet.has(topicUnit)) continue;
    if (!byUnit.has(topicUnit)) byUnit.set(topicUnit, []);
    byUnit.get(topicUnit).push(topic);
  }

  const unitSummaries = [...byUnit.entries()]
    .map(([unitKey, topics]) => {
      const attemptedTopics = topics.filter(topic => (topic.attempted || 0) > 0);
      if (!attemptedTopics.length) return null;
      const totalAttempted = attemptedTopics.reduce((sum, topic) => sum + topic.attempted, 0);
      const totalCorrect = attemptedTopics.reduce((sum, topic) => sum + topic.correct, 0);
      const minAccuracy = Math.min(...attemptedTopics.map(topic => topic.accuracy));
      return {
        unit: unitKey,
        topics,
        attemptedTopics,
        totalAttempted,
        overallAccuracy: totalAttempted ? totalCorrect / totalAttempted : 1,
        minAccuracy,
      };
    })
    .filter(Boolean);

  if (!unitSummaries.length) return null;

  unitSummaries.sort((left, right) => {
    if (left.minAccuracy !== right.minAccuracy) return left.minAccuracy - right.minAccuracy;
    if (left.overallAccuracy !== right.overallAccuracy) return left.overallAccuracy - right.overallAccuracy;
    return right.totalAttempted - left.totalAttempted;
  });

  const chosen = unitSummaries[0];
  const imperfect = chosen.attemptedTopics
    .filter(topic => topic.accuracy < 1)
    .sort((left, right) => {
      if (left.accuracy !== right.accuracy) return left.accuracy - right.accuracy;
      const leftMisses = left.attempted - left.correct;
      const rightMisses = right.attempted - right.correct;
      if (leftMisses !== rightMisses) return rightMisses - leftMisses;
      return right.attempted - left.attempted;
    });

  if (imperfect.length) {
    return { unit: chosen.unit, topics: imperfect.slice(0, maxTopics) };
  }

  const unattempted = chosen.topics.filter(topic => (topic.attempted || 0) === 0);
  if (unattempted.length) {
    return { unit: chosen.unit, topics: unattempted.slice(0, maxTopics) };
  }

  const leastTried = [...chosen.attemptedTopics].sort((left, right) => left.attempted - right.attempted);
  return { unit: chosen.unit, topics: leastTried.slice(0, 1) };
}

module.exports = { aggregateTopicPerformance, selectWeakestTopics };
