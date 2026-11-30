// Concise, uncluttered step-by-step physics process generator for answer review.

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
