"use strict";
const { n, n2, f1, f2, f3, int, rnd, isInt, dp, commas, pi, sci, sciExact, ORD, aan } = require("../template-engine");
const TRI = [{ deg: 37, s: 0.6, c: 0.8 }, { deg: 53, s: 0.8, c: 0.6 }];
module.exports = [
  // ------------------------------------------------------------------ multiple choice
  { type: "mc", id: "K-vt-area", unit: "K", diff: "e",
    text: "On a velocity–time graph, the area between the curve and the time axis represents the object’s:",
    correct: "displacement", wrong: ["acceleration", "average speed", "net force"],
    diagram: {
      type: "xy-graph",
      points: [{ x: 0, y: 2 }, { x: 4, y: 6 }],
      yLabel: "v",
      xLabel: "t",
      shadeArea: true,
      areaLabel: "area = ?",
      description: "A velocity-time graph with the area under the curve shaded.",
    } },

  { type: "mc", id: "K-free-fall-dist", unit: "K", diff: "m",
    gen: r => ({ t: r.int(3, 8) }), example: { t: 3 },
    text: p => `A stone is dropped from rest from a bridge. Ignoring air resistance (g = 10 m/s²), how far has it fallen after ${f1(p.t)} s?`,
    answer: p => 5 * p.t * p.t, wrong: p => [5 * p.t, 10 * p.t, 10 * p.t * p.t], suffix: "m",
    diagram: p => ({
      type: "velocity-time",
      initialVelocity: 0,
      finalVelocity: 10 * p.t,
      duration: p.t,
      description: `A velocity-time graph for a stone dropped from rest over ${p.t} seconds.`,
    }) },

  { type: "mc", id: "K-vector", unit: "K", diff: "e",
    text: "Which of the following quantities is a vector?",
    correct: "displacement", wrong: ["distance", "speed", "time interval"] },

  { type: "mc", id: "K-xt-slope", unit: "K", diff: "e",
    text: "The slope of a position–time graph at a given instant gives the object’s:",
    correct: "instantaneous velocity", wrong: ["acceleration", "displacement", "total distance"],
    diagram: {
      type: "xy-graph",
      points: [{ x: 0, y: 1 }, { x: 2, y: 3 }, { x: 4, y: 7, label: "slope = ?" }],
      yLabel: "x",
      xLabel: "t",
      description: "A position-time graph asking what physical quantity the slope represents.",
    } },

  { type: "mc", id: "K-brake-accel", unit: "K", diff: "h",
    gen: r => ({ a: r.pick([2, 4, 5, 8]), v: r.pick([20, 30, 40]) }),
    ok: p => isInt(p.v * p.v / (2 * p.a)), example: { a: 5, v: 30 },
    text: p => `A car brakes uniformly from ${p.v} m/s to rest over a distance of ${n(p.v * p.v / (2 * p.a))} m. The magnitude of its acceleration is:`,
    answer: p => p.a, wrong: p => [p.a / 2, 2 * p.a, 3 * p.a], suffix: "m/s²",
    diagram: p => ({
      type: "velocity-time",
      initialVelocity: p.v,
      finalVelocity: 0,
      duration: p.v / p.a,
      durationLabel: `Δx = ${n(p.v * p.v / (2 * p.a))} m`,
      showValues: true,
      description: `A velocity-time graph of a car braking uniformly from ${p.v} meters per second to rest.`,
    }) },

  { type: "mc", id: "K-up-time", unit: "K", diff: "e",
    gen: r => ({ v: r.pick([10, 15, 20, 25, 30]) }), example: { v: 20 },
    text: p => `A ball is thrown straight up at ${p.v} m/s (g = 10 m/s²). How long does it take to return to its launch height?`,
    answer: p => p.v / 5, wrong: p => [p.v / 10, 1.5 * p.v / 10, 4 * p.v / 10], suffix: "s",
    diagram: p => ({
      type: "velocity-time",
      initialVelocity: p.v,
      finalVelocity: -p.v,
      duration: p.v / 5,
      durationLabel: "t = ?",
      showValues: true,
      description: `A velocity-time graph for a ball thrown upward at ${p.v} meters per second and returning to its launch height.`,
    }) },

  { type: "mc", id: "K-table-height", unit: "K", diff: "h",
    gen: r => ({ vx: r.pick([1.5, 2, 2.5, 3, 4]), t: r.pick([0.3, 0.4, 0.5, 0.6, 0.8]) }), example: { vx: 2, t: 0.4 },
    text: p => `A ball rolls off a table at ${f1(p.vx)} m/s and lands ${f2(p.vx * p.t)} m from the base of the table (g = 10 m/s²). How high is the table?`,
    answer: p => 5 * p.t * p.t, wrong: p => [2.5 * p.t * p.t, 10 * p.t * p.t, 20 * p.t * p.t], fmt: f2, suffix: "m",
    diagram: p => ({
      type: "horizontal-projectile",
      launchSpeed: p.vx,
      knownHeight: null,
      knownRange: p.vx * p.t,
      description: `A ball leaves a table horizontally at ${p.vx} meters per second and lands ${f2(p.vx * p.t)} meters from its base. The table height is unknown.`,
    }) },

  { type: "mc", id: "K-top-speed", unit: "K", diff: "e",
    gen: r => ({ deg: r.pick([30, 45, 60]) }), example: { deg: 45 },
    text: p => `A projectile is launched at speed v at ${p.deg}° above the horizontal from level ground. Its speed at the highest point of its path is (ignore air resistance):`,
    correct: p => ({ 30: "(√3/2)v", 45: "v/√2", 60: "v/2" })[p.deg],
    wrong: p => (p.deg === 60 ? ["zero", "v", "v/√2"] : ["zero", "v", "v/2"]),
    diagram: p => ({
      type: "horizontal-projectile",
      launchSpeed: 10,
      speedLabel: "v",
      launchAngle: p.deg,
      topLabel: "v_top = ?",
      description: `A projectile launched from level ground at ${p.deg} degrees above horizontal with speed v; speed at the peak is requested.`,
    }) },

  { type: "mc", id: "K-catch-up", unit: "K", diff: "h",
    gen: r => ({ a: r.pick([1, 2, 3, 4, 5]), v: r.pick([10, 15, 20, 24, 30]) }),
    ok: p => isInt(2 * p.v / p.a) && 2 * p.v / p.a <= 40, example: { a: 2, v: 20 },
    text: p => `At t = 0, car A passes a point moving at a constant ${p.v} m/s. At that instant car B starts from rest at the same point and accelerates at a constant ${f1(p.a)} m/s². At what time does B catch A?`,
    answer: p => 2 * p.v / p.a, wrong: p => [p.v / p.a, p.v / (2 * p.a), 4 * p.v / p.a], suffix: "s",
    diagram: p => ({
      type: "linear-motion",
      variant: "same-origin",
      objects: [
        { label: "Car A", speedLabel: `v = ${p.v} m/s`, dir: "right" },
        { label: "Car B", speedLabel: `v_0 = 0, a = ${f1(p.a)} m/s²`, dir: "right" },
      ],
      description: `Car A and Car B start at the same point; their vertically offset rows are aligned to show the shared starting position. Car A moves at constant ${p.v} m/s while Car B starts from rest and accelerates at ${f1(p.a)} m/s².`,
    }) },

  { type: "mc", id: "K-relative-velocity-1d", unit: "K", diff: "e",
    gen: r => r.pick([{ walker: 4, walkway: 1 }, { walker: 5, walkway: 1 }, { walker: 5, walkway: 2 }, { walker: 6, walkway: 1 }, { walker: 6, walkway: 2 }]),
    example: { walker: 4, walkway: 1 },
    text: p => `A person walks east on a moving walkway at ${p.walker} m/s relative to the walkway. The walkway moves east at ${p.walkway} m/s relative to the ground. What is the person's velocity relative to the ground?`,
    answer: p => p.walker + p.walkway,
    wrong: p => [p.walker - p.walkway, p.walker, p.walkway], suffix: "m/s",
    diagram: p => ({
      type: "vector-addition",
      variant: "two-vectors",
      vectors: [
        { title: "PERSON / WALKWAY", x: p.walker, y: 0, label: `${p.walker} m/s east` },
        { title: "WALKWAY / GROUND", x: p.walkway, y: 0, label: `${p.walkway} m/s east` },
      ],
      noteLabel: "PERSON / GROUND = ?",
      description: `Two collinear eastward velocities: person relative to walkway at ${p.walker} m/s and walkway relative to ground at ${p.walkway} m/s. The person's ground velocity is unknown.`,
    }) },

  { type: "mc", id: "K-relative-velocity-2d-mc", unit: "K", diff: "m",
    gen: r => r.pick([
      { ax: 8, ay: 6, bx: 4, by: 3 },
      { ax: 10, ay: 2, bx: 2, by: 1 },
      { ax: 5, ay: 11, bx: 1, by: 3 },
    ]),
    example: { ax: 8, ay: 6, bx: 4, by: 3 },
    text: p => `Two drones move horizontally. Drone A's velocity is ${p.ax} m/s east and ${p.ay} m/s north, while drone B's is ${p.bx} m/s east and ${p.by} m/s north. What is the magnitude of A's velocity relative to B?`,
    answer: p => Math.hypot(p.ax - p.bx, p.ay - p.by),
    wrong: p => [
      Math.abs(p.ax - p.bx) + Math.abs(p.ay - p.by),
      Math.hypot(p.ax, p.ay),
      Math.hypot(p.ax + p.bx, p.ay + p.by),
    ], suffix: "m/s",
    diagram: p => ({
      type: "vector-addition",
      variant: "two-vectors",
      vectors: [
        { title: "DRONE A", x: p.ax, y: p.ay, label: `${p.ax} E, ${p.ay} N (m/s)` },
        { title: "DRONE B", x: p.bx, y: p.by, label: `${p.bx} E, ${p.by} N (m/s)` },
      ],
      noteLabel: "v_rel = ?",
      description: `Velocity vectors for drone A (${p.ax} m/s E, ${p.ay} m/s N) and drone B (${p.bx} m/s E, ${p.by} m/s N).`,
    }) },

  { type: "mc", id: "K-relative-velocity-2d-east-component", unit: "K", diff: "e",
    gen: r => r.pick([{ ax: 8, ay: 2, bx: 3, by: 6 }, { ax: 6, ay: 4, bx: 2, by: 5 }, { ax: 9, ay: 3, bx: 4, by: 7 }]),
    example: { ax: 8, ay: 2, bx: 3, by: 6 },
    text: p => `Drone A moves ${p.ax} m/s east and ${p.ay} m/s north. Drone B moves ${p.bx} m/s west and ${p.by} m/s north. Taking east as positive, what is the east component of A's velocity relative to B?`,
    answer: p => p.ax + p.bx,
    wrong: p => [p.ax - p.bx, p.ay - p.by, p.bx], suffix: "m/s",
    diagram: p => ({
      type: "vector-addition",
      variant: "two-vectors",
      vectors: [
        { title: "DRONE A", x: p.ax, y: p.ay, label: `${p.ax} E, ${p.ay} N (m/s)` },
        { title: "DRONE B", x: -p.bx, y: p.by, label: `${p.bx} W, ${p.by} N (m/s)` },
      ],
      noteLabel: "east v_rel = ?",
      description: `Drone A (${p.ax} m/s E, ${p.ay} m/s N) and Drone B (${p.bx} m/s W, ${p.by} m/s N).`,
    }) },

  { type: "mc", id: "K-relative-velocity-2d-speed", unit: "K", diff: "m",
    gen: r => r.pick([
      { ax: 8, ay: 6, bx: 4, by: 3 },
      { ax: 9, ay: 7, bx: 5, by: 4 },
      { ax: 10, ay: 9, bx: 6, by: 6 },
    ]),
    example: { ax: 8, ay: 6, bx: 4, by: 3 },
    text: p => `Two drones move east and north. Drone A's velocity components are ${p.ax} m/s east and ${p.ay} m/s north; drone B's are ${p.bx} m/s east and ${p.by} m/s north. What is the magnitude of A's velocity relative to B?`,
    answer: p => Math.hypot(p.ax - p.bx, p.ay - p.by),
    wrong: p => [
      Math.abs(p.ax - p.bx) + Math.abs(p.ay - p.by),
      p.ax,
      p.ay,
    ], suffix: "m/s",
    diagram: p => ({
      type: "vector-addition",
      variant: "two-vectors",
      vectors: [
        { title: "DRONE A", x: p.ax, y: p.ay, label: `${p.ax} E, ${p.ay} N (m/s)` },
        { title: "DRONE B", x: p.bx, y: p.by, label: `${p.bx} E, ${p.by} N (m/s)` },
      ],
      noteLabel: "v_rel = ?",
      description: `Velocity vectors of drone A (${p.ax} m/s E, ${p.ay} m/s N) and drone B (${p.bx} m/s E, ${p.by} m/s N).`,
    }) },

  { type: "mc", id: "K-relative-acceleration-1d", unit: "K", diff: "m",
    gen: r => r.pick([{ a: 4, b: 1 }, { a: 5, b: 1 }, { a: 5, b: 2 }, { a: 6, b: 1 }, { a: 6, b: 2 }]),
    example: { a: 4, b: 1 },
    text: p => `Two cars move east on a straight road. Car A accelerates at ${p.a} m/s² and car B at ${p.b} m/s². What is car A's acceleration relative to car B?`,
    answer: p => p.a - p.b,
    wrong: p => [p.b - p.a, p.a, p.b], suffix: "m/s²",
    diagram: p => ({
      type: "linear-motion",
      variant: "horizontal",
      objects: [
        { label: "Car A", speedLabel: `a = ${p.a} m/s²`, dir: "right", xFrac: 0.3 },
        { label: "Car B", speedLabel: `a = ${p.b} m/s²`, dir: "right", xFrac: 0.7 },
      ],
      noteLabel: "a_rel = ?",
      description: `Car A accelerating east at ${p.a} m/s² and car B accelerating east at ${p.b} m/s².`,
    }) },

  { type: "mc", id: "K-relative-acceleration-2d-east-component", unit: "K", diff: "m",
    gen: r => r.pick([{ ax: 5, ay: 4, bx: 2, by: 1 }, { ax: 7, ay: 3, bx: 1, by: 2 }, { ax: 4, ay: 6, bx: 3, by: 5 }]),
    example: { ax: 5, ay: 4, bx: 2, by: 1 },
    text: p => `Object A accelerates ${p.ax} m/s² east and ${p.ay} m/s² north. Object B accelerates ${p.bx} m/s² west and ${p.by} m/s² north. Taking east as positive, what is the east component of A's acceleration relative to B?`,
    answer: p => p.ax + p.bx,
    wrong: p => [p.ax - p.bx, p.ay - p.by, p.bx], suffix: "m/s²",
    diagram: p => ({
      type: "vector-addition",
      variant: "two-vectors",
      vectors: [
        { title: "OBJECT A", x: p.ax, y: p.ay, label: `${p.ax} E, ${p.ay} N (m/s²)` },
        { title: "OBJECT B", x: -p.bx, y: p.by, label: `${p.bx} W, ${p.by} N (m/s²)` },
      ],
      noteLabel: "east a_rel = ?",
      description: `Object A accelerating (${p.ax} E, ${p.ay} N) m/s² and object B (${p.bx} W, ${p.by} N) m/s².`,
    }) },

  { type: "mc", id: "K-relative-separation-trend-2d", unit: "K", diff: "h",
    gen: r => r.pick([
      { rx: 10, ry: 4, vx: 3, vy: 1, xDir: "west", yDir: "south" },
      { rx: 6, ry: 8, vx: 1, vy: 2, xDir: "east", yDir: "south" },
      { rx: 4, ry: 7, vx: 3, vy: 2, xDir: "east", yDir: "north" },
    ]),
    example: { rx: 10, ry: 4, vx: 3, vy: 1, xDir: "west", yDir: "south" },
    text: p => `The position of object A relative to object B is ${p.rx} m east and ${p.ry} m north. The velocity of object A relative to object B is ${p.vx} m/s ${p.xDir} and ${p.vy} m/s ${p.yDir}. At this instant, are the objects getting closer or farther apart?`,
    correct: p => {
      const vx = p.xDir === "east" ? p.vx : -p.vx;
      const vy = p.yDir === "north" ? p.vy : -p.vy;
      return p.rx * vx + p.ry * vy < 0 ? "getting closer" : "getting farther apart";
    },
    wrong: ["getting closer", "getting farther apart", "maintaining the same separation at this instant", "not enough information to tell"],
    diagram: p => ({
      type: "vector-addition",
      variant: "two-vectors",
      vectors: [
        { title: "REL. POSITION", x: p.rx, y: p.ry, label: `${p.rx} m E, ${p.ry} m N` },
        { title: "REL. VELOCITY", x: p.xDir === "east" ? p.vx : -p.vx, y: p.yDir === "north" ? p.vy : -p.vy, label: `${p.vx} ${p.xDir[0].toUpperCase()}, ${p.vy} ${p.yDir[0].toUpperCase()} (m/s)` },
      ],
      noteLabel: "closer or farther?",
      description: `Relative position (${p.rx} m E, ${p.ry} m N) and relative velocity (${p.vx} m/s ${p.xDir}, ${p.vy} m/s ${p.yDir}).`,
    }) },

  { type: "mc", id: "K-relative-cars-perpendicular-speed-mc", unit: "K", diff: "e",
    gen: r => {
      const [vA, vB] = r.pick([[6, 8], [9, 12], [12, 16], [5, 12], [15, 20], [8, 15]]);
      return { vA, vB, dirA: r.pick(["east", "west"]), dirB: r.pick(["north", "south"]) };
    },
    example: { vA: 6, vB: 8, dirA: "east", dirB: "north" },
    text: p => `Two cars move along perpendicular roads: car A moves ${p.dirA} at ${p.vA} m/s and car B moves ${p.dirB} at ${p.vB} m/s. What is the speed of car A relative to car B?`,
    answer: p => Math.hypot(p.vA, p.vB),
    wrong: p => [p.vA + p.vB, Math.abs(p.vA - p.vB), Math.round((p.vA + p.vB) / 2)], suffix: "m/s",
    diagram: p => ({
      type: "vector-addition",
      variant: "two-vectors",
      vectors: [
        { title: "CAR A", x: p.dirA === "east" ? p.vA : -p.vA, y: 0, label: `${p.vA} m/s ${p.dirA}` },
        { title: "CAR B", x: 0, y: p.dirB === "north" ? p.vB : -p.vB, label: `${p.vB} m/s ${p.dirB}` },
      ],
      noteLabel: "v_rel = ?",
      description: `Car A moving ${p.dirA} at ${p.vA} m/s and car B moving ${p.dirB} at ${p.vB} m/s along perpendicular roads.`,
    }) },

  { type: "mc", id: "K-relative-cars-angle-speed-mc", unit: "K", diff: "m",
    gen: r => r.pick([
      { vA: 8, vB: 3, deg: 60, c: 0.5, wrong: [5, 11, 10] },
      { vA: 8, vB: 5, deg: 60, c: 0.5, wrong: [3, 13, 11] },
      { vA: 15, vB: 8, deg: 60, c: 0.5, wrong: [7, 23, 17] },
      { vA: 10, vB: 10, deg: 60, c: 0.5, wrong: [14, 17, 20] },
      { vA: 6, vB: 8, deg: 90, c: 0, wrong: [2, 14, 7] },
      { vA: 9, vB: 12, deg: 90, c: 0, wrong: [3, 21, 10] },
      { vA: 3, vB: 5, deg: 120, c: -0.5, wrong: [2, 8, 4] },
      { vA: 6, vB: 10, deg: 120, c: -0.5, wrong: [4, 16, 8] },
      { vA: 7, vB: 8, deg: 120, c: -0.5, wrong: [1, 15, 11] },
    ]),
    example: { vA: 8, vB: 5, deg: 60, c: 0.5, wrong: [3, 13, 11] },
    text: p => `Two cars drive along straight roads that diverge at an angle of ${p.deg}°. Car A moves at ${p.vA} m/s and car B moves at ${p.vB} m/s${p.deg === 90 ? "" : ` (cos ${p.deg}° = ${p.c < 0 ? "−0.50" : "0.50"})`}. What is the speed of car A relative to car B?`,
    answer: p => Math.round(Math.sqrt(p.vA * p.vA + p.vB * p.vB - 2 * p.vA * p.vB * p.c)),
    wrong: p => p.wrong, suffix: "m/s",
    diagram: p => ({
      type: "velocity-change",
      initialSpeed: p.vB,
      finalSpeed: p.vA,
      angleDegrees: p.deg,
      hideDiffArrow: true,
      initialLabel: `v_B = ${p.vB} m/s`,
      finalLabel: `v_A = ${p.vA} m/s`,
      diffLabel: "v_rel = ?",
      description: `Two cars moving at ${p.vA} m/s and ${p.vB} m/s along roads diverging at ${p.deg} degrees.`,
    }) },

  { type: "mc", id: "K-relative-cars-angle-compare-mc", unit: "K", diff: "m",
    gen: r => r.pick([
      { target: "0", ans: "0°", wrong: ["60°", "90°", "180°"] },
      { target: "v", ans: "60°", wrong: ["45°", "90°", "120°"] },
      { target: "√2 v", ans: "90°", wrong: ["60°", "120°", "180°"] },
      { target: "√3 v", ans: "120°", wrong: ["60°", "90°", "180°"] },
      { target: "2v", ans: "180°", wrong: ["0°", "90°", "120°"] },
    ]),
    example: { target: "√2 v", ans: "90°", wrong: ["60°", "120°", "180°"] },
    text: p => `Two cars both drive at the same speed v along straight roads that diverge at an angle θ (between 0° and 180°). At what angle θ is the speed of car A relative to car B equal to ${p.target}?`,
    correct: p => p.ans,
    wrong: p => p.wrong,
    diagram: p => ({
      type: "velocity-change",
      initialSpeed: 10,
      finalSpeed: 10,
      angleDegrees: 72,
      initialLabel: "v_B = v",
      finalLabel: "v_A = v",
      diffLabel: `v_rel = ${p.target}`,
      angleLabel: "θ = ?",
      description: `Two cars with equal speed v diverging at angle theta with relative speed ${p.target}.`,
    }) },

  { type: "mc", id: "K-relative-cars-1d-opposite-mc", unit: "K", diff: "e",
    gen: r => ({ vA: r.pick([12, 15, 18, 20, 24, 25]), vB: r.pick([5, 6, 8, 10]), dirB: r.pick(["west", "east"]) }),
    ok: p => p.vA > p.vB && p.vA - p.vB !== p.vB,
    example: { vA: 20, vB: 8, dirB: "west" },
    text: p => `On a straight highway, car A travels east at ${p.vA} m/s and car B travels ${p.dirB} at ${p.vB} m/s. What is the speed of car A relative to car B?`,
    answer: p => (p.dirB === "west" ? p.vA + p.vB : p.vA - p.vB),
    wrong: p => [p.dirB === "west" ? p.vA - p.vB : p.vA + p.vB, p.vA, p.vB], suffix: "m/s",
    diagram: p => ({
      type: "linear-motion",
      variant: "horizontal",
      objects: [
        { label: "Car A", speedLabel: `${p.vA} m/s`, dir: "right", xFrac: 0.28 },
        { label: "Car B", speedLabel: `${p.vB} m/s`, dir: p.dirB === "west" ? "left" : "right", xFrac: 0.72 },
      ],
      noteLabel: "v_rel = ?",
      description: `Car A moving east at ${p.vA} m/s and car B moving ${p.dirB} at ${p.vB} m/s on a straight highway.`,
    }) },

  { type: "mc", id: "K-relative-freefall-vertical-mc", unit: "K", diff: "m",
    gen: r => ({ v0: r.pick([10, 15, 20, 25]), h: r.pick([20, 30, 40, 50]), ask: r.pick(["accel", "speed"]) }),
    example: { v0: 15, h: 30, ask: "accel" },
    text: p => `In vertical free fall (g = 10 m/s², ignore air resistance), object A is dropped from rest at a height of ${p.h} m at the exact instant object B is launched straight upward from the ground at ${p.v0} m/s. While both objects are in midair, ${p.ask === "accel" ? "what is the acceleration of object A relative to object B?" : "how does the speed of object A relative to object B behave?"}`,
    correct: p => (p.ask === "accel" ? "0 m/s²" : `stays constant at ${p.v0} m/s`),
    wrong: p => (p.ask === "accel"
      ? ["10 m/s² downward", "20 m/s² downward", "10 m/s² upward"]
      : ["increases at 10 m/s²", "decreases at 10 m/s²", "is zero while both fall"]),
    diagram: p => ({
      type: "linear-motion",
      variant: "vertical",
      dir: "collide",
      massLabel: "Object A (v_0 = 0)",
      initialLabel: `Object B: ${p.v0} m/s`,
      heightLabel: `${p.h} m`,
      finalLabel: p.ask === "accel" ? "a_rel = ?" : "v_rel = ?",
      description: `Object A dropped from ${p.h} m while object B is launched upward at ${p.v0} m/s.`,
    }) },

  { type: "mc", id: "K-reversal-distance", unit: "K", diff: "h",
    gen: r => {
      const a = r.pick([1, 2, 2.5, 4]), v1 = r.pick([4, 5, 6, 8, 10, 12]), tau = r.pick([1, 2]);
      return { a, v1, tau, ts: v1 / a, v2: a * tau, T: v1 / a + tau };
    },
    ok: p => isInt(p.ts) && p.ts >= 2, example: { a: 2, v1: 6, tau: 1, ts: 3, v2: 2, T: 4 },
    text: p => `An object’s velocity changes uniformly from +${n(p.v1)} m/s to −${n(p.v2)} m/s in ${f1(p.T)} s. What total distance does it travel during those ${f1(p.T)} s?`,
    answer: p => 0.5 * p.v1 * p.ts + 0.5 * p.v2 * p.tau,
    wrong: p => [0.5 * p.v1 * p.ts - 0.5 * p.v2 * p.tau, p.v1 - p.v2, (p.v1 + p.v2) * p.T / 2], suffix: "m",
    diagram: p => ({
      type: "velocity-time",
      initialVelocity: p.v1,
      finalVelocity: -p.v2,
      duration: p.T,
      showValues: true,
      description: `Velocity-time graph decreasing linearly from +${n(p.v1)} m/s to −${n(p.v2)} m/s over ${f1(p.T)} seconds.`,
    }) },

  { type: "mc", id: "K-last-second-fall-height", unit: "K", diff: "h",
    gen: r => {
      const T = r.pick([3, 4, 5, 6]);
      return { T, d: 10 * T - 5 };
    },
    example: { T: 4, d: 35 },
    text: p => `A rock is dropped from rest and falls ${p.d} m during the final 1.0 s before it reaches the ground (g = 10 m/s²). From what height was it dropped?`,
    answer: p => 5 * p.T * p.T,
    wrong: p => [5 * (p.T - 1) ** 2, p.d, 2 * p.d], suffix: "m",
    diagram: p => ({
      type: "linear-motion",
      variant: "vertical",
      dir: "down",
      massLabel: "rock (v_0 = 0)",
      heightLabel: "H = ?",
      finalLabel: `last 1.0 s: ${p.d} m`,
      description: `A rock dropped from rest falls ${p.d} meters during its final 1.0 second before reaching the ground.`,
    }) },

  { type: "mc", id: "K-river-relative-speed", unit: "K", diff: "m",
    gen: r => r.pick([{ boat: 3, current: 4 }, { boat: 5, current: 12 }, { boat: 8, current: 15 }, { boat: 7, current: 24 }]),
    example: { boat: 3, current: 4 },
    text: p => `A boat moves east at ${p.boat} m/s relative to the water while the river current flows north at ${p.current} m/s. What is the magnitude of the boat's velocity relative to the shore?`,
    answer: p => Math.hypot(p.boat, p.current),
    wrong: p => [p.boat + p.current, Math.abs(p.boat - p.current), Math.hypot(p.boat, p.current) / 2], suffix: "m/s",
    diagram: p => ({
      type: "vector-addition",
      x: p.boat,
      y: p.current,
      xLabel: `east ${p.boat} m/s`,
      yLabel: `north ${p.current} m/s`,
      resultLabel: "shore speed = ?",
      description: `Vector addition of an eastward boat speed of ${p.boat} meters per second and a northward current of ${p.current} meters per second.`,
    }) },

  { type: "mc", id: "K-average-velocity-turn-concept", unit: "K", diff: "e",
    text: "A runner turns during a trip. Which quantity belongs in the numerator when calculating the runner's average velocity?",
    correct: "total displacement divided by total time",
    wrong: ["total distance divided by total time", "change in speed divided by total time", "total distance multiplied by total time"] },

  { type: "mc", id: "K-average-velocity-components-mc", unit: "K", diff: "m",
    gen: r => r.pick([
      { east: 30, north: 40, t: 10 },
      { east: 50, north: 120, t: 10 },
      { east: 60, north: 80, t: 20 },
    ]),
    example: { east: 30, north: 40, t: 10 },
    text: p => `A runner travels ${p.east} m east, then turns north and travels ${p.north} m. The trip takes ${p.t} s. What is the magnitude of the average velocity?`,
    answer: p => Math.hypot(p.east, p.north) / p.t,
    wrong: p => [(p.east + p.north) / p.t, p.east / p.t, p.north / p.t], suffix: "m/s",
    diagram: p => ({
      type: "vector-addition",
      x: p.east,
      y: p.north,
      xLabel: `east ${p.east} m`,
      yLabel: `north ${p.north} m`,
      resultLabel: "Δr = ?",
      description: `Displacement components of ${p.east} meters east and ${p.north} meters north over ${p.t} seconds.`,
    }) },

  { type: "mc", id: "K-average-acceleration-turn-mc", unit: "K", diff: "h",
    gen: r => r.pick([
      { initial: 3, final: 4, t: 1 },
      { initial: 5, final: 12, t: 2 },
      { initial: 8, final: 15, t: 1 },
    ]),
    example: { initial: 3, final: 4, t: 1 },
    text: p => `A cyclist's velocity changes from ${p.initial} m/s east to ${p.final} m/s north in ${p.t} s. What is the magnitude of its average acceleration?`,
    answer: p => Math.hypot(p.initial, p.final) / p.t,
    wrong: p => [
      Math.abs(p.final - p.initial) / p.t,
      (p.initial + p.final) / p.t,
      Math.hypot(p.initial, p.final) / (2 * p.t),
    ], suffix: "m/s²",
    diagram: p => ({
      type: "velocity-change",
      initialSpeed: p.initial,
      finalSpeed: p.final,
      angleDegrees: 90,
      description: `The cyclist's velocity changes from ${p.initial} meters per second east to ${p.final} meters per second north.`,
    }) },

  // ------------------------------------------------------------------ free response
  { type: "frq", id: "K-cyclist", unit: "K", diff: "h", label: "m",
    gen: r => ({ a: r.pick([1, 1.5, 2, 2.5, 3]), t1: r.pick([4, 5, 6, 8]), t2: r.pick([3, 4, 5, 6]) }), example: { a: 1.5, t1: 6, t2: 5 },
    text: p => `A cyclist starts from rest and accelerates uniformly at ${n(p.a)} m/s² for ${f1(p.t1)} s, then coasts at constant speed for another ${f1(p.t2)} s. What total distance does she travel?`,
    answer: p => 0.5 * p.a * p.t1 ** 2 + p.a * p.t1 * p.t2,
    diagram: p => {
      const vmax = p.a * p.t1;
      const total = p.t1 + p.t2;
      return {
        type: "xy-graph",
        yLabel: "v (m/s)",
        xLabel: "time t (s)",
        points: [
          { x: 0, y: 0 },
          { x: p.t1, y: vmax, label: `a = ${n(p.a)} m/s²` },
          { x: total, y: vmax },
        ],
        xTicks: [{ value: 0, label: "0" }, { value: p.t1, label: `${n(p.t1)} s` }],
        areaLabel: "Δx = ?",
        description: `Two-stage velocity-time graph: constant acceleration ${n(p.a)} m/s² from rest for ${f1(p.t1)} s, then constant speed for ${f1(p.t2)} s.`,
      };
    } },

  { type: "frq", id: "K-train-slow", unit: "K", diff: "h", label: "m/s²",
    gen: r => {
      const v1 = r.pick([20, 25, 30, 35]), v2 = r.pick([10, 15, 20]), a = r.pick([0.5, 1, 1.5, 2]);
      return { v1, v2, a, d: (v1 * v1 - v2 * v2) / (2 * a) };
    },
    ok: p => p.v2 < p.v1 && isInt(p.d) && p.d <= 600, example: { v1: 25, v2: 15, a: 1, d: 200 },
    text: p => `A train slows uniformly from ${p.v1} m/s to ${p.v2} m/s while covering ${p.d} m. What is the magnitude of its acceleration?`,
    answer: p => p.a,
    diagram: p => ({
      type: "velocity-time",
      initialVelocity: p.v1,
      finalVelocity: p.v2,
      duration: (p.v1 - p.v2) / p.a,
      durationLabel: `Δx = ${p.d} m`,
      showValues: true,
      description: `Velocity-time graph of a train slowing uniformly from ${p.v1} m/s to ${p.v2} m/s over ${p.d} meters.`,
    }) },

  { type: "frq", id: "K-throw-up-height-easy", unit: "K", diff: "e", label: "m",
    gen: r => ({ v: r.pick([15, 20, 25, 30]) }),
    example: { v: 25 },
    text: p => `A stone is thrown straight up at ${p.v} m/s from the ground (g = 10 m/s²). What maximum height does it reach?`,
    answer: p => p.v * p.v / 20,
    diagram: p => ({
      type: "linear-motion",
      variant: "vertical",
      dir: "up",
      massLabel: "stone",
      initialLabel: `v_0 = ${p.v} m/s`,
      heightLabel: "H_max = ?",
      description: `A stone thrown straight upward at ${p.v} meters per second from the ground.`,
    }) },

  { type: "frq", id: "K-throw-up-height", unit: "K", diff: "h", label: "m",
    gen: r => ({
      height: r.pick([2, 4, 6, 8, 10]),
      elevatorSpeed: r.pick([1, 2, 3, 4, 5]),
      v: r.pick([10, 12, 15, 18, 20]),
    }),
    example: { height: 4, elevatorSpeed: 3, v: 15 },
    text: p => `An elevator is moving upward at ${p.elevatorSpeed} m/s when it is ${p.height} m above the ground. A stone is thrown straight up from the elevator at ${p.v} m/s relative to it. Ignoring air resistance (g = 10 m/s²), what maximum height above the ground does the stone reach?`,
    answer: p => p.height + (p.v + p.elevatorSpeed) ** 2 / 20 },

  { type: "frq", id: "K-plane-package", unit: "K", diff: "h", label: "m",
    gen: r => ({ vx: r.pick([30, 40, 45, 50, 60]), t: r.pick([3, 4, 5, 6]) }), example: { vx: 45, t: 5 },
    text: p => `A plane flying horizontally at ${p.vx} m/s at an altitude of ${5 * p.t * p.t} m releases a package (g = 10 m/s², no air resistance). How far horizontally from the release point does the package land?`,
    answer: p => p.vx * p.t,
    diagram: p => ({
      type: "horizontal-projectile",
      launchSpeed: p.vx,
      knownHeight: 5 * p.t * p.t,
      knownRange: null,
      description: `A package released horizontally at ${p.vx} m/s from altitude ${5 * p.t * p.t} m; horizontal landing distance is unknown.`,
    }) },

  { type: "frq", id: "K-kick-range", unit: "K", diff: "h", label: "m",
    gen: r => ({ v0: r.pick([10, 15, 20, 25, 30]), ...r.pick(TRI) }), example: { v0: 20, deg: 37, s: 0.6, c: 0.8 },
    text: p => `A ball is kicked from level ground at ${p.v0} m/s at ${p.deg}° above the horizontal (sin ${p.deg}° = ${f2(p.s)}, cos ${p.deg}° = ${f2(p.c)}, g = 10 m/s²). How far does it travel horizontally before landing?`,
    answer: p => p.v0 * p.c * (2 * p.v0 * p.s / 10),
    diagram: p => ({
      type: "vector-addition",
      x: p.v0 * p.c,
      y: p.v0 * p.s,
      xLabel: "v_x",
      yLabel: "v_y",
      resultLabel: `v_0 = ${p.v0} m/s`,
      angleLabel: `${p.deg}°`,
      description: `The launch velocity of ${p.v0} meters per second is resolved into horizontal and vertical components at ${p.deg} degrees.`,
    }) },

  // ------------------------------------------------------------------ more free response
  { type: "frq", id: "K-constant-speed-time", unit: "K", diff: "e", label: "s",
    gen: r => ({ v: r.pick([2.5, 4, 5, 6, 8]), t: r.pick([10, 20, 25, 30, 40]) }),
    text: p => `A runner moves at a constant ${n(p.v)} m/s along a straight track. How long does it take her to cover ${n(p.v * p.t)} m?`,
    answer: p => p.t,
    diagram: p => ({
      type: "linear-motion",
      variant: "horizontal",
      massLabel: "runner",
      initialLabel: `v = ${n(p.v)} m/s`,
      distanceLabel: `${n(p.v * p.t)} m`,
      noteLabel: "t = ?",
      description: `A runner moving at constant ${n(p.v)} meters per second covering ${n(p.v * p.t)} meters.`,
    }) },

  { type: "frq", id: "K-accel-from-speeds", unit: "K", diff: "e", label: "m/s²",
    gen: r => ({ v1: r.pick([0, 5, 10, 15]), v2: r.pick([20, 25, 30]), t: r.pick([4, 5, 8, 10]) }),
    ok: p => p.v2 > p.v1 && dp((p.v2 - p.v1) / p.t, 2),
    text: p => `A car speeds up uniformly from ${p.v1 === 0 ? "rest" : `${p.v1} m/s`} to ${p.v2} m/s in ${p.t} s. What is the magnitude of its acceleration?`,
    answer: p => (p.v2 - p.v1) / p.t,
    diagram: p => ({
      type: "velocity-time",
      initialVelocity: p.v1,
      finalVelocity: p.v2,
      duration: p.t,
      showValues: true,
      description: `Velocity-time graph increasing uniformly from ${p.v1} m/s to ${p.v2} m/s over ${p.t} seconds.`,
    }) },

  { type: "frq", id: "K-projectile-horizontal-component", unit: "K", diff: "e", label: "m/s",
    gen: r => ({ v0: r.pick([10, 15, 20, 25]), ...r.pick(TRI) }),
    example: { v0: 20, deg: 37, s: 0.6, c: 0.8 },
    text: p => `A ball is launched at ${p.v0} m/s at ${p.deg}° above the horizontal (cos ${p.deg}° = ${f2(p.c)}). What is the horizontal component of its initial velocity?`,
    answer: p => p.v0 * p.c,
    diagram: p => ({
      type: "vector-addition",
      x: p.v0 * p.c,
      y: p.v0 * p.s,
      xLabel: "v_x = ?",
      yLabel: "v_y",
      resultLabel: `v_0 = ${p.v0} m/s`,
      angleLabel: `${p.deg}°`,
      description: `Velocity components for a ${p.v0} meters per second launch at ${p.deg} degrees above horizontal.`,
    }) },

  { type: "frq", id: "K-vector-displacement-magnitude", unit: "K", diff: "e", label: "m",
    gen: r => r.pick([{ east: 3, north: 4 }, { east: 5, north: 12 }, { east: 8, north: 15 }]),
    example: { east: 3, north: 4 },
    text: p => `A hiker walks ${p.east} m east and then ${p.north} m north. What is the magnitude of the hiker's displacement from the starting point?`,
    answer: p => Math.hypot(p.east, p.north),
    diagram: p => ({
      type: "vector-addition",
      x: p.east,
      y: p.north,
      xLabel: `east ${p.east} m`,
      yLabel: `north ${p.north} m`,
      resultLabel: "displacement = ?",
      description: `Right-angle displacement components: ${p.east} meters east and ${p.north} meters north.`,
    }) },

  { type: "frq", id: "K-average-velocity-east-component-frq", unit: "K", diff: "e", label: "m/s",
    gen: r => ({
      east: r.pick([10, 20, 30]),
      north: r.pick([10, 20, 30]),
      t: r.pick([2, 4, 5]),
    }),
    example: { east: 10, north: 20, t: 2 },
    text: p => `A runner travels ${p.east} m east, then turns north and travels ${p.north} m in a total of ${p.t} s. What is the eastward component of the average velocity?`,
    answer: p => p.east / p.t,
    diagram: p => ({
      type: "vector-addition",
      x: p.east,
      y: p.north,
      xLabel: `east ${p.east} m`,
      yLabel: `north ${p.north} m`,
      resultLabel: `t = ${p.t} s`,
      description: `Displacement vector of ${p.east} m east and ${p.north} m north completed in ${p.t} s.`,
    }) },

  { type: "frq", id: "K-average-acceleration-turn-frq-m", unit: "K", diff: "m", label: "m/s²",
    gen: r => r.pick([
      { initial: 6, final: 8, t: 5 },
      { initial: 8, final: 15, t: 5 },
      { initial: 5, final: 12, t: 13 },
    ]),
    example: { initial: 6, final: 8, t: 5 },
    text: p => `A cyclist turns from ${p.initial} m/s east to ${p.final} m/s north in ${p.t} s. What is the magnitude of the average acceleration?`,
    answer: p => Math.hypot(p.initial, p.final) / p.t,
    diagram: p => ({
      type: "velocity-change",
      initialSpeed: p.initial,
      finalSpeed: p.final,
      angleDegrees: 90,
      description: `The cyclist's velocity changes from ${p.initial} meters per second east to ${p.final} meters per second north.`,
    }) },

  { type: "frq", id: "K-drop-time", unit: "K", diff: "m", label: "s",
    gen: r => ({ t: r.pick([1, 1.5, 2, 2.5, 3, 4]) }),
    text: p => `A ball is dropped from rest from a height of ${n(5 * p.t * p.t)} m (g = 10 m/s², no air resistance). How long does it take to reach the ground?`,
    answer: p => p.t,
    diagram: p => ({
      type: "linear-motion",
      variant: "vertical",
      dir: "down",
      massLabel: "ball",
      initialLabel: "v_0 = 0",
      heightLabel: `${n(5 * p.t * p.t)} m`,
      finalLabel: "t = ?",
      description: `A ball dropped from rest from a height of ${n(5 * p.t * p.t)} m.`,
    }) },

  { type: "frq", id: "K-impact-speed", unit: "K", diff: "m", label: "m/s",
    gen: r => ({ H: r.pick([5, 20, 45, 80, 125]) }),
    text: p => `A rock falls from rest through a height of ${p.H} m (g = 10 m/s², no air resistance). What is its speed just before it hits the ground?`,
    answer: p => Math.sqrt(20 * p.H),
    diagram: p => ({
      type: "linear-motion",
      variant: "vertical",
      dir: "down",
      massLabel: "rock",
      initialLabel: "v_0 = 0",
      heightLabel: `${p.H} m`,
      finalLabel: "v = ?",
      description: `A rock falling from rest through a height of ${p.H} m.`,
    }) },

  { type: "frq", id: "K-accel-from-distance", unit: "K", diff: "m", label: "m/s²",
    gen: r => {
      const a = r.pick([1.5, 2, 2.5, 3, 4]), v = r.pick([6, 8, 10, 12, 15]);
      return { a, v, d: rnd(v * v / (2 * a), 4) };
    },
    ok: p => dp(p.d, 1),
    text: p => `A sprinter starting from rest accelerates uniformly and reaches ${p.v} m/s after covering ${n(p.d)} m. What is her acceleration?`,
    answer: p => p.a,
    diagram: p => ({
      type: "linear-motion",
      variant: "horizontal",
      massLabel: "sprinter",
      initialLabel: "v_0 = 0",
      finalLabel: `${p.v} m/s`,
      distanceLabel: `${n(p.d)} m`,
      noteLabel: "a = ?",
      description: `A sprinter accelerating uniformly from rest to ${p.v} m/s over ${n(p.d)} m.`,
    }) },

  { type: "frq", id: "K-thrown-down-speed", unit: "K", diff: "h", label: "m/s",
    gen: r => {
      const v0 = r.pick([5, 10, 15, 20]), v = r.pick([20, 25, 30, 35]);
      return { v0, v, H: rnd((v * v - v0 * v0) / 20, 4) };
    },
    ok: p => p.v > p.v0 && dp(p.H, 1),
    text: p => `A ball is thrown straight down at ${p.v0} m/s from a bridge ${n(p.H)} m above a river (g = 10 m/s², no air resistance). With what speed does it hit the water?`,
    answer: p => p.v,
    diagram: p => ({
      type: "linear-motion",
      variant: "vertical",
      dir: "down",
      massLabel: "ball",
      initialLabel: `v_0 = ${p.v0} m/s`,
      heightLabel: `${n(p.H)} m`,
      finalLabel: "v = ?",
      description: `A ball thrown straight down at ${p.v0} m/s from a height of ${n(p.H)} m.`,
    }) },

  { type: "frq", id: "K-cars-meet", unit: "K", diff: "m", label: "s",
    gen: r => ({ v1: r.pick([20, 25, 30]), v2: r.pick([15, 20, 25]), t: r.pick([20, 30, 40, 60]) }),
    text: p => `Two cars start ${(p.v1 + p.v2) * p.t} m apart on a straight road and drive toward each other at ${p.v1} m/s and ${p.v2} m/s. How long until they meet?`,
    answer: p => p.t,
    diagram: p => ({
      type: "linear-motion",
      variant: "horizontal",
      dir: "collide",
      objects: [
        { label: "Car 1", speedLabel: `${p.v1} m/s`, dir: "right" },
        { label: "Car 2", speedLabel: `${p.v2} m/s`, dir: "left" },
      ],
      distanceLabel: `${(p.v1 + p.v2) * p.t} m`,
      noteLabel: "t_meet = ?",
      description: `Two cars initially ${(p.v1 + p.v2) * p.t} m apart approaching each other at ${p.v1} m/s and ${p.v2} m/s.`,
    }) },

  { type: "frq", id: "K-relative-catch-up-delayed", unit: "K", diff: "e", label: "s",
    gen: r => r.pick([{ runner: 3, cyclist: 5, delay: 4 }, { runner: 4, cyclist: 7, delay: 6 }, { runner: 5, cyclist: 8, delay: 6 }]),
    example: { runner: 3, cyclist: 5, delay: 4 },
    text: p => `A runner passes a marker moving east at ${p.runner} m/s. ${p.delay} s later, a cyclist passes the same marker moving east at ${p.cyclist} m/s. How long after the cyclist passes the marker will it catch the runner?`,
    answer: p => p.runner * p.delay / (p.cyclist - p.runner),
    diagram: p => ({
      type: "linear-motion",
      variant: "same-origin",
      objects: [
        { label: "Runner", speedLabel: `${p.runner} m/s (+${p.delay} s head start)`, dir: "right" },
        { label: "Cyclist", speedLabel: `${p.cyclist} m/s`, dir: "right" },
      ],
      description: `Runner at ${p.runner} m/s with a ${p.delay} s head start ahead of a cyclist moving at ${p.cyclist} m/s.`,
    }) },

  { type: "frq", id: "K-relative-acceleration-2d", unit: "K", diff: "m", label: "m/s²",
    gen: r => r.pick([
      { ax: 5, ay: 4, bx: 2, by: 0 },
      { ax: 8, ay: 7, bx: 4, by: 4 },
      { ax: 7, ay: 8, bx: 4, by: 4 },
    ]),
    example: { ax: 5, ay: 4, bx: 2, by: 0 },
    text: p => `Two drones are moving horizontally. At an instant, drone A accelerates ${p.ax} m/s² east and ${p.ay} m/s² north, while drone B accelerates ${p.bx} m/s² east and ${p.by} m/s² north. What is the magnitude of A's acceleration relative to B?`,
    answer: p => Math.hypot(p.ax - p.bx, p.ay - p.by),
    diagram: p => ({
      type: "vector-addition",
      variant: "two-vectors",
      vectors: [
        { title: "DRONE A", x: p.ax, y: p.ay, label: `${p.ax} E, ${p.ay} N (m/s²)` },
        { title: "DRONE B", x: p.bx, y: p.by, label: `${p.bx} E, ${p.by} N (m/s²)` },
      ],
      noteLabel: "a_rel = ?",
      description: `Acceleration vectors for drone A (${p.ax} E, ${p.ay} N) m/s² and drone B (${p.bx} E, ${p.by} N) m/s².`,
    }) },

  { type: "frq", id: "K-relative-separation-after-time-2d", unit: "K", diff: "e", label: "m",
    gen: r => r.pick([
      { rx: 12, ry: 5, vx: 2, vy: 1, xDir: "west", yDir: "south", sx: -1, sy: -1, t: 2 },
      { rx: 8, ry: 6, vx: 1, vy: 1, xDir: "west", yDir: "south", sx: -1, sy: -1, t: 2 },
      { rx: 4, ry: 3, vx: 1, vy: 2, xDir: "east", yDir: "north", sx: 1, sy: 1, t: 2 },
    ]),
    example: { rx: 12, ry: 5, vx: 2, vy: 1, xDir: "west", yDir: "south", sx: -1, sy: -1, t: 2 },
    text: p => `At t = 0, the position of object A relative to object B is ${p.rx} m east and ${p.ry} m north. The velocity of object A relative to object B is ${p.vx} m/s ${p.xDir} and ${p.vy} m/s ${p.yDir}. Assuming constant velocities, what is their separation after ${p.t} s?`,
    answer: p => Math.hypot(p.rx + p.sx * p.vx * p.t, p.ry + p.sy * p.vy * p.t),
    diagram: p => ({
      type: "vector-addition",
      x: p.rx,
      y: p.ry,
      xLabel: `r_x0 = ${p.rx} m E`,
      yLabel: `r_y0 = ${p.ry} m N`,
      resultLabel: `after ${p.t} s: d = ?`,
      description: `Initial 2D separation (${p.rx} m east, ${p.ry} m north) changing at relative velocity (${p.vx} m/s ${p.xDir}, ${p.vy} m/s ${p.yDir}).`,
    }) },

  { type: "frq", id: "K-relative-velocity-direction-2d", unit: "K", diff: "m", label: "°",
    gen: r => {
      const bx = r.int(1, 10);
      const ay = r.int(1, 10);
      return {
        ax: bx + r.dec(1, 14, 1),
        ay,
        bx,
        by: ay + r.dec(1, 14, 1),
      };
    },
    example: { ax: 11.4, ay: 4.2, bx: 2, by: 9.4 },
    text: p => `Drone A moves ${p.ax} m/s east and ${p.ay} m/s north. Drone B moves ${p.bx} m/s east and ${p.by} m/s north. At what angle south of east is A's velocity relative to B?`,
    answer: p => Math.atan2(p.by - p.ay, p.ax - p.bx) * 180 / Math.PI,
    diagram: p => ({
      type: "vector-addition",
      variant: "two-vectors",
      vectors: [
        { title: "DRONE A", x: p.ax, y: p.ay, label: `${p.ax} E, ${p.ay} N (m/s)` },
        { title: "DRONE B", x: p.bx, y: p.by, label: `${p.bx} E, ${p.by} N (m/s)` },
      ],
      noteLabel: "angle θ south of east = ?",
      description: `Velocity vectors for drone A (${p.ax} m/s E, ${p.ay} m/s N) and drone B (${p.bx} m/s E, ${p.by} m/s N).`,
    }) },

  { type: "frq", id: "K-relative-closest-approach-time-2d", unit: "K", diff: "h", label: "s",
    gen: r => r.pick([
      { west: 10, south: 5, east: 3, north: 4 },
      { west: 15, south: 5, east: 4, north: 2 },
      { west: 18, south: 6, east: 3, north: 2 },
    ]),
    example: { west: 10, south: 5, east: 3, north: 4 },
    text: p => `The position of object A relative to object B is ${p.west} m west and ${p.south} m south. The velocity of object A relative to object B is ${p.east} m/s east and ${p.north} m/s north. Assuming constant velocities, how long from now until their separation is smallest?`,
    answer: p => (p.west * p.east + p.south * p.north) / (p.east * p.east + p.north * p.north),
    diagram: p => ({
      type: "vector-addition",
      variant: "two-vectors",
      vectors: [
        { title: "REL. POSITION", x: -p.west, y: -p.south, label: `${p.west} m W, ${p.south} m S` },
        { title: "REL. VELOCITY", x: p.east, y: p.north, label: `${p.east} E, ${p.north} N (m/s)` },
      ],
      noteLabel: "t_min = ?",
      description: `Relative position (${p.west} m W, ${p.south} m S) and relative velocity (${p.east} m/s E, ${p.north} m/s N).`,
    }) },

  { type: "frq", id: "K-relative-speed-after-acceleration-2d", unit: "K", diff: "h", label: "m/s",
    gen: r => r.pick([
      { vae: 10, van: 2, vbe: 4, vbn: 5, aaw: 1, aan: 3, abe: 1, abs: 1, t: 2 },
      { vae: 12, van: 1, vbe: 3, vbn: 5, aaw: 1, aan: 2, abe: 1, abs: 1, t: 1 },
      { vae: 8, van: 6, vbe: 2, vbn: 3, aaw: 2, aan: 1, abe: 1, abs: 2, t: 2 },
    ]),
    example: { vae: 10, van: 2, vbe: 4, vbn: 5, aaw: 1, aan: 3, abe: 1, abs: 1, t: 2 },
    text: p => `At t = 0, A moves ${p.vae} m/s east and ${p.van} m/s north; B moves ${p.vbe} m/s east and ${p.vbn} m/s north. A accelerates ${p.aaw} m/s² west and ${p.aan} m/s² north, while B accelerates ${p.abe} m/s² east and ${p.abs} m/s² south. What is the magnitude of A's velocity relative to B after ${p.t} s?`,
    answer: p => Math.hypot(
      p.vae - p.vbe - (p.aaw + p.abe) * p.t,
      p.van - p.vbn + (p.aan + p.abs) * p.t,
    ),
    diagram: p => ({
      type: "vector-addition",
      variant: "two-vectors",
      vectors: [
        { title: "OBJECT A (t = 0)", x: p.vae, y: p.van, label: `${p.vae} E, ${p.van} N (m/s)` },
        { title: "OBJECT B (t = 0)", x: p.vbe, y: p.vbn, label: `${p.vbe} E, ${p.vbn} N (m/s)` },
      ],
      noteLabel: `after ${p.t} s: v_rel = ?`,
      description: `Two accelerating 2D objects starting at t = 0 over ${p.t} s; find final relative speed.`,
    }) },

  { type: "frq", id: "K-relative-cars-perpendicular-speed-frq", unit: "K", diff: "e", label: "m/s",
    gen: r => ({
      vA: r.pick([6, 8, 9, 10, 12, 15, 16, 20]),
      vB: r.pick([6, 8, 12, 15, 16, 20]),
      dirA: r.pick(["east", "west"]),
      dirB: r.pick(["north", "south"]),
    }),
    example: { vA: 12, vB: 16, dirA: "east", dirB: "north" },
    text: p => `Car A drives ${p.dirA} at ${p.vA} m/s and car B drives ${p.dirB} at ${p.vB} m/s on perpendicular straight roads. What is the magnitude of car A's velocity relative to car B?`,
    answer: p => Math.hypot(p.vA, p.vB),
    diagram: p => ({
      type: "vector-addition",
      variant: "two-vectors",
      vectors: [
        { title: "CAR A", x: p.dirA === "east" ? p.vA : -p.vA, y: 0, label: `${p.vA} m/s ${p.dirA}` },
        { title: "CAR B", x: 0, y: p.dirB === "north" ? p.vB : -p.vB, label: `${p.vB} m/s ${p.dirB}` },
      ],
      noteLabel: "v_rel = ?",
      description: `Car A moving ${p.dirA} at ${p.vA} m/s and car B moving ${p.dirB} at ${p.vB} m/s on perpendicular roads.`,
    }) },

  { type: "frq", id: "K-relative-cars-perpendicular-direction-frq", unit: "K", diff: "m", label: "°", tol: 0.03,
    gen: r => ({ vA: r.dec(6, 20, 1), vB: r.dec(6, 20, 1) }),
    example: { vA: 11.2, vB: 7.3 },
    text: p => `Car A drives east at ${p.vA} m/s while car B drives north at ${p.vB} m/s along perpendicular roads. At what angle south of east is car A's velocity relative to car B?`,
    answer: p => Math.atan2(p.vB, p.vA) * 180 / Math.PI,
    diagram: p => ({
      type: "vector-addition",
      variant: "two-vectors",
      vectors: [
        { title: "CAR A", x: p.vA, y: 0, label: `${p.vA} m/s east` },
        { title: "CAR B", x: 0, y: p.vB, label: `${p.vB} m/s north` },
      ],
      noteLabel: "angle θ south of east = ?",
      description: `Car A moving east at ${p.vA} m/s and car B moving north at ${p.vB} m/s.`,
    }) },

  { type: "frq", id: "K-relative-cars-angle-speed-frq", unit: "K", diff: "h", label: "m/s", tol: 0.03,
    gen: r => ({
      vA: r.pick([10, 12, 15, 18, 20, 25]),
      vB: r.pick([6, 8, 10, 12, 15]),
      ...r.pick([{ deg: 30 }, { deg: 37, c: 0.8 }, { deg: 45 }, { deg: 53, c: 0.6 }, { deg: 60 }, { deg: 90 }, { deg: 120 }, { deg: 135 }]),
    }),
    ok: p => !(p.vA === p.vB && p.deg === 0),
    example: { vA: 15, vB: 10, deg: 60 },
    text: p => `Car A drives due east at ${p.vA} m/s while car B drives at ${p.vB} m/s in a direction ${p.deg}° north of east${p.c ? ` (cos ${p.deg}° = ${f2(p.c)})` : ""}. What is the speed of car A relative to car B?`,
    answer: p => Math.sqrt(p.vA * p.vA + p.vB * p.vB - 2 * p.vA * p.vB * (p.c ?? Math.cos(p.deg * Math.PI / 180))),
    diagram: p => ({
      type: "velocity-change",
      initialSpeed: p.vB,
      finalSpeed: p.vA,
      angleDegrees: p.deg,
      hideDiffArrow: true,
      initialLabel: `v_B = ${p.vB} m/s`,
      finalLabel: `v_A = ${p.vA} m/s`,
      diffLabel: "v_rel = ?",
      description: `Car A east at ${p.vA} m/s and car B at ${p.vB} m/s angled ${p.deg} degrees north of east.`,
    }) },

  { type: "frq", id: "K-relative-cars-angle-direction-frq", unit: "K", diff: "h", label: "°", tol: 0.03,
    gen: r => {
      const deg = r.int(20, 70);
      const radians = deg * Math.PI / 180;
      return {
        vA: r.int(20, 40),
        vB: r.int(4, 12),
        deg,
        s: Math.sin(radians),
        c: Math.cos(radians),
        show: false,
      };
    },
    ok: p => p.vA * p.c - p.vB >= 2,
    example: {
      vA: 24,
      vB: 7,
      deg: 42,
      s: Math.sin(42 * Math.PI / 180),
      c: Math.cos(42 * Math.PI / 180),
      show: false,
    },
    text: p => `Car A drives at ${p.vA} m/s at ${p.deg}° north of east${p.show ? ` (sin ${p.deg}° = ${f2(p.s)}, cos ${p.deg}° = ${f2(p.c)})` : ""}, while car B drives due east at ${p.vB} m/s. At what angle north of east is car A's velocity relative to car B?`,
    answer: p => Math.atan2(p.vA * p.s, p.vA * p.c - p.vB) * 180 / Math.PI,
    diagram: p => ({
      type: "vector-addition",
      variant: "two-vectors",
      vectors: [
        { title: "CAR A", x: p.vA * p.c, y: p.vA * p.s, label: `${p.vA} m/s (${p.deg}° N of E)` },
        { title: "CAR B", x: p.vB, y: 0, label: `${p.vB} m/s east` },
      ],
      noteLabel: "angle θ north of east = ?",
      description: `Car A moving at ${p.vA} m/s at ${p.deg} degrees north of east relative to car B moving east at ${p.vB} m/s.`,
    }) },

  { type: "frq", id: "K-relative-train-pass-1d-frq", unit: "K", diff: "m", label: "s",
    gen: r => ({
      L1: r.pick([60, 80, 100, 120]),
      L2: r.pick([60, 80, 100, 120]),
      vA: r.pick([15, 20, 25, 30]),
      vB: r.pick([10, 15, 20]),
      dir: r.pick(["opposite", "same"]),
    }),
    ok: p => (p.dir === "opposite"
      ? dp((p.L1 + p.L2) / (p.vA + p.vB), 2)
      : (p.vA > p.vB && dp((p.L1 + p.L2) / (p.vA - p.vB), 2))),
    example: { L1: 80, L2: 120, vA: 25, vB: 15, dir: "opposite" },
    text: p => `A train of length ${p.L1} m moving at ${p.vA} m/s and a second train of length ${p.L2} m moving at ${p.vB} m/s travel in ${p.dir === "opposite" ? "opposite directions" : "the same direction"} on parallel straight tracks. How long does it take from the instant the front of the faster train reaches the ${p.dir === "opposite" ? "front" : "rear"} of the other train until the trains completely pass each other?`,
    answer: p => (p.dir === "opposite" ? (p.L1 + p.L2) / (p.vA + p.vB) : (p.L1 + p.L2) / (p.vA - p.vB)),
    diagram: p => ({
      type: "linear-motion",
      variant: "horizontal",
      objects: [
        { label: `Train A (${p.L1} m)`, speedLabel: `${p.vA} m/s`, dir: "right", xFrac: 0.28 },
        { label: `Train B (${p.L2} m)`, speedLabel: `${p.vB} m/s`, dir: p.dir === "opposite" ? "left" : "right", xFrac: 0.72 },
      ],
      noteLabel: "t_pass = ?",
      description: `A ${p.L1} m train at ${p.vA} m/s passing a ${p.L2} m train at ${p.vB} m/s traveling in ${p.dir === "opposite" ? "opposite directions" : "the same direction"}.`,
    }) },

  { type: "frq", id: "K-relative-rain-angle-2d-frq", unit: "K", diff: "m", label: "°", tol: 0.03,
    gen: r => ({ vCar: r.dec(4, 18, 1), vRain: r.dec(5, 22, 1) }),
    example: { vCar: 5.5, vRain: 9.2 },
    text: p => `Raindrops fall straight down at ${p.vRain} m/s relative to the ground while a car drives horizontally at ${p.vCar} m/s. Relative to a passenger in the car, at what angle from the vertical do the raindrops appear to fall?`,
    answer: p => Math.atan2(p.vCar, p.vRain) * 180 / Math.PI,
    diagram: p => ({
      type: "vector-addition",
      variant: "two-vectors",
      vectors: [
        { title: "RAIN (GROUND)", x: 0, y: -p.vRain, label: `${p.vRain} m/s down` },
        { title: "CAR", x: p.vCar, y: 0, label: `${p.vCar} m/s horiz.` },
      ],
      noteLabel: "apparent angle from vertical = ?",
      description: `Rain falling vertically at ${p.vRain} m/s observed from a car moving horizontally at ${p.vCar} m/s.`,
    }) },

  { type: "frq", id: "K-relative-perpendicular-separation-2d-frq", unit: "K", diff: "h", label: "m",
    gen: r => ({ vA: r.pick([6, 8, 9, 12, 15]), vB: r.pick([8, 12, 15, 16, 20]), t: r.pick([2, 3, 4, 5]) }),
    ok: p => isInt(Math.hypot(p.vA, p.vB)),
    example: { vA: 6, vB: 8, t: 3 },
    text: p => `Two cars start simultaneously from the same intersection and drive along perpendicular straight roads: car A moves east at ${p.vA} m/s and car B moves north at ${p.vB} m/s. What is the straight-line distance between the two cars after ${p.t} s?`,
    answer: p => Math.hypot(p.vA, p.vB) * p.t,
    diagram: p => ({
      type: "vector-addition",
      variant: "two-vectors",
      vectors: [
        { title: "CAR A", x: p.vA, y: 0, label: `${p.vA} m/s east` },
        { title: "CAR B", x: 0, y: p.vB, label: `${p.vB} m/s north` },
      ],
      noteLabel: `separation after ${p.t} s = ?`,
      description: `Car A driving east at ${p.vA} m/s and car B driving north at ${p.vB} m/s from a common intersection over ${p.t} s.`,
    }) },

  { type: "frq", id: "K-max-height-angle", unit: "K", diff: "h", label: "m",
    gen: r => ({ v0: r.pick([10, 15, 20, 25, 30]), ...r.pick(TRI) }),
    text: p => `A ball is launched from level ground at ${p.v0} m/s at ${p.deg}° above the horizontal (sin ${p.deg}° = ${f2(p.s)}, g = 10 m/s²). What maximum height above the ground does it reach?`,
    answer: p => (p.v0 * p.s) ** 2 / 20,
    diagram: p => ({
      type: "horizontal-projectile",
      launchSpeed: p.v0,
      speedLabel: `v_0 = ${p.v0} m/s`,
      launchAngle: p.deg,
      heightLabel: "H = ?",
      description: `Projectile launched at ${p.v0} m/s at ${p.deg} degrees above horizontal; maximum height H is unknown.`,
    }) },

  { type: "frq", id: "K-speed-at-height", unit: "K", diff: "h", label: "m/s",
    gen: r => {
      const v0 = r.pick([15, 20, 25, 30]), v = r.pick([5, 10, 15, 20]);
      return { v0, v, h: rnd((v0 * v0 - v * v) / 20, 4) };
    },
    ok: p => p.v < p.v0 && dp(p.h, 2),
    text: p => `A ball is thrown straight up at ${p.v0} m/s (g = 10 m/s², no air resistance). What is its speed when it is ${n(p.h)} m above the launch point?`,
    answer: p => p.v,
    diagram: p => ({
      type: "linear-motion",
      variant: "vertical",
      dir: "up",
      massLabel: "ball",
      initialLabel: `v_0 = ${p.v0} m/s`,
      heightLabel: `h = ${n(p.h)} m`,
      finalLabel: "v = ?",
      description: `A ball thrown upward at ${p.v0} m/s passing a height of ${n(p.h)} m.`,
    }) },

  { type: "frq", id: "K-accelerate-then-brake", unit: "K", diff: "h", label: "m",
    gen: r => ({ a1: r.pick([1, 2, 3, 4]), t1: r.pick([4, 5, 6, 8, 10]), a2: r.pick([2, 4, 5]) }),
    ok: p => dp(0.5 * p.a1 * p.t1 ** 2 + (p.a1 * p.t1) ** 2 / (2 * p.a2), 1),
    text: p => `A car starts from rest and accelerates uniformly at ${n(p.a1)} m/s² for ${p.t1} s. The driver then brakes with a constant deceleration of ${n(p.a2)} m/s² until the car stops. What total distance does the car travel?`,
    answer: p => 0.5 * p.a1 * p.t1 ** 2 + (p.a1 * p.t1) ** 2 / (2 * p.a2),
    diagram: p => {
      const vmax = p.a1 * p.t1;
      const total = p.t1 + vmax / p.a2;
      return {
        type: "xy-graph",
        yLabel: "v (m/s)",
        xLabel: "time t (s)",
        points: [
          { x: 0, y: 0 },
          { x: p.t1, y: vmax, label: `a_1 = ${n(p.a1)} m/s²` },
          { x: total, y: 0, label: `stops` },
        ],
        xTicks: [{ value: 0, label: "0" }, { value: p.t1, label: `${p.t1} s` }],
        areaLabel: "Δx = ?",
        description: `Two-stage velocity-time graph: car accelerates at ${n(p.a1)} m/s² for ${p.t1} s, then brakes at ${n(p.a2)} m/s² to rest.`,
      };
    } },

  // ------------------------------------------------------------------ average vectors during a turn
  { type: "frq", id: "K-average-velocity-turn", unit: "K", diff: "h", label: "m/s", tol: 0.03,
    gen: r => ({
      vehicle: r.pick(["cyclist", "car", "skateboarder"]),
      radius: r.pick([12, 16, 20]),
      angle: r.pick([60, 90, 120]),
      t: r.pick([2, 4, 5]),
    }),
    example: { vehicle: "cyclist", radius: 12, angle: 60, t: 4 },
    text: p => `A ${p.vehicle} follows a circular path of radius ${p.radius} m and turns through ${p.angle}° in ${p.t} s. What is the magnitude of its average velocity vector during that interval?`,
    answer: p => 2 * p.radius * Math.sin(p.angle * Math.PI / 360) / p.t,
    diagram: p => ({
      type: "vector-addition",
      x: p.radius * Math.sin(p.angle * Math.PI / 180),
      y: p.radius * (1 - Math.cos(p.angle * Math.PI / 180)),
      xLabel: "east displacement",
      yLabel: "north displacement",
      resultLabel: "displacement vector",
      description: `The displacement chord for a ${p.angle}-degree turn on a circular path of radius ${p.radius} meters, resolved into east and north components.`,
    }) },

  { type: "frq", id: "K-average-acceleration-turn", unit: "K", diff: "h", label: "m/s²", tol: 0.03,
    gen: r => ({
      vehicle: r.pick(["cyclist", "car", "skateboarder"]),
      speed: r.pick([4, 6, 8, 10]),
      angle: r.pick([60, 90, 120]),
      t: r.pick([2, 4, 5]),
    }),
    example: { vehicle: "cyclist", speed: 6, angle: 60, t: 2 },
    text: p => `A ${p.vehicle} moves at a constant ${p.speed} m/s while turning through ${p.angle}° in ${p.t} s. What is the magnitude of its average acceleration during the turn?`,
    answer: p => 2 * p.speed * Math.sin(p.angle * Math.PI / 360) / p.t,
    diagram: p => ({
      type: "velocity-change",
      initialSpeed: p.speed,
      finalSpeed: p.speed,
      angleDegrees: p.angle,
      description: `Initial and final velocity vectors of ${p.speed} meters per second separated by a ${p.angle}-degree turn; their vector difference is the change in velocity.`,
    }) },

  { type: "frq", id: "K-average-velocity-right-angle-turn", unit: "K", diff: "h", label: "m/s", tol: 0.03,
    gen: r => ({
      vehicle: r.pick(["cyclist", "runner", "skateboarder"]),
      east: r.pick([30, 40, 60, 80]),
      north: r.pick([30, 40, 60, 80]),
      t: r.pick([5, 10, 20]),
    }),
    example: { vehicle: "cyclist", east: 30, north: 40, t: 10 },
    text: p => `A ${p.vehicle} rides ${p.east} m east, then turns north and rides ${p.north} m. The entire trip takes ${p.t} s. What is the magnitude of the average velocity for the trip?`,
    answer: p => Math.hypot(p.east, p.north) / p.t,
    diagram: p => ({
      type: "vector-addition",
      x: p.east,
      y: p.north,
      xLabel: `east ${p.east} m`,
      yLabel: `north ${p.north} m`,
      resultLabel: "total displacement",
      description: `A right-angle trip with displacement ${p.east} meters east and ${p.north} meters north.`,
    }) },

  { type: "frq", id: "K-average-acceleration-changing-speed-turn", unit: "K", diff: "h", label: "m/s²", tol: 0.03,
    gen: r => ({
      vehicle: r.pick(["cyclist", "car", "skateboarder"]),
      initialSpeed: r.pick([3, 5, 8]),
      finalSpeed: r.pick([4, 7, 10]),
      angle: r.pick([60, 90, 120]),
      t: r.pick([2, 4, 5]),
    }),
    example: { vehicle: "cyclist", initialSpeed: 3, finalSpeed: 4, angle: 90, t: 5 },
    text: p => `A ${p.vehicle} changes direction by ${p.angle}° while turning. Its speed changes from ${p.initialSpeed} m/s to ${p.finalSpeed} m/s over ${p.t} s. What is the magnitude of its average acceleration?`,
    answer: p => Math.sqrt(
      p.initialSpeed ** 2 + p.finalSpeed ** 2
      - 2 * p.initialSpeed * p.finalSpeed * Math.cos(p.angle * Math.PI / 180),
    ) / p.t,
    diagram: p => ({
      type: "velocity-change",
      initialSpeed: p.initialSpeed,
      finalSpeed: p.finalSpeed,
      angleDegrees: p.angle,
      description: `Initial velocity ${p.initialSpeed} meters per second and final velocity ${p.finalSpeed} meters per second are separated by a ${p.angle}-degree turn; their vector difference is the change in velocity.`,
    }) },

  { type: "frq", id: "K-average-velocity-u-turn", unit: "K", diff: "h", label: "m/s", tol: 0.03,
    gen: r => ({
      vehicle: r.pick(["cyclist", "car", "skateboarder"]),
      radius: r.pick([20, 30, 40, 50]),
      t: r.pick([5, 10, 20]),
    }),
    example: { vehicle: "car", radius: 40, t: 10 },
    text: p => `A ${p.vehicle} completes a semicircular U-turn with radius ${p.radius} m in ${p.t} s. What is the magnitude of its average velocity during the turn?`,
    answer: p => 2 * p.radius / p.t,
    diagram: p => ({
      type: "circular-motion",
      variant: "semicircular-turn",
      radiusLabel: `R = ${p.radius} m`,
      description: `A ${p.vehicle} completing a semicircular U-turn of radius ${p.radius} m in ${p.t} s.`,
    }) },

  { type: "frq", id: "K-average-velocity-right-angle-direction", unit: "K", diff: "h", label: "°", tol: 0.03,
    gen: r => ({
      traveler: r.pick(["runner", "cyclist", "hiker"]),
      east: r.int(20, 100),
      north: r.int(20, 100),
    }),
    example: { traveler: "runner", east: 37, north: 52 },
    text: p => `A ${p.traveler} travels ${p.east} m east, then ${p.north} m north. In what direction is the average velocity, measured north of east?`,
    answer: p => Math.atan2(p.north, p.east) * 180 / Math.PI,
    diagram: p => ({
      type: "vector-addition",
      x: p.east,
      y: p.north,
      xLabel: `east ${p.east} m`,
      yLabel: `north ${p.north} m`,
      resultLabel: "average velocity direction",
      description: `A right-angle displacement vector with ${p.east} meters eastward and ${p.north} meters northward components.`,
    }) },

  { type: "frq", id: "K-average-acceleration-east-component-turn", unit: "K", diff: "h", label: "m/s²", tol: 0.03,
    gen: r => ({
      vehicle: r.pick(["cyclist", "car", "skateboarder"]),
      initialSpeed: r.pick([4, 6, 8]),
      finalSpeed: r.pick([3, 5, 7]),
      t: r.pick([2, 4, 5]),
    }),
    example: { vehicle: "car", initialSpeed: 6, finalSpeed: 5, t: 2 },
    text: p => `A ${p.vehicle}'s velocity changes from ${p.initialSpeed} m/s east to ${p.finalSpeed} m/s north over ${p.t} s. Taking east as positive, what is the east-west component of its average acceleration?`,
    answer: p => -p.initialSpeed / p.t,
    diagram: p => ({
      type: "velocity-change",
      initialSpeed: p.initialSpeed,
      finalSpeed: p.finalSpeed,
      angleDegrees: 90,
      description: `The velocity changes from ${p.initialSpeed} meters per second east to ${p.finalSpeed} meters per second north.`,
    }) },

  { type: "frq", id: "K-average-acceleration-turn-direction", unit: "K", diff: "h", label: "°", tol: 0.03,
    gen: r => ({
      vehicle: r.pick(["cyclist", "car", "skateboarder"]),
      speed: r.pick([4, 6, 8, 10]),
      angle: r.int(20, 160),
    }),
    example: { vehicle: "cyclist", speed: 6, angle: 104 },
    text: p => `A ${p.vehicle} maintains a speed of ${p.speed} m/s while turning counterclockwise through ${p.angle}°. What is the direction of its average acceleration, measured counterclockwise from its initial direction of motion?`,
    answer: p => 90 + p.angle / 2,
    diagram: p => ({
      type: "velocity-change",
      initialSpeed: p.speed,
      finalSpeed: p.speed,
      angleDegrees: p.angle,
      description: `Velocity vector rotating counterclockwise by ${p.angle} degrees while keeping constant speed ${p.speed} m/s.`,
    }) },

  // ------------------------------------------------------------------ river and airplane vector addition
  { type: "frq", id: "K-river-direct-drift", unit: "K", diff: "h", label: "m",
    gen: r => ({ v: r.pick([5, 6, 8, 10]), current: r.pick([1, 1.5, 2, 2.5, 3]), width: r.pick([100, 150, 200, 250]) }),
    example: { v: 8, current: 2, width: 160 },
    text: p => `A boat moves at ${f1(p.v)} m/s relative to the water and points straight across a ${p.width} m wide river. The river flows downstream at ${f1(p.current)} m/s. How far downstream does the boat land?`,
    answer: p => p.current * p.width / p.v,
    diagram: p => ({
      type: "vector-addition",
      variant: "two-vectors",
      vectors: [
        { title: "BOAT (IN WATER)", x: 0, y: p.v, label: `${f1(p.v)} m/s across` },
        { title: "CURRENT", x: p.current, y: 0, label: `${f1(p.current)} m/s downstream` },
      ],
      noteLabel: `width ${p.width} m · drift = ?`,
      description: `Boat velocity ${f1(p.v)} m/s straight across a ${p.width} m river with ${f1(p.current)} m/s downstream current.`,
    }) },

  { type: "frq", id: "K-river-direct-track-angle", unit: "K", diff: "h", label: "°",
    gen: r => ({ v: r.dec(5, 15, 1), current: r.dec(0.5, 5, 1) }),
    example: { v: 9.3, current: 2.1 },
    text: p => `A boat points straight across a river at ${f1(p.v)} m/s relative to the water while the river flows downstream at ${f1(p.current)} m/s. At what angle downstream from straight across does the boat actually move?`,
    answer: p => Math.atan2(p.current, p.v) * 180 / Math.PI,
    diagram: p => ({
      type: "vector-addition",
      variant: "two-vectors",
      vectors: [
        { title: "BOAT (IN WATER)", x: 0, y: p.v, label: `${f1(p.v)} m/s across` },
        { title: "CURRENT", x: p.current, y: 0, label: `${f1(p.current)} m/s downstream` },
      ],
      noteLabel: "angle θ from straight across = ?",
      description: `Boat speed ${f1(p.v)} m/s straight across and downstream current ${f1(p.current)} m/s.`,
    }) },

  { type: "frq", id: "K-river-straight-crossing-angle", unit: "K", diff: "h", label: "°",
    gen: r => {
      const v = r.dec(8, 15, 1);
      return { v, current: r.dec(0.5, Math.min(7, v - 1), 1) };
    },
    example: { v: 12, current: 5.1 },
    text: p => `A river flows downstream at ${f1(p.current)} m/s, and a boat moves at ${p.v} m/s relative to the water. At what angle upstream from straight across must the boat point to travel straight across?`,
    answer: p => Math.asin(p.current / p.v) * 180 / Math.PI,
    diagram: p => ({
      type: "vector-addition",
      variant: "two-vectors",
      vectors: [
        { title: "BOAT (IN WATER)", x: -p.current, y: Math.sqrt(p.v * p.v - p.current * p.current), label: `${p.v} m/s (θ = ? upstream)` },
        { title: "CURRENT", x: p.current, y: 0, label: `${f1(p.current)} m/s downstream` },
      ],
      noteLabel: "goal: travel straight across",
      description: `Boat headed upstream at speed ${p.v} m/s alongside a ${f1(p.current)} m/s downstream current to cross straight.`,
    }) },

  { type: "frq", id: "K-river-compensated-cross-time", unit: "K", diff: "h", label: "s",
    gen: r => ({ v: r.pick([8, 10, 12, 15]), current: r.pick([3, 4, 5, 6]), width: r.pick([120, 180, 240, 300]) }),
    example: { v: 10, current: 6, width: 240 },
    text: p => `A ${p.width} m wide river flows downstream at ${f1(p.current)} m/s. A boat moves at ${p.v} m/s relative to the water and is aimed upstream just enough to travel straight across. How long does the crossing take?`,
    answer: p => p.width / Math.sqrt(p.v * p.v - p.current * p.current),
    diagram: p => ({
      type: "vector-addition",
      variant: "two-vectors",
      vectors: [
        { title: "BOAT (IN WATER)", x: -p.current, y: Math.sqrt(p.v * p.v - p.current * p.current), label: `${p.v} m/s (aimed upstream)` },
        { title: "CURRENT", x: p.current, y: 0, label: `${f1(p.current)} m/s downstream` },
      ],
      noteLabel: `width ${p.width} m · crossing time = ?`,
      description: `Boat aimed upstream at ${p.v} m/s across a ${p.width} m river with ${f1(p.current)} m/s current.`,
    }) },

  { type: "frq", id: "K-river-angled-drift", unit: "K", diff: "h", label: "m",
    gen: r => {
      const v = r.pick([8, 10, 12]);
      const current = r.pick(({ 8: [6, 7], 10: [7, 8, 9], 12: [8, 9, 10] })[v]);
      return { v, current, width: r.pick([100, 150, 200]), deg: 37, s: 0.6, c: 0.8 };
    },
    example: { v: 10, current: 8, width: 150, deg: 37, s: 0.6, c: 0.8 },
    text: p => `A boat moves at ${p.v} m/s relative to the water and points ${p.deg}° upstream from straight across a ${p.width} m wide river. The current is ${p.current} m/s downstream (sin ${p.deg}° = ${f2(p.s)}, cos ${p.deg}° = ${f2(p.c)}). How far downstream does it land?`,
    answer: p => (p.current - p.v * p.s) * p.width / (p.v * p.c),
    diagram: p => ({
      type: "vector-addition",
      variant: "two-vectors",
      vectors: [
        { title: "BOAT (IN WATER)", x: -p.v * p.s, y: p.v * p.c, label: `${p.v} m/s (${p.deg}° upstream)` },
        { title: "CURRENT", x: p.current, y: 0, label: `${p.current} m/s downstream` },
      ],
      noteLabel: `width ${p.width} m · drift = ?`,
      description: `Boat pointed ${p.deg} degrees upstream at ${p.v} m/s across a ${p.width} m river with ${p.current} m/s current.`,
    }) },

  { type: "frq", id: "K-plane-wind-crosswind-track", unit: "K", diff: "h", label: "°",
    gen: r => ({ air: r.dec(100, 300, 1), wind: r.dec(10, 80, 1) }),
    example: { air: 237.5, wind: 34.2 },
    text: p => `An airplane points due north with an airspeed of ${p.air} m/s while a wind blows ${p.wind} m/s due east. At what angle east of north is its ground track?`,
    answer: p => Math.atan2(p.wind, p.air) * 180 / Math.PI,
    diagram: p => ({
      type: "vector-addition",
      variant: "two-vectors",
      vectors: [
        { title: "AIRPLANE", x: 0, y: p.air, label: `${p.air} m/s north` },
        { title: "WIND", x: p.wind, y: 0, label: `${p.wind} m/s east` },
      ],
      noteLabel: "ground track θ east of north = ?",
      description: `Airspeed ${p.air} m/s north alongside ${p.wind} m/s east wind.`,
    }) },

  { type: "frq", id: "K-plane-wind-crosswind-speed", unit: "K", diff: "h", label: "m/s",
    gen: r => ({ air: r.pick([120, 150, 180, 200]), wind: r.pick([20, 30, 40, 50]) }),
    example: { air: 150, wind: 40 },
    text: p => `An airplane points due north at ${p.air} m/s through the air while a ${p.wind} m/s wind blows due east. What is the airplane's ground speed?`,
    answer: p => Math.sqrt(p.air * p.air + p.wind * p.wind),
    diagram: p => ({
      type: "vector-addition",
      variant: "two-vectors",
      vectors: [
        { title: "AIRPLANE", x: 0, y: p.air, label: `${p.air} m/s north` },
        { title: "WIND", x: p.wind, y: 0, label: `${p.wind} m/s east` },
      ],
      noteLabel: "ground speed = ?",
      description: `Airspeed ${p.air} m/s north alongside ${p.wind} m/s east wind.`,
    }) },

  { type: "frq", id: "K-plane-wind-corrected-heading", unit: "K", diff: "h", label: "°",
    gen: r => ({ air: r.dec(100, 300, 1), wind: r.dec(10, 70, 1) }),
    example: { air: 243.5, wind: 42.7 },
    text: p => `An airplane must travel due north while a ${p.wind} m/s wind blows due east. If its airspeed is ${p.air} m/s, how many degrees west of north should it head?`,
    answer: p => Math.asin(p.wind / p.air) * 180 / Math.PI,
    diagram: p => ({
      type: "vector-addition",
      variant: "two-vectors",
      vectors: [
        { title: "AIRPLANE (IN AIR)", x: -p.wind, y: Math.sqrt(p.air * p.air - p.wind * p.wind), label: `${p.air} m/s (θ = ? W of N)` },
        { title: "WIND", x: p.wind, y: 0, label: `${p.wind} m/s east` },
      ],
      noteLabel: "goal: travel due north",
      description: `Airplane with ${p.air} m/s airspeed alongside a ${p.wind} m/s eastward wind to fly due north.`,
    }) },

  { type: "frq", id: "K-plane-wind-head-crosswind-track", unit: "K", diff: "h", label: "°",
    gen: r => ({ air: r.dec(180, 300, 1), headwind: r.dec(10, 70, 1), crosswind: r.dec(8, 60, 1) }),
    example: { air: 263.7, headwind: 46.2, crosswind: 25.3 },
    text: p => `An airplane points due north with an airspeed of ${p.air} m/s. The wind has a ${p.headwind} m/s southward component and a ${p.crosswind} m/s eastward component. At what angle east of north is the ground track?`,
    answer: p => Math.atan2(p.crosswind, p.air - p.headwind) * 180 / Math.PI,
    diagram: p => ({
      type: "vector-addition",
      variant: "two-vectors",
      vectors: [
        { title: "AIRPLANE", x: 0, y: p.air, label: `${p.air} m/s north` },
        { title: "WIND", x: p.crosswind, y: -p.headwind, label: `${p.headwind} S, ${p.crosswind} E (m/s)` },
      ],
      noteLabel: "ground track θ east of north = ?",
      description: `Northward air velocity of ${p.air} m/s combined with ${p.headwind} m/s southward and ${p.crosswind} m/s eastward wind.`,
    }) },

  { type: "frq", id: "K-plane-wind-oblique-resultant", unit: "K", diff: "h", label: "m/s",
    gen: r => ({ air: r.pick([200, 250, 300]), ...r.pick(TRI), west: r.pick([10, 20, 30]), north: r.pick([10, 20, 30]) }),
    example: { air: 250, deg: 37, s: 0.6, c: 0.8, west: 20, north: 10 },
    text: p => `An airplane's air velocity is ${p.air} m/s at ${p.deg}° east of north (sin ${p.deg}° = ${f2(p.s)}, cos ${p.deg}° = ${f2(p.c)}). Wind blows ${p.west} m/s westward and ${p.north} m/s northward. What is the airplane's ground speed?`,
    answer: p => Math.hypot(p.air * p.s - p.west, p.air * p.c + p.north),
    diagram: p => ({
      type: "vector-addition",
      variant: "two-vectors",
      vectors: [
        { title: "AIRPLANE", x: p.air * p.s, y: p.air * p.c, label: `${p.air} m/s (${p.deg}° E of N)` },
        { title: "WIND", x: -p.west, y: p.north, label: `${p.west} W, ${p.north} N (m/s)` },
      ],
      noteLabel: "ground speed = ?",
      description: `Oblique ${p.air} m/s air velocity at ${p.deg}° east of north alongside wind (${p.west} m/s W, ${p.north} m/s N).`,
    }) },

  { type: "frq", id: "K-solve-acceleration-from-displacement", unit: "K", diff: "h", label: "m/s²",
    gen: r => {
      const vi = r.pick([4, 6, 8, 10]), t = r.pick([2, 3, 4, 5]), a = r.pick([1, 2, 3]);
      return { vi, t, a, dx: vi * t + 0.5 * a * t * t };
    },
    example: { vi: 4, t: 3, a: 2, dx: 21 },
    text: p => `Using Δx = v₀t + ½at², solve for acceleration a when an object has a displacement of ${n(p.dx)} m over ${p.t} s, given an initial velocity of ${p.vi} m/s.`,
    answer: p => 2 * (p.dx - p.vi * p.t) / (p.t * p.t) },

  // ---------------------------------------------------------- static replacements
  { type: "mc", id: "K-car-from-rest-distance", unit: "K", diff: "e", replaces: 3,
    gen: r => ({ a: r.pick([1.5, 2, 2.5, 3, 4]), t: r.pick([3, 4, 5, 6, 8]) }),
    example: { a: 3, t: 4 },
    text: p => `A car accelerates from rest at ${n(p.a)} m/s² for ${p.t} s. How far does it travel?`,
    answer: p => 0.5 * p.a * p.t ** 2,
    wrong: p => [p.a * p.t, 1.5 * p.a * p.t ** 2, p.a * p.t ** 2], suffix: "m",
    diagram: p => ({
      type: "velocity-time",
      initialVelocity: 0,
      finalVelocity: p.a * p.t,
      duration: p.t,
      description: `A velocity-time graph showing a car accelerating uniformly from rest over ${p.t} seconds.`,
    }) },

  { type: "mc", id: "K-velocity-graph-displacement", unit: "K", diff: "m", replaces: 6,
    gen: r => ({ v0: r.pick([4, 6, 8]), v1: r.pick([-1, -2, -3]), t: r.pick([2, 3, 4]) }),
    example: { v0: 4, v1: -2, t: 3 },
    text: p => `A cart’s velocity goes in a straight line from +${n(p.v0)} m/s at t = 0 to −${n(-p.v1)} m/s at t = ${p.t} s. Its displacement over the ${p.t} s is:`,
    correct: p => `${p.v0 + p.v1 >= 0 ? "+" : ""}${n(0.5 * (p.v0 + p.v1) * p.t)} m`,
    wrong: p => {
      const d = 0.5 * (p.v0 + p.v1) * p.t;
      return [`+${n(3 * d)} m`, `${n(-d)} m`, `+${n(2 * d)} m`];
    },
    diagram: p => ({
      type: "velocity-time",
      initialVelocity: p.v0,
      finalVelocity: p.v1,
      duration: p.t,
      showValues: true,
      description: `A velocity-time graph changes linearly from positive ${p.v0} meters per second to negative ${Math.abs(p.v1)} meters per second over ${p.t} seconds.`,
    }) },

  { type: "mc", id: "K-horizontal-projectile-range", unit: "K", diff: "m", replaces: 7,
    gen: r => {
      const vx = r.pick([8, 10, 12, 15]), t = r.pick([2, 3, 4, 5]);
      return { vx, t, h: 5 * t * t };
    },
    example: { vx: 10, t: 2, h: 20 },
    text: p => `A ball is thrown horizontally at ${p.vx} m/s from a ${p.h} m cliff (g = 10 m/s²). How far from the base does it land?`,
    answer: p => p.vx * p.t,
    wrong: p => [p.h / 2, 2 * p.vx * p.t, 10 * p.h], suffix: "m",
    diagram: p => ({
      type: "horizontal-projectile",
      launchSpeed: p.vx,
      knownHeight: p.h,
      knownRange: null,
      description: `A ball leaves a cliff horizontally at ${p.vx} meters per second from a height of ${p.h} meters. The horizontal range is unknown.`,
    }) },

  { type: "frq", id: "K-freefall-height-descending-time", unit: "K", diff: "h", replaces: 0, label: "s",
    gen: r => {
      const v0 = r.pick([20, 25, 30, 35]), t = r.pick([3, 4, 5, 6]);
      return { v0, t, h: v0 * t - 5 * t * t };
    },
    ok: p => p.t > p.v0 / 10 && p.h > 0,
    example: { v0: 25, t: 3, h: 30 },
    text: p => `A ball is thrown vertically upward from the ground at ${p.v0} m/s. Ignoring air resistance and using g = 10 m/s², how long after launch does it pass a height of ${p.h} m on its way down?`,
    answer: p => p.t,
    diagram: p => ({
      type: "linear-motion",
      variant: "vertical",
      dir: "up",
      massLabel: "ball",
      initialLabel: `v_0 = ${p.v0} m/s`,
      heightLabel: `${p.h} m (descending)`,
      finalLabel: "t = ?",
      description: `A ball thrown straight up at ${p.v0} m/s passing height ${p.h} m on the way down.`,
    }) },

  { type: "frq", id: "K-car-accelerating-distance", unit: "K", diff: "m", replaces: 1, label: "m",
    gen: r => ({ a: r.pick([1.5, 2, 2.5, 3]), t: r.pick([4, 5, 6, 8, 10]) }),
    example: { a: 2.5, t: 8 },
    text: p => `A car starts from rest and accelerates uniformly at ${n(p.a)} m/s² for ${p.t} s. How far does it travel?`,
    answer: p => 0.5 * p.a * p.t ** 2,
    diagram: p => ({
      type: "velocity-time",
      initialVelocity: 0,
      finalVelocity: p.a * p.t,
      duration: p.t,
      finalLabel: `a = ${n(p.a)} m/s²`,
      showValues: true,
      description: `Velocity-time graph of a car accelerating uniformly from rest at ${n(p.a)} m/s² for ${p.t} seconds.`,
    }) },

  { type: "frq", id: "K-horizontal-projectile-frq-range", unit: "K", diff: "m", replaces: 2, label: "m",
    gen: r => {
      const vx = r.pick([8, 10, 12, 15, 20]), t = r.pick([2, 3, 4, 5]);
      return { vx, t, h: 5 * t * t };
    },
    example: { vx: 12, t: 3, h: 45 },
    text: p => `A ball is launched horizontally at ${p.vx} m/s from a cliff ${p.h} m high (g = 10 m/s²). How far from the base of the cliff does it land?`,
    answer: p => p.vx * p.t,
    diagram: p => ({
      type: "horizontal-projectile",
      launchSpeed: p.vx,
      knownHeight: p.h,
      knownRange: null,
      description: `A ball leaves a cliff horizontally at ${p.vx} meters per second from a height of ${p.h} meters. The horizontal range is unknown.`,
    }) },

  // ------------------------------------------------------------------ AP Physics 1 CED coverage additions
  { type: "mc", id: "K-at-graph-velocity-change-mc", unit: "K", diff: "e",
    gen: r => ({ a: r.pick([2, 3, 4, 5]), t1: r.pick([2, 3, 5]), t2: r.pick([2, 3, 4]) }),
    ok: p => p.t2 !== p.t1,
    example: { a: 4, t1: 3, t2: 2 },
    text: p => `A cart moves along a straight track with a constant acceleration of ${p.a} m/s² from t = 0 to t = ${p.t1} s, and zero acceleration from t = ${p.t1} s to t = ${p.t1 + p.t2} s. What is the cart’s change in velocity over the full ${p.t1 + p.t2} s interval?`,
    correct: p => `${p.a * p.t1} m/s`,
    wrong: p => [`${p.a * (p.t1 + p.t2)} m/s`, `${2 * p.a * p.t1} m/s`, `${n((p.a * p.t1) / 2)} m/s`],
    diagram: p => ({
      type: "xy-graph",
      points: [
        { x: 0, y: p.a, label: `${p.a}` },
        { x: p.t1, y: p.a },
        { x: p.t1, y: 0 },
        { x: p.t1 + p.t2, y: 0 },
      ],
      xTicks: [{ value: p.t1, label: `${p.t1} s` }, { value: p.t1 + p.t2, label: `${p.t1 + p.t2} s` }],
      yLabel: "a (m/s²)",
      xLabel: "t (s)",
      shadeArea: true,
      areaLabel: "Δv = ?",
      description: `Acceleration-time step graph equal to ${p.a} m/s² for ${p.t1} s and 0 thereafter.`,
    }) },

  { type: "frq", id: "K-at-graph-final-velocity-frq", unit: "K", diff: "m", label: "m/s",
    gen: r => ({ v0: r.pick([2, 4, 6, 8]), aMax: r.pick([2, 4, 6, 8]), t1: r.pick([2, 3, 4, 5]) }),
    example: { v0: 4, aMax: 6, t1: 3 },
    text: p => `A block moving initially at ${p.v0} m/s experiences an acceleration that increases linearly from 0 m/s² at t = 0 to ${p.aMax} m/s² at t = ${p.t1} s. What is the block’s speed at t = ${p.t1} s?`,
    answer: p => p.v0 + 0.5 * p.aMax * p.t1,
    diagram: p => ({
      type: "xy-graph",
      points: [
        { x: 0, y: 0 },
        { x: p.t1, y: p.aMax, label: `${p.aMax} m/s²` },
      ],
      xTicks: [{ value: p.t1, label: `${p.t1} s` }],
      yLabel: "a (m/s²)",
      xLabel: "t (s)",
      shadeArea: true,
      areaLabel: `v_0 = ${p.v0} m/s`,
      description: `Triangular acceleration-time graph rising linearly from 0 to ${p.aMax} m/s² over ${p.t1} s.`,
    }) },

  { type: "mc", id: "K-vt-sign-speeding-up-mc", unit: "K", diff: "e",
    gen: r => ({
      mode: r.pick(["same-neg", "opp-pos-neg", "opp-neg-pos"]),
      vMag: r.pick([4, 6, 8]),
      dv: r.pick([4, 6]),
      t: r.pick([2, 3, 4]),
    }),
    ok: p => p.dv < p.vMag || p.mode === "same-neg",
    example: { mode: "same-neg", vMag: 4, dv: 4, t: 2 },
    text: p => {
      const v0 = p.mode === "opp-pos-neg" ? p.vMag : -p.vMag;
      const v1 = p.mode === "same-neg" ? -(p.vMag + p.dv) : p.mode === "opp-pos-neg" ? p.vMag - p.dv : -(p.vMag - p.dv);
      return `A cart moves along a straight horizontal track with its velocity changing uniformly from ${v0} m/s at t = 0 to ${v1} m/s at t = ${p.t} s. Over this interval, the cart is:`;
    },
    correct: p => (p.mode === "same-neg"
      ? "speeding up in the negative direction"
      : p.mode === "opp-pos-neg"
        ? "slowing down while moving in the positive direction"
        : "slowing down while moving in the negative direction"),
    wrong: p => [
      "speeding up in the negative direction",
      "slowing down while moving in the positive direction",
      "slowing down while moving in the negative direction",
      "moving at constant velocity",
    ].filter(opt => opt !== (p.mode === "same-neg"
      ? "speeding up in the negative direction"
      : p.mode === "opp-pos-neg"
        ? "slowing down while moving in the positive direction"
        : "slowing down while moving in the negative direction")),
    diagram: p => {
      const v0 = p.mode === "opp-pos-neg" ? p.vMag : -p.vMag;
      const v1 = p.mode === "same-neg" ? -(p.vMag + p.dv) : p.mode === "opp-pos-neg" ? p.vMag - p.dv : -(p.vMag - p.dv);
      return {
        type: "velocity-time",
        initialVelocity: v0,
        finalVelocity: v1,
        duration: p.t,
        description: `Velocity-time graph of a cart whose velocity varies linearly from ${v0} m/s to ${v1} m/s over ${p.t} s.`,
      };
    } },

  { type: "mc", id: "K-xt-curvature-acceleration-mc", unit: "K", diff: "e",
    gen: r => ({ curve: r.pick(["up", "down", "line"]), scale: r.pick([1, 2]) }),
    example: { curve: "up", scale: 1 },
    text: p => (p.curve === "up"
      ? `The position–time graph of a cart moving along a track curves upward so that its positive slope gets steeper from t = 0 to t = 4 s. What is the sign of the cart’s acceleration?`
      : p.curve === "down"
        ? `The position–time graph of a cart moving along a track curves downward so that its positive slope gets flatter from t = 0 to t = 4 s. What is the sign of the cart’s acceleration?`
        : `The position–time graph of a cart moving along a track is a straight line with constant positive slope from t = 0 to t = 4 s. What is the cart’s acceleration?`),
    correct: p => (p.curve === "up"
      ? "positive (speeding up in the +x direction)"
      : p.curve === "down"
        ? "negative (slowing down while moving in the +x direction)"
        : "zero (constant velocity)"),
    wrong: p => [
      "positive (speeding up in the +x direction)",
      "negative (slowing down while moving in the +x direction)",
      "zero (constant velocity)",
      "cannot be determined without the cart’s mass",
    ].filter(opt => opt !== (p.curve === "up"
      ? "positive (speeding up in the +x direction)"
      : p.curve === "down"
        ? "negative (slowing down while moving in the +x direction)"
        : "zero (constant velocity)")),
    diagram: p => {
      const s = p.scale;
      const pts = p.curve === "up"
        ? [{ x: 0, y: 0 }, { x: 1, y: s }, { x: 2, y: 4 * s }, { x: 3, y: 9 * s }, { x: 4, y: 16 * s }]
        : p.curve === "down"
          ? [{ x: 0, y: 0 }, { x: 1, y: 7 * s }, { x: 2, y: 12 * s }, { x: 3, y: 15 * s }, { x: 4, y: 16 * s }]
          : [{ x: 0, y: 0 }, { x: 4, y: 16 * s }];
      return {
        type: "xy-graph",
        points: pts,
        xTicks: [{ value: 2, label: "2 s" }, { value: 4, label: "4 s" }],
        yLabel: "x (m)",
        xLabel: "t (s)",
        shadeArea: false,
        description: `Position-time graph showing ${p.curve === "up" ? "upward curvature" : p.curve === "down" ? "downward curvature" : "a straight line"}.`,
      };
    } },

  // ------------------------------------------------------------------ Vector magnitude & direction
  { type: "mc", id: "K-vector-displacement-mag-dir-mc", unit: "K", diff: "e",
    gen: r => {
      const dx = r.int(4, 32), dy = r.int(4, 32);
      return {
        dx,
        dy,
        mag: rnd(Math.hypot(dx, dy), 1),
        deg: Math.round(Math.atan2(dy, dx) * 180 / Math.PI),
      };
    },
    ok: p => p.deg >= 12 && p.deg <= 78 && Math.abs(p.deg - 45) >= 6 && p.mag < p.dx + p.dy - 0.3,
    example: { dx: 19, dy: 11, mag: 22.0, deg: 30 },
    text: p => `A runner travels ${p.dx} m east and then ${p.dy} m north. What are the magnitude and direction of the runner’s net displacement (magnitude to one decimal place, angle to the nearest degree)?`,
    correct: p => `${f1(p.mag)} m at ${p.deg}° north of east`,
    wrong: p => [
      `${f1(p.mag)} m at ${90 - p.deg}° north of east`,
      `${f1(p.dx + p.dy)} m at ${p.deg}° north of east`,
      `${f1(p.mag)} m at ${p.deg}° south of east`,
    ],
    diagram: p => ({
      type: "vector-addition",
      variant: "two-vectors",
      vectors: [
        { title: "LEG 1", x: p.dx, y: 0, label: `${p.dx} m east` },
        { title: "LEG 2", x: 0, y: p.dy, label: `${p.dy} m north` },
      ],
      noteLabel: "displacement (mag & θ) = ?",
      description: `A runner moves ${p.dx} m east and then ${p.dy} m north.`,
    }) },

  { type: "mc", id: "K-vector-two-leg-mag-dir-mc", unit: "K", diff: "h",
    gen: r => {
      const netX = r.int(4, 24);
      const w2 = r.int(4, 22);
      const e1 = netX + w2;
      const n1 = r.int(2, 16);
      const n2 = r.int(2, 16);
      const netY = n1 + n2;
      return {
        e1,
        w2,
        n1,
        n2,
        mag: rnd(Math.hypot(netX, netY), 1),
        deg: Math.round(Math.atan2(netY, netX) * 180 / Math.PI),
        netHDir: r.pick(["east", "west"]),
      };
    },
    ok: p => p.deg >= 12 && p.deg <= 78 && Math.abs(p.deg - 45) >= 6 && p.mag < p.e1 + p.w2 + p.n1 + p.n2 - 1,
    example: { e1: 27, w2: 9, n1: 6, n2: 5, mag: 21.1, deg: 31, netHDir: "east" },
    text: p => `A car undergoes two consecutive displacements: first ${p.netHDir === "east" ? p.e1 : p.w2} m east and ${p.n1} m north, then ${p.netHDir === "east" ? p.w2 : p.e1} m west and ${p.n2} m north. What are the magnitude and direction of the car’s net displacement (magnitude to one decimal place, angle to the nearest degree)?`,
    correct: p => `${f1(p.mag)} m at ${p.deg}° north of ${p.netHDir}`,
    wrong: p => [
      `${f1(p.mag)} m at ${p.deg}° north of ${p.netHDir === "east" ? "west" : "east"}`,
      `${f1(p.mag)} m at ${90 - p.deg}° north of ${p.netHDir}`,
      `${f1(p.e1 + p.w2 + p.n1 + p.n2)} m at ${p.deg}° north of ${p.netHDir}`,
    ],
    diagram: p => ({
      type: "vector-addition",
      variant: "two-vectors",
      vectors: [
        { title: "LEG 1", x: p.netHDir === "east" ? p.e1 : p.w2, y: p.n1, label: `${p.netHDir === "east" ? p.e1 : p.w2} E, ${p.n1} N (m)` },
        { title: "LEG 2", x: p.netHDir === "east" ? -p.w2 : -p.e1, y: p.n2, label: `${p.netHDir === "east" ? p.w2 : p.e1} W, ${p.n2} N (m)` },
      ],
      noteLabel: "resultant (mag & θ) = ?",
      description: `Two consecutive 2D displacements of a car.`,
    }) },

  { type: "mc", id: "K-vector-delta-v-mag-dir-mc", unit: "K", diff: "h",
    gen: r => {
      const v1 = r.int(3, 24), v2 = r.int(3, 24);
      return {
        v1,
        v2,
        mag: rnd(Math.hypot(v1, v2), 1),
        deg: Math.round(Math.atan2(v2, v1) * 180 / Math.PI),
      };
    },
    ok: p => p.deg >= 12 && p.deg <= 78 && Math.abs(p.deg - 45) >= 6,
    example: { v1: 14, v2: 9, mag: 16.6, deg: 33 },
    text: p => `A ball initially moves at ${p.v1} m/s east. After colliding with a bumper, it moves at ${p.v2} m/s north. What are the magnitude and direction of the ball’s change in velocity Δv (magnitude to one decimal place, angle to the nearest degree)?`,
    correct: p => `${f1(p.mag)} m/s at ${p.deg}° north of west`,
    wrong: p => [
      `${f1(p.mag)} m/s at ${p.deg}° north of east`,
      `${f1(p.mag)} m/s at ${90 - p.deg}° north of west`,
      `${f1(p.mag)} m/s at ${p.deg}° south of east`,
    ],
    diagram: p => ({
      type: "vector-addition",
      variant: "two-vectors",
      vectors: [
        { title: "INITIAL v_i", x: p.v1, y: 0, label: `${p.v1} m/s east` },
        { title: "FINAL v_f", x: 0, y: p.v2, label: `${p.v2} m/s north` },
      ],
      noteLabel: "Δv (mag & θ) = ?",
      description: `Ball velocity changes from ${p.v1} m/s east to ${p.v2} m/s north.`,
    }) },

  { type: "frq", id: "K-vector-displacement-direction-frq", unit: "K", diff: "m", label: "°",
    gen: r => ({ dx: r.int(10, 100), dy: r.int(10, 100) }),
    ok: p => p.dx !== p.dy,
    example: { dx: 61, dy: 43 },
    text: p => `A runner travels ${p.dx} m east and then ${p.dy} m north. At what angle (in degrees) north of east is the runner’s displacement vector?`,
    answer: p => Math.atan2(p.dy, p.dx) * 180 / Math.PI,
    diagram: p => ({
      type: "vector-addition",
      variant: "two-vectors",
      vectors: [
        { title: "EAST LEG", x: p.dx, y: 0, label: `${p.dx} m east` },
        { title: "NORTH LEG", x: 0, y: p.dy, label: `${p.dy} m north` },
      ],
      noteLabel: "angle θ north of east = ?",
      description: `A runner moves ${p.dx} m east and then ${p.dy} m north.`,
    }) },

];
