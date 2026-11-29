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
];
