"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createRng, seededRandom, instantiate, fromParams, attachTemplates } = require("../template-engine");
const templates = require("../templates");
const { createQuestionSelector } = require("../question-selection");

const SAMPLES = 400;
const freshBank = () => JSON.parse(JSON.stringify(require("../questions.json")));

test("every template validates and has a unique id", () => {
  const bank = freshBank();
  assert.doesNotThrow(() => attachTemplates({ bank, mcVariants: {}, frqVariants: {} }));
  const ids = templates.list.map(t => t.id);
  assert.equal(new Set(ids).size, ids.length);
});

test("every template's example parameters build a valid question", () => {
  for (const t of templates.list) {
    if (!t.example) continue;
    const g = fromParams(t, t.example);
    assert.ok(g, `${t.id}: example parameters were rejected by ok()/build()`);
  }
});

test("kinematics vector and relative-motion templates calculate signed results correctly", () => {
  const examples = [
    { id: "K-vector-add-perpendicular", expectedAnswer: 5, expectedChoice: "5 m" },
    { id: "K-vector-component-sum", expectedAnswer: 11, expectedChoice: "11 m" },
    { id: "K-vector-add-components", expectedAnswer: 13 },
    { id: "K-relative-velocity", expectedAnswer: 12 },
    { id: "K-relative-velocity-signed", expectedAnswer: 28, expectedChoice: "28 m/s" },
    { id: "K-relative-velocity-current", expectedAnswer: 10 },
    { id: "K-relative-acceleration", expectedAnswer: -5 },
    { id: "K-relative-acceleration-components", expectedAnswer: 6 },
  ];
  for (const { id, expectedAnswer, expectedChoice } of examples) {
    const template = templates.list.find(item => item.id === id);
    assert.ok(template, `Missing template ${id}`);
    const question = fromParams(template, template.example);
    if (template.type === "mc") {
      assert.equal(question.choices[question.answer], expectedChoice, id);
    } else {
      assert.equal(question.answer, expectedAnswer, id);
    }
  }
});

test("random instances are always valid, feasible and cheap to generate", () => {
  for (const t of templates.list) {
    const rng = createRng(seededRandom(12345));
    let attempts = 0;
    for (let i = 0; i < SAMPLES; i++) {
      const g = instantiate(t, rng);
      attempts += g.attempts;
      assert.doesNotMatch(g.q, /NaN|undefined|Infinity/, `${t.id}: bad text "${g.q}"`);
      if (t.type === "mc") {
        assert.equal(g.choices.length, 4, `${t.id}: needs 4 choices`);
        assert.equal(new Set(g.choices).size, 4, `${t.id}: duplicate choices ${g.choices}`);
        assert.ok(g.answer >= 0 && g.answer < 4, `${t.id}: bad answer index`);
        g.choices.forEach(c => assert.doesNotMatch(c, /NaN|undefined|Infinity/, `${t.id}: bad choice ${c}`));
      } else {
        assert.ok(Number.isFinite(g.answer) && g.answer !== 0, `${t.id}: bad answer ${g.answer}`);
      }
    }
    assert.ok(attempts / SAMPLES < 25, `${t.id}: ok()/gen reject too often (${(attempts / SAMPLES).toFixed(1)} tries per question); loosen it`);
  }
});

test("question text uses the right a/an before numbers", () => {
  for (const t of templates.list) {
    const rng = createRng(seededRandom(5));
    for (let i = 0; i < 200; i++) {
      const g = instantiate(t, rng);
      assert.doesNotMatch(g.q, /\b[Aa] (?:8\d*(?:\.\d+)?|11(?:\.\d+)?|18(?:\.\d+)?)(?!\d)/, `${t.id}: wrong article in "${g.q}"`);
    }
  }
});

test("templates with a gen really randomize", () => {
  for (const t of templates.list.filter(t => t.gen)) {
    const rng = createRng(seededRandom(99));
    const seen = new Set();
    for (let i = 0; i < 60; i++) seen.add(instantiate(t, rng).q);
    assert.ok(seen.size >= 2, `${t.id}: 60 samples produced only one question text`);
  }
});

test("after attaching, every question is dynamic and templates reach matches", () => {
  const bank = freshBank(), mcVariants = {}, frqVariants = {};
  attachTemplates({ bank, mcVariants, frqVariants });
  bank.mc.forEach((_, i) => assert.equal(typeof mcVariants[i], "function", `mc ${i} has no variant`));
  bank.frq.forEach((_, i) => assert.equal(typeof frqVariants[i], "function", `frq ${i} has no variant`));

  const modeLevels = { casual: ["e", "h"], ranked: ["h", "a"] };
  const { pick } = createQuestionSelector({ bank, modeLevels, mcVariants, frqVariants, shuffle: list => createRng().shuffle(list) });
  for (const unit of Object.keys(bank.units)) {
    for (const mode of ["casual", "ranked"]) {
      let templated = 0;
      for (let i = 0; i < 60; i++) {
        const items = pick(unit, mode);
        assert.equal(new Set(items.map(it => `${it.t}:${it.i}`)).size, items.length, `${unit}/${mode}: repeated question in one match`);
        templated += items.filter(it => (it.t === "m" ? bank.mc : bank.frq)[it.i].template).length;
      }
      assert.ok(templated > 0, `${unit}/${mode}: no template question was ever picked`);
    }
  }
});
