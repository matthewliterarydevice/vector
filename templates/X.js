"use strict";
const { n, n2, f2, rnd, aan } = require("../template-engine");

const shiftExp = h => (h > 0 ? `x − ${h}` : h < 0 ? `x + ${Math.abs(h)}` : "x");
const logSub = b => `log${({ 2: "₂", 3: "₃", 4: "₄", 5: "₅", 6: "₆", 7: "₇" })[b] || `_${b}`}`;

module.exports = [
  // ================================================================== X-exponentials (3 MC + 3 FRQ)
  { type: "mc", id: "X-exponentials-asymptote-range-mc", unit: "X", diff: "e",
    gen: r => ({
      a: r.pick([-3, -2, 2, 3]),
      b: r.pick([2, 3, 4]),
      h: r.int(1, 5),
      k: r.pick([-6, -4, -3, 2, 3, 5]),
    }),
    example: { a: 2, b: 3, h: 1, k: -4 },
    text: p => `What are the horizontal asymptote and range of y = ${p.a}·(${p.b})^(${shiftExp(p.h)}) ${p.k > 0 ? `+ ${p.k}` : `− ${Math.abs(p.k)}`}?`,
    correct: p => `Asymptote y = ${p.k}; range ${p.a > 0 ? `y > ${p.k}` : `y < ${p.k}`}`,
    wrong: p => [
      `Asymptote y = ${p.k}; range ${p.a > 0 ? `y < ${p.k}` : `y > ${p.k}`}`,
      `Asymptote x = ${p.h}; range ${p.a > 0 ? `y > ${p.k}` : `y < ${p.k}`}`,
      `Asymptote y = ${-p.k}; range y > ${-p.k}`,
    ] },

  { type: "frq", id: "X-exponentials-common-base-frq", unit: "X", diff: "e", label: "",
    gen: r => ({
      b: r.pick([2, 3, 5]),
      e1: r.pick([2, 3]),
      c: r.int(-5, 5),
      xAns: r.int(-3, 6),
    }),
    ok: p => {
      const rhsExp = p.e1 * (p.xAns + p.c);
      return p.c !== 0 && p.xAns !== 0 && rhsExp >= 2 && rhsExp <= 10;
    },
    example: { b: 2, e1: 2, c: -1, xAns: 4 },
    text: p => {
      const leftBase = p.b ** p.e1;
      const rhsVal = p.b ** (p.e1 * (p.xAns + p.c));
      return `Solve ${leftBase}^(${shiftExp(-p.c)}) = ${rhsVal} for x.`;
    },
    answer: p => p.xAns },

  { type: "mc", id: "X-exponentials-graph-model-mc", unit: "X", diff: "m",
    gen: r => ({
      a0: r.pick([2, 3, 4, 5]),
      b: r.pick([2, 3]),
    }),
    example: { a0: 3, b: 2 },
    text: p => `An exponential function y = a·bˣ passes through (0, ${p.a0}) and (2, ${p.a0 * p.b * p.b}) with b > 0. What is its equation?`,
    correct: p => `y = ${p.a0}·(${p.b})ˣ`,
    wrong: p => [
      `y = ${p.b}·(${p.a0})ˣ`,
      `y = ${p.a0}·(${p.b * p.b})ˣ`,
      `y = ${p.a0 * p.b}·(${p.b})ˣ`,
    ],
    diagram: p => ({
      type: "xy-graph",
      points: [
        { x: 0, y: p.a0, label: `(0, ${p.a0})` },
        { x: 1, y: p.a0 * p.b },
        { x: 2, y: p.a0 * p.b * p.b, label: `(2, ${p.a0 * p.b * p.b})` },
      ],
      xLabel: "x",
      yLabel: "y",
      shadeArea: false,
      description: `Exponential curve passing through (0, ${p.a0}) and (2, ${p.a0 * p.b * p.b}).`,
    }) },

  { type: "frq", id: "X-exponentials-half-life-frq", unit: "X", diff: "m", label: "g",
    gen: r => ({
      a0: r.pick([80, 120, 160, 240, 320, 400]),
      halfLife: r.pick([4, 5, 6, 8, 10]),
      k: r.pick([2, 3, 4]),
    }),
    example: { a0: 160, halfLife: 6, k: 3 },
    text: p => `A ${p.a0} g radioactive isotope sample has a half-life of ${p.halfLife} hours. How much mass (in g) remains after ${p.halfLife * p.k} hours?`,
    answer: p => p.a0 / (2 ** p.k) },

  { type: "mc", id: "X-exponentials-find-doubling-time-mc", unit: "X", diff: "h",
    gen: r => ({
      a0: r.pick([100, 150, 200, 300, 500]),
      d: r.pick([3, 4, 5, 6, 8]),
      k: r.pick([3, 4, 5]),
    }),
    example: { a0: 200, d: 4, k: 3 },
    text: p => `A bacterial culture starts with ${p.a0} cells and grows exponentially to ${p.a0 * (2 ** p.k)} cells in ${p.d * p.k} hours. What is the doubling time of the culture?`,
    answer: p => p.d,
    suffix: "hours",
    wrong: p => [p.d * p.k, p.d * 2, rnd(p.d / 2, 1)] },

  { type: "frq", id: "X-exponentials-diff-powers-frq", unit: "X", diff: "h", label: "",
    gen: r => ({
      b: r.pick([2, 3]),
      p1: r.pick([2, 3]),
      p2: r.pick([3, 4]),
      c1: r.int(-3, 3),
      xAns: r.int(1, 5),
    }),
    ok: p => {
      if (p.p1 === p.p2) return false;
      // b^p1 * (x + c1) = b^p2 * (x - c2) -> p1*xAns + p1*c1 = p2*(xAns - c2)
      const lhs = p.p1 * (p.xAns + p.c1);
      if (lhs % p.p2 !== 0) return false;
      const rhsInner = lhs / p.p2; // xAns - c2
      const c2 = p.xAns - rhsInner;
      return c2 !== 0 && p.c1 !== 0 && c2 >= -6 && c2 <= 6;
    },
    example: { b: 2, p1: 2, p2: 3, c1: 5, xAns: 4 },
    text: p => {
      const b1 = p.b ** p.p1, b2 = p.b ** p.p2;
      const c2 = p.xAns - (p.p1 * (p.xAns + p.c1)) / p.p2;
      return `Solve ${b1}^(x ${p.c1 > 0 ? `+ ${p.c1}` : `− ${Math.abs(p.c1)}`}) = ${b2}^(x ${c2 > 0 ? `− ${c2}` : `+ ${Math.abs(c2)}`}) for x.`;
    },
    answer: p => p.xAns },

  // ================================================================== X-log-laws (3 MC + 3 FRQ)
  { type: "mc", id: "X-log-laws-exact-fraction-mc", unit: "X", diff: "e",
    gen: r => ({
      b: r.pick([2, 3, 4, 5]),
      k: r.pick([2, 3, 4]),
      neg: r.pick([true, false]),
    }),
    ok: p => p.b ** p.k <= 256,
    example: { b: 3, k: 4, neg: true },
    text: p => {
      const v = p.b ** p.k;
      return `Evaluate log${p.b === 2 ? "₂" : p.b === 3 ? "₃" : p.b === 4 ? "₄" : "₅"}(${p.neg ? `1/${v}` : v}).`;
    },
    answer: p => (p.neg ? -p.k : p.k),
    wrong: p => [p.neg ? p.k : -p.k, p.b, p.neg ? -p.b : p.k + 1] },

  { type: "frq", id: "X-log-laws-combine-eval-frq", unit: "X", diff: "e", label: "",
    gen: r => ({
      b: r.pick([2, 3, 5]),
      eM: r.int(2, 5),
      eN: r.int(1, 4),
      eD: r.int(1, 3),
    }),
    ok: p => (p.eM + p.eN - p.eD) !== 0 && p.b ** p.eM <= 125 && p.b ** p.eN <= 125,
    example: { b: 2, eM: 4, eN: 3, eD: 2 },
    text: p => `Evaluate ${logSub(p.b)}(${p.b ** p.eM}) + ${logSub(p.b)}(${p.b ** p.eN}) − ${logSub(p.b)}(${p.b ** p.eD}).`,
    answer: p => p.eM + p.eN - p.eD },

  { type: "mc", id: "X-log-laws-condense-algebra-mc", unit: "X", diff: "m",
    gen: r => ({
      c1: r.pick([2, 3]),
      c2: r.pick([2, 3]),
      b: r.pick([2, 5, 10]),
    }),
    ok: p => p.c1 !== p.c2,
    example: { c1: 2, c2: 3, b: 10 },
    text: p => `Write ${p.c1} log(x) + log(y) − ${p.c2} log(z) as a single logarithm (assuming x, y, z > 0).`,
    correct: p => `log(x^${p.c1} y / z^${p.c2})`,
    wrong: p => [
      `log(x^${p.c1} y z^${p.c2})`,
      `log(${p.c1}xy / (${p.c2}z))`,
      `log(x^${p.c2} y / z^${p.c1})`,
    ] },

  { type: "frq", id: "X-log-laws-given-values-frq", unit: "X", diff: "m", label: "",
    gen: r => ({
      a: r.dec(1.2, 2.8, 1),
      bVal: r.dec(2.1, 4.5, 1),
      c1: r.pick([2, 3]),
    }),
    ok: p => rnd(p.c1 * p.a - p.bVal, 2) !== 0,
    example: { a: 1.8, bVal: 2.3, c1: 2 },
    text: p => `If log₅(A) = ${p.a} and log₅(B) = ${p.bVal}, find the value of log₅(A^${p.c1} / B).`,
    answer: p => rnd(p.c1 * p.a - p.bVal, 2) },

  { type: "mc", id: "X-log-laws-domain-asymptote-mc", unit: "X", diff: "h",
    gen: r => ({
      b: r.pick([2, 3, 5]),
      a: r.pick([2, 3, -2, -3]),
      h: r.int(2, 8),
      k: r.int(1, 5),
    }),
    example: { b: 2, a: -2, h: 6, k: 3 },
    text: p => `What are the domain and vertical asymptote of y = ${logSub(p.b)}(${p.a < 0 ? `${p.h * Math.abs(p.a)} − ${Math.abs(p.a)}x` : `${p.a}x − ${p.h * p.a}`}) + ${p.k}?`,
    correct: p => `Domain: ${p.a > 0 ? `x > ${p.h}` : `x < ${p.h}`}; VA: x = ${p.h}`,
    wrong: p => [
      `Domain: ${p.a > 0 ? `x < ${p.h}` : `x > ${p.h}`}; VA: x = ${p.h}`,
      `Domain: ${p.a > 0 ? `x ≥ ${p.h}` : `x ≤ ${p.h}`}; VA: x = ${p.h}`,
      `Domain: x > ${p.k}; VA: y = ${p.k}`,
    ] },

  { type: "frq", id: "X-log-laws-radical-power-frq", unit: "X", diff: "h", label: "",
    gen: r => ({
      b: r.pick([2, 3, 5]),
      p1: r.pick([3, 5, 7]),
      p2: r.pick([2, 4]),
    }),
    ok: p => (p.p1 / 2 + p.p2) % 1 === 0.5,
    example: { b: 3, p1: 5, p2: 2 },
    text: p => `Evaluate ${logSub(p.b)}(√(${p.b}^${p.p1}) · ${p.b}^${p.p2}) as a decimal.`,
    answer: p => p.p1 / 2 + p.p2 },

  // ================================================================== X-log-equations (3 MC + 3 FRQ)
  { type: "mc", id: "X-log-equations-single-mc", unit: "X", diff: "e",
    gen: r => ({
      b: r.pick([2, 3, 4]),
      k: r.pick([2, 3]),
      a: r.pick([2, 3, 4]),
      xAns: r.int(2, 10),
    }),
    ok: p => p.b ** p.k > p.a * p.xAns - 15 && p.b ** p.k !== p.a * p.xAns,
    example: { b: 3, k: 3, a: 2, xAns: 9 },
    text: p => {
      const c = p.b ** p.k - p.a * p.xAns;
      return `Solve ${logSub(p.b)}(${p.a}x ${c > 0 ? `+ ${c}` : `− ${Math.abs(c)}`}) = ${p.k} for x.`;
    },
    answer: p => p.xAns,
    wrong: p => [p.xAns + p.b, Math.max(1, p.xAns - p.k), p.b ** p.k] },

  { type: "frq", id: "X-log-equations-product-frq", unit: "X", diff: "e", label: "",
    gen: r => r.pick([
      { b: 2, k: 3, xAns: 4, d: 2 },
      { b: 2, k: 4, xAns: 8, d: 6 },
      { b: 2, k: 5, xAns: 8, d: 4 },
      { b: 2, k: 6, xAns: 16, d: 12 },
      { b: 3, k: 3, xAns: 9, d: 6 },
      { b: 3, k: 4, xAns: 27, d: 24 },
      { b: 5, k: 3, xAns: 25, d: 20 },
      { b: 6, k: 2, xAns: 9, d: 5 },
      { b: 6, k: 2, xAns: 12, d: 9 },
      { b: 10, k: 2, xAns: 20, d: 15 },
      { b: 10, k: 2, xAns: 25, d: 21 },
    ]),
    example: { b: 2, k: 4, xAns: 8, d: 6 },
    text: p => `Solve ${logSub(p.b)}(x) + ${logSub(p.b)}(x − ${p.d}) = ${p.k} for x.`,
    answer: p => p.xAns },

  { type: "mc", id: "X-log-equations-change-base-mc", unit: "X", diff: "m",
    gen: r => ({
      a: r.pick([2, 3, 5]),
      b: r.pick([3, 5, 7]),
      cExp: r.pick([2, 3, 4]),
    }),
    ok: p => p.a !== p.b,
    example: { a: 2, b: 5, cExp: 3 },
    text: p => `Using the change-of-base identity, simplify the product ${logSub(p.a)}(${p.b}) · ${logSub(p.b)}(${p.a ** p.cExp}).`,
    answer: p => p.cExp,
    wrong: p => [p.cExp + 1, p.a, p.b] },

  { type: "frq", id: "X-log-equations-numerical-frq", unit: "X", diff: "m", label: "", tol: 0.02,
    gen: r => ({
      b: r.pick([2, 3, 4, 5]),
      k: r.int(11, 95),
    }),
    ok: p => Math.abs(Math.log(p.k) / Math.log(p.b) - Math.round(Math.log(p.k) / Math.log(p.b))) > 0.08,
    example: { b: 3, k: 20 },
    text: p => `Solve ${p.b}^x = ${p.k} for x (round to at least two decimal places).`,
    answer: p => Math.log(p.k) / Math.log(p.b) },

  { type: "mc", id: "X-log-equations-same-log-reject-mc", unit: "X", diff: "h",
    gen: r => ({
      rGood: r.int(4, 10),
      rBad: r.int(-3, 0),
    }),
    ok: p => {
      const s = p.rGood + p.rBad;
      const prod = p.rGood * p.rBad;
      const d = -p.rBad - 1;
      const bCoef = 1 - s;
      const cCoef = prod + d;
      return p.rGood >= 4 && Math.abs(bCoef) >= 2 && cCoef !== 0 && d !== 0;
    },
    example: { rGood: 5, rBad: -2 },
    text: p => {
      // Make equation: log(x + p.rGood - 1) + log(x - p.rBad - 1) ... easier:
      // log_10(x^2 + k) = log_10(s*x - prod) where s = rGood + rBad, prod = rGood * rBad < 0
      // Actually use log_2(x - a) + log_2(x + c) = k or log(2x + m) = log(x^2 + ...)
      const s = p.rGood + p.rBad;
      const prod = p.rGood * p.rBad;
      // Pick m = 1, d = -rBad - 1 (positive at rGood? 1*rGood - rBad - 1 > 0; negative at rBad? -1 < 0)
      const d = -p.rBad - 1;
      const bCoef = 1 - s;
      const cCoef = prod + d;
      return `Solve log(x² ${bCoef >= 0 ? `+ ${bCoef}` : `− ${Math.abs(bCoef)}`}x ${cCoef >= 0 ? `+ ${cCoef}` : `− ${Math.abs(cCoef)}`}) = log(x ${d >= 0 ? `+ ${d}` : `− ${Math.abs(d)}`}). Which solution set is valid?`;
    },
    correct: p => `x = ${p.rGood} only`,
    wrong: p => [
      `x = ${p.rGood} and x = ${p.rBad}`,
      `x = ${p.rBad} only`,
      `No real solution`,
    ] },

  { type: "frq", id: "X-log-equations-richter-ratio-frq", unit: "X", diff: "h", label: "times",
    gen: r => ({
      m1: r.dec(4.1, 5.8, 1),
      dm: r.pick([1.0, 1.3, 1.5, 2.0, 2.3]),
    }),
    example: { m1: 4.5, dm: 2.0 },
    text: p => `Earthquake A measures ${p.m1} on the Richter scale, and Earthquake B measures ${rnd(p.m1 + p.dm, 1)} (recall M = log(I / I₀)). How many times as intense is Earthquake B compared to Earthquake A?`,
    answer: p => 10 ** p.dm },
];
