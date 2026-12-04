"use strict";
const { n, rnd } = require("../template-engine");

const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));

const PYTH_TRIPLES = [
  { a: 3, b: 4, c: 5 },
  { a: 5, b: 12, c: 13 },
  { a: 8, b: 15, c: 17 },
  { a: 7, b: 24, c: 25 },
];

module.exports = [
  // ================================================================== I-basic-identities (3 MC + 3 FRQ)
  { type: "mc", id: "I-basic-identities-simplify-mc", unit: "I", diff: "e",
    gen: r => ({
      mode: r.pick(["sinTan", "cosCot", "pythSec", "pythCsc"]),
    }),
    example: { mode: "sinTan" },
    text: p => ({
      sinTan: "Which expression is identically equal to (1 − cos²x) / sin x (where defined)?",
      cosCot: "Which expression is identically equal to (1 − sin²x) / cos x (where defined)?",
      pythSec: "Which expression is identically equal to sec²x − tan²x (where defined)?",
      pythCsc: "Which expression is identically equal to (sec²x − 1) / tan x (where defined)?",
    }[p.mode]),
    correct: p => ({
      sinTan: "sin x",
      cosCot: "cos x",
      pythSec: "1",
      pythCsc: "tan x",
    }[p.mode]),
    wrong: p => ({
      sinTan: ["cos x", "tan x", "−sin x"],
      cosCot: ["sin x", "cot x", "−cos x"],
      pythSec: ["−1", "sin²x", "2 tan²x"],
      pythCsc: ["cot x", "sec x", "csc x"],
    }[p.mode]) },

  { type: "frq", id: "I-basic-identities-quad-ratio-frq", unit: "I", diff: "e", label: "", tol: 0.02,
    gen: r => ({
      tr: r.pick(PYTH_TRIPLES),
      quad: r.pick([2, 3, 4]),
      giveSin: r.pick([true, false]),
    }),
    example: { tr: PYTH_TRIPLES[0], quad: 2, giveSin: true },
    text: p => {
      const qRoman = { 2: "II", 3: "III", 4: "IV" }[p.quad];
      const sinVal = (p.quad <= 2 ? "" : "−") + `${p.tr.a}/${p.tr.c}`;
      const cosVal = (p.quad === 4 ? "" : "−") + `${p.tr.b}/${p.tr.c}`;
      return p.giveSin
        ? `If sin(θ) = ${sinVal} and θ is in Quadrant ${qRoman}, find the value of tan(θ) (to 3 decimal places).`
        : `If cos(θ) = ${cosVal} and θ is in Quadrant ${qRoman}, find the value of cot(θ) (to 3 decimal places).`;
    },
    answer: p => {
      const sinSigned = (p.quad <= 2 ? 1 : -1) * p.tr.a / p.tr.c;
      const cosSigned = (p.quad === 4 ? 1 : -1) * p.tr.b / p.tr.c;
      return p.giveSin ? sinSigned / cosSigned : cosSigned / sinSigned;
    } },

  { type: "mc", id: "I-basic-identities-npv-mc", unit: "I", diff: "m",
    gen: r => ({
      exprKind: r.pick(["tanPlusOne", "cosOneMinusSin", "sinSec", "cotMinusCos"]),
    }),
    example: { exprKind: "tanPlusOne" },
    text: p => ({
      tanPlusOne: "Find all non-permissible values of x on 0 ≤ x < 2π for the expression (1 + tan x) / (1 − cos x).",
      cosOneMinusSin: "Find all non-permissible values of x on 0 ≤ x < 2π for the expression sec x / (1 − sin x).",
      sinSec: "Find all non-permissible values of x on 0 ≤ x < 2π for the expression cot x / (sin x + 1).",
      cotMinusCos: "Find all non-permissible values of x on 0 ≤ x < 2π for the expression tan x / (1 + cos x).",
    }[p.exprKind]),
    correct: p => ({
      tanPlusOne: "0, π/2, 3π/2",
      cosOneMinusSin: "π/2, 3π/2",
      sinSec: "0, π, 3π/2",
      cotMinusCos: "π/2, π, 3π/2",
    }[p.exprKind]),
    wrong: p => ({
      tanPlusOne: ["π/2, 3π/2", "0, π", "π/4, 5π/4"],
      cosOneMinusSin: ["0, π", "π/2 only", "0, π/2, 3π/2"],
      sinSec: ["0, π", "π/2, 3π/2", "3π/2 only"],
      cotMinusCos: ["0, π/2, 3π/2", "π only", "0, π"],
    }[p.exprKind]) },

  { type: "frq", id: "I-basic-identities-eval-trig-combo-frq", unit: "I", diff: "m", label: "", tol: 0.02,
    gen: r => ({
      tr: r.pick(PYTH_TRIPLES),
      quad: r.pick([2, 3, 4]),
    }),
    example: { tr: PYTH_TRIPLES[1], quad: 3 },
    text: p => {
      const qRoman = { 2: "II", 3: "III", 4: "IV" }[p.quad];
      const cosSigned = `${p.quad === 4 ? "" : "−"}${p.tr.b}/${p.tr.c}`;
      return `Given cos(θ) = ${cosSigned} with θ in Quadrant ${qRoman}, compute the exact value of sec(θ) + tan(θ) as a decimal.`;
    },
    answer: p => {
      const sgnSin = p.quad <= 2 ? 1 : -1;
      const sgnCos = p.quad === 4 ? 1 : -1;
      const cos = sgnCos * p.tr.b / p.tr.c;
      const sin = sgnSin * p.tr.a / p.tr.c;
      return 1 / cos + sin / cos;
    } },

  { type: "mc", id: "I-basic-identities-reciprocal-sum-mc", unit: "I", diff: "h",
    gen: r => ({
      k: r.pick([2, 3, 4, 5]),
    }),
    example: { k: 3 },
    text: p => `If sin(x) + csc(x) = ${p.k}, what is the exact value of sin²(x) + csc²(x)?`,
    answer: p => p.k * p.k - 2,
    wrong: p => [p.k * p.k, p.k * p.k + 2, p.k * p.k - 1] },

  { type: "frq", id: "I-basic-identities-sin-cos-sum-frq", unit: "I", diff: "h", label: "", tol: 0.02,
    gen: r => ({
      num: r.pick([5, 6, 7]),
      den: r.pick([4, 5]),
    }),
    ok: p => p.num > p.den && p.num < Math.sqrt(2) * p.den,
    example: { num: 6, den: 5 },
    text: p => `If sin(θ) + cos(θ) = ${p.num}/${p.den}, find the numerical value of sin(θ)cos(θ) (to 3 decimal places).`,
    answer: p => {
      const s = p.num / p.den;
      return (s * s - 1) / 2;
    } },

  // ================================================================== I-sum-double-angle (3 MC + 3 FRQ)
  { type: "mc", id: "I-sum-double-angle-collapse-mc", unit: "I", diff: "e",
    gen: r => ({
      aDeg: r.pick([15, 25, 35, 50, 70]),
      bDeg: r.pick([10, 20, 40, 55]),
      kind: r.pick(["sinPlus", "sinMinus", "cosPlus", "cosMinus"]),
    }),
    ok: p => p.aDeg > p.bDeg && ![0, 90, 180].includes(p.aDeg + p.bDeg),
    example: { aDeg: 50, bDeg: 20, kind: "cosPlus" },
    text: p => {
      const A = `${p.aDeg}°`, B = `${p.bDeg}°`;
      if (p.kind === "sinPlus") return `Simplify sin(${A})cos(${B}) + cos(${A})sin(${B}) to a single trigonometric expression.`;
      if (p.kind === "sinMinus") return `Simplify sin(${A})cos(${B}) − cos(${A})sin(${B}) to a single trigonometric expression.`;
      if (p.kind === "cosPlus") return `Simplify cos(${A})cos(${B}) + sin(${A})sin(${B}) to a single trigonometric expression.`;
      return `Simplify cos(${A})cos(${B}) − sin(${A})sin(${B}) to a single trigonometric expression.`;
    },
    correct: p => ({
      sinPlus: `sin(${p.aDeg + p.bDeg}°)`,
      sinMinus: `sin(${p.aDeg - p.bDeg}°)`,
      cosPlus: `cos(${p.aDeg - p.bDeg}°)`,
      cosMinus: `cos(${p.aDeg + p.bDeg}°)`,
    }[p.kind]),
    wrong: p => {
      const sum = p.aDeg + p.bDeg, diff = p.aDeg - p.bDeg;
      const all = [`sin(${sum}°)`, `sin(${diff}°)`, `cos(${diff}°)`, `cos(${sum}°)`];
      const corr = p.kind === "sinPlus" ? all[0] : p.kind === "sinMinus" ? all[1] : p.kind === "cosPlus" ? all[2] : all[3];
      return all.filter(x => x !== corr);
    } },

  { type: "frq", id: "I-sum-double-angle-exact-numeric-frq", unit: "I", diff: "e", label: "", tol: 0.02,
    gen: r => ({
      aDeg: r.int(12, 55),
      target: r.pick([30, 45, 60, 120, 150]),
      useCos: r.pick([true, false]),
    }),
    ok: p => p.target > p.aDeg + 5 && p.target !== 90,
    example: { aDeg: 18, target: 60, useCos: true },
    text: p => {
      const bDeg = p.target - p.aDeg;
      return p.useCos
        ? `Evaluate the exact numerical value of cos(${p.aDeg}°)cos(${bDeg}°) − sin(${p.aDeg}°)sin(${bDeg}°) (as a decimal to 3 decimal places).`
        : `Evaluate the exact numerical value of sin(${p.aDeg}°)cos(${bDeg}°) + cos(${p.aDeg}°)sin(${bDeg}°) (as a decimal to 3 decimal places).`;
    },
    answer: p => (p.useCos ? Math.cos(p.target * Math.PI / 180) : Math.sin(p.target * Math.PI / 180)) },

  { type: "mc", id: "I-sum-double-angle-fifteen-deg-mc", unit: "I", diff: "m",
    gen: r => ({
      kind: r.pick(["sin15", "cos15", "sin75", "cos105"]),
    }),
    example: { kind: "cos15" },
    text: p => ({
      sin15: "Using a difference identity, find the exact value of sin(15°).",
      cos15: "Using a difference identity, find the exact value of cos(15°).",
      sin75: "Using a sum identity, find the exact value of sin(75°).",
      cos105: "Using a sum identity, find the exact value of cos(105°).",
    }[p.kind]),
    correct: p => ({
      sin15: "(√6 − √2)/4",
      cos15: "(√6 + √2)/4",
      sin75: "(√6 + √2)/4",
      cos105: "(√2 − √6)/4",
    }[p.kind]),
    wrong: p => {
      const pool = ["(√6 − √2)/4", "(√6 + √2)/4", "(√2 − √6)/4", "−(√6 + √2)/4", "(√3 − 1)/2"];
      const c = { sin15: "(√6 − √2)/4", cos15: "(√6 + √2)/4", sin75: "(√6 + √2)/4", cos105: "(√2 − √6)/4" }[p.kind];
      return pool.filter(v => v !== c).slice(0, 3);
    } },

  { type: "frq", id: "I-sum-double-angle-sin2x-frq", unit: "I", diff: "m", label: "", tol: 0.02,
    gen: r => ({
      tr: r.pick(PYTH_TRIPLES),
      quad: r.pick([2, 3, 4]),
      giveSin: r.pick([true, false]),
    }),
    example: { tr: PYTH_TRIPLES[0], quad: 2, giveSin: true },
    text: p => {
      const qRoman = { 2: "II", 3: "III", 4: "IV" }[p.quad];
      const sinStr = `${p.quad <= 2 ? "" : "−"}${p.tr.a}/${p.tr.c}`;
      const cosStr = `${p.quad === 4 ? "" : "−"}${p.tr.b}/${p.tr.c}`;
      return p.giveSin
        ? `If sin(θ) = ${sinStr} and θ is in Quadrant ${qRoman}, find sin(2θ) (to 3 decimal places).`
        : `If cos(θ) = ${cosStr} and θ is in Quadrant ${qRoman}, find sin(2θ) (to 3 decimal places).`;
    },
    answer: p => {
      const sinV = (p.quad <= 2 ? 1 : -1) * p.tr.a / p.tr.c;
      const cosV = (p.quad === 4 ? 1 : -1) * p.tr.b / p.tr.c;
      return 2 * sinV * cosV;
    } },

  { type: "mc", id: "I-sum-double-angle-cos2x-identity-mc", unit: "I", diff: "h",
    gen: r => ({
      num: r.pick([1, 2, 3]),
      den: r.pick([4, 5, 7]),
      giveCos: r.pick([true, false]),
    }),
    ok: p => p.num < p.den && 2 * p.num * p.num !== p.den * p.den,
    example: { num: 2, den: 5, giveCos: false },
    text: p => `If ${p.giveCos ? "cos" : "sin"}(θ) = ${p.num}/${p.den}, what is the exact value of cos(2θ)?`,
    correct: p => {
      const num2 = p.giveCos ? (2 * p.num * p.num - p.den * p.den) : (p.den * p.den - 2 * p.num * p.num);
      const den2 = p.den * p.den;
      const g = gcd(Math.abs(num2), den2);
      const s = num2 < 0 ? "−" : "";
      return `${s}${Math.abs(num2) / g}/${den2 / g}`;
    },
    wrong: p => {
      const d2 = p.den * p.den;
      const corrNum = p.giveCos ? (2 * p.num * p.num - d2) : (d2 - 2 * p.num * p.num);
      const wrong1 = -corrNum;
      const wrong2 = p.giveCos ? (d2 - p.num * p.num) : (p.num * p.num);
      const fmt = (nu, de) => {
        const g = gcd(Math.abs(nu), de);
        return `${nu < 0 ? "−" : ""}${Math.abs(nu) / g}/${de / g}`;
      };
      return [
        fmt(wrong1, d2),
        fmt(wrong2, d2),
        fmt(2 * p.num, p.den),
      ].filter((v, i, a) => v !== fmt(corrNum, d2) && a.indexOf(v) === i);
    } },

  { type: "frq", id: "I-sum-double-angle-tan2x-frq", unit: "I", diff: "h", label: "", tol: 0.02,
    gen: r => ({
      num: r.pick([2, 3, 4]),
      den: r.pick([5, 7, 9]),
      neg: r.pick([true, false]),
    }),
    ok: p => p.num < p.den,
    example: { num: 2, den: 5, neg: false },
    text: p => `If tan(θ) = ${p.neg ? "−" : ""}${p.num}/${p.den}, compute tan(2θ) (to 3 decimal places).`,
    answer: p => {
      const t = (p.neg ? -1 : 1) * p.num / p.den;
      return (2 * t) / (1 - t * t);
    } },

  // ================================================================== I-equations-identities (3 MC + 3 FRQ)
  { type: "mc", id: "I-equations-identities-double-sin-mc", unit: "I", diff: "e",
    gen: r => ({
      k: r.pick([1, 2]),
      fn: r.pick(["cos", "sin"]),
    }),
    example: { k: 1, fn: "cos" },
    text: p => p.fn === "cos"
      ? `Find all solutions to sin(2x) = cos(x) on 0 ≤ x < 2π.`
      : `Find all solutions to sin(2x) + sin(x) = 0 on 0 ≤ x < 2π.`,
    correct: p => p.fn === "cos"
      ? "π/6, π/2, 5π/6, 3π/2"
      : "0, 2π/3, π, 4π/3",
    wrong: p => p.fn === "cos"
      ? ["π/2, 3π/2", "π/6, 5π/6", "π/3, π/2, 2π/3, 3π/2"]
      : ["0, π", "π/3, π, 5π/3", "2π/3, 4π/3"],
  },

  { type: "frq", id: "I-equations-identities-double-angle-count-frq", unit: "I", diff: "e", label: "solutions",
    gen: r => ({
      k: r.pick([1, 2, 3]),
      kind: r.pick(["sinCos", "cos2xCos"]),
    }),
    example: { k: 2, kind: "sinCos" },
    text: p => p.kind === "sinCos"
      ? `How many distinct solutions does sin(${2 * p.k}x) = cos(${p.k}x) have on the interval 0 ≤ x < 2π?`
      : `How many distinct solutions does cos(${2 * p.k}x) = cos(${p.k}x) have on the interval 0 ≤ x < 2π?`,
    answer: p => (p.kind === "sinCos" ? 4 * p.k : 3 * p.k) },

  { type: "mc", id: "I-equations-identities-cos2x-sub-mc", unit: "I", diff: "m",
    gen: r => ({
      mode: r.pick(["plusSin", "minusSin", "plusCos", "minusCos"]),
    }),
    example: { mode: "plusSin" },
    text: p => ({
      plusSin: "Solve cos(2θ) + sin(θ) = 0 for θ in [0°, 360°).",
      minusSin: "Solve cos(2θ) − sin(θ) = 0 for θ in [0°, 360°).",
      plusCos: "Solve cos(2θ) + cos(θ) + 1 = 0 for θ in [0°, 360°).",
      minusCos: "Solve cos(2θ) − cos(θ) = 0 for θ in [0°, 360°).",
    }[p.mode]),
    correct: p => ({
      plusSin: "90°, 210°, 330°",
      minusSin: "30°, 150°, 270°",
      plusCos: "90°, 120°, 240°, 270°",
      minusCos: "0°, 120°, 240°",
    }[p.mode]),
    wrong: p => ({
      plusSin: ["30°, 150°, 270°", "210°, 330°", "90°, 270°"],
      minusSin: ["90°, 210°, 330°", "30°, 150°", "0°, 30°, 150°"],
      plusCos: ["0°, 120°, 240°", "90°, 270°", "60°, 90°, 270°, 300°"],
      minusCos: ["0°, 60°, 300°", "120°, 240°", "0°, 180°, 240°"],
    }[p.mode]) },

  { type: "frq", id: "I-equations-identities-smallest-deg-frq", unit: "I", diff: "m", label: "°",
    gen: r => ({
      eq: r.pick(["2sin2plus3cos-3", "2cos2plus3sin-3", "cos2x-plus-sin-eq1", "tan-sec"]),
    }),
    ok: p => {
      const ans = { "2sin2plus3cos-3": 60, "2cos2plus3sin-3": 30, "cos2x-plus-sin-eq1": 30, "tan-sec": 45 }[p.eq];
      return ans > 0;
    },
    example: { eq: "2cos2plus3sin-3" },
    text: p => ({
      "2sin2plus3cos-3": "Find the smallest positive solution θ (in degrees, θ > 0°) to 2 sin²(θ) + 3 cos(θ) − 3 = 0.",
      "2cos2plus3sin-3": "Find the smallest positive solution θ (in degrees, θ > 0°) to 2 cos²(θ) + 3 sin(θ) − 3 = 0.",
      "cos2x-plus-sin-eq1": "Find the smallest positive solution θ (in degrees, θ > 0°) to cos(2θ) − sin(θ) = 0.",
      "tan-sec": "Find the smallest positive solution θ (in degrees, 0° < θ < 180°) to sec²(θ) − tan(θ) − 1 = 0.",
    }[p.eq]),
    answer: p => ({
      "2sin2plus3cos-3": 60,
      "2cos2plus3sin-3": 30,
      "cos2x-plus-sin-eq1": 30,
      "tan-sec": 45,
    }[p.eq]) },

  { type: "mc", id: "I-equations-identities-sum-to-product-mc", unit: "I", diff: "h",
    gen: r => r.pick([
      { eq: "sin(3x) + sin(x) = 0", count: 4, wrong: [2, 6, 8] },
      { eq: "cos(3x) − cos(x) = 0", count: 4, wrong: [2, 6, 8] },
      { eq: "sin(3x) − sin(x) = 0", count: 6, wrong: [4, 8, 10] },
      { eq: "cos(3x) + cos(x) = 0", count: 6, wrong: [4, 8, 10] },
      { eq: "sin(4x) + sin(2x) = 0", count: 8, wrong: [4, 6, 10] },
    ]),
    example: { eq: "sin(3x) − sin(x) = 0", count: 6, wrong: [4, 8, 10] },
    text: p => `How many solutions does ${p.eq} have in the interval 0 ≤ x < 2π?`,
    answer: p => p.count,
    wrong: p => p.wrong },

  { type: "frq", id: "I-equations-identities-sec-quad-sum-frq", unit: "I", diff: "h", label: "°",
    gen: r => ({
      fn: r.pick(["sec", "csc"]),
      sqVal: r.pick([2, 4]),
      k: r.pick([1, 2, 3, 5, 6]),
    }),
    ok: p => {
      const ref = p.sqVal === 4 ? (p.fn === "sec" ? 60 : 30) : 45;
      return ref % p.k === 0;
    },
    example: { fn: "sec", sqVal: 4, k: 2 },
    text: p => `Find the largest solution θ (in degrees, 0° ≤ θ < 360°) to ${p.fn}²(${p.k === 1 ? "" : p.k}θ) − ${p.sqVal} = 0.`,
    answer: p => {
      const ref = p.sqVal === 4 ? (p.fn === "sec" ? 60 : 30) : 45;
      return 360 - ref / p.k;
    } },
];
