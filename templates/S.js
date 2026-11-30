"use strict";
const { n, n2, f1, f2, f3, int, rnd, isInt, dp, commas, pi, sci, sciExact, ORD, aan } = require("../template-engine");
const K = 9e9;
const NULL_POINT = r => {
  const k = r.pick([2, 3, 4]), u = r.pick([0.5, 1, 2]), q2 = r.pick([1, 2]);
  return { k, u, q2, q1: q2 * k * k, d: (k + 1) * u, x: k * u };
};

module.exports = [
  // ------------------------------------------------------------------ multiple choice
  { type: "mc", id: "S-like-charges", unit: "S", diff: "e",
    text: "Two point charges of the same sign are placed near each other. They will:",
    correct: "repel each other",
    wrong: ["attract each other", "exert no force on each other", "attract only if both are positive"] },

  { type: "mc", id: "S-coulomb-distance", unit: "S", diff: "e",
    gen: r => ({ f: r.pick([2, 3]) }), example: { f: 2 },
    text: p => `The distance between two point charges is ${p.f === 2 ? "doubled" : "tripled"}. The electric force between them:`,
    correct: p => ({ 2: "becomes one-fourth as large", 3: "becomes one-ninth as large" })[p.f],
    wrong: p => ({ 2: ["is cut in half", "doubles", "quadruples"], 3: ["is reduced to one-third", "triples", "increases by a factor of 9"] })[p.f] },

  { type: "mc", id: "S-touch-neutral-sphere", unit: "S", diff: "m",
    gen: r => (r.chance() ? { s: "negatively", o: "positively" } : { s: "positively", o: "negatively" }), example: { s: "negatively", o: "positively" },
    text: p => `A neutral metal sphere on an insulating stand is touched by a ${p.s} charged rod, and the rod is then removed. The sphere is now:`,
    correct: p => `${p.s} charged`, wrong: p => [`${p.o} charged`, "still neutral", "polarized but neutral overall"] },

  { type: "mc", id: "S-field-point-charge", unit: "S", diff: "m",
    gen: r => ({ Q: r.pick([1, 2, 3, 4, 5, 6]), r: r.pick([2, 3, 4, 5, 6]) }),
    ok: p => sciExact(9000 * p.Q / (p.r * p.r)), example: { Q: 2, r: 3 },
    text: p => `What is the magnitude of the electric field ${f1(p.r)} m from a +${f1(p.Q)} μC point charge? (k = 9 × 10⁹ N·m²/C²)`,
    correct: p => `${sci(9000 * p.Q / (p.r * p.r))} N/C`,
    wrong: p => { const E = 9000 * p.Q / (p.r * p.r); return [`${sci(E * p.r)} N/C`, `${sci(E * p.r * p.r)} N/C`, `${sci(E * p.r * 1e-6)} N/C`]; } },

  { type: "mc", id: "S-force-on-charge", unit: "S", diff: "m",
    gen: r => ({ q: r.pick([1, 2, 3, 4, 5, 6]), E: r.pick([200, 250, 400, 500, 600, 800]) }),
    ok: p => sciExact(p.q * 1e-6 * p.E), example: { q: 3, E: 500 },
    text: p => `A ${f1(p.q)} μC charge is placed in a uniform electric field of ${p.E} N/C. The force on the charge is:`,
    correct: p => `${sci(p.q * 1e-6 * p.E)} N`,
    wrong: p => { const F = p.q * 1e-6 * p.E; return [`${sci(F * 1e-3)} N`, `${sci(p.E / (p.q * 1e-6))} N`, `${sci(F * 1e3)} N`]; } },

  { type: "mc", id: "S-field-null-point", unit: "S", diff: "h",
    gen: NULL_POINT, example: { k: 2, u: 1, q2: 1, q1: 4, d: 3, x: 2 },
    text: p => `Two point charges, +${f1(p.q1)} μC and +${f1(p.q2)} μC, are ${f1(p.d)} m apart. Along the line between them, where is the net electric field zero?`,
    correct: p => `${f1(p.x)} m from the +${f1(p.q1)} μC charge`,
    wrong: p => [p.d - p.x, p.d / 2, (p.x + p.d) / 2].map(v => `${f1(v)} m from the +${f1(p.q1)} μC charge`) },

  // ------------------------------------------------------------------ free response
  { type: "frq", id: "S-coulomb-force", unit: "S", diff: "e", label: "N",
    gen: r => ({ q1: r.pick([1, 2, 3, 4, 5]), q2: r.pick([1, 2, 3, 4, 6]), r: r.pick([0.2, 0.3, 0.4, 0.5, 0.6]) }),
    ok: p => dp(9e-3 * p.q1 * p.q2 / (p.r * p.r), 3), example: { q1: 2, q2: 3, r: 0.3 },
    text: p => `What is the magnitude of the electric force between a ${f1(p.q1)} μC charge and a ${f1(p.q2)} μC charge placed ${f2(p.r)} m apart? (k = 9 × 10⁹ N·m²/C²)`,
    answer: p => K * p.q1 * 1e-6 * p.q2 * 1e-6 / (p.r * p.r) },

  { type: "frq", id: "S-field-frq", unit: "S", diff: "m", label: "N/C",
    gen: r => ({ Q: r.pick([1, 2, 3, 4, 5, 6]), r: r.pick([2, 3, 4, 5, 6]) }),
    ok: p => dp(9000 * p.Q / (p.r * p.r), 1), example: { Q: 2, r: 3 },
    text: p => `What is the magnitude of the electric field ${f1(p.r)} m from a ${f1(p.Q)} μC point charge? (k = 9 × 10⁹ N·m²/C²)`,
    answer: p => K * p.Q * 1e-6 / (p.r * p.r) },

  { type: "frq", id: "S-force-frq", unit: "S", diff: "m", label: "N",
    gen: r => ({ q: r.pick([1, 2, 3, 4, 5, 6, 8]), E: r.pick([200, 250, 300, 400, 500, 600]) }), example: { q: 5, E: 400 },
    text: p => `A ${f1(p.q)} μC charge is placed in a uniform electric field of ${p.E} N/C. What is the magnitude of the force on it, in newtons?`,
    answer: p => p.q * 1e-6 * p.E },

  { type: "frq", id: "S-null-point-frq", unit: "S", diff: "h", label: "m",
    gen: NULL_POINT, example: { k: 2, u: 1, q2: 1, q1: 4, d: 3, x: 2 },
    text: p => `Two charges, +${f1(p.q1)} μC and +${f1(p.q2)} μC, are ${f1(p.d)} m apart. Along the line between them, at what distance from the +${f1(p.q1)} μC charge is the net electric field zero?`,
    answer: p => p.x },

  { type: "frq", id: "S-coulomb-distance-frq", unit: "S", diff: "m", label: "m",
    gen: r => {
      const q = r.pick([1, 2, 3]), rr = r.pick([0.1, 0.2, 0.3, 0.4, 0.5, 0.6]);
      return { q, r: rr, F: rnd(9e-3 * q * q / (rr * rr)) };
    },
    ok: p => dp(p.F, 2) && p.F >= 0.02 && p.F <= 10, example: { q: 1, r: 0.3, F: 0.1 },
    text: p => `Two ${f1(p.q)} μC charges must be how far apart (in meters) for the electric force between them to be ${f2(p.F)} N? (k = 9 × 10⁹ N·m²/C²)`,
    answer: p => p.r },

  // ------------------------------------------------------------------ more free response
  { type: "frq", id: "S-force-vs-distance", unit: "S", diff: "e", label: "N",
    gen: r => ({ F: r.pick([0.4, 0.8, 1.2, 2.4, 3.6]), k: r.pick([2, 3]) }),
    ok: p => dp(p.F / (p.k * p.k), 4),
    text: p => `Two small charged spheres repel each other with a force of ${n(p.F)} N. The distance between them is increased to ${p.k === 2 ? "twice" : "three times"} its original value. What is the new force?`,
    answer: p => p.F / (p.k * p.k) },

  { type: "frq", id: "S-field-from-force", unit: "S", diff: "e", label: "N/C",
    gen: r => ({ q: r.pick([1, 2, 4, 5]), F: r.pick([0.002, 0.004, 0.01, 0.02]) }),
    ok: p => isInt(p.F / (p.q * 1e-6)),
    text: p => `A ${f1(p.q)} μC test charge experiences a ${p.F.toFixed(3)} N force in an electric field. What is the magnitude of the field?`,
    answer: p => p.F / (p.q * 1e-6) },

  { type: "frq", id: "S-charge-sharing", unit: "S", diff: "e", label: "μC",
    gen: r => ({ q1: r.pick([2, 4, 6, 8, 10, 12]), q2: r.pick([0, 2, 4, 6, 10]) }),
    text: p => `Two identical conducting spheres carry charges of ${p.q1} μC and ${p.q2} μC. They are touched together and then separated. What charge is on each sphere afterward, in μC?`,
    answer: p => (p.q1 + p.q2) / 2 },

  { type: "frq", id: "S-ball-acceleration", unit: "S", diff: "m", label: "m/s²",
    gen: r => ({ m: r.pick([0.005, 0.01, 0.02, 0.05]), q: r.pick([1, 2, 4, 5, 10]), E: r.pick([1000, 2000, 5000, 10000]) }),
    ok: p => dp(p.q * 1e-6 * p.E / p.m, 2) && p.q * 1e-6 * p.E / p.m <= 100,
    text: p => `A ${p.m.toFixed(3)} kg ball carries a charge of ${n(p.q)} μC and is placed in a uniform electric field of ${p.E} N/C. Ignoring gravity, what is the magnitude of its acceleration?`,
    answer: p => p.q * 1e-6 * p.E / p.m },

  { type: "frq", id: "S-net-force-between-charges", unit: "S", diff: "h", label: "N",
    gen: r => ({ q3: r.pick([1, 2, 5]), qa: r.pick([2, 4, 8]), qb: r.pick([1, 2, 4]), ra: r.pick([1, 2]), rb: r.pick([1, 2]) }),
    ok: p => Math.abs(p.qa / p.ra ** 2 - p.qb / p.rb ** 2) > 0.2 && dp(9e-3 * p.q3 * Math.abs(p.qa / p.ra ** 2 - p.qb / p.rb ** 2), 3),
    text: p => `A +${p.q3} μC charge sits on the line between a +${p.qa} μC charge and a +${p.qb} μC charge. It is ${p.ra} m from the +${p.qa} μC charge and ${p.rb} m from the +${p.qb} μC charge. What is the magnitude of the net electric force on it? (k = 9 × 10⁹ N·m²/C²)`,
    answer: p => 9e-3 * p.q3 * Math.abs(p.qa / p.ra ** 2 - p.qb / p.rb ** 2) },

  { type: "frq", id: "S-distance-for-field", unit: "S", diff: "m", label: "m",
    gen: r => ({ Q: r.pick([1, 2, 4, 9]), r: r.pick([1, 2, 3, 5]) }),
    ok: p => isInt(9000 * p.Q / (p.r * p.r)),
    text: p => `At what distance from a ${f1(p.Q)} μC point charge is the electric field magnitude ${n(9000 * p.Q / (p.r * p.r))} N/C? (k = 9 × 10⁹ N·m²/C²)`,
    answer: p => p.r },

  { type: "frq", id: "S-hovering-ball-field", unit: "S", diff: "m", label: "N/C",
    gen: r => ({ m: r.pick([0.001, 0.002, 0.005]), q: r.pick([1, 2, 5, 10]) }),
    ok: p => isInt(10 * p.m / (p.q * 1e-6)),
    text: p => `A ${p.m.toFixed(3)} kg ball carrying ${f1(p.q)} μC of charge hovers motionless in a uniform vertical electric field (g = 10 m/s²). What is the magnitude of the field?`,
    answer: p => 10 * p.m / (p.q * 1e-6) },

  { type: "frq", id: "S-share-then-force", unit: "S", diff: "h", label: "N",
    gen: r => ({ q1: r.pick([2, 4, 6, 8]), q2: r.pick([0, 2, 4, 10]), d: r.pick([0.3, 0.5, 1]) }),
    ok: p => dp(9e-3 * ((p.q1 + p.q2) / 2) ** 2 / (p.d * p.d), 3),
    text: p => `Two identical conducting spheres carry ${p.q1} μC and ${p.q2} μC. They are touched together and then placed ${n(p.d)} m apart. What is the magnitude of the electric force between them? (k = 9 × 10⁹ N·m²/C²)`,
    answer: p => 9e-3 * ((p.q1 + p.q2) / 2) ** 2 / (p.d * p.d) },

  { type: "frq", id: "S-midpoint-field", unit: "S", diff: "h", label: "N/C",
    gen: r => ({ q1: r.pick([1, 2, 3, 4]), q2: r.pick([1, 2, 3, 4]), d: r.pick([2, 4, 6]) }),
    ok: p => dp(9000 * (p.q1 + p.q2) / (p.d * p.d / 4), 2),
    text: p => `A +${p.q1} μC charge and a −${p.q2} μC charge are ${p.d} m apart. What is the magnitude of the net electric field at the midpoint between them? (k = 9 × 10⁹ N·m²/C²)`,
    answer: p => 9000 * (p.q1 + p.q2) / (p.d * p.d / 4) },

  { type: "frq", id: "S-corner-charge-force", unit: "S", diff: "h", label: "N", tol: 0.03,
    gen: r => ({ q: r.pick([1, 2, 3, 4]), a: r.pick([0.3, 0.6, 1, 1.5]) }),
    text: p => `Three identical +${p.q} μC charges sit at three corners of a square of side ${n(p.a)} m. What is the magnitude of the net electric force on the charge at the corner between the other two? (k = 9 × 10⁹ N·m²/C²)`,
    answer: p => rnd(Math.SQRT2 * 9e-3 * p.q * p.q / (p.a * p.a), 3) },

  { type: "frq", id: "S-solve-charge-from-field", unit: "S", diff: "h", label: "μC",
    gen: rng => { const q = rng.pick([1, 2, 3, 4, 5]), r = rng.pick([2, 3, 4, 5, 6]); return { q, r, E: 9000 * q / (r * r) }; },
    example: { q: 2, r: 3, E: 2000 },
    text: p => `Using E = (9.0 × 10³)q/r², with q in μC, find q if the electric field is ${n(p.E)} N/C at a distance of ${p.r} m.`,
    answer: p => p.E * p.r * p.r / 9000 },
];
