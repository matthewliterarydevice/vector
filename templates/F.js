"use strict";
const { n, f1, f2, rnd, isInt } = require("../template-engine");
const TRI = [{ deg: 37, s: 0.6, c: 0.8 }, { deg: 53, s: 0.8, c: 0.6 }];
const WORD = { 2: "twice", 3: "three times", 4: "four times", 8: "eight times" };

module.exports = [
  // ------------------------------------------------------------------ multiple choice
  { type: "mc", id: "F-pull-accel", unit: "F", diff: "e",
    gen: r => {
      const m = r.pick([2, 4, 5, 8, 10]), a = r.pick([1, 2, 3, 4]), f = r.pick([5, 10, 15]);
      return { m, a, f, F: m * a + f };
    },
    example: { m: 5, a: 2, f: 10, F: 20 },
    text: p => `A ${f1(p.m)} kg block is pulled across a rough floor by a ${p.F} N horizontal force. Kinetic friction on the block is ${p.f} N. The block’s acceleration is:`,
    answer: p => p.a, wrong: p => [2 * p.a, 3 * p.a, p.a / 4], suffix: "m/s²" },

  { type: "mc", id: "F-elevator-constant", unit: "F", diff: "e",
    gen: r => ({ v: r.pick([2, 3, 4, 5]) }), example: { v: 3 },
    text: p => `A person stands on a scale in an elevator that is moving upward at a constant ${p.v} m/s. The scale reads:`,
    correct: "the person’s actual weight",
    wrong: ["more than the person’s weight", "less than the person’s weight", "zero"] },

  { type: "mc", id: "F-planet-radius", unit: "F", diff: "e",
    gen: r => ({ k: r.pick([2, 3]) }), example: { k: 2 },
    text: p => `A planet has the same mass as Earth but ${WORD[p.k]} Earth’s radius. Compared with g at Earth’s surface, the free-fall acceleration at this planet’s surface is:`,
    correct: p => ({ 2: "one-quarter as large", 3: "one-ninth as large" })[p.k],
    wrong: p => ({ 2: ["one-half as large", "twice as large", "the same"], 3: ["one-third as large", "three times as large", "the same"] })[p.k] },

  { type: "mc", id: "F-elevator-down", unit: "F", diff: "h",
    gen: r => ({ m: r.pick([50, 60, 70, 80]), a: r.pick([1, 2, 3]) }), example: { m: 70, a: 2 },
    text: p => `A ${p.m} kg person stands on a scale in an elevator accelerating downward at ${f1(p.a)} m/s² (g = 10 m/s²). The scale reads:`,
    answer: p => p.m * (10 - p.a), wrong: p => [10 * p.m, p.m * (10 + p.a), p.m * p.a], suffix: "N" },

  { type: "mc", id: "F-atwood-tension", unit: "F", diff: "h",
    gen: r => ({ m1: r.pick([2, 3, 4]), m2: r.pick([4, 5, 6, 8]) }), ok: p => p.m1 < p.m2, example: { m1: 3, m2: 5 },
    text: p => `A ${f1(p.m1)} kg mass and a ${f1(p.m2)} kg mass hang from opposite ends of a light string over a frictionless pulley (g = 10 m/s²). The tension in the string is:`,
    answer: p => 20 * p.m1 * p.m2 / (p.m1 + p.m2), wrong: p => [10 * p.m1, 5 * (p.m1 + p.m2), 10 * p.m2], suffix: "N" },

  { type: "mc", id: "F-contact-force", unit: "F", diff: "h",
    gen: r => {
      const m1 = r.pick([2, 3, 4]), m2 = r.pick([3, 4, 5, 6]), a = r.pick([1, 2, 3]);
      return { m1, m2, a, F: (m1 + m2) * a };
    },
    ok: p => p.m1 !== p.m2, example: { m1: 2, m2: 3, a: 2, F: 10 },
    text: p => `A ${f1(p.m1)} kg block and a ${f1(p.m2)} kg block touch on a frictionless table. A ${p.F} N horizontal force pushes the ${f1(p.m1)} kg block toward the ${f1(p.m2)} kg block. The force the ${f1(p.m1)} kg block exerts on the ${f1(p.m2)} kg block is:`,
    answer: p => p.m2 * p.a, wrong: p => [p.m1 * p.a, p.F, p.a], suffix: "N" },

  { type: "mc", id: "F-incline-constant-v", unit: "F", diff: "a",
    gen: r => ({ deg: r.pick([20, 25, 30, 35, 40, 50]) }), example: { deg: 30 },
    text: p => `A block slides down a ${p.deg}° incline at constant speed. The coefficient of kinetic friction between block and incline is:`,
    answer: p => Math.tan(p.deg * Math.PI / 180),
    wrong: p => [Math.tan(p.deg * Math.PI / 180) / 2, Math.sin(p.deg * Math.PI / 180), Math.cos(p.deg * Math.PI / 180)], fmt: f2 },

  { type: "mc", id: "F-wall-friction", unit: "F", diff: "a",
    gen: r => ({ m: r.pick([1, 2, 3, 4]), N: r.pick([40, 50, 60, 80, 100]), mu: r.pick([0.4, 0.5, 0.6]) }),
    ok: p => p.mu * p.N > 11.5 * p.m && p.N !== 10 * p.m, example: { m: 2, N: 50, mu: 0.5 },
    text: p => `A ${f1(p.m)} kg block is pressed against a vertical wall by a ${p.N} N horizontal force and stays at rest. The coefficient of static friction is ${f2(p.mu)} (g = 10 m/s²). The friction force on the block is:`,
    correct: p => `${n(10 * p.m)} N`, wrong: p => [`${n(p.mu * p.N)} N`, `${n(p.N)} N`, "0 N"] },

  // ------------------------------------------------------------------ free response
  { type: "frq", id: "F-crate-accel", unit: "F", diff: "e", label: "m/s²",
    gen: r => {
      const m = r.pick([8, 10, 12, 15, 20]), mu = r.pick([0.1, 0.2, 0.25, 0.3, 0.4]), a = r.pick([1, 1.5, 2, 2.5, 3]);
      return { m, mu, a, F: rnd(m * (a + 10 * mu), 2) };
    },
    example: { m: 12, mu: 0.3, a: 2, F: 60 },
    text: p => `A ${p.m} kg crate is pushed across a floor by a ${n(p.F)} N horizontal force. The coefficient of kinetic friction is ${f2(p.mu)} (g = 10 m/s²). What is the crate’s acceleration?`,
    answer: p => p.a },

  { type: "frq", id: "F-elevator-up", unit: "F", diff: "e", label: "N",
    gen: r => ({ m: r.int(40, 90, 5), a: r.pick([1, 2, 3, 4]) }), example: { m: 50, a: 3 },
    text: p => `A ${p.m} kg person stands on a scale in an elevator accelerating upward at ${f1(p.a)} m/s² (g = 10 m/s²). What does the scale read?`,
    answer: p => p.m * (10 + p.a) },

  { type: "frq", id: "F-atwood-tension-frq", unit: "F", diff: "h", label: "N",
    gen: r => { const [m1, m2] = r.pick([[4, 6], [2, 3], [3, 6], [2, 8], [6, 12], [4, 12], [1, 4], [5, 20]]); return { m1, m2 }; },
    example: { m1: 4, m2: 6 },
    text: p => `A ${f1(p.m1)} kg mass and a ${f1(p.m2)} kg mass hang from opposite ends of a light string over a frictionless pulley (g = 10 m/s²). What is the tension in the string?`,
    answer: p => 20 * p.m1 * p.m2 / (p.m1 + p.m2) },

  { type: "frq", id: "F-planet-g", unit: "F", diff: "h", label: "m/s²",
    gen: r => { const [M, R] = r.pick([[2, 2], [1, 2], [8, 2], [2, 1], [4, 4]]); return { M, R }; }, example: { M: 2, R: 2 },
    text: p => `A planet has ${p.M === 1 ? "the same mass as Earth" : `${WORD[p.M]} Earth’s mass`} and ${p.R === 1 ? "the same radius as Earth" : `${WORD[p.R]} Earth’s radius`}. If g at Earth’s surface is 10 m/s², what is the free-fall acceleration at the planet’s surface?`,
    answer: p => 10 * p.M / (p.R * p.R) },

  { type: "frq", id: "F-incline-accel", unit: "F", diff: "a", label: "m/s²",
    gen: r => ({ m: r.pick([2, 3, 4, 5, 6, 8]), mu: r.pick([0.1, 0.2, 0.25, 0.3, 0.5]), ...r.pick(TRI) }),
    ok: p => 10 * (p.s - p.mu * p.c) > 0.5, example: { m: 5, mu: 0.25, deg: 37, s: 0.6, c: 0.8 },
    text: p => `A ${f1(p.m)} kg block slides down a ${p.deg}° incline with μk = ${f2(p.mu)} (sin ${p.deg}° = ${f2(p.s)}, cos ${p.deg}° = ${f2(p.c)}, g = 10 m/s²). What is its acceleration down the incline?`,
    answer: p => 10 * (p.s - p.mu * p.c) },
];
