"use strict";
const { n, n2, f1, f2, isInt, aan } = require("../template-engine");
// parallel pairs [a, b, equivalent resistance] with whole-number equivalents
const PAIRS = [[12, 4, 3], [6, 3, 2], [6, 12, 4], [20, 5, 4], [30, 6, 5], [10, 40, 8], [15, 10, 6], [12, 6, 4], [60, 20, 15]];
const MIX = [[4, 12, 3], [12, 4, 3], [6, 3, 2], [3, 6, 2], [6, 12, 4], [12, 6, 4], [10, 40, 8], [20, 5, 4]];
const TRIPLES = [[6, 12, 4], [3, 6, 2], [4, 4, 2], [6, 6, 6], [12, 12, 6], [10, 15, 30], [20, 30, 60], [2, 3, 6]];

const mixedGen = (rs, is, vmax) => r => {
  const [a, b, Rp] = r.pick(MIX), Rs = r.pick(rs), I = r.pick(is);
  return { Rs, a, b, Rp, I, V: I * (Rs + Rp) };
};

module.exports = [
  // ------------------------------------------------------------------ multiple choice
  { type: "mc", id: "C-ohms-law", unit: "C", diff: "e",
    gen: r => ({ V: r.pick([6, 9, 12, 15, 18, 24]), R: r.pick([2, 3, 4, 5, 6, 8]) }), ok: p => isInt(p.V / p.R), example: { V: 12, R: 3 },
    text: p => `A ${p.V} V battery is connected across ${aan(p.R)} ${f1(p.R)} Ω resistor. The current in the resistor is:`,
    answer: p => p.V / p.R, wrong: p => [p.V * p.R, p.R / p.V, p.V - p.R], fmt: n2, suffix: "A" },

  { type: "mc", id: "C-series-sum", unit: "C", diff: "e",
    gen: r => ({ a: r.int(1, 8), b: r.int(1, 8), c: r.int(1, 8) }),
    ok: p => new Set([p.a, p.b, p.c]).size === 3 && p.a * p.b * p.c !== p.a + p.b + p.c, example: { a: 2, b: 3, c: 5 },
    text: p => `Resistors of ${f1(p.a)} Ω, ${f1(p.b)} Ω, and ${f1(p.c)} Ω are connected in series. The equivalent resistance is:`,
    answer: p => p.a + p.b + p.c,
    wrong: p => [1 / (1 / p.a + 1 / p.b + 1 / p.c), (p.a + p.b + p.c) / 3, p.a * p.b * p.c], fmt: n2, suffix: "Ω" },

  { type: "mc", id: "C-parallel-bulb-removed", unit: "C", diff: "e",
    text: "Two identical bulbs are connected in parallel across a battery. If one bulb is removed, the other bulb:",
    correct: "stays equally bright", wrong: ["goes out", "gets dimmer", "gets brighter"] },

  { type: "mc", id: "C-parallel-equivalent", unit: "C", diff: "h",
    gen: r => { const [a, b] = r.pick(PAIRS); return r.chance() ? { a, b } : { a: b, b: a }; }, example: { a: 12, b: 4 },
    text: p => `A ${n(p.a)} Ω resistor and a ${f1(p.b)} Ω resistor are connected in parallel. The equivalent resistance is:`,
    answer: p => p.a * p.b / (p.a + p.b), wrong: p => [p.a + p.b, (p.a + p.b) / 2, p.a * p.b], suffix: "Ω" },

  { type: "mc", id: "C-bulb-resistance", unit: "C", diff: "h",
    gen: r => ({ P: r.pick([40, 60, 75, 100]), V: r.pick([120, 240]) }), example: { P: 60, V: 120 },
    text: p => `A light bulb rated ${p.P} W operates on a ${p.V} V line. Its resistance when operating is:`,
    answer: p => p.V * p.V / p.P, wrong: p => [p.P / p.V, p.V * p.P, p.P], fmt: n2, suffix: "Ω" },

  { type: "mc", id: "C-series-divider", unit: "C", diff: "h",
    gen: r => ({ V: r.pick([6, 9, 12, 15, 18, 24, 30]), R1: r.int(1, 6), R2: r.int(1, 6) }),
    ok: p => p.R1 !== p.R2 && isInt(p.V / (p.R1 + p.R2)), example: { V: 12, R1: 4, R2: 2 },
    text: p => `A ${p.V} V battery is connected to a ${f1(p.R1)} Ω resistor and a ${f1(p.R2)} Ω resistor in series. The voltage across the ${f1(p.R2)} Ω resistor is:`,
    answer: p => p.V / (p.R1 + p.R2) * p.R2,
    wrong: p => [p.V / (p.R1 + p.R2), p.V / 2, p.V / (p.R1 + p.R2) * p.R1], suffix: "V" },

  { type: "mc", id: "C-mixed-current", unit: "C", diff: "a",
    gen: mixedGen([2, 3, 4, 5, 6, 8, 10], [1, 2, 3]), ok: p => p.V <= 60, example: { Rs: 6, a: 4, b: 12, Rp: 3, I: 2, V: 18 },
    text: p => `A ${f1(p.Rs)} Ω resistor is in series with a parallel pair of a ${f1(p.a)} Ω and a ${f1(p.b)} Ω resistor. The combination is connected to ${aan(p.V)} ${p.V} V ideal battery. The current through the ${f1(p.a)} Ω resistor is:`,
    answer: p => p.I * p.Rp / p.a, wrong: p => [p.I, p.I * p.Rp / p.b, p.I * p.Rp / p.Rs], fmt: n2, suffix: "A" },

  { type: "mc", id: "C-power-vs-voltage", unit: "C", diff: "a",
    gen: r => ({ f: r.pick([2, 3]) }), example: { f: 2 },
    text: p => `The voltage across a fixed resistor is ${p.f === 2 ? "doubled" : "tripled"}. The power dissipated in the resistor:`,
    correct: p => ({ 2: "quadruples", 3: "increases by a factor of 9" })[p.f],
    wrong: p => ({ 2: ["doubles", "is cut in half", "is unchanged"], 3: ["triples", "is reduced to one-third", "is unchanged"] })[p.f] },

  // ------------------------------------------------------------------ free response
  { type: "frq", id: "C-ohms-law-frq", unit: "C", diff: "e", label: "A",
    gen: r => ({ V: r.pick([12, 18, 24, 30, 36, 48]), R: r.pick([3, 4, 6, 8, 9, 12]) }), ok: p => isInt(p.V / p.R), example: { V: 24, R: 8 },
    text: p => `A ${p.V} V battery is connected across ${aan(p.R)} ${f1(p.R)} Ω resistor. What current flows through the resistor?`,
    answer: p => p.V / p.R },

  { type: "frq", id: "C-resistor-power", unit: "C", diff: "e", label: "W",
    gen: r => ({ R: r.pick([5, 10, 20, 25, 40, 50]), V: r.pick([10, 20, 30, 40, 50]) }),
    ok: p => Math.abs(p.V * p.V / p.R * 100 - Math.round(p.V * p.V / p.R * 100)) < 1e-7, example: { R: 20, V: 10 },
    text: p => `What power is dissipated in a ${p.R} Ω resistor connected across a ${p.V} V battery?`,
    answer: p => p.V * p.V / p.R },

  { type: "frq", id: "C-three-parallel", unit: "C", diff: "h", label: "Ω",
    gen: r => { const [a, b, c] = r.shuffle([...r.pick(TRIPLES)]); return { a, b, c }; }, example: { a: 6, b: 12, c: 4 },
    text: p => `Resistors of ${f1(p.a)} Ω, ${n(p.b)} Ω, and ${f1(p.c)} Ω are connected in parallel. What is their equivalent resistance?`,
    answer: p => 1 / (1 / p.a + 1 / p.b + 1 / p.c) },

  { type: "frq", id: "C-series-voltage", unit: "C", diff: "h", label: "V",
    gen: r => { const R1 = r.pick([5, 10, 15]), R2 = r.pick([10, 15, 20, 30]), I = r.pick([1, 2, 3, 4]); return { R1, R2, I, V: I * (R1 + R2) }; },
    example: { R1: 5, R2: 20, I: 2, V: 50 },
    text: p => `A ${f1(p.R1)} Ω resistor and a ${n(p.R2)} Ω resistor are connected in series across ${aan(p.V)} ${p.V} V battery. What is the voltage across the ${n(p.R2)} Ω resistor?`,
    answer: p => p.I * p.R2 },

  { type: "frq", id: "C-mixed-current-frq", unit: "C", diff: "a", label: "A",
    gen: mixedGen([3, 4, 5, 6, 8, 10], [1, 2, 3, 4]), ok: p => p.V <= 60, example: { Rs: 5, a: 12, b: 4, Rp: 3, I: 3, V: 24 },
    text: p => `A ${f1(p.Rs)} Ω resistor is in series with a parallel pair of ${aan(p.a)} ${n(p.a)} Ω and a ${f1(p.b)} Ω resistor, all connected to ${aan(p.V)} ${p.V} V ideal battery. What current flows through the ${n(p.a)} Ω resistor?`,
    answer: p => p.I * p.Rp / p.a },
];
