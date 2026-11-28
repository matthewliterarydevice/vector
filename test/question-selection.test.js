"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const bank = require("../questions.json");
const { createQuestionSelector, questionKey } = require("../question-selection");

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

test("each subject and mode starts with four distinct questions", () => {
  const selector = selectorFor(bank);
  for (const unit of Object.keys(bank.units)) {
    for (const mode of Object.keys(modeLevels)) {
      const questions = selector.pick(unit, mode);
      assert.equal(questions.length, 4);
      assert.equal(new Set(questions.map(questionKey)).size, 4);
      assert.equal(questions.filter(question => question.t === "m").length, 2);
      assert.equal(questions.filter(question => question.t === "f").length, 2);
    }
  }
});

test("one dynamic template cannot collapse a pair into duplicates", () => {
  const syntheticBank = {
    mc: [{ unit: "K", diff: "e" }, { unit: "K", diff: "h" }],
    frq: [{ unit: "K", diff: "e" }, { unit: "K", diff: "h" }],
  };
  const selector = selectorFor(syntheticBank, { 0: true }, { 0: true });

  const questions = selector.pick("K", "casual");

  assert.equal(new Set(questions.map(questionKey)).size, 4);
  assert.deepEqual(questions.map(questionKey), ["m:0", "m:1", "f:0", "f:1"]);
});

test("selection includes static questions when randomized templates are available", () => {
  const syntheticBank = {
    mc: Array.from({ length: 4 }, () => ({ unit: "K", diff: "e" })),
    frq: Array.from({ length: 4 }, () => ({ unit: "K", diff: "e" })),
  };
  const selector = selectorFor(syntheticBank, { 2: true, 3: true }, { 2: true, 3: true });

  const questions = selector.pick("K", "casual");
  const used = new Set(questions.map(questionKey));
  const tiebreaker = selector.pickTiebreaker("K", "casual", used);

  assert.deepEqual(questions.map(questionKey), ["m:2", "m:0", "f:2", "f:0"]);
  assert.deepEqual(tiebreaker, { t: "m", i: 1 });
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

test("tiebreakers exclude every question already used and stop when exhausted", () => {
  const syntheticBank = {
    mc: Array.from({ length: 3 }, () => ({ unit: "K", diff: "e" })),
    frq: Array.from({ length: 3 }, () => ({ unit: "K", diff: "e" })),
  };
  const selector = selectorFor(syntheticBank);
  const questions = selector.pick("K", "casual");
  const used = new Set(questions.map(questionKey));
  const tie1 = selector.pickTiebreaker("K", "casual", used);
  used.add(questionKey(tie1));
  const tie2 = selector.pickTiebreaker("K", "casual", used);
  used.add(questionKey(tie2));

  assert.equal(used.size, 6);
  assert.equal(selector.pickTiebreaker("K", "casual", used), null);
});
