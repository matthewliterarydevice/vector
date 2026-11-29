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

module.exports = { aggregateTopicPerformance };
