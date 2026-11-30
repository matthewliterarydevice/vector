"use strict";
const { n, n2, f1, f2, f3, int, rnd, isInt, dp, commas, pi, sci, sciExact, ORD, aan } = require("../template-engine");
const TRI = [{ deg: 37, s: 0.6, c: 0.8 }, { deg: 53, s: 0.8, c: 0.6 }];
module.exports = [
  // ------------------------------------------------------------------ multiple choice
  { type: "mc", id: "K-vt-area", unit: "K", diff: "e",
    text: "On a velocity–time graph, the area between the curve and the time axis represents the object’s:",
    correct: "displacement", wrong: ["acceleration", "average speed", "net force"] },

  { type: "mc", id: "K-free-fall-dist", unit: "K", diff: "e",
    gen: r => ({ t: r.int(3, 8) }), example: { t: 3 },
    text: p => `A stone is dropped from rest from a bridge. Ignoring air resistance (g = 10 m/s²), how far has it fallen after ${f1(p.t)} s?`,
    answer: p => 5 * p.t * p.t, wrong: p => [5 * p.t, 10 * p.t, 10 * p.t * p.t], suffix: "m" },

  { type: "mc", id: "K-vector", unit: "K", diff: "e",
    text: "Which of the following quantities is a vector?",
    correct: "displacement", wrong: ["distance", "speed", "time interval"] },

  { type: "mc", id: "K-xt-slope", unit: "K", diff: "e",
    text: "The slope of a position–time graph at a given instant gives the object’s:",
    correct: "instantaneous velocity", wrong: ["acceleration", "displacement", "total distance"] },

  { type: "mc", id: "K-brake-accel", unit: "K", diff: "h",
    gen: r => ({ a: r.pick([2, 4, 5, 8]), v: r.pick([20, 30, 40]) }),
    ok: p => isInt(p.v * p.v / (2 * p.a)), example: { a: 5, v: 30 },
    text: p => `A car brakes uniformly from ${p.v} m/s to rest over a distance of ${n(p.v * p.v / (2 * p.a))} m. The magnitude of its acceleration is:`,
    answer: p => p.a, wrong: p => [p.a / 2, 2 * p.a, 3 * p.a], suffix: "m/s²" },

  { type: "mc", id: "K-up-time", unit: "K", diff: "h",
    gen: r => ({ v: r.pick([10, 15, 20, 25, 30]) }), example: { v: 20 },
    text: p => `A ball is thrown straight up at ${p.v} m/s (g = 10 m/s²). How long does it take to return to its launch height?`,
    answer: p => p.v / 5, wrong: p => [p.v / 10, 1.5 * p.v / 10, 4 * p.v / 10], suffix: "s" },

  { type: "mc", id: "K-table-height", unit: "K", diff: "h",
    gen: r => ({ vx: r.pick([1.5, 2, 2.5, 3, 4]), t: r.pick([0.3, 0.4, 0.5, 0.6, 0.8]) }), example: { vx: 2, t: 0.4 },
    text: p => `A ball rolls off a table at ${f1(p.vx)} m/s and lands ${f2(p.vx * p.t)} m from the base of the table (g = 10 m/s²). How high is the table?`,
    answer: p => 5 * p.t * p.t, wrong: p => [2.5 * p.t * p.t, 10 * p.t * p.t, 20 * p.t * p.t], fmt: f2, suffix: "m" },

  { type: "mc", id: "K-top-speed", unit: "K", diff: "h",
    gen: r => ({ deg: r.pick([30, 45, 60]) }), example: { deg: 45 },
    text: p => `A projectile is launched at speed v at ${p.deg}° above the horizontal from level ground. Its speed at the highest point of its path is (ignore air resistance):`,
    correct: p => ({ 30: "(√3/2)v", 45: "v/√2", 60: "v/2" })[p.deg],
    wrong: p => (p.deg === 60 ? ["zero", "v", "v/√2"] : ["zero", "v", "v/2"]) },

  { type: "mc", id: "K-catch-up", unit: "K", diff: "h",
    gen: r => ({ a: r.pick([1, 2, 3, 4, 5]), v: r.pick([10, 15, 20, 24, 30]) }),
    ok: p => isInt(2 * p.v / p.a) && 2 * p.v / p.a <= 40, example: { a: 2, v: 20 },
    text: p => `At t = 0, car A passes a point moving at a constant ${p.v} m/s. At that instant car B starts from rest at the same point and accelerates at a constant ${f1(p.a)} m/s². At what time does B catch A?`,
    answer: p => 2 * p.v / p.a, wrong: p => [p.v / p.a, p.v / (2 * p.a), 4 * p.v / p.a], suffix: "s" },

  { type: "mc", id: "K-reversal-distance", unit: "K", diff: "h",
    gen: r => {
      const a = r.pick([1, 2, 2.5, 4]), v1 = r.pick([4, 5, 6, 8, 10, 12]), tau = r.pick([1, 2]);
      return { a, v1, tau, ts: v1 / a, v2: a * tau, T: v1 / a + tau };
    },
    ok: p => isInt(p.ts) && p.ts >= 2, example: { a: 2, v1: 6, tau: 1, ts: 3, v2: 2, T: 4 },
    text: p => `An object’s velocity changes uniformly from +${n(p.v1)} m/s to −${n(p.v2)} m/s in ${f1(p.T)} s. What total distance does it travel during those ${f1(p.T)} s?`,
    answer: p => 0.5 * p.v1 * p.ts + 0.5 * p.v2 * p.tau,
    wrong: p => [0.5 * p.v1 * p.ts - 0.5 * p.v2 * p.tau, p.v1 - p.v2, (p.v1 + p.v2) * p.T / 2], suffix: "m" },

  // ------------------------------------------------------------------ free response
  { type: "frq", id: "K-cyclist", unit: "K", diff: "h", label: "m",
    gen: r => ({ a: r.pick([1, 1.5, 2, 2.5, 3]), t1: r.pick([4, 5, 6, 8]), t2: r.pick([3, 4, 5, 6]) }), example: { a: 1.5, t1: 6, t2: 5 },
    text: p => `A cyclist starts from rest and accelerates uniformly at ${n(p.a)} m/s² for ${f1(p.t1)} s, then coasts at constant speed for another ${f1(p.t2)} s. What total distance does she travel?`,
    answer: p => 0.5 * p.a * p.t1 ** 2 + p.a * p.t1 * p.t2 },

  { type: "frq", id: "K-train-slow", unit: "K", diff: "e", label: "m/s²",
    gen: r => {
      const v1 = r.pick([20, 25, 30, 35]), v2 = r.pick([10, 15, 20]), a = r.pick([0.5, 1, 1.5, 2]);
      return { v1, v2, a, d: (v1 * v1 - v2 * v2) / (2 * a) };
    },
    ok: p => p.v2 < p.v1 && isInt(p.d) && p.d <= 600, example: { v1: 25, v2: 15, a: 1, d: 200 },
    text: p => `A train slows uniformly from ${p.v1} m/s to ${p.v2} m/s while covering ${p.d} m. What is the magnitude of its acceleration?`,
    answer: p => p.a },

  { type: "frq", id: "K-throw-up-height", unit: "K", diff: "h", label: "m",
    gen: r => ({ v: r.pick([15, 20, 25, 30]) }), example: { v: 25 },
    text: p => `A stone is thrown straight up at ${p.v} m/s from the ground (g = 10 m/s²). What maximum height does it reach?`,
    answer: p => p.v * p.v / 20 },

  { type: "frq", id: "K-plane-package", unit: "K", diff: "h", label: "m",
    gen: r => ({ vx: r.pick([30, 40, 45, 50, 60]), t: r.pick([3, 4, 5, 6]) }), example: { vx: 45, t: 5 },
    text: p => `A plane flying horizontally at ${p.vx} m/s at an altitude of ${5 * p.t * p.t} m releases a package (g = 10 m/s², no air resistance). How far horizontally from the release point does the package land?`,
    answer: p => p.vx * p.t },

  { type: "frq", id: "K-kick-range", unit: "K", diff: "h", label: "m",
    gen: r => ({ v0: r.pick([10, 15, 20, 25, 30]), ...r.pick(TRI) }), example: { v0: 20, deg: 37, s: 0.6, c: 0.8 },
    text: p => `A ball is kicked from level ground at ${p.v0} m/s at ${p.deg}° above the horizontal (sin ${p.deg}° = ${f2(p.s)}, cos ${p.deg}° = ${f2(p.c)}, g = 10 m/s²). How far does it travel horizontally before landing?`,
    answer: p => p.v0 * p.c * (2 * p.v0 * p.s / 10) },

  // ------------------------------------------------------------------ more free response
  { type: "frq", id: "K-constant-speed-time", unit: "K", diff: "e", label: "s",
    gen: r => ({ v: r.pick([2.5, 4, 5, 6, 8]), t: r.pick([10, 20, 25, 30, 40]) }),
    text: p => `A runner moves at a constant ${n(p.v)} m/s along a straight track. How long does it take her to cover ${n(p.v * p.t)} m?`,
    answer: p => p.t },

  { type: "frq", id: "K-accel-from-speeds", unit: "K", diff: "e", label: "m/s²",
    gen: r => ({ v1: r.pick([0, 5, 10, 15]), v2: r.pick([20, 25, 30]), t: r.pick([4, 5, 8, 10]) }),
    ok: p => p.v2 > p.v1 && dp((p.v2 - p.v1) / p.t, 2),
    text: p => `A car speeds up uniformly from ${p.v1 === 0 ? "rest" : `${p.v1} m/s`} to ${p.v2} m/s in ${p.t} s. What is the magnitude of its acceleration?`,
    answer: p => (p.v2 - p.v1) / p.t },

  { type: "frq", id: "K-drop-time", unit: "K", diff: "e", label: "s",
    gen: r => ({ t: r.pick([1, 1.5, 2, 2.5, 3, 4]) }),
    text: p => `A ball is dropped from rest from a height of ${n(5 * p.t * p.t)} m (g = 10 m/s², no air resistance). How long does it take to reach the ground?`,
    answer: p => p.t },

  { type: "frq", id: "K-impact-speed", unit: "K", diff: "h", label: "m/s",
    gen: r => ({ H: r.pick([5, 20, 45, 80, 125]) }),
    text: p => `A rock falls from rest through a height of ${p.H} m (g = 10 m/s², no air resistance). What is its speed just before it hits the ground?`,
    answer: p => Math.sqrt(20 * p.H) },

  { type: "frq", id: "K-accel-from-distance", unit: "K", diff: "h", label: "m/s²",
    gen: r => {
      const a = r.pick([1.5, 2, 2.5, 3, 4]), v = r.pick([6, 8, 10, 12, 15]);
      return { a, v, d: rnd(v * v / (2 * a), 4) };
    },
    ok: p => dp(p.d, 1),
    text: p => `A sprinter starting from rest accelerates uniformly and reaches ${p.v} m/s after covering ${n(p.d)} m. What is her acceleration?`,
    answer: p => p.a },

  { type: "frq", id: "K-thrown-down-speed", unit: "K", diff: "h", label: "m/s",
    gen: r => {
      const v0 = r.pick([5, 10, 15, 20]), v = r.pick([20, 25, 30, 35]);
      return { v0, v, H: rnd((v * v - v0 * v0) / 20, 4) };
    },
    ok: p => p.v > p.v0 && dp(p.H, 1),
    text: p => `A ball is thrown straight down at ${p.v0} m/s from a bridge ${n(p.H)} m above a river (g = 10 m/s², no air resistance). With what speed does it hit the water?`,
    answer: p => p.v },

  { type: "frq", id: "K-cars-meet", unit: "K", diff: "h", label: "s",
    gen: r => ({ v1: r.pick([20, 25, 30]), v2: r.pick([15, 20, 25]), t: r.pick([20, 30, 40, 60]) }),
    text: p => `Two cars start ${(p.v1 + p.v2) * p.t} m apart on a straight road and drive toward each other at ${p.v1} m/s and ${p.v2} m/s. How long until they meet?`,
    answer: p => p.t },

  { type: "frq", id: "K-max-height-angle", unit: "K", diff: "h", label: "m",
    gen: r => ({ v0: r.pick([10, 15, 20, 25, 30]), ...r.pick(TRI) }),
    text: p => `A ball is launched from level ground at ${p.v0} m/s at ${p.deg}° above the horizontal (sin ${p.deg}° = ${f2(p.s)}, g = 10 m/s²). What maximum height above the ground does it reach?`,
    answer: p => (p.v0 * p.s) ** 2 / 20 },

  { type: "frq", id: "K-speed-at-height", unit: "K", diff: "h", label: "m/s",
    gen: r => {
      const v0 = r.pick([15, 20, 25, 30]), v = r.pick([5, 10, 15, 20]);
      return { v0, v, h: rnd((v0 * v0 - v * v) / 20, 4) };
    },
    ok: p => p.v < p.v0 && dp(p.h, 2),
    text: p => `A ball is thrown straight up at ${p.v0} m/s (g = 10 m/s², no air resistance). What is its speed when it is ${n(p.h)} m above the launch point?`,
    answer: p => p.v },

  { type: "frq", id: "K-accelerate-then-brake", unit: "K", diff: "h", label: "m",
    gen: r => ({ a1: r.pick([1, 2, 3, 4]), t1: r.pick([4, 5, 6, 8, 10]), a2: r.pick([2, 4, 5]) }),
    ok: p => dp(0.5 * p.a1 * p.t1 ** 2 + (p.a1 * p.t1) ** 2 / (2 * p.a2), 1),
    text: p => `A car starts from rest and accelerates uniformly at ${n(p.a1)} m/s² for ${p.t1} s. The driver then brakes with a constant deceleration of ${n(p.a2)} m/s² until the car stops. What total distance does the car travel?`,
    answer: p => 0.5 * p.a1 * p.t1 ** 2 + (p.a1 * p.t1) ** 2 / (2 * p.a2) },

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
    answer: p => 2 * p.radius * Math.sin(p.angle * Math.PI / 360) / p.t },

  { type: "frq", id: "K-average-acceleration-turn", unit: "K", diff: "h", label: "m/s²", tol: 0.03,
    gen: r => ({
      vehicle: r.pick(["cyclist", "car", "skateboarder"]),
      speed: r.pick([4, 6, 8, 10]),
      angle: r.pick([60, 90, 120]),
      t: r.pick([2, 4, 5]),
    }),
    example: { vehicle: "cyclist", speed: 6, angle: 60, t: 2 },
    text: p => `A ${p.vehicle} moves at a constant ${p.speed} m/s while turning through ${p.angle}° in ${p.t} s. What is the magnitude of its average acceleration during the turn?`,
    answer: p => 2 * p.speed * Math.sin(p.angle * Math.PI / 360) / p.t },

  { type: "frq", id: "K-average-velocity-right-angle-turn", unit: "K", diff: "h", label: "m/s", tol: 0.03,
    gen: r => ({
      vehicle: r.pick(["cyclist", "runner", "skateboarder"]),
      east: r.pick([30, 40, 60, 80]),
      north: r.pick([30, 40, 60, 80]),
      t: r.pick([5, 10, 20]),
    }),
    example: { vehicle: "cyclist", east: 30, north: 40, t: 10 },
    text: p => `A ${p.vehicle} rides ${p.east} m east, then turns north and rides ${p.north} m. The entire trip takes ${p.t} s. What is the magnitude of the average velocity for the trip?`,
    answer: p => Math.hypot(p.east, p.north) / p.t },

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
    ) / p.t },

  { type: "frq", id: "K-average-velocity-u-turn", unit: "K", diff: "h", label: "m/s", tol: 0.03,
    gen: r => ({
      vehicle: r.pick(["cyclist", "car", "skateboarder"]),
      radius: r.pick([20, 30, 40, 50]),
      t: r.pick([5, 10, 20]),
    }),
    example: { vehicle: "car", radius: 40, t: 10 },
    text: p => `A ${p.vehicle} completes a semicircular U-turn with radius ${p.radius} m in ${p.t} s. What is the magnitude of its average velocity during the turn?`,
    answer: p => 2 * p.radius / p.t },

  { type: "frq", id: "K-average-velocity-right-angle-direction", unit: "K", diff: "h", label: "°", tol: 0.03,
    gen: r => ({
      traveler: r.pick(["runner", "cyclist", "hiker"]),
      east: r.pick([30, 40, 60, 80]),
      north: r.pick([30, 40, 60, 80]),
    }),
    example: { traveler: "runner", east: 30, north: 40 },
    text: p => `A ${p.traveler} travels ${p.east} m east, then ${p.north} m north. In what direction is the average velocity, measured north of east?`,
    answer: p => Math.atan2(p.north, p.east) * 180 / Math.PI },

  { type: "frq", id: "K-average-acceleration-east-component-turn", unit: "K", diff: "h", label: "m/s²", tol: 0.03,
    gen: r => ({
      vehicle: r.pick(["cyclist", "car", "skateboarder"]),
      initialSpeed: r.pick([4, 6, 8]),
      finalSpeed: r.pick([3, 5, 7]),
      t: r.pick([2, 4, 5]),
    }),
    example: { vehicle: "car", initialSpeed: 6, finalSpeed: 5, t: 2 },
    text: p => `A ${p.vehicle}'s velocity changes from ${p.initialSpeed} m/s east to ${p.finalSpeed} m/s north over ${p.t} s. Taking east as positive, what is the east-west component of its average acceleration?`,
    answer: p => -p.initialSpeed / p.t },

  { type: "frq", id: "K-average-acceleration-turn-direction", unit: "K", diff: "h", label: "°", tol: 0.03,
    gen: r => ({
      vehicle: r.pick(["cyclist", "car", "skateboarder"]),
      speed: r.pick([4, 6, 8, 10]),
      angle: r.pick([60, 90, 120]),
    }),
    example: { vehicle: "cyclist", speed: 6, angle: 90 },
    text: p => `A ${p.vehicle} maintains a speed of ${p.speed} m/s while turning counterclockwise through ${p.angle}°. What is the direction of its average acceleration, measured counterclockwise from its initial direction of motion?`,
    answer: p => 90 + p.angle / 2 },

  // ------------------------------------------------------------------ river and airplane vector addition
  { type: "frq", id: "K-river-direct-drift", unit: "K", diff: "h", label: "m",
    gen: r => ({ v: r.pick([5, 6, 8, 10]), current: r.pick([1, 1.5, 2, 2.5, 3]), width: r.pick([100, 150, 200, 250]) }),
    example: { v: 8, current: 2, width: 160 },
    text: p => `A boat moves at ${f1(p.v)} m/s relative to the water and points straight across a ${p.width} m wide river. The river flows downstream at ${f1(p.current)} m/s. How far downstream does the boat land?`,
    answer: p => p.current * p.width / p.v },

  { type: "frq", id: "K-river-direct-track-angle", unit: "K", diff: "h", label: "°",
    gen: r => ({ v: r.pick([5, 6, 8, 10]), current: r.pick([1, 1.5, 2, 2.5, 3]) }),
    example: { v: 8, current: 2 },
    text: p => `A boat points straight across a river at ${f1(p.v)} m/s relative to the water while the river flows downstream at ${f1(p.current)} m/s. At what angle downstream from straight across does the boat actually move?`,
    answer: p => Math.atan2(p.current, p.v) * 180 / Math.PI },

  { type: "frq", id: "K-river-straight-crossing-angle", unit: "K", diff: "h", label: "°",
    gen: r => ({ v: r.pick([8, 10, 12, 15]), current: r.pick([3, 4, 5, 6]) }),
    example: { v: 10, current: 6 },
    text: p => `A river flows downstream at ${f1(p.current)} m/s, and a boat moves at ${p.v} m/s relative to the water. At what angle upstream from straight across must the boat point to travel straight across?`,
    answer: p => Math.asin(p.current / p.v) * 180 / Math.PI },

  { type: "frq", id: "K-river-compensated-cross-time", unit: "K", diff: "h", label: "s",
    gen: r => ({ v: r.pick([8, 10, 12, 15]), current: r.pick([3, 4, 5, 6]), width: r.pick([120, 180, 240, 300]) }),
    example: { v: 10, current: 6, width: 240 },
    text: p => `A ${p.width} m wide river flows downstream at ${f1(p.current)} m/s. A boat moves at ${p.v} m/s relative to the water and is aimed upstream just enough to travel straight across. How long does the crossing take?`,
    answer: p => p.width / Math.sqrt(p.v * p.v - p.current * p.current) },

  { type: "frq", id: "K-river-angled-drift", unit: "K", diff: "h", label: "m",
    gen: r => {
      const v = r.pick([8, 10, 12]);
      const current = r.pick(({ 8: [6, 7], 10: [7, 8, 9], 12: [8, 9, 10] })[v]);
      return { v, current, width: r.pick([100, 150, 200]), deg: 37, s: 0.6, c: 0.8 };
    },
    example: { v: 10, current: 8, width: 150, deg: 37, s: 0.6, c: 0.8 },
    text: p => `A boat moves at ${p.v} m/s relative to the water and points ${p.deg}° upstream from straight across a ${p.width} m wide river. The current is ${p.current} m/s downstream (sin ${p.deg}° = ${f2(p.s)}, cos ${p.deg}° = ${f2(p.c)}). How far downstream does it land?`,
    answer: p => (p.current - p.v * p.s) * p.width / (p.v * p.c) },

  { type: "frq", id: "K-plane-wind-crosswind-track", unit: "K", diff: "h", label: "°",
    gen: r => ({ air: r.pick([120, 160, 200, 240]), wind: r.pick([20, 30, 40, 50]) }),
    example: { air: 200, wind: 40 },
    text: p => `An airplane points due north with an airspeed of ${p.air} m/s while a wind blows ${p.wind} m/s due east. At what angle east of north is its ground track?`,
    answer: p => Math.atan2(p.wind, p.air) * 180 / Math.PI },

  { type: "frq", id: "K-plane-wind-crosswind-speed", unit: "K", diff: "h", label: "m/s",
    gen: r => ({ air: r.pick([120, 150, 180, 200]), wind: r.pick([20, 30, 40, 50]) }),
    example: { air: 150, wind: 40 },
    text: p => `An airplane points due north at ${p.air} m/s through the air while a ${p.wind} m/s wind blows due east. What is the airplane's ground speed?`,
    answer: p => Math.sqrt(p.air * p.air + p.wind * p.wind) },

  { type: "frq", id: "K-plane-wind-corrected-heading", unit: "K", diff: "h", label: "°",
    gen: r => ({ air: r.pick([200, 250, 300]), wind: r.pick([30, 40, 50, 60]) }),
    example: { air: 250, wind: 50 },
    text: p => `An airplane must travel due north while a ${p.wind} m/s wind blows due east. If its airspeed is ${p.air} m/s, how many degrees west of north should it head?`,
    answer: p => Math.asin(p.wind / p.air) * 180 / Math.PI },

  { type: "frq", id: "K-plane-wind-head-crosswind-track", unit: "K", diff: "h", label: "°",
    gen: r => ({ air: r.pick([200, 250, 300]), headwind: r.pick([20, 40, 60]), crosswind: r.pick([15, 20, 30, 40]) }),
    example: { air: 250, headwind: 50, crosswind: 30 },
    text: p => `An airplane points due north with an airspeed of ${p.air} m/s. The wind has a ${p.headwind} m/s southward component and a ${p.crosswind} m/s eastward component. At what angle east of north is the ground track?`,
    answer: p => Math.atan2(p.crosswind, p.air - p.headwind) * 180 / Math.PI },

  { type: "frq", id: "K-plane-wind-oblique-resultant", unit: "K", diff: "h", label: "m/s",
    gen: r => ({ air: r.pick([200, 250, 300]), ...r.pick(TRI), west: r.pick([10, 20, 30]), north: r.pick([10, 20, 30]) }),
    example: { air: 250, deg: 37, s: 0.6, c: 0.8, west: 20, north: 10 },
    text: p => `An airplane's air velocity is ${p.air} m/s at ${p.deg}° east of north (sin ${p.deg}° = ${f2(p.s)}, cos ${p.deg}° = ${f2(p.c)}). Wind blows ${p.west} m/s westward and ${p.north} m/s northward. What is the airplane's ground speed?`,
    answer: p => Math.hypot(p.air * p.s - p.west, p.air * p.c + p.north) },

  { type: "frq", id: "K-solve-acceleration-from-displacement", unit: "K", diff: "h", label: "m/s²",
    gen: r => {
      const vi = r.pick([4, 6, 8, 10]), t = r.pick([2, 3, 4, 5]), a = r.pick([1, 2, 3]);
      return { vi, t, a, dx: vi * t + 0.5 * a * t * t };
    },
    example: { vi: 4, t: 3, a: 2, dx: 21 },
    text: p => `Using Δx = vᵢt + ½at², find a if an object moves ${n(p.dx)} m from an initial velocity of ${p.vi} m/s in ${p.t} s.`,
    answer: p => 2 * (p.dx - p.vi * p.t) / (p.t * p.t) },

  // ---------------------------------------------------------- static replacements
  { type: "mc", id: "K-car-from-rest-distance", unit: "K", diff: "e", replaces: 24,
    gen: r => ({ a: r.pick([1.5, 2, 2.5, 3, 4]), t: r.pick([3, 4, 5, 6, 8]) }),
    example: { a: 3, t: 4 },
    text: p => `A car accelerates from rest at ${n(p.a)} m/s² for ${p.t} s. How far does it travel?`,
    answer: p => 0.5 * p.a * p.t ** 2,
    wrong: p => [p.a * p.t, 1.5 * p.a * p.t ** 2, p.a * p.t ** 2], suffix: "m" },

  { type: "mc", id: "K-velocity-graph-displacement", unit: "K", diff: "h", replaces: 47,
    gen: r => ({ v0: r.pick([4, 6, 8]), v1: r.pick([-1, -2, -3]), t: r.pick([2, 3, 4]) }),
    example: { v0: 4, v1: -2, t: 3 },
    text: p => `A cart’s velocity goes in a straight line from +${n(p.v0)} m/s at t = 0 to −${n(-p.v1)} m/s at t = ${p.t} s. Its displacement over the ${p.t} s is:`,
    correct: p => `${p.v0 + p.v1 >= 0 ? "+" : ""}${n(0.5 * (p.v0 + p.v1) * p.t)} m`,
    wrong: p => {
      const d = 0.5 * (p.v0 + p.v1) * p.t;
      return [`+${n(3 * d)} m`, `${n(-d)} m`, `+${n(2 * d)} m`];
    } },

  { type: "mc", id: "K-horizontal-projectile-range", unit: "K", diff: "h", replaces: 48,
    gen: r => {
      const vx = r.pick([8, 10, 12, 15]), t = r.pick([2, 3, 4, 5]);
      return { vx, t, h: 5 * t * t };
    },
    example: { vx: 10, t: 2, h: 20 },
    text: p => `A ball is thrown horizontally at ${p.vx} m/s from a ${p.h} m cliff (g = 10 m/s²). How far from the base does it land?`,
    answer: p => p.vx * p.t,
    wrong: p => [p.h / 2, 2 * p.vx * p.t, 10 * p.h], suffix: "m" },

  { type: "frq", id: "K-freefall-height-descending-time", unit: "K", diff: "h", replaces: 0, label: "s",
    gen: r => {
      const v0 = r.pick([20, 25, 30, 35]), t = r.pick([3, 4, 5, 6]);
      return { v0, t, h: v0 * t - 5 * t * t };
    },
    ok: p => p.t > p.v0 / 10 && p.h > 0,
    example: { v0: 25, t: 3, h: 30 },
    text: p => `A ball is thrown vertically upward from the ground at ${p.v0} m/s. Ignoring air resistance and using g = 10 m/s², how long after launch does it pass a height of ${p.h} m on its way down?`,
    answer: p => p.t },

  { type: "frq", id: "K-car-accelerating-distance", unit: "K", diff: "e", replaces: 26, label: "m",
    gen: r => ({ a: r.pick([1.5, 2, 2.5, 3]), t: r.pick([4, 5, 6, 8, 10]) }),
    example: { a: 2.5, t: 8 },
    text: p => `A car starts from rest and accelerates uniformly at ${n(p.a)} m/s² for ${p.t} s. How far does it travel?`,
    answer: p => 0.5 * p.a * p.t ** 2 },

  { type: "frq", id: "K-horizontal-projectile-frq-range", unit: "K", diff: "h", replaces: 27, label: "m",
    gen: r => {
      const vx = r.pick([8, 10, 12, 15, 20]), t = r.pick([2, 3, 4, 5]);
      return { vx, t, h: 5 * t * t };
    },
    example: { vx: 12, t: 3, h: 45 },
    text: p => `A ball is launched horizontally at ${p.vx} m/s from a cliff ${p.h} m high (g = 10 m/s²). How far from the base of the cliff does it land?`,
    answer: p => p.vx * p.t },

];
