// Concise, uncluttered step-by-step physics process generator & sub-unit formula sheets.

export const SUBUNIT_FORMULAS = {
  "K-motion": {
    label: "1D Motion & Graphs",
    constants: "slope(x–t) = v · area(v–t) = Δx",
    formulas: ["v = v₀ + at", "Δx = v₀t + ½at²", "v² = v₀² + 2aΔx", "Δx = ½(v₀ + v)t", "v_avg = Δx / Δt", "a_avg = Δv / Δt"],
  },
  "K-freefall": {
    label: "Free Fall & Vertical Motion",
    constants: "g ≈ 10 m/s² (downward)",
    formulas: ["v = v₀ − gt", "Δy = v₀t − ½gt²", "v² = v₀² − 2gΔy", "Δy = ½(v₀ + v)t"],
  },
  "K-projectile": {
    label: "Projectile Motion",
    constants: "g ≈ 10 m/s² · a_x = 0",
    formulas: ["v₀x = v₀ cos θ · v₀y = v₀ sin θ", "x = v₀x t", "v_y = v₀y − gt", "Δy = v₀y t − ½gt²", "v_y² = v₀y² − 2gΔy", "Δy = ½(v₀y + v_y)t"],
  },
  "K-turning": {
    label: "Turning & Vector Components",
    constants: "Resolve vectors into perpendicular components",
    formulas: ["A = √(A_x² + A_y²)", "tan θ = A_y / A_x", "v_avg = Δr / Δt", "a_avg = Δv / Δt", "a_c = v² / r"],
  },
  "K-relative": {
    label: "Relative motion (1D & 2D)",
    constants: "Use signed relative velocities and accelerations in 1D; subtract components in 2D",
    formulas: ["v_A/B = v_A − v_B", "a_A/B = a_A − a_B", "v_A/C = v_A/B + v_B/C", "v_rel = √(v_rel,x² + v_rel,y²)", "a_rel = √(a_rel,x² + a_rel,y²)", "v_rel,x = v_A,x − v_B,x; v_rel,y = v_A,y − v_B,y", "a_rel,x = a_A,x − a_B,x; a_rel,y = a_A,y − a_B,y"],
  },
  "F-forces": {
    label: "Newton's laws",
    constants: "g ≈ 10 m/s²",
    formulas: ["ΣF = ma", "F_g = mg", "F_N − mg = ma (vertical)", "F_AB = −F_BA", "|F_s| = k|Δx|", "k_parallel = k₁ + k₂", "1/k_series = 1/k₁ + 1/k₂"],
  },
  "F-friction-inclines": {
    label: "Friction & inclines",
    constants: "g ≈ 10 m/s²",
    formulas: ["|f_s| ≤ μ_s|F_N|", "f_k = μ_k F_N", "F_∥ = mg sin θ", "F_N = mg cos θ"],
  },
  "F-systems": {
    label: "Connected Systems",
    constants: "g ≈ 10 m/s²",
    formulas: ["a_sys = ΣF_ext / m_sys", "ΣF_i = m_i a (single block)", "Atwood: a = (m₂ − m₁)g / (m₁ + m₂)"],
  },
  "F-gravity": {
    label: "Gravity & Circular Motion",
    constants: "G = 6.67×10⁻¹¹ N·m²/kg²",
    formulas: ["F_g = G m₁m₂ / r²", "g = GM / r²", "a_c = v² / r", "ΣF_c = mv² / r", "T² = (4π² / GM) r³", "tan θ = v² / (rg)"],
  },
  "E-work": {
    label: "Work & Power",
    constants: "g ≈ 10 m/s²",
    formulas: ["W = F∥d = Fd cos θ", "W_net = ΔK", "P = W / Δt = ΔE / Δt", "P = Fv cos θ"],
  },
  "E-energy": {
    label: "Energy Stores, Transfers & Conservation",
    constants: "1 J = 1 kg·m²/s²",
    formulas: ["K = ½mv²", "W_net = ΔK = K_f − K_i", "v = √(2K / m)", "ΔU_g = mgΔy", "U_g = −GMm / r", "U_s = ½k(Δx)²", "K_i + U_i + W_nc = K_f + U_f", "W_f = −f_k d"],
  },
  "P-impulse": {
    label: "Impulse & Force",
    constants: "Area under F–t graph = J",
    formulas: ["p = mv", "J = F_avg Δt = Δp", "Δp = m(v_f − v_i)"],
  },
  "P-conservation": {
    label: "Conservation & Recoil",
    constants: "Keep signs for direction",
    formulas: ["Σp_i = Σp_f", "m₁v₁i + m₂v₂i = m₁v₁f + m₂v₂f", "Recoil: m₁v₁ + m₂v₂ = 0"],
  },
  "P-collisions": {
    label: "Collisions",
    constants: "Inelastic: sticks · Elastic: K conserved",
    formulas: ["Σp_i = Σp_f", "Inelastic: v_f = (m₁v₁ + m₂v₂) / (m₁ + m₂)", "Elastic: ΣK_i = ΣK_f", "ΔK = K_f − K_i"],
  },
  "P-center": {
    label: "Center of Mass",
    constants: "Weighted by mass",
    formulas: ["x_cm = Σ(mᵢxᵢ) / Σmᵢ", "v_cm = Σ(mᵢvᵢ) / Σmᵢ", "a_cm = ΣF_ext / m_total"],
  },
  "R-kinematics": {
    label: "Angular Kinematics",
    constants: "1 rev = 2π rad",
    formulas: ["ω = ω₀ + αt", "Δθ = ω₀t + ½αt²", "ω² = ω₀² + 2αΔθ", "v_t = ωr", "a_t = αr"],
  },
  "R-dynamics": {
    label: "Rotational Dynamics & Inertia",
    constants: "Disk: ½MR² · Hoop: MR² · Rod(end): ⅓ML²",
    formulas: ["I = Σmᵢrᵢ²", "I = I_cm + Md²", "Στ = Iα", "K_rot = ½Iω²"],
  },
  "R-torque": {
    label: "Torque & Rotational Equilibrium",
    constants: "Choose a pivot and sum signed torques",
    formulas: ["τ = r⊥F = rF sin θ", "Στ = Iα", "Στ = 0 (equilibrium)"],
  },
  "L-rolling": {
    label: "Rolling Motion",
    constants: "No slip: v = ωr · a = αr",
    formulas: ["v = ωr", "a = αr", "K_total = ½mv² + ½Iω²"],
  },
  "L-energy": {
    label: "Rotational Work & Energy",
    constants: "K_rot = ½Iω²",
    formulas: ["W = τΔθ", "K_rot = ½Iω²", "W_net = ΔK_rot", "P = τω", "W = ∫τ dθ (area)"],
  },
  "L-conservation": {
    label: "Angular Momentum & Conservation",
    constants: "L = Iω for a rigid body",
    formulas: ["L = Iω", "L = mvr (point mass)", "I₁ω₁ = I₂ω₂", "ΔL = τΔt"],
  },
  "O-period": {
    label: "Period & Frequency",
    constants: "1 Hz = 1 cycle/s",
    formulas: ["T = 1 / f", "f = cycles / time", "ω = 2πf = 2π / T"],
  },
  "O-spring": {
    label: "Spring Oscillations",
    constants: "Independent of amplitude & g",
    formulas: ["T_s = 2π√(m / k)", "f = (1 / 2π)√(k / m)", "ω = √(k / m)", "|F_s| = k|Δx|"],
  },
  "O-kinematics": {
    label: "SHM Motion & Energy",
    constants: "E_total = ½kA² = ½mv_max²",
    formulas: ["x = A cos(ωt)", "v_max = Aω", "a_max = Aω²", "½kA² = ½mv² + ½kx²"],
  },
  "O-pendulum": {
    label: "Pendulums",
    constants: "g ≈ 10 m/s² · independent of mass",
    formulas: ["T_p = 2π√(ℓ / g)", "f = 1 / T", "Physical: T = 2π√(I / mgd)"],
  },
  "W-static": {
    label: "Fluid Pressure, Density & Hydraulics",
    constants: "ρ_water = 1000 kg/m³ · g ≈ 10 m/s²",
    formulas: ["ρ = m / V", "P = F / A", "P = P₀ + ρgh", "F₁ / A₁ = F₂ / A₂"],
  },
  "W-buoyancy": {
    label: "Buoyancy & Floating",
    constants: "ρ_water = 1000 kg/m³ · g ≈ 10 m/s²",
    formulas: ["F_b = ρ_fluid V_sub g", "F_net = mg − F_b", "Floating: F_b = mg"],
  },
  "W-flow": {
    label: "Fluid Flow & Hydraulic Systems",
    constants: "ρ_water = 1000 kg/m³",
    formulas: ["A₁v₁ = A₂v₂", "P₁ + ρgy₁ + ½ρv₁² = P₂ + ρgy₂ + ½ρv₂²"],
  },
  "T-shifts-reflections": {
    label: "Translations & Reflections",
    constants: "y − k = f(x − h) shifts (h, k)",
    formulas: ["y = f(x − h) + k  →  (x + h, y + k)", "y = −f(x): reflect x-axis  (x, −y)", "y = f(−x): reflect y-axis  (−x, y)", "x = f(y): inverse / reflect y = x  (y, x)"],
  },
  "T-stretches-inverses": {
    label: "Stretches & Inverses",
    constants: "Factor b stretches horizontally by 1/|b|",
    formulas: ["y = a·f(b(x − h)) + k  →  (x/b + h, ay + k)", "Domain of f = Range of f⁻¹", "Range of f = Domain of f⁻¹", "f⁻¹(f(x)) = x"],
  },
  "T-compositions": {
    label: "Operations & Compositions",
    constants: "Denominator g(x) ≠ 0 for f/g",
    formulas: ["(f + g)(x) = f(x) + g(x)", "(f · g)(x) = f(x)·g(x)", "(f / g)(x) = f(x) / g(x),  g(x) ≠ 0", "(f ∘ g)(x) = f(g(x))"],
  },
  "Q-polynomials": {
    label: "Polynomials & Factor Theorem",
    constants: "Max turning points = n − 1",
    formulas: ["P(x) = Q(x)(x − a) + R,  R = P(a)", "(x − a) divides P(x)  ⇔  P(a) = 0", "Multiplicity 1: crosses · Even mult.: tangent"],
  },
  "Q-radicals": {
    label: "Radical Functions & Equations",
    constants: "Always verify solutions in the original equation",
    formulas: ["√(u) ≥ 0 requires u ≥ 0", "y = a√(b(x − h)) + k starts at (h, k)", "Invariant points of y = √f(x): f(x) = 0 or f(x) = 1"],
  },
  "Q-rationals": {
    label: "Rational Functions & Asymptotes",
    constants: "Factor numerator & denominator first",
    formulas: ["Common factor (x − a): hole at x = a", "Uncancelled zero in den.: vertical asymptote", "Equal degrees axⁿ/(cxⁿ): HA y = a/c", "deg(num) < deg(den): HA y = 0"],
  },
  "X-exponentials": {
    label: "Exponential Functions & Equations",
    constants: "y = a·b^(x − h) + k has HA y = k",
    formulas: ["bᵘ = bᵛ  ⇔  u = v  (b > 0, b ≠ 1)", "A(t) = A₀·2^(t / d)  (doubling)", "A(t) = A₀·(½)^(t / h)  (half-life)"],
  },
  "X-log-laws": {
    label: "Logarithm Laws & Evaluation",
    constants: "Argument > 0 · Base b > 0, b ≠ 1",
    formulas: ["y = log_b(x)  ⇔  bʸ = x", "log_b(MN) = log_b M + log_b N", "log_b(M/N) = log_b M − log_b N", "log_b(Mᵏ) = k log_b M"],
  },
  "X-log-equations": {
    label: "Logarithmic Equations & Applications",
    constants: "Check every solution keeps log arguments > 0",
    formulas: ["log_b(M) = log_b(N)  ⇒  M = N  (M, N > 0)", "log_b(x) = ln(x) / ln(b) = log(x) / log(b)", "Richter: M₂ − M₁ = log(I₂ / I₁)"],
  },
  "G-unit-circle": {
    label: "Angles, Radians & Unit Circle",
    constants: "π rad = 180° · Exact: π/6=30°, π/4=45°, π/3=60°",
    formulas: ["a = rθ  (θ in radians)", "cos θ = x / r,  sin θ = y / r,  tan θ = y / x", "x² + y² = r²", "Coterminal: θ ± 360°n  (or θ ± 2πn)"],
  },
  "G-trig-graphs": {
    label: "Sinusoidal Functions & Graphs",
    constants: "Factor b before reading phase shift c",
    formulas: ["y = a sin(b(x − c)) + d", "Amplitude = |a| = (max − min) / 2", "Period = 2π / |b|  (or 360° / |b|)", "Midline d = (max + min) / 2"],
  },
  "G-trig-equations": {
    label: "Trigonometric Equations",
    constants: "CAST: Q1 All, Q2 Sin, Q3 Tan, Q4 Cos",
    formulas: ["Use reference angle & quadrant signs", "For sin(kx) = c: period is 2π / k", "Factor quadratics in sin θ, cos θ, or tan θ"],
  },
  "I-basic-identities": {
    label: "Fundamental Identities & NPVs",
    constants: "NPVs occur wherever any denominator = 0",
    formulas: ["sin²θ + cos²θ = 1", "1 + tan²θ = sec²θ", "1 + cot²θ = csc²θ", "tan θ = sin θ / cos θ,  sec θ = 1 / cos θ"],
  },
  "I-sum-double-angle": {
    label: "Sum, Difference & Double-Angle",
    constants: "Match exact sum/difference pairs first",
    formulas: ["sin(A ± B) = sin A cos B ± cos A sin B", "cos(A ± B) = cos A cos B ∓ sin A sin B", "sin(2θ) = 2 sin θ cos θ", "cos(2θ) = cos²θ − sin²θ = 2cos²θ − 1 = 1 − 2sin²θ", "tan(2θ) = 2 tan θ / (1 − tan²θ)"],
  },
  "I-equations-identities": {
    label: "Equations Using Identities",
    constants: "Rewrite into one trig ratio before solving",
    formulas: ["sin(2θ) = 2 sin θ cos θ", "Replace cos(2θ) with 1 − 2sin²θ or 2cos²θ − 1", "sec²θ = 1 + tan²θ"],
  },
  "C-permutations": {
    label: "Counting & Permutations",
    constants: "0! = 1 · Order matters",
    formulas: ["ₙP_r = n! / (n − r)!", "With repeats: n! / (a! b! c!)", "Grid paths: (r + d)! / (r! d!)"],
  },
  "C-combinations-binomial": {
    label: "Combinations & Binomial Theorem",
    constants: "Order does NOT matter · Row n has n + 1 terms",
    formulas: ["ₙC_r = n! / (r!(n − r)!)", "(a + b)ⁿ:  t_{k+1} = ₙC_k a^{n−k} bᵏ", "Polygon diagonals: ₙC₂ − n"],
  },
  "C-geometric-series": {
    label: "Geometric Sequences & Series",
    constants: "Infinite series converges iff |r| < 1",
    formulas: ["t_n = a·r^{n−1}", "S_n = a(rⁿ − 1) / (r − 1)  (r ≠ 1)", "S_∞ = a / (1 − r)  (|r| < 1)"],
  },
};

export function getFormulasForQuestion(topic, unitKey) {
  if (topic && SUBUNIT_FORMULAS[topic]) return SUBUNIT_FORMULAS[topic];
  if (unitKey) {
    const match = Object.entries(SUBUNIT_FORMULAS).find(([key]) => key.startsWith(`${unitKey}-`));
    if (match) return match[1];
  }
  return {
    label: "Kinematics Reference",
    constants: "g ≈ 10 m/s²",
    formulas: ["v = v₀ + at", "Δx = v₀t + ½at²", "v² = v₀² + 2aΔx", "Δx = ½(v₀ + v)t"],
  };
}

function formatAnswerValue(question) {
  if (question.t === "m") {
    return question.choices?.[question.correctAnswer] ?? "";
  }
  const unit = question.unit ? ` ${question.unit}` : "";
  return `${question.correctAnswer}${unit}`;
}

export function describeQuestionProcess(question) {
  const prompt = String(question?.prompt || "");
  const lower = prompt.toLowerCase();
  const topic = String(question?.topic || "");
  const answer = formatAnswerValue(question);

  const precalcProcesses = {
    "T-shifts-reflections": [
      "y − k = f(x − h)  or  (x, y) → (±x + h, ±y + k)",
      [
        "Apply any reflections across the x-axis (y → −y), y-axis (x → −x), or line y = x (swap x and y) before translating.",
        "Horizontal shift h moves right (+) or left (−) using x − h inside f; vertical shift k moves up (+) or down (−).",
        `Combine the transformation rules to obtain ${answer}.`,
      ],
    ],
    "T-stretches-inverses": [
      "y = a·f(b(x − h)) + k  →  (x/b + h, ay + k),   f⁻¹ swaps domain & range",
      [
        "Remember horizontal stretches use factor 1/|b| while vertical stretches use factor |a|.",
        "For inverse functions, swap x and y coordinates (or solve for x in terms of y) and restrict the original domain if needed.",
        `Evaluate or match the transformed relation to get ${answer}.`,
      ],
    ],
    "T-compositions": [
      "(f ∘ g)(x) = f(g(x)),   (f/g)(x) = f(x)/g(x) with g(x) ≠ 0",
      [
        "For compositions, evaluate the inner function g first and substitute its output into f.",
        "For domains, intersect both domains and exclude any input that makes a denominator zero or radicand negative.",
        `The resulting value or domain is ${answer}.`,
      ],
    ],
    "Q-polynomials": [
      "Remainder = P(a);  Factor ⇔ P(a) = 0",
      [
        "Use end behavior (degree parity and leading sign), root multiplicities (odd crosses, even is tangent), or P(a) by Remainder Theorem.",
        "Substitute known roots or the divisor zero x = a into P(x) to solve for the target coefficient or output.",
        `Completing the arithmetic yields ${answer}.`,
      ],
    ],
    "Q-radicals": [
      "y = a√(b(x − h)) + k  (requires radicand ≥ 0)",
      [
        "Determine domain from radicand ≥ 0 and range from the vertical direction a√(...) + k.",
        "When solving an equation, isolate a radical, square both sides, and test every candidate back in the original equation to reject extraneous roots.",
        `The valid result is ${answer}.`,
      ],
    ],
    "Q-rationals": [
      "Cancel common factors → holes; remaining denominator zeros → vertical asymptotes",
      [
        "Factor both numerator and denominator completely before simplifying.",
        "Set cancelled factors to zero for the x-coordinate of a hole (evaluate the simplified expression for y); compare degrees for horizontal asymptotes.",
        `Solving the simplified expression gives ${answer}.`,
      ],
    ],
    "X-exponentials": [
      "bᵘ = bᵛ ⇒ u = v,   A(t) = A₀·2^(t/d) = A₀·(½)^(t/h)",
      [
        "Rewrite both sides using a common base, or substitute the elapsed intervals into the growth/half-life formula.",
        "For graphs of y = a·b^(x − h) + k, the horizontal asymptote is y = k and range is above or below k according to sign(a).",
        `Equating exponents or simplifying yields ${answer}.`,
      ],
    ],
    "X-log-laws": [
      "log_b(MN) = log_b M + log_b N,   log_b(M/N) = log_b M − log_b N,   log_b(Mᵏ) = k log_b M",
      [
        "Convert roots and fractions into fractional or negative powers of the base.",
        "Combine products, quotients, and coefficients with the logarithm laws, and check argument > 0 for domains/asymptotes.",
        `Simplifying the logarithmic expression gives ${answer}.`,
      ],
    ],
    "X-log-equations": [
      "log_b(u) = k ⇔ u = bᵏ,   log_b(x) = ln(x)/ln(b)",
      [
        "Condense logarithms to a single log on each side (or use change of base / logarithms on bˣ = k).",
        "Solve the resulting algebraic equation and verify all arguments stay strictly positive.",
        `Keeping only valid solutions gives ${answer}.`,
      ],
    ],
    "G-unit-circle": [
      "a = rθ,   sin θ = y/r,  cos θ = x/r,  tan θ = y/x",
      [
        "Convert between degrees and radians with π rad = 180°, or find the reference angle and quadrant signs (CAST).",
        "Use unit circle special triangles or r = √(x² + y²) to write the exact trig ratio.",
        `Evaluating with the proper quadrant sign gives ${answer}.`,
      ],
    ],
    "G-trig-graphs": [
      "y = a sin(b(x − c)) + d,   Amplitude = |a|,   Period = 2π/|b|",
      [
        "Compute amplitude |a| = (max − min)/2 and midline d = (max + min)/2.",
        "Factor b out of (bx ± bc) before reading the phase shift, and use 2π/|b| (or 360°/|b|) for period.",
        `Substituting into the sinusoidal model yields ${answer}.`,
      ],
    ],
    "G-trig-equations": [
      "Isolate trig ratio → reference angle → quadrant solutions (+ multiple-angle periods)",
      [
        "Factor or isolate the trig function (sin θ, cos θ, or tan θ) and identify the reference angle.",
        "List all coterminal angles in [0, 2π) or [0°, 360°) matching the quadrant signs (for kθ, solve on [0, 2πk) then divide by k).",
        `This produces ${answer}.`,
      ],
    ],
    "I-basic-identities": [
      "sin²θ + cos²θ = 1,   1 + tan²θ = sec²θ,   1 + cot²θ = csc²θ",
      [
        "Express tangent, cotangent, secant, and cosecant in terms of sin θ and cos θ, or apply a Pythagorean identity.",
        "Identify any zeros in original denominators (cos θ, sin θ, or factored denominators) for NPVs or use quadrant signs for exact values.",
        `Simplifying or evaluating yields ${answer}.`,
      ],
    ],
    "I-sum-double-angle": [
      "sin(2θ) = 2sinθcosθ,   cos(2θ) = cos²θ − sin²θ,   sin(A±B), cos(A±B)",
      [
        "Match the expression to the sum, difference, or double-angle formula and find missing sin/cos values via x² + y² = r² and the angle's quadrant.",
        "Substitute the exact signed fractions into the identity carefully.",
        `Evaluating the formula gives ${answer}.`,
      ],
    ],
    "I-equations-identities": [
      "Rewrite double angles and squared trig functions into a single trig ratio",
      [
        "Apply sin(2θ) = 2sinθcosθ or replace cos(2θ) / sec²θ using identities so the equation depends on one trig function (or factors cleanly).",
        "Solve each factor over the requested interval [0, 2π) or [0°, 360°) without dividing away valid roots.",
        `This leads to ${answer}.`,
      ],
    ],
    "C-permutations": [
      "ₙP_r = n!/(n − r)!,   repeats: n!/(a! b! ...),   paths: (r + d)!/(r! d!)",
      [
        "Use the Fundamental Counting Principle for independent choices, multiplying available options step by step.",
        "Group 'together' pairs as one block (multiplying by 2! internal order), subtract from n! for 'apart', or divide by factorials of identical objects.",
        `The total count is ${answer}.`,
      ],
    ],
    "C-combinations-binomial": [
      "ₙC_r = n!/(r!(n − r)!),   t_{k+1} = ₙC_k a^{n−k} bᵏ",
      [
        "Choose combinations (ₙC_r) when selection order does not matter, or sum valid cases for 'at least' constraints.",
        "For Binomial Theorem terms, match the desired power of x to find k in t_{k+1} = ₙC_k a^{n−k} bᵏ.",
        `Computing the products and combinations yields ${answer}.`,
      ],
    ],
    "C-geometric-series": [
      "t_n = a r^{n−1},   S_n = a(rⁿ − 1)/(r − 1),   S_∞ = a/(1 − r) for |r| < 1",
      [
        "Identify the first term a (t₁) and common ratio r = t₂/t₁.",
        "Use t_n for a single term, S_n for a finite sum, or S_∞ = a/(1 − r) when |r| < 1 (doubling rebound distances if tracking up-and-down bounces).",
        `Evaluating the series formula gives ${answer}.`,
      ],
    ],
  };
  if (precalcProcesses[topic]) {
    const [formula, steps] = precalcProcesses[topic];
    return { formula, steps };
  }

  if (topic === "K-relative" && /walkway/.test(lower)) {
    return {
      formula: "v_person/ground = v_person/walkway + v_walkway/ground",
      steps: [
        "Choose the walkway's direction as positive and keep both velocities signed.",
        "Add the person's velocity relative to the walkway to the walkway's velocity relative to the ground.",
        `The person's ground velocity is ${answer}.`,
      ],
    };
  }
  if (/elevator/.test(lower) && /thrown straight up/.test(lower) && /maximum height/.test(lower)) {
    return {
      formula: "v₀,ground = v₀,elevator + v_elevator,ground,   h_max = h₀ + v₀,ground² / (2g)",
      steps: [
        "Take upward as positive. Add the stone's velocity relative to the elevator to the elevator's velocity relative to the ground.",
        "At the top, the stone's vertical velocity is zero. Use 0 = v₀,ground² − 2gΔh to find how far it rises above the elevator.",
        `Add that rise to the elevator's starting height: h_max = h₀ + Δh = ${answer}.`,
      ],
    };
  }
  const movingMedium = /river|boat|current|stream|upstream|downstream|crosswind|airspeed|airplane|wind/.test(lower);
  if (topic === "K-relative" && !movingMedium) {
    if (/smallest|closest approach/.test(lower) && /separation/.test(lower)) {
      return {
        formula: "t_closest = −(r_rel · v_rel) / |v_rel|²",
        steps: [
          "Write A's position and velocity relative to B using the same coordinate axes.",
          "Find the time that minimizes |r_rel + v_rel t|² by setting its time derivative to zero.",
          `Substitute into t_closest = −(r_rel · v_rel) / |v_rel|²: ${answer}.`,
        ],
      };
    }
    if (/getting closer|farther apart/.test(lower)) {
      return {
        formula: "d|r_rel|²/dt = 2(r_rel · v_rel)",
        steps: [
          "Write the position of A relative to B as r_rel and the velocity of A relative to B as v_rel.",
          "Take their dot product: a negative value means separation is decreasing; a positive value means it is increasing.",
          `Use the sign to determine the trend: ${answer}.`,
        ],
      };
    }
    if (/separation.*after|after.*separation/.test(lower)) {
      return {
        formula: "r_rel(t) = r_rel(0) + v_rel t",
        steps: [
          "Use the given initial position vector of A relative to B.",
          "Add the relative displacement v_rel t component-by-component to get the later separation vector.",
          `Find its magnitude if a distance is requested: ${answer}.`,
        ],
      };
    }
    if (/projectile/.test(lower) && /same point/.test(lower) && /relative velocity/.test(lower)) {
      return {
        formula: "v_rel,x = v cos θ₁ − v cos θ₂,   v_rel,y = v sin θ₁ − v sin θ₂,   a_rel = 0",
        steps: [
          "Resolve each launch velocity into horizontal and vertical components, then subtract projectile 2's components from projectile 1's.",
          "Both projectiles have the same downward gravitational acceleration, so their relative acceleration is zero.",
          `The relative-velocity vector therefore keeps the same direction and magnitude: ${answer}.`,
        ],
      };
    }
    if (/accelerat/.test(lower) && /velocity.*after/.test(lower)) {
      return {
        formula: "v_rel(t) = v_rel(0) + a_rel t,   a_rel = a_A − a_B",
        steps: [
          "Subtract B's initial velocity components from A's to get v_rel(0).",
          "Subtract B's acceleration components from A's, then update each relative-velocity component using v_rel(t) = v_rel(0) + a_rel t.",
          `Combine the components if speed is requested: ${answer}.`,
        ],
      };
    }
    if (/starts from rest/.test(lower) && /catch/.test(lower)) {
      return {
        formula: "x_A = v_A t,   x_B = ½a_B t²",
        steps: [
          "Write each object's position from the shared starting point as a function of time.",
          "Set the positions equal to find when the accelerating object catches the constant-speed object.",
          `Solve for the positive time: ${answer}.`,
        ],
      };
    }
    if (/passes/.test(lower) && /later/.test(lower) && /catch/.test(lower)) {
      return {
        formula: "gap = v_first Δt,   t_catch = gap / (v_second − v_first)",
        steps: [
          "Calculate the first object's head start during the delay.",
          "Find the closing speed by subtracting the first object's speed from the second object's speed.",
          `Divide the head start by the closing speed: ${answer}.`,
        ],
      };
    }
    if (/apart.*(?:toward|towards) (?:each other|one another)/.test(lower)) {
      return {
        formula: "v_closing = v₁ + v₂,   t_meet = separation / v_closing",
        steps: [
          "Because the objects move toward each other, add their speeds to find the closing speed.",
          "Divide their initial separation by that closing speed.",
          `The time until they meet is ${answer}.`,
        ],
      };
    }
    if (/relative acceleration|acceleration relative to/.test(lower)) {
      return {
        formula: "a_A/B = a_A − a_B",
        steps: [
          "Choose matching positive directions and resolve both objects' accelerations into components.",
          "Subtract B's acceleration from A's component-by-component.",
          `Combine the relative components if magnitude is requested: ${answer}.`,
        ],
      };
    }
    if (/relative velocity|velocity relative to/.test(lower)) {
      return {
        formula: "v_A/B = v_A − v_B,   |v_A/B| = √(v_rel,x² + v_rel,y²)",
        steps: [
          "Choose common axes and write both objects' velocity components with signs.",
          "Subtract B's components from A's to get the relative velocity; combine components for a magnitude or direction.",
          `The requested relative velocity is ${answer}.`,
        ],
      };
    }
  }

  // 1. Specific prompt-pattern matches (most accurate first)
  if (/velocity.?time graph.*area|area.*velocity.?time/.test(lower)) {
    return {
      formula: "Δx = ∫ v(t) dt (area under v–t curve)",
      steps: [
        "Read the velocity and time values from the graph.",
        "Calculate the signed area between the velocity curve and the time axis.",
        `Use the net signed area as displacement: ${answer}.`,
      ],
    };
  }
  if (/slope.*position.?time|position.?time.*slope/.test(lower)) {
    return {
      formula: "v = dx / dt (slope of x–t graph)",
      steps: [
        "Choose two points on the position–time graph.",
        "Calculate the slope as change in position divided by change in time.",
        `Interpret that slope as velocity: ${answer}.`,
      ],
    };
  }
  if (/full lap|around a .*circular track|returns to/.test(lower) && /average velocity/.test(lower)) {
    return {
      formula: "v_avg = Δx / Δt",
      steps: [
        "A full lap ends at the starting point, so the net displacement is zero.",
        "Divide the displacement by the elapsed time: v_avg = 0 / Δt.",
        `The average velocity is ${answer}.`,
      ],
    };
  }
  if (/vector|scalar/.test(lower) && question.t === "m") {
    return {
      formula: "Vector = magnitude + direction",
      steps: [
        "Check whether the question requires direction as well as magnitude.",
        "A vector has both; a scalar has magnitude only.",
        `Choose the option that matches: ${answer}.`,
      ],
    };
  }
  if (/dropped from rest.*same height|different mass.*dropped|launched horizontally.*dropped/.test(lower)) {
    return {
      formula: "y = ½gt²  ⇒  t = √(2h / g)",
      steps: [
        "Use the vertical motion; horizontal speed and mass do not affect fall time.",
        "Set the vertical displacement equal to the drop height and solve t = √(2h / g).",
        `The result is ${answer}.`,
      ],
    };
  }
  if (/thrown straight up.*top of its path|at the top of its path/.test(lower)) {
    return {
      formula: "v_top = 0,  a = g downward",
      steps: [
        "At the highest point, the object's instantaneous vertical velocity is zero.",
        "Gravity still acts, so its acceleration remains downward with magnitude g.",
        `Select the statement with both conditions: ${answer}.`,
      ],
    };
  }
  if (/river|boat|current|stream|upstream|downstream|crosswind|airspeed|airplane|wind/.test(lower)) {
    return {
      formula: "v_ground = v_rel + v_medium  (resolve into x and y components)",
      steps: [
        "Choose perpendicular axes aligned with the crossing and the current or wind.",
        "Resolve each velocity into components, then add components along each axis.",
        `Use the resultant components to find the requested speed or direction: ${answer}.`,
      ],
    };
  }
  if (/projectile|launched|rolls off|cliff|horizontal.*range|45°|60°|37°/.test(lower)) {
    return {
      formula: "x = v₀x t,   y = v₀y t − ½gt²",
      steps: [
        "Resolve the initial velocity into horizontal and vertical components.",
        "Use vertical motion to determine the flight time.",
        `Use horizontal motion (x = v₀x t) or the relevant component to find ${answer}.`,
      ],
    };
  }
  if (/u-turn|right angle|east.*north|north.*east|changes.*from \+|turns/.test(lower) && /average (velocity|acceleration)/.test(lower)) {
    return {
      formula: "v_avg = Δr / Δt,   a_avg = Δv / Δt",
      steps: [
        "Represent the initial and final vectors with components and consistent signs.",
        "Subtract initial from final to find the displacement or change in velocity.",
        `Divide by the total time to find ${answer}.`,
      ],
    };
  }
  if (/incline|ramp|wedge/.test(lower)) {
    return {
      formula: "F_∥ = mg sin θ,   F_N = mg cos θ,   a = ΣF / m",
      steps: [
        "Choose axes parallel and perpendicular to the incline.",
        "Resolve weight into mg sin θ along the slope and mg cos θ into the surface.",
        `Apply ΣF = ma along the slope, including other forces, to find ${answer}.`,
      ],
    };
  }
  if (/atwood|pulley|two blocks|three blocks|connected/.test(lower)) {
    return {
      formula: "a_sys = ΣF_ext / m_sys,   T from single-block FBD",
      steps: [
        "Treat the connected objects as one system to find the acceleration.",
        "Isolate one object and draw its free-body diagram.",
        `Apply ΣF = ma to that object to find ${answer}.`,
      ],
    };
  }
  if (/elevator|scale/.test(lower)) {
    return {
      formula: "F_N − mg = ma  ⇒  F_N = m(g + a)",
      steps: [
        "Choose upward as positive and identify the elevator's acceleration.",
        "Write the vertical force equation: F_N − mg = ma.",
        `Solve for the normal force (the scale reading): ${answer}.`,
      ],
    };
  }
  if (/friction|μ|mu/.test(lower)) {
    return {
      formula: "f_k = μ_k F_N,   f_s,max = μ_s F_N,   ΣF = ma",
      steps: [
        "Determine the normal force from the forces perpendicular to the surface.",
        "Calculate friction using f = μF_N and point it opposite the motion or its tendency.",
        `Apply Newton's second law or work–energy to find ${answer}.`,
      ],
    };
  }
  if (/spring|hooke|compress|stretch/.test(lower)) {
    return {
      formula: "F_s = k|Δx|,   U_s = ½k(Δx)²,   T_s = 2π√(m / k)",
      steps: [
        "Identify whether the question asks about spring force, stored energy, or period.",
        "Select the matching relation and substitute the given quantities.",
        `Rearrange and solve for ${answer}.`,
      ],
    };
  }
  if (/pendulum/.test(lower)) {
    return {
      formula: "T_p = 2π√(ℓ / g),   f = 1 / T",
      steps: [
        "Identify whether the question asks about period, frequency, or speed.",
        "Use the pendulum period relation or conservation of mechanical energy, as appropriate.",
        `Substitute the given values and solve for ${answer}.`,
      ],
    };
  }
  if (/power|watt|kwh/.test(lower)) {
    return {
      formula: "P = W / Δt = ΔE / Δt = Fv cos θ",
      steps: [
        "Find the work done or energy transferred, using the given forces and motion.",
        "Divide the energy transfer by elapsed time, or use P = Fv cos θ.",
        `The power is ${answer}.`,
      ],
    };
  }
  if (/collide|collision|stick|recoil|explosion|impulse|skater|ballistic/.test(lower)) {
    return {
      formula: "Σp_i = Σp_f  (m₁v₁ + m₂v₂),   J = F_avg Δt = Δp",
      steps: [
        "Choose a positive direction and assign signs to each object's velocity.",
        "Apply momentum conservation, or relate impulse to the change in momentum.",
        `Solve for the requested quantity: ${answer}.`,
      ],
    };
  }
  if (/torque|angular|inertia|disk|rod|rolling|turntable|rpm|centripetal|loop|curve/.test(lower)) {
    return {
      formula: "τ = rF sin θ = Iα,   L = Iω,   a_c = v² / r",
      steps: [
        "Identify whether the situation involves torque, angular momentum, or circular motion.",
        "Choose the matching rotational or centripetal relation and substitute known values.",
        `Solve for the requested quantity: ${answer}.`,
      ],
    };
  }
  if (/resistor|circuit|ohm|parallel|series|voltage|current|bulb|battery|capacitor/.test(lower)) {
    return {
      formula: "V = IR,   P = IV = I²R = V²/R,   R_s = ΣR,   1/R_p = Σ(1/R)",
      steps: [
        "Combine series and parallel resistors to find equivalent resistance.",
        "Use V = IR to find the current or voltage in the relevant part of the circuit.",
        `Use the power relation if needed, then report ${answer}.`,
      ],
    };
  }
  if (/buoyant|float|pressure|fluid|bernoulli|pipe|hydraulic|venturi|density|mercury/.test(lower)) {
    return {
      formula: "P = P₀ + ρgh,   F_b = ρVg,   A₁v₁ = A₂v₂,   P + ρgy + ½ρv² = const",
      steps: [
        "Identify whether the question concerns pressure, buoyancy, or moving fluid.",
        "Choose the corresponding hydrostatic, buoyancy, continuity, or Bernoulli relation.",
        `Substitute the known values and solve for ${answer}.`,
      ],
    };
  }
  if (/harmonic|string|pipe|wavelength|frequency|beat|sound|wave/.test(lower)) {
    return {
      formula: "v = fλ,   f_n = nv / (2L)  (or nv / 4L for closed pipe)",
      steps: [
        "Identify the known wave quantities and the quantity being asked for.",
        "Use v = fλ or the standing-wave harmonic relation that fits the setup.",
        `Rearrange and solve for ${answer}.`,
      ],
    };
  }
  if (/charge|coulomb|electric field|sphere|point charge/.test(lower)) {
    return {
      formula: "F = k|q₁q₂| / r²,   E = k|q| / r² = F / q",
      steps: [
        "Choose Coulomb's law for force or the electric-field relation, as asked.",
        "If there are multiple charges, add their contributions with signs and directions.",
        `Substitute the values and solve for ${answer}.`,
      ],
    };
  }

  // 2. Clean unit/topic fallback
  const unit = topic.split("-")[0];
  const fallbacks = {
    K: ["v = v₀ + at,   Δx = v₀t + ½at²,   v² = v₀² + 2aΔx", "List knowns (v₀, v, a, Δx, t), pick the kinematic equation missing the unneeded variable, and solve"],
    F: ["ΣF = ma,   F_g = mg,   f ≤ μF_N", "Draw a free-body diagram, sum forces along each axis, and solve ΣF = ma"],
    E: ["W = Fd cos θ = ΔE,   K = ½mv²,   U_g = mgy,   U_s = ½kx²", "Track initial and final mechanical energy (accounting for any work by friction) and solve"],
    P: ["p = mv,   J = FΔt = Δp,   Σp_i = Σp_f", "Keep consistent signs for direction and apply impulse–momentum or conservation of momentum"],
    R: ["τ = rF sin θ = Iα,   K_rot = ½Iω²,   L = Iω,   F_c = mv²/r", "Apply rotational kinematics, torque/angular momentum, or centripetal force"],
    L: ["K_rot = ½Iω²,   L = Iω,   I₁ω₁ = I₂ω₂", "Apply rolling conditions (v = ωr) and conservation of energy or angular momentum"],
    O: ["T_s = 2π√(m/k),   T_p = 2π√(ℓ/g),   ω = 2πf,   v_max = Aω", "Use the SHM period/frequency or energy relation (½kA² = ½mv² + ½kx²)"],
    W: ["P = P₀ + ρgh,   F_b = ρVg,   A₁v₁ = A₂v₂,   P + ρgy + ½ρv² = const", "Match the fluid pressure, buoyancy, continuity, or Bernoulli relation to the given quantities and solve"],
    T: ["y = a·f(b(x − h)) + k  →  (x/b + h, ay + k)", "Apply reflections/stretches before translations or compose functions step by step"],
    Q: ["P(a) = remainder,   x = h (hole vs VA)", "Factor polynomials/rationals completely and check domain or extraneous roots"],
    X: ["bᵘ = bᵛ ⇒ u = v,   log_b(MN) = log_b M + log_b N", "Match bases or condense logarithms while ensuring arguments remain positive"],
    G: ["a = rθ,   y = a sin(b(x − c)) + d,   CAST", "Use reference angles, quadrant signs, and period 2π/|b| to solve"],
    I: ["sin²θ + cos²θ = 1,   sin(2θ) = 2sinθcosθ,   cos(2θ) = cos²θ − sin²θ", "Simplify or rewrite into a single trig ratio and check NPVs"],
    C: ["ₙP_r,   ₙC_r,   t_{k+1} = ₙC_k a^{n−k} bᵏ,   S_∞ = a/(1 − r)", "Apply counting principles, binomial expansion, or geometric series formulas"],
  };
  const fallback = fallbacks[unit];
  if (!fallback) {
    return {
      formula: "Choose a relation that connects the known quantities to the target variable",
      steps: [
        "Write down the known values with their units, then identify the quantity the question asks for.",
        "Choose a relation that includes the target and the known values. Rearrange it so the target is alone.",
        `Substitute the values with units, calculate, and check that the result has the right units: ${answer}.`,
      ],
    };
  }
  const [formula, method] = fallback;
  return {
    formula,
    steps: [
      "Identify the known quantities and the requested variable.",
      `${method}.`,
      `Rearrange as needed, substitute the values with units, and check the result: ${answer}.`,
    ],
  };
}
