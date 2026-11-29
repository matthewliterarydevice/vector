"use strict";
const { n, n2, f1, f2, f3, int, rnd, isInt, dp, commas, pi, sci, sciExact, ORD, aan } = require("../template-engine");
const TRI = [{ deg: 37, s: 0.6, c: 0.8 }, { deg: 53, s: 0.8, c: 0.6 }];

module.exports = [
  // ------------------------------------------------------------------ multiple choice
  { type: "mc", id: "K-vt-area", unit: "K", diff: "e",
    text: "On a velocity–time graph, the area between the curve and the time axis represents the object’s:",
    correct: "displacement", wrong: ["acceleration", "average speed", "net force"] },

  { type: "mc", id: "K-free-fall-dist", unit: "K", diff: "e",
    gen: r => ({ t: r.int(3, 8) }), example: { t: 3 },
    text: p => `A stone is dropped from rest from a bridge. Ignoring air resistance (g = 10 m/s²), how far has it fallen after ${f1(p.t)} s?`,
    answer: p => 5 * p.t * p.t, wrong: p => [5 * p.t, 10 * p.t, 10 * p.t * p.t], suffix: "m" },

  { type: "mc", id: "K-vector", unit: "K", diff: "e",
    text: "Which of the following quantities is a vector?",
    correct: "displacement", wrong: ["distance", "speed", "time interval"] },

  { type: "mc", id: "K-vector-add-perpendicular", unit: "K", diff: "e",
    gen: r => r.pick([{ x: 3, y: 4, magnitude: 5 }, { x: 5, y: 12, magnitude: 13 }, { x: 8, y: 15, magnitude: 17 }]),
    example: { x: 3, y: 4, magnitude: 5 },
    text: p => `A hiker walks ${p.x} m east and then ${p.y} m north. What is the magnitude of the hiker’s net displacement?`,
    answer: p => p.magnitude,
    wrong: p => [p.x + p.y, Math.abs(p.x - p.y), p.x * p.y],
    suffix: "m" },

  { type: "mc", id: "K-vector-component-sum", unit: "K", diff: "h",
    gen: r => r.pick([
      { ax: 8, ay: 2, bx: 3, by: 5 },
      { ax: -7, ay: 4, bx: -5, by: -3 },
      { ax: 9, ay: 6, bx: -4, by: 2 },
    ]),
    example: { ax: 8, ay: 2, bx: 3, by: 5 },
    text: p => `With east as +x and north as +y, vector A has components (${p.ax}, ${p.ay}) m and vector B has components (${p.bx}, ${p.by}) m. What is the x-component of A + B?`,
    answer: p => p.ax + p.bx,
    wrong: p => [p.ax - p.bx, p.ay + p.by, p.ax + p.by],
    suffix: "m" },

  { type: "mc", id: "K-xt-slope", unit: "K", diff: "e",
    text: "The slope of a position–time graph at a given instant gives the object’s:",
    correct: "instantaneous velocity", wrong: ["acceleration", "displacement", "total distance"] },

  { type: "mc", id: "K-brake-accel", unit: "K", diff: "h",
    gen: r => ({ a: r.pick([2, 4, 5, 8]), v: r.pick([20, 30, 40]) }),
    ok: p => isInt(p.v * p.v / (2 * p.a)), example: { a: 5, v: 30 },
    text: p => `A car brakes uniformly from ${p.v} m/s to rest over a distance of ${n(p.v * p.v / (2 * p.a))} m. The magnitude of its acceleration is:`,
    answer: p => p.a, wrong: p => [p.a / 2, 2 * p.a, 3 * p.a], suffix: "m/s²" },

  { type: "mc", id: "K-up-time", unit: "K", diff: "h",
    gen: r => ({ v: r.pick([10, 15, 20, 25, 30]) }), example: { v: 20 },
    text: p => `A ball is thrown straight up at ${p.v} m/s (g = 10 m/s²). How long does it take to return to its launch height?`,
    answer: p => p.v / 5, wrong: p => [p.v / 10, 1.5 * p.v / 10, 4 * p.v / 10], suffix: "s" },

  { type: "mc", id: "K-table-height", unit: "K", diff: "h",
    gen: r => ({ vx: r.pick([1.5, 2, 2.5, 3, 4]), t: r.pick([0.3, 0.4, 0.5, 0.6, 0.8]) }), example: { vx: 2, t: 0.4 },
    text: p => `A ball rolls off a table at ${f1(p.vx)} m/s and lands ${f2(p.vx * p.t)} m from the base of the table (g = 10 m/s²). How high is the table?`,
    answer: p => 5 * p.t * p.t, wrong: p => [2.5 * p.t * p.t, 10 * p.t * p.t, 20 * p.t * p.t], fmt: f2, suffix: "m" },

  { type: "mc", id: "K-top-speed", unit: "K", diff: "h",
    gen: r => ({ deg: r.pick([30, 45, 60]) }), example: { deg: 45 },
    text: p => `A projectile is launched at speed v at ${p.deg}° above the horizontal from level ground. Its speed at the highest point of its path is (ignore air resistance):`,
    correct: p => ({ 30: "(√3/2)v", 45: "v/√2", 60: "v/2" })[p.deg],
    wrong: p => (p.deg === 60 ? ["zero", "v", "v/√2"] : ["zero", "v", "v/2"]) },

  { type: "mc", id: "K-catch-up", unit: "K", diff: "a",
    gen: r => ({ a: r.pick([1, 2, 3, 4, 5]), v: r.pick([10, 15, 20, 24, 30]) }),
    ok: p => isInt(2 * p.v / p.a) && 2 * p.v / p.a <= 40, example: { a: 2, v: 20 },
    text: p => `At t = 0, car A passes a point moving at a constant ${p.v} m/s. At that instant car B starts from rest at the same point and accelerates at a constant ${f1(p.a)} m/s². At what time does B catch A?`,
    answer: p => 2 * p.v / p.a, wrong: p => [p.v / p.a, p.v / (2 * p.a), 4 * p.v / p.a], suffix: "s" },

  { type: "mc", id: "K-reversal-distance", unit: "K", diff: "a",
    gen: r => {
      const a = r.pick([1, 2, 2.5, 4]), v1 = r.pick([4, 5, 6, 8, 10, 12]), tau = r.pick([1, 2]);
      return { a, v1, tau, ts: v1 / a, v2: a * tau, T: v1 / a + tau };
    },
    ok: p => isInt(p.ts) && p.ts >= 2, example: { a: 2, v1: 6, tau: 1, ts: 3, v2: 2, T: 4 },
    text: p => `An object’s velocity changes uniformly from +${n(p.v1)} m/s to −${n(p.v2)} m/s in ${f1(p.T)} s. What total distance does it travel during those ${f1(p.T)} s?`,
    answer: p => 0.5 * p.v1 * p.ts + 0.5 * p.v2 * p.tau,
    wrong: p => [0.5 * p.v1 * p.ts - 0.5 * p.v2 * p.tau, p.v1 - p.v2, (p.v1 + p.v2) * p.T / 2], suffix: "m" },

  // ------------------------------------------------------------------ free response
  { type: "frq", id: "K-cyclist", unit: "K", diff: "e", label: "m",
    gen: r => ({ a: r.pick([1, 1.5, 2, 2.5, 3]), t1: r.pick([4, 5, 6, 8]), t2: r.pick([3, 4, 5, 6]) }), example: { a: 1.5, t1: 6, t2: 4 },
    text: p => `A cyclist starts from rest and accelerates uniformly at ${n(p.a)} m/s² for ${f1(p.t1)} s, then coasts at constant speed for another ${f1(p.t2)} s. What total distance does she travel?`,
    answer: p => 0.5 * p.a * p.t1 ** 2 + p.a * p.t1 * p.t2 },

  { type: "frq", id: "K-train-slow", unit: "K", diff: "e", label: "m/s²",
    gen: r => {
      const v1 = r.pick([20, 25, 30, 35]), v2 = r.pick([10, 15, 20]), a = r.pick([0.5, 1, 1.5, 2]);
      return { v1, v2, a, d: (v1 * v1 - v2 * v2) / (2 * a) };
    },
    ok: p => p.v2 < p.v1 && isInt(p.d) && p.d <= 600, example: { v1: 25, v2: 15, a: 1, d: 200 },
    text: p => `A train slows uniformly from ${p.v1} m/s to ${p.v2} m/s while covering ${p.d} m. What is the magnitude of its acceleration?`,
    answer: p => p.a },

  { type: "frq", id: "K-throw-up-height", unit: "K", diff: "h", label: "m",
    gen: r => ({ v: r.pick([15, 20, 25, 30]) }), example: { v: 25 },
    text: p => `A stone is thrown straight up at ${p.v} m/s from the ground (g = 10 m/s²). What maximum height does it reach?`,
    answer: p => p.v * p.v / 20 },

  { type: "frq", id: "K-plane-package", unit: "K", diff: "h", label: "m",
    gen: r => ({ vx: r.pick([30, 40, 45, 50, 60]), t: r.pick([3, 4, 5, 6]) }), example: { vx: 45, t: 5 },
    text: p => `A plane flying horizontally at ${p.vx} m/s at an altitude of ${5 * p.t * p.t} m releases a package (g = 10 m/s², no air resistance). How far horizontally from the release point does the package land?`,
    answer: p => p.vx * p.t },

  { type: "frq", id: "K-kick-range", unit: "K", diff: "a", label: "m",
    gen: r => ({ v0: r.pick([10, 15, 20, 25, 30]), ...r.pick(TRI) }), example: { v0: 20, deg: 37, s: 0.6, c: 0.8 },
    text: p => `A ball is kicked from level ground at ${p.v0} m/s at ${p.deg}° above the horizontal (sin ${p.deg}° = ${f2(p.s)}, cos ${p.deg}° = ${f2(p.c)}, g = 10 m/s²). How far does it travel horizontally before landing?`,
    answer: p => p.v0 * p.c * (2 * p.v0 * p.s / 10) },

  // ------------------------------------------------------------------ more free response
  { type: "frq", id: "K-constant-speed-time", unit: "K", diff: "e", label: "s",
    gen: r => ({ v: r.pick([2.5, 4, 5, 6, 8]), t: r.pick([10, 20, 25, 30, 40]) }),
    text: p => `A runner moves at a constant ${n(p.v)} m/s along a straight track. How long does it take her to cover ${n(p.v * p.t)} m?`,
    answer: p => p.t },

  { type: "frq", id: "K-accel-from-speeds", unit: "K", diff: "e", label: "m/s²",
    gen: r => ({ v1: r.pick([0, 5, 10, 15]), v2: r.pick([20, 25, 30]), t: r.pick([4, 5, 8, 10]) }),
    ok: p => p.v2 > p.v1 && dp((p.v2 - p.v1) / p.t, 2),
    text: p => `A car speeds up uniformly from ${p.v1 === 0 ? "rest" : `${p.v1} m/s`} to ${p.v2} m/s in ${p.t} s. What is the magnitude of its acceleration?`,
    answer: p => (p.v2 - p.v1) / p.t },

  { type: "frq", id: "K-drop-time", unit: "K", diff: "e", label: "s",
    gen: r => ({ t: r.pick([1, 1.5, 2, 2.5, 3, 4]) }),
    text: p => `A ball is dropped from rest from a height of ${n(5 * p.t * p.t)} m (g = 10 m/s², no air resistance). How long does it take to reach the ground?`,
    answer: p => p.t },

  { type: "frq", id: "K-impact-speed", unit: "K", diff: "h", label: "m/s",
    gen: r => ({ H: r.pick([5, 20, 45, 80, 125]) }),
    text: p => `A rock falls from rest through a height of ${p.H} m (g = 10 m/s², no air resistance). What is its speed just before it hits the ground?`,
    answer: p => Math.sqrt(20 * p.H) },

  { type: "frq", id: "K-accel-from-distance", unit: "K", diff: "h", label: "m/s²",
    gen: r => {
      const a = r.pick([1.5, 2, 2.5, 3, 4]), v = r.pick([6, 8, 10, 12, 15]);
      return { a, v, d: rnd(v * v / (2 * a), 4) };
    },
    ok: p => dp(p.d, 1),
    text: p => `A sprinter starting from rest accelerates uniformly and reaches ${p.v} m/s after covering ${n(p.d)} m. What is her acceleration?`,
    answer: p => p.a },

  { type: "frq", id: "K-thrown-down-speed", unit: "K", diff: "h", label: "m/s",
    gen: r => {
      const v0 = r.pick([5, 10, 15, 20]), v = r.pick([20, 25, 30, 35]);
      return { v0, v, H: rnd((v * v - v0 * v0) / 20, 4) };
    },
    ok: p => p.v > p.v0 && dp(p.H, 1),
    text: p => `A ball is thrown straight down at ${p.v0} m/s from a bridge ${n(p.H)} m above a river (g = 10 m/s², no air resistance). With what speed does it hit the water?`,
    answer: p => p.v },

  { type: "frq", id: "K-cars-meet", unit: "K", diff: "h", label: "s",
    gen: r => ({ v1: r.pick([20, 25, 30]), v2: r.pick([15, 20, 25]), t: r.pick([20, 30, 40, 60]) }),
    text: p => `Two cars start ${(p.v1 + p.v2) * p.t} m apart on a straight road and drive toward each other at ${p.v1} m/s and ${p.v2} m/s. How long until they meet?`,
    answer: p => p.t },

  { type: "frq", id: "K-max-height-angle", unit: "K", diff: "a", label: "m",
    gen: r => ({ v0: r.pick([10, 15, 20, 25, 30]), ...r.pick(TRI) }),
    text: p => `A ball is launched from level ground at ${p.v0} m/s at ${p.deg}° above the horizontal (sin ${p.deg}° = ${f2(p.s)}, g = 10 m/s²). What maximum height above the ground does it reach?`,
    answer: p => (p.v0 * p.s) ** 2 / 20 },

  { type: "frq", id: "K-speed-at-height", unit: "K", diff: "a", label: "m/s",
    gen: r => {
      const v0 = r.pick([15, 20, 25, 30]), v = r.pick([5, 10, 15, 20]);
      return { v0, v, h: rnd((v0 * v0 - v * v) / 20, 4) };
    },
    ok: p => p.v < p.v0 && dp(p.h, 2),
    text: p => `A ball is thrown straight up at ${p.v0} m/s (g = 10 m/s², no air resistance). What is its speed when it is ${n(p.h)} m above the launch point?`,
    answer: p => p.v },

  { type: "frq", id: "K-accelerate-then-brake", unit: "K", diff: "a", label: "m",
    gen: r => ({ a1: r.pick([1, 2, 3, 4]), t1: r.pick([4, 5, 6, 8, 10]), a2: r.pick([2, 4, 5]) }),
    ok: p => dp(0.5 * p.a1 * p.t1 ** 2 + (p.a1 * p.t1) ** 2 / (2 * p.a2), 1),
    text: p => `A car starts from rest and accelerates uniformly at ${n(p.a1)} m/s² for ${p.t1} s. The driver then brakes with a constant deceleration of ${n(p.a2)} m/s² until the car stops. What total distance does the car travel?`,
    answer: p => 0.5 * p.a1 * p.t1 ** 2 + (p.a1 * p.t1) ** 2 / (2 * p.a2) },

  { type: "frq", id: "K-vector-add-components", unit: "K", diff: "h", label: "m",
    gen: r => {
      const { x, y, magnitude } = r.pick([{ x: 3, y: 4, magnitude: 5 }, { x: 5, y: 12, magnitude: 13 }, { x: 8, y: 15, magnitude: 17 }]);
      const west = r.pick([1, 2, 3]), south = r.pick([1, 2, 3]);
      return { east: x + west, west, north: y + south, south, magnitude };
    },
    example: { east: 7, west: 2, north: 13, south: 1, magnitude: 13 },
    text: p => `A hiker walks ${p.east} m east, ${p.north} m north, ${p.west} m west, and ${p.south} m south. What is the magnitude of the hiker’s net displacement?`,
    answer: p => p.magnitude },

  { type: "frq", id: "K-relative-velocity", unit: "K", diff: "h", label: "m/s",
    gen: r => ({ vA: r.pick([12, 18, 24, -15, -21]), vB: r.pick([5, 9, -7, -12]) }),
    example: { vA: 18, vB: 6 },
    text: p => `Car A has velocity ${p.vA > 0 ? `${p.vA} m/s east` : `${-p.vA} m/s west`} and car B has velocity ${p.vB > 0 ? `${p.vB} m/s east` : `${-p.vB} m/s west`}. Taking east as positive, what is A’s velocity relative to B?`,
    answer: p => p.vA - p.vB },

  { type: "mc", id: "K-relative-velocity-signed", unit: "K", diff: "a",
    gen: r => r.pick([
      { vA: 20, vB: -8 },
      { vA: -18, vB: -6 },
      { vA: 12, vB: 20 },
    ]),
    example: { vA: 20, vB: -8 },
    text: p => `Take east as positive. Car A moves at ${p.vA} m/s and car B at ${p.vB} m/s (negative means west). What is A’s velocity relative to B?`,
    answer: p => p.vA - p.vB,
    wrong: p => [p.vA + p.vB, p.vB - p.vA, p.vA],
    suffix: "m/s" },

  { type: "frq", id: "K-relative-velocity-current", unit: "K", diff: "h", label: "m/s",
    gen: r => r.pick([
      { boat: 6, current: 8, speed: 10 },
      { boat: 5, current: 12, speed: 13 },
      { boat: 9, current: 12, speed: 15 },
    ]),
    example: { boat: 6, current: 8, speed: 10 },
    text: p => `A boat moves north at ${p.boat} m/s relative to the water, while the water flows east at ${p.current} m/s relative to shore. What is the boat’s speed relative to shore?`,
    answer: p => p.speed },

  { type: "frq", id: "K-relative-acceleration", unit: "K", diff: "a", label: "m/s²",
    gen: r => ({ aA: r.pick([2, 3, 4, 5, -2, -3]), aB: r.pick([-4, -1, 1, 6]) }),
    example: { aA: -3, aB: 2 },
    text: p => `Car A accelerates ${p.aA > 0 ? `${p.aA} m/s² east` : `${-p.aA} m/s² west`} and car B accelerates ${p.aB > 0 ? `${p.aB} m/s² east` : `${-p.aB} m/s² west`}. Taking east as positive, what is A’s acceleration relative to B?`,
    answer: p => p.aA - p.aB },

  { type: "frq", id: "K-relative-acceleration-components", unit: "K", diff: "a", label: "m/s²",
    gen: r => r.pick([
      { axA: 5, ayA: 2, axB: -1, ayB: 4 },
      { axA: -3, ayA: 6, axB: 2, ayB: 1 },
      { axA: 4, ayA: -2, axB: 1, ayB: -5 },
    ]),
    example: { axA: 5, ayA: 2, axB: -1, ayB: 4 },
    text: p => `With east as +x and north as +y, object A has acceleration (${p.axA}, ${p.ayA}) m/s² and object B has acceleration (${p.axB}, ${p.ayB}) m/s². What is the x-component of A’s acceleration relative to B?`,
    answer: p => p.axA - p.axB },
];
