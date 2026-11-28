"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const {
  createCollisionTimeVariant,
  createFreeFallComparisonVariant,
  createTopAccelerationVariant,
} = require("../kinematics-variants");

const numericBuilder = (index, q, answer, distractors, unit) => ({
  index,
  q,
  answer,
  distractors,
  unit,
});

function choiceBuilder(index, q, correct, distractors) {
  const choices = [correct, ...distractors];
  return { index, q, choices, answer: choices.indexOf(correct) };
}

test("collision variants calculate a changing midair collision time", () => {
  const selections = [12, 0.5, 15, 1, 18, 1.5, 20, 2];
  const randChoice = values => {
    const selected = selections.shift();
    assert.ok(values.includes(selected));
    return selected;
  };
  const questions = Array.from({ length: 4 }, () =>
    createCollisionTimeVariant(randChoice, numericBuilder));

  assert.equal(new Set(questions.map(question => question.q)).size, 4);
  for (const question of questions) {
    const [, height, speed] = question.q.match(/height of ([\d.]+) m.*ground at ([\d.]+) m\/s/);
    assert.equal(question.answer, Number(height) / Number(speed));
    assert.ok(question.answer > 0);
    assert.match(question.q, /collide in midair/);
    assert.equal(question.index, 1);
    assert.equal(question.unit, "s");
  }
});

test("top-of-path acceleration varies with the stated gravity", () => {
  const variants = [9.8, 10].map(gravity =>
    createTopAccelerationVariant(() => 12, values => values.includes(gravity) ? gravity : values[0], numericBuilder));

  assert.deepEqual(variants.map(question => question.answer), [-9.8, -10]);
  assert.ok(variants.every(question => question.q.includes("upward as positive")));
  assert.ok(variants.every(question => question.index === 25));
});

test("free-fall comparisons vary the correct outcome based on height, not mass", () => {
  const cases = [
    { heights: [10, 30], correct: "Object A lands first" },
    { heights: [30, 10], correct: "Object B lands first" },
    { heights: [20, 20], correct: "They land at the same time" },
  ];

  for (const { heights, correct } of cases) {
    let heightIndex = 0;
    let massIndex = 0;
    const masses = [3, 8];
    const question = createFreeFallComparisonVariant(
      () => masses[massIndex++],
      () => heights[heightIndex++],
      choiceBuilder,
    );

    assert.equal(question.choices[question.answer], correct);
    assert.equal(question.index, 46);
    assert.match(question.q, /Ignoring air resistance/);
  }
});
