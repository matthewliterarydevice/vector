"use strict";
const { n, n2, f1, f2, f3, int, rnd, isInt, dp, commas, pi, sci, sciExact, ORD, aan } = require("../template-engine");
const HALF = { 2: "cut in half", 3: "reduced to one-third of its original value", 4: "reduced to one-quarter of its original value" };
const FALL = { 2: "is cut in half", 3: "is reduced to one-third", 4: "is reduced to one-quarter" };
const RISE = { 2: "doubles", 3: "triples", 4: "quadruples" };

module.exports = [
  // ------------------------------------------------------------------ replacements (2 MC + 2 FRQ)
  { type: "mc", id: "L-rotational-ke-mc", unit: "L", diff: "e", replaces: 27,
    gen: r => ({ I: r.pick([1, 2, 4, 6]), w: r.pick([3, 4, 5, 6, 8]) }),
    example: { I: 2, w: 5 },
    text: p => `A flywheel with a moment of inertia of ${n(p.I)} kg·m² spins at ${p.w} rad/s. Its rotational kinetic energy is:`,
    answer: p => 0.5 * p.I * p.w * p.w,
    wrong: p => [p.I * p.w, p.I * p.w * p.w, 0.5 * p.I * p.w], suffix: "J" },

  { type: "mc", id: "L-disks-merge-mc", unit: "L", diff: "m", replaces: 28,
    gen: r => ({ I1: r.pick([1, 2, 3, 4]), w1: r.pick([4, 6, 8, 12]), I2: r.pick([1, 2, 3, 4]) }),
    ok: p => isInt(p.I1 * p.w1 / (p.I1 + p.I2)) && p.I1 !== p.I2,
    example: { I1: 2, w1: 6, I2: 1 },
    text: p => `A disk of rotational inertia ${p.I1} kg·m² spins at ${p.w1} rad/s and drops coaxially onto a stationary ${p.I2} kg·m² disk so they spin together. Their final angular speed is:`,
    answer: p => p.I1 * p.w1 / (p.I1 + p.I2),
    wrong: p => [p.w1 / 2, p.I2 * p.w1 / (p.I1 + p.I2), p.w1], suffix: "rad/s" },

  { type: "frq", id: "L-rolling-cylinder-static-friction", unit: "L", diff: "h", replaces: 11, label: "N",
    gen: r => ({ M: r.pick([2, 3, 4, 5, 6, 8]), R: r.pick([0.25, 0.5, 0.75, 1]), theta: 30, g: 10 }),
    example: { M: 4, R: 0.5, theta: 30, g: 10 },
    text: p => `A solid cylinder of mass ${n(p.M)} kg and radius ${n(p.R)} m rolls without slipping down a ${p.theta}° incline (I = ½MR², g = ${n(p.g)} m/s²). What is the magnitude of the static friction force acting on the cylinder?`,
    answer: p => p.M * p.g * Math.sin(p.theta * Math.PI / 180) / 3 },

  { type: "frq", id: "L-rod-end-impact-angular-speed", unit: "L", diff: "h", replaces: 12, label: "rad/s",
    gen: r => ({ M: r.pick([2, 4, 6, 8]), L: r.pick([0.5, 1, 1.5, 2]), m: r.pick([0.5, 1, 2]), v: r.pick([4, 8, 10, 12]) }),
    example: { M: 6, L: 1, m: 1, v: 12 },
    text: p => `A uniform rod of mass ${n(p.M)} kg and length ${n(p.L)} m lies at rest on a frictionless horizontal table (I_cm = ML²/12). A ${n(p.m)} kg putty ball moving at ${n(p.v)} m/s perpendicular to the rod strikes and sticks to one end of the rod. What is the angular speed of the combined system immediately after the collision?`,
    answer: p => {
      const Icm = p.M * p.L * p.L / 12 + p.M * p.m * p.L * p.L / (4 * (p.M + p.m));
      const angularMomentumCm = p.M * p.m * p.L * p.v / (2 * (p.M + p.m));
      return angularMomentumCm / Icm;
    } },

  // ------------------------------------------------------------------ 15 new multiple choice
  { type: "mc", id: "L-angular-momentum-units", unit: "L", diff: "e",
    text: "Which of the following is an SI unit of angular momentum?",
    correct: "kg·m²/s", wrong: ["kg·m/s", "N·m/s", "kg·m²/s²"] },

  { type: "mc", id: "L-rotational-ke-scaling", unit: "L", diff: "e",
    gen: r => ({ k: r.pick([2, 3]) }),
    text: p => `A flywheel’s angular speed ${p.k === 2 ? "doubles" : "triples"} while its rotational inertia stays constant. Its rotational kinetic energy:`,
    correct: p => ({ 2: "quadruples", 3: "increases by a factor of 9" })[p.k],
    wrong: p => ({ 2: ["doubles", "is cut in half", "stays the same"], 3: ["triples", "increases by a factor of 6", "stays the same"] })[p.k] },

  { type: "mc", id: "L-no-slip-rolling-fraction", unit: "L", diff: "e",
    text: "A thin hoop (I = MR²) rolls without slipping along a horizontal floor. What fraction of its total kinetic energy is rotational?",
    correct: "1/2", wrong: ["1/3", "1/4", "2/3"] },

  { type: "mc", id: "L-angular-impulse-meaning", unit: "L", diff: "e",
    text: "The area between a net torque–time (τ–t) graph and the time axis represents the object’s change in:",
    correct: "angular momentum", wrong: ["angular velocity only", "rotational kinetic energy", "rotational inertia"] },

  { type: "mc", id: "L-skater-pulls-in", unit: "L", diff: "m",
    gen: r => ({ f: r.pick([2, 3, 4]) }),
    text: p => `A spinning ice skater pulls her arms in so that her moment of inertia is ${HALF[p.f]}. Neglecting friction, her angular speed:`,
    correct: p => RISE[p.f],
    wrong: p => [FALL[p.f], "stays the same", p.f === 2 ? "quadruples" : `increases by a factor of ${p.f * p.f}`] },

  { type: "mc", id: "L-skater-energy-change", unit: "L", diff: "m",
    text: "A spinning ice skater on frictionless ice pulls her arms inward toward her body. As she does so, her angular momentum L and rotational kinetic energy K:",
    correct: "L stays constant and K increases",
    wrong: ["Both L and K stay constant", "L stays constant and K decreases", "L increases and K stays constant"] },

  { type: "mc", id: "L-sliding-vs-rolling-incline", unit: "L", diff: "m",
    text: "A solid sphere (I = 2MR²/5) and an ice cube of the same mass start from rest at the top of ramps of equal height. The sphere rolls without slipping while the ice cube slides without friction. At the bottom:",
    correct: "the ice cube has the greater speed",
    wrong: ["the sphere has the greater speed", "both have the same speed", "the sphere has greater total kinetic energy"] },

  { type: "mc", id: "L-point-particle-straight-line-L", unit: "L", diff: "m",
    gen: r => ({ m: r.pick([2, 3, 4]), v: r.pick([4, 5, 6]), d: r.pick([2, 3, 5]) }),
    text: p => `A ${p.m} kg puck slides in a straight line at constant speed ${p.v} m/s along a line passing a perpendicular distance ${p.d} m from point P. The magnitude of its angular momentum about point P:`,
    correct: p => `stays constant at ${p.m * p.v * p.d} kg·m²/s`,
    wrong: p => [
      "is zero because the path is straight",
      "increases steadily as the puck moves away",
      `stays constant at ${p.m * p.v} kg·m²/s`,
    ] },

  { type: "mc", id: "L-elliptical-orbit-kepler", unit: "L", diff: "m",
    gen: r => ({ f: r.pick([2, 3, 4]) }),
    text: p => `A satellite orbits a planet in an elliptical orbit. At its farthest point (apogee), its distance from the planet’s center is ${p.f} times its closest distance (perigee). Compared with its speed at perigee, its speed at apogee is:`,
    correct: p => `1/${p.f} as large`,
    wrong: p => [`${p.f} times as large`, `1/${p.f * p.f} as large`, `1/√${p.f} as large`] },

  { type: "mc", id: "L-work-torque-angle-mc", unit: "L", diff: "m",
    gen: r => ({ tau: r.pick([4, 5, 6, 8]), dth: r.pick([3, 4, 5, 10]) }),
    text: p => `A constant ${p.tau} N·m torque turns a wheel from rest through an angular displacement of ${p.dth} rad. The wheel’s rotational kinetic energy afterward is:`,
    answer: p => p.tau * p.dth, wrong: p => [0.5 * p.tau * p.dth, p.tau / p.dth, 2 * p.tau * p.dth], suffix: "J" },

  { type: "mc", id: "L-sphere-rolling-speed-formula", unit: "L", diff: "h",
    text: "A solid sphere (I = 2MR²/5) starts from rest and rolls without slipping down a ramp of vertical height h. Its center-of-mass speed at the bottom is:",
    correct: "√(10gh / 7)", wrong: ["√(2gh)", "√(gh)", "√(4gh / 3)"] },

  { type: "mc", id: "L-angular-impulse-from-torque-time", unit: "L", diff: "h",
    gen: r => ({ tau: r.pick([3, 4, 6]), t: r.pick([2, 3, 4]), I: r.pick([2, 3, 4]) }),
    ok: p => isInt(p.tau * p.t / p.I) && p.tau * p.t !== p.tau * p.t / p.I,
    text: p => `A ${p.I} kg·m² wheel initially at rest experiences a net torque that increases linearly from 0 to ${2 * p.tau} N·m over ${p.t} s. Its angular speed at t = ${p.t} s is:`,
    answer: p => p.tau * p.t / p.I, wrong: p => [2 * p.tau * p.t / p.I, 0.5 * p.tau * p.t / p.I, p.tau * p.t], suffix: "rad/s" },

  { type: "mc", id: "L-no-slip-incline-to-frictionless-ramp", unit: "L", diff: "h",
    text: "A solid cylinder rolls without slipping along a flat floor at speed v, then rolls up a frictionless inclined ramp. Ignoring rolling resistance, the maximum height it reaches depends on:",
    correct: "its translational kinetic energy only, because it keeps spinning on the frictionless ramp",
    wrong: [
      "its total kinetic energy (translational + rotational)",
      "its rotational kinetic energy only",
      "its mass and radius",
    ] },

  { type: "mc", id: "L-bug-walks-inward-turntable", unit: "L", diff: "h",
    text: "A child stands near the edge of a frictionless spinning merry-go-round and walks straight toward the center. As the child walks inward, the system’s angular speed:",
    correct: "increases because rotational inertia decreases while angular momentum is conserved",
    wrong: [
      "decreases because the child moves to a smaller radius",
      "stays the same because angular momentum is conserved",
      "increases only if the child pushes tangentially",
    ] },

  { type: "mc", id: "L-clay-hits-pivoted-rod-conserved", unit: "L", diff: "h",
    text: "A clay ball hits and sticks to the free end of a stationary rod pivoted at a frictionless axle. During the collision, which quantities are conserved for the ball–rod system?",
    correct: "angular momentum about the pivot only",
    wrong: [
      "linear momentum and angular momentum",
      "mechanical energy and angular momentum",
      "linear momentum, angular momentum, and kinetic energy",
    ] },

  // ------------------------------------------------------------------ 35 new free response
  { type: "frq", id: "L-rotational-ke", unit: "L", diff: "e", label: "J",
    gen: r => ({ I: r.pick([0.5, 1, 2, 4]), w: r.pick([2, 4, 5, 10]) }),
    text: p => `A flywheel with a moment of inertia of ${n(p.I)} kg·m² spins at ${p.w} rad/s. What is its rotational kinetic energy?`,
    answer: p => 0.5 * p.I * p.w * p.w },

  { type: "frq", id: "L-angular-momentum-val", unit: "L", diff: "e", label: "kg·m²/s",
    gen: r => ({ I: r.pick([1.5, 2, 3, 4]), w: r.pick([2, 3, 5, 8]) }),
    text: p => `A rotor with moment of inertia ${n(p.I)} kg·m² spins at ${p.w} rad/s. What is the magnitude of its angular momentum?`,
    answer: p => p.I * p.w },

  { type: "frq", id: "L-angular-impulse-val", unit: "L", diff: "e", label: "kg·m²/s",
    gen: r => ({ tau: r.pick([4, 5, 6, 8, 12]), t: r.pick([2, 3, 4, 5]) }),
    text: p => `A constant net torque of ${p.tau} N·m acts on a wheel for ${p.t} s. What is the magnitude of the angular impulse delivered to the wheel?`,
    answer: p => p.tau * p.t },

  { type: "frq", id: "L-rolling-hoop-total-ke", unit: "L", diff: "e", label: "J",
    gen: r => ({ m: r.pick([1, 2, 3, 4]), v: r.pick([2, 3, 4, 5]) }),
    text: p => `A ${p.m} kg thin hoop (I = MR²) rolls without slipping along a level track at ${p.v} m/s. What is its total kinetic energy?`,
    answer: p => p.m * p.v * p.v },

  { type: "frq", id: "L-point-particle-L-perp", unit: "L", diff: "e", label: "kg·m²/s",
    gen: r => ({ m: r.pick([0.5, 1, 2, 3]), v: r.pick([4, 6, 8, 10]), rad: r.pick([0.5, 1, 1.5, 2]) }),
    text: p => `A ${n(p.m)} kg ball moves at ${p.v} m/s along a circle of radius ${n(p.rad)} m. What is the magnitude of its angular momentum about the center of the circle?`,
    answer: p => p.m * p.v * p.rad },

  { type: "frq", id: "L-work-by-constant-torque", unit: "L", diff: "e", label: "J",
    gen: r => ({ tau: r.pick([3, 5, 8, 10]), dth: r.pick([2, 4, 6, 8]) }),
    text: p => `A constant ${p.tau} N·m torque rotates a flywheel through ${p.dth} rad. How much rotational work does the torque do?`,
    answer: p => p.tau * p.dth },

  { type: "frq", id: "L-skater-new-speed", unit: "L", diff: "m", label: "rad/s",
    gen: r => {
      const I2 = r.pick([0.6, 0.8, 1.0, 1.2, 1.5]), f = r.pick([2, 3, 4]), w1 = r.pick([1, 2, 3, 4, 5]);
      return { I2, f, w1, I1: rnd(I2 * f) };
    },
    text: p => `A skater spinning at ${f1(p.w1)} rad/s with a moment of inertia of ${f1(p.I1)} kg·m² pulls in her arms, reducing her moment of inertia to ${f1(p.I2)} kg·m². What is her new angular speed?`,
    answer: p => p.w1 * p.f },

  { type: "frq", id: "L-disks-merge", unit: "L", diff: "m", label: "rad/s",
    gen: r => ({ I1: r.pick([1, 2, 3, 4]), w1: r.pick([4, 6, 8, 10, 12]), I2: r.pick([1, 2, 3, 4, 6]) }),
    ok: p => dp(p.I1 * p.w1 / (p.I1 + p.I2), 2),
    text: p => `A disk with a moment of inertia of ${n(p.I1)} kg·m² spins at ${p.w1} rad/s. It is dropped onto a stationary disk (${n(p.I2)} kg·m²) on the same axis and the two stick together. What is their final angular speed?`,
    answer: p => p.I1 * p.w1 / (p.I1 + p.I2) },

  { type: "frq", id: "L-solid-disk-rolling-ke", unit: "L", diff: "m", label: "J",
    gen: r => ({ M: r.pick([2, 4, 6, 8]), v: r.pick([2, 4, 5, 6]) }),
    text: p => `A solid disk of mass ${p.M} kg (I = ½MR²) rolls without slipping along a level floor at ${p.v} m/s. What is its total kinetic energy?`,
    answer: p => 0.75 * p.M * p.v * p.v },

  { type: "frq", id: "L-rolling-hoop-ramp-speed", unit: "L", diff: "m", label: "m/s",
    gen: r => ({ v: r.pick([2, 3, 4, 5, 6]), g: 10 }),
    ok: p => dp(p.v * p.v / p.g, 2),
    text: p => `A thin hoop (I = MR²) starts from rest and rolls without slipping down a ramp of vertical height ${n(p.v * p.v / p.g)} m (g = 10 m/s²). What is its translational speed at the bottom?`,
    answer: p => p.v,
    diagram: p => ({
      type: "incline-plane",
      shape: "hoop",
      angleDegrees: 30,
      massLabel: "hoop",
      heightLabel: `h = ${n(p.v * p.v / p.g)} m`,
      velocityLabel: "v_0 = 0",
      motionDir: "down",
      description: `A thin hoop rolling without slipping from rest down a ramp of height ${n(p.v * p.v / p.g)} m.`,
    }) },

  { type: "frq", id: "L-angular-speed-from-impulse", unit: "L", diff: "m", label: "rad/s",
    gen: r => ({ I: r.pick([2, 3, 4]), w0: r.pick([2, 4, 5]), tau: r.pick([3, 6, 8]), t: r.pick([2, 3, 4]) }),
    ok: p => dp(p.w0 + p.tau * p.t / p.I, 2),
    text: p => `A flywheel (I = ${p.I} kg·m²) initially spinning at ${p.w0} rad/s experiences a net torque of ${p.tau} N·m in the direction of rotation for ${p.t} s. What is its final angular speed?`,
    answer: p => p.w0 + p.tau * p.t / p.I },

  { type: "frq", id: "L-elliptical-perigee-speed", unit: "L", diff: "m", label: "km/s",
    gen: r => ({ v1: r.pick([2, 3, 4, 5]), rRatio: r.pick([3, 4, 5, 6]) }),
    text: p => `A comet in an elliptical orbit has speed ${p.v1} km/s at apogee, where its distance from the Sun is ${p.rRatio} times its distance at perigee. What is the comet’s speed at perigee, in km/s?`,
    answer: p => p.v1 * p.rRatio },

  { type: "frq", id: "L-torque-graph-angular-impulse", unit: "L", diff: "m", label: "kg·m²/s",
    gen: r => ({ tauMax: r.pick([6, 8, 10, 12]), t: r.pick([2, 3, 4, 5]) }),
    text: p => `The net torque on a wheel rises linearly from 0 N·m at t = 0 to ${p.tauMax} N·m at t = ${p.t} s. What is the total angular impulse delivered to the wheel over those ${p.t} s?`,
    answer: p => 0.5 * p.tauMax * p.t,
    diagram: p => ({
      type: "xy-graph",
      yLabel: "τ (N·m)",
      xLabel: "time t (s)",
      points: [
        { x: 0, y: 0 },
        { x: p.t, y: p.tauMax, label: `${p.tauMax} N·m` },
        { x: p.t, y: 0 },
      ],
      xTicks: [{ value: 0, label: "0" }, { value: p.t, label: `${p.t} s` }],
      areaLabel: "ΔL = ?",
      description: `Net torque rising linearly from 0 to ${p.tauMax} N·m over ${p.t} seconds.`,
    }) },

  { type: "frq", id: "L-rotational-power-motor", unit: "L", diff: "m", label: "W",
    gen: r => ({ tau: r.pick([5, 8, 10, 12, 15]), w: r.pick([10, 15, 20, 30]) }),
    text: p => `A drill motor delivers a constant torque of ${p.tau} N·m while turning at ${p.w} rad/s. What rotational power does it supply?`,
    answer: p => p.tau * p.w },

  { type: "frq", id: "L-angled-particle-L", unit: "L", diff: "m", label: "kg·m²/s",
    gen: r => ({ m: r.pick([1, 2, 3]), v: r.pick([4, 5, 6]), rad: r.pick([2, 3, 4]), deg: r.pick([30, 37, 53]) }),
    text: p => {
      const s = p.deg === 30 ? 0.5 : p.deg === 37 ? 0.6 : 0.8;
      return `A ${p.m} kg ball is at position r = ${p.rad} m from the origin, moving at ${p.v} m/s at an angle of ${p.deg}° from the radial vector${p.deg === 30 ? "" : ` (sin ${p.deg}° = ${f2(s)})`}. What is the magnitude of its angular momentum about the origin?`;
    },
    answer: p => {
      const s = p.deg === 30 ? 0.5 : p.deg === 37 ? 0.6 : 0.8;
      return p.m * p.v * p.rad * s;
    } },

  { type: "frq", id: "L-brake-wheel-rotational-work", unit: "L", diff: "m", label: "J",
    gen: r => ({ I: r.pick([2, 4, 6]), w1: r.pick([6, 8, 10]), w2: r.pick([2, 4]) }),
    ok: p => p.w1 > p.w2,
    text: p => `A spinning flywheel (I = ${p.I} kg·m²) slows from ${p.w1} rad/s to ${p.w2} rad/s as a brake pad rubs against it. How much mechanical energy is dissipated by the brake?`,
    answer: p => 0.5 * p.I * (p.w1 * p.w1 - p.w2 * p.w2) },

  { type: "frq", id: "L-solve-inertia-from-rotational-energy", unit: "L", diff: "h", label: "kg·m²",
    gen: r => { const I = r.pick([1.5, 2, 3, 4]), w = r.pick([4, 5, 6, 8]); return { I, w, K: 0.5 * I * w * w }; },
    example: { I: 2, w: 6, K: 36 },
    text: p => `Rearrange K_rot = ½Iω² to find I for a rotor spinning at ${p.w} rad/s with rotational kinetic energy ${n(p.K)} J.`,
    answer: p => 2 * p.K / (p.w * p.w) },

  { type: "frq", id: "L-rod-pivot-fall-angular-speed", unit: "L", diff: "h", label: "rad/s",
    gen: r => ({ M: r.pick([1, 2, 3, 4, 5]), L: r.pick([0.5, 1, 1.5, 2, 2.5, 3]), g: 10 }),
    text: p => `A uniform thin rod of mass ${n(p.M)} kg and length ${n(p.L)} m (I = ⅓ML² about one end) is pivoted frictionlessly at one end and released from rest from a horizontal position (g = ${n(p.g)} m/s²). What is the angular speed of the rod when it passes through the vertical position?`,
    answer: p => Math.sqrt(3 * p.g / p.L) },

  { type: "frq", id: "L-solid-sphere-ramp-speed", unit: "L", diff: "h", label: "m/s",
    gen: r => ({ h: r.pick([0.7, 1.4, 2.1, 2.8, 3.5]) }),
    text: p => `A solid sphere (I = 2MR²/5) starts from rest and rolls without slipping down a ramp of vertical height ${n(p.h)} m (g = 10 m/s²). What is its translational speed at the bottom?`,
    answer: p => Math.sqrt(10 * 10 * p.h / 7),
    diagram: p => ({
      type: "incline-plane",
      shape: "sphere",
      angleDegrees: 30,
      massLabel: "sphere",
      heightLabel: `h = ${n(p.h)} m`,
      velocityLabel: "v_0 = 0",
      motionDir: "down",
      description: `A solid sphere rolling without slipping from rest down a ramp of height ${n(p.h)} m.`,
    }) },

  { type: "frq", id: "L-cylinder-ramp-height-climbed", unit: "L", diff: "h", label: "m",
    gen: r => ({ v: r.pick([2, 4, 6, 8]) }),
    text: p => `A solid cylinder (I = ½MR²) rolls without slipping along a level floor at ${p.v} m/s, then rolls without slipping up a ramp until it stops (g = 10 m/s²). What vertical height above the floor does it reach?`,
    answer: p => 0.75 * p.v * p.v / 10,
    diagram: p => ({
      type: "incline-plane",
      shape: "disk",
      angleDegrees: 30,
      massLabel: "disk",
      heightLabel: "h = ?",
      velocityLabel: `v = ${p.v} m/s`,
      motionDir: "up",
      description: `A solid cylinder rolling up a ramp from an initial speed of ${p.v} m/s.`,
    }) },

  { type: "frq", id: "L-clay-on-turntable", unit: "L", diff: "h", label: "rad/s",
    gen: r => ({ Idisk: r.pick([2, 3, 4]), w0: r.pick([4, 6, 8, 10]), m: r.pick([1, 2]), rad: r.pick([0.5, 1]) }),
    ok: p => dp(p.Idisk * p.w0 / (p.Idisk + p.m * p.rad * p.rad), 2),
    text: p => `A horizontal turntable (I = ${p.Idisk} kg·m²) rotates freely on frictionless bearings at ${p.w0} rad/s. A ${p.m} kg lump of clay is dropped straight down and sticks at a distance ${n(p.rad)} m from the center. What is the new angular speed?`,
    answer: p => p.Idisk * p.w0 / (p.Idisk + p.m * p.rad * p.rad) },

  { type: "frq", id: "L-pivoted-rod-sticky-hit-omega", unit: "L", diff: "h", label: "rad/s",
    gen: r => ({ M: r.pick([3, 6]), L: r.pick([1, 2]), m: r.pick([1, 2]), v: r.pick([4, 6, 8, 10]) }),
    ok: p => dp(p.m * p.v * p.L / ((p.M / 3 + p.m) * p.L * p.L), 2),
    text: p => `A uniform rod of mass ${p.M} kg and length ${p.L} m hangs vertically from a frictionless pivot at its top end (I_rod = ⅓ML²). A ${p.m} kg clay ball moving horizontally at ${p.v} m/s hits and sticks to the bottom tip of the rod. What is the angular speed just after impact?`,
    answer: p => p.m * p.v * p.L / ((p.M / 3 + p.m) * p.L * p.L) },

  { type: "frq", id: "L-child-walks-inward-carousel", unit: "L", diff: "h", label: "rad/s",
    gen: r => ({ Idisk: r.pick([80, 100, 120]), m: r.pick([25, 30, 40]), rad: 2, w0: r.pick([2, 3, 4]) }),
    ok: p => dp((p.Idisk + p.m * p.rad * p.rad) * p.w0 / p.Idisk, 2),
    text: p => `A merry-go-round (I = ${p.Idisk} kg·m²) spins freely at ${p.w0} rad/s with a ${p.m} kg child standing at radius ${p.rad} m from the center. The child walks inward to the exact center (r ≈ 0). What is the new angular speed?`,
    answer: p => (p.Idisk + p.m * p.rad * p.rad) * p.w0 / p.Idisk },

  { type: "frq", id: "L-skater-work-done", unit: "L", diff: "h", label: "J",
    gen: r => ({ I1: r.pick([3, 4, 6]), I2: r.pick([1, 2]), w1: r.pick([2, 3, 4]) }),
    ok: p => p.I1 > p.I2,
    text: p => `A skater with initial moment of inertia ${p.I1} kg·m² spins at ${p.w1} rad/s on frictionless ice. She pulls her arms in until her moment of inertia is ${p.I2} kg·m². How much mechanical work did she do?`,
    answer: p => {
      const w2 = p.I1 * p.w1 / p.I2;
      return 0.5 * p.I2 * w2 * w2 - 0.5 * p.I1 * p.w1 * p.w1;
    } },

  { type: "frq", id: "L-rolling-sphere-bottom-height", unit: "L", diff: "h", label: "m/s",
    gen: r => ({ M: r.pick([1, 2, 3]), h1: r.pick([2.1, 2.8, 3.5]), h2: r.pick([0.7, 1.4]) }),
    ok: p => p.h1 > p.h2 + 0.5,
    text: p => `A ${p.M} kg solid sphere (I = 2MR²/5) starts from rest at height ${n(p.h1)} m and rolls without slipping down a track and up onto a lower hill at height ${n(p.h2)} m (g = 10 m/s²). What is its speed at height ${n(p.h2)} m?`,
    answer: p => Math.sqrt(100 * (p.h1 - p.h2) / 7) },

  { type: "frq", id: "L-falling-bucket-spinning-pulley", unit: "L", diff: "h", label: "rad/s",
    gen: r => ({ m: r.pick([2, 4]), M: r.pick([4, 8]), R: r.pick([0.2, 0.25, 0.5]), h: r.pick([1.5, 2, 3]) }),
    text: p => `A ${p.m} kg bucket hangs from a light rope wrapped around a solid-disk pulley of mass ${p.M} kg and radius ${f2(p.R)} m (I = ½MR²) on a frictionless axle. Released from rest, the bucket falls ${n(p.h)} m without the rope slipping (g = 10 m/s²). What is the pulley’s angular speed then?`,
    answer: p => {
      const v = Math.sqrt(20 * p.m * p.h / (p.m + 0.5 * p.M));
      return v / p.R;
    },
    diagram: p => ({
      type: "elevator",
      style: "bucket",
      massLabel: `${p.m} kg`,
      cableLabel: `M = ${p.M} kg, R = ${f2(p.R)} m`,
      motionLabel: `falls ${n(p.h)} m`,
      motionDir: "down",
      description: `A ${p.m} kg bucket unwinding ${n(p.h)} m from a ${p.M} kg solid-disk pulley of radius ${f2(p.R)} m.`,
    }) },

  { type: "frq", id: "L-pivoted-rod-energy-swing", unit: "L", diff: "h", label: "J",
    gen: r => ({ M: r.pick([2, 3, 4]), L: r.pick([1, 1.5, 2]), w: r.pick([3, 4, 5, 6]) }),
    text: p => `A uniform ${p.M} kg rod of length ${n(p.L)} m (I = ⅓ML² about one end) is hinged at one end and rotates at ${p.w} rad/s. What is its rotational kinetic energy?`,
    answer: p => 0.5 * (p.M * p.L * p.L / 3) * p.w * p.w },

  { type: "frq", id: "L-point-mass-rod-collision-bounce", unit: "L", diff: "h", label: "rad/s",
    gen: r => ({ M: r.pick([3, 6]), L: r.pick([1, 2]), m: r.pick([0.5, 1]), v1: r.pick([6, 8, 10]), v2: r.pick([2, 3, 4]) }),
    ok: p => p.v1 > p.v2 && dp(p.m * (p.v1 + p.v2) * p.L / (p.M * p.L * p.L / 3), 2),
    text: p => `A uniform ${p.M} kg rod of length ${p.L} m hangs vertically at rest from a frictionless top hinge (I = ⅓ML²). A ${n(p.m)} kg rubber ball hits the bottom tip perpendicularly at ${p.v1} m/s and bounces straight back at ${p.v2} m/s. What is the rod’s angular speed right after impact?`,
    answer: p => p.m * (p.v1 + p.v2) * p.L / (p.M * p.L * p.L / 3) },

  { type: "frq", id: "L-rolling-loop-min-height", unit: "L", diff: "h", label: "m",
    gen: r => ({ R: r.pick([1, 1.5, 2, 2.5, 3]) }),
    text: p => `A small solid sphere (I = 2MR²/5) starts from rest and rolls without slipping down a ramp into a vertical loop of radius ${n(p.R)} m (radius of sphere ≪ ${n(p.R)} m). What minimum starting height above the bottom is needed to maintain contact at the top of the loop?`,
    answer: p => 2.7 * p.R },

  { type: "frq", id: "L-angular-impulse-from-omega-change", unit: "L", diff: "h", label: "N·m",
    gen: r => ({ I: r.pick([2, 3, 4, 5]), w1: r.pick([2, 4]), w2: r.pick([10, 14, 18]), t: r.pick([2, 4, 5]) }),
    ok: p => dp(p.I * (p.w2 - p.w1) / p.t, 2),
    text: p => `A flywheel (I = ${p.I} kg·m²) speeds up from ${p.w1} rad/s to ${p.w2} rad/s in ${p.t} s. What average net torque acted on it?`,
    answer: p => p.I * (p.w2 - p.w1) / p.t },

  { type: "frq", id: "L-reverse-disk-collision", unit: "L", diff: "h", label: "rad/s",
    gen: r => ({ I1: r.pick([2, 3, 4]), w1: r.pick([6, 8, 10]), I2: r.pick([1, 2]), w2: r.pick([2, 3]) }),
    ok: p => p.I1 * p.w1 > p.I2 * p.w2 && dp((p.I1 * p.w1 - p.I2 * p.w2) / (p.I1 + p.I2), 2),
    text: p => `Disk A (I = ${p.I1} kg·m², spinning clockwise at ${p.w1} rad/s) drops coaxially onto Disk B (I = ${p.I2} kg·m², spinning counterclockwise at ${p.w2} rad/s) and they lock together. What is their common angular speed afterward?`,
    answer: p => (p.I1 * p.w1 - p.I2 * p.w2) / (p.I1 + p.I2) },

  { type: "frq", id: "L-rolling-hollow-sphere-ke-lost", unit: "L", diff: "h", label: "J",
    gen: r => ({ M: r.pick([1, 2, 3]), H: r.pick([2, 3, 4]), v: r.pick([2, 3, 4]) }),
    ok: p => 10 * p.M * p.H > (5 / 6) * p.M * p.v * p.v + 2,
    text: p => `A ${p.M} kg thin spherical shell (I = 2MR²/3) rolls without slipping from rest down a rough ramp of height ${p.H} m (g = 10 m/s²), reaching the bottom at speed ${p.v} m/s. How much mechanical energy was lost?`,
    answer: p => 10 * p.M * p.H - (5 / 6) * p.M * p.v * p.v },

  { type: "frq", id: "L-satellite-elliptical-ke-ratio", unit: "L", diff: "h", label: "m/s",
    gen: r => ({ v1: r.pick([2000, 3000, 4000]), r1: r.pick([2, 3, 4]), r2: r.pick([6, 8, 9]) }),
    ok: p => p.r2 > p.r1 && isInt(p.v1 * p.r1 / p.r2),
    text: p => `A satellite in an elliptical orbit moves at ${p.v1} m/s when its distance from a planet’s center is ${p.r1}R. What is its speed when it reaches ${p.r2}R from the planet’s center?`,
    answer: p => p.v1 * p.r1 / p.r2 },

  { type: "frq", id: "L-torque-time-trapezoid", unit: "L", diff: "h", label: "rad/s",
    gen: r => ({ tau: r.pick([6, 8, 12]), t1: r.pick([2, 3]), t2: r.pick([4, 5]), I: r.pick([2, 3, 4]) }),
    ok: p => dp((p.tau * p.t1 + 0.5 * p.tau * (p.t2 - p.t1)) / p.I, 2),
    text: p => `A ${p.I} kg·m² rotor initially at rest receives a constant ${p.tau} N·m torque from t = 0 to t = ${p.t1} s, which then drops linearly to 0 N·m by t = ${p.t2} s. What is the rotor’s angular speed at t = ${p.t2} s?`,
    answer: p => (p.tau * p.t1 + 0.5 * p.tau * (p.t2 - p.t1)) / p.I,
    diagram: p => ({
      type: "xy-graph",
      yLabel: "τ (N·m)",
      xLabel: "time t (s)",
      points: [
        { x: 0, y: p.tau, label: `${p.tau} N·m` },
        { x: p.t1, y: p.tau },
        { x: p.t2, y: 0 },
      ],
      xTicks: [{ value: 0, label: "0" }, { value: p.t1, label: `${p.t1} s` }, { value: p.t2, label: `${p.t2} s` }],
      areaLabel: `I = ${p.I} kg·m², ω_f = ?`,
      description: `Torque-time trapezoid constant at ${p.tau} N·m until ${p.t1} s, then dropping linearly to 0 at ${p.t2} s.`,
    }) },

  { type: "frq", id: "L-pivoted-rod-sticky-max-height", unit: "L", diff: "h", label: "J",
    gen: r => ({ M: r.pick([3, 6]), L: r.pick([1, 2]), m: r.pick([1, 2]), v: r.pick([4, 6, 8]) }),
    text: p => `A uniform ${p.M} kg rod of length ${p.L} m hangs vertically from a frictionless pivot at its top (I_rod = ⅓ML²). A ${p.m} kg putty ball hits and sticks to the bottom tip at ${p.v} m/s (g = 10 m/s²). How much total mechanical energy (in J) does the system have as kinetic energy right after impact?`,
    answer: p => {
      const I = p.M * p.L * p.L / 3 + p.m * p.L * p.L;
      const w = p.m * p.v * p.L / I;
      return 0.5 * I * w * w;
    } },
];
