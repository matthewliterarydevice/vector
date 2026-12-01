"use strict";
const { n, n2, f1, f2, f3, int, rnd, isInt, dp, commas, pi, sci, sciExact, ORD, aan } = require("../template-engine");
const SPRINGS = [[0.5, 50], [0.25, 100], [1, 25], [1, 100], [2, 50], [0.5, 200], [4, 100], [0.25, 25]];
const T_SPRING = (m, k) => 6.28 * Math.sqrt(m / k);

module.exports = [
  // ------------------------------------------------------------------ replacements (2 MC + 2 FRQ)
  { type: "mc", id: "O-max-speed-from-amplitude-mc", unit: "O", diff: "m", replaces: 31,
    gen: r => ({ m: r.pick([0.2, 0.4, 0.5, 1]), k: r.pick([40, 80, 100, 160, 200]), A: r.pick([0.05, 0.1, 0.2]) }),
    ok: p => dp(p.A * Math.sqrt(p.k / p.m), 2),
    example: { m: 0.4, k: 160, A: 0.1 },
    text: p => `A ${f1(p.m)} kg mass on a spring (k = ${n(p.k)} N/m) oscillates with amplitude ${f1(p.A)} m. Its maximum speed is:`,
    answer: p => p.A * Math.sqrt(p.k / p.m),
    wrong: p => [p.A * Math.sqrt(p.k / p.m) / 2, p.A * Math.sqrt(p.k / p.m) * 2, p.A * p.k / p.m], suffix: "m/s",
    diagram: p => ({
      type: "oscillation",
      amplitude: p.A,
      massLabel: `${f1(p.m)} kg`,
      kLabel: `k = ${n(p.k)} N/m`,
      description: `A ${f1(p.m)} kg mass on a spring (k = ${n(p.k)} N/m) oscillates between ±${p.A} m from equilibrium.`,
    }) },

  { type: "mc", id: "O-spring-period-mass-mc", unit: "O", diff: "m", replaces: 32,
    gen: r => { const [m, k] = r.pick([[2, 200], [0.5, 50], [1, 100], [2, 50], [1, 25], [4, 100]]); return { m, k }; },
    example: { m: 2, k: 200 },
    text: p => `A ${p.m} kg mass hangs on a spring with k = ${p.k} N/m. Its period of oscillation is (use π = 3.14):`,
    answer: p => T_SPRING(p.m, p.k),
    wrong: p => [T_SPRING(p.m, p.k) / 2, 2 * T_SPRING(p.m, p.k), 10 * T_SPRING(p.m, p.k)], fmt: f3, suffix: "s",
    diagram: p => ({
      type: "oscillation",
      orientation: "vertical",
      amplitude: 1,
      massLabel: `${p.m} kg`,
      kLabel: `k = ${p.k} N/m`,
      dimLabel: "T = ?",
      description: `A ${p.m} kg mass hanging vertically on a spring with k = ${p.k} N/m.`,
    }) },

  { type: "frq", id: "O-spring-period-mass-frq", unit: "O", diff: "m", label: "s", replaces: 13,
    gen: r => ({ m: r.pick([1, 2, 3, 4]), k: r.pick([100, 150, 200, 250, 300]), pi: 3.14 }),
    example: { m: 2, k: 200, pi: 3.14 },
    text: p => `A ${n(p.m)} kg mass hangs on a spring with k = ${n(p.k)} N/m. What is the period of oscillation? (Use π = ${n(p.pi)}.)`,
    answer: p => 2 * p.pi * Math.sqrt(p.m / p.k),
    diagram: p => ({
      type: "oscillation",
      orientation: "vertical",
      amplitude: 1,
      massLabel: `${n(p.m)} kg`,
      kLabel: `k = ${n(p.k)} N/m`,
      dimLabel: "T = ?",
      description: `A ${n(p.m)} kg mass hanging on a spring of constant ${n(p.k)} N/m.`,
    }) },

  { type: "frq", id: "O-spring-period-basic-frq", unit: "O", diff: "e", label: "s", replaces: 14,
    gen: r => ({ m: r.pick([0.5, 1, 1.5, 2]), k: r.pick([50, 100, 150, 200]), pi: 3.14 }),
    example: { m: 1, k: 100, pi: 3.14 },
    text: p => `A ${n(p.m)} kg mass is attached to a spring with spring constant ${n(p.k)} N/m. What is the period of oscillation? (Use π = ${n(p.pi)}.)`,
    answer: p => 2 * p.pi * Math.sqrt(p.m / p.k) },

  // ------------------------------------------------------------------ 15 new multiple choice
  { type: "mc", id: "O-period-from-cycles", unit: "O", diff: "e",
    gen: r => ({ f: r.pick([2, 4, 5, 8, 10, 20, 25]) }),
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

  { type: "mc", id: "O-equilibrium-point-state", unit: "O", diff: "e",
    text: "As a horizontal mass–spring oscillator passes through its equilibrium position, it has:",
    correct: "maximum speed and zero net force",
    wrong: ["zero speed and maximum net force", "maximum speed and maximum acceleration", "zero kinetic energy and maximum potential energy"] },

  { type: "mc", id: "O-pendulum-mass-independence", unit: "O", diff: "e",
    gen: r => ({ T: r.pick([1.2, 1.8, 2.0, 2.4]), k: r.pick([2, 3, 4]) }),
    text: p => `A simple pendulum with a 1 kg bob has a small-angle period of ${f1(p.T)} s. If the 1 kg bob is replaced by a ${p.k} kg bob at the same string length, the new period is:`,
    correct: p => `${f1(p.T)} s`,
    wrong: p => [`${f1(p.T * p.k)} s`, `${f1(p.T * Math.sqrt(p.k))} s`, `${f1(p.T / Math.sqrt(p.k))} s`] },

  { type: "mc", id: "O-spring-period", unit: "O", diff: "m",
    gen: r => { const [m, k] = r.pick(SPRINGS); return { m, k }; },
    text: p => `A ${f2(p.m)} kg mass on a spring with k = ${p.k} N/m oscillates. Its period is closest to (use π = 3.14):`,
    answer: p => T_SPRING(p.m, p.k),
    wrong: p => [Math.sqrt(p.m / p.k), 1 / T_SPRING(p.m, p.k), 10 * T_SPRING(p.m, p.k)], fmt: f2, suffix: "s" },

  { type: "mc", id: "O-pendulum-length", unit: "O", diff: "m",
    gen: r => ({ f: r.pick([4, 9]) }),
    text: p => `The length of a simple pendulum is ${p.f === 4 ? "quadrupled" : "multiplied by nine"}. Its period:`,
    correct: p => ({ 4: "doubles", 9: "triples" })[p.f],
    wrong: p => ({ 4: ["quadruples", "is cut in half", "increases by a factor of √2"], 9: ["increases by a factor of 9", "is reduced to one-third", "increases by a factor of √3"] })[p.f] },

  { type: "mc", id: "O-amplitude-vmax", unit: "O", diff: "m",
    gen: r => ({ f: r.pick([2, 3]) }),
    text: p => `The amplitude of a mass–spring oscillator is ${p.f === 2 ? "doubled" : "tripled"}. Its maximum speed:`,
    correct: p => ({ 2: "doubles", 3: "triples" })[p.f],
    wrong: p => ({ 2: ["quadruples", "is unchanged", "is cut in half"], 3: ["increases by a factor of 9", "is unchanged", "is reduced to one-third"] })[p.f] },

  { type: "mc", id: "O-vertical-spring-period", unit: "O", diff: "m",
    gen: r => ({ s: r.pick([0.1, 0.4, 0.9, 1.6]) }),
    text: p => `A mass hangs at rest from a vertical spring, stretching it ${f2(p.s)} m (g = 10 m/s²). If it is pulled down slightly and released, its period is closest to (use π = 3.14):`,
    answer: p => 6.28 * Math.sqrt(p.s / 10), wrong: p => [3.14 * Math.sqrt(p.s / 10), 12.56 * Math.sqrt(p.s / 10), p.s], fmt: f2, suffix: "s" },

  { type: "mc", id: "O-spring-parallel-two", unit: "O", diff: "m",
    text: "Two identical springs, each with spring constant k, are attached side-by-side (in parallel) to a single block of mass m. Compared with using only one spring, the oscillation period of the block is:",
    correct: "1/√2 times as long",
    wrong: ["twice as long", "√2 times as long", "half as long"] },

  { type: "mc", id: "O-ke-at-half-amplitude", unit: "O", diff: "h",
    gen: r => ({ m: r.pick([0.1, 0.2, 0.25, 0.5]), k: r.pick([40, 80, 100, 200]), A: r.pick([0.05, 0.1, 0.2]) }),
    ok: p => dp(0.375 * p.k * p.A * p.A, 3),
    text: p => `A ${f2(p.m)} kg mass on a spring with k = ${p.k} N/m oscillates with amplitude ${f2(p.A)} m. When its displacement is ${(p.A / 2).toFixed(3)} m, its kinetic energy is:`,
    answer: p => 0.375 * p.k * p.A * p.A,
    wrong: p => [0.125 * p.k * p.A * p.A, 0.5 * p.k * p.A * p.A, 0.25 * p.k * p.A * p.A], suffix: "J" },

  { type: "mc", id: "O-amplitude-energy-scaling", unit: "O", diff: "h",
    gen: r => ({ k: r.pick([2, 3]) }),
    text: p => `A mass–spring oscillator’s amplitude is ${p.k === 2 ? "doubled" : "tripled"} while its mass and spring stay the same. How do its total mechanical energy E and oscillation period T change?`,
    correct: p => `E increases by a factor of ${p.k * p.k} and T stays the same`,
    wrong: p => [
      `E increases by a factor of ${p.k} and T stays the same`,
      `E increases by a factor of ${p.k * p.k} and T increases by a factor of ${p.k}`,
      "Both E and T stay the same",
    ] },

  { type: "mc", id: "O-speed-fraction-half-amp", unit: "O", diff: "h",
    gen: r => ({ num: r.pick([3, 4]), den: 5 }),
    text: p => `A mass on a spring oscillates with amplitude A and maximum speed v_max. When its displacement is x = ${p.num}A/${p.den}, its speed is:`,
    correct: p => `${p.num === 3 ? "4/5" : "3/5"} v_max`,
    wrong: p => [`${p.num === 3 ? "3/5" : "4/5"} v_max`, "1/2 v_max", `${p.num === 3 ? "2/5" : "1/5"} v_max`] },

  { type: "mc", id: "O-xt-graph-turn-count", unit: "O", diff: "h",
    gen: r => ({ tPeak1: r.pick([0.5, 1, 1.5, 2]), tPeak3: r.pick([2.5, 4, 5, 6]) }),
    ok: p => p.tPeak3 > p.tPeak1 && (p.tPeak3 - p.tPeak1) >= 2 && dp((p.tPeak3 - p.tPeak1) / 2, 1),
    text: p => `On an oscillator’s position–time graph, a crest occurs at t = ${n(p.tPeak1)} s and the second subsequent crest occurs at t = ${n(p.tPeak3)} s. What is the period of oscillation?`,
    answer: p => (p.tPeak3 - p.tPeak1) / 2,
    wrong: p => [p.tPeak3 - p.tPeak1, 2 * (p.tPeak3 - p.tPeak1), (p.tPeak3 - p.tPeak1) / 4], suffix: "s" },

  { type: "mc", id: "O-two-block-spring-series-k", unit: "O", diff: "h",
    text: p => `A block of mass m is attached between two identical springs of constant k fixed to opposite walls, so when displaced by x one stretches by x while the other compresses by x. The effective spring constant of this system is:`,
    correct: "2k", wrong: ["k / 2", "k", "4k"] },

  { type: "mc", id: "O-pendulum-bottom-tension-mc", unit: "O", diff: "h",
    gen: r => ({ m: r.pick([0.5, 1, 2]), L: r.pick([1, 2, 4]), hRatio: r.pick([0.25, 0.5, 0.75]) }),
    example: { m: 1, L: 2, hRatio: 0.5 },
    text: p => `A ${n(p.m)} kg pendulum bob hangs from a ${n(p.L)} m string. It is released from rest when it is ${f2(p.L * p.hRatio)} m above its lowest point. What is the string tension as it passes through the lowest point? (g = 10 m/s²)`,
    answer: p => p.m * 10 * (1 + 2 * p.hRatio),
    wrong: p => [p.m * 10, p.m * 10 * (1 + p.hRatio), p.m * 10 * (3 - p.hRatio)], suffix: "N",
    diagram: p => ({
      type: "pendulum",
      angleDegrees: Math.round(Math.acos(1 - p.hRatio) * 180 / Math.PI),
      lengthLabel: `L = ${n(p.L)} m`,
      massLabel: `${n(p.m)} kg`,
      heightLabel: `h = ${f2(p.L * p.hRatio)} m`,
      bottomLabel: "T_bottom = ?",
      description: `A ${n(p.m)} kg pendulum bob on a ${n(p.L)} m string released ${f2(p.L * p.hRatio)} m above its lowest point.`,
    }) },

  // ------------------------------------------------------------------ 35 new free response
  { type: "frq", id: "O-pendulum-frequency", unit: "O", diff: "e", label: "Hz",
    gen: r => ({ T: r.pick([0.5, 1, 2, 2.5, 4, 5]) }),
    text: p => `A pendulum has a period of ${f1(p.T)} s. What is its frequency?`,
    answer: p => 1 / p.T },

  { type: "frq", id: "O-period-from-frequency", unit: "O", diff: "e", label: "s",
    gen: r => ({ f: r.pick([20, 50, 100, 200, 250, 500]) }),
    text: p => `A tuning prong vibrates ${p.f} times each second. What is its period of vibration?`,
    answer: p => 1 / p.f },

  { type: "frq", id: "O-angular-frequency", unit: "O", diff: "e", label: "rad/s",
    gen: r => ({ w: r.pick([2, 4, 5, 10]), m: r.pick([0.25, 0.5, 1, 2]) }),
    text: p => `A ${n(p.m)} kg mass on a spring with k = ${n(p.m * p.w * p.w)} N/m oscillates horizontally. What is the angular frequency of the motion?`,
    answer: p => p.w },

  { type: "frq", id: "O-cycles-in-interval", unit: "O", diff: "e", label: "Hz",
    gen: r => ({ N: r.pick([12, 15, 18, 24, 30]), t: r.pick([4, 5, 6, 10]) }),
    ok: p => dp(p.N / p.t, 2),
    text: p => `A pendulum makes ${p.N} complete back-and-forth swings in ${p.t} s. What is its frequency of oscillation?`,
    answer: p => p.N / p.t },

  { type: "frq", id: "O-restoring-force-at-amp", unit: "O", diff: "e", label: "N",
    gen: r => ({ k: r.pick([40, 50, 80, 100, 150]), A: r.pick([0.1, 0.2, 0.25, 0.4]) }),
    text: p => `A block on a horizontal spring (k = ${p.k} N/m) oscillates with amplitude ${f2(p.A)} m. What is the magnitude of the maximum restoring force acting on the block?`,
    answer: p => p.k * p.A,
    diagram: p => ({
      type: "oscillation",
      amplitude: p.A,
      kLabel: `k = ${p.k} N/m`,
      dimLabel: `A = ${f2(p.A)} m`,
      description: `Horizontal spring-block oscillator with spring constant ${p.k} N/m and amplitude ${f2(p.A)} m.`,
    }) },

  { type: "frq", id: "O-omega-from-period", unit: "O", diff: "e", label: "rad/s",
    gen: r => ({ T: r.pick([0.5, 1, 2, 4]) }),
    text: p => `A simple harmonic oscillator has a period of ${n(p.T)} s. What is its angular frequency ω? (Use π = 3.14.)`,
    answer: p => 6.28 / p.T },

  { type: "frq", id: "O-spring-equilibrium-vmax-basic", unit: "O", diff: "e", label: "m/s",
    gen: r => ({ k: r.pick([100, 200, 400]), m: r.pick([1, 2, 4]), A: r.pick([0.1, 0.2, 0.3]) }),
    ok: p => dp(p.A * Math.sqrt(p.k / p.m), 2),
    text: p => `A ${p.m} kg mass on a horizontal spring (k = ${p.k} N/m) oscillates with amplitude ${f1(p.A)} m. What is its maximum speed?`,
    answer: p => p.A * Math.sqrt(p.k / p.m) },

  { type: "frq", id: "O-spring-period-frq", unit: "O", diff: "m", label: "s",
    gen: r => { const [m, k] = r.pick(SPRINGS); return { m, k }; },
    text: p => `A ${f2(p.m)} kg mass hangs on a spring with k = ${p.k} N/m. What is the period of oscillation? (Use π = 3.14.)`,
    answer: p => T_SPRING(p.m, p.k) },

  { type: "frq", id: "O-pendulum-period", unit: "O", diff: "m", label: "s",
    gen: r => ({ L: r.pick([0.4, 0.9, 1.6, 2.5, 3.6, 4.9]) }),
    text: p => `What is the period of a simple pendulum ${n(p.L)} m long (g = 10 m/s², π = 3.14)?`,
    answer: p => 6.28 * Math.sqrt(p.L / 10),
    diagram: p => ({
      type: "pendulum",
      angleDegrees: 15,
      lengthLabel: `L = ${n(p.L)} m`,
      bottomLabel: "T = ?",
      description: `Simple pendulum of length ${n(p.L)} meters.`,
    }) },

  { type: "frq", id: "O-max-speed", unit: "O", diff: "m", label: "m/s",
    gen: r => ({ A: r.pick([0.05, 0.1, 0.15, 0.2, 0.25]), w: r.pick([4, 5, 6, 8, 10, 12]) }),
    text: p => `A mass–spring system oscillates with amplitude ${f2(p.A)} m and angular frequency ${p.w} rad/s. What is its maximum speed?`,
    answer: p => p.A * p.w },

  { type: "frq", id: "O-max-acceleration", unit: "O", diff: "m", label: "m/s²",
    gen: r => ({ m: r.pick([0.25, 0.5, 1, 2]), k: r.pick([20, 25, 40, 50, 100]), A: r.pick([0.05, 0.1, 0.2, 0.25]) }),
    ok: p => dp(p.k * p.A / p.m, 2),
    text: p => `A ${f2(p.m)} kg mass on a spring (k = ${p.k} N/m) oscillates with amplitude ${f2(p.A)} m. What is the magnitude of its maximum acceleration?`,
    answer: p => p.k * p.A / p.m },

  { type: "frq", id: "O-total-energy", unit: "O", diff: "m", label: "J",
    gen: r => ({ k: r.pick([20, 50, 100, 200]), A: r.pick([0.05, 0.1, 0.2, 0.3]) }),
    text: p => `A mass on a spring (k = ${p.k} N/m) oscillates with amplitude ${f2(p.A)} m. What is the total mechanical energy of the system?`,
    answer: p => 0.5 * p.k * p.A * p.A },

  { type: "frq", id: "O-mass-change-period", unit: "O", diff: "m", label: "s",
    gen: r => ({ T: r.pick([0.5, 1, 1.5, 2]), f: r.pick([4, 9]) }),
    text: p => `A mass on a spring oscillates with a period of ${n(p.T)} s. The mass is replaced by one ${p.f === 4 ? "four" : "nine"} times as heavy. What is the new period?`,
    answer: p => p.T * Math.sqrt(p.f) },

  { type: "frq", id: "O-pendulum-other-planet", unit: "O", diff: "m", label: "s",
    gen: r => ({ T: r.pick([1, 1.5, 2, 2.5, 3]), g2: r.pick([2.5, 40, 90]) }),
    text: p => `A pendulum has a period of ${n(p.T)} s on Earth (g = 10 m/s²). What is its period at a location where g = ${n(p.g2)} m/s²?`,
    answer: p => p.T * Math.sqrt(10 / p.g2) },

  { type: "frq", id: "O-max-speed-from-amplitude", unit: "O", diff: "m", label: "m/s",
    gen: r => ({ m: r.pick([0.2, 0.4, 0.5, 1]), k: r.pick([40, 80, 100, 160, 200]), A: r.pick([0.05, 0.1, 0.2]) }),
    ok: p => dp(p.A * Math.sqrt(p.k / p.m), 2),
    text: p => `A ${f1(p.m)} kg mass on a spring (k = ${n(p.k)} N/m) oscillates with amplitude ${f1(p.A)} m. What is its maximum speed?`,
    answer: p => p.A * Math.sqrt(p.k / p.m),
    diagram: p => ({
      type: "oscillation",
      amplitude: p.A,
      massLabel: `${f1(p.m)} kg`,
      kLabel: `k = ${n(p.k)} N/m`,
      description: `A ${f1(p.m)} kg mass oscillating with amplitude ${f1(p.A)} m on a spring with k = ${n(p.k)} N/m.`,
    }) },

  { type: "frq", id: "O-pendulum-length-from-period", unit: "O", diff: "m", label: "m",
    gen: r => ({ T: r.pick([1, 2, 3, 4]) }),
    text: p => `A simple pendulum on Earth (g = 10 m/s², π² = 10) has a period of ${p.T} s. How long is the pendulum string?`,
    answer: p => 10 * p.T * p.T / (4 * 10) },

  { type: "frq", id: "O-accel-at-displacement", unit: "O", diff: "m", label: "m/s²",
    gen: r => ({ m: r.pick([0.5, 1, 2]), k: r.pick([50, 100, 200]), x: r.pick([0.04, 0.05, 0.1, 0.12]) }),
    ok: p => dp(p.k * p.x / p.m, 2),
    text: p => `A ${n(p.m)} kg block attached to a horizontal spring (k = ${p.k} N/m) is displaced ${f2(p.x)} m from equilibrium on a frictionless table. What is the magnitude of its acceleration at that instant?`,
    answer: p => p.k * p.x / p.m },

  { type: "frq", id: "O-spring-constant-from-hang", unit: "O", diff: "h", label: "N/m",
    gen: r => ({ m: r.pick([0.5, 1, 2, 3]), x: r.pick([0.05, 0.1, 0.2, 0.25]) }),
    ok: p => dp(10 * p.m / p.x, 2),
    text: p => `A ${n(p.m)} kg mass hangs at rest from a vertical spring and stretches it ${f2(p.x)} m (g = 10 m/s²). What is the spring constant?`,
    answer: p => 10 * p.m / p.x },

  { type: "frq", id: "O-pendulum-shortened", unit: "O", diff: "h", label: "Hz",
    gen: r => ({ f0: r.pick([0.5, 1, 1.5, 2]), k: r.pick([4, 9]) }),
    text: p => `A simple pendulum swings with a frequency of ${n(p.f0)} Hz. Its length is cut to one-${p.k === 4 ? "quarter" : "ninth"} of the original length. What is its new frequency?`,
    answer: p => p.f0 * Math.sqrt(p.k) },

  { type: "frq", id: "O-speed-at-position", unit: "O", diff: "h", label: "m/s",
    gen: r => {
      const [A, x, y] = r.pick([[0.1, 0.06, 0.08], [0.05, 0.03, 0.04], [0.2, 0.12, 0.16], [0.25, 0.15, 0.2]]);
      const w = r.pick([5, 10, 20]), m = r.pick([0.25, 0.5, 1, 2]);
      return { A, x, y, w, m, k: m * w * w };
    },
    ok: p => dp(p.k, 2),
    text: p => `A ${n(p.m)} kg mass on a spring (k = ${n(p.k)} N/m) oscillates with amplitude ${f2(p.A)} m. What is its speed when it is ${f2(p.x)} m from the equilibrium position?`,
    answer: p => p.w * p.y },

  { type: "frq", id: "O-vertical-max-spring-force", unit: "O", diff: "h", label: "N",
    gen: r => ({ m: r.pick([0.5, 1, 2]), k: r.pick([50, 100, 200]), A: r.pick([0.02, 0.05, 0.1]) }),
    text: p => `A ${n(p.m)} kg mass hangs at rest from a vertical spring with k = ${p.k} N/m. It is pulled down an additional ${f2(p.A)} m and released. What is the maximum force the spring exerts on the mass? (g = 10 m/s²)`,
    answer: p => 10 * p.m + p.k * p.A },

  { type: "frq", id: "O-max-accel-from-speed", unit: "O", diff: "h", label: "m/s²",
    gen: r => ({ v: r.pick([1, 2, 3, 4]), A: r.pick([0.1, 0.2, 0.25, 0.5]) }),
    ok: p => dp(p.v * p.v / p.A, 2),
    text: p => `A mass in simple harmonic motion has an amplitude of ${f2(p.A)} m and a maximum speed of ${n(p.v)} m/s. What is its maximum acceleration?`,
    answer: p => p.v * p.v / p.A },

  { type: "frq", id: "O-solve-spring-constant-from-period", unit: "O", diff: "h", label: "N/m",
    gen: r => {
      const m = r.pick([0.5, 1, 2]), k = r.pick([50, 100, 200]);
      return { m, k, T: 6.28 * Math.sqrt(m / k) };
    },
    example: { m: 0.5, k: 50, T: 0.628 },
    text: p => `Rearrange T = 2π√(m/k) to find k for a ${n(p.m)} kg mass with period ${f3(p.T)} s (use π = 3.14).`,
    answer: p => 4 * 3.14 * 3.14 * p.m / (p.T * p.T) },

  { type: "frq", id: "O-contact-amplitude-frq", unit: "O", diff: "h", label: "m",
    gen: r => ({ m: r.pick([1, 2, 3, 4]), f: r.pick([1, 2, 3, 4]), g: 10 }),
    text: p => `A ${n(p.m)} kg block rests on a horizontal plate oscillating vertically in simple harmonic motion with a frequency of ${n(p.f)} Hz (use π² = 10). What is the maximum amplitude of oscillation before the block loses contact with the plate? (g = ${n(p.g)} m/s²)`,
    answer: p => p.g / (4 * 10 * p.f * p.f) },

  { type: "frq", id: "O-collision-into-spring-amp", unit: "O", diff: "h", label: "m",
    gen: r => ({ m1: r.pick([1, 2]), m2: r.pick([1, 2, 3]), v: r.pick([4, 6, 8]), k: r.pick([100, 200, 400]) }),
    ok: p => {
      const M = p.m1 + p.m2;
      const vf = p.m1 * p.v / M;
      return dp(vf * Math.sqrt(M / p.k), 3);
    },
    text: p => `A ${p.m1} kg clay ball moving at ${p.v} m/s collides with and sticks to a stationary ${p.m2} kg block attached to a horizontal spring (k = ${p.k} N/m) on a frictionless surface. What is the amplitude of the resulting oscillation?`,
    answer: p => {
      const M = p.m1 + p.m2;
      const vf = p.m1 * p.v / M;
      return vf * Math.sqrt(M / p.k);
    } },

  { type: "frq", id: "O-collision-spring-period", unit: "O", diff: "h", label: "s",
    gen: r => ({ m1: r.pick([1, 2]), m2: r.pick([1, 2, 3]), k: r.pick([100, 200, 400]) }),
    text: p => `A ${p.m1} kg block slides along a frictionless table and sticks to a stationary ${p.m2} kg block attached to a spring of constant k = ${p.k} N/m. What is the period of the combined system’s oscillation? (Use π = 3.14.)`,
    answer: p => 6.28 * Math.sqrt((p.m1 + p.m2) / p.k) },

  { type: "frq", id: "O-pendulum-max-speed-height", unit: "O", diff: "h", label: "m/s",
    gen: r => ({ T: r.pick([2, 4]), L: r.pick([0.8, 1.0, 1.25]), deg: 60 }),
    text: p => `A simple pendulum of length ${n(p.L)} m is released from rest at an angle of 60° from the vertical (cos 60° = 0.50, g = 10 m/s²). What is the bob’s maximum speed as it swings through the bottom?`,
    answer: p => Math.sqrt(10 * p.L),
    diagram: p => ({
      type: "pendulum",
      angleDegrees: p.deg,
      lengthLabel: `L = ${n(p.L)} m`,
      bottomLabel: "v_max = ?",
      description: `A ${n(p.L)} m simple pendulum released from rest 60 degrees from the vertical.`,
    }) },

  { type: "frq", id: "O-top-block-slip-amplitude", unit: "O", diff: "h", label: "m",
    gen: r => ({ mTop: 1, mBot: r.pick([2, 3, 4]), mu: r.pick([0.2, 0.25, 0.4, 0.5]), k: r.pick([100, 150, 200]) }),
    ok: p => dp(p.mu * 10 * (p.mTop + p.mBot) / p.k, 3),
    text: p => `A ${p.mTop} kg block rests on top of a ${p.mBot} kg block attached to a horizontal spring (k = ${p.k} N/m) on a frictionless floor. The coefficient of static friction between the two blocks is ${f2(p.mu)} (g = 10 m/s²). What is the maximum oscillation amplitude before the top block begins to slip?`,
    answer: p => p.mu * 10 * (p.mTop + p.mBot) / p.k },

  { type: "frq", id: "O-xt-graph-vmax", unit: "O", diff: "h", label: "m/s",
    gen: r => ({ A: r.pick([0.1, 0.2, 0.25]), T: r.pick([0.5, 1, 2]) }),
    text: p => `A glider’s position–time graph in simple harmonic motion has crests at +${f2(p.A)} m and troughs at −${f2(p.A)} m, repeating every ${n(p.T)} s. What is the glider’s maximum speed? (Use π = 3.14.)`,
    answer: p => 6.28 * p.A / p.T },

  { type: "frq", id: "O-two-springs-parallel-period", unit: "O", diff: "h", label: "s",
    gen: r => ({ m: r.pick([1, 2, 4]), k: r.pick([50, 100, 200]) }),
    text: p => `A ${p.m} kg block on a frictionless surface is attached to two parallel springs on one side, each with spring constant ${p.k} N/m. What is the period of oscillation? (Use π = 3.14.)`,
    answer: p => 6.28 * Math.sqrt(p.m / (2 * p.k)) },

  { type: "frq", id: "O-pendulum-elevator-up", unit: "O", diff: "h", label: "s",
    gen: r => ({ L: r.pick([1.2, 2.7]), a: 2 }),
    text: p => `A simple pendulum of length ${n(p.L)} m hangs inside an elevator accelerating upward at ${p.a} m/s² (g = 10 m/s², π = 3.14). What is its period of small oscillations inside the elevator?`,
    answer: p => 6.28 * Math.sqrt(p.L / (10 + p.a)) },

  { type: "frq", id: "O-pendulum-tension-bottom", unit: "O", diff: "h", label: "N",
    gen: r => ({ m: r.pick([0.5, 1, 2]), theta: 60 }),
    text: p => `A ${n(p.m)} kg simple pendulum bob is pulled aside to 60° from the vertical (cos 60° = 0.50, g = 10 m/s²) and released from rest. What is the tension in the string as the bob passes through the lowest point?`,
    answer: p => 20 * p.m },

  { type: "frq", id: "O-shm-cosine-value", unit: "O", diff: "h", label: "m",
    gen: r => ({ A: r.pick([0.08, 0.12, 0.16, 0.2]), T: r.pick([1.2, 2.4, 3.6]) }),
    text: p => `An oscillator follows x(t) = (${f2(p.A)} m) cos(2πt / ${n(p.T)} s). At t = ${n(p.T / 6)} s (cos 60° = 0.50), what is its position x?`,
    answer: p => p.A * 0.5 },

  { type: "frq", id: "O-potential-energy-at-x", unit: "O", diff: "h", label: "J",
    gen: r => ({ E: r.pick([16, 20, 24, 32]), f: r.pick([2, 4]) }),
    text: p => `A mass–spring oscillator has a total mechanical energy of ${p.E} J and amplitude A. When its displacement is x = A/${p.f}, how much kinetic energy does the oscillator have?`,
    answer: p => p.E * (1 - 1 / (p.f * p.f)) },

  { type: "frq", id: "O-vertical-spring-double-stretch", unit: "O", diff: "h", label: "s",
    gen: r => ({ T: r.pick([0.8, 1.0, 1.2, 1.5]) }),
    text: p => `A mass hangs from a vertical spring and oscillates with period ${n(p.T)} s. A second identical spring is joined end-to-end (in series) to double the spring’s total length, cutting the effective spring constant in half. Hanging the same mass from this doubled spring gives what new period?`,
    answer: p => p.T * Math.SQRT2 },
];
