"use strict";
const { n, n2, f1, f2, f3, int, rnd, isInt, dp, commas, pi, sci, sciExact, ORD, aan } = require("../template-engine");

module.exports = [
  // ------------------------------------------------------------------ multiple choice
  { type: "mc", id: "W-wave-speed", unit: "W", diff: "e",
    gen: r => ({ f: r.pick([100, 150, 200, 220, 250, 300, 400, 440, 500]), lam: r.pick([0.5, 0.6, 0.75, 0.8, 1, 1.5, 2]) }),
    ok: p => isInt(p.f * p.lam) && p.f * p.lam <= 800, example: { f: 440, lam: 0.75 },
    text: p => `A sound wave has a frequency of ${p.f} Hz and a wavelength of ${n(p.lam)} m. Its speed is:`,
    answer: p => p.f * p.lam, wrong: p => [p.f / p.lam, 2 * p.f * p.lam, p.f + p.lam], fmt: int, suffix: "m/s" },

  { type: "mc", id: "W-sound-fastest", unit: "W", diff: "e",
    text: "Sound travels fastest in which of these media?",
    correct: "steel", wrong: ["water", "air", "a vacuum"] },

  { type: "mc", id: "W-transverse", unit: "W", diff: "e",
    text: "In a transverse wave, the particles of the medium move:",
    correct: "perpendicular to the direction the wave travels",
    wrong: ["parallel to the direction the wave travels", "along with the wave, carried to the far end", "not at all"] },

  { type: "mc", id: "W-string-harmonic", unit: "W", diff: "h",
    gen: r => ({ f0: r.pick([30, 40, 50, 60, 75, 100]), L: r.pick([0.4, 0.5, 0.6, 0.8, 1.0]), h: r.pick([3, 4, 5]) }), example: { f0: 50, L: 0.6, h: 3 },
    text: p => `A string of length ${f2(p.L)} m is fixed at both ends. Its fundamental frequency is ${p.f0} Hz. The frequency of its ${ORD[p.h]} harmonic is:`,
    answer: p => p.h * p.f0, wrong: p => [(p.h - 1) * p.f0, (p.h + 1) * p.f0, p.f0 / p.h], fmt: int, suffix: "Hz" },

  { type: "mc", id: "W-open-pipe", unit: "W", diff: "h",
    gen: r => ({ L: r.pick([0.25, 0.4, 0.5, 0.85, 1.0]) }), example: { L: 0.5 },
    text: p => `A pipe open at both ends is ${f2(p.L)} m long. If the speed of sound is 340 m/s, its fundamental frequency is:`,
    answer: p => 340 / (2 * p.L), wrong: p => [170 / (2 * p.L), 680 / (2 * p.L), 34 / (2 * p.L)], fmt: int, suffix: "Hz" },

  { type: "mc", id: "W-gauge-pressure", unit: "W", diff: "h",
    gen: r => ({ h: r.pick([5, 10, 15, 20, 30, 40]) }), example: { h: 10 },
    text: p => `The gauge pressure at a depth of ${p.h} m in water (ρ = 1000 kg/m³, g = 10 m/s²) is:`,
    correct: p => `${sci(1e4 * p.h)} Pa`, wrong: p => [`${sci(1e3 * p.h)} Pa`, `${sci(1e2 * p.h)} Pa`, `${sci(1e5 * p.h)} Pa`] },

  { type: "mc", id: "W-buoyant-force", unit: "W", diff: "h",
    gen: r => ({ V: r.pick([0.001, 0.002, 0.003, 0.005, 0.01]) }), example: { V: 0.002 },
    text: p => `A completely submerged object of volume ${p.V.toFixed(4)} m³ is in water (ρ = 1000 kg/m³, g = 10 m/s²). The buoyant force on it is:`,
    answer: p => 1e4 * p.V, wrong: p => [1e3 * p.V, 1e5 * p.V, 1e6 * p.V], suffix: "N" },

  { type: "mc", id: "W-beat-frequency", unit: "W", diff: "h",
    gen: r => ({ f0: r.pick([256, 264, 300, 440, 512]), d: r.pick([2, 3, 4, 5, 6, 8]) }), example: { f0: 256, d: 4 },
    text: p => `Two tuning forks sounded together have frequencies of ${p.f0} Hz and ${p.f0 + p.d} Hz. The beat frequency heard is:`,
    answer: p => p.d, wrong: p => [p.d / 2, p.f0 + p.d / 2, 2 * p.f0 + p.d], suffix: "Hz" },

  { type: "mc", id: "W-bernoulli", unit: "W", diff: "h",
    text: "An ideal fluid flows steadily through a horizontal pipe. Where the fluid moves faster, its pressure is:",
    correct: "lower", wrong: ["higher", "the same", "zero"] },

  // ------------------------------------------------------------------ free response
  { type: "frq", id: "W-wavelength", unit: "W", diff: "e", label: "m",
    gen: r => ({ v: r.pick([330, 340]), f: r.pick([85, 110, 165, 170, 220, 330, 340, 425]) }),
    ok: p => dp(p.v / p.f, 2) && p.v / p.f >= 0.5, example: { v: 340, f: 170 },
    text: p => `A sound wave in air has a frequency of ${p.f} Hz and travels at ${p.v} m/s. What is its wavelength?`,
    answer: p => p.v / p.f },

  { type: "frq", id: "W-wave-speed-frq", unit: "W", diff: "h", label: "m/s",
    gen: r => ({ lam: r.pick([1.5, 2, 2.5, 3, 4, 5]), T: r.pick([0.25, 0.5, 1, 2]) }), example: { lam: 3, T: 0.5 },
    text: p => `A wave has a wavelength of ${f1(p.lam)} m and a period of ${f2(p.T)} s. What is its speed?`,
    answer: p => p.lam / p.T },

  { type: "frq", id: "W-string-harmonic-frq", unit: "W", diff: "h", label: "Hz",
    gen: r => ({ L: r.pick([0.5, 0.6, 0.8, 1.0, 1.2, 1.5]), v: r.pick([30, 40, 45, 50, 60, 80]), h: r.pick([2, 3, 4]) }),
    ok: p => dp(p.h * p.v / (2 * p.L), 2), example: { L: 0.8, v: 40, h: 3 },
    text: p => `A ${f2(p.L)} m string is fixed at both ends, and waves travel on it at ${p.v} m/s. What is the frequency of its ${ORD[p.h]} harmonic?`,
    answer: p => p.h * p.v / (2 * p.L) },

  { type: "frq", id: "W-pool-pressure", unit: "W", diff: "h", label: "Pa",
    gen: r => ({ h: r.pick([2, 3, 4, 5, 6, 8, 10]) }), example: { h: 5 },
    text: p => `What is the gauge pressure at the bottom of a ${f1(p.h)} m deep pool? (ρ = 1000 kg/m³, g = 10 m/s²)`,
    answer: p => 1e4 * p.h },

  { type: "frq", id: "W-hydraulic-lift", unit: "W", diff: "h", label: "N",
    gen: r => ({ A1: r.pick([0.001, 0.002, 0.004, 0.005]), A2: r.pick([0.02, 0.04, 0.05, 0.1]), F2: r.pick([1000, 2000, 2500, 4000, 5000]) }),
    ok: p => dp(p.F2 * p.A1 / p.A2, 2) && p.F2 * p.A1 / p.A2 >= 10, example: { A1: 0.002, A2: 0.05, F2: 2500 },
    text: p => `A hydraulic lift has a small piston of area ${p.A1.toFixed(4)} m² and a large piston of area ${p.A2.toFixed(3)} m². What force must be applied to the small piston to support ${p.F2} N on the large piston?`,
    answer: p => p.F2 * p.A1 / p.A2 },

  // ------------------------------------------------------------------ more free response
  { type: "frq", id: "W-frequency-from-wavelength", unit: "W", diff: "e", label: "Hz",
    gen: r => ({ v: r.pick([330, 340]), lam: r.pick([0.4, 0.5, 0.6, 0.85, 1.1]) }),
    ok: p => dp(p.v / p.lam, 2),
    text: p => `A sound wave in air travels at ${p.v} m/s and has a wavelength of ${n(p.lam)} m. What is its frequency?`,
    answer: p => p.v / p.lam },

  { type: "frq", id: "W-pressure-from-force", unit: "W", diff: "e", label: "Pa",
    gen: r => ({ F: r.pick([100, 200, 500, 1000]), A: r.pick([0.01, 0.02, 0.05, 0.1]) }),
    text: p => `A ${p.F} N force is spread uniformly over an area of ${p.A.toFixed(2)} m². What is the pressure?`,
    answer: p => p.F / p.A },

  { type: "frq", id: "W-density", unit: "W", diff: "e", label: "kg/m³",
    gen: r => ({ m: r.pick([2, 4, 6, 8, 12]), V: r.pick([0.002, 0.004, 0.005, 0.01]) }),
    ok: p => dp(p.m / p.V, 1),
    text: p => `A block has a mass of ${p.m} kg and a volume of ${p.V.toFixed(3)} m³. What is its density?`,
    answer: p => p.m / p.V },

  { type: "frq", id: "W-floating-percent", unit: "W", diff: "h", label: "%",
    gen: r => ({ rho: r.pick([500, 600, 750, 800, 900]) }),
    text: p => `A uniform block of density ${p.rho} kg/m³ floats at rest in water (ρ = 1000 kg/m³). What percent of the block’s volume is below the water surface?`,
    answer: p => p.rho / 10 },

  { type: "frq", id: "W-apparent-weight", unit: "W", diff: "h", label: "N",
    gen: r => ({ m: r.pick([2, 3, 4, 5]), V: r.pick([0.0005, 0.001, 0.0015, 0.002]) }),
    text: p => `A ${p.m} kg object of volume ${p.V.toFixed(4)} m³ hangs from a string and is fully submerged in water (ρ = 1000 kg/m³, g = 10 m/s²). What is the tension in the string?`,
    answer: p => 10 * p.m - 1e4 * p.V },

  { type: "frq", id: "W-pipe-narrowing-speed", unit: "W", diff: "h", label: "m/s",
    gen: r => { const d2 = r.pick([2, 3, 4, 5]), k = r.pick([2, 3]); return { d2, k, d1: d2 * k, v1: r.pick([0.5, 1, 1.5, 2]) }; },
    text: p => `Water flows at ${n(p.v1)} m/s through a pipe of diameter ${p.d1} cm into a section of the same pipe that narrows to a diameter of ${p.d2} cm. What is the water’s speed in the narrow section?`,
    answer: p => p.v1 * p.k * p.k },

  { type: "frq", id: "W-closed-pipe-fundamental", unit: "W", diff: "h", label: "Hz",
    gen: r => ({ L: r.pick([0.17, 0.34, 0.425, 0.85]) }),
    text: p => `A pipe closed at one end is ${p.L.toFixed(3)} m long. If the speed of sound is 340 m/s, what is its fundamental frequency?`,
    answer: p => 340 / (4 * p.L) },

  { type: "frq", id: "W-oil-on-water-pressure", unit: "W", diff: "h", label: "Pa",
    gen: r => ({ rho1: r.pick([800, 900]), h1: r.pick([0.2, 0.5, 1]), h2: r.pick([1, 2, 3]) }),
    text: p => `A tank holds ${n(p.h2)} m of water (ρ = 1000 kg/m³) covered by a ${n(p.h1)} m layer of oil (ρ = ${p.rho1} kg/m³). What is the gauge pressure at the bottom of the tank? (g = 10 m/s²)`,
    answer: p => 10 * p.rho1 * p.h1 + 1e4 * p.h2 },

  { type: "frq", id: "W-hydraulic-distance", unit: "W", diff: "h", label: "cm",
    gen: r => ({ d1: r.pick([20, 40, 50]), ratio: r.pick([5, 10, 20, 25]) }),
    ok: p => dp(p.d1 / p.ratio, 2),
    text: p => `In a hydraulic lift, the large piston has ${p.ratio} times the area of the small piston. The small piston is pushed down ${p.d1} cm. How far does the large piston rise, in centimeters?`,
    answer: p => p.d1 / p.ratio },

  { type: "frq", id: "W-open-pipe-third-harmonic", unit: "W", diff: "h", label: "Hz",
    gen: r => ({ L: r.pick([0.5, 0.85, 1.0, 1.7]) }),
    text: p => `A pipe open at both ends is ${n(p.L)} m long (speed of sound 340 m/s). What is the frequency of its third harmonic?`,
    answer: p => 3 * 340 / (2 * p.L) },

  { type: "frq", id: "W-solve-string-length-from-frequency", unit: "W", diff: "h", label: "m",
    gen: r => {
      const L = r.pick([0.5, 0.75, 0.8, 1, 1.2, 1.5]), v = r.pick([30, 40, 50, 60]), harmonic = r.pick([2, 3, 4]);
      return { L, v, harmonic, f: harmonic * v / (2 * L) };
    },
    example: { L: 0.8, v: 40, harmonic: 3, f: 75 },
    text: p => `A string fixed at both ends has harmonic frequency fn = ${p.harmonic}v/(2L). Find L if the wave speed is ${p.v} m/s and the ${ORD[p.harmonic]} harmonic is ${n(p.f)} Hz.`,
    answer: p => p.harmonic * p.v / (2 * p.f) },
];
