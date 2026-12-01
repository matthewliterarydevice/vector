"use strict";
const { TOPIC_BY_ID, TEMPLATE_TOPIC_BY_ID } = require("./question-topics");
const { rewordPrompt } = require("./templates/scenarios");
// study1v1 question templates: engine.
//
// You normally never edit this file. To add questions, edit templates/<UNIT>.js
// (see templates/README.md). The engine turns each template into a "variant":
// a function the game server calls at the start of a match to get a fresh
// question with new random (but feasible) numbers.

// ---------------------------------------------------------------- randomness
function createRng(random = Math.random) {
  const rng = {
    random,
    // integer in [min, max], stepping by `step`  (int(2, 10, 2) -> 2,4,6,8,10)
    int(min, max, step = 1) {
      return min + step * Math.floor(random() * (Math.floor((max - min) / step + 1e-9) + 1));
    },
    pick(list) { return list[Math.floor(random() * list.length)]; },
    // decimal in [min, max] with `places` decimal places
    dec(min, max, places = 1) {
      const s = 10 ** places;
      return Math.round((min + random() * (max - min)) * s) / s;
    },
    chance(p = 0.5) { return random() < p; },
    shuffle(list) {
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
      }
      return list;
    },
  };
  return rng;
}

// Deterministic generator (mulberry32) so tests and previews are repeatable.
function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- helpers for templates
const rnd = (x, places = 6) => Number(x.toFixed(places));       // kill float noise
const isInt = x => Math.abs(x - Math.round(x)) < 1e-9;          // is x a whole number?
const dp = (x, places) => Math.abs(x * 10 ** places - Math.round(x * 10 ** places)) < 1e-7; // <= `places` decimals?

const n = x => String(rnd(x, 3));            // 2.5 -> "2.5", 3 -> "3"
const n2 = x => String(rnd(x, 2));
const f1 = x => x.toFixed(1);                // "3.0"
const f2 = x => x.toFixed(2);                // "0.30"
const f3 = x => x.toFixed(3);
const int = x => String(Math.round(x));
const commas = x => Math.round(x).toLocaleString("en-US");
const pi = c => (c === 1 ? "π" : `${n(c)}π`);

const SUP = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻" };
// 1500 -> "1.5 × 10³"   (digits = digits after the decimal point; exponent 0 prints plain)
function sci(x, digits = 1) {
  if (x === 0) return "0";
  let exp = Math.floor(Math.log10(Math.abs(x)));
  let mant = Number((x / 10 ** exp).toFixed(digits));
  if (Math.abs(mant) >= 10) { mant /= 10; exp += 1; }
  if (exp === 0) return mant.toFixed(digits);
  return `${mant.toFixed(digits)} × 10${String(exp).replace(/./g, c => SUP[c])}`;
}
// mantissa has at most `digits` decimals? (use in `ok` so sci() never has to round)
const sciExact = (x, digits = 1) => dp(x / 10 ** Math.floor(Math.log10(Math.abs(x))), digits);

const ORD = { 2: "second", 3: "third", 4: "fourth", 5: "fifth", 6: "sixth" };
const aan = x => (/^(8|11$|18$)/.test(String(x)) ? "an" : "a");   // "an 8 Ω", "a 6 Ω"

// ---------------------------------------------------------------- building one question
const BAD = /NaN|undefined|Infinity/;
// "a 8 kg" -> "an 8 kg", "A 18 V" -> "An 18 V" (numbers that start with an "ay" sound: 8, 80-89, 800s, 11, 18)
const fixArticles = text => text.replace(/\b([Aa]) (?=(?:8\d*(?:\.\d+)?|11(?:\.\d+)?|18(?:\.\d+)?)(?!\d))/g, "$1n ");
const val = (x, p) => (typeof x === "function" ? x(p) : x);
const FILLERS = [0.5, 2, 1.5, 0.75, 3, 0.25, 4, 10, 0.1];

function numericChoices(t, answer, wrongs) {
  const fmt = t.fmt || n;
  const suffix = t.suffix ? ` ${t.suffix}` : "";
  const label = x => fmt(x) + suffix;
  const correct = label(answer);
  const choices = [correct];
  for (const w of wrongs || []) {
    if (!Number.isFinite(w)) continue;
    const s = label(w);
    if (!choices.includes(s)) choices.push(s);
  }
  // not enough distinct distractors? pad with scaled copies of the answer
  for (const f of FILLERS) {
    if (choices.length >= 4) break;
    const s = label(answer * f);
    if (!choices.includes(s)) choices.push(s);
  }
  if (choices.length < 4) return null;
  return { correct, choices: choices.slice(0, 4) };
}

// Returns { q, choices, answer } (mc) or { q, answer } (frq), or null if these
// parameters are not usable (the engine then re-rolls).
function build(t, p, rng) {
  const q = typeof val(t.text, p) === "string" ? fixArticles(val(t.text, p)) : val(t.text, p);
  if (typeof q !== "string" || BAD.test(q)) return null;
  const diagramFields = t.diagram === undefined ? {} : { diagram: val(t.diagram, p) };

  if (t.type === "frq") {
    const a = val(t.answer, p);
    if (!Number.isFinite(a) || a === 0) return null;
    return { q, answer: Number(a.toPrecision(6)), ...diagramFields };
  }

  let correct, choices;
  if (t.answer !== undefined) {                 // numeric multiple choice
    const a = val(t.answer, p);
    if (!Number.isFinite(a)) return null;
    const res = numericChoices(t, a, val(t.wrong, p));
    if (!res) return null;
    ({ correct, choices } = res);
  } else {                                      // text multiple choice
    correct = val(t.correct, p);
    choices = [...new Set([correct, ...val(t.wrong, p)])];
    if (choices.length < 4) return null;
    choices = choices.slice(0, 4);
  }
  if (choices.some(c => typeof c !== "string" || BAD.test(c))) return null;
  rng.shuffle(choices);
  return { q, choices, answer: choices.indexOf(correct), ...diagramFields };
}

// Fresh random instance. `attempts` shows how many re-rolls were needed.
function instantiate(t, rng = createRng()) {
  for (let attempt = 1; attempt <= 500; attempt++) {
    const p = t.gen ? t.gen(rng) : {};
    if (!p) continue;
    if (t.ok && !t.ok(p)) continue;
    const built = build(t, p, rng);
    if (built) return { ...built, params: p, attempts: attempt };
  }
  throw new Error(`Template ${t.id}: no feasible question after 500 tries (loosen gen/ok).`);
}

// Build from exact parameters (used for `example` and in tests).
function fromParams(t, p, rng = createRng(seededRandom(1))) {
  if (t.ok && !t.ok(p)) return null;
  const built = build(t, p, rng);
  return built ? { ...built, params: p } : null;
}

// ---------------------------------------------------------------- validation
function validateTemplate(t, units, difficulties) {
  const where = `Template ${t && t.id}`;
  const need = (cond, msg) => { if (!cond) throw new Error(`${where}: ${msg}`); };
  need(t && typeof t.id === "string" && t.id, "needs a string id");
  need(t.type === "mc" || t.type === "frq", `type must be "mc" or "frq"`);
  need(units[t.unit], `unknown unit "${t.unit}"`);
  need(difficulties[t.diff], `unknown diff "${t.diff}"`);
  need(t.text !== undefined, "needs text");
  if (t.type === "frq") {
    need(t.answer !== undefined, "needs answer");
    need(typeof t.label === "string", "needs label (the unit shown next to the box, e.g. \"m/s\")");
  } else {
    const numeric = t.answer !== undefined, textual = t.correct !== undefined;
    need(numeric !== textual, "give either answer+wrong (numeric) or correct+wrong (text)");
    need(t.wrong !== undefined, "needs wrong");
  }
}

// ---------------------------------------------------------------- hooking into the game
const squash = s => String(s).replace(/\d[\d,]*(?:\.\d+)?/g, m => String(parseFloat(m.replace(/,/g, ""))));

function placeholderFor(t, rng) {
  const sample = (t.example && fromParams(t, t.example, rng)) || instantiate(t, rng);
  const topic = TEMPLATE_TOPIC_BY_ID.get(t.id);
  if (t.type === "frq") {
    return { unit: t.unit, diff: t.diff, topic, q: sample.q, answer: sample.answer, unitLabel: t.label, tolerance: t.tol ?? 0.02, template: t.id, ...(sample.diagram === undefined ? {} : { diagram: sample.diagram }) };
  }
  return { unit: t.unit, diff: t.diff, topic, q: sample.q, choices: sample.choices, answer: sample.answer, template: t.id, ...(sample.diagram === undefined ? {} : { diagram: sample.diagram }) };
}

// Adds every template to the question bank and registers its variant function.
//  * New template  -> appended to bank.mc / bank.frq (never reorders old questions).
//  * `replaces: i` -> overrides the old hand-written variant at that bank index.
//  * Every other plain question gets a "reshuffle only" variant so it still counts
//    as dynamic (otherwise question-selection.js hides plain questions whenever a pool
//    has 2+ randomized ones).
function attachTemplates({ bank, mcVariants, frqVariants, templates = require("./templates"), rng = createRng() }) {
  for (const [key, name] of Object.entries(templates.units || {})) if (!bank.units[key]) bank.units[key] = name;

  const origMcLen = bank.mc.length;
  const origFrqLen = bank.frq.length;
  const replacedMc = new Set();
  const replacedFrq = new Set();

  const ids = new Set();
  for (const t of templates.list) {
    validateTemplate(t, bank.units, bank.difficulties);
    const topic = TEMPLATE_TOPIC_BY_ID.get(t.id);
    if (!topic || TOPIC_BY_ID.get(topic)?.id !== topic || !topic.startsWith(`${t.unit}-`)) {
      throw new Error(`Template ${t.id}: missing or invalid subject subtopic.`);
    }
    if (ids.has(t.id)) throw new Error(`Duplicate template id: ${t.id}`);
    ids.add(t.id);

    const list = t.type === "mc" ? bank.mc : bank.frq;
    const variants = t.type === "mc" ? mcVariants : frqVariants;
    let index;
    if (t.replaces !== undefined) {
      index = t.replaces;
      (t.type === "mc" ? replacedMc : replacedFrq).add(index);
      const old = list[index];
      if (!old || old.unit !== t.unit || old.diff !== t.diff) {
        throw new Error(`Template ${t.id}: "replaces: ${index}" must point at an existing ${t.type} question with the same unit and diff.`);
      }
    } else {
      const placeholder = placeholderFor(t, rng);
      const twin = list.findIndex(q => !q.template && squash(q.q) === squash(placeholder.q));
      if (twin >= 0) console.warn(`[templates] ${t.id} looks like a copy of existing ${t.type} question #${twin}; delete the plain version from questions.json (or use "replaces: ${twin}").`);
      index = list.push(placeholder) - 1;
    }
    const base = list[index];
    variants[index] = () => {
      const g = instantiate(t, rng);
      const diagramFields = t.diagram === undefined ? {} : { diagram: g.diagram };
      return t.type === "frq"
        ? { ...base, topic, q: g.q, answer: g.answer, unitLabel: t.label, tolerance: t.tol ?? 0.02, ...diagramFields }
        : { ...base, topic, q: g.q, choices: g.choices, answer: g.answer, ...diagramFields };
    };
  }

  // Add a scenario-reworded sibling for every active unreplaced static question in questions.json.
  for (let i = 0; i < origMcLen; i++) {
    const source = bank.mc[i];
    if (replacedMc.has(i) || source.diff === "a") continue;
    const family = `static-mc-${i}`;
    source.family = family;
    const origVariant = mcVariants[i];
    const altQuestion = {
      ...source,
      q: rewordPrompt(source.q, family),
      family,
      scenarioVariant: true,
    };
    const altIndex = bank.mc.push(altQuestion) - 1;
    mcVariants[altIndex] = origVariant
      ? () => {
          const generated = origVariant();
          return { ...generated, q: rewordPrompt(generated.q, family), family, scenarioVariant: true };
        }
      : () => {
          const correct = altQuestion.choices[altQuestion.answer];
          const choices = rng.shuffle([...altQuestion.choices]);
          return { ...altQuestion, choices, answer: choices.indexOf(correct) };
        };
  }

  for (let i = 0; i < origFrqLen; i++) {
    const source = bank.frq[i];
    if (replacedFrq.has(i) || source.diff === "a") continue;
    const family = `static-frq-${i}`;
    source.family = family;
    const origVariant = frqVariants[i];
    const altQuestion = {
      ...source,
      q: rewordPrompt(source.q, family),
      family,
      scenarioVariant: true,
    };
    const altIndex = bank.frq.push(altQuestion) - 1;
    frqVariants[altIndex] = origVariant
      ? () => {
          const generated = origVariant();
          return { ...generated, q: rewordPrompt(generated.q, family), family, scenarioVariant: true };
        }
      : () => ({ ...altQuestion });
  }

  bank.mc.forEach((source, i) => {
    if (mcVariants[i]) return;
    mcVariants[i] = () => {
      const correct = source.choices[source.answer];
      const choices = rng.shuffle([...source.choices]);
      return { ...source, choices, answer: choices.indexOf(correct) };
    };
  });
  bank.frq.forEach((source, i) => { if (!frqVariants[i]) frqVariants[i] = () => ({ ...source }); });
  return { templates: templates.list.length };
}

module.exports = {
  createRng, seededRandom, instantiate, fromParams, attachTemplates, validateTemplate,
  rnd, isInt, dp, n, n2, f1, f2, f3, int, commas, pi, sci, sciExact, ORD, aan,
};
