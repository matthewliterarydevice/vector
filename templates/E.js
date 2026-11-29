"use strict";
const { n, f1, f2, rnd, isInt, dp } = require("../template-engine");
const WORK_ANGLES = [{ deg: 60, c: 0.5, show: false }, { deg: 37, c: 0.8, show: true }, { deg: 53, c: 0.6, show: true }];

// spring + block: pick the launch speed first, then solve for a tidy mass
function springGen(vs, ks, xs) {
  return r => {
    const v = r.pick(vs), k = r.pick(ks), x = r.pick(xs);
    return { v, k, x, m: rnd(k * x * x / (v * v), 4) };
  };
}
const springOk = p => dp(p.m, 2) && p.m >= 0.1 && p.m <= 4;

module.exports = [
  // ------------------------------------------------------------------ multiple choice
  { type: "mc", id: "E-lift-work", unit: "E", diff: "e",
    gen: r => ({ m: r.pick([2, 3, 4, 5, 6]), h: r.pick([1.5, 2, 2.5, 3, 4]) }), example: { m: 3, h: 2 },
    text: p => `A ${f1(p.m)} kg crate is lifted ${f1(p.h)} m at constant speed (g = 10 m/s²). The work done by the lifting force is:`,
    answer: p => 10 * p.m * p.h, wrong: p => [p.m * p.h, 5 * p.m * p.h, 20 * p.m * p.h], suffix: "J" },

  { type: "mc", id: "E-power", unit: "E", diff: "e",
    gen: r => ({ W: r.pick([300, 400, 600, 800, 900, 1200]), t: r.pick([2, 3, 4, 5, 6]) }),
    ok: p => isInt(p.W / p.t), example: { W: 600, t: 5 },
    text: p => `A machine does ${p.W} J of work in ${f1(p.t)} s. Its average power output is:`,
    answer: p => p.W / p.t, wrong: p => [p.W * p.t, p.W / (10 * p.t), p.W], suffix: "W" },

  { type: "mc", id: "E-joule-units", unit: "E", diff: "e",
    text: "Which of the following is equivalent to the joule?",
    correct: "kg·m²/s²", wrong: ["kg·m/s²", "kg·m/s", "kg·m²/s³"] },

  { type: "mc", id: "E-spring-launch", unit: "E", diff: "h",
    gen: springGen([3, 4, 5], [100, 150, 200, 250, 300, 400], [0.1, 0.2, 0.25, 0.3, 0.4]), ok: springOk,
    example: { v: 4, k: 200, x: 0.2, m: 0.5 },
    text: p => `A spring (k = ${p.k} N/m) is compressed ${f2(p.x)} m and used to launch a ${f2(p.m)} kg block across a frictionless surface. The block’s speed after leaving the spring is:`,
    answer: p => p.v, wrong: p => [p.v / 2, 2 * p.v, p.v * p.v], suffix: "m/s" },

  { type: "mc", id: "E-friction-work", unit: "E", diff: "h",
    gen: r => {
      const m = r.pick([1, 2, 3, 4, 5]), mu = r.pick([0.1, 0.2, 0.25, 0.3, 0.4, 0.5]), d = r.pick([2, 3, 4, 5, 8, 10]);
      return { m, mu, d, W: rnd(mu * m * 10 * d) };
    },
    example: { m: 2, mu: 0.3, d: 5, W: 30 },
    text: p => `A ${f1(p.m)} kg block slides ${f1(p.d)} m across a floor with μk = ${f2(p.mu)} (g = 10 m/s²). The work done by friction on the block is:`,
    correct: p => `−${n(p.W)} J`, wrong: p => [`+${n(p.W)} J`, `−${n(2 * p.W)} J`, `−${n(p.W / 10)} J`] },

  { type: "mc", id: "E-coaster-speed", unit: "E", diff: "h",
    gen: r => {
      const v = r.pick([4, 6, 8, 10, 12, 14]), h = r.pick([1, 2, 3, 4, 5, 6]);
      return { v, h, H: rnd(h + v * v / 20) };
    },
    example: { v: 10, h: 4, H: 9 },
    text: p => `A roller-coaster car starts from rest ${n(p.H)} m above the ground. Ignoring friction (g = 10 m/s²), its speed at a point ${n(p.h)} m above the ground is:`,
    answer: p => p.v, wrong: p => [p.v / 2, 1.4 * p.v, 2 * p.v], suffix: "m/s" },

  { type: "mc", id: "E-car-power", unit: "E", diff: "h",
    gen: r => ({ m: r.pick([1000, 1200, 1500, 2000]), v: r.pick([10, 15, 20, 25, 30]), t: r.pick([5, 8, 10, 12, 15, 20]) }),
    ok: p => dp(0.5 * p.m * p.v * p.v / p.t / 1000, 1), example: { m: 1500, v: 20, t: 10 },
    text: p => `A ${p.m} kg car accelerates from rest to ${p.v} m/s in ${p.t} s. Its average power output is:`,
    answer: p => 0.5 * p.m * p.v * p.v / p.t / 1000, wrong: p => [0.25 * p.m * p.v * p.v / p.t / 1000, p.m * p.v * p.v / p.t / 1000, 5 * p.m * p.v * p.v / p.t / 1000], suffix: "kW" },

  { type: "mc", id: "E-equal-ke-ratio", unit: "E", diff: "a",
    gen: r => { const m1 = r.pick([0.5, 1, 2, 3]), q = r.pick([4, 9, 16]); return { m1, q, m2: m1 * q }; },
    example: { m1: 1, q: 4, m2: 4 },
    text: p => `A ${f1(p.m1)} kg object and a ${f1(p.m2)} kg object have equal kinetic energies. The ratio of the speed of the ${f1(p.m1)} kg object to the speed of the ${f1(p.m2)} kg object is:`,
    correct: p => `${Math.sqrt(p.q)} : 1`, wrong: p => [`1 : ${Math.sqrt(p.q)}`, `${p.q} : 1`, "1 : 1"] },

  { type: "mc", id: "E-pendulum-release", unit: "E", diff: "a",
    gen: r => ({ deg: r.pick([60, 90]) }), example: { deg: 60 },
    text: p => `A pendulum bob on a string of length L is released from rest with the string ${p.deg}° from the vertical. Its speed at the lowest point is:`,
    correct: p => ({ 60: "√(gL)", 90: "√(2gL)" })[p.deg],
    wrong: p => (p.deg === 60 ? ["√(2gL)", "√(gL/2)", "½√(gL)"] : ["√(gL)", "√(gL/2)", "2√(gL)"]) },

  // ------------------------------------------------------------------ free response
  { type: "frq", id: "E-work-at-angle", unit: "E", diff: "e", label: "J",
    gen: r => ({ F: r.pick([10, 15, 20, 25, 30, 40]), d: r.pick([2, 3, 4, 5, 6, 8]), ...r.pick(WORK_ANGLES) }),
    example: { F: 20, d: 6, deg: 60, c: 0.5, show: false },
    text: p => `A ${p.F} N force pulls a box ${f1(p.d)} m along the floor, directed ${p.deg}° above the horizontal${p.show ? ` (cos ${p.deg}° = ${f2(p.c)})` : ""}. How much work does the force do on the box?`,
    answer: p => p.F * p.d * p.c },

  { type: "frq", id: "E-kinetic-energy", unit: "E", diff: "e", label: "J",
    gen: r => ({ m: r.pick([0.25, 0.5, 1, 2, 3, 4]), v: r.pick([4, 6, 8, 10, 12, 15, 20]) }), example: { m: 0.5, v: 12 },
    text: p => `What is the kinetic energy of a ${f2(p.m)} kg ball moving at ${p.v} m/s?`,
    answer: p => 0.5 * p.m * p.v * p.v },

  { type: "frq", id: "E-throw-energy", unit: "E", diff: "h", label: "m",
    gen: r => ({ m: r.pick([0.2, 0.25, 0.4, 0.5, 1]), v: r.pick([8, 10, 12, 15, 16, 20]) }), example: { m: 0.4, v: 12 },
    text: p => `A ${f2(p.m)} kg ball is thrown straight up at ${p.v} m/s from the ground (g = 10 m/s²). Using energy conservation, what maximum height does it reach?`,
    answer: p => p.v * p.v / 20 },

  { type: "frq", id: "E-spring-speed", unit: "E", diff: "h", label: "m/s",
    gen: springGen([1, 2, 3, 4, 5], [100, 150, 200, 300, 400], [0.1, 0.2, 0.25, 0.3]), ok: springOk,
    example: { v: 2, k: 300, x: 0.1, m: 0.75 },
    text: p => `A spring (k = ${p.k} N/m) is compressed ${f2(p.x)} m and launches a ${f2(p.m)} kg block along a frictionless surface. What is the block’s speed as it leaves the spring?`,
    answer: p => p.v },

  { type: "frq", id: "E-braking-force", unit: "E", diff: "a", label: "N",
    gen: r => ({ m: r.pick([800, 1000, 1200, 1500]), v1: r.pick([15, 20, 25, 30]), v2: r.pick([5, 10, 15]), d: r.pick([40, 50, 60, 80, 100]) }),
    ok: p => p.v2 < p.v1 && isInt(0.5 * p.m * (p.v1 ** 2 - p.v2 ** 2) / p.d), example: { m: 1000, v1: 20, v2: 10, d: 50 },
    text: p => `A ${p.m} kg car slows from ${p.v1} m/s to ${p.v2} m/s while braking over ${p.d} m on level ground. What is the magnitude of the average braking force?`,
    answer: p => 0.5 * p.m * (p.v1 ** 2 - p.v2 ** 2) / p.d },
];
