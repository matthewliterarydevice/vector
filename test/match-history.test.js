"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const {
  createQuestionHistoryEntry,
  formatMatchScore,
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
  const diagram = { type: "vector-addition", description: "Vector components" };
  const withDiagram = createQuestionHistoryEntry(
    { t: "m" },
    { q: "Vector prompt", choices: ["A", "B"], answer: 0, diff: "e", diagram },
  );

  assert.deepEqual(mc.choices, ["A", "B"]);
  assert.equal(mc.topic, "K-motion");
  assert.equal(frq.unit, "m/s²");
  assert.equal(frq.tolerance, 0.05);
  assert.deepEqual(questionsForPlayer([withDiagram], "host")[0].diagram, diagram);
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

test("practice history reports a score out of the round total", () => {
  assert.equal(formatMatchScore({
    mode: "practice",
    score: 3,
    opponentScore: null,
    total: 5,
  }), "3/5");
  assert.equal(formatMatchScore({
    mode: "practice",
    score: 2,
    opponentScore: 5,
  }), "2/5");
  assert.equal(formatMatchScore({
    mode: "casual",
    score: 3,
    opponentScore: 2,
  }), "3 - 2");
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

test("includeOpponentSplits reports opponent timing and correctness without exposing their raw answer", () => {
  const mc = createQuestionHistoryEntry(
    { t: "m", topic: "K-motion" },
    { q: "MC", choices: ["Wrong", "Right"], answer: 1, diff: "e" },
  );
  recordPlayerAnswer(mc, "host", 1, 6400);
  recordPlayerAnswer(mc, "guest", 0, 4100);

  const frq = createQuestionHistoryEntry(
    { t: "f", topic: "K-freefall" },
    { q: "FRQ", answer: 9.8, tolerance: 0.02, unitLabel: "m/s²", diff: "m" },
  );
  recordPlayerAnswer(frq, "host", 9.8, 11200);
  recordPlayerAnswer(frq, "guest", 9.75, 8300);

  const timeout = createQuestionHistoryEntry(
    { t: "m", topic: "K-projectile" },
    { q: "Timeout", choices: ["A", "B"], answer: 0, diff: "h" },
  );
  recordPlayerAnswer(timeout, "host", 0, 5000);

  const hostView = questionsForPlayer([mc, frq, timeout], "host", { includeOpponentSplits: true });
  assert.deepEqual(hostView[0].opponentSplit, { answered: true, correct: false, responseTimeMs: 4100 });
  assert.deepEqual(hostView[1].opponentSplit, { answered: true, correct: true, responseTimeMs: 8300 });
  assert.deepEqual(hostView[2].opponentSplit, { answered: false, correct: false, responseTimeMs: null });
  assert.equal(hostView[0].playerAnswers, undefined);
});
