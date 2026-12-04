"use strict";
const { n, f1, f2, rnd, aan } = require("../template-engine");

const shiftText = (v, posWord, negWord) => `${Math.abs(v)} units ${v > 0 ? posWord : negWord}`;
const signedConst = (c, varStr = "x") => (c > 0 ? `${varStr} − ${c}` : `${varStr} + ${Math.abs(c)}`);
const plusK = k => (k > 0 ? `+ ${k}` : `− ${Math.abs(k)}`);

module.exports = [
  // ================================================================== T-shifts-reflections (3 MC + 3 FRQ)
  { type: "mc", id: "T-shifts-reflections-shift-equation-mc", unit: "T", diff: "e",
    gen: r => ({
      h: r.pick([-5, -4, -3, -2, 2, 3, 4, 5]),
      k: r.pick([-6, -4, -3, -2, 2, 3, 4, 6]),
    }),
    ok: p => Math.abs(p.h) !== Math.abs(p.k),
    example: { h: 3, k: -4 },
    text: p => `The graph of y = f(x) is translated ${shiftText(p.h, "right", "left")} and ${shiftText(p.k, "up", "down")}. What is the equation of the transformed function?`,
    correct: p => `y = f(${signedConst(p.h)}) ${plusK(p.k)}`,
    wrong: p => [
      `y = f(${signedConst(-p.h)}) ${plusK(p.k)}`,
      `y = f(${signedConst(p.h)}) ${plusK(-p.k)}`,
      `y = f(${signedConst(p.k)}) ${plusK(p.h)}`,
    ] },

  { type: "frq", id: "T-shifts-reflections-point-y-frq", unit: "T", diff: "e", label: "",
    gen: r => ({
      x0: r.int(-5, 5),
      y0: r.int(-6, 6),
      h: r.int(-4, 4),
      k: r.int(-7, 7),
      refX: r.pick([true, false]),
    }),
    ok: p => {
      const yNew = (p.refX ? -p.y0 : p.y0) + p.k;
      return p.y0 !== 0 && p.k !== 0 && yNew !== 0;
    },
    example: { x0: 2, y0: 5, h: 3, k: -2, refX: true },
    text: p => `The point (${p.x0}, ${p.y0}) lies on the graph of y = f(x). What is the y-coordinate of the corresponding image point on ${p.refX ? "y = −f" : "y = f"}(${signedConst(p.h)}) ${plusK(p.k)}?`,
    answer: p => (p.refX ? -p.y0 : p.y0) + p.k },

  { type: "mc", id: "T-shifts-reflections-vertex-graph-mc", unit: "T", diff: "m",
    gen: r => ({
      h: r.int(2, 6),
      k: r.int(1, 5),
      a: r.pick([1, -1]),
    }),
    example: { h: 4, k: 2, a: 1 },
    text: p => `The graph shown is obtained by shifting y = ${p.a === 1 ? "" : "−"}|x| so its corner vertex sits at (${p.h}, ${p.k}). Which equation represents this graph?`,
    correct: p => `y = ${p.a === 1 ? "" : "−"}|x − ${p.h}| + ${p.k}`,
    wrong: p => [
      `y = ${p.a === 1 ? "" : "−"}|x + ${p.h}| + ${p.k}`,
      `y = ${p.a === 1 ? "" : "−"}|x − ${p.h}| − ${p.k}`,
      `y = ${p.a === 1 ? "−" : ""}|x − ${p.h}| + ${p.k}`,
    ],
    diagram: p => ({
      type: "xy-graph",
      points: [
        { x: 0, y: p.k + p.a * p.h },
        { x: p.h, y: p.k, label: `vertex (${p.h}, ${p.k})` },
        { x: p.h + 3, y: p.k + p.a * 3 },
      ],
      xTicks: [{ value: p.h, label: String(p.h) }],
      yTicks: [{ value: p.k, label: String(p.k) }],
      xLabel: "x",
      yLabel: "y",
      shadeArea: false,
      description: `Absolute-value V-graph with vertex at (${p.h}, ${p.k}).`,
    }) },

  { type: "frq", id: "T-shifts-reflections-point-x-frq", unit: "T", diff: "m", label: "",
    gen: r => ({
      x0: r.int(-8, 8),
      y0: r.int(-6, 6),
      h: r.pick([-5, -4, -3, -2, 2, 3, 4, 5]),
      k: r.pick([-4, -3, 3, 4]),
    }),
    ok: p => p.x0 !== 0 && -p.x0 + p.h !== 0,
    example: { x0: 4, y0: 3, h: -2, k: 5 },
    text: p => `A function g is defined by g(x) = f(−(x ${p.h > 0 ? `− ${p.h}` : `+ ${Math.abs(p.h)}`})) + ${p.k}. If (${p.x0}, ${p.y0}) is a point on y = f(x), what is the x-coordinate of its image on y = g(x)?`,
    answer: p => -p.x0 + p.h },

  { type: "mc", id: "T-shifts-reflections-invariant-reflection-mc", unit: "T", diff: "h",
    gen: r => ({
      m: r.pick([2, 3, 4, -2, -3]),
      b: r.pick([-8, -6, -4, 4, 6, 8]),
      axis: r.pick(["x-axis", "y-axis", "line y = x"]),
    }),
    ok: p => p.b % p.m === 0 && (p.axis !== "line y = x" || p.m !== 1),
    example: { m: 2, b: -6, axis: "x-axis" },
    text: p => {
      const bStr = p.b > 0 ? `+ ${p.b}` : `− ${Math.abs(p.b)}`;
      return `For the linear function f(x) = ${p.m}x ${bStr}, which point remains invariant when the graph is reflected across the ${p.axis}?`;
    },
    correct: p => {
      if (p.axis === "x-axis") return `(${n(-p.b / p.m)}, 0)`;
      if (p.axis === "y-axis") return `(0, ${p.b})`;
      const v = p.b / (1 - p.m);
      return `(${n(v)}, ${n(v)})`;
    },
    wrong: p => {
      const xInt = n(-p.b / p.m);
      const yInt = p.b;
      const diag = n(p.b / (1 - p.m));
      const all = [
        `(${xInt}, 0)`,
        `(0, ${yInt})`,
        `(${diag}, ${diag})`,
        `(${n(p.b / p.m)}, 0)`,
      ];
      const corr = p.axis === "x-axis" ? all[0] : p.axis === "y-axis" ? all[1] : all[2];
      return [...new Set(all.filter(c => c !== corr))].slice(0, 3);
    } },

  { type: "frq", id: "T-shifts-reflections-two-steps-frq", unit: "T", diff: "h", label: "",
    gen: r => ({
      x0: r.int(-7, 7),
      y0: r.int(-7, 7),
      h: r.int(-5, 5),
      k: r.int(-5, 5),
    }),
    ok: p => p.h !== 0 && p.k !== 0 && (-p.x0 + p.h) !== 0 && (-p.y0 + p.k) !== 0 && (p.x0 - p.y0 + p.k - p.h) !== 0,
    example: { x0: 3, y0: 5, h: 4, k: 2 },
    text: p => `The point (${p.x0}, ${p.y0}) on y = f(x) is reflected across the y-axis, translated ${shiftText(p.h, "right", "left")}, reflected across the x-axis, and translated ${shiftText(p.k, "up", "down")} to reach image point (x′, y′). What is the sum x′ + y′?`,
    answer: p => (-p.x0 + p.h) + (-p.y0 + p.k) },

  // ================================================================== T-stretches-inverses (3 MC + 3 FRQ)
  { type: "mc", id: "T-stretches-inverses-stretch-desc-mc", unit: "T", diff: "e",
    gen: r => ({
      a: r.pick([2, 3, 4]),
      b: r.pick([2, 3, 5]),
    }),
    ok: p => p.a !== p.b,
    example: { a: 3, b: 2 },
    text: p => `Relative to y = f(x), the graph of y = ${p.a}f(${p.b}x) undergoes which vertical and horizontal stretches?`,
    correct: p => `Vertical stretch by factor ${p.a}; horizontal stretch by factor 1/${p.b}`,
    wrong: p => [
      `Vertical stretch by factor ${p.a}; horizontal stretch by factor ${p.b}`,
      `Vertical stretch by factor 1/${p.a}; horizontal stretch by factor ${p.b}`,
      `Vertical stretch by factor 1/${p.a}; horizontal stretch by factor 1/${p.b}`,
    ] },

  { type: "frq", id: "T-stretches-inverses-stretch-point-frq", unit: "T", diff: "e", label: "",
    gen: r => ({
      b: r.pick([2, 3, 4]),
      k0: r.pick([-4, -3, -2, -1, 1, 2, 3, 4]),
      y0: r.pick([-6, -4, -3, 3, 4, 6]),
      a: r.pick([2, 3, -2]),
      h: r.int(-4, 4),
    }),
    ok: p => {
      const x0 = p.b * p.k0;
      const xNew = p.k0 + p.h;
      const yNew = p.a * p.y0;
      return xNew !== 0 && x0 !== 0 && yNew !== 0;
    },
    example: { b: 3, k0: 2, y0: 4, a: 2, h: -1 },
    text: p => `The point (${p.b * p.k0}, ${p.y0}) lies on the graph of y = f(x). What is the x-coordinate of its image on y = ${p.a}f(${p.b}(${signedConst(p.h)}))?`,
    answer: p => p.k0 + p.h },

  { type: "mc", id: "T-stretches-inverses-domain-restrict-mc", unit: "T", diff: "m",
    gen: r => ({
      h: r.int(-6, 6),
      k: r.int(-5, 5),
      side: r.pick(["x ≥", "x ≤"]),
    }),
    ok: p => p.h !== 0 && p.k !== 0,
    example: { h: 4, k: -3, side: "x ≥" },
    text: p => `The graph of f(x) = (${signedConst(p.h)})² ${plusK(p.k)} is not one-to-one over ℝ. Which domain restriction makes its inverse f⁻¹(x) a function?`,
    correct: p => `${p.side} ${p.h}`,
    wrong: p => [
      `${p.side} ${-p.h}`,
      `${p.side} ${p.k}`,
      `${p.side} ${p.h + p.k === p.h ? p.h + 1 : p.h + p.k}`,
    ] },

  { type: "frq", id: "T-stretches-inverses-eval-inverse-frq", unit: "T", diff: "m", label: "",
    gen: r => ({
      m: r.pick([2, 3, 4, 5, -2, -3]),
      c: r.int(-9, 9),
      xAns: r.pick([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]),
    }),
    ok: p => {
      const yVal = p.m * p.xAns + p.c;
      return p.c !== 0 && yVal !== 0 && yVal !== p.xAns;
    },
    example: { m: 3, c: -4, xAns: 5 },
    text: p => `Let f(x) = ${p.m}x ${p.c > 0 ? `+ ${p.c}` : `− ${Math.abs(p.c)}`}. Evaluate f⁻¹(${p.m * p.xAns + p.c}).`,
    answer: p => p.xAns },

  { type: "mc", id: "T-stretches-inverses-inverse-formula-mc", unit: "T", diff: "h",
    gen: r => ({
      a: r.pick([2, 3, 4]),
      h: r.int(1, 6),
      k: r.int(1, 6),
    }),
    ok: p => p.h !== p.k && p.a !== p.h,
    example: { a: 2, h: 3, k: 5 },
    text: p => `Consider f(x) = ${p.a}√(x − ${p.h}) + ${p.k} for x ≥ ${p.h}. Which expression represents the inverse function f⁻¹(x) with its domain?`,
    correct: p => `f⁻¹(x) = ((x − ${p.k}) / ${p.a})² + ${p.h}, x ≥ ${p.k}`,
    wrong: p => [
      `f⁻¹(x) = ((x + ${p.k}) / ${p.a})² − ${p.h}, x ≥ ${-p.k}`,
      `f⁻¹(x) = ((x − ${p.k}) / ${p.a})² + ${p.h}, x ≥ ${p.h}`,
      `f⁻¹(x) = (${p.a}(x − ${p.k}))² + ${p.h}, x ≥ ${p.k}`,
    ] },

  { type: "frq", id: "T-stretches-inverses-inverse-transformed-frq", unit: "T", diff: "h", label: "",
    gen: r => ({
      x0: r.pick([-4, -3, -2, 2, 3, 4]),
      y0: r.pick([-6, -3, 3, 6, 9]),
      a: r.pick([2, 3]),
      b: r.pick([2, 3]),
      k: r.int(-4, 4),
    }),
    ok: p => {
      const gx = p.a * p.y0 + p.k;
      return p.k !== 0 && gx !== 0 && p.x0 % p.b === 0;
    },
    example: { x0: 4, y0: 3, a: 2, b: 2, k: 5 },
    text: p => `The point (${p.x0}, ${p.y0}) lies on the invertible function y = f(x). If g(x) = ${p.a}f(${p.b}x) ${plusK(p.k)}, what is the value of g⁻¹(${p.a * p.y0 + p.k})?`,
    answer: p => p.x0 / p.b },

  // ================================================================== T-compositions (3 MC + 3 FRQ)
  { type: "mc", id: "T-compositions-combine-eval-mc", unit: "T", diff: "e",
    gen: r => ({
      a: r.int(2, 5),
      b: r.int(-5, 5),
      c: r.int(1, 4),
      d: r.int(1, 6),
      x: r.int(2, 5),
    }),
    ok: p => {
      const fx = p.a * p.x + p.b;
      const gx = p.x * p.x - p.d;
      return p.b !== 0 && fx !== 0 && gx !== 0 && fx !== gx && fx * gx !== fx + gx;
    },
    example: { a: 3, b: -2, c: 1, d: 3, x: 4 },
    text: p => `Given f(x) = ${p.a}x ${plusK(p.b)} and g(x) = x² − ${p.d}, evaluate (f · g)(${p.x}).`,
    answer: p => (p.a * p.x + p.b) * (p.x * p.x - p.d),
    wrong: p => {
      const fx = p.a * p.x + p.b;
      const gx = p.x * p.x - p.d;
      return [fx + gx, p.a * gx + p.b, gx * gx - p.d];
    } },

  { type: "frq", id: "T-compositions-fog-eval-frq", unit: "T", diff: "e", label: "",
    gen: r => ({
      a: r.pick([-3, -2, 2, 3, 4]),
      b: r.int(-6, 6),
      c: r.int(1, 4),
      d: r.int(-5, 5),
      x: r.int(-3, 4),
    }),
    ok: p => {
      const gx = p.c * p.x + p.d;
      const ans = p.a * gx + p.b;
      return p.b !== 0 && p.d !== 0 && ans !== 0;
    },
    example: { a: 3, b: -4, c: 2, d: 1, x: 3 },
    text: p => `Let f(x) = ${p.a}x ${plusK(p.b)} and g(x) = ${p.c === 1 ? "" : p.c}x ${plusK(p.d)}. Find the value of f(g(${p.x})).`,
    answer: p => p.a * (p.c * p.x + p.d) + p.b },

  { type: "mc", id: "T-compositions-quotient-domain-mc", unit: "T", diff: "m",
    gen: r => ({
      h: r.int(1, 8),
      r0: r.int(3, 12),
    }),
    ok: p => p.r0 > p.h + 1,
    example: { h: 2, r0: 7 },
    text: p => `Let f(x) = √(x − ${p.h}) and g(x) = x − ${p.r0}. What is the domain of (f / g)(x)?`,
    correct: p => `x ≥ ${p.h}, x ≠ ${p.r0}`,
    wrong: p => [
      `x ≥ ${p.h}`,
      `x > ${p.r0}`,
      `x ≥ ${p.r0}, x ≠ ${p.h}`,
    ] },

  { type: "frq", id: "T-compositions-find-fog-frq", unit: "T", diff: "m", label: "",
    gen: r => ({
      m: r.pick([2, 3, 4, 5]),
      b: r.int(-7, 7),
      k: r.int(1, 6),
      xAns: r.int(1, 6),
    }),
    ok: p => {
      const inner = p.xAns * p.xAns + p.k;
      const target = p.m * inner + p.b;
      return p.b !== 0 && target > 0;
    },
    example: { m: 2, b: -3, k: 4, xAns: 3 },
    text: p => `Given f(x) = ${p.m}x ${plusK(p.b)} and g(x) = x² + ${p.k} (with x > 0), find the positive value of x such that f(g(x)) = ${p.m * (p.xAns * p.xAns + p.k) + p.b}.`,
    answer: p => p.xAns },

  { type: "mc", id: "T-compositions-domain-fog-mc", unit: "T", diff: "h",
    gen: r => ({
      h: r.int(2, 10),
      a: r.pick([1, 4, 9]),
    }),
    example: { h: 5, a: 4 },
    text: p => `Let f(x) = √(x − ${p.h}) and g(x) = x² − ${p.a}. Which domain represents all real values of x for (f ∘ g)(x) = f(g(x))?`,
    correct: p => `|x| ≥ √${p.h + p.a}`,
    wrong: p => [
      `x ≥ ${p.h}`,
      `|x| ≤ √${p.h + p.a}`,
      `x ≥ ${p.h + p.a}`,
    ] },

  { type: "frq", id: "T-compositions-triple-eval-frq", unit: "T", diff: "h", label: "",
    gen: r => ({
      a: r.int(2, 6),
      b: r.int(1, 5),
      c: r.int(1, 4),
      x: r.int(1, 4),
    }),
    ok: p => {
      const hx = p.c * p.x + 1;
      const ghx = hx * hx;
      return p.a * ghx - p.b !== 0;
    },
    example: { a: 2, b: 5, c: 2, x: 1 },
    text: p => `If f(x) = ${p.a}x − ${p.b}, g(x) = x², and h(x) = ${p.c === 1 ? "" : p.c}x + 1, evaluate (f ∘ g ∘ h)(${p.x}).`,
    answer: p => {
      const hx = p.c * p.x + 1;
      return p.a * hx * hx - p.b;
    } },
];
