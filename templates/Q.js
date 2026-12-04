"use strict";
const { n, rnd } = require("../template-engine");

const factorStr = a => (a > 0 ? `x − ${a}` : `x + ${Math.abs(a)}`);
const termSigned = (coef, suffix = "") => {
  if (coef === 0) return "";
  return coef > 0 ? `+ ${coef === 1 && suffix ? "" : coef}${suffix}` : `− ${Math.abs(coef) === 1 && suffix ? "" : Math.abs(coef)}${suffix}`;
};

module.exports = [
  // ================================================================== Q-polynomials (3 MC + 3 FRQ)
  { type: "mc", id: "Q-polynomials-end-behavior-mc", unit: "Q", diff: "e",
    gen: r => ({
      a: r.pick([-4, -3, -2, 2, 3, 4]),
      deg: r.pick([3, 4, 5, 6]),
      c: r.int(2, 9),
    }),
    example: { a: -3, deg: 4, c: 5 },
    text: p => `Describe the end behavior of the polynomial function P(x) = ${p.a}x^${p.deg} + ${p.c}x − 7 as x → −∞ and x → +∞.`,
    correct: p => {
      if (p.deg % 2 === 0) return p.a > 0 ? "Rises left, rises right (+∞, +∞)" : "Falls left, falls right (−∞, −∞)";
      return p.a > 0 ? "Falls left, rises right (−∞, +∞)" : "Rises left, falls right (+∞, −∞)";
    },
    wrong: () => [
      "Rises left, rises right (+∞, +∞)",
      "Falls left, falls right (−∞, −∞)",
      "Falls left, rises right (−∞, +∞)",
      "Rises left, falls right (+∞, −∞)",
    ] },

  { type: "frq", id: "Q-polynomials-remainder-theorem-frq", unit: "Q", diff: "e", label: "",
    gen: r => ({
      a: r.pick([1, 2, 3]),
      b: r.int(-5, 5),
      c: r.int(-6, 6),
      d: r.int(-9, 9),
      rVal: r.pick([-3, -2, -1, 1, 2, 3]),
    }),
    ok: p => {
      const rem = p.a * p.rVal ** 3 + p.b * p.rVal ** 2 + p.c * p.rVal + p.d;
      return p.b !== 0 && p.c !== 0 && p.d !== 0 && rem !== 0;
    },
    example: { a: 2, b: -3, c: 4, d: -5, rVal: 2 },
    text: p => `What is the remainder when P(x) = ${p.a === 1 ? "" : p.a}x³ ${termSigned(p.b, "x²")} ${termSigned(p.c, "x")} ${termSigned(p.d)} is divided by (${factorStr(p.rVal)})?`,
    answer: p => p.a * p.rVal ** 3 + p.b * p.rVal ** 2 + p.c * p.rVal + p.d },

  { type: "mc", id: "Q-polynomials-multiplicity-graph-mc", unit: "Q", diff: "m",
    gen: r => ({
      r1: r.pick([-3, -2, 1, 2]),
      r2: r.pick([3, 4, 5]),
      m1: r.pick([1, 2]),
    }),
    ok: p => p.r1 !== p.r2,
    example: { r1: -2, r2: 4, m1: 2 },
    text: p => {
      const m2 = p.m1 === 2 ? 1 : 2;
      return `For P(x) = (${factorStr(p.r1)})${p.m1 === 2 ? "²" : ""}(${factorStr(p.r2)})${m2 === 2 ? "²" : ""}, how does the graph behave at its two x-intercepts?`;
    },
    correct: p => p.m1 === 2
      ? `Touches (tangent) at x = ${p.r1}; crosses at x = ${p.r2}`
      : `Crosses at x = ${p.r1}; touches (tangent) at x = ${p.r2}`,
    wrong: p => [
      p.m1 === 2
        ? `Crosses at x = ${p.r1}; touches (tangent) at x = ${p.r2}`
        : `Touches (tangent) at x = ${p.r1}; crosses at x = ${p.r2}`,
      `Touches (tangent) at both x = ${p.r1} and x = ${p.r2}`,
      `Crosses at both x = ${p.r1} and x = ${p.r2}`,
    ] },

  { type: "frq", id: "Q-polynomials-factor-theorem-k-frq", unit: "Q", diff: "m", label: "",
    gen: r => ({
      a: r.pick([1, 2, 3]),
      rVal: r.pick([-3, -2, -1, 1, 2, 3]),
      c: r.int(-8, 8),
      d: r.int(-12, 12),
    }),
    ok: p => {
      const k = -(p.a * p.rVal ** 3 + p.c * p.rVal + p.d) / (p.rVal ** 2);
      return Number.isInteger(k) && k !== 0 && p.c !== 0 && p.d !== 0;
    },
    example: { a: 2, rVal: 2, c: -5, d: 6 },
    text: p => `If (${factorStr(p.rVal)}) is a factor of P(x) = ${p.a === 1 ? "" : p.a}x³ + kx² ${termSigned(p.c, "x")} ${termSigned(p.d)}, find the value of k.`,
    answer: p => -(p.a * p.rVal ** 3 + p.c * p.rVal + p.d) / (p.rVal ** 2) },

  { type: "mc", id: "Q-polynomials-graph-leading-mc", unit: "Q", diff: "h",
    gen: r => ({
      r1: r.int(1, 2),
      r2: r.int(3, 5),
      a: r.pick([1, 2]),
    }),
    example: { r1: 1, r2: 4, a: 2 },
    text: p => {
      const y0 = p.a * (0 - p.r1) * (0 - p.r2) ** 2;
      return `A cubic polynomial has a single root at x = ${p.r1}, a double root at x = ${p.r2}, and y-intercept (0, ${y0}). What is its equation?`;
    },
    correct: p => `P(x) = ${p.a === 1 ? "" : p.a}(x − ${p.r1})(x − ${p.r2})²`,
    wrong: p => [
      `P(x) = ${p.a === 1 ? "" : p.a}(x − ${p.r1})²(x − ${p.r2})`,
      `P(x) = −${p.a === 1 ? "" : p.a}(x − ${p.r1})(x − ${p.r2})²`,
      `P(x) = ${p.a === 1 ? "" : p.a}(x + ${p.r1})(x + ${p.r2})²`,
    ],
    diagram: p => ({
      type: "xy-graph",
      points: [
        { x: 0, y: p.a * (-p.r1) * (-p.r2) ** 2, label: "y-intercept" },
        { x: p.r1, y: 0 },
        { x: p.r2, y: 0 },
        { x: p.r2 + 1, y: p.a * (p.r2 + 1 - p.r1) },
      ],
      xTicks: [
        { value: p.r1, label: `r1=${p.r1}` },
        { value: p.r2, label: `r2=${p.r2}` },
      ],
      xLabel: "x",
      yLabel: "P(x)",
      shadeArea: false,
      description: `Cubic polynomial graph with zeros at x = ${p.r1} (cross) and x = ${p.r2} (tangent).`,
    }) },

  { type: "frq", id: "Q-polynomials-factored-eval-frq", unit: "Q", diff: "h", label: "",
    gen: r => ({
      r1: r.pick([-3, -2, -1, 1]),
      r2: r.pick([2, 3, 4]),
      a: r.pick([-2, 2, 3]),
      evalX: r.pick([0, 1, 5]),
    }),
    ok: p => p.evalX !== p.r1 && p.evalX !== p.r2 && p.a * (p.evalX - p.r1) * (p.evalX - p.r2) ** 2 !== 0,
    example: { r1: -1, r2: 3, a: 2, evalX: 5 },
    text: p => {
      const yInt = p.a * (-p.r1) * (-p.r2) ** 2;
      return `A cubic polynomial P(x) has a single zero at x = ${p.r1}, a tangent zero of multiplicity 2 at x = ${p.r2}, and passes through (0, ${yInt}). Find P(${p.evalX}).`;
    },
    answer: p => p.a * (p.evalX - p.r1) * (p.evalX - p.r2) ** 2 },

  // ================================================================== Q-radicals (3 MC + 3 FRQ)
  { type: "mc", id: "Q-radicals-domain-range-mc", unit: "Q", diff: "e",
    gen: r => ({
      a: r.pick([-3, -2, 2, 3]),
      b: r.pick([-2, -1, 1, 2]),
      h: r.int(1, 7),
      k: r.int(-6, 6),
    }),
    ok: p => p.k !== 0,
    example: { a: -2, b: 1, h: 4, k: 5 },
    text: p => {
      const inner = p.b === 1 ? `x − ${p.h}` : p.b === -1 ? `−(x − ${p.h})` : `${p.b}(x − ${p.h})`;
      return `What are the domain and range of y = ${p.a}√(${inner}) ${p.k > 0 ? `+ ${p.k}` : `− ${Math.abs(p.k)}`}?`;
    },
    correct: p => `Domain: ${p.b > 0 ? `x ≥ ${p.h}` : `x ≤ ${p.h}`}; Range: ${p.a > 0 ? `y ≥ ${p.k}` : `y ≤ ${p.k}`}`,
    wrong: p => [
      `Domain: ${p.b > 0 ? `x ≤ ${p.h}` : `x ≥ ${p.h}`}; Range: ${p.a > 0 ? `y ≥ ${p.k}` : `y ≤ ${p.k}`}`,
      `Domain: ${p.b > 0 ? `x ≥ ${p.h}` : `x ≤ ${p.h}`}; Range: ${p.a > 0 ? `y ≤ ${p.k}` : `y ≥ ${p.k}`}`,
      `Domain: x ≥ ${p.k}; Range: y ≥ ${p.h}`,
    ] },

  { type: "frq", id: "Q-radicals-find-basic-frq", unit: "Q", diff: "e", label: "",
    gen: r => ({
      a: r.pick([2, 3, 4, 5]),
      xAns: r.int(2, 12),
      b: r.int(-9, 9),
      cShift: r.int(1, 5),
    }),
    ok: p => {
      const rhs = Math.floor(Math.sqrt(p.a * p.xAns + p.b));
      return p.b !== 0 && p.a * p.xAns + p.b > 4 && (p.a * p.xAns + p.b) === rhs * rhs && p.xAns !== 0;
    },
    example: { a: 2, xAns: 6, b: 4, cShift: 2 },
    text: p => {
      const rad = Math.sqrt(p.a * p.xAns + p.b);
      return `Solve √(${p.a}x ${p.b > 0 ? `+ ${p.b}` : `− ${Math.abs(p.b)}`}) + ${p.cShift} = ${rad + p.cShift} for x.`;
    },
    answer: p => p.xAns },

  { type: "mc", id: "Q-radicals-extraneous-root-mc", unit: "Q", diff: "m",
    gen: r => ({
      rGood: r.int(4, 10),
      rBad: r.int(-3, 2),
    }),
    ok: p => {
      // Equation: sqrt(a*x + b) = x - c, roots rGood (> c) and rBad (< c)
      // Pick c between rBad and rGood, (x - c)^2 = a*x + b => x^2 - (2c + a)x + (c^2 - b) = 0
      const c = p.rBad + 1;
      const a = p.rGood + p.rBad - 2 * c;
      const b = c * c - p.rGood * p.rBad;
      return a > 1 && b > 0 && p.rGood > c && p.rBad < c;
    },
    example: { rGood: 7, rBad: 0 },
    text: p => {
      const c = p.rBad + 1;
      const a = p.rGood + p.rBad - 2 * c;
      const b = c * c - p.rGood * p.rBad;
      return `When solving √(${a}x + ${b}) = x ${c >= 0 ? `− ${c}` : `+ ${Math.abs(c)}`} by squaring both sides, which value is an extraneous root?`;
    },
    correct: p => `x = ${p.rBad}`,
    wrong: p => [
      `x = ${p.rGood}`,
      `x = ${p.rBad === 0 ? p.rGood + 1 : p.rGood + p.rBad}`,
      "No extraneous root exists",
    ],
  },

  { type: "frq", id: "Q-radicals-linear-rhs-frq", unit: "Q", diff: "m", label: "",
    gen: r => ({
      rGood: r.int(5, 14),
      rBad: r.int(-4, 2),
      offset: r.int(1, 3),
    }),
    ok: p => {
      const c = p.rBad + p.offset;
      const a = p.rGood + p.rBad - 2 * c;
      const b = c * c - p.rGood * p.rBad;
      return a >= 2 && b !== 0 && p.rGood > c && p.rBad < c;
    },
    example: { rGood: 9, rBad: 0, offset: 2 },
    text: p => {
      const c = p.rBad + p.offset;
      const a = p.rGood + p.rBad - 2 * c;
      const b = c * c - p.rGood * p.rBad;
      return `Find the valid solution for x in the radical equation √(${a}x ${b > 0 ? `+ ${b}` : `− ${Math.abs(b)}`}) = x ${c > 0 ? `− ${c}` : c < 0 ? `+ ${Math.abs(c)}` : ""}.`;
    },
    answer: p => p.rGood },

  { type: "mc", id: "Q-radicals-invariant-points-mc", unit: "Q", diff: "h",
    gen: r => ({
      m: r.pick([1, 2, 3, 4]),
      k: r.int(1, 6),
    }),
    example: { m: 2, k: 4 },
    text: p => `For f(x) = ${p.m === 1 ? "" : p.m}x − ${p.m * p.k}, at what values of x are the points invariant between y = f(x) and y = √(f(x))?`,
    correct: p => `x = ${n(p.k)} and x = ${n(p.k + 1 / p.m)}`,
    wrong: p => [
      `x = ${n(p.k)} only`,
      `x = ${n(p.k - 1 / p.m)} and x = ${n(p.k)}`,
      `x = 0 and x = 1`,
    ] },

  { type: "frq", id: "Q-radicals-double-radical-frq", unit: "Q", diff: "h", label: "",
    gen: r => ({
      xAns: r.int(3, 15),
      u: r.int(1, 4),
    }),
    ok: p => {
      // sqrt(x + a) - sqrt(x - b) = 1 where sqrt(x - b) = u => sqrt(x + a) = u + 1
      const v = p.u + 1;
      const b = p.xAns - p.u * p.u;
      const a = v * v - p.xAns;
      return a >= 1 && b >= 1;
    },
    example: { xAns: 7, u: 2 },
    text: p => {
      const v = p.u + 1;
      const b = p.xAns - p.u * p.u;
      const a = v * v - p.xAns;
      return `Solve √(x + ${a}) − √(x − ${b}) = 1 for x.`;
    },
    answer: p => p.xAns },

  // ================================================================== Q-rationals (3 MC + 3 FRQ)
  { type: "mc", id: "Q-rationals-asymptotes-mc", unit: "Q", diff: "e",
    gen: r => ({
      a: r.pick([2, 3, 4, 5, 6]),
      b: r.int(1, 7),
      h: r.pick([-5, -4, -3, -2, 2, 3, 4, 5]),
    }),
    ok: p => p.a !== Math.abs(p.h),
    example: { a: 4, b: 3, h: 2 },
    text: p => `What are the vertical and horizontal asymptotes of y = (${p.a}x + ${p.b}) / (${factorStr(p.h)})?`,
    correct: p => `VA: x = ${p.h}; HA: y = ${p.a}`,
    wrong: p => [
      `VA: x = ${-p.h}; HA: y = ${p.a}`,
      `VA: x = ${p.h}; HA: y = 0`,
      `VA: x = ${p.a}; HA: y = ${p.h}`,
    ] },

  { type: "frq", id: "Q-rationals-hole-y-frq", unit: "Q", diff: "e", label: "",
    gen: r => ({
      h: r.pick([-4, -3, -2, 2, 3, 4]),
      b: r.int(1, 6),
      k: r.pick([1, 2, 3]),
    }),
    ok: p => {
      const yHole = p.k * p.h + p.b;
      return p.h !== p.b && yHole !== 0;
    },
    example: { h: 3, b: 2, k: 2 },
    text: p => {
      // f(x) = (k*x + b)(x - h) / (x - h) expanded
      const num1 = p.k;
      const num2 = p.b - p.k * p.h;
      const num3 = -p.b * p.h;
      return `The rational function f(x) = (${num1 === 1 ? "" : num1}x² ${termSigned(num2, "x")} ${termSigned(num3)}) / (${factorStr(p.h)}) has a removable point of discontinuity (hole). What is the y-coordinate of this hole?`;
    },
    answer: p => p.k * p.h + p.b },

  { type: "mc", id: "Q-rationals-classify-discontinuity-mc", unit: "Q", diff: "m",
    gen: r => ({
      h: r.int(2, 6),
      v: r.int(-5, -1),
      c: r.int(1, 5),
    }),
    example: { h: 3, v: -2, c: 4 },
    text: p => `For f(x) = [(x − ${p.h})(x + ${p.c})] / [(x − ${p.h})(x + ${Math.abs(p.v)})], classify the discontinuities at x = ${p.h} and x = ${p.v}.`,
    correct: p => `Hole at x = ${p.h}; vertical asymptote at x = ${p.v}`,
    wrong: p => [
      `Vertical asymptote at x = ${p.h}; hole at x = ${p.v}`,
      `Vertical asymptotes at both x = ${p.h} and x = ${p.v}`,
      `Holes at both x = ${p.h} and x = ${p.v}`,
    ] },

  { type: "frq", id: "Q-rationals-find-eq-frq", unit: "Q", diff: "m", label: "",
    gen: r => ({
      h: r.int(1, 6),
      a: r.pick([6, 8, 10, 12, 15, 18]),
      b: r.pick([-4, -3, -2, 2, 3, 4]),
      q: r.pick([2, 3, 4, 6]),
    }),
    ok: p => {
      if (p.a % p.q !== 0) return false;
      const d = p.a / p.q;
      const xAns = p.h + d;
      return xAns !== 0 && (p.b + p.q) !== 0 && p.b + p.q !== p.b;
    },
    example: { h: 2, a: 12, b: 3, q: 4 },
    text: p => `Solve ${p.a} / (x − ${p.h}) ${p.b > 0 ? `+ ${p.b}` : `− ${Math.abs(p.b)}`} = ${p.b + p.q} for x.`,
    answer: p => p.h + p.a / p.q },

  { type: "mc", id: "Q-rationals-hole-coords-mc", unit: "Q", diff: "h",
    gen: r => ({
      h: r.int(2, 6),
      a: r.int(1, 5),
      d: r.int(1, 4),
    }),
    ok: p => p.h !== p.d && (p.h + p.a) !== (p.h + p.d),
    example: { h: 3, a: 2, d: 1 },
    text: p => {
      const n1 = p.a - p.h, n0 = -p.a * p.h;
      const d1 = p.d - p.h, d0 = -p.d * p.h;
      const numY = p.h + p.a, denY = p.h + p.d;
      return `Find the exact coordinates of the hole in f(x) = (x² ${termSigned(n1, "x")} ${termSigned(n0)}) / (x² ${termSigned(d1, "x")} ${termSigned(d0)}).`;
    },
    correct: p => {
      const g = (x, y) => (y === 0 ? x : g(y, x % y));
      const num = p.h + p.a, den = p.h + p.d;
      const div = g(num, den);
      const frac = den / div === 1 ? `${num / div}` : `${num / div}/${den / div}`;
      return `(${p.h}, ${frac})`;
    },
    wrong: p => [
      `(${-p.h}, ${p.a}/${p.d})`,
      `(0, ${n(p.a / p.d)})`,
      `(${p.h}, 0)`,
    ] },

  { type: "frq", id: "Q-rationals-find-sum-frq", unit: "Q", diff: "h", label: "",
    gen: r => ({
      a: r.pick([2, 3, 4, 6]),
      b: r.pick([2, 3, 4, 6]),
      d: r.pick([1, 2, 3]),
      xAns: r.int(2, 9),
    }),
    ok: p => {
      // Solve a / x + b / (x + d) = target where numerator/den simplify cleanly, OR work rate problem
      // Actually pick integer k1, k2 where a = k1 * xAns, b = k2 * (xAns + d), rhs = k1 + k2
      // That's 100% clean integer and checks xAns > 0! Let's constrain xAns so quadratic has unique positive root
      const val = p.a * (p.xAns + p.d) + p.b * p.xAns;
      const den = p.xAns * (p.xAns + p.d);
      return Number.isInteger(val / den) && (val / den) > 0;
    },
    example: { a: 6, b: 4, d: 2, xAns: 2 },
    text: p => {
      const rhs = (p.a * (p.xAns + p.d) + p.b * p.xAns) / (p.xAns * (p.xAns + p.d));
      return `Find the positive solution x to the rational equation ${p.a}/x + ${p.b}/(x + ${p.d}) = ${rhs}.`;
    },
    answer: p => p.xAns },
];
