"use strict";
const { n, n2, f1, f2, f3, int, rnd, isInt, dp, commas, pi, sci, sciExact, ORD, aan } = require("../template-engine");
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

  { type: "mc", id: "E-equal-ke-ratio", unit: "E", diff: "h",
    gen: r => { const m1 = r.pick([0.5, 1, 2, 3]), q = r.pick([4, 9, 16]); return { m1, q, m2: m1 * q }; },
    example: { m1: 1, q: 4, m2: 4 },
    text: p => `A ${f1(p.m1)} kg object and a ${f1(p.m2)} kg object have equal kinetic energies. The ratio of the speed of the ${f1(p.m1)} kg object to the speed of the ${f1(p.m2)} kg object is:`,
    correct: p => `${Math.sqrt(p.q)} : 1`, wrong: p => [`1 : ${Math.sqrt(p.q)}`, `${p.q} : 1`, "1 : 1"] },

  { type: "mc", id: "E-pendulum-release", unit: "E", diff: "h",
    gen: r => ({ deg: r.pick([60, 90]) }), example: { deg: 60 },
    text: p => `A pendulum bob on a string of length L is released from rest with the string ${p.deg}° from the vertical. Its speed at the lowest point is:`,
    correct: p => ({ 60: "√(gL)", 90: "√(2gL)" })[p.deg],
    wrong: p => (p.deg === 60 ? ["√(2gL)", "√(gL/2)", "½√(gL)"] : ["√(gL)", "√(gL/2)", "2√(gL)"]) },

  // ------------------------------------------------------------------ free response
  { type: "frq", id: "E-work-at-angle", unit: "E", diff: "h", label: "J",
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

  { type: "frq", id: "E-braking-force", unit: "E", diff: "h", label: "N",
    gen: r => ({ m: r.pick([800, 1000, 1200, 1500]), v1: r.pick([15, 20, 25, 30]), v2: r.pick([5, 10, 15]), d: r.pick([40, 50, 60, 80, 100]) }),
    ok: p => p.v2 < p.v1 && isInt(0.5 * p.m * (p.v1 ** 2 - p.v2 ** 2) / p.d), example: { m: 1000, v1: 20, v2: 10, d: 50 },
    text: p => `A ${p.m} kg car slows from ${p.v1} m/s to ${p.v2} m/s while braking over ${p.d} m on level ground. What is the magnitude of the average braking force?`,
    answer: p => 0.5 * p.m * (p.v1 ** 2 - p.v2 ** 2) / p.d },

  // ------------------------------------------------------------------ more free response
  { type: "frq", id: "E-lifting-power", unit: "E", diff: "h", label: "W",
    gen: r => ({ m: r.pick([20, 40, 50, 100, 200]), v: r.pick([0.5, 1, 1.5, 2]) }),
    text: p => `A motor lifts a ${p.m} kg load straight up at a constant ${n(p.v)} m/s (g = 10 m/s²). What power must the motor supply?`,
    answer: p => 10 * p.m * p.v },

  { type: "frq", id: "E-push-work", unit: "E", diff: "e", label: "J",
    gen: r => ({ F: r.pick([15, 25, 40, 50, 60, 80]), d: r.pick([2, 3, 4, 5, 8, 10]) }),
    text: p => `A ${p.F} N horizontal force pushes a crate ${n(p.d)} m across a floor in the direction of the force. How much work does the force do?`,
    answer: p => p.F * p.d },

  { type: "frq", id: "E-spring-energy", unit: "E", diff: "e", label: "J",
    gen: r => ({ k: r.pick([100, 200, 300, 400, 500, 800]), x: r.pick([0.05, 0.1, 0.2, 0.25]) }),
    text: p => `A spring (k = ${p.k} N/m) is compressed ${f2(p.x)} m from its natural length. How much elastic potential energy is stored in it?`,
    answer: p => 0.5 * p.k * p.x * p.x },

  { type: "frq", id: "E-work-speed-change", unit: "E", diff: "h", label: "J",
    gen: r => ({ m: r.pick([1, 2, 3, 4, 5]), v1: r.pick([0, 2, 4, 6]), v2: r.pick([6, 8, 10]) }),
    ok: p => p.v2 > p.v1,
    text: p => `A ${p.m} kg object speeds up from ${p.v1 === 0 ? "rest" : `${p.v1} m/s`} to ${p.v2} m/s. How much net work was done on it?`,
    answer: p => 0.5 * p.m * (p.v2 ** 2 - p.v1 ** 2) },

  { type: "frq", id: "E-engine-power", unit: "E", diff: "h", label: "kW",
    gen: r => ({ F: r.pick([500, 800, 1000, 1500, 2000]), v: r.pick([10, 15, 20, 25, 30]) }),
    ok: p => dp(p.F * p.v / 1000, 2),
    text: p => `A car travels at a constant ${p.v} m/s while its engine provides a ${p.F} N forward force that balances air resistance. What power does the engine deliver, in kilowatts?`,
    answer: p => p.F * p.v / 1000 },

  { type: "frq", id: "E-ramp-friction-loss", unit: "E", diff: "h", label: "J",
    gen: r => ({ m: r.pick([1, 2, 3, 4, 5]), H: r.pick([1, 1.5, 2, 3, 4]), v: r.pick([2, 3, 4, 5]) }),
    ok: p => 20 * p.H > p.v * p.v + 2,
    text: p => `A ${p.m} kg block slides from rest down a ramp whose top is ${n(p.H)} m above its bottom. It reaches the bottom moving at ${p.v} m/s (g = 10 m/s²). How much mechanical energy was lost to friction?`,
    answer: p => 10 * p.m * p.H - 0.5 * p.m * p.v * p.v },

  { type: "frq", id: "E-pendulum-lowest-speed", unit: "E", diff: "h", label: "m/s",
    gen: r => { const v = r.pick([2, 3, 4, 5, 6, 7]); return { v, h: rnd(v * v / 20) }; },
    text: p => `A pendulum bob is released from rest at a height of ${n(p.h)} m above its lowest point (g = 10 m/s², no air resistance). What is its speed at the lowest point?`,
    answer: p => p.v },

  { type: "frq", id: "E-spring-slide-distance", unit: "E", diff: "h", label: "m",
    gen: r => ({ k: r.pick([100, 200, 300, 400]), x: r.pick([0.1, 0.2, 0.3]), m: r.pick([1, 2, 3, 4, 5]), mu: r.pick([0.1, 0.2, 0.25, 0.4, 0.5]) }),
    ok: p => dp(p.k * p.x * p.x / (20 * p.mu * p.m), 2) && p.k * p.x * p.x / (20 * p.mu * p.m) > p.x,
    text: p => `A ${p.m} kg block is pushed against a spring (k = ${p.k} N/m), compressing it ${f2(p.x)} m, and released from rest on a rough horizontal floor (μk = ${f2(p.mu)}, g = 10 m/s²). How far from its release point does the block travel before it stops?`,
    answer: p => p.k * p.x * p.x / (20 * p.mu * p.m) },

  { type: "frq", id: "E-ramp-then-rough-floor", unit: "E", diff: "h", label: "m",
    gen: r => ({ H: r.pick([1, 1.5, 2, 2.5, 3, 4]), mu: r.pick([0.2, 0.25, 0.4, 0.5]) }),
    ok: p => dp(p.H / p.mu, 2),
    text: p => `A block slides from rest down a frictionless ramp whose top is ${n(p.H)} m above a rough horizontal floor (μk = ${f2(p.mu)}). It moves onto the floor without losing speed. How far does it slide along the floor before stopping?`,
    answer: p => p.H / p.mu },

  { type: "frq", id: "E-loop-top-speed", unit: "E", diff: "h", label: "m/s",
    gen: r => {
      const v = r.pick([4, 6, 8, 10]), R = r.pick([1, 2, 3, 4, 5]);
      return { v, R, H: rnd(2 * R + v * v / 20) };
    },
    ok: p => dp(p.H, 2),
    text: p => `A roller-coaster car starts from rest ${n(p.H)} m above the ground and enters a vertical loop of radius ${n(p.R)} m whose bottom is at ground level (g = 10 m/s², no friction). What is the car’s speed at the top of the loop?`,
    answer: p => p.v },

  { type: "frq", id: "E-solve-mass-from-kinetic-energy", unit: "E", diff: "h", label: "kg",
    gen: r => { const m = r.pick([1, 2, 3, 4]), v = r.pick([4, 5, 6, 8, 10]); return { m, v, K: 0.5 * m * v * v }; },
    example: { m: 2, v: 6, K: 36 },
    text: p => `Rearrange K = ½mv² to find m for an object with kinetic energy ${n(p.K)} J moving at ${p.v} m/s.`,
    answer: p => 2 * p.K / (p.v * p.v) },

  // ------------------------------------------------------------------ replacements for static numerical questions
  { type: "mc", id: "E-gravity-work-object", unit: "E", diff: "e", replaces: 29,
    gen: r => ({ m: r.pick([1, 2, 3, 4, 5]), h: r.pick([2, 3, 4, 5, 6, 8]) }),
    example: { m: 2, h: 5 },
    text: p => `How much work does gravity do on a ${n(p.m)} kg object falling ${n(p.h)} m? (g = 10 m/s²)`,
    answer: p => 10 * p.m * p.h, wrong: p => [p.m * p.h, 5 * p.m * p.h, 20 * p.m * p.h], suffix: "J" },

  { type: "mc", id: "E-kinetic-energy-ball", unit: "E", diff: "e", replaces: 30,
    gen: r => ({ m: r.pick([2, 3, 4, 5, 6]), v: r.pick([2, 3, 4, 5, 6]) }),
    example: { m: 4, v: 3 },
    text: p => `What is the kinetic energy of a ${n(p.m)} kg object moving at ${n(p.v)} m/s?`,
    answer: p => 0.5 * p.m * p.v * p.v, wrong: p => [p.m * p.v / 2, p.m * p.v, p.m * p.v * p.v], suffix: "J" },

  { type: "mc", id: "E-spring-energy-compression", unit: "E", diff: "e", replaces: 32,
    gen: r => ({ k: r.pick([100, 200, 300, 400, 500]), x: r.pick([0.05, 0.1, 0.15, 0.2]) }),
    example: { k: 200, x: 0.1 },
    text: p => `A spring (k = ${n(p.k)} N/m) is compressed ${f1(p.x)} m. Its elastic potential energy is:`,
    answer: p => 0.5 * p.k * p.x * p.x, wrong: p => [p.k * p.x * p.x, p.k * p.x, 0.5 * p.k * p.x], suffix: "J" },

  { type: "mc", id: "E-lifting-power-load", unit: "E", diff: "h", replaces: 52,
    gen: r => ({ m: r.pick([1, 2, 3, 4, 5]), h: r.pick([2, 3, 4, 5]), t: r.pick([2, 3, 4, 5, 6]) }),
    example: { m: 2, h: 3, t: 2 },
    text: p => `A motor lifts a ${n(p.m)} kg load ${n(p.h)} m at constant speed in ${n(p.t)} s (g = 10 m/s²). The power it delivers to the load is:`,
    answer: p => 10 * p.m * p.h / p.t, wrong: p => [5 * p.m * p.h / p.t, 20 * p.m * p.h / p.t, 40 * p.m * p.h / p.t], suffix: "W" },

  { type: "mc", id: "E-friction-force-from-stop", unit: "E", diff: "h", replaces: 53,
    gen: r => ({ m: r.pick([1, 2, 3, 4]), v: r.pick([2, 3, 4, 5, 6]), d: r.pick([1, 2, 3, 4, 5]) }),
    example: { m: 1, v: 4, d: 2 },
    text: p => `A ${n(p.m)} kg block sliding at ${n(p.v)} m/s stops after ${n(p.d)} m on a rough floor. The friction force is:`,
    answer: p => p.m * p.v * p.v / (2 * p.d),
    wrong: p => [p.m * p.v / p.d, p.m * p.v * p.v / p.d, p.m * p.v * p.v], suffix: "N" },

  { type: "frq", id: "E-hoop-spring-bead-speed", unit: "E", diff: "h", replaces: 4, label: "m/s",
    gen: r => {
      const R = r.pick([0.5, 1, 1.5]), l0 = r.pick([R, R / 2]);
      return { m: r.pick([1, 2, 3]), R, l0, k: r.pick([40, 80, 120]), g: 10 };
    },
    example: { m: 1, R: 0.5, l0: 0.5, k: 80, g: 10 },
    text: p => `A ${f1(p.m)} kg bead is threaded onto a fixed vertical circular wire hoop of radius ${f1(p.R)} m. A massless spring of unstretched length ${f1(p.l0)} m and spring constant k = ${n(p.k)} N/m has one end fixed at the very bottom of the hoop and the other attached to the bead. The bead is released from rest at the top of the hoop and slides frictionlessly to the bottom (g = ${n(p.g)} m/s²). What is the speed of the bead at the bottom?`,
    answer: p => Math.sqrt(4 * p.g * p.R + (p.k / p.m) * ((2 * p.R - p.l0) ** 2 - p.l0 ** 2)) },

  { type: "frq", id: "E-spring-ramp-friction-distance", unit: "E", diff: "h", replaces: 17, label: "m",
    gen: r => ({ m: r.pick([1, 2, 3]), k: r.pick([800, 1200, 1600]), x: r.pick([0.25, 0.3, 0.4]), mu: r.pick([0.1, 0.2, 0.25]), d: r.pick([1, 1.5, 2]), deg: 30, g: 10 }),
    ok: p => p.k * p.x * p.x / 2 > p.mu * p.m * p.g * p.d,
    example: { m: 2, k: 800, x: 0.25, mu: 0.25, d: 1.5, deg: 30, g: 10 },
    text: p => `A ${n(p.m)} kg block is pushed against a horizontal spring (k = ${n(p.k)} N/m), compressing it by ${f2(p.x)} m, and then released. It slides ${n(p.d)} m across a rough horizontal floor (μ_k = ${f2(p.mu)}) before reaching the base of a frictionless ${p.deg}° incline (g = ${n(p.g)} m/s²). How far up the incline (distance along the ramp) does the block travel before stopping?`,
    answer: p => (0.5 * p.k * p.x * p.x - p.mu * p.m * p.g * p.d) / (p.m * p.g * Math.sin(p.deg * Math.PI / 180)) },

  { type: "frq", id: "E-linear-force-maximum-kinetic-energy", unit: "E", diff: "h", replaces: 18, label: "J",
    gen: r => ({ k: r.pick([2, 4, 6, 8]), b: r.pick([6, 8, 12, 16]), x: r.pick([0, 1, 2, 4]), K: r.pick([5, 10, 15, 20]) }),
    example: { k: 4, b: 12, x: 1, K: 10 },
    text: p => `A particle moves along the x-axis subject to a conservative force F(x) = −${n(p.k)}x + ${n(p.b)} (in N, with x in meters). If its kinetic energy is ${n(p.K)} J at x = ${n(p.x)} m, what is its maximum kinetic energy as it oscillates?`,
    answer: p => p.K + 0.5 * p.k * (p.x - p.b / p.k) ** 2 },

  { type: "frq", id: "E-frictionless-ramp-bottom-speed", unit: "E", diff: "h", replaces: 33, label: "m/s",
    gen: r => { const v = r.pick([4, 5, 6, 8, 10]); return { m: r.pick([1, 2, 3, 4]), h: v * v / 20, v, g: 10 }; },
    example: { m: 2, h: 1.8, v: 6, g: 10 },
    text: p => `A ${n(p.m)} kg block slides from rest down a frictionless ramp starting ${n(p.h)} m above the bottom (g = ${n(p.g)} m/s²). What is its speed at the bottom?`,
    answer: p => Math.sqrt(2 * p.g * p.h) },

  { type: "frq", id: "E-bounce-energy-loss", unit: "E", diff: "h", replaces: 34, label: "J",
    gen: r => ({ m: r.pick([0.25, 0.5, 1, 2]), h1: r.pick([1, 1.5, 2, 2.5, 3]), h2: r.pick([0.25, 0.5, 0.75, 1, 1.25, 1.5]), g: 10 }),
    ok: p => p.h2 < p.h1,
    example: { m: 0.5, h1: 2, h2: 1.25, g: 10 },
    text: p => `A ${n(p.m)} kg ball dropped from ${n(p.h1)} m rebounds to ${n(p.h2)} m after hitting the floor (g = ${n(p.g)} m/s²). How much mechanical energy is lost in the bounce?`,
    answer: p => p.m * p.g * (p.h1 - p.h2) },

  { type: "frq", id: "E-gravitational-potential-increase", unit: "E", diff: "e", replaces: 46, label: "J",
    gen: r => ({ m: r.pick([1, 2, 3, 4, 5]), h: r.pick([1, 1.5, 2, 2.5, 3, 4, 5]), g: 10 }),
    example: { m: 2, h: 3, g: 10 },
    text: p => `A ${n(p.m)} kg object is lifted ${n(p.h)} m vertically near Earth's surface. What is its increase in gravitational potential energy? (g = ${n(p.g)} m/s²)`,
    answer: p => p.m * p.g * p.h },
];
