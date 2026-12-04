"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createRng, seededRandom, instantiate, fromParams, attachTemplates } = require("../template-engine");
const templates = require("../templates");
const { createQuestionSelector } = require("../question-selection");
const { COURSES, TOPICS_BY_UNIT, TOPIC_BY_ID, TEMPLATE_TOPIC_BY_ID } = require("../question-topics");

const SAMPLES = 400;
const freshBank = () => JSON.parse(JSON.stringify(require("../questions.json")));
const normalizePrompt = prompt => prompt.replace(/\d[\d,]*(?:\.\d+)?/g, "#").replace(/\s+/g, " ").trim();
const normalizeChoice = choice => choice.replace(/\s+/g, " ").replace(/\s+([°%×])/g, "$1").trim();
const numericAnswer = question => {
  if (!question.choices) return question.answer;
  const match = question.choices[question.answer].match(/-?\d+(?:\.\d+)?/);
  assert.ok(match, `${question.q}: correct choice has no numeric value`);
  return Number(match[0]);
};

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

test("Force questions split Newton's laws from friction and inclines", () => {
  assert.equal(TOPIC_BY_ID.get("F-forces").label, "Newton's laws");
  assert.equal(TOPIC_BY_ID.get("F-friction-inclines").label, "Friction & inclines");
  assert.equal(TEMPLATE_TOPIC_BY_ID.get("F-net-force"), "F-forces");
  assert.equal(TEMPLATE_TOPIC_BY_ID.get("F-bucket-tension"), "F-forces");
  assert.equal(TEMPLATE_TOPIC_BY_ID.get("F-table-pulley-tension"), "F-systems");
  assert.equal(TEMPLATE_TOPIC_BY_ID.get("F-pull-accel"), "F-friction-inclines");
  assert.equal(TEMPLATE_TOPIC_BY_ID.get("F-incline-accel"), "F-friction-inclines");

  const bank = freshBank();
  const frqVariants = {};
  attachTemplates({ bank, mcVariants: {}, frqVariants });
  for (const id of ["F-crate-acceleration-friction", "F-box-acceleration-known-friction"]) {
    const template = templates.list.find(candidate => candidate.id === id);
    assert.equal(frqVariants[template.replaces]().topic, "F-friction-inclines");
  }
  assert.equal(
    bank.mc.find(question => question.q.startsWith("A box slides at constant velocity")).topic,
    "F-friction-inclines",
  );
});

test("Kinematics relative motion topic contains only 1D and 2D relative-motion questions", () => {
  assert.equal(TOPIC_BY_ID.get("K-relative").label, "Relative motion (1D & 2D)");
  for (const id of [
    "K-catch-up",
    "K-relative-velocity-1d",
    "K-relative-velocity-2d-mc",
    "K-relative-velocity-2d-east-component",
    "K-relative-velocity-2d-speed",
    "K-relative-acceleration-1d",
    "K-relative-acceleration-2d",
    "K-relative-acceleration-2d-east-component",
    "K-relative-separation-trend-2d",
    "K-relative-separation-after-time-2d",
    "K-relative-velocity-direction-2d",
    "K-relative-closest-approach-time-2d",
    "K-relative-speed-after-acceleration-2d",
    "K-relative-cars-perpendicular-speed-mc",
    "K-relative-cars-perpendicular-speed-frq",
    "K-relative-cars-perpendicular-direction-frq",
    "K-relative-cars-angle-speed-mc",
    "K-relative-cars-angle-speed-frq",
    "K-relative-cars-angle-direction-frq",
    "K-relative-cars-angle-compare-mc",
    "K-relative-cars-1d-opposite-mc",
    "K-relative-train-pass-1d-frq",
    "K-relative-freefall-vertical-mc",
    "K-relative-rain-angle-2d-frq",
    "K-relative-perpendicular-separation-2d-frq",
    "K-cars-meet",
    "K-relative-catch-up-delayed",
    "K-river-relative-speed",
    "K-plane-wind-crosswind-track",
  ]) {
    assert.equal(TEMPLATE_TOPIC_BY_ID.get(id), "K-relative", `${id}: should be relative motion`);
  }
  const relativeTemplates = templates.baseList.filter(template => template.unit === "K" && TEMPLATE_TOPIC_BY_ID.get(template.id) === "K-relative");
  assert.ok(relativeTemplates.every(template => /^(?:K-catch-up|K-cars-meet|K-relative-|K-river-|K-plane-wind-)/.test(template.id)));
  assert.equal(TEMPLATE_TOPIC_BY_ID.get("K-vector"), "K-turning");
  assert.equal(TEMPLATE_TOPIC_BY_ID.get("K-vector-displacement-magnitude"), "K-turning");

  const projectileRelativeQuestion = freshBank().mc.find(question => question.q.includes("relative velocity vector of Projectile"));
  assert.ok(projectileRelativeQuestion);
  assert.equal(projectileRelativeQuestion.topic, "K-relative");
});

test("every subtopic across AP Physics 1 and Pre-Calc 12 covers MC and FRQ at every difficulty", () => {
  const difficulties = ["e", "m", "h"];
  assert.equal(Object.keys(TOPICS_BY_UNIT).length, 14);
  assert.equal(COURSES.physics1.units.length, 8);
  assert.equal(COURSES.precalc12.units.length, 6);
  for (const course of Object.values(COURSES)) {
    const courseUnitCounts = course.units.map(unit =>
      templates.baseList.filter(template => template.unit === unit).length,
    );
    assert.ok(
      Math.max(...courseUnitCounts) - Math.min(...courseUnitCounts) <= 30,
      `${course.label}: unit template counts should stay balanced`,
    );
  }

  for (const [unit, topics] of Object.entries(TOPICS_BY_UNIT)) {
    for (const topic of topics) {
      const inTopic = templates.baseList.filter(template => TEMPLATE_TOPIC_BY_ID.get(template.id) === topic.id);
      for (const diff of difficulties) {
        for (const type of ["mc", "frq"]) {
          assert.ok(
            inTopic.some(template => template.unit === unit && template.diff === diff && template.type === type),
            `${topic.id}: missing ${diff} ${type.toUpperCase()} template`,
          );
        }
      }
    }
  }

  const bank = freshBank();
  for (const question of [...bank.mc, ...bank.frq]) {
    assert.ok(TOPIC_BY_ID.has(question.topic), `${question.unit}/${question.topic}: static question topic is missing`);
    assert.ok(question.topic.startsWith(`${question.unit}-`), `${question.q}: topic does not match its unit`);
  }
});

test("every template's example parameters build a valid question", () => {
  for (const t of templates.list) {
    if (!t.example) continue;
    const g = fromParams(t, t.example);
    assert.ok(g, `${t.id}: example parameters were rejected by ok()/build()`);
  }
});

test("Kinematics diagrams follow generated questions and scenario siblings", () => {
  const expectedTypes = {
    "K-free-fall-dist": "velocity-time",
    "K-up-time": "velocity-time",
    "K-velocity-graph-displacement": "velocity-time",
    "K-car-from-rest-distance": "velocity-time",
    "K-horizontal-projectile-range": "horizontal-projectile",
    "K-horizontal-projectile-frq-range": "horizontal-projectile",
    "K-table-height": "horizontal-projectile",
    "K-kick-range": "vector-addition",
    "K-river-relative-speed": "vector-addition",
    "K-projectile-horizontal-component": "vector-addition",
    "K-vector-displacement-magnitude": "vector-addition",
    "K-average-velocity-turn": "vector-addition",
    "K-average-velocity-right-angle-turn": "vector-addition",
    "K-average-velocity-right-angle-direction": "vector-addition",
    "K-average-acceleration-turn-mc": "velocity-change",
    "K-average-acceleration-turn-frq-m": "velocity-change",
    "K-average-acceleration-turn": "velocity-change",
    "K-average-acceleration-changing-speed-turn": "velocity-change",
    "K-average-acceleration-east-component-turn": "velocity-change",
  };
  const bank = freshBank(), mcVariants = {}, frqVariants = {};
  attachTemplates({ bank, mcVariants, frqVariants });

  for (const [id, type] of Object.entries(expectedTypes)) {
    const template = templates.baseList.find(candidate => candidate.id === id);
    assert.ok(template, `${id}: diagram template is missing`);
    const sample = fromParams(template, template.example);
    assert.equal(sample.diagram.type, type, `${id}: wrong diagram type`);
    assert.deepEqual(JSON.parse(JSON.stringify(sample.diagram)), sample.diagram, `${id}: diagram must be JSON serializable`);

    const alternate = templates.list.find(candidate => candidate.baseId === id);
    assert.deepEqual(fromParams(alternate, template.example).diagram, sample.diagram, `${id}: scenario sibling changed diagram data`);

    const list = template.type === "mc" ? bank.mc : bank.frq;
    const variants = template.type === "mc" ? mcVariants : frqVariants;
    const index = template.replaces ?? list.findIndex(question => question.template === id);
    assert.ok(index >= 0, `${id}: attached question is missing`);
    assert.equal(variants[index]().diagram.type, type, `${id}: generated variant lost its diagram`);
  }
});

test("additional physics diagrams are valid and JSON serializable", () => {
  const expectedTypes = {
    "F-pull-accel": "force-diagram",
    "E-spring-launch": "energy-transfer",
    "E-coaster-speed": "energy-transfer",
    "P-stick-speed": "collision-track",
    "R-torque-angled-force": "torque-arm",
    "O-max-speed-from-amplitude-mc": "oscillation",
    "W-gauge-pressure": "fluid-depth",
  };
  for (const [id, type] of Object.entries(expectedTypes)) {
    const template = templates.baseList.find(candidate => candidate.id === id);
    assert.ok(template, `${id}: diagram template is missing`);
    const question = template.example
      ? fromParams(template, template.example)
      : instantiate(template, createRng(seededRandom(12345)));
    assert.ok(question, `${id}: question could not be instantiated`);
    assert.equal(question.diagram.type, type, `${id}: wrong diagram type`);
    assert.equal(typeof question.diagram.description, "string", `${id}: diagram needs accessible description`);
    assert.deepEqual(JSON.parse(JSON.stringify(question.diagram)), question.diagram, `${id}: diagram must be JSON serializable`);
  }
});

test("new coverage templates produce their expected answers", () => {
  const expectedAnswers = {
    "K-last-second-fall-height": 80,
    "K-river-relative-speed": 5,
    "K-relative-velocity-1d": 5,
    "K-relative-velocity-2d-mc": 5,
    "K-relative-velocity-2d-east-component": 11,
    "K-relative-velocity-2d-speed": 5,
    "K-relative-acceleration-1d": 3,
    "K-relative-acceleration-2d-east-component": 7,
    "K-relative-catch-up-delayed": 6,
    "K-relative-acceleration-2d": 5,
    "K-relative-separation-after-time-2d": Number(Math.sqrt(73).toPrecision(6)),
    "K-relative-velocity-direction-2d": 28.951,
    "K-relative-closest-approach-time-2d": 2,
    "K-relative-speed-after-acceleration-2d": Number(Math.sqrt(29).toPrecision(6)),
    "K-relative-cars-perpendicular-speed-mc": 10,
    "K-relative-cars-perpendicular-speed-frq": 20,
    "K-relative-cars-perpendicular-direction-frq": 33.0957,
    "K-relative-cars-angle-speed-mc": 7,
    "K-relative-cars-angle-speed-frq": Number(Math.sqrt(175).toPrecision(6)),
    "K-relative-cars-angle-direction-frq": 55.9915,
    "K-relative-cars-1d-opposite-mc": 28,
    "K-relative-train-pass-1d-frq": 5,
    "K-relative-rain-angle-2d-frq": 30.8721,
    "K-relative-perpendicular-separation-2d-frq": 30,
    "K-projectile-horizontal-component": 16,
    "K-vector-displacement-magnitude": 5,
    "F-common-acceleration-blocks": 2,
    "O-pendulum-bottom-tension-mc": 20,
  };
  for (const [id, answer] of Object.entries(expectedAnswers)) {
    const template = templates.baseList.find(candidate => candidate.id === id);
    assert.ok(template, `${id}: coverage template is missing`);
    const generated = fromParams(template, template.example);
    assert.ok(generated, `${id}: example parameters were rejected`);
    assert.equal(numericAnswer(generated), answer, `${id}: incorrect example answer`);
  }
});

test("AP Physics 1 CED gap templates map to expected subtopics and answer their examples accurately", () => {
  const expectedByTopicAndAnswer = {
    // Unit 1: Kinematics
    "K-at-graph-velocity-change-mc": { topic: "K-motion", choice: "12 m/s" },
    "K-at-graph-final-velocity-frq": { topic: "K-motion", num: 13 },
    "K-vt-sign-speeding-up-mc": { topic: "K-motion", choice: "speeding up in the negative direction" },
    "K-xt-curvature-acceleration-mc": { topic: "K-motion", choice: "positive (speeding up in the +x direction)" },
    // Unit 2: Force & Translational Dynamics
    "F-newton-third-law-pair-mc": { topic: "F-forces", choice: "They are equal in magnitude and opposite in direction" },
    "F-static-equilibrium-two-angles-frq": { topic: "F-forces", num: 100 },
    "F-inertial-vs-gravitational-mass-mc": { topic: "F-forces", choice: "Inertial mass and gravitational mass are equivalent for all objects" },
    "F-two-dimensional-net-force-accel-frq": { topic: "F-forces", num: 5 },
    "F-grav-field-null-point-frq": { topic: "F-gravity", num: 20 },
    "F-kepler-third-law-period-ratio-mc": { topic: "F-gravity", choice: "16 yr" },
    "F-flat-curve-max-speed-frq": { topic: "F-gravity", num: 15 },
    "F-banked-curve-speed-frq": { topic: "F-gravity", num: 20 },
    "F-vertical-circle-bottom-normal-frq": { topic: "F-gravity", num: 52 },
    "F-vertical-circle-top-min-speed-mc": { topic: "F-gravity", choice: "20 m/s" },
    "F-incline-min-static-mu-mc": { topic: "F-friction-inclines", choice: "0.75" },
    "F-stacked-blocks-max-force-frq": { topic: "F-systems", num: 20 },
    "F-parallel-springs-extension-frq": { topic: "F-forces", num: 0.5 },
    "F-series-springs-extension-frq": { topic: "F-forces", num: 0.9 },
    // Unit 3: Work, Energy & Power
    "E-ke-reference-frame-mc": { topic: "E-energy", choice: "200 J relative to the ground, 0 J relative to the train" },
    "E-fx-graph-signed-net-work-frq": { topic: "E-work", num: 48 },
    "E-spring-work-between-extensions-frq": { topic: "E-work", num: 8 },
    "E-grav-potential-universal-mc": { topic: "E-energy", choice: "-20 MJ" },
    "E-grav-potential-two-masses-change-frq": { topic: "E-energy", num: 60 },
    "E-escape-speed-scaling-mc": { topic: "E-energy", choice: "2 v_esc" },
    "E-escape-from-surface-g-frq": { topic: "E-energy", num: 10 },
    "E-potential-curve-kinetic-frq": { topic: "E-energy", num: 40 },
    "E-potential-curve-turning-point-mc": { topic: "E-energy", choice: "It reaches a turning point (K = 0) at x = 4 m and reverses direction" },
    "E-system-choice-earth-included-mc": { topic: "E-energy", choice: "Gravity does positive external work on the ball-only system, whereas total mechanical energy is conserved in the ball + Earth system" },
    "E-instantaneous-power-accelerating-frq": { topic: "E-work", num: 72 },
    // Unit 4: Linear Momentum
    "P-cm-velocity-constant-collision-mc": { topic: "P-center", choice: "2 m/s" },
    "P-cm-position-moving-carts-frq": { topic: "P-center", num: 10 },
    "P-cm-acceleration-external-force-frq": { topic: "P-center", num: 3 },
    "P-impulse-momentum-graph-final-v-frq": { topic: "P-impulse", num: 10 },
    "P-impulse-force-mass-comparison-mc": { topic: "P-impulse", choice: "p_A = p_B and K_A = 3 K_B" },
    "P-elastic-collision-relative-speed-mc": { topic: "P-collisions", choice: "10 m/s" },
    "P-completely-inelastic-ke-fraction-lost-mc": { topic: "P-collisions", choice: "2/3" },
    "P-open-system-vs-closed-system-momentum-mc": { topic: "P-conservation", choice: "The ball + Earth system, because the normal force during impact is an internal force" },
    // Unit 5: Torque & Rotational Dynamics
    "R-theta-t-graph-omega-frq": { topic: "R-kinematics", num: 4 },
    "R-belt-coupled-pulleys-omega-frq": { topic: "R-kinematics", num: 5 },
    "R-parallel-axis-disk-rim-mc": { topic: "R-dynamics", choice: "6 kg·m²" },
    "R-parallel-axis-rod-offset-frq": { topic: "R-dynamics", num: 7 },
    "R-inertia-shape-ranking-mc": { topic: "R-dynamics", choice: "solid sphere < solid disk < hollow sphere < thin hoop" },
    "R-leaning-ladder-wall-normal-frq": { topic: "R-torque", num: 40 },
    "R-unwinding-yoyo-cylinder-accel-mc": { topic: "R-dynamics", choice: "2g / 3" },
    "R-table-pulley-massive-disk-accel-frq": { topic: "R-dynamics", num: 4 },
    // Unit 6: Rotational Energy & Angular Momentum
    "L-torque-angle-graph-work-frq": { topic: "L-energy", num: 24 },
    "L-rolling-static-friction-work-mc": { topic: "L-rolling", choice: "0 J, because the instantaneous contact point on the ramp is at rest" },
    "L-rolling-race-incline-ranking-mc": { topic: "L-rolling", choice: "Solid sphere first, solid cylinder second, thin hoop last" },
    "L-rolling-vs-frictionless-slide-height-mc": { topic: "L-rolling", choice: "The rolling object reaches 1.5 times the block’s maximum height because both translational and rotational kinetic energy convert to potential energy" },
    "L-satellite-perigee-apogee-speed-frq": { topic: "L-conservation", num: 3 },
    "L-point-particle-linear-to-angular-L-frq": { topic: "L-conservation", num: 30 },
    "L-angular-impulse-tau-t-final-omega-frq": { topic: "L-conservation", num: 10 },
    "L-rolling-plus-slipping-transition-mc": { topic: "L-rolling", choice: "Kinetic friction slows the center of mass while spinning the ball up until v = ωR, reaching 5 m/s" },
    // Unit 7: Oscillations
    "O-incline-spring-period-mc": { topic: "O-spring", choice: "2.0 s (unchanged)" },
    "O-pendulum-physical-rod-period-frq": { topic: "O-pendulum", num: 2.512 },
    "O-ax-graph-angular-frequency-frq": { topic: "O-kinematics", num: 4 },
    "O-shm-phase-velocity-acceleration-mc": { topic: "O-kinematics", choice: "Velocity is 0 and acceleration has maximum magnitude directed toward −x" },
    "O-shm-phase-shift-initial-mc": { topic: "O-kinematics", choice: "A sin(ωt)" },
    "O-energy-frequency-doubled-mc": { topic: "O-kinematics", choice: "40 J" },
    "O-drop-mass-at-endpoint-vs-eq-mc": { topic: "O-spring", choice: "The amplitude stays equal to A, and the period increases by √2" },
    "O-ux-parabola-spring-constant-frq": { topic: "O-kinematics", num: 100 },
    // Unit 8: Fluids
    "W-pascal-piston-pressure-compare-mc": { topic: "W-static", choice: "Equal in magnitude (ΔP = F/A throughout the enclosed fluid)" },
    "W-barometer-column-height-frq": { topic: "W-static", num: 1 },
    "W-elevator-buoyant-force-mc": { topic: "W-buoyancy", choice: "It increases to 1.5 times its rest value" },
    "W-submerged-tension-support-frq": { topic: "W-buoyancy", num: 30 },
    "W-floating-ice-vs-cargo-block-mc": { topic: "W-buoyancy", choice: "The water level drops, because the sunken anchor displaces only its own volume rather than a weight of water equal to its weight" },
    "W-bernoulli-roof-lift-force-frq": { topic: "W-flow", num: 2400 },
    "W-bernoulli-elevated-pipe-pressure-frq": { topic: "W-flow", num: 94 },
    "W-continuity-branching-pipe-speed-frq": { topic: "W-flow", num: 6 },
  };
  attachTemplates({ bank: freshBank(), mcVariants: {}, frqVariants: {} });
  for (const [id, spec] of Object.entries(expectedByTopicAndAnswer)) {
    const template = templates.baseList.find(candidate => candidate.id === id);
    assert.ok(template, `${id}: CED template is missing`);
    const generated = fromParams(template, template.example);
    assert.ok(generated, `${id}: example parameters were rejected`);
    assert.equal(TEMPLATE_TOPIC_BY_ID.get(id), spec.topic, `${id}: wrong topic routing`);
    assert.equal(TEMPLATE_TOPIC_BY_ID.get(`alt-${id}`), spec.topic, `alt-${id}: wrong scenario topic routing`);
    if (spec.choice !== undefined) {
      assert.equal(generated.choices[generated.answer], spec.choice, `${id}: incorrect MC answer`);
    } else {
      assert.ok(Math.abs(generated.answer - spec.num) < 1e-6, `${id}: expected ${spec.num}, got ${generated.answer}`);
    }
  }
});

test("2D relative separation trend uses both position and relative velocity", () => {
  const template = templates.baseList.find(candidate => candidate.id === "K-relative-separation-trend-2d");
  assert.ok(template);
  const approaching = fromParams(template, template.example);
  assert.equal(approaching.choices[approaching.answer], "getting closer");

  const separating = fromParams(template, {
    rx: 4, ry: 7, vx: 3, vy: 2, xDir: "east", yDir: "north",
  });
  assert.equal(separating.choices[separating.answer], "getting farther apart");
});

test("2D relative-position prompts clearly identify objects A and B in generated variants", () => {
  for (const id of [
    "K-relative-separation-trend-2d",
    "K-relative-separation-after-time-2d",
    "K-relative-closest-approach-time-2d",
  ]) {
    const variants = templates.list.filter(template => template.id === id || template.id === `alt-${id}`);
    assert.equal(variants.length, 2, `${id}: expected base and scenario variants`);
    for (const template of variants) {
      const question = fromParams(template, template.example);
      assert.match(question.q, /position of (?:object|glider) A relative to (?:object|glider) B/);
      assert.doesNotMatch(question.q, /\bAn is\b/);
    }
  }
});

test("equal-speed diverging cars and vertical free-fall relative templates match all expected cases", () => {
  const angleCompare = templates.baseList.find(template => template.id === "K-relative-cars-angle-compare-mc");
  assert.ok(angleCompare);
  for (const [target, ans] of [
    ["0", "0°"],
    ["v", "60°"],
    ["√2 v", "90°"],
    ["√3 v", "120°"],
    ["2v", "180°"],
  ]) {
    const sample = fromParams(angleCompare, { target, ans, wrong: ["15°", "30°", "75°"].filter(x => x !== ans) });
    assert.equal(sample.choices[sample.answer], ans);
  }

  const freefallRel = templates.baseList.find(template => template.id === "K-relative-freefall-vertical-mc");
  assert.ok(freefallRel);
  const accelCase = fromParams(freefallRel, { v0: 15, h: 30, ask: "accel" });
  assert.equal(accelCase.choices[accelCase.answer], "0 m/s²");
  const speedCase = fromParams(freefallRel, { v0: 20, h: 40, ask: "speed" });
  assert.equal(speedCase.choices[speedCase.answer], "stays constant at 20 m/s");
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
    "L-pivoted-rod-sticky-max-height",
    "O-spring-constant-from-hang",
    "P-speed-after-impulse",
    "W-torricelli-jet-range",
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
    "K-river-direct-track-angle": 12.7244,
    "K-river-straight-crossing-angle": 25.1507,
    "K-river-compensated-cross-time": 30,
    "K-river-angled-drift": 37.5,
    "K-plane-wind-crosswind-track": 8.19426,
    "K-plane-wind-crosswind-speed": 155.24174696260025,
    "K-plane-wind-corrected-heading": 10.0996,
    "K-plane-wind-head-crosswind-track": 6.63493,
    "K-plane-wind-oblique-resultant": 246.9817807045694,
  };
  const vectorTemplates = templates.list.filter(template => template.diff === "h" && (template.id.startsWith("K-river-") || template.id.startsWith("K-plane-wind-")));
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
    "R-solve-inertia-from-torque": 1.5,
    "L-solve-inertia-from-rotational-energy": 2,
    "O-solve-spring-constant-from-period": 50,
    "W-solve-depth-from-efflux-speed": 1.8,
  };
  const derivationTemplates = templates.list.filter(template => template.id.includes("-solve-"));
  assert.equal(derivationTemplates.length, 8);
  for (const [id, expectedAnswer] of Object.entries(expectedAnswers)) {
    const template = derivationTemplates.find(candidate => candidate.id === id);
    assert.ok(template, `${id}: equation-rearrangement question is missing`);
    assert.equal(template.diff, "h", `${id}: equation-rearrangement question should be Hard`);
    const generated = fromParams(template, template.example);
    assert.ok(generated, `${id}: example parameters were rejected`);
    assert.ok(Math.abs(generated.answer - expectedAnswer) < 0.001, `${id}: incorrect rearranged answer`);
  }
});

test("2D relative-velocity direction generates varied component ratios", () => {
  const template = templates.baseList.find(candidate =>
    candidate.id === "K-relative-velocity-direction-2d");
  assert.ok(template);

  const rng = createRng(seededRandom(24680));
  const answers = new Set();
  for (let i = 0; i < 60; i++) {
    const generated = instantiate(template, rng);
    const [, ax, ay, bx, by] = generated.q.match(
      /Drone A moves ([\d.]+) m\/s east and ([\d.]+) m\/s north\. Drone B moves ([\d.]+) m\/s east and ([\d.]+) m\/s north/,
    ) || [];
    assert.ok(ax && ay && bx && by, `Unexpected generated prompt: ${generated.q}`);
    assert.ok(Number(ax) > Number(bx), "Relative velocity should point east");
    assert.ok(Number(by) > Number(ay), "Relative velocity should point south");
    answers.add(generated.answer);
  }
  assert.ok(answers.size > 40, `Expected varied angles, got ${answers.size}`);
});

test("angle-answer templates generate many distinct directions instead of fixed triangle angles", () => {
  const angleTemplates = templates.baseList.filter(
    template => COURSES.physics1.units.includes(template.unit) && template.type === "frq" && template.label === "°",
  );
  assert.ok(angleTemplates.length >= 10);

  for (const [index, template] of angleTemplates.entries()) {
    const rng = createRng(seededRandom(97531 + index));
    const answers = new Set();
    for (let sample = 0; sample < 100; sample++) {
      answers.add(instantiate(template, rng).answer);
    }
    assert.ok(
      answers.size > 25,
      `${template.id}: expected a broad range of generated angles, got ${answers.size}`,
    );
  }

  const mcAngleIds = [
    "K-vector-displacement-mag-dir-mc",
    "K-vector-two-leg-mag-dir-mc",
    "K-vector-delta-v-mag-dir-mc",
    "F-vector-net-force-mag-dir-mc",
    "F-vector-three-forces-mag-dir-mc",
    "P-vector-momentum-mag-dir-mc",
    "P-vector-impulse-mag-dir-mc",
  ];
  for (const [index, id] of mcAngleIds.entries()) {
    const template = templates.baseList.find(candidate => candidate.id === id);
    assert.ok(template, `${id}: missing vector mag/dir MC template`);
    const rng = createRng(seededRandom(86420 + index));
    const angles = new Set();
    for (let sample = 0; sample < 80; sample++) {
      const generated = instantiate(template, rng);
      const choiceText = generated.choices[generated.answer];
      const match = choiceText.match(/(\d+)°/);
      assert.ok(match, `${id}: expected degree angle in "${choiceText}"`);
      angles.add(Number(match[1]));
    }
    assert.ok(
      angles.size >= 10,
      `${id}: expected broad angle randomization (>= 10 distinct angles), got ${angles.size}`,
    );
  }
});

test("hard vertical launch from a moving elevator combines frame velocities and height", () => {
  const easyTemplate = templates.baseList.find(candidate => candidate.id === "K-throw-up-height-easy");
  assert.ok(easyTemplate);
  assert.equal(easyTemplate.diff, "e");
  assert.equal(fromParams(easyTemplate, { v: 15 }).answer, 11.25);

  const template = templates.baseList.find(candidate => candidate.id === "K-throw-up-height");
  assert.ok(template);
  assert.equal(template.diff, "h");
  const generated = fromParams(template, { height: 4, elevatorSpeed: 3, v: 15 });

  assert.equal(generated.answer, 20.2);
  assert.match(generated.q, /15 m\/s relative to it/);
  assert.equal(generated.diagram, undefined);
});

test("Kinematics acceleration-rearrangement scenario is grammatical", () => {
  const template = templates.list.find(candidate => candidate.id === "alt-K-rearrange-acceleration-from-displacement");
  assert.ok(template, "scenario template is missing");
  const generated = fromParams(template, { vi: 4, t: 3, a: 2, dx: 21 });
  assert.equal(
    generated.q,
    "Using Δx = v₀t + ½at², solve for acceleration a when a glider has a displacement of 21 m over 3 s, given an initial velocity of 4 m/s.",
  );
});

test("turning-motion questions in Kinematics calculate average velocity and acceleration", () => {
  const expectedAnswers = {
    "K-average-velocity-turn": 3,
    "K-average-acceleration-turn": 3,
    "K-average-velocity-right-angle-turn": 5,
    "K-average-acceleration-changing-speed-turn": 1,
    "K-average-velocity-u-turn": 8,
    "K-average-velocity-right-angle-direction": 54.5667,
    "K-average-acceleration-east-component-turn": -3,
    "K-average-acceleration-turn-direction": 142,
    "K-average-velocity-east-component-frq": 5,
    "K-average-acceleration-turn-frq-m": 2,
  };
  const expectedDifficulties = {
    "K-average-velocity-east-component-frq": "e",
    "K-average-acceleration-turn-frq-m": "m",
  };
  for (const [id, expectedAnswer] of Object.entries(expectedAnswers)) {
    const template = templates.list.find(candidate => candidate.id === id);
    assert.ok(template, `${id}: turning-motion question is missing`);
    assert.equal(template.unit, "K");
    assert.equal(template.diff, expectedDifficulties[id] || "h");
    assert.equal(TEMPLATE_TOPIC_BY_ID.get(id), "K-turning");
    const generated = fromParams(template, template.example);
    assert.ok(generated, `${id}: example parameters were rejected`);
    assert.ok(Math.abs(generated.answer - expectedAnswer) < 0.001, `${id}: incorrect average-vector calculation`);
  }
});

test("turning-motion multiple-choice templates calculate vector results", () => {
  const expectedAnswers = {
    "K-average-velocity-turn-concept": "total displacement divided by total time",
    "K-average-velocity-components-mc": 5,
    "K-average-acceleration-turn-mc": 5,
  };
  for (const [id, expectedAnswer] of Object.entries(expectedAnswers)) {
    const template = templates.list.find(candidate => candidate.id === id);
    assert.ok(template, `${id}: turning-motion question is missing`);
    assert.equal(TEMPLATE_TOPIC_BY_ID.get(id), "K-turning");
    const generated = fromParams(template, template.example);
    assert.ok(generated, `${id}: example parameters were rejected`);
    if (typeof expectedAnswer === "string") {
      assert.equal(generated.choices[generated.answer], expectedAnswer);
    } else {
      assert.equal(numericAnswer(generated), expectedAnswer);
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
  const replacedMc = new Set(templates.baseList.filter(template => template.type === "mc" && template.replaces !== undefined).map(template => template.replaces));
  const replacedFrq = new Set(templates.baseList.filter(template => template.type === "frq" && template.replaces !== undefined).map(template => template.replaces));
  const expectedMc = bank.mc.filter((question, index) => !replacedMc.has(index) && question.diff !== "a").length;
  const expectedFrq = bank.frq.filter((question, index) => !replacedFrq.has(index) && question.diff !== "a").length;
  const mcVariants = {}, frqVariants = {};
  attachTemplates({ bank, mcVariants, frqVariants });
  const staticAltsMc = bank.mc.filter(q => q.scenarioVariant);
  const staticAltsFrq = bank.frq.filter(q => q.scenarioVariant);
  assert.equal(staticAltsMc.length, expectedMc);
  assert.equal(staticAltsFrq.length, expectedFrq);
  for (const alt of [...staticAltsMc, ...staticAltsFrq]) {
    assert.ok(alt.family && alt.family.startsWith("static-"));
    const sourceList = alt.family.startsWith("static-mc-") ? bank.mc : bank.frq;
    const origIndex = Number(alt.family.split("-").pop());
    const orig = sourceList[origIndex];
    assert.notEqual(normalizePrompt(alt.q), normalizePrompt(orig.q), `${alt.family}: static scenario prompt did not change`);
    assert.ok(!alt.q.startsWith("In a physics lab scenario,"), `${alt.family}: used generic fallback wording`);
  }
});
