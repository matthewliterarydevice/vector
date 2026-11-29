"use strict";
const { n, n2, f1, f2, f3, int, rnd, isInt, dp, commas, pi, sci, sciExact, ORD, aan } = require("../template-engine");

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

  { type: "mc", id: "P-bat-force", unit: "P", diff: "h",
    gen: r => ({ m: r.pick([0.1, 0.15, 0.2, 0.25, 0.5]), v: r.pick([20, 30, 40, 50]), t: r.pick([2, 4, 5, 8, 10]) }),
    ok: p => isInt(p.m * 2 * p.v / (p.t / 1000)), example: { m: 0.15, v: 40, t: 5 },
    text: p => `A ${f2(p.m)} kg ball moving at +${p.v} m/s is struck by a bat and leaves at −${p.v} m/s. The contact lasts ${f1(p.t)} ms. The magnitude of the average force on the ball is:`,
    answer: p => p.m * 2 * p.v / (p.t / 1000), wrong: p => [p.m * p.v / (p.t / 1000), 4 * p.m * p.v / (p.t / 1000), 2 * p.m * p.v], suffix: "N" },

  { type: "mc", id: "P-center-of-mass", unit: "P", diff: "h",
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

  { type: "frq", id: "P-elastic-target-speed", unit: "P", diff: "h", label: "m/s",
    gen: r => ({ m1: r.pick([2, 3, 4, 5, 6]), m2: r.pick([1, 2, 3]), v: r.pick([3, 4, 5, 6, 8]) }),
    ok: p => dp(2 * p.m1 * p.v / (p.m1 + p.m2), 2), example: { m1: 3, m2: 1, v: 4 },
    text: p => `A ${f1(p.m1)} kg block moving at ${f1(p.v)} m/s collides head-on and elastically with a ${f1(p.m2)} kg block initially at rest. What is the ${f1(p.m2)} kg block’s speed after the collision?`,
    answer: p => 2 * p.m1 * p.v / (p.m1 + p.m2) },

  // ------------------------------------------------------------------ more free response
  { type: "frq", id: "P-momentum-value", unit: "P", diff: "e", label: "kg·m/s",
    gen: r => ({ m: r.pick([0.5, 2, 3, 5, 8, 10]), v: r.pick([2, 3, 4, 6, 10]) }),
    text: p => `What is the magnitude of the momentum of a ${n(p.m)} kg cart moving at ${p.v} m/s?`,
    answer: p => p.m * p.v },

  { type: "frq", id: "P-impulse-force-time", unit: "P", diff: "e", label: "N·s",
    gen: r => ({ F: r.pick([10, 20, 25, 40, 50]), t: r.pick([0.2, 0.5, 2, 3, 4]) }),
    text: p => `A constant ${p.F} N force acts on an object for ${n(p.t)} s. What is the magnitude of the impulse delivered to the object?`,
    answer: p => p.F * p.t },

  { type: "frq", id: "P-speed-after-impulse", unit: "P", diff: "h", label: "m/s",
    gen: r => ({ v0: r.pick([2, 3, 5, 8]), J: r.pick([2, 3, 4, 6, 8, 12]), m: r.pick([0.5, 1, 2, 4]) }),
    ok: p => dp(p.J / p.m, 2),
    text: p => `A ${n(p.m)} kg ball moving at ${p.v0} m/s receives a ${p.J} N·s impulse in its direction of motion. What is its new speed?`,
    answer: p => p.v0 + p.J / p.m },

  { type: "frq", id: "P-cannon-recoil", unit: "P", diff: "h", label: "m/s",
    gen: r => ({ M: r.pick([100, 200, 500, 800, 1000]), m: r.pick([2, 5, 10, 20]), v: r.pick([100, 200, 300, 400]) }),
    ok: p => dp(p.m * p.v / p.M, 2),
    text: p => `A ${p.M} kg cannon on frictionless wheels fires a ${n(p.m)} kg shell horizontally at ${p.v} m/s. What is the cannon’s recoil speed?`,
    answer: p => p.m * p.v / p.M },

  { type: "frq", id: "P-catch-up-stick", unit: "P", diff: "h", label: "m/s",
    gen: r => ({ m1: r.pick([1, 2, 3, 4]), v1: r.pick([4, 5, 6, 8, 10]), m2: r.pick([1, 2, 3, 4]), v2: r.pick([1, 2, 3]) }),
    ok: p => p.v1 > p.v2 && dp((p.m1 * p.v1 + p.m2 * p.v2) / (p.m1 + p.m2), 2),
    text: p => `A ${n(p.m1)} kg cart moving at ${p.v1} m/s catches up to and sticks to a ${n(p.m2)} kg cart moving in the same direction at ${p.v2} m/s. What is their speed after the collision?`,
    answer: p => (p.m1 * p.v1 + p.m2 * p.v2) / (p.m1 + p.m2) },

  { type: "frq", id: "P-bullet-wall-force", unit: "P", diff: "h", label: "N",
    gen: r => ({ m: r.pick([0.01, 0.02, 0.05]), v: r.pick([200, 300, 400, 500]), t: r.pick([0.001, 0.002, 0.004, 0.005]) }),
    ok: p => isInt(p.m * p.v / p.t),
    text: p => `A ${p.m.toFixed(2)} kg bullet moving at ${p.v} m/s stops in ${p.t.toFixed(3)} s after entering a wall. What is the magnitude of the average force the wall exerts on it?`,
    answer: p => p.m * p.v / p.t },

  { type: "frq", id: "P-explosion-speed", unit: "P", diff: "h", label: "m/s",
    gen: r => ({ m1: r.pick([1, 2, 3, 4]), v1: r.pick([6, 8, 10, 12, 15]), m2: r.pick([2, 3, 4, 6]) }),
    ok: p => p.m2 !== p.m1 && dp(p.m1 * p.v1 / p.m2, 2),
    text: p => `A stationary ${n(p.m1 + p.m2)} kg object explodes into a ${n(p.m1)} kg piece and a ${n(p.m2)} kg piece. The ${n(p.m1)} kg piece moves at ${p.v1} m/s. What is the speed of the ${n(p.m2)} kg piece?`,
    answer: p => p.m1 * p.v1 / p.m2 },

  { type: "frq", id: "P-stick-then-slide", unit: "P", diff: "h", label: "m",
    gen: r => ({ m1: r.pick([1, 2, 3, 4]), m2: r.pick([1, 2, 3, 4]), v: r.pick([4, 6, 8, 10, 12]), mu: r.pick([0.2, 0.25, 0.4, 0.5]) }),
    ok: p => dp((p.m1 * p.v / (p.m1 + p.m2)) ** 2 / (20 * p.mu), 2),
    text: p => `A ${n(p.m1)} kg block moving at ${p.v} m/s collides with and sticks to a stationary ${n(p.m2)} kg block on a rough floor (μk = ${f2(p.mu)}, g = 10 m/s²). How far do the stuck-together blocks slide before stopping?`,
    answer: p => (p.m1 * p.v / (p.m1 + p.m2)) ** 2 / (20 * p.mu) },

  { type: "frq", id: "P-two-dimensional-stick", unit: "P", diff: "h", label: "m/s",
    gen: r => { const [a, b] = r.pick([[3, 4], [6, 8], [5, 12], [9, 12], [8, 15]]); return { m: r.pick([1, 2, 3]), a, b }; },
    text: p => `Two identical ${n(p.m)} kg carts collide and stick together. Just before the collision one moves east at ${p.a} m/s and the other moves north at ${p.b} m/s. What is the speed of the combined carts just after the collision?`,
    answer: p => Math.sqrt(p.a * p.a + p.b * p.b) / 2 },

  { type: "frq", id: "P-skaters-separation", unit: "P", diff: "h", label: "m",
    gen: r => ({ m1: r.pick([40, 50, 60, 80]), m2: r.pick([40, 60, 80, 100]), v1: r.pick([1, 1.5, 2, 3]), t: r.pick([2, 3, 4, 5]) }),
    ok: p => p.m1 !== p.m2 && dp((p.v1 + p.m1 * p.v1 / p.m2) * p.t, 2),
    text: p => `Two skaters, ${p.m1} kg and ${p.m2} kg, stand at rest on frictionless ice and push off each other. The ${p.m1} kg skater glides away at ${n(p.v1)} m/s. How far apart are the skaters ${p.t} s after the push?`,
    answer: p => (p.v1 + p.m1 * p.v1 / p.m2) * p.t },

  { type: "frq", id: "P-solve-initial-velocity-from-impulse", unit: "P", diff: "h", label: "m/s",
    gen: r => {
      const m = r.pick([1, 2, 3, 4]), vi = r.pick([2, 3, 4, 5]), J = r.pick([4, 6, 8, 10, 12]);
      return { m, vi, J, vf: vi + J / m };
    },
    example: { m: 2, vi: 3, J: 8, vf: 7 },
    text: p => `From J = m(vf − vi), find the initial velocity vi if a ${p.m} kg object ends at ${n(p.vf)} m/s after receiving an ${p.J} N·s impulse in its direction of motion.`,
    answer: p => p.vf - p.J / p.m },

  // ------------------------------------------------------------------ replacements for static numerical questions
  { type: "mc", id: "P-equal-mass-elastic-deflection-angle", unit: "P", diff: "h", replaces: 9,
    gen: r => ({ m: 2, v: 5, theta: r.pick([30, 40, 50, 60]) }),
    example: { m: 2, v: 5, theta: 30 },
    text: p => `A ${n(p.m)} kg puck moving at ${n(p.v)} m/s collides elastically with a stationary ${n(p.m)} kg puck at a glancing angle. After the collision, the first puck moves at ${p.theta}° from its original path. At what angle from the original path does the second puck move?`,
    answer: p => 90 - p.theta, wrong: p => [p.theta, 45, 90], suffix: "°" },

  { type: "mc", id: "P-sticky-cart-final-speed", unit: "P", diff: "h", replaces: 33,
    gen: r => ({ m1: r.pick([1, 2, 3, 4]), m2: r.pick([1, 2, 3, 4]), v: r.pick([2, 3, 4, 5, 6]) }),
    example: { m1: 2, m2: 1, v: 3 },
    text: p => `A ${n(p.m1)} kg cart moving at ${n(p.v)} m/s sticks to a ${n(p.m2)} kg cart at rest. The final speed is:`,
    answer: p => p.m1 * p.v / (p.m1 + p.m2),
    wrong: p => [p.v * p.m1, p.v / (p.m1 + p.m2), p.v], suffix: "m/s" },

  { type: "mc", id: "P-wall-rebound-impulse-magnitude", unit: "P", diff: "h", replaces: 54,
    gen: r => ({ m: r.pick([0.25, 0.5, 1, 2]), v1: r.pick([4, 5, 6, 8, 10]), v2: r.pick([2, 3, 4, 5, 6]) }),
    example: { m: 0.5, v1: 6, v2: 4 },
    text: p => `A ${n(p.m)} kg ball hits a wall at +${n(p.v1)} m/s and rebounds at −${n(p.v2)} m/s. The magnitude of the impulse is:`,
    answer: p => p.m * (p.v1 + p.v2),
    wrong: p => [p.m * (p.v1 - p.v2), 0.5 * p.m * (p.v1 + p.v2), 2 * p.m * (p.v1 + p.v2)], suffix: "N·s" },

  { type: "frq", id: "P-glancing-elastic-second-puck-speed", unit: "P", diff: "h", replaces: 5, label: "m/s",
    gen: r => {
      const angle = r.pick([{ theta: 37, c: 0.8, s: 0.6 }, { theta: 53, c: 0.6, s: 0.8 }]);
      const v0 = r.pick([5, 10, 15, 20]);
      return { m: 2, v0, v1: v0 * angle.c, ...angle };
    },
    example: { m: 2, v0: 10, v1: 6, theta: 53, c: 0.6, s: 0.8 },
    text: p => `A ${n(p.m)} kg puck sliding at ${n(p.v0)} m/s on frictionless ice strikes a stationary ${n(p.m)} kg puck off-center. After the collision, the first puck moves at ${n(p.v1)} m/s at an angle of ${p.theta}° (cos ${p.theta}° = ${n(p.c)}, sin ${p.theta}° = ${n(p.s)}) from its original direction. What is the speed of the second puck after the collision?`,
    answer: p => Math.sqrt((p.v0 - p.v1 * p.c) ** 2 + (p.v1 * p.s) ** 2) },

  { type: "frq", id: "P-cannon-recoil-angle", unit: "P", diff: "h", replaces: 6, label: "m/s",
    gen: r => ({ M: r.pick([10, 20, 50, 100]), m: r.pick([1, 2, 3, 4]), v: r.pick([20, 30, 40, 50]), theta: r.pick([30, 45, 60]), g: 10 }),
    example: { M: 10, m: 2, v: 30, theta: 60, g: 10 },
    text: p => `A ${n(p.M)} kg cannon sits on a frictionless horizontal track and fires a ${n(p.m)} kg shell at an angle of ${p.theta}° above the horizontal with a muzzle speed of ${n(p.v)} m/s relative to the ground. What is the recoil speed of the cannon?`,
    answer: p => p.m * p.v * Math.cos(p.theta * Math.PI / 180) / p.M },

  { type: "frq", id: "P-ballistic-pendulum-height", unit: "P", diff: "h", replaces: 19, label: "m",
    gen: r => ({ mb: r.pick([0.01, 0.02, 0.05]), M: r.pick([0.95, 1.98, 2.95]), vb: r.pick([200, 300, 400, 500]), L: r.pick([1, 1.5, 2, 2.5]), g: 10 }),
    example: { mb: 0.02, M: 1.98, vb: 400, L: 2, g: 10 },
    text: p => `A ${n(p.mb)} kg bullet moving horizontally at ${n(p.vb)} m/s strikes and embeds itself in a ${n(p.M)} kg wooden block suspended by ${n(p.L)} m long strings (a ballistic pendulum). To what maximum vertical height does the block rise? (g = ${n(p.g)} m/s²)`,
    answer: p => (p.mb * p.vb / (p.mb + p.M)) ** 2 / (2 * p.g) },

  { type: "frq", id: "P-elastic-head-on-second-speed", unit: "P", diff: "h", replaces: 20, label: "m/s",
    gen: r => ({ m1: r.pick([2, 3, 4, 5]), m2: r.pick([2, 3, 4, 5]), u1: r.pick([4, 5, 6, 8]), u2: r.pick([1, 2, 3, 4]), dir: "east" }),
    example: { m1: 4, m2: 2, u1: 6, u2: 3, dir: "east" },
    text: p => `A ${n(p.m1)} kg ball moving ${p.dir} at ${n(p.u1)} m/s collides elastically head-on with a ${n(p.m2)} kg ball moving west at ${n(p.u2)} m/s. What is the speed of the ${n(p.m2)} kg ball immediately after the collision?`,
    answer: p => Math.abs((2 * p.m1 * p.u1 + (p.m1 - p.m2) * p.u2) / (p.m1 + p.m2)) },

  { type: "frq", id: "P-sticky-cart-pair-speed", unit: "P", diff: "h", replaces: 35, label: "m/s",
    gen: r => ({ m1: r.pick([1, 2, 3, 4]), m2: r.pick([1, 2, 3, 4]), v: r.pick([2, 3, 4, 5, 6]) }),
    example: { m1: 3, m2: 1, v: 4 },
    text: p => `A ${n(p.m1)} kg cart moving at ${n(p.v)} m/s collides with a ${n(p.m2)} kg cart at rest and they stick together. What is their final speed?`,
    answer: p => p.m1 * p.v / (p.m1 + p.m2) },

  { type: "frq", id: "P-rebounding-ball-target-speed", unit: "P", diff: "h", replaces: 36, label: "m/s",
    gen: r => ({ m1: r.pick([1, 2, 3]), m2: r.pick([2, 3, 4, 5]), v1: r.pick([4, 5, 6, 8]), vRebound: r.pick([1, 2, 3, 4]) }),
    example: { m1: 1, m2: 4, v1: 5, vRebound: 3 },
    text: p => `A ${n(p.m1)} kg ball moving at ${n(p.v1)} m/s hits a stationary ${n(p.m2)} kg ball head-on and rebounds at ${n(p.vRebound)} m/s. What is the ${n(p.m2)} kg ball’s speed afterward?`,
    answer: p => p.m1 * (p.v1 + p.vRebound) / p.m2 },

  { type: "frq", id: "P-sticky-cart-speed-variant", unit: "P", diff: "h", replaces: 47, label: "m/s",
    gen: r => ({ m1: r.pick([1, 2, 3, 4]), m2: r.pick([1, 2, 3, 4]), v: r.pick([2, 3, 4, 5, 6]) }),
    example: { m1: 2, m2: 1, v: 3 },
    text: p => `A ${n(p.m1)} kg cart moving at ${n(p.v)} m/s collides with a stationary ${n(p.m2)} kg cart, and they stick together. What is their speed immediately after the collision?`,
    answer: p => p.m1 * p.v / (p.m1 + p.m2) },
];
