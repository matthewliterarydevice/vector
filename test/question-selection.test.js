"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const bank = require("../questions.json");
const { createQuestionSelector, questionKey } = require("../question-selection");
const { attachTemplates } = require("../template-engine");

const modeLevels = { casual: ["e", "h"], ranked: ["h", "a"] };
const identityShuffle = items => items;

function selectorFor(questionBank, mcVariants = {}, frqVariants = {}) {
  return createQuestionSelector({
    bank: questionBank,
    modeLevels,
    mcVariants,
    frqVariants,
    shuffle: identityShuffle,
  });
}

test("each subject and mode starts with five distinct questions", () => {
  const selector = selectorFor(bank);
  for (const unit of Object.keys(bank.units)) {
    for (const mode of Object.keys(modeLevels)) {
      const questions = selector.pick(unit, mode);
      assert.equal(questions.length, 5);
      assert.equal(new Set(questions.map(questionKey)).size, 5);
      assert.equal(questions.filter(question => question.t === "m").length, 3);
      assert.equal(questions.filter(question => question.t === "f").length, 2);
    }
  }
});

test("each subject and mode has a distinct tiebreaker question", () => {
  const questionBank = structuredClone(bank);
  const mcVariants = {};
  const frqVariants = {};
  attachTemplates({ bank: questionBank, mcVariants, frqVariants });
  const selector = selectorFor(questionBank, mcVariants, frqVariants);
  for (const unit of Object.keys(questionBank.units)) {
    for (const mode of Object.keys(modeLevels)) {
      const questions = selector.pick(unit, mode);
      const tiebreaker = selector.pickTiebreaker(unit, mode, questions);

      assert.ok(tiebreaker, `${unit} in ${mode} mode should have a tiebreaker`);
      assert.equal(new Set([...questions, tiebreaker].map(questionKey)).size, 6);
    }
  }
});

test("one dynamic template cannot collapse selected questions into duplicates", () => {
  const syntheticBank = {
    mc: [{ unit: "K", diff: "e" }, { unit: "K", diff: "h" }, { unit: "K", diff: "e" }],
    frq: [{ unit: "K", diff: "e" }, { unit: "K", diff: "h" }],
  };
  const selector = selectorFor(syntheticBank, { 0: true }, { 0: true });

  const questions = selector.pick("K", "casual");

  assert.equal(new Set(questions.map(questionKey)).size, 5);
  assert.deepEqual(
    questions.map(questionKey).sort(),
    ["m:0", "m:1", "m:2", "f:0", "f:1"].sort(),
  );
});

test("selection includes static questions when randomized templates are available", () => {
  const syntheticBank = {
    mc: Array.from({ length: 4 }, () => ({ unit: "K", diff: "e" })),
    frq: Array.from({ length: 4 }, () => ({ unit: "K", diff: "e" })),
  };
  const selector = selectorFor(syntheticBank, { 2: true, 3: true }, { 2: true });

  const questions = selector.pick("K", "casual");

  assert.deepEqual(questions.map(questionKey), ["m:2", "m:3", "m:0", "f:2", "f:0"]);
});

test("selection favors the lower difficulty tier when both tiers are available", () => {
  const syntheticBank = {
    mc: [
      { unit: "K", diff: "e" },
      { unit: "K", diff: "e" },
      { unit: "K", diff: "e" },
      { unit: "K", diff: "h" },
    ],
    frq: [
      { unit: "K", diff: "e" },
      { unit: "K", diff: "h" },
    ],
  };
  const selector = selectorFor(syntheticBank);

  const questions = selector.pick("K", "casual");

  assert.deepEqual(questions.slice(0, 3).map(question => syntheticBank.mc[question.i].diff), ["e", "e", "e"]);
  assert.equal(syntheticBank.frq[questions[3].i].diff, "e");
  assert.equal(syntheticBank.frq[questions[4].i].diff, "h");
});

test("a larger dynamic Kinematics pool does not force the runner question into every match", () => {
  let multipleChoiceShuffle = 0;
  const shuffle = items => {
    if (items[0]?.t !== "m") return items;
    const offset = (multipleChoiceShuffle++ * 2) % items.length;
    return [...items.slice(offset), ...items.slice(0, offset)];
  };
  const selector = createQuestionSelector({
    bank,
    modeLevels,
    mcVariants: { 0: true, 1: true, 25: true, 26: true, 46: true, 48: true },
    frqVariants: {},
    shuffle,
  });

  const firstMatch = selector.pick("K", "casual");
  const secondMatch = selector.pick("K", "casual");

  assert.ok(firstMatch.some(question => question.t === "m" && question.i === 0));
  assert.ok(!secondMatch.some(question => question.t === "m" && question.i === 0));
});
