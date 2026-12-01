"use strict";
const { n, n2, f1, f2, f3, int, rnd, isInt, dp, commas, pi, sci, sciExact, ORD, aan } = require("../template-engine");

module.exports = [
  // ------------------------------------------------------------------ replacements (2 MC + 2 FRQ)
  { type: "mc", id: "W-oil-density-floating", unit: "W", diff: "m", replaces: 35,
    gen: r => ({ subWater: r.pick([0.6, 0.7, 0.75, 0.8]), subOil: r.pick([0.8, 0.85, 0.9, 0.95]), rhoWater: 1000 }),
    ok: p => p.subWater < p.subOil, example: { subWater: 0.75, subOil: 0.9, rhoWater: 1000 },
    text: p => `A block of wood floats in water with ${(100 * p.subWater).toFixed(0)}% of its volume submerged. When placed in an unknown oil, ${(100 * p.subOil).toFixed(0)}% of its volume is submerged. What is the density of the oil? (ρ_water = ${n(p.rhoWater)} kg/m³)`,
    answer: p => p.rhoWater * p.subWater / p.subOil,
    wrong: p => [p.rhoWater * p.subWater * p.subOil, p.rhoWater * p.subOil / p.subWater, p.rhoWater * p.subWater],
    fmt: x => String(Math.round(x)), suffix: "kg/m³" },

  { type: "mc", id: "W-pipe-continuity-mc", unit: "W", diff: "m", replaces: 36,
    gen: r => ({ v1: r.pick([1, 2, 3, 4]), A1: r.pick([0.02, 0.03, 0.04, 0.06]), A2: r.pick([0.005, 0.01, 0.015]) }),
    ok: p => p.A1 > p.A2 && dp(p.v1 * p.A1 / p.A2, 2),
    example: { v1: 2, A1: 0.03, A2: 0.01 },
    text: p => `Water flows at ${n(p.v1)} m/s through a pipe section of area ${n2(p.A1)} m², then into a section of area ${n2(p.A2)} m². Its speed in the narrow section is:`,
    answer: p => p.v1 * p.A1 / p.A2,
    wrong: p => [p.v1 * p.A2 / p.A1, 2 * p.v1, p.v1 * (p.A1 / p.A2) ** 2], suffix: "m/s" },

  { type: "frq", id: "W-pipe-continuity-speed", unit: "W", diff: "m", replaces: 15, label: "m/s",
    gen: r => ({ v1: r.pick([1, 1.5, 2, 3, 4]), A1: r.pick([0.02, 0.03, 0.04, 0.05]), A2: r.pick([0.005, 0.01, 0.015, 0.02]) }),
    ok: p => p.A1 > p.A2,
    example: { v1: 2, A1: 0.03, A2: 0.01 },
    text: p => `Water flows at ${n(p.v1)} m/s through a pipe section of area ${n2(p.A1)} m², then into a section of area ${n2(p.A2)} m². What is its speed in the narrow section?`,
    answer: p => p.v1 * p.A1 / p.A2 },

  { type: "frq", id: "W-venturi-main-speed", unit: "W", diff: "h", replaces: 16, label: "m/s",
    gen: r => ({ d1: r.pick([8, 10, 12]), d2: r.pick([4, 5, 6]), rho: 1000, dp: r.pick([7500, 10000, 15000, 20000, 30000]) }),
    ok: p => p.d1 > p.d2, example: { d1: 10, d2: 5, rho: 1000, dp: 15000 },
    text: p => `A Venturi meter has a main pipe diameter of ${n(p.d1)} cm and a narrow throat diameter of ${n(p.d2)} cm. Water (ρ = ${n(p.rho)} kg/m³) flows steadily through the pipe, and a pressure gauge measures a pressure drop of ${n(p.dp)} Pa between the main pipe and the throat. What is the flow speed of the water in the main ${n(p.d1)} cm section?`,
    answer: p => Math.sqrt(2 * p.dp / (p.rho * ((p.d1 / p.d2) ** 4 - 1))) },

  // ------------------------------------------------------------------ 15 new multiple choice
  { type: "mc", id: "W-gauge-pressure", unit: "W", diff: "e",
    gen: r => ({ h: r.pick([5, 10, 15, 20, 30, 40]) }),
    text: p => `The gauge pressure at a depth of ${p.h} m in water (ρ = 1000 kg/m³, g = 10 m/s²) is:`,
    correct: p => `${sci(1e4 * p.h)} Pa`, wrong: p => [`${sci(1e3 * p.h)} Pa`, `${sci(1e2 * p.h)} Pa`, `${sci(1e5 * p.h)} Pa`],
    diagram: p => ({
      type: "fluid-depth",
      depth: p.h,
      description: `A point in water is ${p.h} meters below the surface; gauge pressure increases with depth.`,
    }) },

  { type: "mc", id: "W-buoyant-force", unit: "W", diff: "e",
    gen: r => ({ V: r.pick([0.001, 0.002, 0.003, 0.005, 0.01]) }),
    text: p => `A completely submerged object of volume ${p.V.toFixed(4)} m³ is in water (ρ = 1000 kg/m³, g = 10 m/s²). The buoyant force on it is:`,
    answer: p => 1e4 * p.V, wrong: p => [1e3 * p.V, 1e5 * p.V, 1e6 * p.V], suffix: "N" },

  { type: "mc", id: "W-density-cube-scale", unit: "W", diff: "e",
    gen: r => ({ k: r.pick([2, 3]) }),
    text: p => `Two solid cubes are made of the same uniform metal. Cube B has ${p.k} times the side length of Cube A. Compared with Cube A, Cube B’s density is:`,
    correct: "the same",
    wrong: p => [`${p.k} times as large`, `${p.k * p.k} times as large`, `${p.k ** 3} times as large`] },

  { type: "mc", id: "W-pressure-units-concept", unit: "W", diff: "e",
    text: "Which of the following is equivalent to the pascal (Pa)?",
    correct: "N/m²", wrong: ["N·m²", "kg/m³", "N/m"] },

  { type: "mc", id: "W-flow-pipe-width-speed", unit: "W", diff: "e",
    gen: r => ({ k: r.pick([2, 3]) }),
    text: p => `An incompressible ideal fluid flows steadily through a pipe whose cross-sectional area narrows to 1/${p.k} of its original area. The fluid’s speed in the narrow section:`,
    correct: p => (p.k === 2 ? "doubles" : "triples"),
    wrong: p => [`becomes 1/${p.k} as large`, `increases by a factor of ${p.k * p.k}`, "stays the same"] },

  { type: "mc", id: "W-container-shape-pressure", unit: "W", diff: "m",
    text: "Three differently shaped open containers (wide cylinder, narrow cylinder, and flared cone) are filled with water to the exact same vertical depth h. At the bottom of the containers, the water pressure is:",
    correct: "the same in all three containers",
    wrong: [
      "greatest in the wide cylinder",
      "greatest in the flared cone",
      "greatest in the narrow cylinder",
    ] },

  { type: "mc", id: "W-floating-block-weight-equals-fb", unit: "W", diff: "m",
    gen: r => ({ m: r.pick([3, 4, 6, 8]) }),
    text: p => `A ${p.m} kg wooden block floats motionless at the surface of a calm lake (g = 10 m/s²). The magnitude of the buoyant force on the block is:`,
    answer: p => 10 * p.m,
    wrong: p => [p.m, 5 * p.m, 20 * p.m], suffix: "N" },

  { type: "mc", id: "W-buoyant-depth-independence", unit: "W", diff: "m",
    text: "An incompressible solid metal block is completely submerged in water at a depth of 2 m and then lowered to a depth of 10 m. As its depth increases, the buoyant force on the block:",
    correct: "remains constant",
    wrong: ["increases by a factor of 5", "decreases slightly", "increases linearly with depth"] },

  { type: "mc", id: "W-density-from-mass-vol-mc", unit: "W", diff: "m",
    gen: r => ({ m: r.pick([2.7, 5.4, 7.8, 8.9]), V: r.pick([1, 2]) }),
    text: p => `A solid metal sample has mass ${n(p.m * p.V)} kg and volume ${(0.001 * p.V).toFixed(3)} m³. Its density is:`,
    answer: p => p.m * 1000,
    wrong: p => [p.m * 100, p.m * 10000, p.m], fmt: int, suffix: "kg/m³" },

  { type: "mc", id: "W-pressure-depth-graph-slope", unit: "W", diff: "m",
    gen: r => ({ rho: r.pick([800, 1000, 1200]) }),
    text: p => `A graph of absolute fluid pressure P versus depth h below the surface of an unknown liquid has a vertical-axis intercept of 100 kPa and a slope of ${commas(10 * p.rho)} Pa/m (g = 10 m/s²). What is the density of the liquid?`,
    answer: p => p.rho,
    wrong: p => [10 * p.rho, p.rho / 10, p.rho * 2], fmt: int, suffix: "kg/m³" },

  { type: "mc", id: "W-bernoulli-pipe-rise-mc", unit: "W", diff: "h",
    text: "An ideal incompressible fluid flows upward through a pipe of constant diameter. As the fluid moves to a higher elevation in the pipe, its speed and pressure behave such that:",
    correct: "its speed stays constant and its pressure decreases",
    wrong: [
      "both its speed and its pressure stay constant",
      "its speed decreases and its pressure increases",
      "its speed increases and its pressure decreases",
    ] },

  { type: "mc", id: "W-ice-cube-melting-water-level", unit: "W", diff: "h",
    text: "A pure ice cube floats in a glass of pure freshwater filled partway up. When the ice cube melts completely (ignore evaporation and temperature-density shifts), the water level in the glass:",
    correct: "stays at the exact same height",
    wrong: [
      "rises because ice expands when it melts",
      "drops because ice floats above the surface",
      "rises or drops depending on the size of the ice cube",
    ] },

  { type: "mc", id: "W-pipe-diameter-ratio-speed", unit: "W", diff: "h",
    gen: r => ({ k: r.pick([2, 3]), v1: r.pick([1, 2, 3]) }),
    text: p => `Water flows at ${p.v1} m/s through a circular pipe of diameter D, then enters a narrower circular pipe of diameter D/${p.k}. Its speed in the narrower pipe is:`,
    answer: p => p.v1 * p.k * p.k,
    wrong: p => [p.v1 * p.k, p.v1 / (p.k * p.k), p.v1 / p.k], suffix: "m/s" },

  { type: "mc", id: "W-submerged-scale-weight-compare", unit: "W", diff: "h",
    gen: r => ({ m: r.pick([4, 6, 8]), rhoObj: r.pick([2000, 4000]) }),
    text: p => `A ${p.m} kg solid object of density ${p.rhoObj} kg/m³ hangs from a spring scale and is fully submerged in water (ρ = 1000 kg/m³, g = 10 m/s²). Compared with its weight in air, the spring scale reading while submerged is:`,
    correct: p => `${n(10 * p.m * (1 - 1000 / p.rhoObj))} N`,
    wrong: p => [`${n(10 * p.m)} N`, `${n(10 * p.m * (1000 / p.rhoObj))} N`, `${n(10 * p.m * (1 + 1000 / p.rhoObj))} N`] },

  { type: "mc", id: "W-hydraulic-work-energy-mc", unit: "W", diff: "h",
    gen: r => ({ ratio: r.pick([4, 5, 10]) }),
    text: p => `In an ideal frictionless hydraulic press, the large piston has ${p.ratio} times the area of the small piston. When you push the small piston down a distance d with force F, the large piston rises a distance d/${p.ratio} while exerting an upward force of ${p.ratio}F. Neglecting gravity on the pistons, the work done by the large piston compared with your work is:`,
    correct: "equal",
    wrong: p => [`${p.ratio} times as large`, `1/${p.ratio} as large`, `${p.ratio * p.ratio} times as large`] },

  // ------------------------------------------------------------------ 35 new free response
  { type: "frq", id: "W-pressure-from-force", unit: "W", diff: "e", label: "Pa",
    gen: r => ({ F: r.pick([100, 200, 500, 1000]), A: r.pick([0.01, 0.02, 0.05, 0.1]) }),
    text: p => `A ${p.F} N force is spread uniformly over an area of ${p.A.toFixed(2)} m². What is the pressure?`,
    answer: p => p.F / p.A },

  { type: "frq", id: "W-density", unit: "W", diff: "e", label: "kg/m³",
    gen: r => ({ m: r.pick([2, 4, 6, 8, 12]), V: r.pick([0.002, 0.004, 0.005, 0.01]) }),
    ok: p => dp(p.m / p.V, 1),
    text: p => `A block has a mass of ${p.m} kg and a volume of ${p.V.toFixed(3)} m³. What is its density?`,
    answer: p => p.m / p.V },

  { type: "frq", id: "W-pool-pressure", unit: "W", diff: "e", label: "Pa",
    gen: r => ({ h: r.pick([2, 3, 4, 5, 6, 8, 10]) }),
    text: p => `What is the gauge pressure at the bottom of a ${f1(p.h)} m deep pool? (ρ = 1000 kg/m³, g = 10 m/s²)`,
    answer: p => 1e4 * p.h },

  { type: "frq", id: "W-submerged-buoyant-frq", unit: "W", diff: "e", label: "N",
    gen: r => ({ V: r.pick([0.002, 0.004, 0.005, 0.01, 0.02]) }),
    text: p => `A rock of volume ${p.V.toFixed(3)} m³ rests completely underwater (ρ = 1000 kg/m³, g = 10 m/s²). What is the buoyant force on the rock?`,
    answer: p => 1e4 * p.V },

  { type: "frq", id: "W-mass-from-density", unit: "W", diff: "e", label: "kg",
    gen: r => ({ rho: r.pick([800, 1000, 2000, 2700]), V: r.pick([0.01, 0.02, 0.05, 0.1]) }),
    text: p => `A container holds ${p.V.toFixed(2)} m³ of a fluid with density ${p.rho} kg/m³. What is the mass of the fluid?`,
    answer: p => p.rho * p.V },

  { type: "frq", id: "W-force-from-pressure", unit: "W", diff: "e", label: "N",
    gen: r => ({ P: r.pick([2000, 4000, 5000, 10000]), A: r.pick([0.05, 0.1, 0.2, 0.25]) }),
    text: p => `A uniform pressure of ${p.P} Pa acts perpendicularly against a flat hatch of area ${f2(p.A)} m². What total force does it exert on the hatch?`,
    answer: p => p.P * p.A },

  { type: "frq", id: "W-continuity-area-simple", unit: "W", diff: "e", label: "m/s",
    gen: r => ({ A1: r.pick([0.04, 0.06, 0.08]), v1: r.pick([1.5, 2, 3]), A2: r.pick([0.01, 0.02]) }),
    ok: p => p.A1 > p.A2 && dp(p.v1 * p.A1 / p.A2, 2),
    text: p => `Water flows at ${n(p.v1)} m/s in a hose of cross-sectional area ${f2(p.A1)} m² and exits through a nozzle of area ${f2(p.A2)} m². What is the exit speed?`,
    answer: p => p.v1 * p.A1 / p.A2 },

  { type: "frq", id: "W-hydraulic-lift", unit: "W", diff: "m", label: "N",
    gen: r => ({ A1: r.pick([0.001, 0.002, 0.004, 0.005]), A2: r.pick([0.02, 0.04, 0.05, 0.1]), F2: r.pick([1000, 2000, 2500, 4000, 5000]) }),
    ok: p => dp(p.F2 * p.A1 / p.A2, 2) && p.F2 * p.A1 / p.A2 >= 10,
    text: p => `A hydraulic lift has a small piston of area ${p.A1.toFixed(4)} m² and a large piston of area ${p.A2.toFixed(3)} m². What force must be applied to the small piston to support ${p.F2} N on the large piston?`,
    answer: p => p.F2 * p.A1 / p.A2 },

  { type: "frq", id: "W-floating-percent", unit: "W", diff: "m", label: "%",
    gen: r => ({ rho: r.pick([500, 600, 750, 800, 900]) }),
    text: p => `A uniform block of density ${p.rho} kg/m³ floats at rest in water (ρ = 1000 kg/m³). What percent of the block’s volume is below the water surface?`,
    answer: p => p.rho / 10 },

  { type: "frq", id: "W-apparent-weight", unit: "W", diff: "m", label: "N",
    gen: r => ({ m: r.pick([2, 3, 4, 5]), V: r.pick([0.0005, 0.001, 0.0015, 0.002]) }),
    text: p => `A ${p.m} kg object of volume ${p.V.toFixed(4)} m³ hangs from a string and is fully submerged in water (ρ = 1000 kg/m³, g = 10 m/s²). What is the tension in the string?`,
    answer: p => 10 * p.m - 1e4 * p.V },

  { type: "frq", id: "W-pipe-narrowing-speed", unit: "W", diff: "m", label: "m/s",
    gen: r => { const d2 = r.pick([2, 3, 4, 5]), k = r.pick([2, 3]); return { d2, k, d1: d2 * k, v1: r.pick([0.5, 1, 1.5, 2]) }; },
    text: p => `Water flows at ${n(p.v1)} m/s through a pipe of diameter ${p.d1} cm into a section of the same pipe that narrows to a diameter of ${p.d2} cm. What is the water’s speed in the narrow section?`,
    answer: p => p.v1 * p.k * p.k },

  { type: "frq", id: "W-absolute-pressure-kpa", unit: "W", diff: "m", label: "kPa",
    gen: r => ({ P0: 100, h: r.pick([3, 5, 8, 12, 15]) }),
    text: p => `At the surface of a freshwater lake (ρ = 1000 kg/m³), atmospheric pressure is 100 kPa. What is the absolute pressure, in kPa, at a depth of ${p.h} m below the surface? (g = 10 m/s²)`,
    answer: p => p.P0 + 10 * p.h },

  { type: "frq", id: "W-volume-flow-rate", unit: "W", diff: "m", label: "m/s",
    gen: r => ({ V: r.pick([0.06, 0.12, 0.18, 0.24]), t: r.pick([2, 3, 4, 6]), A: r.pick([0.005, 0.01, 0.02]) }),
    ok: p => dp(p.V / (p.t * p.A), 2),
    text: p => `Water fills a ${n(p.V)} m³ tank uniformly in ${p.t} s from a hose whose nozzle cross-sectional area is ${f3(p.A)} m². What is the speed of the water leaving the nozzle?`,
    answer: p => p.V / (p.t * p.A) },

  { type: "frq", id: "W-torricelli-efflux-speed", unit: "W", diff: "m", label: "m/s",
    gen: r => ({ h: r.pick([0.8, 1.8, 3.2, 5, 7.2]) }),
    text: p => `A wide open tank holds water to a depth of ${n(p.h)} m above a small hole in its side (g = 10 m/s²). At what speed does water exit the hole?`,
    answer: p => Math.sqrt(20 * p.h) },

  { type: "frq", id: "W-bernoulli-horiz-dp", unit: "W", diff: "m", label: "kPa",
    gen: r => ({ v1: r.pick([2, 4]), v2: r.pick([6, 8, 10]) }),
    ok: p => p.v2 > p.v1 && dp(0.5 * (p.v2 * p.v2 - p.v1 * p.v1), 2),
    text: p => `Water (ρ = 1000 kg/m³) flows steadily through a horizontal pipe that narrows from a wide section at ${p.v1} m/s to a throat at ${p.v2} m/s. What is the pressure drop (P₁ − P₂) in kPa?`,
    answer: p => 0.5 * (p.v2 * p.v2 - p.v1 * p.v1) },

  { type: "frq", id: "W-hydraulic-large-force", unit: "W", diff: "m", label: "N",
    gen: r => ({ F1: r.pick([20, 30, 40, 50]), d1: r.pick([2, 3]), d2: r.pick([8, 9, 12, 15]) }),
    ok: p => dp(p.F1 * (p.d2 / p.d1) ** 2, 1),
    text: p => `A hydraulic press has circular pistons of diameters ${p.d1} cm and ${p.d2} cm. Pushing down on the ${p.d1} cm piston with ${p.F1} N supports what weight on the ${p.d2} cm piston?`,
    answer: p => p.F1 * (p.d2 / p.d1) ** 2 },

  { type: "frq", id: "W-displaced-water-mass", unit: "W", diff: "m", label: "m³",
    gen: r => ({ mBoat: r.pick([200, 300, 500, 800]), mCargo: r.pick([100, 200, 400]) }),
    text: p => `A ${p.mBoat} kg boat carrying ${p.mCargo} kg of gear floats at rest in freshwater (ρ = 1000 kg/m³). What total volume of water does the boat displace?`,
    answer: p => (p.mBoat + p.mCargo) / 1000 },

  { type: "frq", id: "W-solve-depth-from-efflux-speed", unit: "W", diff: "h", label: "m",
    gen: r => { const v = r.pick([4, 6, 8, 10, 12]); return { v, h: v * v / 20 }; },
    example: { v: 6, h: 1.8 },
    text: p => `Using Torricelli’s speed equation v = √(2gh) with g = 10 m/s², find the water depth h above a small side hole if water shoots out at ${p.v} m/s.`,
    answer: p => p.v * p.v / 20 },

  { type: "frq", id: "W-oil-on-water-pressure", unit: "W", diff: "h", label: "Pa",
    gen: r => ({ rho1: r.pick([800, 900]), h1: r.pick([0.2, 0.5, 1]), h2: r.pick([1, 2, 3]) }),
    text: p => `A tank holds ${n(p.h2)} m of water (ρ = 1000 kg/m³) covered by a ${n(p.h1)} m layer of oil (ρ = ${p.rho1} kg/m³). What is the gauge pressure at the bottom of the tank? (g = 10 m/s²)`,
    answer: p => 10 * p.rho1 * p.h1 + 1e4 * p.h2 },

  { type: "frq", id: "W-hydraulic-distance", unit: "W", diff: "h", label: "cm",
    gen: r => ({ d1: r.pick([20, 40, 50]), ratio: r.pick([5, 10, 20, 25]) }),
    ok: p => dp(p.d1 / p.ratio, 2),
    text: p => `In a hydraulic lift, the large piston has ${p.ratio} times the area of the small piston. The small piston is pushed down ${p.d1} cm. How far does the large piston rise, in centimeters?`,
    answer: p => p.d1 / p.ratio },

  { type: "frq", id: "W-mercury-rise", unit: "W", diff: "h", label: "cm",
    gen: r => ({ rhoHg: 13600, rhoWater: 1000, h: r.pick([0.136, 0.272, 0.408, 0.544]) }),
    text: p => `A U-tube open at both ends contains mercury (ρ = ${n(p.rhoHg)} kg/m³). Water (ρ = ${n(p.rhoWater)} kg/m³) is poured into the right arm until the water column is ${n2(p.h * 100)} cm high. How much does the mercury level rise in the left arm from its initial equilibrium position?`,
    answer: p => 100 * p.rhoWater * p.h / (2 * p.rhoHg) },

  { type: "frq", id: "W-wood-oil-water-interface", unit: "W", diff: "h", label: "%",
    gen: r => ({ rhoWood: r.pick([700, 750, 800, 850]), rhoOil: 600, rhoWater: 1000 }),
    text: p => `A block of wood of density ${p.rhoWood} kg/m³ floats at the interface between a top layer of oil (ρ = ${p.rhoOil} kg/m³) and a bottom layer of water (ρ = ${p.rhoWater} kg/m³), completely covered by the two liquids. What percent of the block’s volume is in the water?`,
    answer: p => 100 * (p.rhoWood - p.rhoOil) / (p.rhoWater - p.rhoOil) },

  { type: "frq", id: "W-crown-unknown-density", unit: "W", diff: "h", label: "kg/m³",
    gen: r => ({ mAir: r.pick([2, 3, 4, 6]), sg: r.pick([2.5, 4, 5, 8, 10]) }),
    ok: p => dp(10 * p.mAir * (1 - 1 / p.sg), 1),
    text: p => `A metal statue weighs ${10 * p.mAir} N in air, and when suspended fully submerged in water (ρ = 1000 kg/m³, g = 10 m/s²), the supporting scale reads ${n(10 * p.mAir * (1 - 1 / p.sg))} N. What is the statue’s density?`,
    answer: p => 1000 * p.sg },

  { type: "frq", id: "W-raft-max-cargo", unit: "W", diff: "h", label: "kg",
    gen: r => ({ V: r.pick([1.5, 2, 2.5, 3]), rhoWood: r.pick([600, 700, 800]) }),
    text: p => `A wooden raft of volume ${n(p.V)} m³ and density ${p.rhoWood} kg/m³ floats on a freshwater lake (ρ = 1000 kg/m³). How much extra cargo mass can be piled onto the raft before its top surface is flush with the water?`,
    answer: p => (1000 - p.rhoWood) * p.V },

  { type: "frq", id: "W-torricelli-jet-range", unit: "W", diff: "h", label: "m",
    gen: r => ({ H: r.pick([1.25, 2, 2.5]), h: r.pick([0.2, 0.8, 1.25]) }),
    ok: p => p.H > p.h + 0.3 && dp(2 * Math.sqrt(p.h * (p.H - p.h)), 2),
    text: p => `A large open water tank resting on the floor is filled to depth H = ${n(p.H)} m. A small hole is punched in the side at depth h = ${n(p.h)} m below the water surface. How far horizontally from the base of the tank does the horizontal water jet hit the floor?`,
    answer: p => 2 * Math.sqrt(p.h * (p.H - p.h)) },

  { type: "frq", id: "W-bernoulli-uphill-pipe", unit: "W", diff: "h", label: "kPa",
    gen: r => ({ P1: r.pick([150, 180, 200]), v1: 2, v2: r.pick([4, 6]), dh: r.pick([2, 3, 4]) }),
    ok: p => p.P1 - 10 * p.dh - 0.5 * (p.v2 * p.v2 - p.v1 * p.v1) > 20,
    text: p => `Water (ρ = 1000 kg/m³, g = 10 m/s²) enters a lower pipe at ${p.v1} m/s and pressure ${p.P1} kPa, then flows upward through a rise of ${p.dh} m to a narrower pipe where its speed is ${p.v2} m/s. What is the water pressure in the upper pipe, in kPa?`,
    answer: p => p.P1 - 10 * p.dh - 0.5 * (p.v2 * p.v2 - p.v1 * p.v1) },

  { type: "frq", id: "W-submerged-spring-compression", unit: "W", diff: "h", label: "N",
    gen: r => ({ rhoWood: r.pick([400, 600, 750]), V: r.pick([0.002, 0.004, 0.005]) }),
    text: p => `A block of wood (ρ = ${p.rhoWood} kg/m³, volume ${p.V.toFixed(3)} m³) is held completely submerged beneath water (ρ = 1000 kg/m³, g = 10 m/s²) by a vertical string tied to the bottom of the pool. What is the tension in the string?`,
    answer: p => (1000 - p.rhoWood) * p.V * 10 },

  { type: "frq", id: "W-siphon-speed", unit: "W", diff: "h", label: "m/s",
    gen: r => ({ h: r.pick([0.45, 0.8, 1.25, 1.8, 3.2]) }),
    text: p => `A narrow siphon tube drains water from a wide open reservoir whose surface is ${n(p.h)} m vertically above the siphon’s open outlet (g = 10 m/s²). Assuming steady ideal flow, at what speed does water exit the siphon outlet?`,
    answer: p => Math.sqrt(20 * p.h) },

  { type: "frq", id: "W-u-tube-unknown-liquid", unit: "W", diff: "h", label: "kg/m³",
    gen: r => ({ hw: r.pick([12, 16, 18, 20]), hoil: r.pick([15, 20, 24, 25]) }),
    ok: p => p.hoil > p.hw && dp(1000 * p.hw / p.hoil, 1),
    text: p => `An open U-tube holds water (ρ = 1000 kg/m³) in the bottom, and an unknown immiscible oil is poured into the right arm. Above their interface level, the water column is ${p.hw} cm tall and the oil column is ${p.hoil} cm tall. What is the density of the oil?`,
    answer: p => 1000 * p.hw / p.hoil },

  { type: "frq", id: "W-submarine-hatch-force", unit: "W", diff: "h", label: "kN",
    gen: r => ({ h: r.pick([20, 30, 40, 50]), A: r.pick([0.2, 0.25, 0.4, 0.5]) }),
    text: p => `A submarine’s circular escape hatch of area ${f2(p.A)} m² has air inside at atmospheric pressure P₀, while outside seawater (ρ = 1000 kg/m³, g = 10 m/s²) is at depth ${p.h} m. What net inward force, in kilonewtons, does the water pressure exert on the hatch?`,
    answer: p => 1e4 * p.h * p.A / 1000 },

  { type: "frq", id: "W-dam-avg-force", unit: "W", diff: "h", label: "kN",
    gen: r => ({ H: r.pick([4, 6, 8, 10]), W: r.pick([5, 10, 12]) }),
    text: p => `Freshwater (ρ = 1000 kg/m³, g = 10 m/s²) stands ${p.H} m deep against a vertical rectangular dam wall of width ${p.W} m. Using the average gauge pressure ½ρgH, what total horizontal water force, in kilonewtons, pushes on the wall?`,
    answer: p => 0.5 * 1000 * 10 * p.H * (p.H * p.W) / 1000 },

  { type: "frq", id: "W-hollow-sphere-density", unit: "W", diff: "h", label: "kg/m³",
    gen: r => ({ rhoMetal: 8000, cavityFrac: r.pick([0.5, 0.75, 0.8]) }),
    text: p => `A sealed metal sphere made of steel (ρ = ${p.rhoMetal} kg/m³) has a hollow evacuated cavity inside occupying ${(100 * p.cavityFrac).toFixed(0)}% of the sphere’s outer volume. What is the sphere’s average density?`,
    answer: p => p.rhoMetal * (1 - p.cavityFrac) },

  { type: "frq", id: "W-bernoulli-speed-from-dp", unit: "W", diff: "h", label: "m/s",
    gen: r => ({ v1: r.pick([2, 3]), v2: r.pick([6, 8, 10]) }),
    ok: p => p.v2 > p.v1,
    text: p => `Water (ρ = 1000 kg/m³) flows steadily through a horizontal pipe from a wide region at ${p.v1} m/s into a narrower throat where the pressure is ${n(0.5 * 1000 * (p.v2 * p.v2 - p.v1 * p.v1))} Pa lower. What is the water’s speed in the throat?`,
    answer: p => p.v2 },

  { type: "frq", id: "W-alloy-average-density", unit: "W", diff: "h", label: "kg/m³",
    gen: r => ({ m1: r.pick([2, 4]), rho1: 2000, m2: r.pick([4, 8]), rho2: 4000 }),
    ok: p => dp((p.m1 + p.m2) / (p.m1 / p.rho1 + p.m2 / p.rho2), 1),
    text: p => `A composite block is forged by joining ${p.m1} kg of Metal A (density ${p.rho1} kg/m³) with ${p.m2} kg of Metal B (density ${p.rho2} kg/m³) with no change in total volume. What is the average density of the composite block?`,
    answer: p => (p.m1 + p.m2) / (p.m1 / p.rho1 + p.m2 / p.rho2) },

  { type: "frq", id: "W-barge-sink-draft", unit: "W", diff: "h", label: "m",
    gen: r => ({ A: r.pick([10, 20, 25, 40]), m: r.pick([2000, 4000, 5000]) }),
    ok: p => dp(p.m / (1000 * p.A), 3),
    text: p => `A flat-bottomed rectangular barge of horizontal cross-sectional area ${p.A} m² floats in freshwater (ρ = 1000 kg/m³). When a ${p.m} kg truck drives onto the barge, how many meters deeper does the barge sink into the water?`,
    answer: p => p.m / (1000 * p.A) },
];
