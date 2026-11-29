"use strict";
const { n, n2, f1, f2, f3, int, rnd, isInt, dp, commas, pi, sci, sciExact, ORD, aan } = require("../template-engine");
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

  { type: "mc", id: "O-ke-at-half-amplitude", unit: "O", diff: "h",
    gen: r => ({ m: r.pick([0.1, 0.2, 0.25, 0.5]), k: r.pick([40, 80, 100, 200]), A: r.pick([0.05, 0.1, 0.2]) }),
    ok: p => dp(0.375 * p.k * p.A * p.A, 3), example: { m: 0.2, k: 80, A: 0.1 },
    text: p => `A ${f2(p.m)} kg mass on a spring with k = ${p.k} N/m oscillates with amplitude ${f2(p.A)} m. When its displacement is ${(p.A / 2).toFixed(3)} m, its kinetic energy is:`,
    answer: p => 0.375 * p.k * p.A * p.A,
    wrong: p => [0.125 * p.k * p.A * p.A, 0.5 * p.k * p.A * p.A, 0.25 * p.k * p.A * p.A], suffix: "J" },

  { type: "mc", id: "O-vertical-spring-period", unit: "O", diff: "h",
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

  { type: "frq", id: "O-max-acceleration", unit: "O", diff: "h", label: "m/s²",
    gen: r => ({ m: r.pick([0.25, 0.5, 1, 2]), k: r.pick([20, 25, 40, 50, 100]), A: r.pick([0.05, 0.1, 0.2, 0.25]) }),
    ok: p => dp(p.k * p.A / p.m, 2), example: { m: 0.5, k: 50, A: 0.2 },
    text: p => `A ${f2(p.m)} kg mass on a spring (k = ${p.k} N/m) oscillates with amplitude ${f2(p.A)} m. What is the magnitude of its maximum acceleration?`,
    answer: p => p.k * p.A / p.m },

  // ------------------------------------------------------------------ more free response
  { type: "frq", id: "O-period-from-frequency", unit: "O", diff: "e", label: "s",
    gen: r => ({ f: r.pick([20, 50, 100, 200, 250, 500]) }),
    text: p => `A speaker cone vibrates ${p.f} times each second. What is its period of vibration?`,
    answer: p => 1 / p.f },

  { type: "frq", id: "O-spring-constant-from-hang", unit: "O", diff: "h", label: "N/m",
    gen: r => ({ m: r.pick([0.5, 1, 2, 3]), x: r.pick([0.05, 0.1, 0.2, 0.25]) }),
    ok: p => dp(10 * p.m / p.x, 2),
    text: p => `A ${n(p.m)} kg mass hangs at rest from a vertical spring and stretches it ${f2(p.x)} m (g = 10 m/s²). What is the spring constant?`,
    answer: p => 10 * p.m / p.x },

  { type: "frq", id: "O-angular-frequency", unit: "O", diff: "e", label: "rad/s",
    gen: r => ({ w: r.pick([2, 4, 5, 10]), m: r.pick([0.25, 0.5, 1, 2]) }),
    text: p => `A ${n(p.m)} kg mass on a spring with k = ${n(p.m * p.w * p.w)} N/m oscillates horizontally. What is the angular frequency of the motion?`,
    answer: p => p.w },

  { type: "frq", id: "O-total-energy", unit: "O", diff: "h", label: "J",
    gen: r => ({ k: r.pick([20, 50, 100, 200]), A: r.pick([0.05, 0.1, 0.2, 0.3]) }),
    text: p => `A mass on a spring (k = ${p.k} N/m) oscillates with amplitude ${f2(p.A)} m. What is the total mechanical energy of the system?`,
    answer: p => 0.5 * p.k * p.A * p.A },

  { type: "frq", id: "O-mass-change-period", unit: "O", diff: "h", label: "s",
    gen: r => ({ T: r.pick([0.5, 1, 1.5, 2]), f: r.pick([4, 9]) }),
    text: p => `A mass on a spring oscillates with a period of ${n(p.T)} s. The mass is replaced by one ${p.f === 4 ? "four" : "nine"} times as heavy. What is the new period?`,
    answer: p => p.T * Math.sqrt(p.f) },

  { type: "frq", id: "O-pendulum-other-planet", unit: "O", diff: "h", label: "s",
    gen: r => ({ T: r.pick([1, 1.5, 2, 2.5, 3]), g2: r.pick([2.5, 40, 90]) }),
    text: p => `A pendulum has a period of ${n(p.T)} s on Earth (g = 10 m/s²). What is its period at a location where g = ${n(p.g2)} m/s²?`,
    answer: p => p.T * Math.sqrt(10 / p.g2) },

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

  { type: "frq", id: "O-u-tube-period", unit: "O", diff: "h", label: "s", replaces: 9,
    gen: r => ({ L: r.pick([0.4, 0.6, 0.8, 1, 1.2]), g: 10 }), example: { L: 0.8, g: 10 },
    text: p => `A U-tube of uniform cross-sectional area contains a liquid of total length ${n(p.L)} m. The liquid is displaced slightly from equilibrium so that one column rises while the other falls, and then released. Ignoring viscosity, what is the period of small oscillations? (g = ${n(p.g)} m/s², π = 3.14)`,
    answer: p => 6.28 * Math.sqrt(p.L / (2 * p.g)) },

  { type: "frq", id: "O-contact-amplitude-frq", unit: "O", diff: "h", label: "m", replaces: 23,
    gen: r => ({ m: r.pick([1, 2, 3, 4]), f: r.pick([1, 2, 3, 4]), g: 10 }), example: { m: 2, f: 2, g: 10 },
    text: p => `A ${n(p.m)} kg block rests on a horizontal plate oscillating vertically in simple harmonic motion with a frequency of ${n(p.f)} Hz (use π² = 10). What is the maximum amplitude of oscillation before the block loses contact with the plate? (g = ${n(p.g)} m/s²)`,
    answer: p => p.g / (4 * 10 * p.f * p.f) },

  { type: "frq", id: "O-spring-period-mass-frq", unit: "O", diff: "h", label: "s", replaces: 39,
    gen: r => ({ m: r.pick([1, 2, 3, 4]), k: r.pick([100, 150, 200, 250, 300]), pi: 3.14 }), example: { m: 2, k: 200, pi: 3.14 },
    text: p => `A ${n(p.m)} kg mass hangs on a spring with k = ${n(p.k)} N/m. What is the period of oscillation? (Use π = ${n(p.pi)}.)`,
    answer: p => 2 * p.pi * Math.sqrt(p.m / p.k) },

  { type: "frq", id: "O-max-speed-from-amplitude", unit: "O", diff: "h", label: "m/s", replaces: 40,
    gen: r => ({ m: r.pick([0.2, 0.4, 0.5, 1]), k: r.pick([40, 80, 100, 160, 200]), A: r.pick([0.05, 0.1, 0.2]) }),
    example: { m: 0.4, k: 160, A: 0.1 },
    text: p => `A ${f1(p.m)} kg mass on a spring (k = ${n(p.k)} N/m) oscillates with amplitude ${f1(p.A)} m. What is its maximum speed?`,
    answer: p => p.A * Math.sqrt(p.k / p.m) },

  { type: "frq", id: "O-spring-period-basic-frq", unit: "O", diff: "e", label: "s", replaces: 49,
    gen: r => ({ m: r.pick([0.5, 1, 1.5, 2]), k: r.pick([50, 100, 150, 200]), pi: 3.14 }), example: { m: 1, k: 100, pi: 3.14 },
    text: p => `A ${n(p.m)} kg mass is attached to a spring with spring constant ${n(p.k)} N/m. What is the period of oscillation? (Use π = ${n(p.pi)}.)`,
    answer: p => 2 * p.pi * Math.sqrt(p.m / p.k) },

  { type: "frq", id: "O-meter-stick-physical-pendulum-period", unit: "O", diff: "h", label: "s", replaces: 24,
    gen: r => ({ pivotCm: r.pick([10, 15, 20, 25, 30, 35, 40]) }),
    example: { pivotCm: 20 },
    text: p => `A uniform meter stick (length 1.0 m) is pivoted at the ${p.pivotCm} cm mark and swings as a physical pendulum with small oscillations (g = 10 m/s², π = 3.14). What is its period of oscillation?`,
    answer: p => {
      const d = Math.abs(0.5 - p.pivotCm / 100);
      return 6.28 * Math.sqrt((1 / 12 + d * d) / (10 * d));
    } },
];
