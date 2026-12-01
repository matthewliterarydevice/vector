"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { aggregateTopicPerformance, selectWeakestTopics } = require("../topic-performance");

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
  assert.equal(selectWeakestTopics(performance), null);
});

test("selectWeakestTopics chooses the lowest-accuracy unit and weakest subtopics", () => {
  const performance = aggregateTopicPerformance([{
    questions: [
      { topic: "K-motion", t: "m", playerAnswer: 1, correctAnswer: 1 },
      { topic: "K-motion", t: "m", playerAnswer: 0, correctAnswer: 1 },
      { topic: "F-forces", t: "m", playerAnswer: 0, correctAnswer: 1 },
      { topic: "F-forces", t: "m", playerAnswer: 0, correctAnswer: 1 },
      { topic: "F-systems", t: "m", playerAnswer: 1, correctAnswer: 1 },
    ],
  }]);

  const crossUnit = selectWeakestTopics(performance);
  assert.equal(crossUnit.unit, "F");
  assert.deepEqual(crossUnit.topics.map(t => t.id), ["F-forces"]);

  const kinematicsOnly = selectWeakestTopics(performance, { unit: "K" });
  assert.equal(kinematicsOnly.unit, "K");
  assert.deepEqual(kinematicsOnly.topics.map(t => t.id), ["K-motion"]);
});

test("selectWeakestTopics falls back to untried or least-tried topics when all attempted are 100%", () => {
  const performance = aggregateTopicPerformance([{
    questions: [
      { topic: "K-motion", t: "m", playerAnswer: 1, correctAnswer: 1 },
      { topic: "K-motion", t: "m", playerAnswer: 1, correctAnswer: 1 },
    ],
  }]);

  const pick = selectWeakestTopics(performance, { unit: "K", maxTopics: 2 });
  assert.equal(pick.unit, "K");
  assert.equal(pick.topics.length, 2);
  assert.equal(pick.topics.every(t => t.attempted === 0), true);
});
