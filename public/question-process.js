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
  "K-relative": {
    label: "Relative Motion & Vectors",
    constants: "Resolve into x and y components",
    formulas: ["v_AC = v_AB + v_BC", "v = √(v_x² + v_y²)", "tan θ = v_y / v_x", "v_avg = Δr / Δt", "a_avg = Δv / Δt"],
  },
  "F-newton": {
    label: "Newton's Laws & Forces",
    constants: "g ≈ 10 m/s²",
    formulas: ["ΣF = ma", "F_g = mg", "F_N − mg = ma (vertical)", "F_AB = −F_BA"],
  },
  "F-friction": {
    label: "Friction & Inclines",
    constants: "g ≈ 10 m/s²",
    formulas: ["|f_s| ≤ μ_s|F_N|", "f_k = μ_k F_N", "F_∥ = mg sin θ", "F_N = mg cos θ", "|F_s| = k|Δx|"],
  },
  "F-systems": {
    label: "Connected Systems",
    constants: "g ≈ 10 m/s²",
    formulas: ["a_sys = ΣF_ext / m_sys", "ΣF_i = m_i a (single block)", "Atwood: a = (m₂ − m₁)g / (m₁ + m₂)"],
  },
  "F-gravity": {
    label: "Gravity & Circular Motion",
    constants: "G = 6.67×10⁻¹¹ N·m²/kg²",
    formulas: ["F_g = G m₁m₂ / r²", "g = GM / r²", "a_c = v² / r", "ΣF_c = mv² / r"],
  },
  "E-work": {
    label: "Work & Power",
    constants: "g ≈ 10 m/s²",
    formulas: ["W = F∥d = Fd cos θ", "W_net = ΔK", "P = W / Δt = ΔE / Δt", "P = Fv cos θ"],
  },
  "E-kinetic": {
    label: "Kinetic Energy",
    constants: "1 J = 1 kg·m²/s²",
    formulas: ["K = ½mv²", "W_net = ΔK = K_f − K_i", "v = √(2K / m)"],
  },
  "E-potential": {
    label: "Potential & Spring Energy",
    constants: "g ≈ 10 m/s²",
    formulas: ["ΔU_g = mgΔy", "U_s = ½k(Δx)²", "F_s = k|Δx|"],
  },
  "E-conservation": {
    label: "Energy Conservation & Losses",
    constants: "g ≈ 10 m/s²",
    formulas: ["K_i + U_i + W_nc = K_f + U_f", "K = ½mv²", "U_g = mgy", "U_s = ½kx²", "W_f = −f_k d"],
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
  "R-circular": {
    label: "Circular Motion",
    constants: "g ≈ 10 m/s²",
    formulas: ["a_c = v² / r = ω²r", "ΣF_c = mv² / r", "v = 2πr / T = ωr", "Flat curve: v_max = √(μ_s g r)"],
  },
  "R-angular": {
    label: "Angular Motion & Torque",
    constants: "1 rev = 2π rad",
    formulas: ["ω = ω₀ + αt", "Δθ = ω₀t + ½αt²", "ω² = ω₀² + 2αΔθ", "τ = r⊥F = rF sin θ", "α = Στ / I"],
  },
  "R-inertia": {
    label: "Moment of Inertia",
    constants: "Disk: ½MR² · Hoop: MR² · Rod(end): ⅓ML²",
    formulas: ["I = Σmᵢrᵢ²", "Στ = Iα", "L = Iω", "I₁ω₁ = I₂ω₂", "ΔL = τΔt"],
  },
  "R-rolling": {
    label: "Rolling & Rotational Energy",
    constants: "No slip: v = ωr · a = αr",
    formulas: ["K_rot = ½Iω²", "K_total = ½mv² + ½Iω²", "L = Iω", "v = ωr"],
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
  "C-ohms": {
    label: "Ohm's Law & Resistance",
    constants: "R = ρL / A",
    formulas: ["V = IR", "I = V / R", "R = V / I", "R = ρL / A"],
  },
  "C-networks": {
    label: "Series & Parallel Networks",
    constants: "Series: same I · Parallel: same V",
    formulas: ["R_s = R₁ + R₂ + …", "1/R_p = 1/R₁ + 1/R₂ + …", "V = IR", "V_out = V_in · R₂ / (R₁ + R₂)"],
  },
  "C-power": {
    label: "Electrical Power & Energy",
    constants: "1 kWh = 3.6×10⁶ J",
    formulas: ["P = IV", "P = I²R", "P = V² / R", "E = PΔt"],
  },
  "C-capacitors": {
    label: "Batteries & Capacitors",
    constants: "τ = RC",
    formulas: ["V_term = ε − Ir", "Q = CV", "U_C = ½CV² = ½QV", "q(t) = Q(1 − e^(−t/RC))"],
  },
  "W-wave": {
    label: "Wave Properties & Sound",
    constants: "v_sound ≈ 340 m/s in air",
    formulas: ["v = fλ", "T = 1 / f", "f_beat = |f₁ − f₂|"],
  },
  "W-standing": {
    label: "Standing Waves",
    constants: "v = √(F_T / μ) on a string",
    formulas: ["String / open pipe: f_n = nv / (2L)", "Closed pipe: f_n = nv / (4L) (odd n)", "λ_n = 2L / n"],
  },
  "W-static": {
    label: "Fluid Pressure & Buoyancy",
    constants: "ρ_water = 1000 kg/m³ · g ≈ 10 m/s²",
    formulas: ["ρ = m / V", "P = F / A", "P = P₀ + ρgh", "F_b = ρ_fluid V_sub g", "F₁ / A₁ = F₂ / A₂"],
  },
  "W-flow": {
    label: "Fluid Flow",
    constants: "ρ_water = 1000 kg/m³",
    formulas: ["A₁v₁ = A₂v₂", "P₁ + ρgy₁ + ½ρv₁² = P₂ + ρgy₂ + ½ρv₂²"],
  },
  "S-coulomb": {
    label: "Coulomb's Law",
    constants: "k = 8.99×10⁹ N·m²/C²",
    formulas: ["F = k|q₁q₂| / r²", "F ∝ 1 / r²"],
  },
  "S-field": {
    label: "Electric Fields",
    constants: "k = 8.99×10⁹ N·m²/C²",
    formulas: ["E = k|q| / r²", "F = qE", "a = qE / m"],
  },
  "S-charge": {
    label: "Conductors & Charge Sharing",
    constants: "Identical spheres split total charge equally",
    formulas: ["q_each = (q₁ + q₂) / 2", "F = k|q₁q₂| / r²"],
  },
  "S-superposition": {
    label: "Electric-Force Superposition",
    constants: "k = 8.99×10⁹ N·m²/C²",
    formulas: ["E_net = ΣEᵢ (vector sum)", "F_net = ΣFᵢ (vector sum)", "Null point: |q₁|/r₁² = |q₂|/r₂²"],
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

  // 1. Specific prompt-pattern matches (most accurate first)
  if (/velocity.?time graph.*area|area.*velocity.?time/.test(lower)) {
    return {
      formula: "Δx = ∫ v(t) dt (area under v–t curve)",
      steps: `The area between a velocity–time graph and the time axis equals displacement (${answer}).`,
    };
  }
  if (/slope.*position.?time|position.?time.*slope/.test(lower)) {
    return {
      formula: "v = dx / dt (slope of x–t graph)",
      steps: `The slope of a position–time graph at any instant gives instantaneous velocity (${answer}).`,
    };
  }
  if (/full lap|around a .*circular track|returns to/.test(lower) && /average velocity/.test(lower)) {
    return {
      formula: "v_avg = Δx / Δt",
      steps: `Completing a full loop returns to the starting point, so net displacement Δx = 0 and average velocity is ${answer}.`,
    };
  }
  if (/vector|scalar/.test(lower) && question.t === "m") {
    return {
      formula: "Vector = magnitude + direction",
      steps: `Identify the quantity that requires both magnitude and direction rather than magnitude alone: ${answer}.`,
    };
  }
  if (/dropped from rest.*same height|different mass.*dropped|launched horizontally.*dropped/.test(lower)) {
    return {
      formula: "y = ½gt²  ⇒  t = √(2h / g)",
      steps: `Without air resistance, vertical fall time depends only on height and g (independent of mass and horizontal speed), giving ${answer}.`,
    };
  }
  if (/thrown straight up.*top of its path|at the top of its path/.test(lower)) {
    return {
      formula: "v_top = 0,  a = g downward",
      steps: `At the highest point, instantaneous velocity is momentarily zero while gravity still accelerates the object downward at g (${answer}).`,
    };
  }
  if (/river|boat|current|stream|upstream|downstream|crosswind|airspeed|airplane|wind/.test(lower)) {
    return {
      formula: "v_ground = v_rel + v_medium  (resolve into x and y components)",
      steps: `Break each velocity into perpendicular components (across vs. along the current/wind), combine like components, then use Pythagoras or tan θ = v_y / v_x to get ${answer}.`,
    };
  }
  if (/projectile|launched|rolls off|cliff|horizontal.*range|45°|60°|37°/.test(lower)) {
    return {
      formula: "x = v₀x t,   y = v₀y t − ½gt²",
      steps: `Split initial velocity into horizontal (v₀ cos θ) and vertical (v₀ sin θ) components. Find flight time from vertical motion, then solve for the requested quantity: ${answer}.`,
    };
  }
  if (/u-turn|right angle|east.*north|north.*east|changes.*from \+|turns/.test(lower) && /average (velocity|acceleration)/.test(lower)) {
    return {
      formula: "v_avg = Δr / Δt,   a_avg = Δv / Δt",
      steps: `Treat displacement Δr and velocity change Δv as vectors (keep signs or use x/y components), then divide by total time Δt to get ${answer}.`,
    };
  }
  if (/incline|ramp|wedge/.test(lower)) {
    return {
      formula: "F_∥ = mg sin θ,   F_N = mg cos θ,   a = ΣF / m",
      steps: `Resolve weight mg parallel (mg sin θ) and perpendicular (mg cos θ) to the incline, include friction or applied forces along the slope, and solve to get ${answer}.`,
    };
  }
  if (/atwood|pulley|two blocks|three blocks|connected/.test(lower)) {
    return {
      formula: "a_sys = ΣF_ext / m_sys,   T from single-block FBD",
      steps: `Find system acceleration using net external force divided by total mass, then isolate one block with ΣF = ma to solve for ${answer}.`,
    };
  }
  if (/elevator|scale/.test(lower)) {
    return {
      formula: "F_N − mg = ma  ⇒  F_N = m(g + a)",
      steps: `Set up ΣF = ma vertically (upward positive). Constant velocity means a = 0 (F_N = mg); accelerating shifts apparent weight to ${answer}.`,
    };
  }
  if (/friction|μ|mu/.test(lower)) {
    return {
      formula: "f_k = μ_k F_N,   f_s,max = μ_s F_N,   ΣF = ma",
      steps: `Determine normal force F_N, compute friction f = μF_N opposing motion, and apply Newton's 2nd law (or work–energy) to find ${answer}.`,
    };
  }
  if (/spring|hooke|compress|stretch/.test(lower)) {
    return {
      formula: "F_s = k|Δx|,   U_s = ½k(Δx)²,   T_s = 2π√(m / k)",
      steps: `Match the spring force, elastic potential energy ½kΔx², or SHM period 2π√(m/k) to the given values and solve for ${answer}.`,
    };
  }
  if (/pendulum/.test(lower)) {
    return {
      formula: "T_p = 2π√(ℓ / g),   f = 1 / T",
      steps: `Use the simple pendulum period relation T = 2π√(ℓ/g) (independent of bob mass) or energy conservation mgΔh = ½mv² to get ${answer}.`,
    };
  }
  if (/power|watt|kwh/.test(lower)) {
    return {
      formula: "P = W / Δt = ΔE / Δt = Fv cos θ",
      steps: `Compute total work or energy transferred (e.g., mgh or ½mv²), then divide by time Δt (or multiply F·v) to obtain ${answer}.`,
    };
  }
  if (/collide|collision|stick|recoil|explosion|impulse|skater|ballistic/.test(lower)) {
    return {
      formula: "Σp_i = Σp_f  (m₁v₁ + m₂v₂),   J = F_avg Δt = Δp",
      steps: `Conserve total momentum (with signs for direction) across the interaction, or set impulse FΔt = mΔv, yielding ${answer}.`,
    };
  }
  if (/torque|angular|inertia|disk|rod|rolling|turntable|rpm|centripetal|loop|curve/.test(lower)) {
    return {
      formula: "τ = rF sin θ = Iα,   L = Iω,   a_c = v² / r",
      steps: `Identify whether the problem uses rotational dynamics (τ = Iα), angular momentum conservation (I₁ω₁ = I₂ω₂), or centripetal force (mv²/r) to get ${answer}.`,
    };
  }
  if (/resistor|circuit|ohm|parallel|series|voltage|current|bulb|battery|capacitor/.test(lower)) {
    return {
      formula: "V = IR,   P = IV = I²R = V²/R,   R_s = ΣR,   1/R_p = Σ(1/R)",
      steps: `Reduce series/parallel resistors to equivalent resistance R_eq, apply Ohm's law V = IR (and P = IV if needed) to solve for ${answer}.`,
    };
  }
  if (/buoyant|float|pressure|fluid|bernoulli|pipe|hydraulic|venturi|density|mercury/.test(lower)) {
    return {
      formula: "P = P₀ + ρgh,   F_b = ρVg,   A₁v₁ = A₂v₂,   P + ρgy + ½ρv² = const",
      steps: `Apply hydrostatic pressure, Archimedes' buoyancy (F_b = ρ_fluid V_sub g), continuity (A₁v₁ = A₂v₂), or Bernoulli's equation to find ${answer}.`,
    };
  }
  if (/harmonic|string|pipe|wavelength|frequency|beat|sound|wave/.test(lower)) {
    return {
      formula: "v = fλ,   f_n = nv / (2L)  (or nv / 4L for closed pipe)",
      steps: `Relate wave speed, frequency, and wavelength (v = fλ) or standing-wave harmonics to solve for ${answer}.`,
    };
  }
  if (/charge|coulomb|electric field|sphere|point charge/.test(lower)) {
    return {
      formula: "F = k|q₁q₂| / r²,   E = k|q| / r² = F / q",
      steps: `Apply Coulomb's law or electric field E = kq/r² (using superposition with signs/directions if multiple charges) to find ${answer}.`,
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
    O: ["T_s = 2π√(m/k),   T_p = 2π√(ℓ/g),   ω = 2πf,   v_max = Aω", "Use the SHM period/frequency or energy relation (½kA² = ½mv² + ½kx²)"],
    C: ["V = IR,   P = IV = V²/R,   R_series = ΣR,   1/R_parallel = Σ(1/R)", "Simplify the resistor network, find total current via Ohm's law, and solve"],
    W: ["v = fλ,   P = P₀ + ρgh,   F_b = ρVg,   A₁v₁ = A₂v₂", "Match the wave or fluid relation to the given quantities and solve"],
    S: ["F = k|q₁q₂|/r²,   E = k|q|/r² = F/q", "Apply Coulomb's law or electric field superposition and solve"],
  };
  const [formula, method] = fallbacks[unit] || ["Identify knowns → select AP Physics 1 relation → substitute & check units", "Isolate the target variable and substitute the given values"];
  return {
    formula,
    steps: `${method} to get ${answer}.`,
  };
}
