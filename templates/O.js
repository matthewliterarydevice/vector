"use strict";
const { n, f1, f2, rnd, dp } = require("../template-engine");
const SPRINGS = [[0.5, 50], [0.25, 100], [1, 25], [1, 100], [2, 50], [0.5, 200], [4, 100], [0.25, 25]]; // m/k = 0.0025, 0.01 or 0.04
const T_SPRING = (m, k) => 6.28 * Math.sqrt(m / k);   // 2π with π = 3.14

module.exports = [
  // ------------------------------------------------------------------ multiple choice
  { type: "mc", id: "O-period-from-cycles", unit: "O", diff: "e",
    gen: r => ({ f: r.pick([2, 4, 5, 8, 10, 20, 25]) }), example: { f: 5 },
    text: p => `An oscillator completes ${p.f} full cycles every second. Its period is:`,
    answer: p => 1 / p.f, wrong: p => [p.f, 2 / p.f, 10 / p.f], suffix: "s" },

  { type: "mc", id: "O-period-depends-on", unit: "O", diff: "e",
    text: "The period of a mass–spring oscillator depends on which of the following?",
    correct: "the mass and the spring constant",
    wrong: ["the amplitude only", "the mass and the amplitude", "the spring constant and the amplitude"] },

  { type: "mc", id: "O-max-displacement", unit: "O", diff: "e",
    text: "At the point of maximum displacement, a mass–spring oscillator has:",
    correct: "zero speed and maximum acceleration magnitude",
    wrong: ["maximum speed and zero acceleration", "maximum speed and maximum acceleration magnitude", "zero speed and zero acceleration"] },

  { type: "mc", id: "O-spring-period", unit: "O", diff: "h",
    gen: r => { const [m, k] = r.pick(SPRINGS); return { m, k }; }, example: { m: 0.5, k: 50 },
    text: p => `A ${f2(p.m)} kg mass on a spring with k = ${p.k} N/m oscillates. Its period is closest to (use π = 3.14):`,
    answer: p => T_SPRING(p.m, p.k),
    wrong: p => [Math.sqrt(p.m / p.k), 1 / T_SPRING(p.m, p.k), 10 * T_SPRING(p.m, p.k)], fmt: f2, suffix: "s" },

  { type: "mc", id: "O-pendulum-length", unit: "O", diff: "h",
    gen: r => ({ f: r.pick([4, 9]) }), example: { f: 4 },
    text: p => `The length of a simple pendulum is ${p.f === 4 ? "quadrupled" : "multiplied by nine"}. Its period:`,
    correct: p => ({ 4: "doubles", 9: "triples" })[p.f],
    wrong: p => ({ 4: ["quadruples", "is cut in half", "increases by a factor of √2"], 9: ["increases by a factor of 9", "is reduced to one-third", "increases by a factor of √3"] })[p.f] },

  { type: "mc", id: "O-amplitude-vmax", unit: "O", diff: "h",
    gen: r => ({ f: r.pick([2, 3]) }), example: { f: 2 },
    text: p => `The amplitude of a mass–spring oscillator is ${p.f === 2 ? "doubled" : "tripled"}. Its maximum speed:`,
    correct: p => ({ 2: "doubles", 3: "triples" })[p.f],
    wrong: p => ({ 2: ["quadruples", "is unchanged", "is cut in half"], 3: ["increases by a factor of 9", "is unchanged", "is reduced to one-third"] })[p.f] },

  { type: "mc", id: "O-ke-at-half-amplitude", unit: "O", diff: "a",
    gen: r => ({ m: r.pick([0.1, 0.2, 0.25, 0.5]), k: r.pick([40, 80, 100, 200]), A: r.pick([0.05, 0.1, 0.2]) }),
    ok: p => dp(0.375 * p.k * p.A * p.A, 3), example: { m: 0.2, k: 80, A: 0.1 },
    text: p => `A ${f2(p.m)} kg mass on a spring with k = ${p.k} N/m oscillates with amplitude ${f2(p.A)} m. When its displacement is ${(p.A / 2).toFixed(3)} m, its kinetic energy is:`,
    answer: p => 0.375 * p.k * p.A * p.A,
    wrong: p => [0.125 * p.k * p.A * p.A, 0.5 * p.k * p.A * p.A, 0.25 * p.k * p.A * p.A], suffix: "J" },

  { type: "mc", id: "O-vertical-spring-period", unit: "O", diff: "a",
    gen: r => ({ s: r.pick([0.1, 0.4, 0.9, 1.6]) }), example: { s: 0.4 },
    text: p => `A mass hangs at rest from a vertical spring, stretching it ${f2(p.s)} m (g = 10 m/s²). If it is pulled down slightly and released, its period is closest to (use π = 3.14):`,
    answer: p => 6.28 * Math.sqrt(p.s / 10), wrong: p => [3.14 * Math.sqrt(p.s / 10), 12.56 * Math.sqrt(p.s / 10), p.s], fmt: f2, suffix: "s" },

  // ------------------------------------------------------------------ free response
  { type: "frq", id: "O-pendulum-frequency", unit: "O", diff: "e", label: "Hz",
    gen: r => ({ T: r.pick([0.5, 1, 2, 2.5, 4, 5]) }), example: { T: 2 },
    text: p => `A pendulum has a period of ${f1(p.T)} s. What is its frequency?`,
    answer: p => 1 / p.T },

  { type: "frq", id: "O-spring-period-frq", unit: "O", diff: "e", label: "s",
    gen: r => { const [m, k] = r.pick(SPRINGS); return { m, k }; }, example: { m: 0.25, k: 100 },
    text: p => `A ${f2(p.m)} kg mass hangs on a spring with k = ${p.k} N/m. What is the period of oscillation? (Use π = 3.14.)`,
    answer: p => T_SPRING(p.m, p.k) },

  { type: "frq", id: "O-pendulum-period", unit: "O", diff: "h", label: "s",
    gen: r => ({ L: r.pick([0.4, 0.9, 1.6, 2.5, 3.6, 4.9]) }), example: { L: 2.5 },
    text: p => `What is the period of a simple pendulum ${n(p.L)} m long (g = 10 m/s², π = 3.14)?`,
    answer: p => 6.28 * Math.sqrt(p.L / 10) },

  { type: "frq", id: "O-max-speed", unit: "O", diff: "h", label: "m/s",
    gen: r => ({ A: r.pick([0.05, 0.1, 0.15, 0.2, 0.25]), w: r.pick([4, 5, 6, 8, 10, 12]) }), example: { A: 0.2, w: 10 },
    text: p => `A mass–spring system oscillates with amplitude ${f2(p.A)} m and angular frequency ${p.w} rad/s. What is its maximum speed?`,
    answer: p => p.A * p.w },

  { type: "frq", id: "O-max-acceleration", unit: "O", diff: "a", label: "m/s²",
    gen: r => ({ m: r.pick([0.25, 0.5, 1, 2]), k: r.pick([20, 25, 40, 50, 100]), A: r.pick([0.05, 0.1, 0.2, 0.25]) }),
    ok: p => dp(p.k * p.A / p.m, 2), example: { m: 0.5, k: 50, A: 0.2 },
    text: p => `A ${f2(p.m)} kg mass on a spring (k = ${p.k} N/m) oscillates with amplitude ${f2(p.A)} m. What is the magnitude of its maximum acceleration?`,
    answer: p => p.k * p.A / p.m },
];
