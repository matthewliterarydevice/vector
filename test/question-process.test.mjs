import assert from "node:assert/strict";
import test from "node:test";
import { describeQuestionProcess, getFormulasForQuestion } from "../public/question-process.js";

test("question review processes are presented as ordered calculation steps", () => {
  const process = describeQuestionProcess({
    prompt: "Solve for the requested quantity using the information provided.",
    t: "f",
    topic: "unknown-topic",
    correctAnswer: 12,
    unit: "m",
  });

  assert.equal(Array.isArray(process.steps), true);
  assert.equal(process.steps.length, 3);
  assert.match(process.steps[0], /known values with their units/);
  assert.match(process.steps[1], /Rearrange it so the target is alone/);
  assert.match(process.steps.at(-1), /12 m/);
});

test("relative-motion questions show the matching calculation process", () => {
  const carsMeet = describeQuestionProcess({
    prompt: "Two motorcycles start 1000 m apart on a straight road and drive toward each other at 30 m/s and 20 m/s. How long until they meet?",
    t: "f",
    topic: "K-relative",
    correctAnswer: 20,
    unit: "s",
  });
  assert.equal(carsMeet.formula, "v_closing = v₁ + v₂,   t_meet = separation / v_closing");
  assert.match(carsMeet.steps[0], /add their speeds/);
  assert.match(carsMeet.steps.at(-1), /20 s/);

  const delayedCatchUp = describeQuestionProcess({
    prompt: "A jogger passes a marker moving east at 4 m/s. 6 s later, a scooter rider passes the same marker moving east at 7 m/s. How long after the cyclist passes the marker will it catch the runner?",
    t: "f",
    topic: "K-relative",
    correctAnswer: 8,
    unit: "s",
  });
  assert.equal(delayedCatchUp.formula, "gap = v_first Δt,   t_catch = gap / (v_second − v_first)");

  const closestApproach = describeQuestionProcess({
    prompt: "Assuming constant velocities, how long from now until their separation is smallest?",
    t: "f",
    topic: "K-relative",
    correctAnswer: 2,
    unit: "s",
  });
  assert.equal(closestApproach.formula, "t_closest = −(r_rel · v_rel) / |v_rel|²");

  const relativeProjectiles = describeQuestionProcess({
    prompt: "Two golf balls are launched simultaneously from the same point on level ground with the same speed at different angles. What is the direction of the relative velocity vector of projectile 1 with respect to projectile 2 while both are in the air?",
    t: "m",
    topic: "K-relative",
    choices: ["Constant in both magnitude and direction"],
    correctAnswer: 0,
  });
  assert.match(relativeProjectiles.formula, /a_rel = 0/);

  const relativeAcceleration = describeQuestionProcess({
    prompt: "What is the magnitude of A's velocity relative to B after 2 s? A accelerates east and B accelerates west.",
    t: "f",
    topic: "K-relative",
    correctAnswer: 5,
    unit: "m/s",
  });
  assert.equal(relativeAcceleration.formula, "v_rel(t) = v_rel(0) + a_rel t,   a_rel = a_A − a_B");
});

test("vertical launch from a moving elevator explains both velocity addition and rise", () => {
  const process = describeQuestionProcess({
    prompt: "An elevator is moving upward at 3 m/s when it is 4 m above the ground. A stone is thrown straight up from the elevator at 15 m/s relative to it. Ignoring air resistance (g = 10 m/s²), what maximum height above the ground does the stone reach?",
    t: "f",
    topic: "K-freefall",
    correctAnswer: 20.2,
    unit: "m",
  });

  assert.match(process.formula, /v₀,ground = v₀,elevator \+ v_elevator,ground/);
  assert.match(process.steps[0], /Add the stone's velocity relative to the elevator/);
  assert.match(process.steps[2], /20.2 m/);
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
