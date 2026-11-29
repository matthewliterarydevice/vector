"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { aggregateTopicPerformance } = require("../topic-performance");

test("aggregates submitted MC and numeric answers by recognized sub-subject", () => {
  const history = [{
    questions: [
      { topic: "K-motion", t: "m", playerAnswer: 1, correctAnswer: 1 },
      { topic: "K-motion", t: "m", playerAnswer: 0, correctAnswer: 1 },
      { topic: "K-freefall", t: "f", playerAnswer: 9.81, correctAnswer: 9.8, tolerance: 0.01 },
      { topic: "K-freefall", t: "f", playerAnswer: null, correctAnswer: 9.8, tolerance: 0.01 },
      { topic: "unknown-topic", t: "m", playerAnswer: 0, correctAnswer: 0 },
    ],
  }];

  const performance = aggregateTopicPerformance(history);
  assert.deepEqual(performance.find(topic => topic.id === "K-motion"), {
    id: "K-motion",
    label: "1D motion & graphs",
    correct: 1,
    attempted: 2,
    accuracy: 0.5,
  });
  assert.deepEqual(performance.find(topic => topic.id === "K-freefall"), {
    id: "K-freefall",
    label: "Free fall & vertical motion",
    correct: 1,
    attempted: 1,
    accuracy: 1,
  });
  assert.equal(performance.find(topic => topic.id === "K-projectile").accuracy, null);
});

test("ignores legacy questions without topic metadata and unanswered questions", () => {
  const performance = aggregateTopicPerformance([
    { questions: [{ t: "m", playerAnswer: 0, correctAnswer: 0 }] },
    { questions: [{ topic: "K-relative", t: "f", playerAnswer: null, correctAnswer: 0 }] },
  ]);

  assert.equal(performance.every(topic => topic.attempted === 0), true);
});
