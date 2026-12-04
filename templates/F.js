"use strict";
const { n, n2, f1, f2, f3, int, rnd, isInt, dp, commas, pi, sci, sciExact, ORD, aan } = require("../template-engine");
const TRI = [{ deg: 37, s: 0.6, c: 0.8 }, { deg: 53, s: 0.8, c: 0.6 }];
const WORD = { 2: "twice", 3: "three times", 4: "four times", 8: "eight times" };

module.exports = [
  // ------------------------------------------------------------------ replacements (2 MC + 2 FRQ)
  { type: "mc", id: "F-net-force-acceleration", unit: "F", diff: "e", replaces: 11,
    gen: r => {
      const m = r.pick([2, 3, 4, 5, 6]), a = r.pick([2, 3, 4, 5, 6]);
      return { m, a, F: m * a };
    },
    example: { m: 2, F: 10, a: 5 },
    text: p => `A net force of ${p.F} N acts on a ${p.m} kg object. Its acceleration is:`,
    answer: p => p.F / p.m,
    wrong: p => [1 / p.a, p.F + p.m, p.F * p.m], suffix: "m/s²",
    diagram: p => ({
      type: "force-diagram",
      surface: "none",
      massLabel: `${p.m} kg`,
      accelLabel: "a = ?",
      accelDir: "right",
      forces: [
        { label: `F_net = ${p.F} N`, x: p.F, y: 0, role: "applied" },
        { label: `N`, x: 0, y: p.F * 0.6, role: "normal" },
        { label: `mg`, x: 0, y: -p.F * 0.6, role: "gravity" },
      ],
      description: `Force diagram showing a ${p.F} newton horizontal net force acting on a ${p.m} kilogram object.`,
    }) },

  { type: "mc", id: "F-elevator-up-normal-force", unit: "F", diff: "m", replaces: 12,
    gen: r => ({ m: r.pick([50, 60, 70, 80]), a: r.pick([1, 2, 3, 4]), g: 9.8 }),
    example: { m: 60, a: 2, g: 9.8 },
    text: p => `A ${p.m} kg person stands in an elevator accelerating upward at ${p.a} m/s². The normal force (g = ${n(p.g)} m/s²) is about:`,
    answer: p => p.m * (p.g + p.a),
    wrong: p => [p.m * p.g, p.m * p.a, p.m * (p.g - p.a)], suffix: "N", fmt: int,
    diagram: p => ({
      type: "elevator",
      massLabel: `${p.m} kg`,
      motionLabel: `a = ${p.a} m/s²`,
      motionDir: "up",
      scaleLabel: "F_N = ?",
      description: `A ${p.m} kilogram person inside an elevator accelerating upward at ${p.a} meters per second squared.`,
    }) },

  { type: "frq", id: "F-crate-acceleration-friction", unit: "F", diff: "h", replaces: 3, label: "m/s²",
    gen: r => {
      const m = r.pick([3, 4, 5, 6, 8]), mu = r.pick([0.2, 0.3, 0.4, 0.5]), a = r.pick([1, 1.5, 2, 2.5, 3]);
      return { m, mu, a, F: m * (a + 10 * mu) };
    },
    example: { m: 4, F: 30, mu: 0.5, a: 2.5 },
    text: p => `A ${p.m} kg block is pulled along a horizontal floor by a ${n(p.F)} N horizontal force. The coefficient of kinetic friction is ${f1(p.mu)} (g = 10 m/s²). What is the block’s acceleration?`,
    answer: p => (p.F - 10 * p.mu * p.m) / p.m,
    diagram: p => ({
      type: "force-diagram",
      surface: "floor",
      massLabel: `${p.m} kg`,
      muLabel: `μ_k = ${f1(p.mu)}`,
      accelLabel: "a = ?",
      accelDir: "right",
      forces: [
        { label: `F = ${n(p.F)} N`, x: p.F, y: 0, role: "applied" },
        { label: `f_k`, x: -10 * p.mu * p.m, y: 0, role: "friction" },
        { label: `F_N`, x: 0, y: 10 * p.m, role: "normal" },
        { label: `mg`, x: 0, y: -10 * p.m, role: "gravity" },
      ],
      description: `Free-body diagram of a ${p.m} kilogram block pulled right with ${n(p.F)} newtons across a floor with kinetic friction coefficient ${f1(p.mu)}.`,
    }) },

  { type: "frq", id: "F-box-acceleration-known-friction", unit: "F", diff: "h", replaces: 4, label: "m/s²",
    gen: r => {
      const m = r.pick([1, 2, 3, 4]), friction = r.pick([2, 3, 4, 5, 6, 8]), a = r.pick([1, 1.5, 2, 2.5, 3]);
      return { m, friction, a, F: friction + m * a };
    },
    example: { m: 2, F: 10, friction: 5, a: 2.5 },
    text: p => `A ${p.m} kg box is pushed horizontally with a ${n(p.F)} N force across a level floor. Kinetic friction is ${n(p.friction)} N. What is the box's acceleration?`,
    answer: p => (p.F - p.friction) / p.m,
    diagram: p => ({
      type: "force-diagram",
      surface: "floor",
      massLabel: `${p.m} kg`,
      accelLabel: "a = ?",
      accelDir: "right",
      forces: [
        { label: `F = ${n(p.F)} N`, x: p.F, y: 0, role: "applied" },
        { label: `f_k = ${n(p.friction)} N`, x: -p.friction, y: 0, role: "friction" },
        { label: "F_N", x: 0, y: p.m * 10, role: "normal" },
        { label: "mg", x: 0, y: -p.m * 10, role: "gravity" },
      ],
      description: `Free-body diagram of a ${p.m} kilogram box pushed right by ${n(p.F)} newtons against ${n(p.friction)} newtons of kinetic friction.`,
    }) },

  // ------------------------------------------------------------------ 15 new multiple choice
  { type: "mc", id: "F-pull-accel", unit: "F", diff: "e",
    gen: r => {
      const m = r.pick([2, 4, 5, 8, 10]), a = r.pick([1, 2, 3, 4]), f = r.pick([5, 10, 15]);
      return { m, a, f, F: m * a + f };
    },
    text: p => `A ${f1(p.m)} kg block is pulled across a rough floor by a ${p.F} N horizontal force. Kinetic friction on the block is ${p.f} N. The block’s acceleration is:`,
    answer: p => p.a, wrong: p => [2 * p.a, 3 * p.a, p.a / 4], suffix: "m/s²",
    diagram: p => ({
      type: "force-diagram",
      surface: "floor",
      massLabel: `${f1(p.m)} kg`,
      accelLabel: "a = ?",
      accelDir: "right",
      forces: [
        { label: `F = ${p.F} N`, x: p.F, y: 0, role: "applied" },
        { label: `f = ${p.f} N`, x: -p.f, y: 0, role: "friction" },
        { label: "N", x: 0, y: p.m * 10, role: "normal" },
        { label: "mg", x: 0, y: -p.m * 10, role: "gravity" },
      ],
      description: `Free-body diagram of a block on a level floor, with the applied force and kinetic friction shown.`,
    }) },

  { type: "mc", id: "F-elevator-constant", unit: "F", diff: "e",
    gen: r => ({ v: r.pick([2, 3, 4, 5]) }),
    text: p => `A person stands on a scale in an elevator that is moving upward at a constant ${p.v} m/s. The scale reads:`,
    correct: "the person’s actual weight",
    wrong: ["more than the person’s weight", "less than the person’s weight", "zero"],
    diagram: p => ({
      type: "elevator",
      massLabel: "person",
      motionLabel: `v = ${p.v} m/s (const)`,
      motionDir: "const",
      scaleLabel: "scale = ?",
      description: `A person standing on a scale in an elevator moving upward at constant speed ${p.v} meters per second.`,
    }) },

  { type: "mc", id: "F-planet-radius", unit: "F", diff: "e",
    gen: r => ({ k: r.pick([2, 3]) }),
    text: p => `A planet has the same mass as Earth but ${WORD[p.k]} Earth’s radius. Compared with g at Earth’s surface, the free-fall acceleration at this planet’s surface is:`,
    correct: p => ({ 2: "one-quarter as large", 3: "one-ninth as large" })[p.k],
    wrong: p => ({ 2: ["one-half as large", "twice as large", "the same"], 3: ["one-third as large", "three times as large", "the same"] })[p.k],
    diagram: p => ({
      type: "circular-motion",
      variant: "orbit",
      centerLabel: "M = M_E",
      radiusLabel: `R = ${p.k} R_E`,
      speedLabel: "g = ?",
      description: `A planet with Earth's mass and ${WORD[p.k]} Earth's radius.`,
    }) },

  { type: "mc", id: "F-centripetal-force-factor", unit: "F", diff: "e",
    gen: r => ({ k: r.pick([2, 3]) }),
    text: p => `A ball moves in a horizontal circle of fixed radius. If its speed becomes ${WORD[p.k]} as large, the net centripetal force required is:`,
    correct: p => ({ 2: "four times as large", 3: "nine times as large" })[p.k],
    wrong: p => ({ 2: ["twice as large", "half as large", "unchanged"], 3: ["three times as large", "one-third as large", "unchanged"] })[p.k],
    diagram: p => ({
      type: "circular-motion",
      variant: "flat-curve",
      speedLabel: `${p.k}v`,
      inwardLabel: "F_c = ?",
      radiusLabel: "R",
      description: `A ball moving in a horizontal circular path of fixed radius when its speed becomes ${WORD[p.k]} as large.`,
    }) },

  { type: "mc", id: "F-common-acceleration-blocks", unit: "F", diff: "e",
    gen: r => {
      const m1 = r.pick([2, 3, 4]), m2 = r.pick([5, 6, 8]), a = r.pick([1, 2, 3]);
      return { m1, m2, a, F: (m1 + m2) * a };
    },
    example: { m1: 2, m2: 3, a: 2, F: 10 },
    text: p => `A ${p.m1} kg block pushes a ${p.m2} kg block across a frictionless table when a ${p.F} N force is applied to the first block. What is the acceleration of the second block?`,
    answer: p => p.a,
    wrong: p => [p.F / p.m1, p.F / p.m2, p.a / 2], suffix: "m/s²",
    diagram: p => ({
      type: "connected-blocks",
      variant: "push",
      masses: [`${p.m1} kg`, `${p.m2} kg`],
      forceLabel: `F = ${p.F} N`,
      surfaceNote: "frictionless",
      description: `A ${p.m1} kg block and ${p.m2} kg block in contact on a frictionless surface pushed by ${p.F} newtons.`,
    }) },

  { type: "mc", id: "F-elevator-down", unit: "F", diff: "m",
    gen: r => ({ m: r.pick([50, 60, 70, 80]), a: r.pick([1, 2, 3]) }),
    text: p => `A ${p.m} kg person stands on a scale in an elevator accelerating downward at ${f1(p.a)} m/s² (g = 10 m/s²). The scale reads:`,
    answer: p => p.m * (10 - p.a), wrong: p => [10 * p.m, p.m * (10 + p.a), p.m * p.a], suffix: "N",
    diagram: p => ({
      type: "elevator",
      massLabel: `${p.m} kg`,
      motionLabel: `a = ${f1(p.a)} m/s²`,
      motionDir: "down",
      scaleLabel: "scale = ?",
      description: `A ${p.m} kilogram person on a scale in an elevator accelerating downward at ${f1(p.a)} m/s².`,
    }) },

  { type: "mc", id: "F-contact-force", unit: "F", diff: "m",
    gen: r => {
      const m1 = r.pick([2, 3, 4]), m2 = r.pick([3, 4, 5, 6]), a = r.pick([1, 2, 3]);
      return { m1, m2, a, F: (m1 + m2) * a };
    },
    ok: p => p.m1 !== p.m2,
    text: p => `A ${f1(p.m1)} kg block and a ${f1(p.m2)} kg block touch on a frictionless table. A ${p.F} N horizontal force pushes the ${f1(p.m1)} kg block toward the ${f1(p.m2)} kg block. The force the ${f1(p.m1)} kg block exerts on the ${f1(p.m2)} kg block is:`,
    answer: p => p.m2 * p.a, wrong: p => [p.m1 * p.a, p.F, p.a], suffix: "N",
    diagram: p => ({
      type: "connected-blocks",
      variant: "push",
      masses: [`${f1(p.m1)} kg`, `${f1(p.m2)} kg`],
      forceLabel: `F = ${p.F} N`,
      contactLabel: "F_c = ?",
      contactIndex: 1,
      surfaceNote: "frictionless",
      description: `Two blocks of ${f1(p.m1)} kg and ${f1(p.m2)} kg pushed together by ${p.F} N; contact force between them is unknown.`,
    }) },

  { type: "mc", id: "F-incline-constant-v", unit: "F", diff: "m",
    gen: r => ({ deg: r.pick([20, 25, 30, 35, 40, 50]) }),
    text: p => `A block slides down a ${p.deg}° incline at constant speed. The coefficient of kinetic friction between block and incline is:`,
    answer: p => Math.tan(p.deg * Math.PI / 180),
    wrong: p => [Math.tan(p.deg * Math.PI / 180) / 2, Math.sin(p.deg * Math.PI / 180), Math.cos(p.deg * Math.PI / 180)], fmt: f2,
    diagram: p => ({
      type: "incline-plane",
      angleDegrees: p.deg,
      massLabel: "m",
      velocityLabel: "constant v",
      motionDir: "down",
      muLabel: "μ_k = ?",
      description: `A block sliding down a ${p.deg}-degree rough incline at constant velocity.`,
    }) },

  { type: "mc", id: "F-wall-friction", unit: "F", diff: "m",
    gen: r => ({ m: r.pick([1, 2, 3, 4]), N: r.pick([40, 50, 60, 80, 100]), mu: r.pick([0.4, 0.5, 0.6]) }),
    ok: p => p.mu * p.N > 11.5 * p.m && p.N !== 10 * p.m,
    text: p => `A ${f1(p.m)} kg block is pressed against a vertical wall by a ${p.N} N horizontal force and stays at rest. The coefficient of static friction is ${f2(p.mu)} (g = 10 m/s²). The friction force on the block is:`,
    correct: p => `${n(10 * p.m)} N`, wrong: p => [`${n(p.mu * p.N)} N`, `${n(p.N)} N`, "0 N"],
    diagram: p => ({
      type: "force-diagram",
      surface: "wall",
      massLabel: `${f1(p.m)} kg`,
      forces: [
        { label: `F = ${p.N} N`, x: p.N, y: 0, role: "applied" },
        { label: "F_N", x: -p.N, y: 0, role: "normal" },
        { label: "f_s = ?", x: 0, y: 10 * p.m, role: "friction" },
        { label: "mg", x: 0, y: -10 * p.m, role: "gravity" },
      ],
      description: `A ${f1(p.m)} kg block pressed against a vertical wall by a ${p.N} N horizontal force, held in place by static friction.`,
    }) },

  { type: "mc", id: "F-incline-net-force", unit: "F", diff: "m",
    gen: r => ({ m: r.pick([2, 3, 4, 5, 6]), ...r.pick([{ deg: 30, s: 0.5, c: Math.sqrt(3) / 2 }, ...TRI]) }),
    text: p => `A ${p.m} kg block sits on a frictionless ${p.deg}° incline${p.deg === 30 ? "" : ` (sin ${p.deg}° = ${f2(p.s)}, cos ${p.deg}° = ${f2(p.c)})`} (g = 10 m/s²). The net force along the incline is:`,
    answer: p => 10 * p.m * p.s,
    wrong: p => [10 * p.m, 10 * p.m * p.c, 0], suffix: "N", fmt: int,
    diagram: p => ({
      type: "incline-plane",
      angleDegrees: p.deg,
      massLabel: `${p.m} kg`,
      muLabel: "frictionless",
      forceDownLabel: "F_net = ?",
      description: `A ${p.m} kg block on a frictionless ${p.deg}-degree incline.`,
    }) },

  { type: "mc", id: "F-planet-gravity-ratio", unit: "F", diff: "m",
    gen: r => ({ M: r.pick([2, 3, 4]), R: r.pick([2, 3]) }),
    ok: p => p.M !== p.R * p.R && new Set([p.M / (p.R * p.R), p.M / p.R, p.M * p.R * p.R, 1 / (p.R * p.R)].map(x => x.toFixed(4))).size === 4,
    text: p => `Planet X has ${WORD[p.M]} Earth’s mass and ${WORD[p.R]} Earth’s radius. Compared with your weight W at Earth’s surface, your weight at Planet X’s surface is:`,
    correct: p => `${n2(p.M / (p.R * p.R))}W`,
    wrong: p => [`${n2(p.M / p.R)}W`, `${n2(p.M * p.R * p.R)}W`, `${n2(1 / (p.R * p.R))}W`],
    diagram: p => ({
      type: "circular-motion",
      variant: "orbit",
      centerLabel: `M_X = ${p.M} M_E`,
      radiusLabel: `R_X = ${p.R} R_E`,
      speedLabel: "W_X = ?",
      description: `Planet X with ${WORD[p.M]} Earth's mass and ${WORD[p.R]} Earth's radius.`,
    }) },

  { type: "mc", id: "F-atwood-tension", unit: "F", diff: "h",
    gen: r => ({ m1: r.pick([2, 3, 4]), m2: r.pick([4, 5, 6, 8]) }), ok: p => p.m1 < p.m2,
    text: p => `A ${f1(p.m1)} kg mass and a ${f1(p.m2)} kg mass hang from opposite ends of a light string over a frictionless pulley (g = 10 m/s²). The tension in the string is:`,
    answer: p => 20 * p.m1 * p.m2 / (p.m1 + p.m2), wrong: p => [10 * p.m1, 5 * (p.m1 + p.m2), 10 * p.m2], suffix: "N",
    diagram: p => ({
      type: "pulley-system",
      variant: "atwood",
      m1Label: `${f1(p.m1)} kg`,
      m2Label: `${f1(p.m2)} kg`,
      tensionLabel: "T = ?",
      pulleyLabel: "ideal pulley",
      description: `An Atwood machine with ${f1(p.m1)} kg and ${f1(p.m2)} kg masses over a frictionless pulley.`,
    }) },

  { type: "mc", id: "F-atwood-acceleration-mc", unit: "F", diff: "h",
    gen: r => ({ m1: r.pick([1, 2, 3, 4]), m2: r.pick([3, 4, 5, 6]), g: 10 }),
    ok: p => p.m2 > p.m1,
    text: p => `Masses of ${p.m1} kg and ${p.m2} kg hang from a light string over a frictionless pulley. Their acceleration (g = ${n(p.g)} m/s²) is:`,
    answer: p => p.g * (p.m2 - p.m1) / (p.m1 + p.m2),
    wrong: p => [p.g * (p.m2 - p.m1) / (2 * (p.m1 + p.m2)), p.g / 2, p.g], suffix: "m/s²",
    diagram: p => ({
      type: "pulley-system",
      variant: "atwood",
      m1Label: `${p.m1} kg`,
      m2Label: `${p.m2} kg`,
      accelLabel: "a = ?",
      pulleyLabel: "ideal pulley",
      description: `An Atwood machine with ${p.m1} kg and ${p.m2} kg hanging masses over an ideal pulley.`,
    }) },

  { type: "mc", id: "F-static-friction-below-max", unit: "F", diff: "h",
    gen: r => ({ m: r.pick([2, 4, 5, 6]), muS: r.pick([0.4, 0.5, 0.6]), F: r.pick([4, 6, 8, 12]) }),
    ok: p => p.F < p.muS * 10 * p.m - 2 && dp(p.muS * 10 * p.m, 1) && p.F !== p.muS * 10 * p.m,
    text: p => `A ${p.m} kg crate rests on a horizontal floor with static friction coefficient μs = ${f2(p.muS)} (g = 10 m/s²). A ${p.F} N horizontal push is applied and the crate does not move. What is the magnitude of the static friction force on the crate?`,
    answer: p => p.F,
    wrong: p => [p.muS * 10 * p.m, 10 * p.m, 0], suffix: "N",
    diagram: p => ({
      type: "force-diagram",
      surface: "floor",
      massLabel: `${p.m} kg`,
      muLabel: `μ_s = ${f2(p.muS)} (at rest)`,
      forces: [
        { label: `F = ${p.F} N`, x: p.F, y: 0, role: "applied" },
        { label: "f_s = ?", x: -p.F, y: 0, role: "friction" },
        { label: `F_N`, x: 0, y: 10 * p.m, role: "normal" },
        { label: `mg`, x: 0, y: -10 * p.m, role: "gravity" },
      ],
      description: `A ${p.m} kg crate at rest under a ${p.F} N horizontal push on a floor with μs = ${f2(p.muS)}.`,
    }) },

  { type: "mc", id: "F-angled-pull-normal-force", unit: "F", diff: "h",
    gen: r => ({ m: r.pick([4, 5, 6, 8]), F: r.pick([10, 15, 20, 25]), ...r.pick(TRI) }),
    ok: p => 10 * p.m > p.F * p.s + 5,
    text: p => `A ${p.m} kg sled is pulled across a level floor by a ${p.F} N rope angled ${p.deg}° above the horizontal (sin ${p.deg}° = ${f2(p.s)}, cos ${p.deg}° = ${f2(p.c)}, g = 10 m/s²). The normal force exerted by the floor on the sled is:`,
    answer: p => 10 * p.m - p.F * p.s,
    wrong: p => [10 * p.m, 10 * p.m + p.F * p.s, 10 * p.m - p.F * p.c], suffix: "N",
    diagram: p => ({
      type: "force-diagram",
      surface: "floor",
      massLabel: `${p.m} kg`,
      forces: [
        { label: `F = ${p.F} N`, x: p.F * p.c, y: p.F * p.s, role: "applied", angleLabel: `${p.deg}°` },
        { label: "F_N = ?", x: 0, y: 10 * p.m - p.F * p.s, role: "normal" },
        { label: "mg", x: 0, y: -10 * p.m, role: "gravity" },
      ],
      description: `A ${p.m} kg sled pulled by a ${p.F} N rope angled ${p.deg} degrees above the horizontal.`,
    }) },

  { type: "mc", id: "F-orbit-speed-radius", unit: "F", diff: "h",
    gen: r => ({ k: r.pick([4, 9]) }),
    text: p => `Satellite A orbits a planet in a circle of radius R, and identical Satellite B orbits in a circle of radius ${p.k}R. Compared with Satellite A’s orbital speed, Satellite B’s orbital speed is:`,
    correct: p => ({ 4: "half as large", 9: "one-third as large" })[p.k],
    wrong: p => ({ 4: ["one-quarter as large", "twice as large", "four times as large"], 9: ["one-ninth as large", "three times as large", "nine times as large"] })[p.k],
    diagram: p => ({
      type: "circular-motion",
      variant: "orbit",
      speedLabel: "v_B = ?",
      inwardLabel: "F_g",
      radiusLabel: `R or ${p.k}R`,
      centerLabel: "planet",
      description: `Circular orbit around a planet comparing radius R and radius ${p.k}R.`,
    }) },

  // ------------------------------------------------------------------ 35 new free response
  { type: "frq", id: "F-net-force", unit: "F", diff: "e", label: "N",
    gen: r => ({ m: r.pick([2, 3, 4, 5, 8, 10, 12]), a: r.pick([1.5, 2, 2.5, 3, 4]) }),
    text: p => `A ${n(p.m)} kg cart accelerates at ${n(p.a)} m/s² along a level track. What is the magnitude of the net force on it?`,
    answer: p => p.m * p.a,
    diagram: p => ({
      type: "force-diagram",
      surface: "floor",
      massLabel: `${n(p.m)} kg`,
      accelLabel: `a = ${n(p.a)} m/s²`,
      accelDir: "right",
      forces: [
        { label: "F_net = ?", x: p.m * p.a, y: 0, role: "applied" },
        { label: "F_N", x: 0, y: 10 * p.m, role: "normal" },
        { label: "mg", x: 0, y: -10 * p.m, role: "gravity" },
      ],
      description: `Force diagram of a ${n(p.m)} kg cart accelerating rightward at ${n(p.a)} m/s².`,
    }) },

  { type: "frq", id: "F-kinetic-friction-force", unit: "F", diff: "e", label: "N",
    gen: r => ({ m: r.pick([5, 10, 15, 20, 25]), mu: r.pick([0.1, 0.2, 0.25, 0.3, 0.4]) }),
    text: p => `A ${p.m} kg crate slides across a level floor. The coefficient of kinetic friction is ${f2(p.mu)} (g = 10 m/s²). What is the magnitude of the friction force on the crate?`,
    answer: p => rnd(p.mu * 10 * p.m),
    diagram: p => ({
      type: "force-diagram",
      surface: "floor",
      massLabel: `${p.m} kg`,
      muLabel: `μ_k = ${f2(p.mu)}`,
      forces: [
        { label: "F_N", x: 0, y: 10 * p.m, role: "normal" },
        { label: "mg", x: 0, y: -10 * p.m, role: "gravity" },
        { label: "f_k = ?", x: -p.mu * 10 * p.m, y: 0, role: "friction" },
      ],
      description: `Free-body diagram of a ${p.m} kg crate sliding on a rough floor with μ_k = ${f2(p.mu)}.`,
    }) },

  { type: "frq", id: "F-hookes-law", unit: "F", diff: "e", label: "N",
    gen: r => ({ k: r.pick([50, 100, 200, 400, 500]), x: r.pick([0.05, 0.1, 0.2, 0.25]) }),
    text: p => `A spring with spring constant ${p.k} N/m is stretched ${f2(p.x)} m from its natural length. What is the magnitude of the force it exerts?`,
    answer: p => p.k * p.x,
    diagram: p => ({
      type: "oscillation",
      amplitude: p.x,
      stretched: true,
      kLabel: `k = ${p.k} N/m`,
      dimLabel: `x = ${f2(p.x)} m`,
      description: `A spring with constant ${p.k} N/m stretched ${f2(p.x)} m from equilibrium.`,
    }) },

  { type: "frq", id: "F-grav-force-scaling", unit: "F", diff: "e", label: "N",
    gen: r => ({ F: r.pick([36, 72, 90, 108, 144, 180]), d: r.pick([2, 3]) }),
    text: p => `Two asteroids attract each other with a gravitational force of ${p.F} N when separated by distance d. What is the gravitational force between them when their center-to-center distance increases to ${p.d}d?`,
    answer: p => p.F / (p.d * p.d),
    diagram: p => ({
      type: "linear-motion",
      variant: "horizontal",
      objects: [
        { label: "m₁", xFrac: 0.28 },
        { label: "m₂", xFrac: 0.72 },
      ],
      distanceLabel: `d → ${p.d}d`,
      noteLabel: `F = ${p.F} N → F' = ?`,
      description: `Two asteroids initially separated by d attracting with ${p.F} N, then moved to ${p.d}d.`,
    }) },

  { type: "frq", id: "F-connected-blocks-equal-accel", unit: "F", diff: "e", label: "m/s²",
    gen: r => {
      const m1 = r.pick([2, 3, 4]), m2 = r.pick([1, 2, 4]), a = r.pick([2, 3, 4, 5]);
      return { m1, m2, a, F: (m1 + m2) * a };
    },
    text: p => `A ${p.m1} kg block and a ${p.m2} kg block are tied together by a light string on a frictionless table and pulled horizontally with a ${p.F} N force. What is the acceleration of the two-block system?`,
    answer: p => p.a,
    diagram: p => ({
      type: "connected-blocks",
      variant: "string",
      masses: [`${p.m1} kg`, `${p.m2} kg`],
      forceLabel: `F = ${p.F} N`,
      tensionLabel: "string",
      surfaceNote: "frictionless",
      description: `Two blocks of ${p.m1} kg and ${p.m2} kg connected by a light string and pulled by a ${p.F} N force.`,
    }) },

  { type: "frq", id: "F-mass-from-accel-graph", unit: "F", diff: "e", label: "kg",
    gen: r => ({ m: r.pick([2, 4, 5, 8]), F: r.pick([20, 40]) }),
    text: p => `A graph of net force versus acceleration for a lab cart is a straight line through the origin passing through (${p.F / p.m} m/s², ${p.F} N). What is the mass of the cart?`,
    answer: p => p.m,
    diagram: p => ({
      type: "xy-graph",
      yLabel: "F_net (N)",
      xLabel: "acceleration a (m/s²)",
      shadeArea: false,
      points: [
        { x: 0, y: 0 },
        { x: p.F / p.m, y: p.F, label: `(${p.F / p.m}, ${p.F})` },
      ],
      xTicks: [{ value: 0, label: "0" }, { value: p.F / p.m, label: `${p.F / p.m}` }],
      yTicks: [{ value: p.F, label: `${p.F}` }],
      description: `Linear net force vs acceleration graph through the origin and (${p.F / p.m} m/s², ${p.F} N).`,
    }) },

  { type: "frq", id: "F-vertical-lift-two-blocks", unit: "F", diff: "e", label: "N",
    gen: r => ({ m1: r.pick([2, 3, 4]), m2: r.pick([1, 2, 3]) }),
    text: p => `A ${p.m1} kg block hangs at rest beneath a ${p.m2} kg block connected by a vertical string attached to the ceiling (g = 10 m/s²). What is the tension in the upper string attached to the ceiling?`,
    answer: p => 10 * (p.m1 + p.m2),
    diagram: p => ({
      type: "connected-blocks",
      variant: "hanging",
      masses: [`${p.m2} kg`, `${p.m1} kg`],
      upperLabel: "T_upper = ?",
      description: `Two vertically hanging blocks (${p.m2} kg upper, ${p.m1} kg lower) suspended from the ceiling.`,
    }) },

  { type: "frq", id: "F-elevator-up", unit: "F", diff: "m", label: "N",
    gen: r => ({ m: r.int(40, 90, 5), a: r.pick([1, 2, 3, 4]) }),
    text: p => `A ${p.m} kg person stands on a scale in an elevator accelerating upward at ${f1(p.a)} m/s² (g = 10 m/s²). What does the scale read?`,
    answer: p => p.m * (10 + p.a),
    diagram: p => ({
      type: "elevator",
      massLabel: `${p.m} kg`,
      motionLabel: `a = ${f1(p.a)} m/s²`,
      motionDir: "up",
      scaleLabel: "scale = ?",
      description: `A ${p.m} kg person on a scale in an elevator accelerating upward at ${f1(p.a)} m/s².`,
    }) },

  { type: "frq", id: "F-planet-g", unit: "F", diff: "m", label: "m/s²",
    gen: r => { const [M, R] = r.pick([[2, 2], [1, 2], [8, 2], [2, 1], [4, 4]]); return { M, R }; },
    text: p => `A planet has ${p.M === 1 ? "the same mass as Earth" : `${WORD[p.M]} Earth’s mass`} and ${p.R === 1 ? "the same radius as Earth" : `${WORD[p.R]} Earth’s radius`}. If g at Earth’s surface is 10 m/s², what is the free-fall acceleration at the planet’s surface?`,
    answer: p => 10 * p.M / (p.R * p.R),
    diagram: p => ({
      type: "circular-motion",
      variant: "orbit",
      centerLabel: `M = ${p.M} M_E`,
      radiusLabel: `R = ${p.R} R_E`,
      speedLabel: "g = ?",
      description: `A planet with mass ${p.M} M_E and radius ${p.R} R_E.`,
    }) },

  { type: "frq", id: "F-incline-accel", unit: "F", diff: "m", label: "m/s²",
    gen: r => ({ m: r.pick([2, 3, 4, 5, 6, 8]), mu: r.pick([0.1, 0.2, 0.25, 0.3, 0.5]), ...r.pick(TRI) }),
    ok: p => 10 * (p.s - p.mu * p.c) > 0.5,
    text: p => `A ${f1(p.m)} kg block slides down a ${p.deg}° incline with μk = ${f2(p.mu)} (sin ${p.deg}° = ${f2(p.s)}, cos ${p.deg}° = ${f2(p.c)}, g = 10 m/s²). What is its acceleration down the incline?`,
    answer: p => 10 * (p.s - p.mu * p.c),
    diagram: p => ({
      type: "incline-plane",
      angleDegrees: p.deg,
      massLabel: `${f1(p.m)} kg`,
      muLabel: `μ_k = ${f2(p.mu)}`,
      forceDownLabel: "a = ?",
      description: `A ${f1(p.m)} kg block sliding down a ${p.deg}-degree rough incline with μk = ${f2(p.mu)}.`,
    }) },

  { type: "frq", id: "F-incline-hold-force", unit: "F", diff: "m", label: "N",
    gen: r => ({ m: r.pick([2, 3, 4, 5, 8, 10]), ...r.pick(TRI) }),
    text: p => `A ${p.m} kg block rests on a frictionless ${p.deg}° incline (sin ${p.deg}° = ${f2(p.s)}, cos ${p.deg}° = ${f2(p.c)}, g = 10 m/s²). What force parallel to the incline would hold it in place?`,
    answer: p => 10 * p.m * p.s,
    diagram: p => ({
      type: "incline-plane",
      angleDegrees: p.deg,
      massLabel: `${p.m} kg`,
      muLabel: "frictionless",
      forceUpLabel: "F_hold = ?",
      description: `A ${p.m} kg block held at rest on a frictionless ${p.deg}-degree incline.`,
    }) },

  { type: "frq", id: "F-bucket-tension", unit: "F", diff: "m", label: "N",
    gen: r => ({ m: r.pick([2, 4, 5, 8, 10]), a: r.pick([0.5, 1, 1.5, 2, 3]) }),
    text: p => `A ${p.m} kg bucket is lifted by a rope with an upward acceleration of ${n(p.a)} m/s² (g = 10 m/s²). What is the tension in the rope?`,
    answer: p => p.m * (10 + p.a),
    diagram: p => ({
      type: "elevator",
      style: "bucket",
      massLabel: `${p.m} kg`,
      cableLabel: "T = ?",
      motionLabel: `a = ${n(p.a)} m/s²`,
      motionDir: "up",
      description: `A ${p.m} kg bucket lifted upward by a rope with acceleration ${n(p.a)} m/s².`,
    }) },

  { type: "frq", id: "F-curve-friction-force", unit: "F", diff: "m", label: "N",
    gen: r => ({ m: r.pick([800, 1000, 1200, 1500]), v: r.pick([10, 12, 15, 20]), rad: r.pick([25, 40, 50, 80]) }),
    ok: p => isInt(p.m * p.v * p.v / p.rad),
    text: p => `A ${p.m} kg car rounds a flat circular curve of radius ${p.rad} m at a constant speed of ${p.v} m/s. What horizontal static friction force acts on the car?`,
    answer: p => p.m * p.v * p.v / p.rad,
    diagram: p => ({
      type: "circular-motion",
      variant: "flat-curve",
      speedLabel: `v = ${p.v} m/s`,
      inwardLabel: "f_s = ?",
      radiusLabel: `r = ${p.rad} m`,
      centerLabel: `${p.m} kg`,
      description: `Top-down view of a ${p.m} kg car rounding a flat curve of radius ${p.rad} m at ${p.v} m/s.`,
    }) },

  { type: "frq", id: "F-hill-crest-normal", unit: "F", diff: "m", label: "N",
    gen: r => ({ m: r.pick([800, 1000, 1200]), R: r.pick([40, 50, 80, 100]), v: r.pick([10, 15, 20]) }),
    ok: p => 10 - p.v * p.v / p.R >= 1 && isInt(p.m * (10 - p.v * p.v / p.R)),
    text: p => `A ${p.m} kg car drives over the top of a circular hill of radius ${p.R} m at ${p.v} m/s (g = 10 m/s²). What is the normal force exerted by the road on the car at the crest?`,
    answer: p => p.m * (10 - p.v * p.v / p.R),
    diagram: p => ({
      type: "circular-motion",
      variant: "hill",
      massLabel: `${p.m} kg`,
      speedLabel: `v = ${p.v} m/s`,
      radiusLabel: `R = ${p.R} m`,
      description: `A ${p.m} kg car passing the crest of a circular hill of radius ${p.R} m at ${p.v} m/s.`,
    }) },

  { type: "frq", id: "F-net-force-from-motion", unit: "F", diff: "m", label: "N",
    gen: r => ({ m: r.pick([3, 4, 5, 6, 8]), v1: r.pick([2, 4, 6]), v2: r.pick([10, 14, 18, 22]), t: r.pick([2, 4]) }),
    text: p => `A ${p.m} kg object speeds up uniformly from ${p.v1} m/s to ${p.v2} m/s in ${p.t} s. What is the magnitude of the net force acting on it?`,
    answer: p => p.m * (p.v2 - p.v1) / p.t,
    diagram: p => ({
      type: "linear-motion",
      variant: "horizontal",
      massLabel: `${p.m} kg`,
      initialLabel: `${p.v1} m/s`,
      finalLabel: `${p.v2} m/s (t = ${p.t} s)`,
      forceLabel: "F_net = ?",
      description: `A ${p.m} kg object speeding up uniformly from ${p.v1} m/s to ${p.v2} m/s in ${p.t} s.`,
    }) },

  { type: "frq", id: "F-spring-stretch-from-mass", unit: "F", diff: "m", label: "m",
    gen: r => ({ m: r.pick([0.5, 1, 1.5, 2, 3]), k: r.pick([50, 100, 200]) }),
    ok: p => dp(10 * p.m / p.k, 3),
    text: p => `A ${n(p.m)} kg block hangs in equilibrium from a vertical spring of spring constant ${p.k} N/m (g = 10 m/s²). How far does the spring stretch?`,
    answer: p => 10 * p.m / p.k,
    diagram: p => ({
      type: "oscillation",
      orientation: "vertical",
      amplitude: 1,
      massLabel: `${n(p.m)} kg`,
      kLabel: `k = ${p.k} N/m`,
      dimLabel: "Δx = ?",
      description: `A ${n(p.m)} kg block hanging in equilibrium from a vertical spring with k = ${p.k} N/m.`,
    }) },

  { type: "frq", id: "F-table-pulley-tension", unit: "F", diff: "m", label: "N",
    gen: r => {
      const m1 = r.pick([2, 3, 4, 6]), m2 = r.pick([1, 2, 3, 4]);
      return { m1, m2 };
    },
    ok: p => dp(10 * p.m1 * p.m2 / (p.m1 + p.m2), 2),
    text: p => `A ${p.m1} kg block on a frictionless horizontal table is tied by a light string over a frictionless pulley to a hanging ${p.m2} kg block (g = 10 m/s²). What is the tension in the string?`,
    answer: p => 10 * p.m1 * p.m2 / (p.m1 + p.m2),
    diagram: p => ({
      type: "pulley-system",
      variant: "table",
      m1Label: `${p.m1} kg`,
      m2Label: `${p.m2} kg`,
      muLabel: "frictionless",
      tensionLabel: "T = ?",
      description: `A ${p.m1} kg block on a frictionless table connected over a pulley to a hanging ${p.m2} kg block.`,
    }) },

  { type: "frq", id: "F-crate-accel", unit: "F", diff: "h", label: "m/s²",
    gen: r => {
      const m = r.pick([8, 10, 12, 15, 20]), mu = r.pick([0.1, 0.2, 0.25, 0.3, 0.4]), a = r.pick([1, 1.5, 2, 2.5, 3]);
      return { m, mu, a, F: rnd(m * (a + 10 * mu), 2) };
    },
    example: { m: 12, mu: 0.3, a: 2, F: 60 },
    text: p => `A ${p.m} kg crate is pushed across a floor by a ${n(p.F)} N horizontal force. The coefficient of kinetic friction is ${f2(p.mu)} (g = 10 m/s²). What is the crate’s acceleration?`,
    answer: p => p.a,
    diagram: p => ({
      type: "force-diagram",
      surface: "floor",
      massLabel: `${p.m} kg`,
      muLabel: `μ_k = ${f2(p.mu)}`,
      accelLabel: "a = ?",
      accelDir: "right",
      forces: [
        { label: `F = ${n(p.F)} N`, x: p.F, y: 0, role: "applied" },
        { label: "f_k", x: -10 * p.mu * p.m, y: 0, role: "friction" },
        { label: "F_N", x: 0, y: 10 * p.m, role: "normal" },
        { label: "mg", x: 0, y: -10 * p.m, role: "gravity" },
      ],
      description: `A ${p.m} kg crate pushed with ${n(p.F)} N across a rough floor with μk = ${f2(p.mu)}.`,
    }) },

  { type: "frq", id: "F-atwood-tension-frq", unit: "F", diff: "h", label: "N",
    gen: r => { const [m1, m2] = r.pick([[4, 6], [2, 3], [3, 6], [2, 8], [6, 12], [4, 12], [1, 4], [5, 20]]); return { m1, m2 }; },
    text: p => `A ${f1(p.m1)} kg mass and a ${f1(p.m2)} kg mass hang from opposite ends of a light string over a frictionless pulley (g = 10 m/s²). What is the tension in the string?`,
    answer: p => 20 * p.m1 * p.m2 / (p.m1 + p.m2),
    diagram: p => ({
      type: "pulley-system",
      variant: "atwood",
      m1Label: `${f1(p.m1)} kg`,
      m2Label: `${f1(p.m2)} kg`,
      tensionLabel: "T = ?",
      description: `An Atwood machine with ${f1(p.m1)} kg and ${f1(p.m2)} kg masses.`,
    }) },

  { type: "frq", id: "F-slide-stop-distance", unit: "F", diff: "h", label: "m",
    gen: r => ({ m: r.pick([1, 2, 3, 5]), mu: r.pick([0.2, 0.25, 0.4, 0.5]), v: r.pick([4, 5, 6, 8, 10]) }),
    ok: p => dp(p.v * p.v / (20 * p.mu), 2),
    text: p => `A ${p.m} kg block slides along a level floor with an initial speed of ${p.v} m/s. The coefficient of kinetic friction is ${f2(p.mu)} (g = 10 m/s²). How far does it slide before stopping?`,
    answer: p => p.v * p.v / (20 * p.mu),
    diagram: p => ({
      type: "force-diagram",
      surface: "floor",
      massLabel: `${p.m} kg`,
      muLabel: `μ_k = ${f2(p.mu)}`,
      displacementLabel: "Δx = ?",
      forces: [
        { label: "f_k", x: -10 * p.mu * p.m, y: 0, role: "friction" },
        { label: "F_N", x: 0, y: 10 * p.m, role: "normal" },
        { label: "mg", x: 0, y: -10 * p.m, role: "gravity" },
      ],
      description: `A ${p.m} kg block sliding to a stop on a rough floor with μk = ${f2(p.mu)}.`,
    }) },

  { type: "frq", id: "F-table-pulley", unit: "F", diff: "h", label: "m/s²",
    gen: r => ({ m1: r.pick([1, 2, 3, 4, 5, 6, 8]), m2: r.pick([1, 2, 3, 4, 5]) }),
    ok: p => dp(10 * p.m2 / (p.m1 + p.m2), 2),
    text: p => `A ${n(p.m1)} kg block on a frictionless horizontal table is connected by a light string over a frictionless pulley to a ${n(p.m2)} kg block hanging over the edge (g = 10 m/s²). What is the acceleration of the blocks?`,
    answer: p => 10 * p.m2 / (p.m1 + p.m2),
    diagram: p => ({
      type: "pulley-system",
      variant: "table",
      m1Label: `${n(p.m1)} kg`,
      m2Label: `${n(p.m2)} kg`,
      muLabel: "frictionless",
      description: `A ${n(p.m1)} kg table block connected over an ideal pulley to a hanging ${n(p.m2)} kg block.`,
    }) },

  { type: "frq", id: "F-pull-up-incline", unit: "F", diff: "h", label: "N",
    gen: r => ({ m: r.pick([2, 3, 4, 5, 8]), mu: r.pick([0.1, 0.2, 0.25, 0.5]), ...r.pick(TRI) }),
    text: p => `A ${p.m} kg block is pulled up a ${p.deg}° incline at constant speed by a force parallel to the incline. The coefficient of kinetic friction is ${f2(p.mu)} (sin ${p.deg}° = ${f2(p.s)}, cos ${p.deg}° = ${f2(p.c)}, g = 10 m/s²). What is the magnitude of the pulling force?`,
    answer: p => 10 * p.m * (p.s + p.mu * p.c),
    diagram: p => ({
      type: "incline-plane",
      angleDegrees: p.deg,
      massLabel: `${p.m} kg`,
      muLabel: `μ_k = ${f2(p.mu)} (const v)`,
      forceUpLabel: "F_pull = ?",
      description: `A ${p.m} kg block pulled at constant speed up a rough ${p.deg}-degree incline with μk = ${f2(p.mu)}.`,
    }) },

  { type: "frq", id: "F-three-blocks", unit: "F", diff: "h", label: "N",
    gen: r => ({ m1: r.pick([1, 2, 3, 4]), m2: r.pick([1, 2, 3, 4]), m3: r.pick([1, 2, 3, 4]), F: r.pick([12, 18, 20, 24, 30, 36]) }),
    ok: p => dp(p.m3 * p.F / (p.m1 + p.m2 + p.m3), 2),
    text: p => `Three blocks of ${p.m1} kg, ${p.m2} kg and ${p.m3} kg sit in contact in a row on a frictionless table. A ${p.F} N horizontal force pushes on the ${p.m1} kg block. What force does the ${p.m2} kg block exert on the ${p.m3} kg block?`,
    answer: p => p.m3 * p.F / (p.m1 + p.m2 + p.m3),
    diagram: p => ({
      type: "connected-blocks",
      variant: "push",
      masses: [`${p.m1} kg`, `${p.m2} kg`, `${p.m3} kg`],
      forceLabel: `F = ${p.F} N`,
      contactLabel: "F_23 = ?",
      contactIndex: 2,
      surfaceNote: "frictionless",
      description: `Three touching blocks (${p.m1} kg, ${p.m2} kg, ${p.m3} kg) pushed by ${p.F} N on a frictionless table.`,
    }) },

  { type: "frq", id: "F-incline-pulley", unit: "F", diff: "h", label: "m/s²",
    gen: r => ({ m1: r.pick([2, 3, 4, 5, 6]), m2: r.pick([2, 3, 4, 5, 6, 8]) }),
    ok: p => 10 * p.m2 - 5 * p.m1 > 0 && dp((10 * p.m2 - 5 * p.m1) / (p.m1 + p.m2), 2),
    text: p => `A ${p.m1} kg block on a frictionless 30° incline is connected by a light string over a frictionless pulley at the top of the incline to a ${p.m2} kg block hanging vertically (g = 10 m/s², sin 30° = 0.50). What is the acceleration of the blocks?`,
    answer: p => (10 * p.m2 - 5 * p.m1) / (p.m1 + p.m2),
    diagram: p => ({
      type: "pulley-system",
      variant: "incline",
      angleDegrees: 30,
      m1Label: `${p.m1} kg`,
      m2Label: `${p.m2} kg`,
      description: `A ${p.m1} kg block on a frictionless 30-degree incline connected over an apex pulley to a hanging ${p.m2} kg block.`,
    }) },

  { type: "frq", id: "F-solve-mass-from-friction-equation", unit: "F", diff: "h", label: "kg",
    gen: r => {
      const m = r.pick([5, 10, 15, 20]), mu = r.pick([0.1, 0.2, 0.3]), a = r.pick([1, 2, 3]);
      return { m, mu, a, F: m * (a + 10 * mu) };
    },
    example: { m: 10, mu: 0.2, a: 2, F: 40 },
    text: p => `Using Fₐₚₚ − μₖmg = ma with g = 10 m/s², solve for m if Fₐₚₚ = ${p.F} N, μₖ = ${f1(p.mu)}, and a = ${f1(p.a)} m/s².`,
    answer: p => p.F / (p.a + 10 * p.mu) },

  { type: "frq", id: "F-two-blocks-with-friction", unit: "F", diff: "h", label: "m/s²",
    gen: r => ({
      mt: r.pick([1, 2, 3]), mb: r.pick([4, 5, 6]),
      muS: r.pick([0.3, 0.4, 0.5]), muK: r.pick([0.2, 0.3]), F: r.pick([20, 25, 30, 35, 40, 50]),
    }),
    text: p => `A ${p.mt} kg block rests on top of a ${p.mb} kg block on a frictionless horizontal table. The coefficient of static friction between the two blocks is ${f1(p.muS)}, and kinetic friction is ${f1(p.muK)} (g = 10 m/s²). If a horizontal force of ${p.F} N is applied to the bottom ${p.mb} kg block, what is the acceleration of the ${p.mb} kg block?`,
    answer: p => p.F <= p.muS * (p.mt + p.mb) * 10
      ? p.F / (p.mt + p.mb)
      : (p.F - p.muK * p.mt * 10) / p.mb,
    diagram: p => ({
      type: "connected-blocks",
      variant: "stacked",
      masses: [`${p.mt} kg`, `${p.mb} kg`],
      forceLabel: `F = ${p.F} N`,
      muLabel: `μ_s = ${f1(p.muS)}, μ_k = ${f1(p.muK)}`,
      description: `A ${p.mt} kg block stacked atop a ${p.mb} kg block pushed by ${p.F} N on a frictionless table.`,
    }) },

  { type: "frq", id: "F-conical-pendulum-speed", unit: "F", diff: "h", label: "m/s",
    gen: r => ({ m: r.pick([0.2, 0.5, 1, 2]), L: r.pick([0.8, 1, 1.2, 1.5, 2]), ...r.pick(TRI) }),
    text: p => `A conical pendulum consists of a ${n(p.m)} kg bob attached to a ${f1(p.L)} m string swinging in a horizontal circle such that the string makes a ${p.deg}° angle with the vertical (cos ${p.deg}° = ${f2(p.c)}, sin ${p.deg}° = ${f2(p.s)}, g = 10 m/s²). What is the speed of the bob?`,
    answer: p => rnd(Math.sqrt(10 * p.L * p.s ** 2 / p.c), 2),
    diagram: p => ({
      type: "circular-motion",
      variant: "conical",
      angleDegrees: p.deg,
      lengthLabel: `L = ${f1(p.L)} m`,
      massLabel: `${n(p.m)} kg`,
      description: `Conical pendulum of length ${f1(p.L)} m making a ${p.deg}-degree angle with vertical.`,
    }) },

  { type: "frq", id: "F-connected-blocks-tension", unit: "F", diff: "h", label: "N",
    gen: r => {
      const m1 = r.pick([2, 3, 4, 5]), m2 = r.pick([1, 2, 3, 4]), a = r.pick([1, 2, 3]);
      return { m1, m2, a, F: a * (m1 + m2) };
    },
    text: p => `A ${p.m1} kg block and a ${p.m2} kg block sit on a frictionless table, joined by a light string. A ${p.F} N horizontal force pulls the ${p.m1} kg block directly away from the ${p.m2} kg block. What is the tension in the string?`,
    answer: p => p.m2 * p.F / (p.m1 + p.m2),
    diagram: p => ({
      type: "connected-blocks",
      variant: "string",
      masses: [`${p.m1} kg`, `${p.m2} kg`],
      forceLabel: `F = ${p.F} N`,
      tensionLabel: "T = ?",
      surfaceNote: "frictionless",
      description: `A ${p.m1} kg block and ${p.m2} kg block connected by a taut string pulled by ${p.F} N.`,
    }) },

  { type: "frq", id: "F-vector-two-forces-perp", unit: "F", diff: "h", label: "m/s²",
    gen: r => {
      const [a, b, c] = r.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17]]);
      const k = r.pick([1, 2, 3]), m = r.pick([2, 4, 5]);
      return { F1: a * k, F2: b * k, Fnet: c * k, m };
    },
    ok: p => dp(p.Fnet / p.m, 2),
    text: p => `Two horizontal forces act on a ${p.m} kg object on a frictionless surface: ${p.F1} N east and ${p.F2} N north. What is the magnitude of the object’s acceleration?`,
    answer: p => p.Fnet / p.m,
    diagram: p => ({
      type: "vector-addition",
      x: p.F1,
      y: p.F2,
      xLabel: `F_1 = ${p.F1} N east`,
      yLabel: `F_2 = ${p.F2} N north`,
      resultLabel: "F_net = ?",
      description: `Perpendicular horizontal forces of ${p.F1} N east and ${p.F2} N north acting on a ${p.m} kg object.`,
    }) },

  { type: "frq", id: "F-elevator-braking-tension", unit: "F", diff: "h", label: "N",
    gen: r => ({ m: r.pick([400, 500, 600, 800]), v: r.pick([4, 6, 8, 10]), t: r.pick([2, 4, 5]) }),
    ok: p => isInt(p.m * (10 + p.v / p.t)),
    text: p => `A ${p.m} kg elevator moving downward at ${p.v} m/s slows uniformly to rest in ${p.t} s (g = 10 m/s²). What is the tension in its cable while braking?`,
    answer: p => p.m * (10 + p.v / p.t),
    diagram: p => ({
      type: "elevator",
      massLabel: `${p.m} kg`,
      cableLabel: "T = ?",
      motionLabel: `${p.v} m/s → 0 in ${p.t} s`,
      motionDir: "down",
      description: `A ${p.m} kg elevator moving downward at ${p.v} m/s and braking uniformly to rest in ${p.t} s.`,
    }) },

  { type: "frq", id: "F-angled-pull-friction-accel", unit: "F", diff: "h", label: "m/s²",
    gen: r => ({ m: r.pick([4, 5, 6, 8]), F: r.pick([20, 25, 30, 40]), mu: r.pick([0.2, 0.25, 0.3]), ...r.pick(TRI) }),
    ok: p => {
      const N = 10 * p.m - p.F * p.s;
      const net = p.F * p.c - p.mu * N;
      return N > 10 && net > 2 && dp(net / p.m, 2);
    },
    text: p => `A ${p.m} kg crate is pulled across a rough horizontal floor (μk = ${f2(p.mu)}) by a ${p.F} N rope directed ${p.deg}° above the horizontal (sin ${p.deg}° = ${f2(p.s)}, cos ${p.deg}° = ${f2(p.c)}, g = 10 m/s²). What is the crate’s horizontal acceleration?`,
    answer: p => (p.F * p.c - p.mu * (10 * p.m - p.F * p.s)) / p.m,
    diagram: p => ({
      type: "force-diagram",
      surface: "floor",
      massLabel: `${p.m} kg`,
      muLabel: `μ_k = ${f2(p.mu)}`,
      accelLabel: "a = ?",
      accelDir: "right",
      forces: [
        { label: `F = ${p.F} N`, x: p.F * p.c, y: p.F * p.s, role: "applied", angleLabel: `${p.deg}°` },
        { label: "f_k", x: -p.mu * (10 * p.m - p.F * p.s), y: 0, role: "friction" },
        { label: "F_N", x: 0, y: 10 * p.m - p.F * p.s, role: "normal" },
        { label: "mg", x: 0, y: -10 * p.m, role: "gravity" },
      ],
      description: `A ${p.m} kg crate pulled across a rough floor at ${p.deg} degrees above horizontal by a ${p.F} N rope.`,
    }) },

  { type: "frq", id: "F-table-pulley-friction", unit: "F", diff: "h", label: "m/s²",
    gen: r => ({ m1: r.pick([4, 5, 6, 8]), m2: r.pick([3, 4, 5, 6]), mu: r.pick([0.2, 0.25, 0.5]) }),
    ok: p => 10 * (p.m2 - p.mu * p.m1) > 2 && dp(10 * (p.m2 - p.mu * p.m1) / (p.m1 + p.m2), 2),
    text: p => `A ${p.m1} kg block sits on a rough horizontal table (μk = ${f2(p.mu)}) and is connected by a light string over a frictionless pulley to a hanging ${p.m2} kg block (g = 10 m/s²). What is the acceleration of the blocks?`,
    answer: p => 10 * (p.m2 - p.mu * p.m1) / (p.m1 + p.m2),
    diagram: p => ({
      type: "pulley-system",
      variant: "table",
      m1Label: `${p.m1} kg`,
      m2Label: `${p.m2} kg`,
      muLabel: `μ_k = ${f2(p.mu)}`,
      description: `A ${p.m1} kg block on a rough table (μk = ${f2(p.mu)}) tied over a pulley to a hanging ${p.m2} kg block.`,
    }) },

  { type: "frq", id: "F-planet-orbit-accel", unit: "F", diff: "h", label: "m/s²",
    gen: r => ({ gSurf: r.pick([9.6, 10, 12]), hRatio: r.pick([1, 2, 3]) }),
    ok: p => dp(p.gSurf / (p.hRatio + 1) ** 2, 2),
    text: p => `At the surface of a planet of radius R, the gravitational field strength is ${n(p.gSurf)} m/s². What is the magnitude of the gravitational acceleration of a satellite orbiting at an altitude of ${p.hRatio === 1 ? "R" : `${p.hRatio}R`} above the planet’s surface?`,
    answer: p => p.gSurf / (p.hRatio + 1) ** 2,
    diagram: p => ({
      type: "circular-motion",
      variant: "orbit",
      centerLabel: `planet (R), g_0 = ${n(p.gSurf)} m/s²`,
      radiusLabel: "r = ?",
      inwardLabel: "a_g = ?",
      description: `A satellite orbiting at altitude ${p.hRatio === 1 ? "R" : `${p.hRatio}R`} above a planet of radius R.`,
    }) },

  { type: "frq", id: "F-car-dip-normal-force", unit: "F", diff: "h", label: "N",
    gen: r => ({ m: r.pick([800, 1000, 1200]), R: r.pick([40, 50, 80, 100]), v: r.pick([10, 15, 20]) }),
    ok: p => isInt(p.m * (10 + p.v * p.v / p.R)),
    text: p => `A ${p.m} kg car passes through the lowest point of a circular dip of radius ${p.R} m at ${p.v} m/s (g = 10 m/s²). What is the normal force exerted by the road on the car at the bottom?`,
    answer: p => p.m * (10 + p.v * p.v / p.R),
    diagram: p => ({
      type: "circular-motion",
      variant: "dip",
      massLabel: `${p.m} kg`,
      speedLabel: `v = ${p.v} m/s`,
      radiusLabel: `R = ${p.R} m`,
      description: `A ${p.m} kg car at the bottom of a circular dip of radius ${p.R} m moving at ${p.v} m/s.`,
    }) },

  { type: "frq", id: "F-rotor-min-omega", unit: "F", diff: "h", label: "rad/s",
    gen: r => {
      const w = r.pick([4, 5, 6, 8]), mu = r.pick([0.2, 0.25, 0.4, 0.5]);
      return { w, mu, R: rnd(10 / (mu * w * w), 4) };
    },
    ok: p => dp(p.R, 2) && p.R >= 0.4 && p.R <= 5,
    text: p => `A person stands against the inner vertical wall of a spinning cylindrical ride of radius ${n(p.R)} m (μs = ${f2(p.mu)}, g = 10 m/s²). What is the minimum angular speed needed so the person does not slide down?`,
    answer: p => p.w,
    diagram: p => ({
      type: "circular-motion",
      variant: "rotor",
      radiusLabel: `R = ${n(p.R)} m`,
      muLabel: `μ_s = ${f2(p.mu)}`,
      description: `A person against the inner vertical wall of a spinning cylindrical rotor of radius ${n(p.R)} m.`,
    }) },

  // ------------------------------------------------------------------ AP Physics 1 CED coverage additions
  { type: "mc", id: "F-newton-third-law-pair-mc", unit: "F", diff: "e",
    gen: r => {
      const m = r.pick([800, 1000, 1200]), factor = r.pick([4, 5, 8, 10]);
      return { m, factor, M: m * factor };
    },
    example: { m: 1000, factor: 5, M: 5000 },
    text: p => `A ${p.M} kg truck collides head-on with a ${p.m} kg car. During the collision, how does the magnitude of the force the car exerts on the truck compare to the force the truck exerts on the car?`,
    correct: "They are equal in magnitude and opposite in direction",
    wrong: p => [
      `The truck exerts a force ${p.factor} times as large as the car’s force`,
      `The car exerts a force ${p.factor} times as large because it accelerates more`,
      "The truck exerts a force only if the car is initially at rest",
    ],
    diagram: p => ({
      type: "collision-track",
      m1: p.M,
      m2: p.m,
      speed: 10,
      v2: -10,
      outcome: "rebound",
      afterLeftLabel: "F_car→truck",
      afterRightLabel: "F_truck→car",
      description: `A ${p.M} kg truck and ${p.m} kg car colliding head-on.`,
    }) },

  { type: "frq", id: "F-static-equilibrium-two-angles-frq", unit: "F", diff: "h", label: "N",
    gen: r => {
      const tri = r.pick(TRI);
      const mult = tri.deg === 37 ? r.pick([8, 16, 24]) : r.pick([6, 12, 18]);
      return { deg: tri.deg, c: tri.c, s: tri.s, m: mult, T2: (10 * mult) / tri.c };
    },
    ok: p => isInt(p.T2),
    example: { deg: 37, c: 0.8, s: 0.6, m: 8, T2: 100 },
    text: p => `A ${p.m} kg crate hangs at rest (g = 10 m/s²) supported by a horizontal rope pulling left and a second cable attached to the ceiling at ${p.deg}° from the vertical. What is the tension in the angled cable?`,
    answer: p => p.T2,
    diagram: p => ({
      type: "force-diagram",
      surface: "none",
      massLabel: `${p.m} kg`,
      forces: [
        { x: 0, y: -10 * p.m, label: `${10 * p.m} N` },
        { x: -10 * p.m * (p.s / p.c), y: 0, label: "T_1" },
        { x: 10 * p.m * (p.s / p.c), y: 10 * p.m, label: `T_2 (${p.deg}°)` },
      ],
      description: `A ${p.m} kg crate in static equilibrium with a horizontal rope left and angled cable at ${p.deg}° from vertical.`,
    }) },

  { type: "mc", id: "F-inertial-vs-gravitational-mass-mc", unit: "F", diff: "e",
    gen: r => {
      const m = r.pick([3, 4, 5, 6]), a = r.pick([2, 3, 4]);
      return { m, a, F: m * a, W: 10 * m };
    },
    example: { m: 4, a: 3, F: 12, W: 40 },
    text: p => `On a frictionless horizontal track, a constant ${p.F} N push gives a sealed crate an acceleration of ${p.a} m/s². Later, a vertical spring scale measures the crate’s weight as ${p.W} N (g = 10 m/s²). Which statement explains why both tests yield ${p.m} kg?`,
    correct: "Inertial mass and gravitational mass are equivalent for all objects",
    wrong: [
      "Acceleration and gravitational field strength are always equal in magnitude",
      "A spring scale directly measures net horizontal force divided by speed",
      "Gravitational mass only exists when an object has nonzero acceleration",
    ],
    diagram: p => ({
      type: "force-diagram",
      surface: "floor",
      massLabel: "m = ?",
      accelLabel: `${p.a} m/s²`,
      accelDir: "right",
      forces: [
        { x: p.F, y: 0, label: `${p.F} N` },
        { x: 0, y: p.W, label: "F_N" },
        { x: 0, y: -p.W, label: `${p.W} N` },
      ],
      description: `Horizontal push ${p.F} N producing ${p.a} m/s² acceleration alongside vertical weight ${p.W} N.`,
    }) },

  { type: "frq", id: "F-two-dimensional-net-force-accel-frq", unit: "F", diff: "m", label: "m/s²",
    gen: r => {
      const m = r.pick([2, 4, 5]), k = r.pick([2, 4, 6, 8]);
      return { m, k, Fx: 3 * k, Fy: 4 * k, a: (5 * k) / m };
    },
    ok: p => dp(p.a, 2),
    example: { m: 4, k: 4, Fx: 12, Fy: 16, a: 5 },
    text: p => `Two horizontal ropes pull simultaneously on a ${p.m} kg crate sliding on frictionless ice: one pulls east with ${p.Fx} N and the other pulls north with ${p.Fy} N. What is the magnitude of the crate’s acceleration?`,
    answer: p => Math.hypot(p.Fx, p.Fy) / p.m,
    diagram: p => ({
      type: "vector-addition",
      x: p.Fx,
      y: p.Fy,
      xLabel: `${p.Fx} N (E)`,
      yLabel: `${p.Fy} N (N)`,
      resultLabel: "F_net = ?",
      description: `Perpendicular horizontal forces ${p.Fx} N east and ${p.Fy} N north acting on a ${p.m} kg crate.`,
    }) },

  { type: "frq", id: "F-grav-field-null-point-frq", unit: "F", diff: "h", label: "m",
    gen: r => {
      const ratio = r.pick([2, 3]);
      const mult = ratio * ratio;
      const d = (1 + ratio) * r.pick([10, 15, 20, 25, 30]);
      return { ratio, mult, d, x: d / (1 + ratio) };
    },
    ok: p => isInt(p.x),
    example: { ratio: 2, mult: 4, d: 60, x: 20 },
    text: p => `Two planets of masses M and ${p.mult}M have centers separated by ${p.d} m. How far from the center of the smaller planet M (between the two planets) is the net gravitational field zero?`,
    answer: p => p.d / (1 + p.ratio),
    diagram: p => ({
      type: "force-diagram",
      surface: "none",
      massLabel: "P (g = 0)",
      forces: [
        { x: -40, y: 0, label: "g_M" },
        { x: 40, y: 0, label: `g_${p.mult}M` },
      ],
      description: `Balanced gravitational field vectors at the null point between masses M and ${p.mult}M separated by ${p.d} m.`,
    }) },

  { type: "mc", id: "F-kepler-third-law-period-ratio-mc", unit: "F", diff: "m",
    gen: r => {
      const T = r.pick([1, 2, 3]), k = r.pick([4, 9]);
      return { T, k, T2: T * Math.pow(k, 1.5), sqrtK: Math.sqrt(k) };
    },
    example: { T: 2, k: 4, T2: 16, sqrtK: 2 },
    text: p => `Planet A orbits a star in a circular orbit of radius R with an orbital period of ${p.T} yr. Planet B orbits the same star in a circular orbit of radius ${p.k}R. What is Planet B’s orbital period?`,
    correct: p => `${p.T2} yr`,
    wrong: p => [`${p.T * p.k} yr`, `${p.T * p.k * p.k} yr`, `${p.T * p.sqrtK} yr`],
    diagram: p => ({
      type: "circular-motion",
      variant: "orbit",
      radiusLabel: `R_B = ${p.k}R`,
      speedLabel: `T_A = ${p.T} yr`,
      inwardLabel: "F_g",
      description: `Circular orbit of radius ${p.k}R compared with inner circular orbit of radius R.`,
    }) },

  { type: "frq", id: "F-flat-curve-max-speed-frq", unit: "F", diff: "m", label: "m/s",
    gen: r => {
      const pairs = [
        { v: 10, mu: 0.5, R: 20 },
        { v: 12, mu: 0.4, R: 36 },
        { v: 15, mu: 0.5, R: 45 },
        { v: 16, mu: 0.4, R: 64 },
        { v: 20, mu: 0.4, R: 100 },
        { v: 20, mu: 0.5, R: 80 },
        { v: 20, mu: 0.8, R: 50 },
      ];
      return r.pick(pairs);
    },
    example: { v: 15, mu: 0.5, R: 45 },
    text: p => `A car drives around a flat horizontal circular curve of radius ${p.R} m. If the coefficient of static friction between the tires and the road is ${f1(p.mu)} (g = 10 m/s²), what is the maximum speed the car can have without skidding?`,
    answer: p => Math.sqrt(p.mu * 10 * p.R),
    diagram: p => ({
      type: "circular-motion",
      variant: "flat-curve",
      radiusLabel: `R = ${p.R} m`,
      speedLabel: "v_max = ?",
      inwardLabel: `f_s (μ_s = ${f1(p.mu)})`,
      description: `Top view of a car on a flat circular curve of radius ${p.R} m with static friction coefficient ${f1(p.mu)}.`,
    }) },

  { type: "frq", id: "F-banked-curve-speed-frq", unit: "F", diff: "h", label: "m/s",
    gen: r => r.pick([
      { deg: 45, R: 10, v: 10, tan: 1 },
      { deg: 45, R: 40, v: 20, tan: 1 },
      { deg: 45, R: 90, v: 30, tan: 1 },
      { deg: 37, R: 30, v: 15, tan: 0.75 },
      { deg: 37, R: 120, v: 30, tan: 0.75 },
    ]),
    example: { deg: 45, R: 40, v: 20, tan: 1 },
    text: p => `A car drives around a frictionless curve of radius ${p.R} m banked at ${p.deg}° above the horizontal${p.deg === 37 ? " (take tan 37° = 0.75)" : ""} with g = 10 m/s². At what speed does the car round the curve without relying on friction?`,
    answer: p => Math.sqrt(10 * p.R * p.tan),
    diagram: p => ({
      type: "circular-motion",
      variant: "flat-curve",
      radiusLabel: `R = ${p.R} m`,
      speedLabel: `banked ${p.deg}°`,
      inwardLabel: "N sin θ",
      description: `Car on a frictionless curve of radius ${p.R} m banked at ${p.deg}°.`,
    }) },

  { type: "frq", id: "F-vertical-circle-bottom-normal-frq", unit: "F", diff: "m", label: "N",
    gen: r => {
      const m = r.pick([2, 3, 4, 5]), R = r.pick([2, 4, 5]), v = r.pick([4, 6, 8, 10]);
      return { m, R, v, ac: (v * v) / R };
    },
    ok: p => isInt(p.m * (10 + p.ac)),
    example: { m: 2, R: 4, v: 8, ac: 16 },
    text: p => `A ${p.m} kg cart moves at ${p.v} m/s through the bottom of a vertical circular dip of radius ${p.R} m (g = 10 m/s²). What upward normal force does the track exert on the cart at the bottom?`,
    answer: p => p.m * (10 + (p.v * p.v) / p.R),
    diagram: p => ({
      type: "circular-motion",
      variant: "dip",
      massLabel: `${p.m} kg`,
      speedLabel: `${p.v} m/s`,
      radiusLabel: `R = ${p.R} m`,
      description: `A ${p.m} kg cart passing at ${p.v} m/s through the bottom of a circular dip of radius ${p.R} m.`,
    }) },

  { type: "mc", id: "F-vertical-circle-top-min-speed-mc", unit: "F", diff: "m",
    gen: r => {
      const R = r.pick([10, 40, 90, 160]);
      return { R, v: Math.sqrt(10 * R) };
    },
    example: { R: 40, v: 20 },
    text: p => `A roller-coaster cart travels around the inside of a vertical circular loop of radius ${p.R} m (g = 10 m/s²). What is the minimum speed at the very top of the loop needed for the cart to remain in contact with the track?`,
    correct: p => `${p.v} m/s`,
    wrong: p => [`${p.v / 2} m/s`, `${2 * p.v} m/s`, `${10 * p.R} m/s`],
    diagram: p => ({
      type: "circular-motion",
      variant: "orbit",
      radiusLabel: `R = ${p.R} m`,
      speedLabel: "v_min = ?",
      inwardLabel: "F_g (N = 0)",
      description: `Cart at the top of a vertical circular loop of radius ${p.R} m at threshold contact.`,
    }) },

  { type: "mc", id: "F-incline-min-static-mu-mc", unit: "F", diff: "m",
    gen: r => r.pick([
      { deg: 30, ans: "0.58", wrong: ["0.50", "0.87", "1.73"] },
      { deg: 37, ans: "0.75", wrong: ["0.60", "0.80", "1.33"] },
      { deg: 45, ans: "1.00", wrong: ["0.50", "0.71", "1.41"] },
      { deg: 53, ans: "1.33", wrong: ["0.60", "0.75", "0.80"] },
    ]),
    example: { deg: 37, ans: "0.75", wrong: ["0.60", "0.80", "1.33"] },
    text: p => `A wooden crate rests on an adjustable ramp whose angle above the horizontal is slowly increased. The crate just begins to slip when the ramp reaches ${p.deg}°. What is the coefficient of static friction between the crate and the ramp?`,
    correct: p => p.ans,
    wrong: p => p.wrong,
    diagram: p => ({
      type: "incline-plane",
      angleDegrees: p.deg,
      massLabel: "crate",
      muLabel: "μ_s = ?",
      motionDir: "down",
      description: `Crate on a ${p.deg}° ramp at the threshold of slipping.`,
    }) },

  { type: "frq", id: "F-stacked-blocks-max-force-frq", unit: "F", diff: "h", label: "N",
    gen: r => {
      const m1 = r.pick([2, 3, 4]), m2 = r.pick([3, 5, 6]), mu = r.pick([0.2, 0.3, 0.4, 0.5]);
      return { m1, m2, mu, F: (m1 + m2) * 10 * mu };
    },
    ok: p => isInt(p.F),
    example: { m1: 2, m2: 3, mu: 0.4, F: 20 },
    text: p => `A ${p.m1} kg block rests directly on top of a ${p.m2} kg block that sits on a frictionless horizontal floor. The coefficient of static friction between the two blocks is ${f1(p.mu)} (g = 10 m/s²). What is the maximum horizontal pulling force F that can be applied to the lower ${p.m2} kg block before the top block slips?`,
    answer: p => (p.m1 + p.m2) * 10 * p.mu,
    diagram: p => ({
      type: "force-diagram",
      surface: "floor",
      massLabel: `${p.m1} kg on ${p.m2} kg`,
      muLabel: `μ_s(top) = ${f1(p.mu)}`,
      forces: [
        { x: 60, y: 0, label: "F = ?" },
        { x: 0, y: 50, label: "F_N" },
        { x: 0, y: -50, label: "F_g" },
      ],
      description: `Stacked ${p.m1} kg and ${p.m2} kg blocks pulled by horizontal force F on a frictionless floor.`,
    }) },

  { type: "frq", id: "F-parallel-springs-extension-frq", unit: "F", diff: "m", label: "m",
    gen: r => {
      const pairs = [
        { k1: 40, k2: 60, m: 5 },
        { k1: 50, k2: 150, m: 4 },
        { k1: 100, k2: 150, m: 5 },
        { k1: 80, k2: 120, m: 6 },
        { k1: 100, k2: 300, m: 8 },
      ];
      const pick = r.pick(pairs);
      return { ...pick, x: (10 * pick.m) / (pick.k1 + pick.k2) };
    },
    example: { k1: 40, k2: 60, m: 5, x: 0.5 },
    text: p => `A ${p.m} kg block hangs at rest side-by-side from two vertical springs connected in parallel, with spring constants ${p.k1} N/m and ${p.k2} N/m (g = 10 m/s²). By how much do the springs stretch?`,
    answer: p => (10 * p.m) / (p.k1 + p.k2),
    diagram: p => ({
      type: "oscillation",
      orientation: "vertical",
      amplitude: 1,
      stretched: true,
      massLabel: `${p.m} kg`,
      kLabel: `parallel: ${p.k1}, ${p.k2} N/m`,
      dimLabel: "Δx = ?",
      description: `A ${p.m} kg block suspended in equilibrium from parallel springs of constants ${p.k1} N/m and ${p.k2} N/m.`,
    }) },

  { type: "frq", id: "F-series-springs-extension-frq", unit: "F", diff: "h", label: "m",
    gen: r => {
      const pairs = [
        { k1: 100, k2: 100, m: 4 },
        { k1: 100, k2: 200, m: 6 },
        { k1: 50, k2: 100, m: 3 },
        { k1: 150, k2: 300, m: 9 },
        { k1: 200, k2: 200, m: 6 },
      ];
      const pick = r.pick(pairs);
      return { ...pick, x: (10 * pick.m) / pick.k1 + (10 * pick.m) / pick.k2 };
    },
    example: { k1: 100, k2: 200, m: 6, x: 0.9 },
    text: p => `Two massless springs of constants ${p.k1} N/m and ${p.k2} N/m are connected end-to-end in series and hung vertically with a ${p.m} kg block at the bottom (g = 10 m/s²). What is the total stretch of the two-spring system at equilibrium?`,
    answer: p => (10 * p.m) / p.k1 + (10 * p.m) / p.k2,
    diagram: p => ({
      type: "oscillation",
      orientation: "vertical",
      amplitude: 1,
      stretched: true,
      massLabel: `${p.m} kg`,
      kLabel: `series: ${p.k1}, ${p.k2} N/m`,
      dimLabel: "Δx_total = ?",
      description: `A ${p.m} kg block suspended from series springs of constants ${p.k1} N/m and ${p.k2} N/m.`,
    }) },

  // ------------------------------------------------------------------ Vector magnitude & direction
  { type: "mc", id: "F-vector-net-force-mag-dir-mc", unit: "F", diff: "m",
    gen: r => {
      const Fx = r.int(4, 36), Fy = r.int(4, 36);
      return {
        Fx,
        Fy,
        Fnet: rnd(Math.hypot(Fx, Fy), 1),
        deg: Math.round(Math.atan2(Fy, Fx) * 180 / Math.PI),
        hDir: r.pick(["east", "west"]),
        vDir: r.pick(["north", "south"]),
      };
    },
    ok: p => p.deg >= 12 && p.deg <= 78 && Math.abs(p.deg - 45) >= 6 && p.Fnet < p.Fx + p.Fy - 0.3,
    example: { Fx: 22, Fy: 13, Fnet: 25.6, deg: 31, hDir: "east", vDir: "north" },
    text: p => `Two horizontal ropes pull on a crate on frictionless ice: one pulls with ${aan(p.Fx)} N force ${p.hDir} and the other pulls with ${aan(p.Fy)} N force ${p.vDir}. What are the magnitude and direction of the net force on the crate (magnitude to one decimal place, angle to the nearest degree)?`,
    correct: p => `${f1(p.Fnet)} N at ${p.deg}° ${p.vDir} of ${p.hDir}`,
    wrong: p => [
      `${f1(p.Fnet)} N at ${90 - p.deg}° ${p.vDir} of ${p.hDir}`,
      `${f1(p.Fx + p.Fy)} N at ${p.deg}° ${p.vDir} of ${p.hDir}`,
      `${f1(p.Fnet)} N at ${p.deg}° ${p.vDir === "north" ? "south" : "north"} of ${p.hDir}`,
    ],
    diagram: p => ({
      type: "vector-addition",
      variant: "two-vectors",
      vectors: [
        { title: "ROPE 1", x: p.hDir === "east" ? p.Fx : -p.Fx, y: 0, label: `${p.Fx} N ${p.hDir}` },
        { title: "ROPE 2", x: 0, y: p.vDir === "north" ? p.Fy : -p.Fy, label: `${p.Fy} N ${p.vDir}` },
      ],
      noteLabel: "F_net (mag & θ) = ?",
      description: `Two perpendicular horizontal rope forces of ${p.Fx} N ${p.hDir} and ${p.Fy} N ${p.vDir} acting on a crate.`,
    }) },

  { type: "mc", id: "F-vector-three-forces-mag-dir-mc", unit: "F", diff: "h",
    gen: r => {
      const netHDir = r.pick(["east", "west"]);
      const extra = r.int(3, 20);
      const fx = r.int(4, 30);
      const fy = r.int(4, 30);
      return {
        Fe: netHDir === "east" ? fx + extra : extra,
        Fw: netHDir === "west" ? fx + extra : extra,
        Fn: fy,
        Fnet: rnd(Math.hypot(fx, fy), 1),
        deg: Math.round(Math.atan2(fy, fx) * 180 / Math.PI),
        netHDir,
      };
    },
    ok: p => p.deg >= 12 && p.deg <= 78 && Math.abs(p.deg - 45) >= 6 && p.Fnet < p.Fe + p.Fw + p.Fn - 1,
    example: { Fe: 29, Fw: 10, Fn: 11, Fnet: 22.0, deg: 30, netHDir: "east" },
    text: p => `Three horizontal forces act on a box on a frictionless floor: ${p.Fe} N east, ${p.Fw} N west, and ${p.Fn} N north. What are the magnitude and direction of the net force on the box (magnitude to one decimal place, angle to the nearest degree)?`,
    correct: p => `${f1(p.Fnet)} N at ${p.deg}° north of ${p.netHDir}`,
    wrong: p => [
      `${f1(p.Fnet)} N at ${p.deg}° north of ${p.netHDir === "east" ? "west" : "east"}`,
      `${f1(p.Fnet)} N at ${90 - p.deg}° north of ${p.netHDir}`,
      `${f1(p.Fe + p.Fw + p.Fn)} N at ${p.deg}° north of ${p.netHDir}`,
    ],
    diagram: p => ({
      type: "force-diagram",
      surface: "none",
      massLabel: "box",
      forces: [
        { label: `${p.Fe} N (E)`, x: p.Fe, y: 0, role: "applied" },
        { label: `${p.Fw} N (W)`, x: -p.Fw, y: 0, role: "friction" },
        { label: `${p.Fn} N (N)`, x: 0, y: p.Fn, role: "normal" },
      ],
      description: `Box with horizontal forces ${p.Fe} N east, ${p.Fw} N west, and ${p.Fn} N north.`,
    }) },
];
