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
const { createRng, seededRandom, instantiate, fromParams } = require("../template-engine");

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

test("every diagram-enabled template renders clean, valid, bounded SVG across samples and notations", () => {
  const doc = createStubDocument();
  const diagramTemplates = templates.baseList.filter(template => template.diagram !== undefined);
  assert.ok(diagramTemplates.length >= 90, `Expected at least 90 diagram templates, got ${diagramTemplates.length}`);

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
      assert.ok(sample && sample.diagram, `${template.id}: sample missing diagram`);
      assert.ok(
        SUPPORTED_DIAGRAM_TYPES.includes(sample.diagram.type),
        `${template.id}: unsupported diagram type ${sample.diagram.type}`,
      );
      assert.deepEqual(
        JSON.parse(JSON.stringify(sample.diagram)),
        sample.diagram,
        `${template.id}: diagram must be JSON serializable`,
      );

      for (const notation of [STANDARD_PHYSICS_NOTATION, ALTERNATE_PHYSICS_NOTATION]) {
        const svg = createQuestionDiagramSvg(sample.diagram, notation, doc);
        assert.equal(svg.getAttribute("viewBox"), "0 0 400 210");
        assert.equal(svg.getAttribute("role"), "img");
        assert.ok(svg.getAttribute("aria-label"), `${template.id}: missing aria-label`);
        assert.equal(svg.querySelectorAll("title").length, 1, `${template.id}: missing <title>`);
        assert.equal(svg.querySelectorAll("desc").length, 1, `${template.id}: missing <desc>`);

        walkElements(svg, el => {
          for (const [key, val] of el.attributes.entries()) {
            assert.ok(!/\bNaN\b|\bInfinity\b|\bundefined\b/i.test(val), `${template.id} (${el.tagName}.${key}): invalid value "${val}"`);
          }
          if (el.tagName === "text") {
            const text = el.textContent;
            assert.ok(text.length > 0, `${template.id}: empty <text>`);
            assert.ok(!/[−-]0(?:\s|m\/s|$)/.test(text), `${template.id}: negative zero in "${text}"`);
            assert.ok(!/_[A-Za-z0-9]+/.test(text), `${template.id}: raw underscore subscript left in "${text}"`);
            const x = Number(el.getAttribute("x"));
            const y = Number(el.getAttribute("y"));
            assert.ok(x >= 0 && x <= 400, `${template.id}: text "${text}" x=${x} out of viewBox`);
            assert.ok(y >= 8 && y <= 208, `${template.id}: text "${text}" y=${y} out of viewBox`);
          }
        });
      }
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
  assert.ok(counts.K >= 30, `Expected >= 30 diagrams in K, got ${counts.K}`);
  assert.ok(counts.F >= 30, `Expected >= 30 diagrams in second subject F, got ${counts.F}`);
  for (const unit of ["E", "P", "R", "L", "O", "W"]) {
    assert.ok(counts[unit] >= 5, `Expected >= 5 diagrams in ${unit}, got ${counts[unit]}`);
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
