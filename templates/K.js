"use strict";
const { n, f1, f2, rnd, isInt } = require("../template-engine");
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
];
