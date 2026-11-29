"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const {
  createQuestionHistoryEntry,
  recordPlayerAnswer,
  questionsForPlayer,
  visibleMatchHistory,
} = require("../match-history");

test("question history captures generated prompts, choices, and answers", () => {
  const mc = createQuestionHistoryEntry(
    { t: "m", topic: "K-motion" },
    { q: "Generated prompt", choices: ["A", "B"], answer: 1, diff: "h" },
  );
  const frq = createQuestionHistoryEntry(
    { t: "f" },
    { q: "Numeric prompt", answer: 9.8, diff: "a", unitLabel: "m/s²", tolerance: 0.05 },
  );

  assert.deepEqual(mc.choices, ["A", "B"]);
  assert.equal(mc.topic, "K-motion");
  assert.equal(frq.unit, "m/s²");
  assert.equal(frq.tolerance, 0.05);
});

test("each player's review contains only their submitted answer", () => {
  const question = createQuestionHistoryEntry(
    { t: "m" },
    { q: "Prompt", choices: ["A", "B"], answer: 1, diff: "e" },
  );
  recordPlayerAnswer(question, "host", 0);
  recordPlayerAnswer(question, "guest", 1);

  assert.deepEqual(questionsForPlayer([question], "host")[0], {
    t: "m",
    prompt: "Prompt",
    choices: ["A", "B"],
    unit: "",
    difficulty: "e",
    correctAnswer: 1,
    playerAnswer: 0,
  });
  assert.equal(questionsForPlayer([question], "guest")[0].playerAnswer, 1);
});

test("public profile history omits question reviews", () => {
  const history = [{ result: "win", questions: [{ prompt: "Private review" }] }];

  assert.deepEqual(visibleMatchHistory(history, false), [{ result: "win" }]);
  assert.deepEqual(visibleMatchHistory(history, true), history);
});

test("invalid answers are not persisted in the question review", () => {
  const question = createQuestionHistoryEntry(
    { t: "m" },
    { q: "Prompt", choices: ["A", "B"], answer: 1, diff: "e" },
  );
  recordPlayerAnswer(question, "host", 99);

  assert.equal(questionsForPlayer([question], "host")[0].playerAnswer, null);
});

test("question reviews capture only each player's response time", () => {
  const question = createQuestionHistoryEntry(
    { t: "m" },
    { q: "Prompt", choices: ["A", "B"], answer: 1, diff: "e" },
  );
  recordPlayerAnswer(question, "host", 0, 1234);
  recordPlayerAnswer(question, "guest", 1, 5678);

  assert.equal(questionsForPlayer([question], "host")[0].responseTimeMs, 1234);
  assert.equal(questionsForPlayer([question], "guest")[0].responseTimeMs, 5678);
  assert.equal(questionsForPlayer([question], "host")[0].playerResponseTimesMs, undefined);
});

test("unanswered question reviews still include the correct answer", () => {
  const question = createQuestionHistoryEntry(
    { t: "m" },
    { q: "Prompt", choices: ["A", "B"], answer: 1, diff: "e" },
  );

  assert.equal(questionsForPlayer([question], "host")[0].correctAnswer, 1);
  assert.equal(questionsForPlayer([question], "host")[0].playerAnswer, null);
});
