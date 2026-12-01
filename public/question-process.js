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
    formulas: ["ΣF = ma", "F_g = mg", "F_N − mg = ma (vertical)", "F_AB = −F_BA", "|F_s| = k|Δx|"],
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
    formulas: ["F_g = G m₁m₂ / r²", "g = GM / r²", "a_c = v² / r", "ΣF_c = mv² / r"],
  },
  "E-work": {
    label: "Work & Power",
    constants: "g ≈ 10 m/s²",
    formulas: ["W = F∥d = Fd cos θ", "W_net = ΔK", "P = W / Δt = ΔE / Δt", "P = Fv cos θ"],
  },
  "E-energy": {
    label: "Energy Stores, Transfers & Conservation",
    constants: "1 J = 1 kg·m²/s²",
    formulas: ["K = ½mv²", "W_net = ΔK = K_f − K_i", "v = √(2K / m)", "ΔU_g = mgΔy", "U_s = ½k(Δx)²", "K_i + U_i + W_nc = K_f + U_f", "W_f = −f_k d"],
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
    formulas: ["I = Σmᵢrᵢ²", "Στ = Iα", "K_rot = ½Iω²"],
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
    formulas: ["W = τΔθ", "K_rot = ½Iω²", "W_net = ΔK_rot", "P = τω"],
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
    O: ["T_s = 2π√(m/k),   T_p = 2π√(ℓ/g),   ω = 2πf,   v_max = Aω", "Use the SHM period/frequency or energy relation (½kA² = ½mv² + ½kx²)"],
    C: ["V = IR,   P = IV = V²/R,   R_series = ΣR,   1/R_parallel = Σ(1/R)", "Simplify the resistor network, find total current via Ohm's law, and solve"],
    W: ["v = fλ,   P = P₀ + ρgh,   F_b = ρVg,   A₁v₁ = A₂v₂", "Match the wave or fluid relation to the given quantities and solve"],
    S: ["F = k|q₁q₂|/r²,   E = k|q|/r² = F/q", "Apply Coulomb's law or electric field superposition and solve"],
  };
  const [formula, method] = fallbacks[unit] || ["Identify knowns → select AP Physics 1 relation → substitute & check units", "Isolate the target variable and substitute the given values"];
  return {
    formula,
    steps: [
      "Identify the known quantities and the requested variable.",
      `Select and rearrange the relevant relation: ${formula}.`,
      `${method}, then check units and report ${answer}.`,
    ],
  };
}
