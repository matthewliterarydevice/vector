"use strict";
const { n, n2, f1, f2, f3, int, rnd, isInt, dp, commas, pi, sci, sciExact, ORD, aan } = require("../template-engine");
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

  { type: "mc", id: "R-vertical-circle-bottom", unit: "R", diff: "h",
    gen: r => ({ m: r.pick([1, 2, 3, 4]), r: r.pick([0.5, 1, 1.5, 2]), v: r.pick([3, 4, 5, 6]) }),
    ok: p => p.v * p.v / p.r > 12, example: { m: 2, r: 1, v: 4 },
    text: p => `A ${f1(p.m)} kg ball on a string swings in a vertical circle of radius ${f1(p.r)} m. At the bottom of the circle its speed is ${f1(p.v)} m/s (g = 10 m/s²). The tension in the string there is:`,
    answer: p => p.m * (10 + p.v * p.v / p.r), wrong: p => [p.m * p.v * p.v / p.r, p.m * (p.v * p.v / p.r - 10), 10 * p.m], suffix: "N" },

  { type: "mc", id: "R-bucket-min-speed", unit: "R", diff: "h",
    gen: r => { const v = r.pick([3, 4, 5, 6, 7]); return { v, r: rnd(v * v / 10) }; }, example: { v: 5, r: 2.5 },
    text: p => `A bucket of water is swung in a vertical circle of radius ${n(p.r)} m. What is the minimum speed at the top for the water to stay in the bucket (g = 10 m/s²)?`,
    answer: p => p.v, wrong: p => [p.v / 2, 2 * p.v, p.v * p.v], suffix: "m/s" },

  { type: "mc", id: "R-coin-turntable", unit: "R", diff: "h",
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

  { type: "frq", id: "R-loop-min-speed", unit: "R", diff: "h", label: "m/s",
    gen: r => { const v = r.pick([3, 4, 5, 6, 7, 8]); return { v, r: rnd(v * v / 10) }; }, example: { v: 6, r: 3.6 },
    text: p => `What minimum speed must a roller-coaster car have at the top of a vertical loop of radius ${f1(p.r)} m to stay in contact with the track (g = 10 m/s²)?`,
    answer: p => p.v },

  // ------------------------------------------------------------------ more free response
  { type: "frq", id: "R-centripetal-accel", unit: "R", diff: "e", label: "m/s²",
    gen: r => ({ v: r.pick([4, 6, 8, 10, 12, 15, 20]), r: r.pick([2, 4, 5, 8, 10, 20, 25]) }),
    ok: p => dp(p.v * p.v / p.r, 2),
    text: p => `An object moves in a circle of radius ${n(p.r)} m at a constant speed of ${p.v} m/s. What is its centripetal acceleration?`,
    answer: p => p.v * p.v / p.r },

  { type: "frq", id: "R-track-speed", unit: "R", diff: "e", label: "m/s", tol: 0.03,
    gen: r => ({ r: r.pick([10, 25, 50, 100]), T: r.pick([20, 25, 30, 40, 50]) }),
    text: p => `A runner circles a circular track of radius ${p.r} m once every ${p.T} s. What is her speed? (Use π = 3.14.)`,
    answer: p => 6.28 * p.r / p.T },

  { type: "frq", id: "R-final-angular-speed", unit: "R", diff: "e", label: "rad/s",
    gen: r => ({ a: r.pick([1.5, 2, 3, 4, 5]), t: r.pick([2, 3, 4, 5, 6]) }),
    text: p => `A wheel starts from rest and speeds up with a constant angular acceleration of ${n(p.a)} rad/s². What is its angular speed after ${p.t} s?`,
    answer: p => p.a * p.t },

  { type: "frq", id: "R-two-masses-inertia", unit: "R", diff: "h", label: "kg·m²",
    gen: r => ({ m1: r.pick([0.5, 1, 2, 3]), r1: r.pick([0.2, 0.5, 1]), m2: r.pick([1, 2, 3, 4]), r2: r.pick([0.4, 0.6, 1, 1.5]) }),
    text: p => `Two small masses, ${n(p.m1)} kg and ${n(p.m2)} kg, are fixed at distances of ${n(p.r1)} m and ${n(p.r2)} m from an axis of rotation (the rod joining them has negligible mass). What is the moment of inertia of the system about that axis?`,
    answer: p => p.m1 * p.r1 ** 2 + p.m2 * p.r2 ** 2 },

  { type: "frq", id: "R-disk-angular-accel", unit: "R", diff: "h", label: "rad/s²",
    gen: r => ({ M: r.pick([2, 4, 5, 8, 10]), R: r.pick([0.2, 0.25, 0.4, 0.5]), F: r.pick([2, 4, 5, 10]) }),
    ok: p => dp(2 * p.F / (p.M * p.R), 2),
    text: p => `A solid disk of mass ${p.M} kg and radius ${n(p.R)} m spins freely about its center. A ${p.F} N force is applied tangentially at the rim. What is the disk’s angular acceleration? (For a solid disk, I = ½MR².)`,
    answer: p => 2 * p.F / (p.M * p.R) },

  { type: "frq", id: "R-rotational-ke", unit: "R", diff: "h", label: "J",
    gen: r => ({ I: r.pick([0.5, 1, 2, 4]), w: r.pick([2, 4, 5, 10]) }),
    text: p => `A flywheel with a moment of inertia of ${n(p.I)} kg·m² spins at ${p.w} rad/s. What is its rotational kinetic energy?`,
    answer: p => 0.5 * p.I * p.w * p.w },

  { type: "frq", id: "R-disks-merge", unit: "R", diff: "h", label: "rad/s",
    gen: r => ({ I1: r.pick([1, 2, 3, 4]), w1: r.pick([4, 6, 8, 10, 12]), I2: r.pick([1, 2, 3, 4, 6]) }),
    ok: p => dp(p.I1 * p.w1 / (p.I1 + p.I2), 2),
    text: p => `A disk with a moment of inertia of ${n(p.I1)} kg·m² spins at ${p.w1} rad/s. It is dropped onto a stationary disk (${n(p.I2)} kg·m²) on the same axis and the two stick together. What is their final angular speed?`,
    answer: p => p.I1 * p.w1 / (p.I1 + p.I2) },

  { type: "frq", id: "R-top-of-circle-tension", unit: "R", diff: "h", label: "N",
    gen: r => ({ m: r.pick([0.5, 1, 2]), r: r.pick([0.5, 1, 1.5, 2]), v: r.pick([4, 5, 6, 8]) }),
    ok: p => p.m * p.v * p.v / p.r - 10 * p.m > 0.5 && dp(p.m * p.v * p.v / p.r - 10 * p.m, 2),
    text: p => `A ${n(p.m)} kg ball on a string moves in a vertical circle of radius ${n(p.r)} m. At the top of the circle its speed is ${p.v} m/s (g = 10 m/s²). What is the tension in the string at that point?`,
    answer: p => p.m * p.v * p.v / p.r - 10 * p.m },

  { type: "frq", id: "R-hanging-block-pulley", unit: "R", diff: "h", label: "m/s²",
    gen: r => {
      const m = r.pick([1, 2, 3, 4]), k = r.pick([1, 2, 3, 4, 6]), R = r.pick([0.2, 0.25, 0.4, 0.5]);
      return { m, k, R, I: rnd(k * R * R, 4) };
    },
    ok: p => dp(p.I, 3) && dp(10 * p.m / (p.m + p.k), 2),
    text: p => `A ${n(p.m)} kg block hangs from a light string wrapped around a pulley of radius ${n(p.R)} m and moment of inertia ${n(p.I)} kg·m² (g = 10 m/s², frictionless axle, string does not slip). What is the acceleration of the block?`,
    answer: p => 10 * p.m / (p.m + p.k) },

  { type: "frq", id: "R-curve-max-speed", unit: "R", diff: "h", label: "m/s",
    gen: r => ({ v: r.pick([10, 12, 15, 20]), mu: r.pick([0.4, 0.5, 0.6, 0.8]) }),
    ok: p => dp(p.v * p.v / (10 * p.mu), 1),
    text: p => `A flat circular road has a radius of ${n(p.v * p.v / (10 * p.mu))} m. The coefficient of static friction between the tires and the road is ${f2(p.mu)} (g = 10 m/s²). What is the maximum speed at which a car can take the curve without sliding?`,
    answer: p => p.v },

  { type: "frq", id: "R-solve-radius-from-centripetal-acceleration", unit: "R", diff: "h", label: "m",
    gen: r => { const v = r.pick([6, 8, 10, 12]), radius = r.pick([2, 3, 4, 5, 6]); return { v, radius, ac: v * v / radius }; },
    example: { v: 8, radius: 4, ac: 16 },
    text: p => `Rearrange ac = v²/r to find r for an object moving at ${p.v} m/s with centripetal acceleration ${n(p.ac)} m/s².`,
    answer: p => p.v * p.v / p.ac },

  { type: "frq", id: "R-solve-inertia-from-torque", unit: "R", diff: "h", label: "kg·m²",
    gen: r => { const I = r.pick([0.5, 1, 1.5, 2, 3, 4]), alpha = r.pick([2, 3, 4, 5, 6]); return { I, alpha, torque: I * alpha }; },
    example: { I: 1.5, alpha: 4, torque: 6 },
    text: p => `Using τ = Iα, find I for a wheel with net torque ${n(p.torque)} N·m and angular acceleration ${n(p.alpha)} rad/s².`,
    answer: p => p.torque / p.alpha },

  // ------------------------------------------------------------------ replacements for static numerical questions
  { type: "mc", id: "R-perpendicular-force-torque", unit: "R", diff: "e", replaces: 36,
    gen: r => ({ F: r.pick([10, 15, 20, 25, 30]), r: r.pick([0.25, 0.5, 0.75, 1]) }),
    example: { F: 20, r: 0.5 },
    text: p => `A ${n(p.F)} N force acts perpendicular to a wrench ${f1(p.r)} m from the pivot. The torque is:`,
    answer: p => p.F * p.r, wrong: p => [p.F, 2 * p.F, p.r / p.F], suffix: "N·m" },

  { type: "frq", id: "R-backspin-sphere-final-speed", unit: "R", diff: "h", replaces: 7, label: "m/s",
    gen: r => ({ M: r.pick([1, 2, 3, 4]), R: r.pick([0.1, 0.2, 0.3, 0.4]), w0: r.pick([20, 30, 40, 50, 60]), mu: r.pick([0.1, 0.2, 0.3, 0.4]), g: 10 }),
    example: { M: 2, R: 0.2, w0: 50, mu: 0.2, g: 10 },
    text: p => `A uniform solid sphere of mass ${n(p.M)} kg and radius ${n(p.R)} m is given a pure backspin of ω₀ = ${n(p.w0)} rad/s and placed gently onto a rough horizontal floor (μ_k = ${n(p.mu)}, g = ${n(p.g)} m/s²) with zero initial linear velocity. What is its final translational speed once it begins rolling without slipping?`,
    answer: p => 2 * p.R * p.w0 / 7 },

  { type: "frq", id: "R-rod-end-impact-angular-speed", unit: "R", diff: "h", replaces: 8, label: "rad/s",
    gen: r => ({ M: r.pick([2, 4, 6, 8]), L: r.pick([0.5, 1, 1.5, 2]), m: r.pick([0.5, 1, 2]), v: r.pick([4, 8, 10, 12]) }),
    example: { M: 6, L: 1, m: 1, v: 12 },
    text: p => `A uniform rod of mass ${n(p.M)} kg and length ${n(p.L)} m lies at rest on a frictionless horizontal table. A ${n(p.m)} kg putty ball moving at ${n(p.v)} m/s perpendicular to the rod strikes and sticks to one end of the rod. What is the angular speed of the combined system immediately after the collision?`,
    answer: p => {
      const Icm = p.M * p.L * p.L / 12 + p.M * p.m * p.L * p.L / (4 * (p.M + p.m));
      const angularMomentumCm = p.M * p.m * p.L * p.v / (2 * (p.M + p.m));
      return angularMomentumCm / Icm;
    } },

  { type: "frq", id: "R-rolling-cylinder-static-friction", unit: "R", diff: "h", replaces: 21, label: "N",
    gen: r => ({ M: r.pick([2, 3, 4, 5, 6, 8]), R: r.pick([0.25, 0.5, 0.75, 1]), theta: 30, g: 10 }),
    example: { M: 4, R: 0.5, theta: 30, g: 10 },
    text: p => `A solid cylinder of mass ${n(p.M)} kg and radius ${n(p.R)} m rolls without slipping down a ${p.theta}° incline (g = ${n(p.g)} m/s²). What is the magnitude of the static friction force acting on the cylinder?`,
    answer: p => p.M * p.g * Math.sin(p.theta * Math.PI / 180) / 3 },

  { type: "frq", id: "R-rod-pivot-fall-angular-speed", unit: "R", diff: "h", replaces: 22, label: "rad/s",
    gen: r => ({ M: r.pick([1, 2, 3, 4, 5]), L: r.pick([0.5, 1, 1.5, 2, 2.5, 3]), g: 10 }),
    example: { M: 3, L: 2, g: 10 },
    text: p => `A uniform thin rod of mass ${n(p.M)} kg and length ${n(p.L)} m is pivoted frictionlessly at one end and released from rest from a horizontal position (g = ${n(p.g)} m/s²). What is the angular speed of the rod when it passes through the vertical position?`,
    answer: p => Math.sqrt(3 * p.g / p.L) },

  { type: "frq", id: "R-force-rod-angular-acceleration", unit: "R", diff: "h", replaces: 37, label: "rad/s²",
    gen: r => ({ F: r.pick([2, 4, 6, 8, 10]), r: r.pick([0.5, 1, 1.5, 2]), I: r.pick([0.25, 0.5, 0.75, 1, 1.5, 2]) }),
    example: { F: 2, r: 1.5, I: 0.75 },
    text: p => `A ${n(p.F)} N force acts perpendicular to a rod, ${n(p.r)} m from the pivot. The rod’s moment of inertia is ${n(p.I)} kg·m². What is its angular acceleration?`,
    answer: p => p.F * p.r / p.I },

  { type: "frq", id: "R-car-flat-curve-friction-force", unit: "R", diff: "h", replaces: 38, label: "N",
    gen: r => ({ M: r.pick([800, 1000, 1200, 1500]), v: r.pick([10, 12, 15, 20, 25]), r: r.pick([25, 40, 50, 60, 80]) }),
    example: { M: 1200, v: 15, r: 50 },
    text: p => `A ${n(p.M)} kg car travels at ${n(p.v)} m/s around a flat circular curve of radius ${n(p.r)} m. What friction force is required?`,
    answer: p => p.M * p.v * p.v / p.r },

  { type: "frq", id: "R-perpendicular-force-torque-frq", unit: "R", diff: "e", replaces: 48, label: "N·m",
    gen: r => ({ F: r.pick([2, 4, 6, 8, 10, 12]), r: r.pick([0.25, 0.5, 0.75, 1, 1.5]) }),
    example: { F: 4, r: 0.5 },
    text: p => `A ${n(p.F)} N force acts perpendicular to a wrench ${n(p.r)} m from its pivot. What is the magnitude of the torque about the pivot?`,
    answer: p => p.F * p.r },
];
