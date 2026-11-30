"use strict";
const { n, n2, f1, f2, f3, int, rnd, isInt, dp, commas, pi, sci, sciExact, ORD, aan } = require("../template-engine");
const TRI = [{ deg: 37, s: 0.6, c: 0.8 }, { deg: 53, s: 0.8, c: 0.6 }];
const WORD = { 2: "twice", 3: "three times", 4: "four times", 8: "eight times" };
const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
const gFraction = (num, den) => {
  const d = gcd(Math.round(Math.abs(num)), Math.round(Math.abs(den)));
  const n = Math.round(num / d), q = Math.round(den / d);
  if (n === 0) return "0";
  return `${n < 0 ? "−" : ""}${Math.abs(n) === 1 ? "" : Math.abs(n)}g / ${q}`;
};
const doubleAtwoodValues = p => {
  const lowerSum = p.m2 + p.m1;
  return {
    num: p.m4 * lowerSum - 4 * p.m2 * p.m1,
    den: p.m4 * lowerSum + 4 * p.m2 * p.m1,
    simpleNum: p.m4 - lowerSum,
    simpleDen: p.m4 + lowerSum,
  };
};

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

  { type: "mc", id: "F-elevator-down", unit: "F", diff: "m",
    gen: r => ({ m: r.pick([50, 60, 70, 80]), a: r.pick([1, 2, 3]) }), example: { m: 70, a: 2 },
    text: p => `A ${p.m} kg person stands on a scale in an elevator accelerating downward at ${f1(p.a)} m/s² (g = 10 m/s²). The scale reads:`,
    answer: p => p.m * (10 - p.a), wrong: p => [10 * p.m, p.m * (10 + p.a), p.m * p.a], suffix: "N" },

  { type: "mc", id: "F-atwood-tension", unit: "F", diff: "h",
    gen: r => ({ m1: r.pick([2, 3, 4]), m2: r.pick([4, 5, 6, 8]) }), ok: p => p.m1 < p.m2, example: { m1: 3, m2: 5 },
    text: p => `A ${f1(p.m1)} kg mass and a ${f1(p.m2)} kg mass hang from opposite ends of a light string over a frictionless pulley (g = 10 m/s²). The tension in the string is:`,
    answer: p => 20 * p.m1 * p.m2 / (p.m1 + p.m2), wrong: p => [10 * p.m1, 5 * (p.m1 + p.m2), 10 * p.m2], suffix: "N" },

  { type: "mc", id: "F-contact-force", unit: "F", diff: "m",
    gen: r => {
      const m1 = r.pick([2, 3, 4]), m2 = r.pick([3, 4, 5, 6]), a = r.pick([1, 2, 3]);
      return { m1, m2, a, F: (m1 + m2) * a };
    },
    ok: p => p.m1 !== p.m2, example: { m1: 2, m2: 3, a: 2, F: 10 },
    text: p => `A ${f1(p.m1)} kg block and a ${f1(p.m2)} kg block touch on a frictionless table. A ${p.F} N horizontal force pushes the ${f1(p.m1)} kg block toward the ${f1(p.m2)} kg block. The force the ${f1(p.m1)} kg block exerts on the ${f1(p.m2)} kg block is:`,
    answer: p => p.m2 * p.a, wrong: p => [p.m1 * p.a, p.F, p.a], suffix: "N" },

  { type: "mc", id: "F-incline-constant-v", unit: "F", diff: "m",
    gen: r => ({ deg: r.pick([20, 25, 30, 35, 40, 50]) }), example: { deg: 30 },
    text: p => `A block slides down a ${p.deg}° incline at constant speed. The coefficient of kinetic friction between block and incline is:`,
    answer: p => Math.tan(p.deg * Math.PI / 180),
    wrong: p => [Math.tan(p.deg * Math.PI / 180) / 2, Math.sin(p.deg * Math.PI / 180), Math.cos(p.deg * Math.PI / 180)], fmt: f2 },

  { type: "mc", id: "F-wall-friction", unit: "F", diff: "m",
    gen: r => ({ m: r.pick([1, 2, 3, 4]), N: r.pick([40, 50, 60, 80, 100]), mu: r.pick([0.4, 0.5, 0.6]) }),
    ok: p => p.mu * p.N > 11.5 * p.m && p.N !== 10 * p.m, example: { m: 2, N: 50, mu: 0.5 },
    text: p => `A ${f1(p.m)} kg block is pressed against a vertical wall by a ${p.N} N horizontal force and stays at rest. The coefficient of static friction is ${f2(p.mu)} (g = 10 m/s²). The friction force on the block is:`,
    correct: p => `${n(10 * p.m)} N`, wrong: p => [`${n(p.mu * p.N)} N`, `${n(p.N)} N`, "0 N"] },

  // ------------------------------------------------------------------ free response
  { type: "frq", id: "F-crate-accel", unit: "F", diff: "h", label: "m/s²",
    gen: r => {
      const m = r.pick([8, 10, 12, 15, 20]), mu = r.pick([0.1, 0.2, 0.25, 0.3, 0.4]), a = r.pick([1, 1.5, 2, 2.5, 3]);
      return { m, mu, a, F: rnd(m * (a + 10 * mu), 2) };
    },
    example: { m: 12, mu: 0.3, a: 2, F: 60 },
    text: p => `A ${p.m} kg crate is pushed across a floor by a ${n(p.F)} N horizontal force. The coefficient of kinetic friction is ${f2(p.mu)} (g = 10 m/s²). What is the crate’s acceleration?`,
    answer: p => p.a },

  { type: "frq", id: "F-elevator-up", unit: "F", diff: "m", label: "N",
    gen: r => ({ m: r.int(40, 90, 5), a: r.pick([1, 2, 3, 4]) }), example: { m: 50, a: 3 },
    text: p => `A ${p.m} kg person stands on a scale in an elevator accelerating upward at ${f1(p.a)} m/s² (g = 10 m/s²). What does the scale read?`,
    answer: p => p.m * (10 + p.a) },

  { type: "frq", id: "F-atwood-tension-frq", unit: "F", diff: "h", label: "N",
    gen: r => { const [m1, m2] = r.pick([[4, 6], [2, 3], [3, 6], [2, 8], [6, 12], [4, 12], [1, 4], [5, 20]]); return { m1, m2 }; },
    example: { m1: 4, m2: 6 },
    text: p => `A ${f1(p.m1)} kg mass and a ${f1(p.m2)} kg mass hang from opposite ends of a light string over a frictionless pulley (g = 10 m/s²). What is the tension in the string?`,
    answer: p => 20 * p.m1 * p.m2 / (p.m1 + p.m2) },

  { type: "frq", id: "F-planet-g", unit: "F", diff: "m", label: "m/s²",
    gen: r => { const [M, R] = r.pick([[2, 2], [1, 2], [8, 2], [2, 1], [4, 4]]); return { M, R }; }, example: { M: 2, R: 2 },
    text: p => `A planet has ${p.M === 1 ? "the same mass as Earth" : `${WORD[p.M]} Earth’s mass`} and ${p.R === 1 ? "the same radius as Earth" : `${WORD[p.R]} Earth’s radius`}. If g at Earth’s surface is 10 m/s², what is the free-fall acceleration at the planet’s surface?`,
    answer: p => 10 * p.M / (p.R * p.R) },

  { type: "frq", id: "F-incline-accel", unit: "F", diff: "m", label: "m/s²",
    gen: r => ({ m: r.pick([2, 3, 4, 5, 6, 8]), mu: r.pick([0.1, 0.2, 0.25, 0.3, 0.5]), ...r.pick(TRI) }),
    ok: p => 10 * (p.s - p.mu * p.c) > 0.5, example: { m: 5, mu: 0.25, deg: 37, s: 0.6, c: 0.8 },
    text: p => `A ${f1(p.m)} kg block slides down a ${p.deg}° incline with μk = ${f2(p.mu)} (sin ${p.deg}° = ${f2(p.s)}, cos ${p.deg}° = ${f2(p.c)}, g = 10 m/s²). What is its acceleration down the incline?`,
    answer: p => 10 * (p.s - p.mu * p.c) },

  // ------------------------------------------------------------------ more free response
  { type: "frq", id: "F-net-force", unit: "F", diff: "e", label: "N",
    gen: r => ({ m: r.pick([2, 3, 4, 5, 8, 10, 12]), a: r.pick([1.5, 2, 2.5, 3, 4]) }),
    text: p => `A ${n(p.m)} kg cart accelerates at ${n(p.a)} m/s² along a level track. What is the magnitude of the net force on it?`,
    answer: p => p.m * p.a },

  { type: "frq", id: "F-kinetic-friction-force", unit: "F", diff: "e", label: "N",
    gen: r => ({ m: r.pick([5, 10, 15, 20, 25]), mu: r.pick([0.1, 0.2, 0.25, 0.3, 0.4]) }),
    text: p => `A ${p.m} kg crate slides across a level floor. The coefficient of kinetic friction is ${f2(p.mu)} (g = 10 m/s²). What is the magnitude of the friction force on the crate?`,
    answer: p => rnd(p.mu * 10 * p.m) },

  { type: "frq", id: "F-hookes-law", unit: "F", diff: "e", label: "N",
    gen: r => ({ k: r.pick([50, 100, 200, 400, 500]), x: r.pick([0.05, 0.1, 0.2, 0.25]) }),
    text: p => `A spring with spring constant ${p.k} N/m is stretched ${f2(p.x)} m from its natural length. What is the magnitude of the force it exerts?`,
    answer: p => p.k * p.x },

  { type: "frq", id: "F-slide-stop-distance", unit: "F", diff: "h", label: "m",
    gen: r => ({ m: r.pick([1, 2, 3, 5]), mu: r.pick([0.2, 0.25, 0.4, 0.5]), v: r.pick([4, 5, 6, 8, 10]) }),
    ok: p => dp(p.v * p.v / (20 * p.mu), 2),
    text: p => `A ${p.m} kg block slides along a level floor with an initial speed of ${p.v} m/s. The coefficient of kinetic friction is ${f2(p.mu)} (g = 10 m/s²). How far does it slide before stopping?`,
    answer: p => p.v * p.v / (20 * p.mu) },

  { type: "frq", id: "F-incline-hold-force", unit: "F", diff: "m", label: "N",
    gen: r => ({ m: r.pick([2, 3, 4, 5, 8, 10]), ...r.pick(TRI) }),
    text: p => `A ${p.m} kg block rests on a frictionless ${p.deg}° incline (sin ${p.deg}° = ${f2(p.s)}, cos ${p.deg}° = ${f2(p.c)}, g = 10 m/s²). What force parallel to the incline would hold it in place?`,
    answer: p => 10 * p.m * p.s },

  { type: "frq", id: "F-table-pulley", unit: "F", diff: "h", label: "m/s²",
    gen: r => ({ m1: r.pick([1, 2, 3, 4, 5, 6, 8]), m2: r.pick([1, 2, 3, 4, 5]) }),
    ok: p => dp(10 * p.m2 / (p.m1 + p.m2), 2),
    text: p => `A ${n(p.m1)} kg block on a frictionless horizontal table is connected by a light string over a frictionless pulley to a ${n(p.m2)} kg block hanging over the edge (g = 10 m/s²). What is the acceleration of the blocks?`,
    answer: p => 10 * p.m2 / (p.m1 + p.m2) },

  { type: "frq", id: "F-bucket-tension", unit: "F", diff: "m", label: "N",
    gen: r => ({ m: r.pick([2, 4, 5, 8, 10]), a: r.pick([0.5, 1, 1.5, 2, 3]) }),
    text: p => `A ${p.m} kg bucket is lifted by a rope with an upward acceleration of ${n(p.a)} m/s² (g = 10 m/s²). What is the tension in the rope?`,
    answer: p => p.m * (10 + p.a) },

  { type: "frq", id: "F-pull-up-incline", unit: "F", diff: "h", label: "N",
    gen: r => ({ m: r.pick([2, 3, 4, 5, 8]), mu: r.pick([0.1, 0.2, 0.25, 0.5]), ...r.pick(TRI) }),
    text: p => `A ${p.m} kg block is pulled up a ${p.deg}° incline at constant speed by a force parallel to the incline. The coefficient of kinetic friction is ${f2(p.mu)} (sin ${p.deg}° = ${f2(p.s)}, cos ${p.deg}° = ${f2(p.c)}, g = 10 m/s²). What is the magnitude of the pulling force?`,
    answer: p => 10 * p.m * (p.s + p.mu * p.c) },

  { type: "frq", id: "F-three-blocks", unit: "F", diff: "h", label: "N",
    gen: r => ({ m1: r.pick([1, 2, 3, 4]), m2: r.pick([1, 2, 3, 4]), m3: r.pick([1, 2, 3, 4]), F: r.pick([12, 18, 20, 24, 30, 36]) }),
    ok: p => dp(p.m3 * p.F / (p.m1 + p.m2 + p.m3), 2),
    text: p => `Three blocks of ${p.m1} kg, ${p.m2} kg and ${p.m3} kg sit in contact in a row on a frictionless table. A ${p.F} N horizontal force pushes on the ${p.m1} kg block. What force does the ${p.m2} kg block exert on the ${p.m3} kg block?`,
    answer: p => p.m3 * p.F / (p.m1 + p.m2 + p.m3) },

  { type: "frq", id: "F-incline-pulley", unit: "F", diff: "h", label: "m/s²",
    gen: r => ({ m1: r.pick([2, 3, 4, 5, 6]), m2: r.pick([2, 3, 4, 5, 6, 8]) }),
    ok: p => 10 * p.m2 - 5 * p.m1 > 0 && dp((10 * p.m2 - 5 * p.m1) / (p.m1 + p.m2), 2),
    text: p => `A ${p.m1} kg block on a frictionless 30° incline is connected by a light string over a frictionless pulley at the top of the incline to a ${p.m2} kg block hanging vertically (g = 10 m/s², sin 30° = 0.50). What is the acceleration of the blocks?`,
    answer: p => (10 * p.m2 - 5 * p.m1) / (p.m1 + p.m2) },

  { type: "frq", id: "F-solve-mass-from-friction-equation", unit: "F", diff: "h", label: "kg",
    gen: r => {
      const m = r.pick([5, 10, 15, 20]), mu = r.pick([0.1, 0.2, 0.3]), a = r.pick([1, 2, 3]);
      return { m, mu, a, F: m * (a + 10 * mu) };
    },
    example: { m: 10, mu: 0.2, a: 2, F: 40 },
    text: p => `Using Fₐₚₚ − μₖmg = ma with g = 10 m/s², solve for m if Fₐₚₚ = ${p.F} N, μₖ = ${f1(p.mu)}, and a = ${f1(p.a)} m/s².`,
    answer: p => p.F / (p.a + 10 * p.mu) },

  // ---------------------------------------------------------- static replacements
  { type: "mc", id: "F-double-atwood-acceleration", unit: "F", diff: "h", replaces: 4,
    gen: r => {
      const [m4, m2, m1] = r.pick([[4, 2, 1], [5, 2, 1], [6, 2, 1], [6, 3, 1], [7, 3, 2], [8, 3, 2], [8, 4, 1]]);
      return { m4, m2, m1 };
    },
    ok: p => {
      const { num, den, simpleNum, simpleDen } = doubleAtwoodValues(p);
      const same = (a, b, c, d) => a * d === c * b;
      return num > 0 && simpleNum > 0 &&
        !same(num, den, simpleNum, simpleDen) &&
        !same(num, den, 1, 11) && !same(num, den, 3, 11);
    },
    example: { m4: 4, m2: 2, m1: 1 },
    text: p => `A double Atwood machine has a ${p.m4} kg mass on one side of the main pulley, and a massless pulley on the other side carrying a ${p.m2} kg mass and a ${p.m1} kg mass. What is the downward acceleration of the ${p.m4} kg mass? (Use g)`,
    correct: p => {
      const { num, den } = doubleAtwoodValues(p);
      return gFraction(num, den);
    },
    wrong: p => {
      const { simpleNum, simpleDen } = doubleAtwoodValues(p);
      return [gFraction(simpleNum, simpleDen), "g / 11", "3g / 11"];
    } },

  { type: "mc", id: "F-net-force-acceleration", unit: "F", diff: "e", replaces: 25,
    gen: r => {
      const m = r.pick([2, 3, 4, 5, 6]), a = r.pick([2, 3, 4, 5, 6]);
      return { m, a, F: m * a };
    },
    example: { m: 2, F: 10, a: 5 },
    text: p => `A net force of ${p.F} N acts on a ${p.m} kg object. Its acceleration is:`,
    answer: p => p.F / p.m,
    wrong: p => [1 / p.a, p.F + p.m, p.F * p.m], suffix: "m/s²" },

  { type: "mc", id: "F-elevator-up-normal-force", unit: "F", diff: "m", replaces: 26,
    gen: r => ({ m: r.pick([50, 60, 70, 80]), a: r.pick([1, 2, 3, 4]), g: 9.8 }),
    example: { m: 60, a: 2, g: 9.8 },
    text: p => `A ${p.m} kg person stands in an elevator accelerating upward at ${p.a} m/s². The normal force (g = ${n(p.g)} m/s²) is about:`,
    answer: p => p.m * (p.g + p.a),
    wrong: p => [p.m * p.g, p.m * p.a, p.m * (p.g - p.a)], suffix: "N", fmt: int },

  { type: "mc", id: "F-atwood-acceleration-mc", unit: "F", diff: "h", replaces: 49,
    gen: r => {
      const m1 = r.pick([1, 2, 3, 4]), m2 = r.pick([3, 4, 5, 6]);
      return { m1, m2, g: 10 };
    },
    ok: p => p.m2 > p.m1,
    example: { m1: 2, m2: 3, g: 10 },
    text: p => `Masses of ${p.m1} kg and ${p.m2} kg hang from a light string over a frictionless pulley. Their acceleration (g = ${n(p.g)} m/s²) is:`,
    answer: p => p.g * (p.m2 - p.m1) / (p.m1 + p.m2),
    wrong: p => [p.g * (p.m2 - p.m1) / (2 * (p.m1 + p.m2)), p.g / 2, p.g], suffix: "m/s²" },

  { type: "mc", id: "F-incline-net-force", unit: "F", diff: "m", replaces: 50,
    gen: r => ({ m: r.pick([2, 3, 4, 5, 6]), ...r.pick([{ deg: 30, s: 0.5, c: Math.sqrt(3) / 2 }, ...TRI]) }),
    example: { m: 5, deg: 30, s: 0.5, c: Math.sqrt(3) / 2 },
    text: p => `A ${p.m} kg block sits on a frictionless ${p.deg}° incline${p.deg === 30 ? "" : ` (sin ${p.deg}° = ${f2(p.s)}, cos ${p.deg}° = ${f2(p.c)})`} (g = 10 m/s²). The net force along the incline is:`,
    answer: p => 10 * p.m * p.s,
    wrong: p => [10 * p.m, 10 * p.m * p.c, 0], suffix: "N", fmt: int },

  { type: "frq", id: "F-horizontal-force-to-hold-incline", unit: "F", diff: "h", replaces: 1, label: "N",
    gen: r => ({ m: r.pick([3, 4, 5, 6]), mu: r.pick([0.2, 0.25, 0.3, 0.4, 0.5]), ...r.pick(TRI) }),
    ok: p => p.s > p.mu * p.c,
    example: { m: 5, deg: 37, s: 0.6, c: 0.8, mu: 0.5 },
    text: p => `A ${p.m} kg block sits on a ${p.deg}° incline (sin ${p.deg}° = ${f2(p.s)}, cos ${p.deg}° = ${f2(p.c)}, g = 10 m/s²). The coefficient of static friction between the block and the incline is ${f1(p.mu)}. What is the minimum horizontal force F (directed purely horizontally into the incline) required to prevent the block from sliding down?`,
    answer: p => 10 * p.m * (p.s - p.mu * p.c) / (p.c + p.mu * p.s) },

  { type: "frq", id: "F-frictionless-wedge-acceleration", unit: "F", diff: "h", replaces: 2, label: "m/s²",
    gen: r => ({ M: r.pick([3, 4, 5, 6]), m: r.pick([1, 2, 3, 4]), deg: r.pick([30, 37, 53]) }),
    example: { M: 4, m: 2, deg: 30 },
    text: p => `A triangular wedge of mass ${p.M} kg and angle ${p.deg}° rests on a frictionless horizontal floor. A ${p.m} kg block is placed on the frictionless inclined face of the wedge and released from rest (g = 10 m/s²). What is the horizontal acceleration of the wedge?`,
    answer: p => {
      const theta = p.deg * Math.PI / 180;
      return p.m * 10 * Math.sin(theta) * Math.cos(theta) / (p.M + p.m * Math.sin(theta) ** 2);
    } },

  { type: "frq", id: "F-two-blocks-with-friction", unit: "F", diff: "h", replaces: 13, label: "m/s²",
    gen: r => ({
      mt: r.pick([1, 2, 3]), mb: r.pick([4, 5, 6]),
      muS: r.pick([0.3, 0.4, 0.5]), muK: r.pick([0.2, 0.3]), F: r.pick([20, 25, 30, 35, 40, 50]),
    }),
    example: { mt: 2, mb: 5, muS: 0.4, muK: 0.3, F: 35 },
    text: p => `A ${p.mt} kg block rests on top of a ${p.mb} kg block on a frictionless horizontal table. The coefficient of static friction between the two blocks is ${f1(p.muS)}, and kinetic friction is ${f1(p.muK)} (g = 10 m/s²). If a horizontal force of ${p.F} N is applied to the bottom ${p.mb} kg block, what is the acceleration of the ${p.mb} kg block?`,
    answer: p => p.F <= p.muS * (p.mt + p.mb) * 10
      ? p.F / (p.mt + p.mb)
      : (p.F - p.muK * p.mt * 10) / p.mb },

  { type: "frq", id: "F-conical-pendulum-speed", unit: "F", diff: "h", replaces: 14, label: "m/s",
    gen: r => ({ m: r.pick([0.2, 0.5, 1, 2]), L: r.pick([0.8, 1, 1.2, 1.5, 2]), ...r.pick(TRI) }),
    example: { m: 0.5, L: 1, deg: 37, s: 0.6, c: 0.8 },
    text: p => `A conical pendulum consists of a ${n(p.m)} kg bob attached to a ${f1(p.L)} m string swinging in a horizontal circle such that the string makes a ${p.deg}° angle with the vertical (cos ${p.deg}° = ${f2(p.c)}, sin ${p.deg}° = ${f2(p.s)}, g = 10 m/s²). What is the speed of the bob?`,
    answer: p => rnd(Math.sqrt(10 * p.L * p.s ** 2 / p.c), 2) },

  { type: "frq", id: "F-crate-acceleration-friction", unit: "F", diff: "h", replaces: 28, label: "m/s²",
    gen: r => {
      const m = r.pick([3, 4, 5, 6, 8]), mu = r.pick([0.2, 0.3, 0.4, 0.5]), a = r.pick([1, 1.5, 2, 2.5, 3]);
      return { m, mu, a, F: m * (a + 10 * mu) };
    },
    example: { m: 4, F: 30, mu: 0.5, a: 2.5 },
    text: p => `A ${p.m} kg block is pulled along a horizontal floor by a ${n(p.F)} N horizontal force. The coefficient of kinetic friction is ${f1(p.mu)} (g = 10 m/s²). What is the block’s acceleration?`,
    answer: p => (p.F - 10 * p.mu * p.m) / p.m },

  { type: "frq", id: "F-connected-blocks-tension", unit: "F", diff: "h", replaces: 29, label: "N",
    gen: r => {
      const m1 = r.pick([2, 3, 4, 5]), m2 = r.pick([1, 2, 3, 4]), a = r.pick([1, 2, 3]);
      return { m1, m2, a, F: a * (m1 + m2) };
    },
    example: { m1: 3, m2: 2, a: 2, F: 10 },
    text: p => `A ${p.m1} kg block and a ${p.m2} kg block sit on a frictionless table, joined by a light string. A ${p.F} N horizontal force pulls the ${p.m1} kg block directly away from the ${p.m2} kg block. What is the tension in the string?`,
    answer: p => p.m2 * p.F / (p.m1 + p.m2) },

  { type: "frq", id: "F-box-acceleration-known-friction", unit: "F", diff: "h", replaces: 42, label: "m/s²",
    gen: r => {
      const m = r.pick([1, 2, 3, 4]), friction = r.pick([2, 3, 4, 5, 6, 8]), a = r.pick([1, 1.5, 2, 2.5, 3]);
      return { m, friction, a, F: friction + m * a };
    },
    example: { m: 2, F: 10, friction: 5, a: 2.5 },
    text: p => `A ${p.m} kg box is pushed horizontally with a ${n(p.F)} N force across a level floor. Kinetic friction is ${n(p.friction)} N. What is the box's acceleration?`,
    answer: p => (p.F - p.friction) / p.m },
];
