import assert from "node:assert/strict";
import test from "node:test";
import { describeQuestionProcess } from "../public/question-process.js";

test("question review processes are presented as ordered calculation steps", () => {
  const process = describeQuestionProcess({
    prompt: "Calculate the area under the velocity-time graph to find displacement.",
    t: "f",
    topic: "K-motion",
    correctAnswer: 12,
    unit: "m",
  });

  assert.equal(Array.isArray(process.steps), true);
  assert.equal(process.steps.length, 3);
  assert.match(process.steps.at(-1), /12 m/);
});
