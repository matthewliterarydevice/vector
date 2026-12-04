"use strict";
const { n, rnd } = require("../template-engine");

const fact = k => {
  let res = 1;
  for (let i = 2; i <= k; i++) res *= i;
  return res;
};
const perm = (N, k) => {
  let res = 1;
  for (let i = 0; i < k; i++) res *= (N - i);
  return res;
};
const comb = (N, k) => {
  if (k < 0 || k > N) return 0;
  let kk = Math.min(k, N - k);
  let num = 1, den = 1;
  for (let i = 1; i <= kk; i++) {
    num *= (N - kk + i);
    den *= i;
  }
  return Math.round(num / den);
};
const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));

const PERM_WORDS = [
  { word: "CANADA", ways: 120 },
  { word: "BOOKKEEPER", ways: 151200 },
  { word: "TORONTO", ways: 420 },
  { word: "PARALLEL", ways: 3360 },
  { word: "STATISTICS", ways: 50400 },
  { word: "BANANA", ways: 60 },
];

module.exports = [
  // ================================================================== C-permutations (3 MC + 3 FRQ)
  { type: "mc", id: "C-permutations-npr-award-mc", unit: "C", diff: "e",
    gen: r => ({
      N: r.int(5, 9),
      k: r.pick([2, 3]),
    }),
    example: { N: 7, k: 3 },
    text: p => `In a race with ${p.N} runners, how many different ways can gold, silver, and bronze${p.k === 2 ? " (just top 2: gold and silver)" : ""} medals be awarded?`,
    answer: p => perm(p.N, p.k),
    wrong: p => [comb(p.N, p.k), p.N ** p.k, perm(p.N - 1, p.k)] },

  { type: "frq", id: "C-permutations-fcp-codes-frq", unit: "C", diff: "e", label: "codes",
    gen: r => ({
      letters: r.pick([2, 3]),
      digits: r.pick([2, 3]),
      vowelsOnly: r.pick([false, true]),
    }),
    example: { letters: 2, digits: 2, vowelsOnly: false },
    text: p => {
      const lSet = p.vowelsOnly ? "5 vowels (A, E, I, O, U)" : "26 uppercase letters";
      return `An access code consists of ${p.letters} ${lSet} (repetition allowed) followed by ${p.digits} non-zero digits from 1 to 9 (no repetition of digits). How many distinct codes are possible?`;
    },
    answer: p => ((p.vowelsOnly ? 5 : 26) ** p.letters) * perm(9, p.digits) },

  { type: "mc", id: "C-permutations-together-restriction-mc", unit: "C", diff: "m",
    gen: r => ({
      N: r.int(5, 8),
      pairMode: r.pick(["together", "apart"]),
    }),
    example: { N: 6, pairMode: "apart" },
    text: p => p.pairMode === "together"
      ? `${p.N} students line up for a photo. In how many ways can they stand if Maya and Liam insist on standing side by side?`
      : `${p.N} students line up for a photo. In how many ways can they stand if Maya and Liam refuse to stand next to each other?`,
    answer: p => p.pairMode === "together" ? 2 * fact(p.N - 1) : (fact(p.N) - 2 * fact(p.N - 1)),
    wrong: p => {
      const tog = 2 * fact(p.N - 1);
      const apt = fact(p.N) - tog;
      return [
        p.pairMode === "together" ? apt : tog,
        fact(p.N - 1),
        fact(p.N) - fact(p.N - 1),
      ];
    } },

  { type: "frq", id: "C-permutations-word-anagrams-frq", unit: "C", diff: "m", label: "arrangements",
    gen: r => ({ item: r.pick(PERM_WORDS) }),
    example: { item: PERM_WORDS[0] },
    text: p => `How many distinguishable permutations can be formed using all the letters of the word ${p.item.word}?`,
    answer: p => p.item.ways },

  { type: "mc", id: "C-permutations-grid-paths-mc", unit: "C", diff: "h",
    gen: r => ({
      right: r.int(3, 6),
      down: r.int(3, 6),
    }),
    ok: p => p.right !== p.down,
    example: { right: 5, down: 3 },
    text: p => `Moving only right and down along grid lines, how many shortest pathways exist from the top-left corner to the bottom-right corner of a ${p.right}-by-${p.down} grid of blocks?`,
    answer: p => comb(p.right + p.down, p.right),
    wrong: p => [
      perm(p.right + p.down, p.right),
      comb(p.right + p.down, Math.max(1, p.right - 1)),
      p.right * p.down * 2,
    ] },

  { type: "frq", id: "C-permutations-find-n-frq", unit: "C", diff: "h", label: "",
    gen: r => ({
      nAns: r.int(5, 11),
      k: r.pick([2, 3]),
      shift: r.pick([-1, 0, 1]),
    }),
    example: { nAns: 8, k: 2, shift: 0 },
    text: p => {
      const rhs = perm(p.nAns + p.shift, p.k);
      const expr = p.shift === 0 ? "n" : p.shift > 0 ? `(n + ${p.shift})` : `(n − ${Math.abs(p.shift)})`;
      return `Solve ₙP_r equation ${expr}P${p.k} = ${rhs} for n.`.replace("ₙP_r equation ", "");
    },
    answer: p => p.nAns },

  // ================================================================== C-combinations-binomial (3 MC + 3 FRQ)
  { type: "mc", id: "C-combinations-binomial-ncr-committee-mc", unit: "C", diff: "e",
    gen: r => ({
      aCount: r.int(4, 7),
      bCount: r.int(4, 7),
      pickA: r.int(2, 3),
      pickB: r.int(2, 3),
    }),
    ok: p => p.aCount > p.pickA && p.bCount > p.pickB,
    example: { aCount: 5, bCount: 6, pickA: 2, pickB: 3 },
    text: p => `A committee is formed from ${p.aCount} teachers and ${p.bCount} students. How many committees contain exactly ${p.pickA} teachers and ${p.pickB} students?`,
    answer: p => comb(p.aCount, p.pickA) * comb(p.bCount, p.pickB),
    wrong: p => [
      comb(p.aCount + p.bCount, p.pickA + p.pickB),
      comb(p.aCount, p.pickA) + comb(p.bCount, p.pickB),
      perm(p.aCount, p.pickA) * perm(p.bCount, p.pickB),
    ] },

  { type: "frq", id: "C-combinations-binomial-at-least-frq", unit: "C", diff: "e", label: "committees",
    gen: r => ({
      sr: r.int(4, 6),
      jr: r.int(4, 6),
      size: r.pick([4, 5]),
    }),
    example: { sr: 5, jr: 4, size: 4 },
    text: p => `From ${p.sr} seniors and ${p.jr} juniors, a council of ${p.size} people is chosen. How many councils include at least 2 seniors?`,
    answer: p => {
      let total = 0;
      for (let s = 2; s <= Math.min(p.sr, p.size); s++) {
        const j = p.size - s;
        if (j <= p.jr) total += comb(p.sr, s) * comb(p.jr, j);
      }
      return total;
    } },

  { type: "mc", id: "C-combinations-binomial-expand-term-mc", unit: "C", diff: "m",
    gen: r => ({
      a: r.pick([2, 3]),
      b: r.pick([-2, -1, 2, 3]),
      nPow: r.pick([4, 5]),
      termIdx: r.pick([2, 3, 4]),
    }),
    ok: p => p.termIdx <= p.nPow + 1,
    example: { a: 2, b: -1, nPow: 5, termIdx: 3 },
    text: p => `Find the coefficient of the ${["1st", "2nd", "3rd", "4th", "5th"][p.termIdx - 1]} term in the expansion of (${p.a}x ${p.b > 0 ? `+ ${p.b}` : `− ${Math.abs(p.b)}`})^${p.nPow} (ordered in descending powers of x).`,
    answer: p => {
      const k = p.termIdx - 1;
      return comb(p.nPow, k) * (p.a ** (p.nPow - k)) * (p.b ** k);
    },
    wrong: p => {
      const k = p.termIdx - 1;
      const corr = comb(p.nPow, k) * (p.a ** (p.nPow - k)) * (p.b ** k);
      return [
        -corr,
        comb(p.nPow, k) * (p.a ** k) * (p.b ** (p.nPow - k)),
        comb(p.nPow, k) * p.a * Math.abs(p.b),
      ];
    } },

  { type: "frq", id: "C-combinations-binomial-constant-term-frq", unit: "C", diff: "m", label: "",
    gen: r => ({
      a: r.pick([1, 2, 3]),
      b: r.pick([-2, -1, 2, 3]),
      halfN: r.pick([2, 3, 4]),
    }),
    example: { a: 2, b: -1, halfN: 3 },
    text: p => {
      const nPow = 2 * p.halfN;
      return `Find the constant term (independent of x) in the expansion of (${p.a === 1 ? "" : p.a}x ${p.b > 0 ? `+ ${p.b}` : `− ${Math.abs(p.b)}`}/x)^${nPow}.`;
    },
    answer: p => comb(2 * p.halfN, p.halfN) * (p.a ** p.halfN) * (p.b ** p.halfN) },

  { type: "mc", id: "C-combinations-binomial-diagonals-mc", unit: "C", diff: "h",
    gen: r => ({
      sides: r.int(7, 15),
    }),
    example: { sides: 10 },
    text: p => `How many diagonals does a convex ${p.sides}-sided polygon have?`,
    answer: p => comb(p.sides, 2) - p.sides,
    wrong: p => [comb(p.sides, 2), perm(p.sides, 2) - p.sides, comb(p.sides - 1, 2)] },

  { type: "frq", id: "C-combinations-binomial-specific-pow-frq", unit: "C", diff: "h", label: "",
    gen: r => ({
      a: r.pick([2, 3]),
      b: r.pick([-3, -2, 2]),
      nPow: r.pick([6, 7]),
      k: r.pick([2, 3]),
    }),
    example: { a: 2, b: -3, nPow: 6, k: 2 },
    text: p => {
      const targetPow = 2 * (p.nPow - p.k) - p.k;
      return `Find the coefficient of x^${targetPow} in the expansion of (${p.a}x² ${p.b > 0 ? `+ ${p.b}` : `− ${Math.abs(p.b)}`}/x)^${p.nPow}.`;
    },
    answer: p => comb(p.nPow, p.k) * (p.a ** (p.nPow - p.k)) * (p.b ** p.k) },

  // ================================================================== C-geometric-series (3 MC + 3 FRQ)
  { type: "mc", id: "C-geometric-series-nth-term-mc", unit: "C", diff: "e",
    gen: r => ({
      a1: r.pick([2, 3, 4, 5]),
      ratio: r.pick([-3, -2, 2, 3]),
      k: r.int(5, 7),
    }),
    example: { a1: 3, ratio: -2, k: 6 },
    text: p => {
      const t2 = p.a1 * p.ratio, t3 = t2 * p.ratio;
      return `Find the ${["5th", "6th", "7th"][p.k - 5]} term of the geometric sequence ${p.a1}, ${t2}, ${t3}, …`;
    },
    answer: p => p.a1 * (p.ratio ** (p.k - 1)),
    wrong: p => [
      p.a1 * (p.ratio ** p.k),
      -p.a1 * (p.ratio ** (p.k - 1)),
      p.a1 + (p.k - 1) * (p.a1 * (p.ratio - 1)),
    ] },

  { type: "frq", id: "C-geometric-series-finite-sum-frq", unit: "C", diff: "e", label: "",
    gen: r => ({
      a1: r.pick([2, 3, 4, 5]),
      ratio: r.pick([2, 3]),
      nTerms: r.pick([5, 6, 7]),
    }),
    ok: p => !(p.ratio === 3 && p.nTerms === 7),
    example: { a1: 3, ratio: 2, nTerms: 6 },
    text: p => `Find the sum of the first ${p.nTerms} terms of the geometric series ${p.a1} + ${p.a1 * p.ratio} + ${p.a1 * p.ratio * p.ratio} + …`,
    answer: p => p.a1 * (p.ratio ** p.nTerms - 1) / (p.ratio - 1) },

  { type: "mc", id: "C-geometric-series-convergence-mc", unit: "C", diff: "m",
    gen: r => ({
      a: r.pick([4, 6, 8, 9, 12]),
      num: r.pick([1, 2, 3]),
      den: r.pick([3, 4, 5]),
      neg: r.pick([true, false]),
    }),
    ok: p => p.num < p.den && gcd(p.num, p.den) === 1,
    example: { a: 8, num: 1, den: 3, neg: true },
    text: p => {
      const rStr = `${p.neg ? "−" : ""}${p.num}/${p.den}`;
      const rVal = (p.neg ? -1 : 1) * p.num / p.den;
      const t2 = p.a * rVal;
      const t2Str = Number.isInteger(t2) ? String(t2) : `${p.neg ? "−" : ""}${p.a * p.num / gcd(p.a * p.num, p.den)}/${p.den / gcd(p.a * p.num, p.den)}`;
      return `Find the exact sum of the infinite geometric series ${p.a} + (${t2Str}) + … with common ratio r = ${rStr}.`;
    },
    correct: p => {
      const denDiff = p.neg ? (p.den + p.num) : (p.den - p.num);
      const top = p.a * p.den;
      const g = gcd(top, denDiff);
      return denDiff / g === 1 ? String(top / g) : `${top / g}/${denDiff / g}`;
    },
    wrong: p => {
      const top = p.a * p.den;
      const d1 = p.neg ? (p.den + p.num) : (p.den - p.num);
      const d2 = p.neg ? (p.den - p.num) : (p.den + p.num);
      const fmt = (u, v) => { const g = gcd(u, v); return v / g === 1 ? String(u / g) : `${u / g}/${v / g}`; };
      return [fmt(top, d2), fmt(p.a * p.num, p.den), "Diverges (no sum)"].filter(x => x !== fmt(top, d1));
    } },

  { type: "frq", id: "C-geometric-series-infinite-sum-frq", unit: "C", diff: "m", label: "", tol: 0.02,
    gen: r => ({
      a1: r.pick([12, 18, 24, 30, 36, 48]),
      num: r.pick([1, 2, 3]),
      den: r.pick([4, 5]),
    }),
    ok: p => p.num < p.den,
    example: { a1: 24, num: 2, den: 5 },
    text: p => `Find the sum of the convergent infinite geometric series with first term t₁ = ${p.a1} and common ratio r = ${p.num}/${p.den}.`,
    answer: p => p.a1 / (1 - p.num / p.den) },

  { type: "mc", id: "C-geometric-series-convergence-range-mc", unit: "C", diff: "h",
    gen: r => ({
      k: r.int(2, 6),
      h: r.int(1, 5),
    }),
    ok: p => p.k !== p.h,
    example: { k: 3, h: 2 },
    text: p => `For which values of x does the infinite geometric series ∑ ((x − ${p.h}) / ${p.k})ⁿ converge?`,
    correct: p => `${p.h - p.k} < x < ${p.h + p.k}`,
    wrong: p => [
      `${p.h - p.k} ≤ x ≤ ${p.h + p.k}`,
      `${-p.h - p.k} < x < ${-p.h + p.k}`,
      `−${p.k} < x < ${p.k}`,
    ] },

  { type: "frq", id: "C-geometric-series-bouncing-ball-frq", unit: "C", diff: "h", label: "m", tol: 0.02,
    gen: r => ({
      h0: r.pick([8, 10, 12, 15, 20]),
      num: r.pick([2, 3, 4]),
      den: r.pick([5]),
    }),
    ok: p => p.num < p.den,
    example: { h0: 12, num: 3, den: 5 },
    text: p => `A bouncy ball is dropped vertically from a height of ${p.h0} m. Each time it strikes the floor, it rebounds to ${p.num}/${p.den} of its previous height. What total vertical distance (in m) does the ball travel before coming to rest?`,
    answer: p => p.h0 + 2 * (p.h0 * (p.num / p.den)) / (1 - p.num / p.den) },
];
