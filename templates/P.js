"use strict";
const { n, f1, f2, rnd, isInt, dp, commas } = require("../template-engine");

module.exports = [
  // ------------------------------------------------------------------ multiple choice
  { type: "mc", id: "P-car-momentum", unit: "P", diff: "e",
    gen: r => ({ m: r.pick([800, 1000, 1200, 1500, 2000]), v: r.pick([10, 12, 15, 20, 25]) }), example: { m: 1200, v: 15 },
    text: p => `A ${p.m} kg car moves at ${p.v} m/s. The magnitude of its momentum is:`,
    correct: p => `${commas(p.m * p.v)} kg·m/s`,
    wrong: p => [`${commas(p.m * p.v / 10)} kg·m/s`, `${commas(p.m * p.v * 10)} kg·m/s`, `${commas(p.m / p.v)} kg·m/s`] },

  { type: "mc", id: "P-impulse-speed", unit: "P", diff: "e",
    gen: r => ({ F: r.pick([10, 15, 20, 30, 40]), t: r.pick([2, 3, 4, 5]), m: r.pick([2, 3, 4, 5, 6, 8, 10]) }),
    ok: p => isInt(p.F * p.t / p.m) && p.F * p.t / p.m >= 3, example: { F: 20, t: 3, m: 4 },
    text: p => `A constant ${p.F} N force acts for ${f1(p.t)} s on a ${f1(p.m)} kg object that starts at rest. The object’s final speed is:`,
    answer: p => p.F * p.t / p.m, wrong: p => [p.F / p.m, p.F * p.t, p.F * p.t / (p.m + 1)], suffix: "m/s" },

  { type: "mc", id: "P-compare-momentum", unit: "P", diff: "e",
    gen: r => ({ m1: r.pick([1, 2, 3, 4]), v1: r.pick([2, 3, 4, 5, 6]), m2: r.pick([1, 2, 3, 4]), v2: r.pick([2, 3, 4, 5, 6]) }),
    ok: p => p.m1 !== p.m2 && p.m1 * p.v1 !== p.m2 * p.v2, example: { m1: 2, v1: 3, m2: 1, v2: 5 },
    text: p => `Which has the greater momentum: a ${f1(p.m1)} kg cart moving at ${f1(p.v1)} m/s or a ${f1(p.m2)} kg cart moving at ${f1(p.v2)} m/s?`,
    correct: p => `the ${f1(p.m1 * p.v1 > p.m2 * p.v2 ? p.m1 : p.m2)} kg cart`,
    wrong: p => [`the ${f1(p.m1 * p.v1 > p.m2 * p.v2 ? p.m2 : p.m1)} kg cart`, "they have equal momentum", "it cannot be determined without knowing the directions"] },

  { type: "mc", id: "P-recoil", unit: "P", diff: "h",
    gen: r => ({ M: r.pick([50, 60, 70, 80, 90, 100]), m: r.pick([2, 3, 4, 5]), v: r.pick([4, 5, 6, 8, 10]) }),
    ok: p => dp(p.m * p.v / p.M, 2), example: { M: 60, m: 3, v: 8 },
    text: p => `A ${p.M} kg skater at rest on frictionless ice throws a ${f1(p.m)} kg ball horizontally at ${f1(p.v)} m/s. The skater’s recoil speed is:`,
    answer: p => p.m * p.v / p.M, wrong: p => [p.m / p.M, p.v / 2, p.v], suffix: "m/s" },

  { type: "mc", id: "P-sticky-ke-loss", unit: "P", diff: "h",
    gen: r => ({ m1: r.pick([2, 3, 4]), m2: r.pick([2, 3, 4, 6]), v: r.pick([4, 5, 6, 8]) }),
    ok: p => p.m1 !== p.m2 && isInt(0.5 * p.m1 * p.v * p.v * p.m2 / (p.m1 + p.m2)), example: { m1: 2, m2: 4, v: 6 },
    text: p => `A ${f1(p.m1)} kg cart moving at ${f1(p.v)} m/s collides with and sticks to a ${f1(p.m2)} kg cart at rest. How much kinetic energy is lost in the collision?`,
    answer: p => 0.5 * p.m1 * p.v ** 2 * p.m2 / (p.m1 + p.m2),
    wrong: p => [0.5 * p.m1 * p.v ** 2 * p.m1 / (p.m1 + p.m2), 0.5 * p.m1 * p.v ** 2, 0], suffix: "J" },

  { type: "mc", id: "P-explosion", unit: "P", diff: "h",
    gen: r => {
      const m1 = r.pick([1, 2, 3, 4]), m2 = r.pick([2, 3, 4, 6]), v1 = r.pick([6, 8, 9, 10, 12, 15, 18]);
      return { m1, m2, v1, M: m1 + m2, v2: m1 * v1 / m2 };
    },
    ok: p => p.m2 > p.m1 && isInt(p.v2), example: { m1: 2, m2: 4, v1: 12, M: 6, v2: 6 },
    text: p => `A stationary ${f1(p.M)} kg object explodes into two pieces. The ${f1(p.m1)} kg piece moves east at ${p.v1} m/s. The ${f1(p.m2)} kg piece moves:`,
    correct: p => `${n(p.v2)} m/s west`, wrong: p => [`${n(p.v2)} m/s east`, `${n(p.v1)} m/s west`, `${n(p.v2 / 2)} m/s west`] },

  { type: "mc", id: "P-elastic-equal-masses", unit: "P", diff: "h",
    text: "A moving ball collides head-on and elastically with an identical ball at rest. Immediately afterward:",
    correct: "the first ball is at rest and the second moves with the first ball’s original velocity",
    wrong: ["both balls move forward at half the original speed", "the first ball rebounds and the second moves forward more slowly", "the balls stick together and move at half the original speed"] },

  { type: "mc", id: "P-bat-force", unit: "P", diff: "a",
    gen: r => ({ m: r.pick([0.1, 0.15, 0.2, 0.25, 0.5]), v: r.pick([20, 30, 40, 50]), t: r.pick([2, 4, 5, 8, 10]) }),
    ok: p => isInt(p.m * 2 * p.v / (p.t / 1000)), example: { m: 0.15, v: 40, t: 5 },
    text: p => `A ${f2(p.m)} kg ball moving at +${p.v} m/s is struck by a bat and leaves at −${p.v} m/s. The contact lasts ${f1(p.t)} ms. The magnitude of the average force on the ball is:`,
    answer: p => p.m * 2 * p.v / (p.t / 1000), wrong: p => [p.m * p.v / (p.t / 1000), 4 * p.m * p.v / (p.t / 1000), 2 * p.m * p.v], suffix: "N" },

  { type: "mc", id: "P-center-of-mass", unit: "P", diff: "a",
    gen: r => ({ m1: r.pick([1, 2]), m2: r.pick([2, 3, 4, 5]), d: r.pick([2, 3, 4, 5, 6, 8]) }),
    ok: p => p.m2 > p.m1 && dp(p.m2 * p.d / (p.m1 + p.m2), 2), example: { m1: 1, m2: 3, d: 4 },
    text: p => `A ${f1(p.m1)} kg mass is at x = 0 and a ${f1(p.m2)} kg mass is at x = ${f1(p.d)} m. The center of mass of the pair is at x =`,
    answer: p => p.m2 * p.d / (p.m1 + p.m2),
    wrong: p => [p.m1 * p.d / (p.m1 + p.m2), p.d / 2, (p.m2 * p.d / (p.m1 + p.m2) + p.d / 2) / 2], suffix: "m" },

  // ------------------------------------------------------------------ free response
  { type: "frq", id: "P-impulse-final-speed", unit: "P", diff: "e", label: "m/s",
    gen: r => ({ J: r.pick([12, 15, 18, 24, 30, 36]), m: r.pick([2, 3, 4, 5, 6]) }), ok: p => isInt(p.J / p.m), example: { J: 18, m: 3 },
    text: p => `A constant impulse of ${p.J} N·s is delivered to a ${f1(p.m)} kg object initially at rest. What is the object’s final speed?`,
    answer: p => p.J / p.m },

  { type: "frq", id: "P-wall-rebound-impulse", unit: "P", diff: "e", label: "N·s",
    gen: r => ({ m: r.pick([0.2, 0.25, 0.4, 0.5, 1]), v1: r.pick([4, 6, 8, 10]), v2: r.pick([3, 4, 5, 6]) }), example: { m: 0.5, v1: 8, v2: 6 },
    text: p => `A ${f2(p.m)} kg ball moving at ${f1(p.v1)} m/s hits a wall and rebounds at ${f1(p.v2)} m/s. What is the magnitude of the impulse the wall exerts on the ball?`,
    answer: p => p.m * (p.v1 + p.v2) },

  { type: "frq", id: "P-stick-speed", unit: "P", diff: "h", label: "m/s",
    gen: r => ({ m1: r.pick([2, 3, 4, 6]), m2: r.pick([1, 2, 3, 4, 6]), v: r.pick([3, 4, 5, 6, 8, 10]) }),
    ok: p => dp(p.m1 * p.v / (p.m1 + p.m2), 2), example: { m1: 2, m2: 3, v: 5 },
    text: p => `A ${f1(p.m1)} kg cart moving at ${f1(p.v)} m/s collides with a ${f1(p.m2)} kg cart at rest and they stick together. What is their speed after the collision?`,
    answer: p => p.m1 * p.v / (p.m1 + p.m2) },

  { type: "frq", id: "P-floor-force", unit: "P", diff: "h", label: "N",
    gen: r => ({ m: r.pick([0.1, 0.2, 0.25, 0.5]), v1: r.pick([4, 5, 6, 8]), v2: r.pick([2, 3, 4]), t: r.pick([0.005, 0.01, 0.02, 0.025]) }),
    ok: p => p.v2 < p.v1 && dp(p.m * (p.v1 + p.v2) / p.t, 1), example: { m: 0.2, v1: 6, v2: 4, t: 0.01 },
    text: p => `A ${f2(p.m)} kg ball hits the floor at ${f1(p.v1)} m/s and rebounds at ${f1(p.v2)} m/s. The contact lasts ${p.t.toFixed(3)} s. What is the magnitude of the average force of the floor on the ball? (Ignore gravity during the contact.)`,
    answer: p => p.m * (p.v1 + p.v2) / p.t },

  { type: "frq", id: "P-elastic-target-speed", unit: "P", diff: "a", label: "m/s",
    gen: r => ({ m1: r.pick([2, 3, 4, 5, 6]), m2: r.pick([1, 2, 3]), v: r.pick([3, 4, 5, 6, 8]) }),
    ok: p => dp(2 * p.m1 * p.v / (p.m1 + p.m2), 2), example: { m1: 3, m2: 1, v: 4 },
    text: p => `A ${f1(p.m1)} kg block moving at ${f1(p.v)} m/s collides head-on and elastically with a ${f1(p.m2)} kg block initially at rest. What is the ${f1(p.m2)} kg block’s speed after the collision?`,
    answer: p => 2 * p.m1 * p.v / (p.m1 + p.m2) },
];
