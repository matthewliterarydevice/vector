"use strict";
const { n, n2, f1, f2, f3, int, rnd, isInt, dp, commas, pi, sci, sciExact, ORD, aan } = require("../template-engine");
const TRI = [{ deg: 37, s: 0.6, c: 0.8 }, { deg: 53, s: 0.8, c: 0.6 }];
const WORD = { 2: "twice", 3: "three times", 4: "four times", 8: "eight times" };

module.exports = [
  // ------------------------------------------------------------------ replacements (2 MC + 2 FRQ)
  { type: "mc", id: "F-net-force-acceleration", unit: "F", diff: "e", replaces: 11,
    gen: r => {
      const m = r.pick([2, 3, 4, 5, 6]), a = r.pick([2, 3, 4, 5, 6]);
      return { m, a, F: m * a };
    },
    example: { m: 2, F: 10, a: 5 },
    text: p => `A net force of ${p.F} N acts on a ${p.m} kg object. Its acceleration is:`,
    answer: p => p.F / p.m,
    wrong: p => [1 / p.a, p.F + p.m, p.F * p.m], suffix: "m/s²" },

  { type: "mc", id: "F-elevator-up-normal-force", unit: "F", diff: "m", replaces: 12,
    gen: r => ({ m: r.pick([50, 60, 70, 80]), a: r.pick([1, 2, 3, 4]), g: 9.8 }),
    example: { m: 60, a: 2, g: 9.8 },
    text: p => `A ${p.m} kg person stands in an elevator accelerating upward at ${p.a} m/s². The normal force (g = ${n(p.g)} m/s²) is about:`,
    answer: p => p.m * (p.g + p.a),
    wrong: p => [p.m * p.g, p.m * p.a, p.m * (p.g - p.a)], suffix: "N", fmt: int },

  { type: "frq", id: "F-crate-acceleration-friction", unit: "F", diff: "h", replaces: 3, label: "m/s²",
    gen: r => {
      const m = r.pick([3, 4, 5, 6, 8]), mu = r.pick([0.2, 0.3, 0.4, 0.5]), a = r.pick([1, 1.5, 2, 2.5, 3]);
      return { m, mu, a, F: m * (a + 10 * mu) };
    },
    example: { m: 4, F: 30, mu: 0.5, a: 2.5 },
    text: p => `A ${p.m} kg block is pulled along a horizontal floor by a ${n(p.F)} N horizontal force. The coefficient of kinetic friction is ${f1(p.mu)} (g = 10 m/s²). What is the block’s acceleration?`,
    answer: p => (p.F - 10 * p.mu * p.m) / p.m },

  { type: "frq", id: "F-box-acceleration-known-friction", unit: "F", diff: "h", replaces: 4, label: "m/s²",
    gen: r => {
      const m = r.pick([1, 2, 3, 4]), friction = r.pick([2, 3, 4, 5, 6, 8]), a = r.pick([1, 1.5, 2, 2.5, 3]);
      return { m, friction, a, F: friction + m * a };
    },
    example: { m: 2, F: 10, friction: 5, a: 2.5 },
    text: p => `A ${p.m} kg box is pushed horizontally with a ${n(p.F)} N force across a level floor. Kinetic friction is ${n(p.friction)} N. What is the box's acceleration?`,
    answer: p => (p.F - p.friction) / p.m },

  // ------------------------------------------------------------------ 15 new multiple choice
  { type: "mc", id: "F-pull-accel", unit: "F", diff: "e",
    gen: r => {
      const m = r.pick([2, 4, 5, 8, 10]), a = r.pick([1, 2, 3, 4]), f = r.pick([5, 10, 15]);
      return { m, a, f, F: m * a + f };
    },
    text: p => `A ${f1(p.m)} kg block is pulled across a rough floor by a ${p.F} N horizontal force. Kinetic friction on the block is ${p.f} N. The block’s acceleration is:`,
    answer: p => p.a, wrong: p => [2 * p.a, 3 * p.a, p.a / 4], suffix: "m/s²",
    diagram: p => ({
      type: "force-diagram",
      forces: [
        { label: `F = ${p.F} N`, x: p.F, y: 0 },
        { label: `f = ${p.f} N`, x: -p.f, y: 0 },
        { label: `N = ${p.m * 10} N`, x: 0, y: p.m * 10 },
        { label: `mg = ${p.m * 10} N`, x: 0, y: -p.m * 10 },
      ],
      description: `Free-body diagram of a block: ${p.F} newtons of applied force to the right, ${p.f} newtons of friction to the left, and balanced normal and gravitational forces.`,
    }) },

  { type: "mc", id: "F-elevator-constant", unit: "F", diff: "e",
    gen: r => ({ v: r.pick([2, 3, 4, 5]) }),
    text: p => `A person stands on a scale in an elevator that is moving upward at a constant ${p.v} m/s. The scale reads:`,
    correct: "the person’s actual weight",
    wrong: ["more than the person’s weight", "less than the person’s weight", "zero"] },

  { type: "mc", id: "F-planet-radius", unit: "F", diff: "e",
    gen: r => ({ k: r.pick([2, 3]) }),
    text: p => `A planet has the same mass as Earth but ${WORD[p.k]} Earth’s radius. Compared with g at Earth’s surface, the free-fall acceleration at this planet’s surface is:`,
    correct: p => ({ 2: "one-quarter as large", 3: "one-ninth as large" })[p.k],
    wrong: p => ({ 2: ["one-half as large", "twice as large", "the same"], 3: ["one-third as large", "three times as large", "the same"] })[p.k] },

  { type: "mc", id: "F-centripetal-force-factor", unit: "F", diff: "e",
    gen: r => ({ k: r.pick([2, 3]) }),
    text: p => `A ball moves in a horizontal circle of fixed radius. If its speed becomes ${WORD[p.k]} as large, the net centripetal force required is:`,
    correct: p => ({ 2: "four times as large", 3: "nine times as large" })[p.k],
    wrong: p => ({ 2: ["twice as large", "half as large", "unchanged"], 3: ["three times as large", "one-third as large", "unchanged"] })[p.k] },

  { type: "mc", id: "F-common-acceleration-blocks", unit: "F", diff: "e",
    gen: r => {
      const m1 = r.pick([2, 3, 4]), m2 = r.pick([5, 6, 8]), a = r.pick([1, 2, 3]);
      return { m1, m2, a, F: (m1 + m2) * a };
    },
    example: { m1: 2, m2: 3, a: 2, F: 10 },
    text: p => `A ${p.m1} kg block pushes a ${p.m2} kg block across a frictionless table when a ${p.F} N force is applied to the first block. What is the acceleration of the second block?`,
    answer: p => p.a,
    wrong: p => [p.F / p.m1, p.F / p.m2, p.a / 2], suffix: "m/s²" },

  { type: "mc", id: "F-elevator-down", unit: "F", diff: "m",
    gen: r => ({ m: r.pick([50, 60, 70, 80]), a: r.pick([1, 2, 3]) }),
    text: p => `A ${p.m} kg person stands on a scale in an elevator accelerating downward at ${f1(p.a)} m/s² (g = 10 m/s²). The scale reads:`,
    answer: p => p.m * (10 - p.a), wrong: p => [10 * p.m, p.m * (10 + p.a), p.m * p.a], suffix: "N" },

  { type: "mc", id: "F-contact-force", unit: "F", diff: "m",
    gen: r => {
      const m1 = r.pick([2, 3, 4]), m2 = r.pick([3, 4, 5, 6]), a = r.pick([1, 2, 3]);
      return { m1, m2, a, F: (m1 + m2) * a };
    },
    ok: p => p.m1 !== p.m2,
    text: p => `A ${f1(p.m1)} kg block and a ${f1(p.m2)} kg block touch on a frictionless table. A ${p.F} N horizontal force pushes the ${f1(p.m1)} kg block toward the ${f1(p.m2)} kg block. The force the ${f1(p.m1)} kg block exerts on the ${f1(p.m2)} kg block is:`,
    answer: p => p.m2 * p.a, wrong: p => [p.m1 * p.a, p.F, p.a], suffix: "N" },

  { type: "mc", id: "F-incline-constant-v", unit: "F", diff: "m",
    gen: r => ({ deg: r.pick([20, 25, 30, 35, 40, 50]) }),
    text: p => `A block slides down a ${p.deg}° incline at constant speed. The coefficient of kinetic friction between block and incline is:`,
    answer: p => Math.tan(p.deg * Math.PI / 180),
    wrong: p => [Math.tan(p.deg * Math.PI / 180) / 2, Math.sin(p.deg * Math.PI / 180), Math.cos(p.deg * Math.PI / 180)], fmt: f2 },

  { type: "mc", id: "F-wall-friction", unit: "F", diff: "m",
    gen: r => ({ m: r.pick([1, 2, 3, 4]), N: r.pick([40, 50, 60, 80, 100]), mu: r.pick([0.4, 0.5, 0.6]) }),
    ok: p => p.mu * p.N > 11.5 * p.m && p.N !== 10 * p.m,
    text: p => `A ${f1(p.m)} kg block is pressed against a vertical wall by a ${p.N} N horizontal force and stays at rest. The coefficient of static friction is ${f2(p.mu)} (g = 10 m/s²). The friction force on the block is:`,
    correct: p => `${n(10 * p.m)} N`, wrong: p => [`${n(p.mu * p.N)} N`, `${n(p.N)} N`, "0 N"] },

  { type: "mc", id: "F-incline-net-force", unit: "F", diff: "m",
    gen: r => ({ m: r.pick([2, 3, 4, 5, 6]), ...r.pick([{ deg: 30, s: 0.5, c: Math.sqrt(3) / 2 }, ...TRI]) }),
    text: p => `A ${p.m} kg block sits on a frictionless ${p.deg}° incline${p.deg === 30 ? "" : ` (sin ${p.deg}° = ${f2(p.s)}, cos ${p.deg}° = ${f2(p.c)})`} (g = 10 m/s²). The net force along the incline is:`,
    answer: p => 10 * p.m * p.s,
    wrong: p => [10 * p.m, 10 * p.m * p.c, 0], suffix: "N", fmt: int },

  { type: "mc", id: "F-planet-gravity-ratio", unit: "F", diff: "m",
    gen: r => ({ M: r.pick([2, 3, 4]), R: r.pick([2, 3]) }),
    ok: p => p.M !== p.R * p.R && new Set([p.M / (p.R * p.R), p.M / p.R, p.M * p.R * p.R, 1 / (p.R * p.R)].map(x => x.toFixed(4))).size === 4,
    text: p => `Planet X has ${WORD[p.M]} Earth’s mass and ${WORD[p.R]} Earth’s radius. Compared with your weight W at Earth’s surface, your weight at Planet X’s surface is:`,
    correct: p => `${n2(p.M / (p.R * p.R))}W`,
    wrong: p => [`${n2(p.M / p.R)}W`, `${n2(p.M * p.R * p.R)}W`, `${n2(1 / (p.R * p.R))}W`] },

  { type: "mc", id: "F-atwood-tension", unit: "F", diff: "h",
    gen: r => ({ m1: r.pick([2, 3, 4]), m2: r.pick([4, 5, 6, 8]) }), ok: p => p.m1 < p.m2,
    text: p => `A ${f1(p.m1)} kg mass and a ${f1(p.m2)} kg mass hang from opposite ends of a light string over a frictionless pulley (g = 10 m/s²). The tension in the string is:`,
    answer: p => 20 * p.m1 * p.m2 / (p.m1 + p.m2), wrong: p => [10 * p.m1, 5 * (p.m1 + p.m2), 10 * p.m2], suffix: "N" },

  { type: "mc", id: "F-atwood-acceleration-mc", unit: "F", diff: "h",
    gen: r => ({ m1: r.pick([1, 2, 3, 4]), m2: r.pick([3, 4, 5, 6]), g: 10 }),
    ok: p => p.m2 > p.m1,
    text: p => `Masses of ${p.m1} kg and ${p.m2} kg hang from a light string over a frictionless pulley. Their acceleration (g = ${n(p.g)} m/s²) is:`,
    answer: p => p.g * (p.m2 - p.m1) / (p.m1 + p.m2),
    wrong: p => [p.g * (p.m2 - p.m1) / (2 * (p.m1 + p.m2)), p.g / 2, p.g], suffix: "m/s²" },

  { type: "mc", id: "F-static-friction-below-max", unit: "F", diff: "h",
    gen: r => ({ m: r.pick([2, 4, 5, 6]), muS: r.pick([0.4, 0.5, 0.6]), F: r.pick([4, 6, 8, 12]) }),
    ok: p => p.F < p.muS * 10 * p.m - 2 && dp(p.muS * 10 * p.m, 1) && p.F !== p.muS * 10 * p.m,
    text: p => `A ${p.m} kg crate rests on a horizontal floor with static friction coefficient μs = ${f2(p.muS)} (g = 10 m/s²). A ${p.F} N horizontal push is applied and the crate does not move. What is the magnitude of the static friction force on the crate?`,
    answer: p => p.F,
    wrong: p => [p.muS * 10 * p.m, 10 * p.m, 0], suffix: "N" },

  { type: "mc", id: "F-angled-pull-normal-force", unit: "F", diff: "h",
    gen: r => ({ m: r.pick([4, 5, 6, 8]), F: r.pick([10, 15, 20, 25]), ...r.pick(TRI) }),
    ok: p => 10 * p.m > p.F * p.s + 5,
    text: p => `A ${p.m} kg sled is pulled across a level floor by a ${p.F} N rope angled ${p.deg}° above the horizontal (sin ${p.deg}° = ${f2(p.s)}, cos ${p.deg}° = ${f2(p.c)}, g = 10 m/s²). The normal force exerted by the floor on the sled is:`,
    answer: p => 10 * p.m - p.F * p.s,
    wrong: p => [10 * p.m, 10 * p.m + p.F * p.s, 10 * p.m - p.F * p.c], suffix: "N" },

  { type: "mc", id: "F-orbit-speed-radius", unit: "F", diff: "h",
    gen: r => ({ k: r.pick([4, 9]) }),
    text: p => `Satellite A orbits a planet in a circle of radius R, and identical Satellite B orbits in a circle of radius ${p.k}R. Compared with Satellite A’s orbital speed, Satellite B’s orbital speed is:`,
    correct: p => ({ 4: "half as large", 9: "one-third as large" })[p.k],
    wrong: p => ({ 4: ["one-quarter as large", "twice as large", "four times as large"], 9: ["one-ninth as large", "three times as large", "nine times as large"] })[p.k] },

  // ------------------------------------------------------------------ 35 new free response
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

  { type: "frq", id: "F-grav-force-scaling", unit: "F", diff: "e", label: "N",
    gen: r => ({ F: r.pick([36, 72, 90, 108, 144, 180]), d: r.pick([2, 3]) }),
    text: p => `Two asteroids attract each other with a gravitational force of ${p.F} N when separated by distance d. What is the gravitational force between them when their center-to-center distance increases to ${p.d}d?`,
    answer: p => p.F / (p.d * p.d) },

  { type: "frq", id: "F-connected-blocks-equal-accel", unit: "F", diff: "e", label: "m/s²",
    gen: r => {
      const m1 = r.pick([2, 3, 4]), m2 = r.pick([1, 2, 4]), a = r.pick([2, 3, 4, 5]);
      return { m1, m2, a, F: (m1 + m2) * a };
    },
    text: p => `A ${p.m1} kg block and a ${p.m2} kg block are tied together by a light string on a frictionless table and pulled horizontally with a ${p.F} N force. What is the acceleration of the two-block system?`,
    answer: p => p.a },

  { type: "frq", id: "F-mass-from-accel-graph", unit: "F", diff: "e", label: "kg",
    gen: r => ({ m: r.pick([2, 4, 5, 8]), F: r.pick([20, 40]) }),
    text: p => `A graph of net force versus acceleration for a lab cart is a straight line through the origin passing through (${p.F / p.m} m/s², ${p.F} N). What is the mass of the cart?`,
    answer: p => p.m },

  { type: "frq", id: "F-vertical-lift-two-blocks", unit: "F", diff: "e", label: "N",
    gen: r => ({ m1: r.pick([2, 3, 4]), m2: r.pick([1, 2, 3]) }),
    text: p => `A ${p.m1} kg block hangs at rest beneath a ${p.m2} kg block connected by a vertical string attached to the ceiling (g = 10 m/s²). What is the tension in the upper string attached to the ceiling?`,
    answer: p => 10 * (p.m1 + p.m2) },

  { type: "frq", id: "F-elevator-up", unit: "F", diff: "m", label: "N",
    gen: r => ({ m: r.int(40, 90, 5), a: r.pick([1, 2, 3, 4]) }),
    text: p => `A ${p.m} kg person stands on a scale in an elevator accelerating upward at ${f1(p.a)} m/s² (g = 10 m/s²). What does the scale read?`,
    answer: p => p.m * (10 + p.a) },

  { type: "frq", id: "F-planet-g", unit: "F", diff: "m", label: "m/s²",
    gen: r => { const [M, R] = r.pick([[2, 2], [1, 2], [8, 2], [2, 1], [4, 4]]); return { M, R }; },
    text: p => `A planet has ${p.M === 1 ? "the same mass as Earth" : `${WORD[p.M]} Earth’s mass`} and ${p.R === 1 ? "the same radius as Earth" : `${WORD[p.R]} Earth’s radius`}. If g at Earth’s surface is 10 m/s², what is the free-fall acceleration at the planet’s surface?`,
    answer: p => 10 * p.M / (p.R * p.R) },

  { type: "frq", id: "F-incline-accel", unit: "F", diff: "m", label: "m/s²",
    gen: r => ({ m: r.pick([2, 3, 4, 5, 6, 8]), mu: r.pick([0.1, 0.2, 0.25, 0.3, 0.5]), ...r.pick(TRI) }),
    ok: p => 10 * (p.s - p.mu * p.c) > 0.5,
    text: p => `A ${f1(p.m)} kg block slides down a ${p.deg}° incline with μk = ${f2(p.mu)} (sin ${p.deg}° = ${f2(p.s)}, cos ${p.deg}° = ${f2(p.c)}, g = 10 m/s²). What is its acceleration down the incline?`,
    answer: p => 10 * (p.s - p.mu * p.c) },

  { type: "frq", id: "F-incline-hold-force", unit: "F", diff: "m", label: "N",
    gen: r => ({ m: r.pick([2, 3, 4, 5, 8, 10]), ...r.pick(TRI) }),
    text: p => `A ${p.m} kg block rests on a frictionless ${p.deg}° incline (sin ${p.deg}° = ${f2(p.s)}, cos ${p.deg}° = ${f2(p.c)}, g = 10 m/s²). What force parallel to the incline would hold it in place?`,
    answer: p => 10 * p.m * p.s },

  { type: "frq", id: "F-bucket-tension", unit: "F", diff: "m", label: "N",
    gen: r => ({ m: r.pick([2, 4, 5, 8, 10]), a: r.pick([0.5, 1, 1.5, 2, 3]) }),
    text: p => `A ${p.m} kg bucket is lifted by a rope with an upward acceleration of ${n(p.a)} m/s² (g = 10 m/s²). What is the tension in the rope?`,
    answer: p => p.m * (10 + p.a) },

  { type: "frq", id: "F-curve-friction-force", unit: "F", diff: "m", label: "N",
    gen: r => ({ m: r.pick([800, 1000, 1200, 1500]), v: r.pick([10, 12, 15, 20]), rad: r.pick([25, 40, 50, 80]) }),
    ok: p => isInt(p.m * p.v * p.v / p.rad),
    text: p => `A ${p.m} kg car rounds a flat circular curve of radius ${p.rad} m at a constant speed of ${p.v} m/s. What horizontal static friction force acts on the car?`,
    answer: p => p.m * p.v * p.v / p.rad },

  { type: "frq", id: "F-hill-crest-normal", unit: "F", diff: "m", label: "N",
    gen: r => ({ m: r.pick([800, 1000, 1200]), R: r.pick([40, 50, 80, 100]), v: r.pick([10, 15, 20]) }),
    ok: p => 10 - p.v * p.v / p.R >= 1 && isInt(p.m * (10 - p.v * p.v / p.R)),
    text: p => `A ${p.m} kg car drives over the top of a circular hill of radius ${p.R} m at ${p.v} m/s (g = 10 m/s²). What is the normal force exerted by the road on the car at the crest?`,
    answer: p => p.m * (10 - p.v * p.v / p.R) },

  { type: "frq", id: "F-net-force-from-motion", unit: "F", diff: "m", label: "N",
    gen: r => ({ m: r.pick([3, 4, 5, 6, 8]), v1: r.pick([2, 4, 6]), v2: r.pick([10, 14, 18, 22]), t: r.pick([2, 4]) }),
    text: p => `A ${p.m} kg object speeds up uniformly from ${p.v1} m/s to ${p.v2} m/s in ${p.t} s. What is the magnitude of the net force acting on it?`,
    answer: p => p.m * (p.v2 - p.v1) / p.t },

  { type: "frq", id: "F-spring-stretch-from-mass", unit: "F", diff: "m", label: "m",
    gen: r => ({ m: r.pick([0.5, 1, 1.5, 2, 3]), k: r.pick([50, 100, 200]) }),
    ok: p => dp(10 * p.m / p.k, 3),
    text: p => `A ${n(p.m)} kg block hangs in equilibrium from a vertical spring of spring constant ${p.k} N/m (g = 10 m/s²). How far does the spring stretch?`,
    answer: p => 10 * p.m / p.k },

  { type: "frq", id: "F-table-pulley-tension", unit: "F", diff: "m", label: "N",
    gen: r => {
      const m1 = r.pick([2, 3, 4, 6]), m2 = r.pick([1, 2, 3, 4]);
      return { m1, m2 };
    },
    ok: p => dp(10 * p.m1 * p.m2 / (p.m1 + p.m2), 2),
    text: p => `A ${p.m1} kg block on a frictionless horizontal table is tied by a light string over a frictionless pulley to a hanging ${p.m2} kg block (g = 10 m/s²). What is the tension in the string?`,
    answer: p => 10 * p.m1 * p.m2 / (p.m1 + p.m2) },

  { type: "frq", id: "F-crate-accel", unit: "F", diff: "h", label: "m/s²",
    gen: r => {
      const m = r.pick([8, 10, 12, 15, 20]), mu = r.pick([0.1, 0.2, 0.25, 0.3, 0.4]), a = r.pick([1, 1.5, 2, 2.5, 3]);
      return { m, mu, a, F: rnd(m * (a + 10 * mu), 2) };
    },
    example: { m: 12, mu: 0.3, a: 2, F: 60 },
    text: p => `A ${p.m} kg crate is pushed across a floor by a ${n(p.F)} N horizontal force. The coefficient of kinetic friction is ${f2(p.mu)} (g = 10 m/s²). What is the crate’s acceleration?`,
    answer: p => p.a },

  { type: "frq", id: "F-atwood-tension-frq", unit: "F", diff: "h", label: "N",
    gen: r => { const [m1, m2] = r.pick([[4, 6], [2, 3], [3, 6], [2, 8], [6, 12], [4, 12], [1, 4], [5, 20]]); return { m1, m2 }; },
    text: p => `A ${f1(p.m1)} kg mass and a ${f1(p.m2)} kg mass hang from opposite ends of a light string over a frictionless pulley (g = 10 m/s²). What is the tension in the string?`,
    answer: p => 20 * p.m1 * p.m2 / (p.m1 + p.m2) },

  { type: "frq", id: "F-slide-stop-distance", unit: "F", diff: "h", label: "m",
    gen: r => ({ m: r.pick([1, 2, 3, 5]), mu: r.pick([0.2, 0.25, 0.4, 0.5]), v: r.pick([4, 5, 6, 8, 10]) }),
    ok: p => dp(p.v * p.v / (20 * p.mu), 2),
    text: p => `A ${p.m} kg block slides along a level floor with an initial speed of ${p.v} m/s. The coefficient of kinetic friction is ${f2(p.mu)} (g = 10 m/s²). How far does it slide before stopping?`,
    answer: p => p.v * p.v / (20 * p.mu) },

  { type: "frq", id: "F-table-pulley", unit: "F", diff: "h", label: "m/s²",
    gen: r => ({ m1: r.pick([1, 2, 3, 4, 5, 6, 8]), m2: r.pick([1, 2, 3, 4, 5]) }),
    ok: p => dp(10 * p.m2 / (p.m1 + p.m2), 2),
    text: p => `A ${n(p.m1)} kg block on a frictionless horizontal table is connected by a light string over a frictionless pulley to a ${n(p.m2)} kg block hanging over the edge (g = 10 m/s²). What is the acceleration of the blocks?`,
    answer: p => 10 * p.m2 / (p.m1 + p.m2) },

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

  { type: "frq", id: "F-two-blocks-with-friction", unit: "F", diff: "h", label: "m/s²",
    gen: r => ({
      mt: r.pick([1, 2, 3]), mb: r.pick([4, 5, 6]),
      muS: r.pick([0.3, 0.4, 0.5]), muK: r.pick([0.2, 0.3]), F: r.pick([20, 25, 30, 35, 40, 50]),
    }),
    text: p => `A ${p.mt} kg block rests on top of a ${p.mb} kg block on a frictionless horizontal table. The coefficient of static friction between the two blocks is ${f1(p.muS)}, and kinetic friction is ${f1(p.muK)} (g = 10 m/s²). If a horizontal force of ${p.F} N is applied to the bottom ${p.mb} kg block, what is the acceleration of the ${p.mb} kg block?`,
    answer: p => p.F <= p.muS * (p.mt + p.mb) * 10
      ? p.F / (p.mt + p.mb)
      : (p.F - p.muK * p.mt * 10) / p.mb },

  { type: "frq", id: "F-conical-pendulum-speed", unit: "F", diff: "h", label: "m/s",
    gen: r => ({ m: r.pick([0.2, 0.5, 1, 2]), L: r.pick([0.8, 1, 1.2, 1.5, 2]), ...r.pick(TRI) }),
    text: p => `A conical pendulum consists of a ${n(p.m)} kg bob attached to a ${f1(p.L)} m string swinging in a horizontal circle such that the string makes a ${p.deg}° angle with the vertical (cos ${p.deg}° = ${f2(p.c)}, sin ${p.deg}° = ${f2(p.s)}, g = 10 m/s²). What is the speed of the bob?`,
    answer: p => rnd(Math.sqrt(10 * p.L * p.s ** 2 / p.c), 2) },

  { type: "frq", id: "F-connected-blocks-tension", unit: "F", diff: "h", label: "N",
    gen: r => {
      const m1 = r.pick([2, 3, 4, 5]), m2 = r.pick([1, 2, 3, 4]), a = r.pick([1, 2, 3]);
      return { m1, m2, a, F: a * (m1 + m2) };
    },
    text: p => `A ${p.m1} kg block and a ${p.m2} kg block sit on a frictionless table, joined by a light string. A ${p.F} N horizontal force pulls the ${p.m1} kg block directly away from the ${p.m2} kg block. What is the tension in the string?`,
    answer: p => p.m2 * p.F / (p.m1 + p.m2) },

  { type: "frq", id: "F-vector-two-forces-perp", unit: "F", diff: "h", label: "m/s²",
    gen: r => {
      const [a, b, c] = r.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17]]);
      const k = r.pick([1, 2, 3]), m = r.pick([2, 4, 5]);
      return { F1: a * k, F2: b * k, Fnet: c * k, m };
    },
    ok: p => dp(p.Fnet / p.m, 2),
    text: p => `Two horizontal forces act on a ${p.m} kg object on a frictionless surface: ${p.F1} N east and ${p.F2} N north. What is the magnitude of the object’s acceleration?`,
    answer: p => p.Fnet / p.m },

  { type: "frq", id: "F-elevator-braking-tension", unit: "F", diff: "h", label: "N",
    gen: r => ({ m: r.pick([400, 500, 600, 800]), v: r.pick([4, 6, 8, 10]), t: r.pick([2, 4, 5]) }),
    ok: p => isInt(p.m * (10 + p.v / p.t)),
    text: p => `A ${p.m} kg elevator moving downward at ${p.v} m/s slows uniformly to rest in ${p.t} s (g = 10 m/s²). What is the tension in its cable while braking?`,
    answer: p => p.m * (10 + p.v / p.t) },

  { type: "frq", id: "F-angled-pull-friction-accel", unit: "F", diff: "h", label: "m/s²",
    gen: r => ({ m: r.pick([4, 5, 6, 8]), F: r.pick([20, 25, 30, 40]), mu: r.pick([0.2, 0.25, 0.3]), ...r.pick(TRI) }),
    ok: p => {
      const N = 10 * p.m - p.F * p.s;
      const net = p.F * p.c - p.mu * N;
      return N > 10 && net > 2 && dp(net / p.m, 2);
    },
    text: p => `A ${p.m} kg crate is pulled across a rough horizontal floor (μk = ${f2(p.mu)}) by a ${p.F} N rope directed ${p.deg}° above the horizontal (sin ${p.deg}° = ${f2(p.s)}, cos ${p.deg}° = ${f2(p.c)}, g = 10 m/s²). What is the crate’s horizontal acceleration?`,
    answer: p => (p.F * p.c - p.mu * (10 * p.m - p.F * p.s)) / p.m },

  { type: "frq", id: "F-table-pulley-friction", unit: "F", diff: "h", label: "m/s²",
    gen: r => ({ m1: r.pick([4, 5, 6, 8]), m2: r.pick([3, 4, 5, 6]), mu: r.pick([0.2, 0.25, 0.5]) }),
    ok: p => 10 * (p.m2 - p.mu * p.m1) > 2 && dp(10 * (p.m2 - p.mu * p.m1) / (p.m1 + p.m2), 2),
    text: p => `A ${p.m1} kg block sits on a rough horizontal table (μk = ${f2(p.mu)}) and is connected by a light string over a frictionless pulley to a hanging ${p.m2} kg block (g = 10 m/s²). What is the acceleration of the blocks?`,
    answer: p => 10 * (p.m2 - p.mu * p.m1) / (p.m1 + p.m2) },

  { type: "frq", id: "F-planet-orbit-accel", unit: "F", diff: "h", label: "m/s²",
    gen: r => ({ gSurf: r.pick([9.6, 10, 12]), hRatio: r.pick([1, 2, 3]) }),
    ok: p => dp(p.gSurf / (p.hRatio + 1) ** 2, 2),
    text: p => `At the surface of a planet of radius R, the gravitational field strength is ${n(p.gSurf)} m/s². What is the magnitude of the gravitational acceleration of a satellite orbiting at an altitude of ${p.hRatio === 1 ? "R" : `${p.hRatio}R`} above the planet’s surface?`,
    answer: p => p.gSurf / (p.hRatio + 1) ** 2 },

  { type: "frq", id: "F-car-dip-normal-force", unit: "F", diff: "h", label: "N",
    gen: r => ({ m: r.pick([800, 1000, 1200]), R: r.pick([40, 50, 80, 100]), v: r.pick([10, 15, 20]) }),
    ok: p => isInt(p.m * (10 + p.v * p.v / p.R)),
    text: p => `A ${p.m} kg car passes through the lowest point of a circular dip of radius ${p.R} m at ${p.v} m/s (g = 10 m/s²). What is the normal force exerted by the road on the car at the bottom?`,
    answer: p => p.m * (10 + p.v * p.v / p.R) },

  { type: "frq", id: "F-rotor-min-omega", unit: "F", diff: "h", label: "rad/s",
    gen: r => {
      const w = r.pick([4, 5, 6, 8]), mu = r.pick([0.2, 0.25, 0.4, 0.5]);
      return { w, mu, R: rnd(10 / (mu * w * w), 4) };
    },
    ok: p => dp(p.R, 2) && p.R >= 0.4 && p.R <= 5,
    text: p => `A person stands against the inner vertical wall of a spinning cylindrical ride of radius ${n(p.R)} m (μs = ${f2(p.mu)}, g = 10 m/s²). What is the minimum angular speed needed so the person does not slide down?`,
    answer: p => p.w },
];
