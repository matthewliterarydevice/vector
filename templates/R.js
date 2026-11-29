"use strict";
const { n, n2, f1, f2, rnd, isInt, dp, pi, commas } = require("../template-engine");
const TRI = [
  { deg: 30, s: 0.5, c: Math.cos(Math.PI / 6), show: false },
  { deg: 37, s: 0.6, c: 0.8, show: true },
  { deg: 53, s: 0.8, c: 0.6, show: true },
];
const HALF = { 2: "cut in half", 3: "reduced to one-third of its original value", 4: "reduced to one-quarter of its original value" };
const FALL = { 2: "is cut in half", 3: "is reduced to one-third", 4: "is reduced to one-quarter" };
const RISE = { 2: "doubles", 3: "triples", 4: "quadruples" };

module.exports = [
  // ------------------------------------------------------------------ multiple choice
  { type: "mc", id: "R-rpm-to-rads", unit: "R", diff: "e",
    gen: r => ({ rpm: r.pick([60, 90, 120, 150, 180, 240, 300]) }), example: { rpm: 120 },
    text: p => `A wheel turns at ${p.rpm} revolutions per minute. Its angular speed is:`,
    correct: p => `${pi(p.rpm / 30)} rad/s`,
    wrong: p => [`${pi(p.rpm / 60)} rad/s`, `${pi(p.rpm / 15)} rad/s`, `${p.rpm * 2} rad/s`] },

  { type: "mc", id: "R-flat-curve-force", unit: "R", diff: "e",
    gen: r => ({ m: r.pick([800, 1000, 1200, 1500]), r: r.pick([20, 25, 40, 50, 80]), v: r.pick([10, 15, 20, 25]) }),
    ok: p => isInt(p.m * p.v * p.v / p.r) && p.m * p.v * p.v / p.r >= 2000, example: { m: 1000, r: 40, v: 20 },
    text: p => `A ${p.m} kg car rounds a flat curve of radius ${p.r} m at ${p.v} m/s. The net horizontal force on the car is:`,
    correct: p => `${commas(p.m * p.v * p.v / p.r)} N`,
    wrong: p => [`${commas(p.m * p.v * p.v / p.r / 20)} N`, `${commas(2 * p.m * p.v * p.v / p.r)} N`, `${commas(p.m * p.v * p.v / p.r / 10)} N`] },

  { type: "mc", id: "R-torque-alpha", unit: "R", diff: "e",
    gen: r => ({ tau: r.pick([4, 6, 8, 9, 10, 12, 15]), I: r.pick([1, 2, 3, 4, 5]) }),
    ok: p => isInt(p.tau / p.I) && p.tau / p.I >= 2, example: { tau: 6, I: 2 },
    text: p => `A net torque of ${f1(p.tau)} N·m acts on a wheel whose moment of inertia is ${f1(p.I)} kg·m². The wheel’s angular acceleration is:`,
    answer: p => p.tau / p.I, wrong: p => [p.tau * p.I, p.I / p.tau, p.tau + p.I], fmt: n2, suffix: "rad/s²" },

  { type: "mc", id: "R-torque-angled-force", unit: "R", diff: "h",
    gen: r => ({ F: r.pick([10, 20, 30, 40]), r: r.pick([0.4, 0.5, 0.6, 0.8]), ...r.pick(TRI) }),
    example: { F: 10, r: 0.6, deg: 30, s: 0.5, c: Math.cos(Math.PI / 6), show: false },
    text: p => `A ${p.F} N force acts on a wrench ${f2(p.r)} m from the bolt, directed ${p.deg}° from the line of the wrench handle.${p.show ? ` (sin ${p.deg}° = ${f2(p.s)})` : ""} The torque about the bolt is:`,
    answer: p => p.r * p.F * p.s, wrong: p => [p.r * p.F, p.r * p.F * p.c, p.F * p.s], fmt: f1, suffix: "N·m" },

  { type: "mc", id: "R-skater-pulls-in", unit: "R", diff: "h",
    gen: r => ({ f: r.pick([2, 3, 4]) }), example: { f: 2 },
    text: p => `A spinning ice skater pulls her arms in so that her moment of inertia is ${HALF[p.f]}. Neglecting friction, her angular speed:`,
    correct: p => RISE[p.f],
    wrong: p => [FALL[p.f], "stays the same", p.f === 2 ? "quadruples" : `increases by a factor of ${p.f * p.f}`] },

  { type: "mc", id: "R-angular-displacement", unit: "R", diff: "h",
    gen: r => ({ a: r.pick([2, 3, 4, 5, 6]), t: r.pick([2, 3, 4, 5]) }), example: { a: 4, t: 3 },
    text: p => `A wheel starts from rest with a constant angular acceleration of ${f1(p.a)} rad/s². Its angular displacement after ${f1(p.t)} s is:`,
    answer: p => 0.5 * p.a * p.t * p.t, wrong: p => [p.a * p.t, p.a * p.t * p.t, p.a * p.t / 2], suffix: "rad" },

  { type: "mc", id: "R-vertical-circle-bottom", unit: "R", diff: "a",
    gen: r => ({ m: r.pick([1, 2, 3, 4]), r: r.pick([0.5, 1, 1.5, 2]), v: r.pick([3, 4, 5, 6]) }),
    ok: p => p.v * p.v / p.r > 12, example: { m: 2, r: 1, v: 4 },
    text: p => `A ${f1(p.m)} kg ball on a string swings in a vertical circle of radius ${f1(p.r)} m. At the bottom of the circle its speed is ${f1(p.v)} m/s (g = 10 m/s²). The tension in the string there is:`,
    answer: p => p.m * (10 + p.v * p.v / p.r), wrong: p => [p.m * p.v * p.v / p.r, p.m * (p.v * p.v / p.r - 10), 10 * p.m], suffix: "N" },

  { type: "mc", id: "R-bucket-min-speed", unit: "R", diff: "a",
    gen: r => { const v = r.pick([3, 4, 5, 6, 7]); return { v, r: rnd(v * v / 10) }; }, example: { v: 5, r: 2.5 },
    text: p => `A bucket of water is swung in a vertical circle of radius ${n(p.r)} m. What is the minimum speed at the top for the water to stay in the bucket (g = 10 m/s²)?`,
    answer: p => p.v, wrong: p => [p.v / 2, 2 * p.v, p.v * p.v], suffix: "m/s" },

  { type: "mc", id: "R-coin-turntable", unit: "R", diff: "a",
    gen: r => {
      const w = r.pick([3, 4, 5, 6, 8]), mu = r.pick([0.4, 0.5, 0.6, 0.8, 0.9]);
      return { w, mu, r: rnd(mu * 10 / (w * w)) };
    },
    ok: p => dp(p.r, 2) && p.r >= 0.05 && p.r <= 1, example: { w: 6, mu: 0.9, r: 0.25 },
    text: p => `A coin sits ${f2(p.r)} m from the center of a turntable. The coefficient of static friction is ${f2(p.mu)} (g = 10 m/s²). What is the maximum angular speed at which the coin stays in place?`,
    answer: p => p.w, wrong: p => [p.w / 2, p.w * p.w, 0.4 * p.w], suffix: "rad/s" },

  // ------------------------------------------------------------------ free response
  { type: "frq", id: "R-angular-accel", unit: "R", diff: "e", label: "rad/s²",
    gen: r => ({ tau: r.pick([6, 8, 10, 12, 15, 18, 24]), I: r.pick([1.5, 2, 3, 4, 5, 6]) }),
    ok: p => dp(p.tau / p.I, 2) && p.tau / p.I >= 1, example: { tau: 12, I: 3 },
    text: p => `A net torque of ${n(p.tau)} N·m acts on a wheel whose moment of inertia is ${f1(p.I)} kg·m². What is the wheel’s angular acceleration?`,
    answer: p => p.tau / p.I },

  { type: "frq", id: "R-stone-tension", unit: "R", diff: "e", label: "N",
    gen: r => ({ m: r.pick([0.2, 0.25, 0.4, 0.5, 0.8, 1]), r: r.pick([0.4, 0.5, 0.8, 1, 1.2]), v: r.pick([2, 3, 4, 5, 6]) }),
    ok: p => dp(p.m * p.v * p.v / p.r, 2), example: { m: 0.5, r: 0.8, v: 4 },
    text: p => `A ${f2(p.m)} kg stone is whirled on a string in a horizontal circle of radius ${f2(p.r)} m at a speed of ${f1(p.v)} m/s. What is the tension in the string?`,
    answer: p => p.m * p.v * p.v / p.r },

  { type: "frq", id: "R-skater-new-speed", unit: "R", diff: "h", label: "rad/s",
    gen: r => {
      const I2 = r.pick([0.6, 0.8, 1.0, 1.2, 1.5]), f = r.pick([2, 3, 4]), w1 = r.pick([1, 2, 3, 4, 5]);
      return { I2, f, w1, I1: rnd(I2 * f) };
    },
    example: { I2: 1.2, f: 2, w1: 3, I1: 2.4 },
    text: p => `A skater spinning at ${f1(p.w1)} rad/s with a moment of inertia of ${f1(p.I1)} kg·m² pulls in her arms, reducing her moment of inertia to ${f1(p.I2)} kg·m². What is her new angular speed?`,
    answer: p => p.w1 * p.f },

  { type: "frq", id: "R-wheel-angle", unit: "R", diff: "h", label: "rad",
    gen: r => ({ a: r.pick([2, 3, 4, 5, 6]), t: r.pick([2, 3, 4, 5]) }), example: { a: 4, t: 3 },
    text: p => `A wheel starts from rest with a constant angular acceleration of ${f1(p.a)} rad/s². How many radians does it turn in the first ${f1(p.t)} s?`,
    answer: p => 0.5 * p.a * p.t * p.t },

  { type: "frq", id: "R-loop-min-speed", unit: "R", diff: "a", label: "m/s",
    gen: r => { const v = r.pick([3, 4, 5, 6, 7, 8]); return { v, r: rnd(v * v / 10) }; }, example: { v: 6, r: 3.6 },
    text: p => `What minimum speed must a roller-coaster car have at the top of a vertical loop of radius ${f1(p.r)} m to stay in contact with the track (g = 10 m/s²)?`,
    answer: p => p.v },
];
