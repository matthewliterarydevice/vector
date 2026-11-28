"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const bank = require("../questions.json");
const { createProjectileRangeVariant } = require("../projectile-variant");

const source = bank.mc.find(question => question.q.startsWith("Projectiles launched at 30° and 60°"));
const reverse = items => [...items].reverse();
const chooseOutcome = outcome => values => values.includes(outcome) ? outcome : values.at(-1);

test("projectile range variants randomize values and their correct answers", () => {
  const variants = ["A", "B", "equal"].map(outcome =>
    createProjectileRangeVariant(source, chooseOutcome(outcome), reverse));
  const correctAnswers = variants.map(question => question.choices[question.answer]);

  assert.equal(new Set(variants.map(question => question.q)).size, 3);
  assert.equal(new Set(correctAnswers).size, 3);

  for (const question of variants) {
    assert.equal(question.choices.length, 4);
    assert.equal(new Set(question.choices).size, 4);
    const [, speedA, angleA, speedB, angleB] = question.q.match(
      /Projectile A is launched at (\d+) m\/s at (\d+)°.*Projectile B is launched at (\d+) m\/s at (\d+)°/,
    );
    const rangeA = Number(speedA) ** 2 * Math.sin(2 * Number(angleA) * Math.PI / 180);
    const rangeB = Number(speedB) ** 2 * Math.sin(2 * Number(angleB) * Math.PI / 180);
    const expected = Math.abs(rangeA - rangeB) < 1e-9
      ? "They have equal ranges"
      : rangeA > rangeB
        ? "Projectile A has a longer range"
        : "Projectile B has a longer range";

    assert.equal(question.choices[question.answer], expected);
  }
});
