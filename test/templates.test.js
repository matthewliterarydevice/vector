"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createRng, seededRandom, instantiate, fromParams, attachTemplates } = require("../template-engine");
const templates = require("../templates");
const { createQuestionSelector } = require("../question-selection");
const { TOPIC_BY_ID, TEMPLATE_TOPIC_BY_ID } = require("../question-topics");

const SAMPLES = 400;
const freshBank = () => JSON.parse(JSON.stringify(require("../questions.json")));
const normalizePrompt = prompt => prompt.replace(/\d[\d,]*(?:\.\d+)?/g, "#").replace(/\s+/g, " ").trim();
const normalizeChoice = choice => choice.replace(/\s+/g, " ").replace(/\s+([°%×])/g, "$1").trim();

test("every template validates and has a unique id", () => {
  const bank = freshBank();
  assert.doesNotThrow(() => attachTemplates({ bank, mcVariants: {}, frqVariants: {} }));
  const ids = templates.list.map(t => t.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(TEMPLATE_TOPIC_BY_ID.size, ids.length);
  for (const template of templates.list) {
    const topic = TEMPLATE_TOPIC_BY_ID.get(template.id);
    assert.ok(TOPIC_BY_ID.has(topic), `${template.id}: topic is missing`);
  }
});

test("every template's example parameters build a valid question", () => {
  for (const t of templates.list) {
    if (!t.example) continue;
    const g = fromParams(t, t.example);
    assert.ok(g, `${t.id}: example parameters were rejected by ok()/build()`);
  }
});

test("replaced static questions retain their original prompt and answer", () => {
  const bank = freshBank();
  const replacements = templates.list.filter(template => template.replaces !== undefined);
  assert.ok(replacements.length > (bank.mc.length + bank.frq.length) / 2);
  const replaced = new Set();
  for (const template of replacements) {
    assert.ok(template.example, `${template.id}: replacement needs original-value examples`);
    const key = `${template.type}:${template.replaces}`;
    assert.ok(!replaced.has(key), `${template.id}: source question is replaced more than once`);
    replaced.add(key);
    const source = (template.type === "mc" ? bank.mc : bank.frq)[template.replaces];
    assert.ok(source, `${template.id}: source question does not exist`);
    const generated = fromParams(template, template.example, createRng(seededRandom(1)));
    assert.ok(generated, `${template.id}: original values should build`);
    assert.equal(normalizePrompt(generated.q), normalizePrompt(source.q), `${template.id}: prompt changed meaning`);
    if (template.type === "mc") {
      assert.equal(normalizeChoice(generated.choices[generated.answer]), normalizeChoice(source.choices[source.answer]), `${template.id}: correct choice differs from source`);
    } else {
      const tolerance = Math.max(0.01, Math.abs(source.answer) * 0.001);
      assert.ok(Math.abs(generated.answer - source.answer) <= tolerance, `${template.id}: example answer differs from source`);
    }
  }
});

test("questions requiring intermediate results are rated hard", () => {
  const multiStepTemplateIds = [
    "K-cyclist",
    "F-crate-accel",
    "C-series-current",
    "O-spring-constant-from-hang",
    "P-speed-after-impulse",
    "W-wave-speed-frq",
    "E-work-at-angle",
    "E-lifting-power",
  ];
  for (const id of multiStepTemplateIds) {
    const template = templates.list.find(candidate => candidate.id === id);
    assert.ok(template, `${id}: template is missing`);
    assert.equal(template.diff, "h", `${id}: multi-step question should be Hard`);
  }

  const bank = freshBank().frq;
  for (const prompt of [
    "A 2 kg box is pushed horizontally with a 10 N force",
    "A 2 kg cart moving at 3 m/s collides with a stationary 1 kg cart",
  ]) {
    const question = bank.find(candidate => candidate.q.startsWith(prompt));
    assert.ok(question, `${prompt}: question is missing`);
    assert.equal(question.diff, "h", `${prompt}: multi-step question should be Hard`);
  }
});

test("riverboat and airplane component-addition scenarios are all Hard", () => {
  const expectedAnswers = {
    "K-river-direct-drift": 40,
    "K-river-direct-track-angle": 14.036243467926479,
    "K-river-straight-crossing-angle": 36.86989764584401,
    "K-river-compensated-cross-time": 30,
    "K-river-angled-drift": 37.5,
    "K-plane-wind-crosswind-track": 11.309932474020213,
    "K-plane-wind-crosswind-speed": 155.24174696260025,
    "K-plane-wind-corrected-heading": 11.536959032815489,
    "K-plane-wind-head-crosswind-track": 8.530765609948133,
    "K-plane-wind-oblique-resultant": 246.9817807045694,
  };
  const vectorTemplates = templates.list.filter(template => template.id.startsWith("K-river-") || template.id.startsWith("K-plane-wind-"));
  assert.equal(vectorTemplates.length, 10);
  assert.ok(vectorTemplates.every(template => TEMPLATE_TOPIC_BY_ID.get(template.id) === "K-relative"));
  for (const [id, expectedAnswer] of Object.entries(expectedAnswers)) {
    const template = vectorTemplates.find(candidate => candidate.id === id);
    assert.ok(template, `${id}: scenario is missing`);
    assert.equal(template.diff, "h", `${id}: scenario should be Hard`);
    const generated = fromParams(template, template.example);
    assert.ok(generated, `${id}: example parameters were rejected`);
    assert.ok(Math.abs(generated.answer - expectedAnswer) < 0.001, `${id}: incorrect component calculation`);
  }
});

test("equation-rearrangement questions cover the included physics units", () => {
  const expectedAnswers = {
    "K-solve-acceleration-from-displacement": 2,
    "F-solve-mass-from-friction-equation": 10,
    "E-solve-mass-from-kinetic-energy": 2,
    "P-solve-initial-velocity-from-impulse": 3,
    "R-solve-radius-from-centripetal-acceleration": 4,
    "R-solve-inertia-from-torque": 1.5,
    "O-solve-spring-constant-from-period": 50,
    "C-solve-resistance-from-power": 8,
    "W-solve-string-length-from-frequency": 0.8,
    "S-solve-charge-from-field": 2,
  };
  const derivationTemplates = templates.list.filter(template => template.id.includes("-solve-"));
  assert.equal(derivationTemplates.length, 10);
  for (const [id, expectedAnswer] of Object.entries(expectedAnswers)) {
    const template = derivationTemplates.find(candidate => candidate.id === id);
    assert.ok(template, `${id}: equation-rearrangement question is missing`);
    assert.equal(template.diff, "h", `${id}: equation-rearrangement question should be Hard`);
    const generated = fromParams(template, template.example);
    assert.ok(generated, `${id}: example parameters were rejected`);
    assert.ok(Math.abs(generated.answer - expectedAnswer) < 0.001, `${id}: incorrect rearranged answer`);
  }
});

test("turning-motion questions in Kinematics calculate average velocity and acceleration", () => {
  const expectedAnswers = {
    "K-average-velocity-turn": 3,
    "K-average-acceleration-turn": 3,
    "K-average-velocity-right-angle-turn": 5,
    "K-average-acceleration-changing-speed-turn": 1,
    "K-average-velocity-u-turn": 8,
    "K-average-velocity-right-angle-direction": 53.13010235415598,
    "K-average-acceleration-east-component-turn": -3,
    "K-average-acceleration-turn-direction": 135,
  };
  for (const [id, expectedAnswer] of Object.entries(expectedAnswers)) {
    const template = templates.list.find(candidate => candidate.id === id);
    assert.ok(template, `${id}: turning-motion question is missing`);
    assert.equal(template.unit, "K");
    assert.equal(template.diff, "h");
    assert.equal(TEMPLATE_TOPIC_BY_ID.get(id), "K-relative");
    const generated = fromParams(template, template.example);
    assert.ok(generated, `${id}: example parameters were rejected`);
    assert.ok(Math.abs(generated.answer - expectedAnswer) < 0.001, `${id}: incorrect average-vector calculation`);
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

  const modeLevels = { casual: ["e", "h"], ranked: ["e", "h"] };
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

test("every base template has a scenario-reworded sibling with a distinct prompt and identical answer", () => {
  assert.equal(templates.list.length, templates.baseList.length * 2);
  const byBaseId = new Map(templates.list.filter(t => t.baseId).map(t => [t.baseId, t]));
  for (const base of templates.baseList) {
    const alt = byBaseId.get(base.id);
    assert.ok(alt, `${base.id}: missing scenario-reworded sibling`);
    assert.equal(alt.unit, base.unit);
    assert.equal(alt.diff, base.diff);
    assert.equal(alt.type, base.type);
    const rngA = createRng(seededRandom(7));
    const rngB = createRng(seededRandom(7));
    const origSample = base.example ? fromParams(base, base.example, rngA) : instantiate(base, rngA);
    const altSample = alt.example ? fromParams(alt, alt.example, rngB) : instantiate(alt, rngB);
    assert.ok(origSample && altSample, `${base.id}: failed to generate sample`);
    assert.notEqual(normalizePrompt(altSample.q), normalizePrompt(origSample.q), `${base.id}: scenario prompt did not change`);
    if (base.type === "mc") {
      assert.equal(normalizeChoice(altSample.choices[altSample.answer]), normalizeChoice(origSample.choices[origSample.answer]));
    } else {
      assert.equal(altSample.answer, origSample.answer);
    }
  }
});

test("every active unreplaced static question in questions.json gets a distinct scenario sibling", () => {
  const bank = freshBank();
  const mcVariants = {}, frqVariants = {};
  attachTemplates({ bank, mcVariants, frqVariants });
  const staticAltsMc = bank.mc.filter(q => q.scenarioVariant);
  const staticAltsFrq = bank.frq.filter(q => q.scenarioVariant);
  assert.equal(staticAltsMc.length, 56);
  assert.equal(staticAltsFrq.length, 1);
  for (const alt of [...staticAltsMc, ...staticAltsFrq]) {
    assert.ok(alt.family && alt.family.startsWith("static-"));
    const sourceList = alt.family.startsWith("static-mc-") ? bank.mc : bank.frq;
    const origIndex = Number(alt.family.split("-").pop());
    const orig = sourceList[origIndex];
    assert.notEqual(normalizePrompt(alt.q), normalizePrompt(orig.q), `${alt.family}: static scenario prompt did not change`);
    assert.ok(!alt.q.startsWith("In a physics lab scenario,"), `${alt.family}: used generic fallback wording`);
  }
});
