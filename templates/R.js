"use strict";
const { n, n2, f1, f2, f3, int, rnd, isInt, dp, commas, pi, sci, sciExact, ORD, aan } = require("../template-engine");
const TRI = [
  { deg: 30, s: 0.5, c: Math.cos(Math.PI / 6), show: false },
  { deg: 37, s: 0.6, c: 0.8, show: true },
  { deg: 53, s: 0.8, c: 0.6, show: true },
];

module.exports = [
  // ------------------------------------------------------------------ replacements (2 MC + 2 FRQ)
  { type: "mc", id: "R-perpendicular-force-torque", unit: "R", diff: "e", replaces: 23,
    gen: r => ({ F: r.pick([10, 15, 20, 25, 30]), r: r.pick([0.25, 0.5, 0.75, 1]) }),
    example: { F: 20, r: 0.5 },
    text: p => `A ${n(p.F)} N force acts perpendicular to a wrench ${f1(p.r)} m from the pivot. The torque is:`,
    answer: p => p.F * p.r, wrong: p => [p.F, 2 * p.F, p.r / p.F], suffix: "N·m" },

  { type: "mc", id: "R-force-rod-angular-accel-mc", unit: "R", diff: "m", replaces: 24,
    gen: r => ({ F: r.pick([2, 4, 6, 8, 10]), r: r.pick([0.5, 1, 1.5, 2]), I: r.pick([0.25, 0.5, 0.75, 1, 1.5]) }),
    ok: p => dp(p.F * p.r / p.I, 2) && new Set([p.F * p.r / p.I, p.F / p.I, p.F * p.r * p.I, p.r / p.I].map(x => x.toFixed(4))).size === 4,
    example: { F: 2, r: 1.5, I: 0.75 },
    text: p => `A ${n(p.F)} N force acts perpendicular to a rod ${n(p.r)} m from the pivot. If the rod’s moment of inertia is ${n(p.I)} kg·m², its angular acceleration is:`,
    answer: p => p.F * p.r / p.I, wrong: p => [p.F / p.I, p.F * p.r * p.I, p.r / p.I], suffix: "rad/s²" },

  { type: "frq", id: "R-perpendicular-force-torque-frq", unit: "R", diff: "e", replaces: 9, label: "N·m",
    gen: r => ({ F: r.pick([2, 4, 6, 8, 10, 12]), r: r.pick([0.25, 0.5, 0.75, 1, 1.5]) }),
    example: { F: 4, r: 0.5 },
    text: p => `A ${n(p.F)} N force acts perpendicular to a wrench ${n(p.r)} m from its pivot. What is the magnitude of the torque about the pivot?`,
    answer: p => p.F * p.r },

  { type: "frq", id: "R-force-rod-angular-acceleration", unit: "R", diff: "h", replaces: 10, label: "rad/s²",
    gen: r => ({ F: r.pick([2, 4, 6, 8, 10]), r: r.pick([0.5, 1, 1.5, 2]), I: r.pick([0.25, 0.5, 0.75, 1, 1.5, 2]) }),
    example: { F: 2, r: 1.5, I: 0.75 },
    text: p => `A ${n(p.F)} N force acts perpendicular to a rod, ${n(p.r)} m from the pivot. The rod’s moment of inertia is ${n(p.I)} kg·m². What is its angular acceleration?`,
    answer: p => p.F * p.r / p.I },

  // ------------------------------------------------------------------ 15 new multiple choice
  { type: "mc", id: "R-rpm-to-rads", unit: "R", diff: "e",
    gen: r => ({ rpm: r.pick([60, 90, 120, 150, 180, 240, 300]) }),
    text: p => `A wheel turns at ${p.rpm} revolutions per minute. Its angular speed is:`,
    correct: p => `${pi(p.rpm / 30)} rad/s`,
    wrong: p => [`${pi(p.rpm / 60)} rad/s`, `${pi(p.rpm / 15)} rad/s`, `${p.rpm * 2} rad/s`] },

  { type: "mc", id: "R-torque-alpha", unit: "R", diff: "e",
    gen: r => ({ tau: r.pick([4, 6, 8, 9, 10, 12, 15]), I: r.pick([1, 2, 3, 4, 5]) }),
    ok: p => isInt(p.tau / p.I) && p.tau / p.I >= 2,
    text: p => `A net torque of ${f1(p.tau)} N·m acts on a wheel whose moment of inertia is ${f1(p.I)} kg·m². The wheel’s angular acceleration is:`,
    answer: p => p.tau / p.I, wrong: p => [p.tau * p.I, p.I / p.tau, p.tau + p.I], fmt: n2, suffix: "rad/s²" },

  { type: "mc", id: "R-seesaw-balance-concept", unit: "R", diff: "e",
    gen: r => ({ f: r.pick([2, 3, 4]) }),
    text: p => `Two children sit on a balanced seesaw. One child has ${p.f === 2 ? "twice" : `${p.f} times`} the mass of the other. Compared with the heavier child’s distance from the pivot, the lighter child sits:`,
    correct: p => (p.f === 2 ? "twice as far from the pivot" : `${p.f} times as far from the pivot`),
    wrong: p => [
      `1/${p.f} as far from the pivot`,
      "at the same distance",
      `${p.f * p.f} times as far from the pivot`,
    ] },

  { type: "mc", id: "R-tangential-speed-rim", unit: "R", diff: "e",
    gen: r => ({ w: r.pick([4, 5, 6, 8, 10]), rad: r.pick([0.2, 0.3, 0.4, 0.5]) }),
    text: p => `A wheel of radius ${f1(p.rad)} m rotates at ${p.w} rad/s. The linear speed of a point on its outer rim is:`,
    answer: p => p.w * p.rad, wrong: p => [p.w / p.rad, p.w * p.rad * p.rad, 2 * p.w * p.rad], suffix: "m/s" },

  { type: "mc", id: "R-torque-angled-force", unit: "R", diff: "m",
    gen: r => ({ F: r.pick([10, 20, 30, 40]), r: r.pick([0.4, 0.5, 0.6, 0.8]), ...r.pick(TRI) }),
    text: p => `A ${p.F} N force acts on a wrench ${f2(p.r)} m from the bolt, directed ${p.deg}° from the line of the wrench handle.${p.show ? ` (sin ${p.deg}° = ${f2(p.s)})` : ""} The torque about the bolt is:`,
    answer: p => p.r * p.F * p.s, wrong: p => [p.r * p.F, p.r * p.F * p.c, p.F * p.s], fmt: f1, suffix: "N·m",
    diagram: p => ({
      type: "torque-arm",
      distance: p.r,
      angleDegrees: p.deg,
      description: `A wrench extends ${p.r} meters from its pivot, with a force applied at ${p.deg} degrees to the handle.`,
    }) },

  { type: "mc", id: "R-angular-displacement", unit: "R", diff: "m",
    gen: r => ({ a: r.pick([2, 3, 4, 5, 6]), t: r.pick([2, 3, 4, 5]) }),
    text: p => `A wheel starts from rest with a constant angular acceleration of ${f1(p.a)} rad/s². Its angular displacement after ${f1(p.t)} s is:`,
    answer: p => 0.5 * p.a * p.t * p.t, wrong: p => [p.a * p.t, p.a * p.t * p.t, p.a * p.t / 2], suffix: "rad" },

  { type: "mc", id: "R-equilibrium-two-conditions", unit: "R", diff: "m",
    text: "For a rigid beam to remain in static rotational and translational equilibrium, which condition must hold?",
    correct: "Both the net force and the net torque about any axis are zero",
    wrong: [
      "The net force is zero, even if the net torque is nonzero",
      "The net torque about its center is zero, even if the net force is nonzero",
      "All forces on the beam must act at the center of mass",
    ] },

  { type: "mc", id: "R-inertia-mass-radius-scaling", unit: "R", diff: "m",
    gen: r => ({ k: r.pick([2, 3]) }),
    text: p => `A point mass rotates in a circle at distance R from an axis. If the distance from the axis is increased to ${p.k}R with the same mass, its rotational inertia about the axis:`,
    correct: p => ({ 2: "quadruples", 3: "increases by a factor of 9" })[p.k],
    wrong: p => ({ 2: ["doubles", "is cut in half", "stays the same"], 3: ["triples", "is reduced to one-third", "stays the same"] })[p.k] },

  { type: "mc", id: "R-zero-torque-line-of-action", unit: "R", diff: "m",
    gen: r => ({ F: r.pick([15, 25, 40]), L: r.pick([0.6, 0.8, 1.2]) }),
    text: p => `A ${p.F} N force is applied at the tip of a ${f1(p.L)} m wrench, directed straight inward toward the bolt along the handle. The magnitude of the torque about the bolt is:`,
    correct: "0 N·m",
    wrong: p => [`${n(p.F * p.L)} N·m`, `${n(0.5 * p.F * p.L)} N·m`, `${n(p.F)} N·m`] },

  { type: "mc", id: "R-angular-vel-graph-slope", unit: "R", diff: "m",
    gen: r => ({ w1: r.pick([2, 4, 6]), w2: r.pick([10, 14, 18, 22]), t: r.pick([2, 4]) }),
    text: p => `On a wheel’s angular velocity–time graph, ω increases linearly from ${p.w1} rad/s at t = 0 to ${p.w2} rad/s at t = ${p.t} s. What is the wheel’s angular acceleration?`,
    answer: p => (p.w2 - p.w1) / p.t,
    wrong: p => [0.5 * (p.w1 + p.w2) * p.t, (p.w2 + p.w1) / p.t, (p.w2 - p.w1) * p.t], suffix: "rad/s²" },

  { type: "mc", id: "R-pivot-rod-gravity-torque", unit: "R", diff: "h",
    text: p => `A uniform rod of mass M and length L is pivoted at one end and held horizontally (moment of inertia about the pivot I = ⅓ML²). Immediately after release from rest, its initial angular acceleration is:`,
    correct: "3g / (2L)",
    wrong: ["g / (2L)", "3g / L", "g / L"] },

  { type: "mc", id: "R-parallel-axis-two-point-masses", unit: "R", diff: "h",
    gen: r => ({ m: r.pick([1, 2]), d: r.pick([0.5, 1, 1.5]) }),
    text: p => `Two ${p.m} kg point masses sit at opposite ends of a light ${n(2 * p.d)} m rod. Compared with spinning the rod about its midpoint, the rotational inertia when pivoted at one of the masses is:`,
    correct: "twice as large",
    wrong: ["four times as large", "the same", "half as large"] },

  { type: "mc", id: "R-wheel-friction-braking-time", unit: "R", diff: "h",
    gen: r => ({ I: r.pick([2, 3, 4]), w0: r.pick([6, 8, 12]), tau: r.pick([2, 3, 4]) }),
    ok: p => isInt(p.I * p.w0 / p.tau) && p.tau !== p.w0,
    text: p => `A rotor of rotational inertia ${p.I} kg·m² spins at ${p.w0} rad/s when a constant braking torque of ${p.tau} N·m is applied. How long does it take to stop?`,
    answer: p => p.I * p.w0 / p.tau,
    wrong: p => [p.w0 / p.tau, p.I * p.tau / p.w0, 2 * p.I * p.w0 / p.tau], suffix: "s" },

  { type: "mc", id: "R-seesaw-center-offset-pivot", unit: "R", diff: "h",
    gen: r => ({ M: r.pick([4, 6, 8]), L: 4, d: 1, m: r.pick([2, 3, 4]) }),
    ok: p => (p.M * 1) / (p.m + 0) > 0,
    text: p => `A uniform ${p.M} kg plank of length 4.0 m rests across a fulcrum 1.0 m from one end, so its center of mass is 1.0 m to the right of the fulcrum. What upward force applied vertically at the far right end (3.0 m right of the fulcrum) keeps the plank horizontal? (g = 10 m/s²)`,
    answer: p => 10 * p.M / 3,
    wrong: p => [10 * p.M, 5 * p.M, 20 * p.M / 3], fmt: n2, suffix: "N" },

  { type: "mc", id: "R-centripetal-and-tangential-accel", unit: "R", diff: "h",
    gen: r => r.pick([
      { rad: 1, w: 2, alpha: 3, a1: 4, a2: 3, mag: 5 },
      { rad: 1, w: 3, alpha: 12, a1: 9, a2: 12, mag: 15 },
    ]),
    ok: p => dp(p.w, 1),
    text: p => `A point on a wheel of radius ${p.rad} m has angular speed ${n(p.w)} rad/s and angular acceleration ${n(p.alpha)} rad/s². What is the magnitude of its total linear acceleration?`,
    answer: p => p.mag,
    wrong: p => [p.a1 + p.a2, p.a1, p.a2], suffix: "m/s²" },

  // ------------------------------------------------------------------ 35 new free response
  { type: "frq", id: "R-angular-accel", unit: "R", diff: "e", label: "rad/s²",
    gen: r => ({ tau: r.pick([6, 8, 10, 12, 15, 18, 24]), I: r.pick([1.5, 2, 3, 4, 5, 6]) }),
    ok: p => dp(p.tau / p.I, 2) && p.tau / p.I >= 1,
    text: p => `A net torque of ${n(p.tau)} N·m acts on a wheel whose moment of inertia is ${f1(p.I)} kg·m². What is the wheel’s angular acceleration?`,
    answer: p => p.tau / p.I },

  { type: "frq", id: "R-final-angular-speed", unit: "R", diff: "e", label: "rad/s",
    gen: r => ({ a: r.pick([1.5, 2, 3, 4, 5]), t: r.pick([2, 3, 4, 5, 6]) }),
    text: p => `A wheel starts from rest and speeds up with a constant angular acceleration of ${n(p.a)} rad/s². What is its angular speed after ${p.t} s?`,
    answer: p => p.a * p.t },

  { type: "frq", id: "R-average-angular-accel", unit: "R", diff: "e", label: "rad/s²",
    gen: r => ({ w1: r.pick([2, 4, 6]), w2: r.pick([12, 16, 20, 24]), t: r.pick([2, 4, 5]) }),
    ok: p => dp((p.w2 - p.w1) / p.t, 2),
    text: p => `A flywheel increases its angular speed uniformly from ${p.w1} rad/s to ${p.w2} rad/s in ${p.t} s. What is its angular acceleration?`,
    answer: p => (p.w2 - p.w1) / p.t },

  { type: "frq", id: "R-seesaw-distance", unit: "R", diff: "e", label: "m",
    gen: r => ({ m1: r.pick([20, 30, 40]), d1: r.pick([1, 1.5, 2]), m2: r.pick([15, 20, 25, 30]) }),
    ok: p => p.m1 !== p.m2 && dp(p.m1 * p.d1 / p.m2, 2),
    text: p => `A ${p.m1} kg child sits ${n(p.d1)} m from the center pivot of a balanced seesaw. How far from the pivot on the other side must a ${p.m2} kg child sit to balance it?`,
    answer: p => p.m1 * p.d1 / p.m2 },

  { type: "frq", id: "R-tangential-accel", unit: "R", diff: "e", label: "m/s²",
    gen: r => ({ rad: r.pick([0.2, 0.25, 0.4, 0.5, 0.8]), alpha: r.pick([2, 4, 5, 8, 10]) }),
    text: p => `A disk of radius ${f2(p.rad)} m has an angular acceleration of ${p.alpha} rad/s². What is the tangential acceleration of a point on its rim?`,
    answer: p => p.rad * p.alpha },

  { type: "frq", id: "R-point-mass-inertia", unit: "R", diff: "e", label: "kg·m²",
    gen: r => ({ m: r.pick([2, 3, 4, 5]), rad: r.pick([0.2, 0.4, 0.5, 1, 2]) }),
    text: p => `A small ${p.m} kg ball is tied to a light rod ${n(p.rad)} m from an axis of rotation. What is its rotational inertia about that axis?`,
    answer: p => p.m * p.rad * p.rad },

  { type: "frq", id: "R-wheel-revolutions-angle", unit: "R", diff: "e", label: "rad",
    gen: r => ({ revs: r.pick([2, 3, 4, 5, 10]) }),
    text: p => `A turntable completes ${p.revs} full revolutions. Through what angular displacement, in radians, has it turned? (Use π = 3.14.)`,
    answer: p => p.revs * 6.28 },

  { type: "frq", id: "R-wheel-angle", unit: "R", diff: "m", label: "rad",
    gen: r => ({ a: r.pick([2, 3, 4, 5, 6]), t: r.pick([2, 3, 4, 5]) }),
    text: p => `A wheel starts from rest with a constant angular acceleration of ${f1(p.a)} rad/s². How many radians does it turn in the first ${f1(p.t)} s?`,
    answer: p => 0.5 * p.a * p.t * p.t },

  { type: "frq", id: "R-two-masses-inertia", unit: "R", diff: "m", label: "kg·m²",
    gen: r => ({ m1: r.pick([0.5, 1, 2, 3]), r1: r.pick([0.2, 0.5, 1]), m2: r.pick([1, 2, 3, 4]), r2: r.pick([0.4, 0.6, 1, 1.5]) }),
    text: p => `Two small masses, ${n(p.m1)} kg and ${n(p.m2)} kg, are fixed at distances of ${n(p.r1)} m and ${n(p.r2)} m from an axis of rotation (the rod joining them has negligible mass). What is the moment of inertia of the system about that axis?`,
    answer: p => p.m1 * p.r1 ** 2 + p.m2 * p.r2 ** 2 },

  { type: "frq", id: "R-disk-angular-accel", unit: "R", diff: "m", label: "rad/s²",
    gen: r => ({ M: r.pick([2, 4, 5, 8, 10]), R: r.pick([0.2, 0.25, 0.4, 0.5]), F: r.pick([2, 4, 5, 10]) }),
    ok: p => dp(2 * p.F / (p.M * p.R), 2),
    text: p => `A solid disk of mass ${p.M} kg and radius ${n(p.R)} m spins freely about its center. A ${p.F} N force is applied tangentially at the rim. What is the disk’s angular acceleration? (For a solid disk, I = ½MR².)`,
    answer: p => 2 * p.F / (p.M * p.R) },

  { type: "frq", id: "R-angular-speed-from-angle", unit: "R", diff: "m", label: "rad/s",
    gen: r => ({ w0: r.pick([0, 2, 4]), alpha: r.pick([2, 3, 4]), dth: r.pick([4, 6, 8, 12, 16]) }),
    ok: p => isInt(Math.sqrt(p.w0 * p.w0 + 2 * p.alpha * p.dth)),
    text: p => `A flywheel ${p.w0 === 0 ? "starts from rest" : `spins at ${p.w0} rad/s`} and accelerates uniformly at ${p.alpha} rad/s² through an angular displacement of ${p.dth} rad. What is its final angular speed?`,
    answer: p => Math.sqrt(p.w0 * p.w0 + 2 * p.alpha * p.dth) },

  { type: "frq", id: "R-net-torque-two-forces", unit: "R", diff: "m", label: "N·m",
    gen: r => ({ F1: r.pick([10, 12, 15, 20]), r1: r.pick([0.4, 0.5, 0.6]), F2: r.pick([4, 5, 8]), r2: r.pick([0.2, 0.3, 0.4]) }),
    ok: p => p.F1 * p.r1 > p.F2 * p.r2 + 0.5,
    text: p => `Two forces act perpendicular to a massless bar pivoted at its center: ${p.F1} N downward at ${f1(p.r1)} m to the right of the pivot, and ${p.F2} N downward at ${f1(p.r2)} m to the left of the pivot. What is the magnitude of the net torque about the pivot?`,
    answer: p => p.F1 * p.r1 - p.F2 * p.r2 },

  { type: "frq", id: "R-angled-torque-frq", unit: "R", diff: "m", label: "N·m",
    gen: r => ({ F: r.pick([15, 20, 25, 30, 40]), rad: r.pick([0.4, 0.5, 0.6, 0.8]), ...r.pick(TRI) }),
    text: p => `A ${p.F} N force pulls on a wrench ${f2(p.rad)} m from the bolt at ${p.deg}° from the handle${p.show ? ` (sin ${p.deg}° = ${f2(p.s)})` : ""}. What is the magnitude of the torque about the bolt?`,
    answer: p => p.rad * p.F * p.s },

  { type: "frq", id: "R-meter-stick-balance-mass", unit: "R", diff: "m", label: "kg",
    gen: r => ({ M: r.pick([1, 2, 3]), pivCm: r.pick([25, 30, 40]), dOtherCm: r.pick([15, 20, 25]) }),
    ok: p => dp(p.M * (50 - p.pivCm) / p.dOtherCm, 2),
    text: p => `A uniform ${p.M} kg meter stick is balanced horizontally on a fulcrum at the ${p.pivCm} cm mark by hanging a block ${p.dOtherCm} cm to the left of the fulcrum (at the ${p.pivCm - p.dOtherCm} cm mark). What is the mass of the hanging block?`,
    answer: p => p.M * (50 - p.pivCm) / p.dOtherCm },

  { type: "frq", id: "R-omega-t-graph-area", unit: "R", diff: "m", label: "rad",
    gen: r => ({ w0: r.pick([4, 6, 8]), w1: r.pick([12, 16, 20]), t: r.pick([2, 3, 4, 5]) }),
    text: p => `A rotor’s angular velocity increases linearly from ${p.w0} rad/s at t = 0 to ${p.w1} rad/s at t = ${p.t} s. How many radians does the rotor turn during this ${p.t} s interval?`,
    answer: p => 0.5 * (p.w0 + p.w1) * p.t },

  { type: "frq", id: "R-hoop-torque-to-accel", unit: "R", diff: "m", label: "rad/s²",
    gen: r => ({ M: r.pick([2, 4, 5]), R: r.pick([0.2, 0.25, 0.5]), F: r.pick([4, 5, 10]) }),
    ok: p => dp(p.F / (p.M * p.R), 2),
    text: p => `A thin cylindrical hoop of mass ${p.M} kg and radius ${f2(p.R)} m (I = MR²) is pivoted freely about its center. A ${p.F} N tangential force pulls on its rim. What is its angular acceleration?`,
    answer: p => p.F / (p.M * p.R) },

  { type: "frq", id: "R-lever-arm-force-required", unit: "R", diff: "m", label: "N",
    gen: r => ({ m: r.pick([4, 5, 6, 8]), L: r.pick([1, 1.5, 2]), ...r.pick(TRI) }),
    ok: p => dp(10 * p.m * 0.5 / p.s, 2),
    text: p => `A ${p.m} kg uniform rod of length ${n(p.L)} m is hinged to a wall at its left end and held horizontal by a rope attached at its right end making an angle of ${p.deg}° above the rod${p.show ? ` (sin ${p.deg}° = ${f2(p.s)})` : ""} (g = 10 m/s²). What is the tension in the rope?`,
    answer: p => 5 * p.m / p.s },

  { type: "frq", id: "R-solve-inertia-from-torque", unit: "R", diff: "h", label: "kg·m²",
    gen: r => { const I = r.pick([0.5, 1, 1.5, 2, 3, 4]), alpha = r.pick([2, 3, 4, 5, 6]); return { I, alpha, torque: I * alpha }; },
    example: { I: 1.5, alpha: 4, torque: 6 },
    text: p => `Using τ = Iα, find I for a wheel with net torque ${n(p.torque)} N·m and angular acceleration ${n(p.alpha)} rad/s².`,
    answer: p => p.torque / p.alpha },

  { type: "frq", id: "R-hanging-block-pulley", unit: "R", diff: "h", label: "m/s²",
    gen: r => {
      const m = r.pick([1, 2, 3, 4]), k = r.pick([1, 2, 3, 4, 6]), R = r.pick([0.2, 0.25, 0.4, 0.5]);
      return { m, k, R, I: rnd(k * R * R, 4) };
    },
    ok: p => dp(p.I, 3) && dp(10 * p.m / (p.m + p.k), 2),
    text: p => `A ${n(p.m)} kg block hangs from a light string wrapped around a pulley of radius ${n(p.R)} m and moment of inertia ${n(p.I)} kg·m² (g = 10 m/s², frictionless axle, string does not slip). What is the acceleration of the block?`,
    answer: p => 10 * p.m / (p.m + p.k) },

  { type: "frq", id: "R-pulley-tension-massive", unit: "R", diff: "h", label: "N",
    gen: r => ({ m: r.pick([2, 3, 4, 6]), M: r.pick([2, 4, 6, 8]) }),
    ok: p => dp(10 * p.m * (0.5 * p.M) / (p.m + 0.5 * p.M), 2),
    text: p => `A ${p.m} kg block hangs from a light string wrapped around a solid-disk pulley of mass ${p.M} kg (I = ½MR²) and frictionless axle (g = 10 m/s²). When the block is released from rest, what is the tension in the string?`,
    answer: p => 10 * p.m * (0.5 * p.M) / (p.m + 0.5 * p.M) },

  { type: "frq", id: "R-bridge-painter-support", unit: "R", diff: "h", label: "N",
    gen: r => ({ Mb: r.pick([40, 60, 80]), L: r.pick([4, 6, 8]), mp: r.pick([60, 80]), x: r.pick([1, 2, 3]) }),
    ok: p => p.x < p.L && dp(5 * p.Mb + 10 * p.mp * p.x / p.L, 1),
    text: p => `A uniform ${p.Mb} kg beam of length ${p.L} m rests horizontally on two supports at its left and right ends. A ${p.mp} kg painter stands ${p.x} m from the left end (g = 10 m/s²). What upward force does the right support exert on the beam?`,
    answer: p => 5 * p.Mb + 10 * p.mp * p.x / p.L },

  { type: "frq", id: "R-hinge-rod-initial-alpha", unit: "R", diff: "h", label: "rad/s²",
    gen: r => ({ L: r.pick([0.5, 1, 1.5, 2, 3]) }),
    ok: p => dp(15 / p.L, 2),
    text: p => `A uniform thin rod of length ${n(p.L)} m (I = ⅓ML² about one end) is hinged at one end, held horizontally, and released from rest (g = 10 m/s²). What is its angular acceleration immediately after release?`,
    answer: p => 15 / p.L },

  { type: "frq", id: "R-wheel-decelerates-turns", unit: "R", diff: "h", label: "N·m",
    gen: r => ({ I: r.pick([2, 4, 5]), w0: r.pick([6, 8, 10]), dth: r.pick([10, 20, 25]) }),
    ok: p => dp(0.5 * p.I * p.w0 * p.w0 / p.dth, 2),
    text: p => `A flywheel with moment of inertia ${p.I} kg·m² slows uniformly from ${p.w0} rad/s to rest while rotating through ${p.dth} rad. What is the magnitude of the braking torque on the flywheel?`,
    answer: p => 0.5 * p.I * p.w0 * p.w0 / p.dth },

  { type: "frq", id: "R-atwood-massive-pulley", unit: "R", diff: "h", label: "m/s²",
    gen: r => ({ m1: r.pick([1, 2, 3]), m2: r.pick([3, 4, 5, 6]), M: r.pick([2, 4, 6]) }),
    ok: p => p.m2 > p.m1 && dp(10 * (p.m2 - p.m1) / (p.m1 + p.m2 + 0.5 * p.M), 2),
    text: p => `Two blocks of mass ${p.m1} kg and ${p.m2} kg hang from opposite sides of a light string that runs without slipping over a solid-disk pulley of mass ${p.M} kg (I = ½MR², g = 10 m/s²). What is the magnitude of the acceleration of the blocks?`,
    answer: p => 10 * (p.m2 - p.m1) / (p.m1 + p.m2 + 0.5 * p.M) },

  { type: "frq", id: "R-two-tensions-rod-equilibrium", unit: "R", diff: "h", label: "N",
    gen: r => ({ L: 2, m1: r.pick([2, 3, 4]), m2: r.pick([1, 2, 3]) }),
    text: p => `A uniform ${p.m1} kg bar of length 2.0 m is suspended horizontally by two vertical strings attached at x = 0.0 m (left end) and x = 1.5 m. An extra ${p.m2} kg weight hangs at the right end x = 2.0 m (g = 10 m/s²). What is the tension in the string at x = 1.5 m?`,
    answer: p => (10 * p.m1 * 1.0 + 10 * p.m2 * 2.0) / 1.5 },

  { type: "frq", id: "R-spool-two-opposing-tensions", unit: "R", diff: "h", label: "rad/s²",
    gen: r => ({ I: r.pick([0.5, 1, 2]), F1: r.pick([10, 15, 20]), r1: r.pick([0.4, 0.5]), F2: r.pick([4, 5, 8]), r2: r.pick([0.2, 0.25]) }),
    ok: p => p.F1 * p.r1 > p.F2 * p.r2 + 0.5 && dp((p.F1 * p.r1 - p.F2 * p.r2) / p.I, 2),
    text: p => `A wheel of moment of inertia ${n(p.I)} kg·m² has two concentric rims. A ${p.F1} N tangential force pulls clockwise at radius ${f2(p.r1)} m while a ${p.F2} N tangential force pulls counterclockwise at radius ${f2(p.r2)} m. What is the magnitude of the wheel’s angular acceleration?`,
    answer: p => (p.F1 * p.r1 - p.F2 * p.r2) / p.I },

  { type: "frq", id: "R-ladder-or-beam-wall-cable", unit: "R", diff: "h", label: "N",
    gen: r => ({ Mb: r.pick([6, 8, 10]), mLoad: r.pick([2, 4, 6]), ...r.pick(TRI) }),
    ok: p => p.deg !== 30 && dp((5 * p.Mb + 10 * p.mLoad) / p.s, 2),
    text: p => `A uniform ${p.Mb} kg horizontal beam of length L is hinged at a wall at its left end and supports a ${p.mLoad} kg lamp hanging at its right end. A cable runs from the right end back to the wall above, making a ${p.deg}° angle with the beam (sin ${p.deg}° = ${f2(p.s)}, g = 10 m/s²). What is the tension in the cable?`,
    answer: p => (5 * p.Mb + 10 * p.mLoad) / p.s },

  { type: "frq", id: "R-compound-rod-mass-inertia", unit: "R", diff: "h", label: "kg·m²",
    gen: r => ({ M: r.pick([3, 6]), m: r.pick([1, 2, 3]), L: r.pick([1, 2]) }),
    text: p => `A uniform ${p.M} kg rod of length ${p.L} m (I = ⅓ML² about one end) is pivoted at one end and carries a small ${p.m} kg clay ball fixed to its opposite end. What is the total moment of inertia about the pivot?`,
    answer: p => (p.M / 3 + p.m) * p.L * p.L },

  { type: "frq", id: "R-angular-kinematics-revs-stop", unit: "R", diff: "h", label: "s",
    gen: r => ({ w0: r.pick([12, 16, 20, 24]), revs: r.pick([3, 4, 6, 8]) }),
    text: p => `A grinding wheel spinning at ${p.w0} rad/s coasts to a stop with constant angular deceleration after making ${p.revs} full revolutions (use π = 3.14). How many seconds does it take to stop?`,
    answer: p => 2 * (p.revs * 6.28) / p.w0 },

  { type: "frq", id: "R-bike-wheel-tangential-alpha", unit: "R", diff: "h", label: "m/s²",
    gen: r => ({ M: r.pick([2, 4, 5]), R: r.pick([0.2, 0.25, 0.5]), F: r.pick([4, 6, 10]) }),
    ok: p => dp(2 * p.F / p.M, 2),
    text: p => `A solid disk of mass ${p.M} kg and radius ${f2(p.R)} m (I = ½MR²) is pivoted on a fixed axle and starts from rest under a ${p.F} N tangential force applied at the rim. What is the tangential linear acceleration of a point on the rim?`,
    answer: p => 2 * p.F / p.M },

  { type: "frq", id: "R-seesaw-two-weights-balance", unit: "R", diff: "h", label: "m",
    gen: r => ({ m1: r.pick([2, 3, 4]), d1: r.pick([1, 2]), m2: r.pick([1, 2]), d2: r.pick([2, 3]), m3: r.pick([2, 4, 5]) }),
    ok: p => dp((p.m1 * p.d1 + p.m2 * p.d2) / p.m3, 2),
    text: p => `A light rod is balanced at x = 0. On the left, a ${p.m1} kg mass hangs ${p.d1} m from the pivot and a ${p.m2} kg mass hangs ${p.d2} m from the pivot. How far to the right of the pivot must a ${p.m3} kg mass hang to keep the rod balanced?`,
    answer: p => (p.m1 * p.d1 + p.m2 * p.d2) / p.m3 },

  { type: "frq", id: "R-net-torque-disk-angle", unit: "R", diff: "h", label: "rad/s²",
    gen: r => ({ M: r.pick([4, 5, 8]), R: r.pick([0.4, 0.5, 0.8]), F: r.pick([10, 15, 20]), ...r.pick(TRI) }),
    ok: p => p.deg !== 30 && dp(2 * p.F * p.s / (p.M * p.R), 2),
    text: p => `A solid disk of mass ${p.M} kg and radius ${f2(p.R)} m (I = ½MR²) spins freely on a fixed central axle. A ${p.F} N force is applied at the rim at an angle of ${p.deg}° from the radial line (sin ${p.deg}° = ${f2(p.s)}). What is the disk’s angular acceleration?`,
    answer: p => 2 * p.F * p.s / (p.M * p.R) },

  { type: "frq", id: "R-torque-from-alpha-graph", unit: "R", diff: "h", label: "N·m",
    gen: r => ({ I: r.pick([1.5, 2, 3, 4]), w1: r.pick([2, 4]), w2: r.pick([10, 14, 18]), t: r.pick([2, 4]) }),
    text: p => `A rotor with moment of inertia ${n(p.I)} kg·m² has its angular speed increase linearly from ${p.w1} rad/s to ${p.w2} rad/s over ${p.t} s. What net torque acts on the rotor?`,
    answer: p => p.I * (p.w2 - p.w1) / p.t },

  { type: "frq", id: "R-rim-total-linear-accel", unit: "R", diff: "h", label: "m/s²",
    gen: r => ({ R: r.pick([0.5, 1, 2]), w: r.pick([2, 3, 4]), alpha: r.pick([3, 4, 6]) }),
    text: p => `A wheel of radius ${n(p.R)} m momentarily spins at ${p.w} rad/s while accelerating at ${p.alpha} rad/s². What is the magnitude of the total acceleration vector of a point on its rim?`,
    answer: p => Math.hypot(p.w * p.w * p.R, p.alpha * p.R) },

  { type: "frq", id: "R-hinged-plank-vertical-support", unit: "R", diff: "h", label: "N",
    gen: r => ({ Mp: r.pick([12, 16, 20]), mBox: r.pick([4, 6, 8]) }),
    text: p => `A uniform ${p.Mp} kg plank of length 4.0 m is hinged to a wall at its left end and supported horizontally by a vertical post 3.0 m from the left end. A ${p.mBox} kg box sits at the right end, 4.0 m from the hinge (g = 10 m/s²). What upward force does the post exert?`,
    answer: p => (10 * p.Mp * 2.0 + 10 * p.mBox * 4.0) / 3.0 },
];
