import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { ALTERNATE_PHYSICS_NOTATION, STANDARD_PHYSICS_NOTATION } from "../public/physics-notation.mjs";
import {
  SUPPORTED_DIAGRAM_TYPES,
  createQuestionDiagramSvg,
  renderQuestionDiagram,
} from "../public/question-diagrams.mjs";

const require = createRequire(import.meta.url);
const templates = require("../templates");
const questions = require("../questions.json");
const { createRng, seededRandom, instantiate, fromParams } = require("../template-engine");
const {
  createCollisionTimeVariant,
  createTopAccelerationVariant,
  createFreeFallComparisonVariant,
} = require("../kinematics-variants");
const { createProjectileRangeVariant } = require("../projectile-variant");

function createStubDocument() {
  const makeNode = (tagName, isTextNode = false) => {
    const attrs = new Map();
    const children = [];
    let rawText = "";
    const node = {
      tagName,
      nodeName: tagName,
      ownerDocument: null,
      get attributes() {
        return attrs;
      },
      get children() {
        return children;
      },
      setAttribute(name, value) {
        attrs.set(name, String(value));
      },
      getAttribute(name) {
        return attrs.has(name) ? attrs.get(name) : null;
      },
      appendChild(child) {
        children.push(child);
        return child;
      },
      replaceChildren(...nextChildren) {
        children.length = 0;
        children.push(...nextChildren);
      },
      set textContent(value) {
        children.length = 0;
        rawText = String(value);
      },
      get textContent() {
        if (isTextNode || !children.length) return rawText;
        return children.map(child => (typeof child === "string" ? child : child.textContent)).join("");
      },
      querySelectorAll(selector) {
        const result = [];
        const walk = current => {
          for (const child of current.children || []) {
            if (child.tagName === selector) result.push(child);
            walk(child);
          }
        };
        walk(this);
        return result;
      },
    };
    node.ownerDocument = doc;
    return node;
  };

  const doc = {
    createElementNS(_ns, name) {
      return makeNode(name, false);
    },
    createTextNode(text) {
      const node = makeNode("#text", true);
      node.textContent = text;
      return node;
    },
  };
  return doc;
}

function walkElements(node, visit) {
  visit(node);
  for (const child of node.children || []) {
    if (child && child.tagName && child.tagName !== "#text") {
      walkElements(child, visit);
    }
  }
}

function assertValidDiagram(diagram, label, doc) {
  assert.ok(diagram, `${label}: missing diagram`);
  assert.ok(
    SUPPORTED_DIAGRAM_TYPES.includes(diagram.type),
    `${label}: unsupported diagram type ${diagram.type}`,
  );
  assert.deepEqual(
    JSON.parse(JSON.stringify(diagram)),
    diagram,
    `${label}: diagram must be JSON serializable`,
  );

  for (const notation of [STANDARD_PHYSICS_NOTATION, ALTERNATE_PHYSICS_NOTATION]) {
    const svg = createQuestionDiagramSvg(diagram, notation, doc);
    assert.equal(svg.getAttribute("viewBox"), "0 0 400 210");
    assert.equal(svg.getAttribute("role"), "img");
    assert.ok(svg.getAttribute("aria-label"), `${label}: missing aria-label`);
    assert.equal(svg.querySelectorAll("title").length, 1, `${label}: missing <title>`);
    assert.equal(svg.querySelectorAll("desc").length, 1, `${label}: missing <desc>`);

    walkElements(svg, el => {
      for (const [key, val] of el.attributes.entries()) {
        assert.ok(!/\bNaN\b|\bInfinity\b|\bundefined\b/i.test(val), `${label} (${el.tagName}.${key}): invalid value "${val}"`);
      }
      if (el.tagName === "text") {
        const text = el.textContent;
        assert.ok(text.length > 0, `${label}: empty <text>`);
        assert.ok(!/[−-]0(?:\s|m\/s|$)/.test(text), `${label}: negative zero in "${text}"`);
        assert.ok(!/_[A-Za-z0-9]+/.test(text), `${label}: raw underscore subscript left in "${text}"`);
        assert.ok(!/\d+(?:\.\d+)?(?:\s*(?:m\/s|m|kg|N))?\s*(?:[−+-]\s*\d+|×\s*\d+\s*s\b)/.test(text), `${label}: arithmetic spoiler expression in "${text}"`);
        assert.ok(!/\bnet\s+(?:[NESW]\b|east|west|north|south|across|due|velocity)/i.test(text), `${label}: component-addition net label in "${text}"`);
        assert.ok(!/[−-]v(?:car|B)\b|vAx\s*−\s*vB/i.test(text), `${label}: formula spoiler hint in "${text}"`);
        const x = Number(el.getAttribute("x"));
        const y = Number(el.getAttribute("y"));
        assert.ok(x >= 0 && x <= 400, `${label}: text "${text}" x=${x} out of viewBox`);
        assert.ok(y >= 8 && y <= 208, `${label}: text "${text}" y=${y} out of viewBox`);
      }
    });
  }
}

test("every diagram-enabled template renders clean, valid, bounded SVG across samples and notations", () => {
  const doc = createStubDocument();
  const diagramTemplates = templates.baseList.filter(template => template.diagram !== undefined);
  assert.ok(diagramTemplates.length >= 400, `Expected at least 400 diagram templates, got ${diagramTemplates.length}`);

  for (const template of diagramTemplates) {
    const samples = [];
    if (template.example) {
      samples.push(fromParams(template, template.example));
    }
    const rng = createRng(seededRandom(98765));
    for (let i = 0; i < 3; i++) {
      samples.push(instantiate(template, rng));
    }

    for (const sample of samples) {
      assertValidDiagram(sample && sample.diagram, template.id, doc);
    }

    // Verify scenario sibling preserves identical diagram payload
    const sibling = templates.list.find(candidate => candidate.baseId === template.id);
    if (sibling && template.example) {
      assert.deepEqual(
        fromParams(sibling, template.example).diagram,
        fromParams(template, template.example).diagram,
        `${template.id}: scenario sibling modified diagram`,
      );
    }
  }
});

test("diagram coverage spans Kinematics, Force & Translational Dynamics, and all remaining units", () => {
  const counts = {};
  for (const template of templates.baseList) {
    counts[template.unit] = (counts[template.unit] || 0) + (template.diagram ? 1 : 0);
  }
  for (const unit of ["K", "F", "E", "P", "R", "L", "O", "W"]) {
    assert.ok(counts[unit] >= 45, `Expected >= 45 diagrams in ${unit}, got ${counts[unit]}`);
  }
});

test("semicircular U-turn diagram shows only the given path and radius", () => {
  const doc = createStubDocument();
  const template = templates.baseList.find(candidate => candidate.id === "K-average-velocity-u-turn");
  assert.ok(template, "semicircular U-turn template is missing");
  const generated = fromParams(template, template.example);
  const svg = createQuestionDiagramSvg(generated.diagram, STANDARD_PHYSICS_NOTATION, doc);
  const trajectory = svg.querySelectorAll("path").find(
    path => path.getAttribute("class") === "question-diagram-trajectory",
  );
  assert.ok(trajectory, "semicircular trajectory should render as an SVG arc");
  assert.match(trajectory.getAttribute("d"), /^M \d+ \d+ A \d+ \d+ 0 0 1 \d+ \d+$/);
  assert.equal(
    svg.querySelectorAll("circle").filter(circle => circle.getAttribute("class") === "question-diagram-trajectory").length,
    0,
    "the U-turn trajectory should not be a full circle",
  );
  assert.equal(
    svg.querySelectorAll("line").filter(line => line.getAttribute("class") === "question-diagram-resultant").length,
    0,
    "the diagram should not add a displacement direction that is not stated",
  );
});

test("catch-up diagram aligns both cars at their shared starting point", () => {
  const doc = createStubDocument();
  const template = templates.baseList.find(candidate => candidate.id === "K-catch-up");
  assert.ok(template, "catch-up template is missing");
  const generated = fromParams(template, template.example);
  const svg = createQuestionDiagramSvg(generated.diagram, STANDARD_PHYSICS_NOTATION, doc);
  const cars = svg.querySelectorAll("rect").filter(rect => rect.getAttribute("class") === "question-diagram-block");
  assert.equal(cars.length, 2);
  assert.equal(cars[0].getAttribute("x"), cars[1].getAttribute("x"));
  assert.equal(
    svg.querySelectorAll("line").filter(line =>
      line.getAttribute("class") === "question-diagram-guide"
      && line.getAttribute("x1") === line.getAttribute("x2"),
    ).length,
    1,
    "a vertical guide should show the cars share the same position",
  );
});

test("moving-walkway diagram shows the two relative velocities without drawing the sum", () => {
  const doc = createStubDocument();
  const template = templates.baseList.find(candidate => candidate.id === "K-relative-velocity-1d");
  const generated = fromParams(template, template.example);
  const svg = createQuestionDiagramSvg(generated.diagram, STANDARD_PHYSICS_NOTATION, doc);
  const visibleText = svg.querySelectorAll("text").map(node => node.textContent).join(" ");

  assert.match(visibleText, /PERSON \/ WALKWAY/);
  assert.match(visibleText, /WALKWAY \/ GROUND/);
  assert.match(visibleText, /PERSON \/ GROUND = \?/);
  assert.doesNotMatch(visibleText, /5 m\/s/);
});

test("diagrams do not display calculated values that the question does not state", () => {
  const doc = createStubDocument();
  const cases = [
    { id: "K-free-fall-dist", forbidden: ["30 m/s", "30 meters per second"] },
    { id: "K-car-from-rest-distance", forbidden: ["12 m/s", "12 meters per second"] },
    { id: "K-cyclist", forbidden: ["11 s"] },
    { id: "K-kick-range", forbidden: ["16.0 m/s", "12.0 m/s"] },
    { id: "F-box-acceleration-known-friction", forbidden: ["20 N"] },
    { id: "F-planet-orbit-accel", params: { gSurf: 12, hRatio: 1 }, forbidden: ["2R"] },
    { id: "E-loop-top-speed", params: { v: 4, R: 1, H: 2.8 }, forbidden: ["h = 2 m"] },
    { id: "P-two-dimensional-stick", params: { m: 1, a: 3, b: 4 }, forbidden: ["2 kg stick"] },
    { id: "O-shm-cosine-value", params: { A: 0.2, T: 1.2 }, forbidden: ["0.6 s"] },
  ];

  for (const { id, params, forbidden } of cases) {
    const template = templates.baseList.find(candidate => candidate.id === id);
    assert.ok(template, `missing template ${id}`);
    const generated = fromParams(template, params || template.example);
    const svg = createQuestionDiagramSvg(generated.diagram, STANDARD_PHYSICS_NOTATION, doc);
    const visibleText = [
      svg.getAttribute("aria-label"),
      ...svg.querySelectorAll("text").map(node => node.textContent),
    ].join(" ");
    for (const value of forbidden) {
      assert.ok(!visibleText.includes(value), `${id}: diagram unexpectedly shows "${value}"`);
    }
  }
});

test("static questions and generator variants with diagrams render clean SVG", () => {
  const doc = createStubDocument();
  const staticDiagrams = [
    ...questions.mc.map((q, idx) => (q.diagram ? { label: `questions.mc[${idx}]`, diagram: q.diagram } : null)),
    ...questions.frq.map((q, idx) => (q.diagram ? { label: `questions.frq[${idx}]`, diagram: q.diagram } : null)),
  ].filter(Boolean);
  assert.ok(staticDiagrams.length >= 8, `Expected >= 8 static question diagrams, got ${staticDiagrams.length}`);
  for (const entry of staticDiagrams) {
    assertValidDiagram(entry.diagram, entry.label, doc);
  }

  const pickFirst = values => values[0];
  const numericBuilder = (index, q, answer, distractors, unit, extra = {}) => ({
    index,
    q,
    answer,
    distractors,
    unit,
    ...extra,
  });
  const choiceBuilder = (index, q, correct, distractors, extra = {}) => {
    const choices = [correct, ...distractors];
    return { index, q, choices, answer: choices.indexOf(correct), ...extra };
  };
  const projectileSource = questions.mc.find(q => q.q.startsWith("Projectiles launched at 30° and 60°"));

  for (const [label, generated] of [
    ["collisionTimeVariant", createCollisionTimeVariant(pickFirst, numericBuilder)],
    ["topAccelerationVariant", createTopAccelerationVariant(() => 12, pickFirst, numericBuilder)],
    ["freeFallComparisonVariant", createFreeFallComparisonVariant(() => 4, pickFirst, choiceBuilder)],
    ["projectileRangeVariant", createProjectileRangeVariant(projectileSource, pickFirst, items => items)],
  ]) {
    assertValidDiagram(generated.diagram, label, doc);
  }
});

test("newly parameterized replaces templates generate dynamic variations", () => {
  const newIds = [
    "E-kinetic-energy-speed-scaling",
    "R-inertia-torque-scaling",
    "L-rotational-ke-rolling-cylinder",
    "O-pendulum-moon-period",
    "W-bernoulli-narrowing-pressure",
    "W-pressure-depth-scaling",
  ];
  const rng = createRng(seededRandom(424242));
  for (const id of newIds) {
    const template = templates.baseList.find(t => t.id === id);
    assert.ok(template, `Missing template ${id}`);
    const texts = new Set();
    const answers = new Set();
    for (let i = 0; i < 30; i++) {
      const item = instantiate(template, rng);
      texts.add(item.q);
      answers.add(item.choices[item.answer]);
    }
    assert.ok(texts.size >= 3, `${id}: expected >= 3 distinct prompts, got ${texts.size}`);
    assert.ok(answers.size >= 2, `${id}: expected >= 2 distinct answers, got ${answers.size}`);
  }
});

test("K-up-time velocity-time diagram does not spoil its numeric time answer", () => {
  const doc = createStubDocument();
  const container = {
    ownerDocument: doc,
    hidden: true,
    children: [],
    replaceChildren(...nodes) {
      this.children = nodes;
    },
  };
  const tmpl = templates.baseList.find(t => t.id === "K-up-time");
  const sample = fromParams(tmpl, tmpl.example);
  renderQuestionDiagram(container, sample.diagram, STANDARD_PHYSICS_NOTATION);
  assert.equal(container.hidden, false);
  const svg = container.children[0];
  const tickTexts = svg.querySelectorAll("text").map(node => node.textContent);
  assert.ok(tickTexts.includes("t = ?"), `Expected "t = ?" on time axis, got ${JSON.stringify(tickTexts)}`);
  assert.ok(!tickTexts.includes("4 s"), "Time answer 4 s should not be spoiled on K-up-time axis");
});
