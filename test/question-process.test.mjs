import assert from "node:assert/strict";
import test from "node:test";
import { describeQuestionProcess, getFormulasForQuestion } from "../public/question-process.js";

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

test("Force subtopic formula sheets separate Newton's laws from friction and inclines", () => {
  const newtonFormulas = getFormulasForQuestion("F-forces");
  const frictionFormulas = getFormulasForQuestion("F-friction-inclines");

  assert.equal(newtonFormulas.label, "Newton's laws");
  assert.ok(newtonFormulas.formulas.includes("ΣF = ma"));
  assert.ok(!newtonFormulas.formulas.includes("f_k = μ_k F_N"));
  assert.equal(frictionFormulas.label, "Friction & inclines");
  assert.ok(frictionFormulas.formulas.includes("f_k = μ_k F_N"));
  assert.ok(frictionFormulas.formulas.includes("F_∥ = mg sin θ"));
});
