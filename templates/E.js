"use strict";
const { n, n2, f1, f2, f3, int, rnd, isInt, dp, commas, pi, sci, sciExact, ORD, aan } = require("../template-engine");
const WORK_ANGLES = [{ deg: 60, c: 0.5, show: false }, { deg: 37, c: 0.8, show: true }, { deg: 53, c: 0.6, show: true }];
const TRI = [{ deg: 37, s: 0.6, c: 0.8 }, { deg: 53, s: 0.8, c: 0.6 }];

function springGen(vs, ks, xs) {
  return r => {
    const v = r.pick(vs), k = r.pick(ks), x = r.pick(xs);
    return { v, k, x, m: rnd(k * x * x / (v * v), 4) };
  };
}
const springOk = p => dp(p.m, 2) && p.m >= 0.1 && p.m <= 4;

module.exports = [
  // ------------------------------------------------------------------ replacements (2 MC + 2 FRQ)
  { type: "mc", id: "E-gravity-work-object", unit: "E", diff: "e", replaces: 15,
    gen: r => ({ m: r.pick([1, 2, 3, 4, 5]), h: r.pick([2, 3, 4, 5, 6, 8]) }),
    example: { m: 2, h: 5 },
    text: p => `How much work does gravity do on a ${n(p.m)} kg object falling ${n(p.h)} m? (g = 10 m/s²)`,
    answer: p => 10 * p.m * p.h, wrong: p => [p.m * p.h, 5 * p.m * p.h, 20 * p.m * p.h], suffix: "J" },

  { type: "mc", id: "E-friction-force-from-stop", unit: "E", diff: "m", replaces: 16,
    gen: r => ({ m: r.pick([1, 2, 3, 4]), v: r.pick([2, 3, 4, 5, 6]), d: r.pick([1, 2, 3, 4, 5]) }),
    example: { m: 1, v: 4, d: 2 },
    text: p => `A ${n(p.m)} kg block sliding at ${n(p.v)} m/s stops after ${n(p.d)} m on a rough floor. The friction force is:`,
    answer: p => p.m * p.v * p.v / (2 * p.d),
    wrong: p => [p.m * p.v / p.d, p.m * p.v * p.v / p.d, p.m * p.v * p.v], suffix: "N" },

  { type: "frq", id: "E-frictionless-ramp-bottom-speed", unit: "E", diff: "m", replaces: 5, label: "m/s",
    gen: r => { const v = r.pick([4, 5, 6, 8, 10]); return { m: r.pick([1, 2, 3, 4]), h: v * v / 20, v, g: 10 }; },
    example: { m: 2, h: 1.8, v: 6, g: 10 },
    text: p => `A ${n(p.m)} kg block slides from rest down a frictionless ramp starting ${n(p.h)} m above the bottom (g = ${n(p.g)} m/s²). What is its speed at the bottom?`,
    answer: p => Math.sqrt(2 * p.g * p.h),
    diagram: p => ({
      type: "incline-plane",
      angleDegrees: 30,
      massLabel: `${n(p.m)} kg`,
      heightLabel: `h = ${n(p.h)} m`,
      muLabel: "frictionless (v_0 = 0)",
      description: `A ${n(p.m)} kg block sliding from rest down a frictionless ramp of vertical height ${n(p.h)} m.`,
    }) },

  { type: "frq", id: "E-bounce-energy-loss", unit: "E", diff: "h", replaces: 6, label: "J",
    gen: r => ({ m: r.pick([0.25, 0.5, 1, 2]), h1: r.pick([1, 1.5, 2, 2.5, 3]), h2: r.pick([0.25, 0.5, 0.75, 1, 1.25, 1.5]), g: 10 }),
    ok: p => p.h2 < p.h1,
    example: { m: 0.5, h1: 2, h2: 1.25, g: 10 },
    text: p => `A ${n(p.m)} kg ball dropped from ${n(p.h1)} m rebounds to ${n(p.h2)} m after hitting the floor (g = ${n(p.g)} m/s²). How much mechanical energy is lost in the bounce?`,
    answer: p => p.m * p.g * (p.h1 - p.h2) },

  // ------------------------------------------------------------------ 15 new multiple choice
  { type: "mc", id: "E-lift-work", unit: "E", diff: "e",
    gen: r => ({ m: r.pick([2, 3, 4, 5, 6]), h: r.pick([1.5, 2, 2.5, 3, 4]) }),
    text: p => `A ${f1(p.m)} kg crate is lifted ${f1(p.h)} m at constant speed (g = 10 m/s²). The work done by the lifting force is:`,
    answer: p => 10 * p.m * p.h, wrong: p => [p.m * p.h, 5 * p.m * p.h, 20 * p.m * p.h], suffix: "J" },

  { type: "mc", id: "E-power", unit: "E", diff: "e",
    gen: r => ({ W: r.pick([300, 400, 600, 800, 900, 1200]), t: r.pick([2, 3, 4, 5, 6]) }),
    ok: p => isInt(p.W / p.t),
    text: p => `A machine does ${p.W} J of work in ${f1(p.t)} s. Its average power output is:`,
    answer: p => p.W / p.t, wrong: p => [p.W * p.t, p.W / (10 * p.t), p.W], suffix: "W" },

  { type: "mc", id: "E-joule-units", unit: "E", diff: "e",
    text: "Which of the following is equivalent to the joule?",
    correct: "kg·m²/s²", wrong: ["kg·m/s²", "kg·m/s", "kg·m²/s³"] },

  { type: "mc", id: "E-spring-energy-compression", unit: "E", diff: "e",
    gen: r => ({ k: r.pick([100, 200, 300, 400, 500]), x: r.pick([0.05, 0.1, 0.15, 0.2]) }),
    text: p => `A spring (k = ${n(p.k)} N/m) is compressed ${f1(p.x)} m. Its elastic potential energy is:`,
    answer: p => 0.5 * p.k * p.x * p.x, wrong: p => [p.k * p.x * p.x, p.k * p.x, 0.5 * p.k * p.x], suffix: "J" },

  { type: "mc", id: "E-kinetic-energy-ball", unit: "E", diff: "e",
    gen: r => ({ m: r.pick([2, 3, 4, 5, 6]), v: r.pick([2, 3, 4, 5, 6]) }),
    text: p => `What is the kinetic energy of a ${n(p.m)} kg object moving at ${n(p.v)} m/s?`,
    answer: p => 0.5 * p.m * p.v * p.v, wrong: p => [p.m * p.v / 2, p.m * p.v, p.m * p.v * p.v], suffix: "J" },

  { type: "mc", id: "E-spring-launch", unit: "E", diff: "m",
    gen: springGen([3, 4, 5], [100, 150, 200, 250, 300, 400], [0.1, 0.2, 0.25, 0.3, 0.4]), ok: springOk,
    text: p => `A spring (k = ${p.k} N/m) is compressed ${f2(p.x)} m and used to launch a ${f2(p.m)} kg block across a frictionless surface. The block’s speed after leaving the spring is:`,
    answer: p => p.v, wrong: p => [p.v / 2, 2 * p.v, p.v * p.v], suffix: "m/s",
    diagram: () => ({
      type: "energy-transfer",
      fromLabel: "Spring potential",
      toLabel: "Kinetic energy",
      note: "Energy is conserved",
      description: "Energy stored in the compressed spring transfers to the block as kinetic energy.",
    }) },

  { type: "mc", id: "E-friction-work", unit: "E", diff: "m",
    gen: r => {
      const m = r.pick([1, 2, 3, 4, 5]), mu = r.pick([0.1, 0.2, 0.25, 0.3, 0.4, 0.5]), d = r.pick([2, 3, 4, 5, 8, 10]);
      return { m, mu, d, W: rnd(mu * m * 10 * d) };
    },
    text: p => `A ${f1(p.m)} kg block slides ${f1(p.d)} m across a floor with μk = ${f2(p.mu)} (g = 10 m/s²). The work done by friction on the block is:`,
    correct: p => `−${n(p.W)} J`, wrong: p => [`+${n(p.W)} J`, `−${n(2 * p.W)} J`, `−${n(p.W / 10)} J`] },

  { type: "mc", id: "E-coaster-speed", unit: "E", diff: "m",
    gen: r => {
      const v = r.pick([4, 6, 8, 10, 12, 14]), h = r.pick([1, 2, 3, 4, 5, 6]);
      return { v, h, H: rnd(h + v * v / 20) };
    },
    text: p => `A roller-coaster car starts from rest ${n(p.H)} m above the ground. Ignoring friction (g = 10 m/s²), its speed at a point ${n(p.h)} m above the ground is:`,
    answer: p => p.v, wrong: p => [p.v / 2, 1.4 * p.v, 2 * p.v], suffix: "m/s",
    diagram: () => ({
      type: "energy-transfer",
      fromLabel: "Gravitational PE",
      toLabel: "Kinetic energy",
      note: "Mechanical energy is conserved",
      description: "As the roller-coaster car descends, gravitational potential energy transfers to kinetic energy.",
    }) },

  { type: "mc", id: "E-car-power", unit: "E", diff: "m",
    gen: r => ({ m: r.pick([1000, 1200, 1500, 2000]), v: r.pick([10, 15, 20, 25, 30]), t: r.pick([5, 8, 10, 12, 15, 20]) }),
    ok: p => dp(0.5 * p.m * p.v * p.v / p.t / 1000, 1),
    text: p => `A ${p.m} kg car accelerates from rest to ${p.v} m/s in ${p.t} s. Its average power output is:`,
    answer: p => 0.5 * p.m * p.v * p.v / p.t / 1000,
    wrong: p => [0.25 * p.m * p.v * p.v / p.t / 1000, p.m * p.v * p.v / p.t / 1000, 5 * p.m * p.v * p.v / p.t / 1000], suffix: "kW" },

  { type: "mc", id: "E-equal-ke-ratio", unit: "E", diff: "m",
    gen: r => { const m1 = r.pick([0.5, 1, 2, 3]), q = r.pick([4, 9, 16]); return { m1, q, m2: m1 * q }; },
    text: p => `A ${f1(p.m1)} kg object and a ${f1(p.m2)} kg object have equal kinetic energies. The ratio of the speed of the ${f1(p.m1)} kg object to the speed of the ${f1(p.m2)} kg object is:`,
    correct: p => `${Math.sqrt(p.q)} : 1`, wrong: p => [`1 : ${Math.sqrt(p.q)}`, `${p.q} : 1`, "1 : 1"] },

  { type: "mc", id: "E-lifting-power-load", unit: "E", diff: "m",
    gen: r => ({ m: r.pick([1, 2, 3, 4, 5]), h: r.pick([2, 3, 4, 5]), t: r.pick([2, 3, 4, 5, 6]) }),
    text: p => `A motor lifts a ${n(p.m)} kg load ${n(p.h)} m at constant speed in ${n(p.t)} s (g = 10 m/s²). The power it delivers to the load is:`,
    answer: p => 10 * p.m * p.h / p.t, wrong: p => [5 * p.m * p.h / p.t, 20 * p.m * p.h / p.t, 40 * p.m * p.h / p.t], suffix: "W" },

  { type: "mc", id: "E-pendulum-release", unit: "E", diff: "h",
    gen: r => ({ deg: r.pick([60, 90]) }),
    text: p => `A pendulum bob on a string of length L is released from rest with the string ${p.deg}° from the vertical. Its speed at the lowest point is:`,
    correct: p => ({ 60: "√(gL)", 90: "√(2gL)" })[p.deg],
    wrong: p => (p.deg === 60 ? ["√(2gL)", "√(gL/2)", "½√(gL)"] : ["√(gL)", "√(gL/2)", "2√(gL)"]),
    diagram: p => ({
      type: "pendulum",
      angleDegrees: p.deg,
      lengthLabel: "L",
      massLabel: "v_0 = 0",
      bottomLabel: "v_bottom = ?",
      description: `A pendulum of length L released from rest at ${p.deg} degrees from vertical.`,
    }) },

  { type: "mc", id: "E-work-area-graph-mc", unit: "E", diff: "h",
    gen: r => ({ Fmax: r.pick([20, 30, 40, 50]), d1: r.pick([2, 3, 4]), d2: r.pick([4, 5, 6]), m: r.pick([2, 4, 5]) }),
    ok: p => p.d2 > p.d1 && isInt(0.5 * p.Fmax * p.d2),
    text: p => `A block initially at rest experiences a horizontal force that increases linearly from 0 N at x = 0 to ${p.Fmax} N at x = ${p.d1} m, then drops linearly back to 0 N at x = ${p.d2} m. The block’s kinetic energy at x = ${p.d2} m is:`,
    answer: p => 0.5 * p.Fmax * p.d2,
    wrong: p => [p.Fmax * p.d2, 0.5 * p.Fmax * p.d1, p.Fmax * (p.d2 - p.d1)], suffix: "J",
    diagram: p => ({
      type: "xy-graph",
      yLabel: "F (N)",
      xLabel: "position x (m)",
      points: [
        { x: 0, y: 0 },
        { x: p.d1, y: p.Fmax, label: `${p.Fmax} N` },
        { x: p.d2, y: 0 },
      ],
      xTicks: [{ value: 0, label: "0" }, { value: p.d1, label: `${p.d1} m` }, { value: p.d2, label: `${p.d2} m` }],
      areaLabel: "W = ΔK = ?",
      description: `Force-position graph rising linearly from 0 N to ${p.Fmax} N at x = ${p.d1} m, then falling linearly to 0 N at x = ${p.d2} m.`,
    }) },

  { type: "mc", id: "E-braking-distance-scaling", unit: "E", diff: "h",
    gen: r => ({ k: r.pick([2, 3]) }),
    text: p => `Two identical cars brake to rest with the same constant braking force. Car B moves ${p.k === 2 ? "twice" : "three times"} as fast as Car A before braking. Compared with Car A, Car B’s stopping distance is:`,
    correct: p => ({ 2: "four times as far", 3: "nine times as far" })[p.k],
    wrong: p => ({ 2: ["twice as far", "half as far", "the same distance"], 3: ["three times as far", "one-third as far", "six times as far"] })[p.k] },

  { type: "mc", id: "E-perpendicular-force-work", unit: "E", diff: "h",
    gen: r => ({ m: r.pick([1, 2, 3]), v: r.pick([3, 4, 5]), R: r.pick([2, 4, 5]) }),
    text: p => `A ${p.m} kg puck attached to a string moves at a constant speed of ${p.v} m/s in a horizontal circle of radius ${p.R} m. How much work does the string’s tension do on the puck during half of a revolution?`,
    correct: "0 J",
    wrong: p => [`${n(p.m * p.v * p.v)} J`, `${n(Math.round(Math.PI * p.m * p.v * p.v))} J`, `${n(0.5 * p.m * p.v * p.v)} J`] },

  // ------------------------------------------------------------------ 35 new free response
  { type: "frq", id: "E-kinetic-energy", unit: "E", diff: "e", label: "J",
    gen: r => ({ m: r.pick([0.25, 0.5, 1, 2, 3, 4]), v: r.pick([4, 6, 8, 10, 12, 15, 20]) }),
    text: p => `What is the kinetic energy of a ${f2(p.m)} kg ball moving at ${p.v} m/s?`,
    answer: p => 0.5 * p.m * p.v * p.v },

  { type: "frq", id: "E-push-work", unit: "E", diff: "e", label: "J",
    gen: r => ({ F: r.pick([15, 25, 40, 50, 60, 80]), d: r.pick([2, 3, 4, 5, 8, 10]) }),
    text: p => `A ${p.F} N horizontal force pushes a crate ${n(p.d)} m across a floor in the direction of the force. How much work does the force do?`,
    answer: p => p.F * p.d },

  { type: "frq", id: "E-spring-energy", unit: "E", diff: "e", label: "J",
    gen: r => ({ k: r.pick([100, 200, 300, 400, 500, 800]), x: r.pick([0.05, 0.1, 0.2, 0.25]) }),
    text: p => `A spring (k = ${p.k} N/m) is compressed ${f2(p.x)} m from its natural length. How much elastic potential energy is stored in it?`,
    answer: p => 0.5 * p.k * p.x * p.x },

  { type: "frq", id: "E-gravitational-potential-increase", unit: "E", diff: "e", label: "J",
    gen: r => ({ m: r.pick([1, 2, 3, 4, 5]), h: r.pick([1, 1.5, 2, 2.5, 3, 4, 5]), g: 10 }),
    text: p => `A ${n(p.m)} kg object is lifted ${n(p.h)} m vertically near Earth's surface. What is its increase in gravitational potential energy? (g = ${n(p.g)} m/s²)`,
    answer: p => p.m * p.g * p.h },

  { type: "frq", id: "E-power-from-work-time", unit: "E", diff: "e", label: "W",
    gen: r => ({ P: r.pick([50, 80, 100, 150, 200]), t: r.pick([4, 5, 6, 8, 10]) }),
    text: p => `A winch performs ${p.P * p.t} J of work over a ${p.t} s interval. What average power does it develop?`,
    answer: p => p.P },

  { type: "frq", id: "E-net-work-graph-linear", unit: "E", diff: "e", label: "J",
    gen: r => ({ F: r.pick([10, 20, 30, 40]), d: r.pick([2, 3, 4, 5, 6]) }),
    text: p => `A force acting in the +x direction decreases linearly from ${p.F} N at x = 0 to 0 N at x = ${p.d} m. How much work does the force do over this ${p.d} m displacement?`,
    answer: p => 0.5 * p.F * p.d,
    diagram: p => ({
      type: "xy-graph",
      yLabel: "F (N)",
      xLabel: "position x (m)",
      points: [
        { x: 0, y: p.F, label: `${p.F} N` },
        { x: p.d, y: 0 },
      ],
      xTicks: [{ value: 0, label: "0" }, { value: p.d, label: `${p.d} m` }],
      areaLabel: "W = ?",
      description: `Force decreasing linearly from ${p.F} N at x = 0 to 0 N at x = ${p.d} m.`,
    }) },

  { type: "frq", id: "E-speed-from-kinetic-energy", unit: "E", diff: "e", label: "m/s",
    gen: r => ({ m: r.pick([2, 4, 5, 8]), v: r.pick([3, 4, 5, 6, 8, 10]) }),
    text: p => `A ${p.m} kg glider has ${n(0.5 * p.m * p.v * p.v)} J of kinetic energy. What is its speed?`,
    answer: p => p.v },

  { type: "frq", id: "E-throw-energy", unit: "E", diff: "m", label: "m",
    gen: r => ({ m: r.pick([0.2, 0.25, 0.4, 0.5, 1]), v: r.pick([8, 10, 12, 15, 16, 20]) }),
    text: p => `A ${f2(p.m)} kg ball is thrown straight up at ${p.v} m/s from the ground (g = 10 m/s²). Using energy conservation, what maximum height does it reach?`,
    answer: p => p.v * p.v / 20 },

  { type: "frq", id: "E-spring-speed", unit: "E", diff: "m", label: "m/s",
    gen: springGen([1, 2, 3, 4, 5], [100, 150, 200, 300, 400], [0.1, 0.2, 0.25, 0.3]), ok: springOk,
    text: p => `A spring (k = ${p.k} N/m) is compressed ${f2(p.x)} m and launches a ${f2(p.m)} kg block along a frictionless surface. What is the block’s speed as it leaves the spring?`,
    answer: p => p.v },

  { type: "frq", id: "E-braking-force", unit: "E", diff: "m", label: "N",
    gen: r => ({ m: r.pick([800, 1000, 1200, 1500]), v1: r.pick([15, 20, 25, 30]), v2: r.pick([5, 10, 15]), d: r.pick([40, 50, 60, 80, 100]) }),
    ok: p => p.v2 < p.v1 && isInt(0.5 * p.m * (p.v1 ** 2 - p.v2 ** 2) / p.d),
    text: p => `A ${p.m} kg car slows from ${p.v1} m/s to ${p.v2} m/s while braking over ${p.d} m on level ground. What is the magnitude of the average braking force?`,
    answer: p => 0.5 * p.m * (p.v1 ** 2 - p.v2 ** 2) / p.d },

  { type: "frq", id: "E-work-speed-change", unit: "E", diff: "m", label: "J",
    gen: r => ({ m: r.pick([1, 2, 3, 4, 5]), v1: r.pick([0, 2, 4, 6]), v2: r.pick([6, 8, 10]) }),
    ok: p => p.v2 > p.v1,
    text: p => `A ${p.m} kg object speeds up from ${p.v1 === 0 ? "rest" : `${p.v1} m/s`} to ${p.v2} m/s. How much net work was done on it?`,
    answer: p => 0.5 * p.m * (p.v2 ** 2 - p.v1 ** 2) },

  { type: "frq", id: "E-engine-power", unit: "E", diff: "m", label: "kW",
    gen: r => ({ F: r.pick([500, 800, 1000, 1500, 2000]), v: r.pick([10, 15, 20, 25, 30]) }),
    ok: p => dp(p.F * p.v / 1000, 2),
    text: p => `A car travels at a constant ${p.v} m/s while its engine provides a ${p.F} N forward force that balances air resistance. What power does the engine deliver, in kilowatts?`,
    answer: p => p.F * p.v / 1000 },

  { type: "frq", id: "E-graph-speed-from-fx", unit: "E", diff: "m", label: "m/s",
    gen: r => {
      const m = r.pick([2, 4, 5]), v = r.pick([4, 6, 8, 10]), F1 = r.pick([10, 20, 40]);
      const W = 0.5 * m * v * v;
      return { m, v, F1, W, d: W / F1 };
    },
    ok: p => dp(p.d, 1) && p.d >= 1,
    text: p => `A ${p.m} kg cart starts from rest at x = 0 on a frictionless track while a net force of ${p.F1} N acts over the first ${n(p.d)} m. What is the cart’s speed at x = ${n(p.d)} m?`,
    answer: p => p.v,
    diagram: p => ({
      type: "xy-graph",
      yLabel: "F_net (N)",
      xLabel: "position x (m)",
      points: [
        { x: 0, y: p.F1, label: `${p.F1} N` },
        { x: p.d, y: p.F1 },
        { x: p.d, y: 0 },
      ],
      xTicks: [{ value: 0, label: "0" }, { value: p.d, label: `${n(p.d)} m` }],
      areaLabel: `m = ${p.m} kg, v = ?`,
      description: `Constant net force of ${p.F1} N acting over ${n(p.d)} m on a ${p.m} kg cart starting from rest.`,
    }) },

  { type: "frq", id: "E-spring-compression-from-ke", unit: "E", diff: "m", label: "m",
    gen: r => ({ m: r.pick([1, 2, 4]), v: r.pick([2, 3, 4, 6]), x: r.pick([0.1, 0.2, 0.25, 0.4]) }),
    ok: p => dp(p.m * p.v * p.v / (p.x * p.x), 1),
    text: p => `A ${p.m} kg block sliding at ${p.v} m/s on a frictionless surface compresses a horizontal spring of spring constant ${n(p.m * p.v * p.v / (p.x * p.x))} N/m until the block momentarily stops. How far is the spring compressed?`,
    answer: p => p.x },

  { type: "frq", id: "E-work-negative-lift", unit: "E", diff: "m", label: "J",
    gen: r => ({ m: r.pick([2, 3, 4, 5]), v0: r.pick([6, 8, 10]), h: r.pick([1, 1.5, 2]) }),
    text: p => `A ${p.m} kg block moves upward along a vertical pole while gravity (g = 10 m/s²) does −${10 * p.m * p.h} J of work. If its initial kinetic energy was ${0.5 * p.m * p.v0 * p.v0} J and no other forces act vertically, how much kinetic energy does it have after rising ${n(p.h)} m?`,
    ok: p => 0.5 * p.m * p.v0 * p.v0 > 10 * p.m * p.h + 2,
    answer: p => 0.5 * p.m * p.v0 * p.v0 - 10 * p.m * p.h },

  { type: "frq", id: "E-orbit-potential-change", unit: "E", diff: "m", label: "MJ",
    gen: r => ({ m: r.pick([200, 400, 500]), h: r.pick([50, 100, 150, 200]), g: 10 }),
    text: p => `A ${p.m * 10} kg freight elevator ascends ${p.h} m vertically (g = 10 m/s²). What is its gravitational potential energy gain, in megajoules?`,
    answer: p => p.m * 10 * p.g * p.h / 1e6 },

  { type: "frq", id: "E-work-at-angle", unit: "E", diff: "h", label: "J",
    gen: r => ({ F: r.pick([10, 15, 20, 25, 30, 40]), d: r.pick([2, 3, 4, 5, 6, 8]), ...r.pick(WORK_ANGLES) }),
    example: { F: 20, d: 6, deg: 60, c: 0.5, show: false },
    text: p => `A ${p.F} N force pulls a box ${f1(p.d)} m along the floor, directed ${p.deg}° above the horizontal${p.show ? ` (cos ${p.deg}° = ${f2(p.c)})` : ""}. How much work does the force do on the box?`,
    answer: p => p.F * p.d * p.c,
    diagram: p => ({
      type: "force-diagram",
      surface: "floor",
      massLabel: "box",
      displacementLabel: `Δx = ${f1(p.d)} m`,
      forces: [
        { label: `F = ${p.F} N`, x: p.F * p.c, y: p.F * Math.sin(p.deg * Math.PI / 180), role: "applied", angleLabel: `${p.deg}°` },
        { label: "mg", x: 0, y: -p.F, role: "gravity" },
      ],
      description: `A ${p.F} N force pulling a box ${f1(p.d)} m along the floor at ${p.deg} degrees above horizontal.`,
    }) },

  { type: "frq", id: "E-lifting-power", unit: "E", diff: "h", label: "W",
    gen: r => ({ m: r.pick([20, 40, 50, 100, 200]), v: r.pick([0.5, 1, 1.5, 2]) }),
    text: p => `A motor lifts a ${p.m} kg load straight up at a constant ${n(p.v)} m/s (g = 10 m/s²). What power must the motor supply?`,
    answer: p => 10 * p.m * p.v },

  { type: "frq", id: "E-ramp-friction-loss", unit: "E", diff: "h", label: "J",
    gen: r => ({ m: r.pick([1, 2, 3, 4, 5]), H: r.pick([1, 1.5, 2, 3, 4]), v: r.pick([2, 3, 4, 5]) }),
    ok: p => 20 * p.H > p.v * p.v + 2,
    text: p => `A ${p.m} kg block slides from rest down a ramp whose top is ${n(p.H)} m above its bottom. It reaches the bottom moving at ${p.v} m/s (g = 10 m/s²). How much mechanical energy was lost to friction?`,
    answer: p => 10 * p.m * p.H - 0.5 * p.m * p.v * p.v,
    diagram: p => ({
      type: "incline-plane",
      angleDegrees: 30,
      massLabel: `${p.m} kg`,
      heightLabel: `h = ${n(p.H)} m`,
      muLabel: `rough (v_bottom = ${p.v} m/s)`,
      description: `A ${p.m} kg block sliding from rest down a rough ramp of height ${n(p.H)} m, reaching ${p.v} m/s at the bottom.`,
    }) },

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

  { type: "frq", id: "E-spring-ramp-friction-distance", unit: "E", diff: "h", label: "m",
    gen: r => ({ m: r.pick([1, 2, 3]), k: r.pick([800, 1200, 1600]), x: r.pick([0.25, 0.3, 0.4]), mu: r.pick([0.1, 0.2, 0.25]), d: r.pick([1, 1.5, 2]), deg: 30, g: 10 }),
    ok: p => p.k * p.x * p.x / 2 > p.mu * p.m * p.g * p.d,
    text: p => `A ${n(p.m)} kg block is pushed against a horizontal spring (k = ${n(p.k)} N/m), compressing it by ${f2(p.x)} m, and then released. It slides ${n(p.d)} m across a rough horizontal floor (μ_k = ${f2(p.mu)}) before reaching the base of a frictionless ${p.deg}° incline (g = ${n(p.g)} m/s²). How far up the incline (distance along the ramp) does the block travel before stopping?`,
    answer: p => (0.5 * p.k * p.x * p.x - p.mu * p.m * p.g * p.d) / (p.m * p.g * Math.sin(p.deg * Math.PI / 180)) },

  { type: "frq", id: "E-atwood-speed-energy", unit: "E", diff: "h", label: "m/s",
    gen: r => ({ m1: r.pick([1, 2, 3]), m2: r.pick([3, 4, 5, 6]), h: r.pick([1, 1.5, 2, 3]) }),
    ok: p => p.m2 > p.m1,
    text: p => `A ${p.m1} kg block and a ${p.m2} kg block hang at rest from opposite sides of a light, frictionless pulley (g = 10 m/s²). After they are released and the ${p.m2} kg block falls ${n(p.h)} m, what is the speed of each block?`,
    answer: p => Math.sqrt(20 * (p.m2 - p.m1) * p.h / (p.m1 + p.m2)) },

  { type: "frq", id: "E-trapezoid-fx-work", unit: "E", diff: "h", label: "m/s",
    gen: r => ({ F: r.pick([20, 30, 40]), d1: r.pick([2, 3, 4]), d2: r.pick([4, 6, 8]), m: r.pick([2, 4, 5]) }),
    ok: p => p.d2 > p.d1 && dp(p.F * (p.d1 + p.d2) / p.m, 3),
    text: p => `A ${p.m} kg block starts from rest at x = 0. A horizontal force of constant ${p.F} N pushes it from x = 0 to x = ${p.d1} m, then drops linearly from ${p.F} N to 0 N between x = ${p.d1} m and x = ${p.d2} m. Assuming no friction, what is the block’s speed at x = ${p.d2} m?`,
    answer: p => Math.sqrt(2 * (p.F * p.d1 + 0.5 * p.F * (p.d2 - p.d1)) / p.m) },

  { type: "frq", id: "E-spring-vertical-launch", unit: "E", diff: "h", label: "m",
    gen: r => ({ m: r.pick([0.5, 1, 2]), k: r.pick([200, 400, 800]), x: r.pick([0.1, 0.2, 0.25]) }),
    ok: p => 0.5 * p.k * p.x * p.x > 10 * p.m * p.x && dp(0.5 * p.k * p.x * p.x / (10 * p.m), 2),
    text: p => `A ${n(p.m)} kg ball is placed on top of a vertical spring (k = ${p.k} N/m) compressed by ${f2(p.x)} m (g = 10 m/s²). How high above its compressed release position does the ball rise?`,
    answer: p => 0.5 * p.k * p.x * p.x / (10 * p.m) },

  { type: "frq", id: "E-angled-pull-power", unit: "E", diff: "h", label: "W",
    gen: r => ({ F: r.pick([25, 30, 40, 50]), v: r.pick([2, 3, 4, 5]), ...r.pick(WORK_ANGLES) }),
    text: p => `A student pulls a sled at a constant ${p.v} m/s using a ${p.F} N rope angled ${p.deg}° above the horizontal${p.show ? ` (cos ${p.deg}° = ${f2(p.c)})` : ""}. What mechanical power does the student deliver?`,
    answer: p => p.F * p.v * p.c },

  { type: "frq", id: "E-dome-slide-speed", unit: "E", diff: "h", label: "m/s",
    gen: r => ({ R: r.pick([1.5, 2.4, 3, 4.5, 6]) }),
    text: p => `A small block sits at rest at the very top of a fixed, frictionless hemispherical dome of radius ${n(p.R)} m (g = 10 m/s²). Given a tiny nudge, it leaves the surface when its height above the dome’s base is ${n(2 * p.R / 3)} m. What is its speed at that instant?`,
    answer: p => Math.sqrt(20 * p.R / 3) },

  { type: "frq", id: "E-work-negative-ke-stop", unit: "E", diff: "h", label: "N",
    gen: r => ({ m: r.pick([2, 3, 4, 5]), v1: r.pick([8, 10, 12]), v2: r.pick([2, 4]), d: r.pick([4, 5, 8, 10]) }),
    ok: p => p.v1 > p.v2 && dp(0.5 * p.m * (p.v1 ** 2 - p.v2 ** 2) / p.d, 2),
    text: p => `A ${p.m} kg crate enters a rough horizontal patch moving at ${p.v1} m/s and exits ${p.d} m later moving at ${p.v2} m/s. What is the magnitude of the constant friction force acting on the crate?`,
    answer: p => 0.5 * p.m * (p.v1 ** 2 - p.v2 ** 2) / p.d },

  { type: "frq", id: "E-gravity-satellite-work", unit: "E", diff: "h", label: "J",
    gen: r => ({ m: r.pick([2, 4, 5]), h: r.pick([1.2, 1.8, 2.4]), ...r.pick(TRI) }),
    text: p => `A ${p.m} kg package slides ${n(p.h)} m down a frictionless ${p.deg}° incline (sin ${p.deg}° = ${f2(p.s)}, g = 10 m/s²). How much work does gravity do on the package during that slide?`,
    answer: p => 10 * p.m * p.h * p.s },

  { type: "frq", id: "E-speed-at-midpoint-spring", unit: "E", diff: "h", label: "m/s",
    gen: r => ({ m: r.pick([1, 2]), k: r.pick([100, 200, 400]), A: r.pick([0.1, 0.2, 0.3]) }),
    text: p => `A ${p.m} kg block attached to a horizontal spring (k = ${p.k} N/m) is released from rest after stretching the spring ${f2(p.A)} m on a frictionless table. What is its speed as it passes x = ${(p.A / 2).toFixed(3)} m?`,
    answer: p => Math.sqrt(0.75 * p.k * p.A * p.A / p.m) },

  { type: "frq", id: "E-hoist-kinetic-plus-potential", unit: "E", diff: "h", label: "W",
    gen: r => ({ m: r.pick([10, 20, 40]), h: r.pick([5, 8, 10]), v: r.pick([4, 6]), t: r.pick([2, 4, 5]) }),
    ok: p => isInt((10 * p.m * p.h + 0.5 * p.m * p.v * p.v) / p.t),
    text: p => `Starting from rest, a crane lifts a ${p.m} kg beam ${p.h} m straight up in ${p.t} s, reaching a final speed of ${p.v} m/s (g = 10 m/s²). What average power did the crane supply to the beam?`,
    answer: p => (10 * p.m * p.h + 0.5 * p.m * p.v * p.v) / p.t },

  { type: "frq", id: "E-bungee-drop-extension", unit: "E", diff: "h", label: "N/m",
    gen: r => ({ m: r.pick([1, 2, 4]), L: r.pick([1, 2]), x: r.pick([0.5, 1]) }),
    ok: p => dp(20 * p.m * (p.L + p.x) / (p.x * p.x), 2),
    text: p => `A ${p.m} kg block is tied to an unstretched spring of natural length ${p.L} m attached to the ceiling, and released from rest from the ceiling. If the block drops a total distance of ${n(p.L + p.x)} m before momentarily stopping (g = 10 m/s²), what is the spring constant k?`,
    answer: p => 20 * p.m * (p.L + p.x) / (p.x * p.x) },
];
