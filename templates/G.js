"use strict";
const { n, rnd } = require("../template-engine");

const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
const radFrac = (deg) => {
  const num = deg, den = 180;
  const g = gcd(Math.abs(num), den);
  const rn = num / g, rd = den / g;
  if (rd === 1) return rn === 1 ? "π" : `${rn}π`;
  return `${rn === 1 ? "" : rn}π/${rd}`;
};

const SPECIAL_ANGLES = [
  { deg: 30, rad: "π/6", q: 1, sin: "1/2", cos: "√3/2", tan: "1/√3" },
  { deg: 45, rad: "π/4", q: 1, sin: "√2/2", cos: "√2/2", tan: "1" },
  { deg: 60, rad: "π/3", q: 1, sin: "√3/2", cos: "1/2", tan: "√3" },
  { deg: 120, rad: "2π/3", q: 2, sin: "√3/2", cos: "−1/2", tan: "−√3" },
  { deg: 135, rad: "3π/4", q: 2, sin: "√2/2", cos: "−√2/2", tan: "−1" },
  { deg: 150, rad: "5π/6", q: 2, sin: "1/2", cos: "−√3/2", tan: "−1/√3" },
  { deg: 210, rad: "7π/6", q: 3, sin: "−1/2", cos: "−√3/2", tan: "1/√3" },
  { deg: 225, rad: "5π/4", q: 3, sin: "−√2/2", cos: "−√2/2", tan: "1" },
  { deg: 240, rad: "4π/3", q: 3, sin: "−√3/2", cos: "−1/2", tan: "√3" },
  { deg: 300, rad: "5π/3", q: 4, sin: "−√3/2", cos: "1/2", tan: "−√3" },
  { deg: 315, rad: "7π/4", q: 4, sin: "−√2/2", cos: "√2/2", tan: "−1" },
  { deg: 330, rad: "11π/6", q: 4, sin: "−1/2", cos: "√3/2", tan: "−1/√3" },
];

module.exports = [
  // ================================================================== G-unit-circle (3 MC + 3 FRQ)
  { type: "mc", id: "G-unit-circle-deg-to-rad-mc", unit: "G", diff: "e",
    gen: r => ({ deg: r.pick([120, 135, 150, 210, 225, 240, 270, 300, 315, 330]) }),
    example: { deg: 210 },
    text: p => `Convert ${p.deg}° to exact radian measure in terms of π.`,
    correct: p => radFrac(p.deg),
    wrong: p => [radFrac(p.deg + 30), radFrac(p.deg - 30), radFrac(360 - p.deg)] },

  { type: "frq", id: "G-unit-circle-arc-length-frq", unit: "G", diff: "e", label: "cm", tol: 0.02,
    gen: r => ({
      rCm: r.int(5, 18),
      thetaDeg: r.pick([30, 45, 60, 90, 120, 135, 150, 240]),
    }),
    example: { rCm: 12, thetaDeg: 150 },
    text: p => `A circle has radius ${p.rCm} cm. Find the arc length (in cm, rounded to 2 decimal places) subtended by a central angle of ${radFrac(p.thetaDeg)} radians.`,
    answer: p => p.rCm * (p.thetaDeg * Math.PI / 180) },

  { type: "mc", id: "G-unit-circle-exact-trig-mc", unit: "G", diff: "m",
    gen: r => ({
      ang: r.pick(SPECIAL_ANGLES.filter(a => a.q >= 2)),
      fn: r.pick(["sin", "cos", "tan"]),
    }),
    example: { ang: SPECIAL_ANGLES[4], fn: "cos" },
    text: p => `Find the exact value of ${p.fn}(${p.ang.rad}).`,
    correct: p => p.ang[p.fn],
    wrong: p => {
      const pool = ["1/2", "−1/2", "√2/2", "−√2/2", "√3/2", "−√3/2", "1", "−1", "√3", "−√3", "1/√3", "−1/√3"];
      const c = p.ang[p.fn];
      const opp = c.startsWith("−") ? c.slice(1) : `−${c}`;
      const list = [opp, ...pool.filter(v => v !== c && v !== opp)];
      return list.slice(0, 3);
    } },

  { type: "frq", id: "G-unit-circle-reference-angle-frq", unit: "G", diff: "m", label: "°",
    gen: r => ({
      ref: r.int(15, 78),
      quad: r.pick([2, 3, 4]),
      kRot: r.pick([0, 1, 2]),
    }),
    ok: p => p.ref !== 45 && p.ref !== 90 - p.ref,
    example: { ref: 38, quad: 3, kRot: 1 },
    text: p => {
      const base = p.quad === 2 ? 180 - p.ref : p.quad === 3 ? 180 + p.ref : 360 - p.ref;
      const deg = base + 360 * p.kRot;
      return `What is the reference angle (in degrees, between 0° and 90°) for an angle in standard position measuring ${deg}°?`;
    },
    answer: p => p.ref },

  { type: "mc", id: "G-unit-circle-terminal-point-mc", unit: "G", diff: "h",
    gen: r => {
      const [a, b, c] = r.pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]]);
      const q = r.pick([2, 3, 4]);
      const x = (q === 2 || q === 3) ? -a : a;
      const y = (q === 3 || q === 4) ? -b : b;
      const fn = r.pick(["sec", "csc", "cot"]);
      return { x, y, r: c, fn };
    },
    example: { x: -5, y: 12, r: 13, fn: "sec" },
    text: p => `The point P(${p.x}, ${p.y}) lies on the terminal arm of an angle θ in standard position. What is the exact value of ${p.fn}(θ)?`,
    correct: p => {
      const fmt = (num, den) => `${num * den < 0 ? "−" : ""}${Math.abs(num)}/${Math.abs(den)}`;
      return p.fn === "sec" ? fmt(p.r, p.x) : p.fn === "csc" ? fmt(p.r, p.y) : fmt(p.x, p.y);
    },
    wrong: p => {
      const fmt = (num, den) => {
        const s = num * den < 0 ? "−" : "";
        return `${s}${Math.abs(num)}/${Math.abs(den)}`;
      };
      const all = [
        fmt(p.r, p.x),
        fmt(p.r, p.y),
        fmt(p.x, p.y),
        fmt(p.y, p.r),
        fmt(p.x, p.r),
      ];
      const corr = p.fn === "sec" ? fmt(p.r, p.x) : p.fn === "csc" ? fmt(p.r, p.y) : fmt(p.x, p.y);
      return [...new Set(all.filter(v => v !== corr))].slice(0, 3);
    } },

  { type: "frq", id: "G-unit-circle-positive-coterminal-frq", unit: "G", diff: "h", label: "°",
    gen: r => ({
      theta: r.int(25, 340),
      turns: r.int(2, 4),
    }),
    example: { theta: 145, turns: 3 },
    text: p => `Find the smallest positive angle (in degrees, 0° ≤ θ < 360°) that is coterminal with −${p.turns * 360 - p.theta}°.`,
    answer: p => p.theta },

  // ================================================================== G-trig-graphs (3 MC + 3 FRQ)
  { type: "mc", id: "G-trig-graphs-amp-period-mc", unit: "G", diff: "e",
    gen: r => ({
      a: r.pick([-5, -4, -3, 3, 4, 5]),
      b: r.pick([2, 3, 4, 6]),
      d: r.int(1, 6),
    }),
    ok: p => Math.abs(p.a) !== p.b && Math.abs(p.a) !== p.d,
    example: { a: -4, b: 3, d: 2 },
    text: p => `What are the amplitude and period of y = ${p.a} sin(${p.b}x) + ${p.d}?`,
    correct: p => {
      const g = gcd(2, p.b);
      const per = p.b / g === 1 ? `${2 / g === 1 ? "" : 2 / g}π` : `${2 / g === 1 ? "" : 2 / g}π/${p.b / g}`;
      return `Amplitude ${Math.abs(p.a)}, period ${per}`;
    },
    wrong: p => {
      const g = gcd(2, p.b);
      const per = p.b / g === 1 ? `${2 / g === 1 ? "" : 2 / g}π` : `${2 / g === 1 ? "" : 2 / g}π/${p.b / g}`;
      return [
        `Amplitude ${p.a > 0 ? p.a : p.a}, period ${p.b}π`,
        `Amplitude ${p.d}, period ${per}`,
        `Amplitude ${Math.abs(p.a)}, period 2π·${p.b}`,
      ].map(s => (p.a < 0 && s.startsWith(`Amplitude ${p.a},`) ? `Amplitude ${p.a}, period ${per}` : s));
    } },

  { type: "frq", id: "G-trig-graphs-period-deg-frq", unit: "G", diff: "e", label: "°",
    gen: r => ({
      a: r.pick([2, 3, 4, 5]),
      b: r.pick([2, 3, 4, 5, 6, 8, 9, 10]),
      d: r.int(-5, 7),
    }),
    ok: p => 360 % p.b === 0,
    example: { a: 3, b: 4, d: -2 },
    text: p => `Find the period (in degrees) of the sinusoidal function y = ${p.a} cos(${p.b}x) ${p.d >= 0 ? `+ ${p.d}` : `− ${Math.abs(p.d)}`}.`,
    answer: p => 360 / p.b },

  { type: "mc", id: "G-trig-graphs-equation-from-maxmin-mc", unit: "G", diff: "m",
    gen: r => ({
      amp: r.int(2, 6),
      mid: r.int(3, 10),
      periodDen: r.pick([2, 3, 4]),
    }),
    ok: p => p.mid > p.amp && p.amp !== p.mid,
    example: { amp: 4, mid: 7, periodDen: 3 },
    text: p => `A cosine wave starts at a maximum of ${p.mid + p.amp} when x = 0, reaches a minimum of ${p.mid - p.amp}, and has a period of 2π/${p.periodDen}. Which equation models this curve?`,
    correct: p => `y = ${p.amp} cos(${p.periodDen}x) + ${p.mid}`,
    wrong: p => [
      `y = ${p.amp} sin(${p.periodDen}x) + ${p.mid}`,
      `y = ${p.mid} cos(${p.periodDen}x) + ${p.amp}`,
      `y = ${p.amp} cos(x/${p.periodDen}) + ${p.mid}`,
    ],
    diagram: p => ({
      type: "xy-graph",
      points: [
        { x: 0, y: p.mid + p.amp, label: "max" },
        { x: 1, y: p.mid },
        { x: 2, y: p.mid - p.amp, label: "min" },
        { x: 3, y: p.mid },
        { x: 4, y: p.mid + p.amp },
      ],
      xTicks: [{ value: 4, label: `2π/${p.periodDen}` }],
      yTicks: [
        { value: p.mid - p.amp, label: String(p.mid - p.amp) },
        { value: p.mid + p.amp, label: String(p.mid + p.amp) },
      ],
      xLabel: "x",
      yLabel: "y",
      shadeArea: false,
      description: `Cosine graph oscillating between minimum ${p.mid - p.amp} and maximum ${p.mid + p.amp}.`,
    }) },

  { type: "frq", id: "G-trig-graphs-midline-from-extrema-frq", unit: "G", diff: "m", label: "",
    gen: r => ({
      amp: r.int(2, 9),
      mid: r.int(2, 14),
    }),
    example: { amp: 5, mid: 11 },
    text: p => `A sinusoidal graph has a maximum y-value of ${p.mid + p.amp} and a minimum y-value of ${p.mid - p.amp}. What is the value of its vertical displacement (midline constant d)?`,
    answer: p => p.mid },

  { type: "mc", id: "G-trig-graphs-phase-shift-mc", unit: "G", diff: "h",
    gen: r => ({
      a: r.pick([2, 3, 4]),
      b: r.pick([2, 3, 4]),
      cDeg: r.pick([15, 20, 30, 45]),
      sign: r.pick(["−", "+"]),
    }),
    example: { a: 3, b: 2, cDeg: 30, sign: "−" },
    text: p => `What is the horizontal phase shift of y = ${p.a} sin(${p.b}x ${p.sign} ${p.b * p.cDeg}°)?`,
    correct: p => `${p.cDeg}° ${p.sign === "−" ? "right" : "left"}`,
    wrong: p => [
      `${p.b * p.cDeg}° ${p.sign === "−" ? "right" : "left"}`,
      `${p.cDeg}° ${p.sign === "−" ? "left" : "right"}`,
      `${p.b * p.cDeg}° ${p.sign === "−" ? "left" : "right"}`,
    ] },

  { type: "frq", id: "G-trig-graphs-ferris-height-frq", unit: "G", diff: "h", label: "m", tol: 0.02,
    gen: r => ({
      radius: r.pick([10, 12, 14, 16, 18, 20]),
      clear: r.pick([2, 3, 4]),
      period: r.pick([24, 30, 36, 48]),
      tFracNum: r.pick([1, 2, 3, 4]),
    }),
    ok: p => (p.tFracNum !== 1 && p.tFracNum !== 3) || true,
    example: { radius: 14, clear: 3, period: 24, tFracNum: 1 },
    text: p => {
      const t = (p.period * p.tFracNum) / 6;
      const hMin = p.clear;
      const mid = p.clear + p.radius;
      return `A Ferris wheel of radius ${p.radius} m sits ${hMin} m above the ground at its lowest point and completes one revolution every ${p.period} s. If a rider boards at the bottom (t = 0) and moves along h(t) = ${mid} − ${p.radius} cos(2πt / ${p.period}), what is the rider’s height (in m) at t = ${n(t)} s?`;
    },
    answer: p => {
      const t = (p.period * p.tFracNum) / 6;
      return p.clear + p.radius - p.radius * Math.cos(2 * Math.PI * t / p.period);
    } },

  // ================================================================== G-trig-equations (3 MC + 3 FRQ)
  { type: "mc", id: "G-trig-equations-sin-rad-mc", unit: "G", diff: "e",
    gen: r => ({
      kind: r.pick(["sinPos", "sinNeg", "cosPos", "cosNeg"]),
    }),
    example: { kind: "sinNeg" },
    text: p => {
      const promptMap = {
        sinPos: "Solve 2 sin(θ) − 1 = 0 for θ in [0, 2π).",
        sinNeg: "Solve 2 sin(θ) + √3 = 0 for θ in [0, 2π).",
        cosPos: "Solve √2 cos(θ) − 1 = 0 for θ in [0, 2π).",
        cosNeg: "Solve 2 cos(θ) + 1 = 0 for θ in [0, 2π).",
      };
      return promptMap[p.kind];
    },
    correct: p => ({
      sinPos: "π/6, 5π/6",
      sinNeg: "4π/3, 5π/3",
      cosPos: "π/4, 7π/4",
      cosNeg: "2π/3, 4π/3",
    }[p.kind]),
    wrong: p => ({
      sinPos: ["π/3, 2π/3", "7π/6, 11π/6", "π/6, 11π/6"],
      sinNeg: ["π/3, 2π/3", "7π/6, 11π/6", "2π/3, 4π/3"],
      cosPos: ["π/4, 3π/4", "3π/4, 5π/4", "π/6, 11π/6"],
      cosNeg: ["π/3, 5π/3", "5π/6, 7π/6", "2π/3, 5π/3"],
    }[p.kind]) },

  { type: "frq", id: "G-trig-equations-largest-deg-frq", unit: "G", diff: "e", label: "°",
    gen: r => ({
      fn: r.pick(["sin", "cos", "tan"]),
      sign: r.pick([-1, 1]),
      ref: r.pick([30, 45, 60]),
    }),
    example: { fn: "cos", sign: -1, ref: 60 },
    text: p => {
      const valStr = p.ref === 45
        ? (p.fn === "tan" ? (p.sign > 0 ? "1" : "−1") : (p.sign > 0 ? "√2/2" : "−√2/2"))
        : p.ref === 30
          ? (p.fn === "sin" ? (p.sign > 0 ? "1/2" : "−1/2") : p.fn === "cos" ? (p.sign > 0 ? "√3/2" : "−√3/2") : (p.sign > 0 ? "1/√3" : "−1/√3"))
          : (p.fn === "sin" ? (p.sign > 0 ? "√3/2" : "−√3/2") : p.fn === "cos" ? (p.sign > 0 ? "1/2" : "−1/2") : (p.sign > 0 ? "√3" : "−√3"));
      return `Find the largest solution θ (in degrees) to ${p.fn}(θ) = ${valStr} on 0° ≤ θ < 360°.`;
    },
    answer: p => {
      if (p.fn === "sin") return p.sign > 0 ? 180 - p.ref : 360 - p.ref;
      if (p.fn === "cos") return p.sign > 0 ? 360 - p.ref : 180 + p.ref;
      return p.sign > 0 ? 180 + p.ref : 360 - p.ref;
    } },

  { type: "mc", id: "G-trig-equations-count-solutions-mc", unit: "G", diff: "m",
    gen: r => ({
      k: r.pick([2, 3, 4, 5]),
      fn: r.pick(["sin", "cos"]),
      rhs: r.pick(["1/2", "−1/2", "0.4"]),
    }),
    example: { k: 3, fn: "sin", rhs: "1/2" },
    text: p => `How many solutions does ${p.fn}(${p.k}x) = ${p.rhs} have on the interval 0 ≤ x < 2π?`,
    answer: p => 2 * p.k,
    wrong: p => [p.k, 2 * p.k + 1, 2 * p.k - 1] },

  { type: "frq", id: "G-trig-equations-multiple-angle-sum-frq", unit: "G", diff: "m", label: "°",
    gen: r => ({
      k: r.pick([2, 3]),
      fn: r.pick(["sin", "cos"]),
      pos: r.pick([true, false]),
    }),
    example: { k: 2, fn: "sin", pos: true },
    text: p => `Find the sum (in degrees) of ALL solutions to ${p.fn}(${p.k}θ) = ${p.pos ? "1/2" : "−1/2"} on the interval 0° ≤ θ < 360°.`,
    answer: p => {
      // Base 180 / (2*k) ... actually let's sum explicitly so it's 100% exact!
      const baseAngles = p.fn === "sin"
        ? (p.pos ? [30, 150] : [210, 330])
        : (p.pos ? [60, 300] : [120, 240]);
      let total = 0;
      for (let m = 0; m < p.k; m++) {
        for (const a of baseAngles) total += (a + 360 * m) / p.k;
      }
      return total;
    } },

  { type: "mc", id: "G-trig-equations-quadratic-factored-mc", unit: "G", diff: "h",
    gen: r => ({
      variant: r.pick(["sinA", "cosA", "tanA"]),
    }),
    example: { variant: "sinA" },
    text: p => ({
      sinA: "Which set lists ALL solutions to 2 sin²(θ) − sin(θ) − 1 = 0 on 0 ≤ θ < 2π?",
      cosA: "Which set lists ALL solutions to 2 cos²(θ) + cos(θ) − 1 = 0 on 0 ≤ θ < 2π?",
      tanA: "Which set lists ALL solutions to tan²(θ) − 3 = 0 on 0 ≤ θ < 2π?",
    }[p.variant]),
    correct: p => ({
      sinA: "π/2, 7π/6, 11π/6",
      cosA: "π/3, π, 5π/3",
      tanA: "π/3, 2π/3, 4π/3, 5π/3",
    }[p.variant]),
    wrong: p => ({
      sinA: ["π/6, 5π/6, 3π/2", "π/2, 4π/3, 5π/3", "7π/6, 11π/6"],
      cosA: ["π/6, π, 11π/6", "2π/3, π, 4π/3", "π/3, 5π/3"],
      tanA: ["π/6, 5π/6, 7π/6, 11π/6", "π/3, 4π/3", "π/4, 3π/4, 5π/4, 7π/4"],
    }[p.variant]) },

  { type: "frq", id: "G-trig-equations-quadratic-deg-frq", unit: "G", diff: "h", label: "°",
    gen: r => ({
      fn: r.pick(["sin", "cos"]),
      signMid: r.pick([-1, 1]),
    }),
    example: { fn: "sin", signMid: -1 },
    text: p => {
      const midStr = p.signMid > 0 ? `+ ${p.fn}(θ)` : `− ${p.fn}(θ)`;
      return `Find the largest solution θ (in degrees, 0° ≤ θ < 360°) to 2 ${p.fn}²(θ) ${midStr} − 1 = 0.`;
    },
    answer: p => {
      if (p.fn === "sin") return p.signMid < 0 ? 330 : 270;
      return p.signMid > 0 ? 300 : 240;
    } },
];
