import { PROFILE_BADGES, PROFILE_FRAMES, SHOP_ITEMS } from "../shop-items.js";

const BACKGROUND_CLASSES = SHOP_ITEMS
  .filter(item => item.category === "background")
  .map(item => item.className);

const CARD_CLASSES = SHOP_ITEMS
  .filter(item => item.category === "card")
  .map(item => item.className);

const QUESTION_EFFECT_CLASSES = SHOP_ITEMS
  .filter(item => item.category === "questionEffect")
  .map(item => item.className);

const BANNER_CLASSES = SHOP_ITEMS
  .filter(item => item.category === "banner")
  .map(item => item.className);

export function setAvatarFrame(element, frameId) {
  if (!element) return;
  element.classList.remove(...PROFILE_FRAMES.map(frame => frame.className));
  const frame = PROFILE_FRAMES.find(candidate => candidate.id === frameId);
  if (frame) element.classList.add(frame.className);
}

export function setPlayerBanner(element, bannerId) {
  if (!element) return;
  element.classList.remove("player-banner", ...BANNER_CLASSES);
  const banner = SHOP_ITEMS.find(candidate => candidate.category === "banner" && candidate.id === bannerId);
  if (banner) element.classList.add("player-banner", banner.className);
}

export function renderProfileBadges(containerEl, badgeIds = [], { compact = false } = {}) {
  if (!containerEl) return;
  containerEl.replaceChildren();
  const badges = (Array.isArray(badgeIds) ? badgeIds : [])
    .map(id => PROFILE_BADGES.find(candidate => candidate.id === id))
    .filter(Boolean);
  containerEl.hidden = badges.length === 0;
  for (const badge of badges) {
    const pill = document.createElement("span");
    pill.className = `profile-badge ${badge.className}${compact ? " is-compact" : ""}`;
    pill.title = `${badge.name} — ${badge.description}`;
    const icon = document.createElement("span");
    icon.className = "profile-badge-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = badge.icon;
    const label = document.createElement("span");
    label.textContent = badge.name;
    pill.append(icon, label);
    containerEl.append(pill);
  }
}

const FLOATING_EQUATIONS = [
  "vₓ = vₓ₀ + aₓt",
  "x = x₀ + vₓ₀t + ½aₓt²",
  "vₓ² = vₓ₀² + 2aₓ(x − x₀)",
  "a = Δv / Δt",
  "a_sys = ΣF / m_sys",
  "F_g = mg",
  "|F_f| ≤ μ|F_N|",
  "|F_s| = k|Δx|",
  "F_g = G m₁m₂ / r²",
  "a_c = v² / r",
  "K = ½mv²",
  "ΔE = W = F∥d = Fd cos θ",
  "ΔU_g = mgΔy",
  "U_s = ½k(Δx)²",
  "P = ΔE / Δt = Fv cos θ",
  "p = mv",
  "J = F_avg Δt = Δp",
  "x_cm = Σmᵢxᵢ / Σmᵢ",
  "ω = ω₀ + αt",
  "θ = θ₀ + ω₀t + ½αt²",
  "ω² = ω₀² + 2α(θ − θ₀)",
  "τ = r⊥F = rF sin θ",
  "α_sys = Στ / I_sys",
  "K_rot = ½Iω²",
  "L = Iω · ΔL = τΔt",
  "T_s = 2π√(m / k)",
  "T_p = 2π√(ℓ / g)",
  "T = 1 / f · x = A cos(2πft)",
  "ρ = m / V · P = F / A",
  "P = P₀ + ρgh",
  "F_b = ρVg",
  "A₁v₁ = A₂v₂ · P + ρgy + ½ρv² = const",
];

function ensureFloatingEquations() {
  if (!document.body || document.querySelector(".math-floats")) return;
  const wrap = document.createElement("div");
  wrap.className = "math-floats";
  wrap.setAttribute("aria-hidden", "true");
  for (const eq of FLOATING_EQUATIONS) {
    const span = document.createElement("span");
    span.textContent = eq;
    wrap.append(span);
  }
  document.body.prepend(wrap);
}

export function applyThemeCosmetics(equippedCosmetics = {}) {
  const body = document.body;
  if (!body) return;
  ensureFloatingEquations();
  body.classList.remove(...BACKGROUND_CLASSES, ...CARD_CLASSES);
  const bg = SHOP_ITEMS.find(item => item.category === "background" && item.id === equippedCosmetics?.background);
  if (bg) body.classList.add(bg.className);
  const card = SHOP_ITEMS.find(item => item.category === "card" && item.id === equippedCosmetics?.card);
  if (card) body.classList.add(card.className);
}

export function playCorrectAnswerSound(audioContext, soundId, isOpponent = false) {
  if (!audioContext) return;
  if (audioContext.state === "suspended") {
    void audioContext.resume().catch(() => {});
  }
  const now = audioContext.currentTime;
  const vol = isOpponent ? 0.065 : 0.12;

  if (soundId === "sound-chime") {
    const notes = [1046.5, 1318.5, 1567.98, 2093.0];
    notes.forEach((freq, idx) => {
      const onset = now + idx * 0.055;
      const osc = audioContext.createOscillator();
      const harmonic = audioContext.createOscillator();
      const gain = audioContext.createGain();
      osc.type = "triangle";
      osc.frequency.value = freq;
      harmonic.type = "sine";
      harmonic.frequency.value = freq * 2;
      gain.gain.setValueAtTime(0.0001, onset);
      gain.gain.exponentialRampToValueAtTime(vol, onset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, onset + 0.34);
      osc.connect(gain);
      harmonic.connect(gain);
      gain.connect(audioContext.destination);
      osc.start(onset);
      harmonic.start(onset);
      osc.stop(onset + 0.36);
      harmonic.stop(onset + 0.36);
    });
    return;
  }

  if (soundId === "sound-arcade") {
    const notes = [987.77, 1318.51, 1661.22, 1975.53];
    notes.forEach((freq, idx) => {
      const onset = now + idx * 0.052;
      const osc = audioContext.createOscillator();
      const gain = audioContext.createGain();
      osc.type = "square";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, onset);
      gain.gain.exponentialRampToValueAtTime(vol * 0.65, onset + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, onset + 0.095);
      osc.connect(gain);
      gain.connect(audioContext.destination);
      osc.start(onset);
      osc.stop(onset + 0.11);
    });
    return;
  }

  if (soundId === "sound-laser") {
    const sweep = audioContext.createOscillator();
    const sweepGain = audioContext.createGain();
    sweep.type = "sawtooth";
    sweep.frequency.setValueAtTime(420, now);
    sweep.frequency.exponentialRampToValueAtTime(1760, now + 0.16);
    sweepGain.gain.setValueAtTime(0.0001, now);
    sweepGain.gain.exponentialRampToValueAtTime(vol * 0.55, now + 0.02);
    sweepGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
    sweep.connect(sweepGain);
    sweepGain.connect(audioContext.destination);
    sweep.start(now);
    sweep.stop(now + 0.2);

    [1174.66, 1760].forEach((freq, idx) => {
      const onset = now + 0.12 + idx * 0.05;
      const osc = audioContext.createOscillator();
      const gain = audioContext.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, onset);
      gain.gain.exponentialRampToValueAtTime(vol, onset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, onset + 0.24);
      osc.connect(gain);
      gain.connect(audioContext.destination);
      osc.start(onset);
      osc.stop(onset + 0.26);
    });
    return;
  }

  // Default chime
  const tones = isOpponent ? [587, 784] : [740, 988];
  tones.forEach((frequency, index) => {
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const onset = now + index * 0.1;
    osc.type = "sine";
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, onset);
    gain.gain.exponentialRampToValueAtTime(vol, onset + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, onset + 0.16);
    osc.connect(gain);
    gain.connect(audioContext.destination);
    osc.start(onset);
    osc.stop(onset + 0.21);
  });
}

export function triggerQuestionEffect(cardEl, effectId, trigger = "question") {
  if (!cardEl) return;
  cardEl.classList.remove(...QUESTION_EFFECT_CLASSES, "q-effect-active", "q-effect-hit");
  const item = SHOP_ITEMS.find(candidate => candidate.category === "questionEffect" && candidate.id === effectId);
  if (!item) return;

  cardEl.classList.add(item.className);
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  void cardEl.offsetWidth;
  cardEl.classList.add(trigger === "correct" ? "q-effect-hit" : "q-effect-active");

  if (effectId === "effect-spark" && (trigger === "correct" || trigger === "preview")) {
    const burst = document.createElement("div");
    burst.className = "q-spark-burst";
    burst.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 12; i++) {
      const spark = document.createElement("span");
      const angle = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.25;
      const distance = 36 + Math.random() * 44;
      spark.style.setProperty("--sx", `${Math.cos(angle) * distance}px`);
      spark.style.setProperty("--sy", `${Math.sin(angle) * distance}px`);
      spark.style.setProperty("--sd", `${Math.random() * 0.08}s`);
      burst.append(spark);
    }
    cardEl.append(burst);
    setTimeout(() => burst.remove(), 750);
  }
}

export function triggerWinAnimation(containerEl, animationId) {
  if (!containerEl) return;
  containerEl.querySelectorAll(".win-fx-layer").forEach(node => node.remove());
  const item = SHOP_ITEMS.find(candidate => candidate.category === "winAnimation" && candidate.id === animationId);
  if (!item) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const layer = document.createElement("div");
  layer.className = `win-fx-layer ${item.className}`;
  layer.setAttribute("aria-hidden", "true");

  if (animationId === "win-confetti") {
    const colors = ["#4f46e5", "#10b981", "#f59e0b", "#ec4899", "#06b6d4", "#ef4444"];
    const count = reducedMotion ? 12 : 34;
    for (let i = 0; i < count; i++) {
      const piece = document.createElement("span");
      piece.className = "win-confetti-piece";
      piece.style.left = `${4 + Math.random() * 92}%`;
      piece.style.background = colors[i % colors.length];
      piece.style.setProperty("--drift", `${(Math.random() - 0.5) * 90}px`);
      piece.style.setProperty("--rot", `${Math.round(180 + Math.random() * 540)}deg`);
      piece.style.setProperty("--delay", `${(Math.random() * 0.45).toFixed(2)}s`);
      piece.style.setProperty("--dur", `${(1.3 + Math.random() * 0.9).toFixed(2)}s`);
      layer.append(piece);
    }
  } else if (animationId === "win-fireworks") {
    const bursts = [
      { left: "24%", top: "30%", color: "#f59e0b", delay: "0s" },
      { left: "76%", top: "26%", color: "#06b6d4", delay: "0.22s" },
      { left: "50%", top: "20%", color: "#ec4899", delay: "0.42s" },
    ];
    for (const cfg of bursts) {
      const burst = document.createElement("div");
      burst.className = "win-firework-burst";
      burst.style.left = cfg.left;
      burst.style.top = cfg.top;
      burst.style.setProperty("--fw-color", cfg.color);
      burst.style.setProperty("--fw-delay", cfg.delay);
      const rays = reducedMotion ? 6 : 12;
      for (let i = 0; i < rays; i++) {
        const spark = document.createElement("i");
        spark.style.setProperty("--angle", `${(360 / rays) * i}deg`);
        burst.append(spark);
      }
      layer.append(burst);
    }
  } else if (animationId === "win-crown") {
    const badge = document.createElement("div");
    badge.className = "win-crown-emblem";
    badge.innerHTML = `<svg viewBox="0 0 64 48" width="54" height="40"><path d="M6 38 12 14l13 11L32 8l7 17 13-11 6 24H6Z" fill="url(#crownGrad)" stroke="#b45309" stroke-width="2.5" stroke-linejoin="round"/><defs><linearGradient id="crownGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fef08a"/><stop offset="55%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#d97706"/></linearGradient></defs></svg>`;
    layer.append(badge);
  }

  containerEl.append(layer);
  setTimeout(() => layer.remove(), 2600);
}

export function triggerOpponentEffect(effectId, opponentName = "", containerEl = document.body) {
  if (!containerEl) return;
  const item = SHOP_ITEMS.find(candidate => candidate.category === "opponentEffect" && candidate.id === effectId);
  if (!item) return;

  containerEl.querySelectorAll(".opp-fx-layer").forEach(node => node.remove());
  const isFullscreen = containerEl === document.body;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const layer = document.createElement("div");
  layer.className = `opp-fx-layer ${item.className}${isFullscreen ? " is-fullscreen" : ""}`;
  layer.setAttribute("aria-hidden", "true");

  if (effectId === "opp-shockwave") {
    for (let i = 0; i < (reducedMotion ? 1 : 2); i++) {
      const ring = document.createElement("span");
      ring.className = "opp-shockwave-ring";
      ring.style.setProperty("--ring-delay", `${i * 0.14}s`);
      layer.append(ring);
    }
  } else if (effectId === "opp-lightning") {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "opp-lightning-svg");
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("preserveAspectRatio", "none");
    svg.innerHTML = `
      <polyline class="opp-bolt" points="6,0 13,22 7,44 15,68 8,100" />
      <polyline class="opp-bolt opp-bolt--right" points="94,0 87,24 93,48 85,72 92,100" />
    `;
    layer.append(svg);
  } else if (effectId === "opp-meteor") {
    const count = reducedMotion ? 2 : 5;
    for (let i = 0; i < count; i++) {
      const meteor = document.createElement("span");
      meteor.className = "opp-meteor-streak";
      meteor.style.top = `${8 + i * 18}%`;
      meteor.style.setProperty("--m-delay", `${(i * 0.08).toFixed(2)}s`);
      layer.append(meteor);
    }
  }

  if (isFullscreen && opponentName) {
    const toast = document.createElement("div");
    toast.className = "opp-fx-toast";
    toast.textContent = `${opponentName} answered right!`;
    layer.append(toast);
  }

  containerEl.append(layer);
  setTimeout(() => layer.remove(), 1450);
}

export function getEmoteConfig(emoteId) {
  const item = SHOP_ITEMS.find(candidate => candidate.category === "emote" && candidate.id === emoteId);
  if (item) return item;
  return {
    id: null,
    emoji: "😂",
    buttonLabel: "Laugh at opponent 😂",
    reactionText: "laughed at you 😂",
  };
}

export function triggerEmoteBurst(emoteId, containerEl = document.body) {
  if (!containerEl) return;
  const emote = getEmoteConfig(emoteId);
  const isFullscreen = containerEl === document.body;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const layer = document.createElement("div");
  layer.className = `emote-fx-layer${isFullscreen ? " is-fullscreen" : ""}`;
  layer.setAttribute("aria-hidden", "true");

  const count = reducedMotion ? 2 : isFullscreen ? 9 : 6;
  for (let i = 0; i < count; i++) {
    const icon = document.createElement("span");
    icon.className = "emote-float";
    icon.textContent = emote.emoji;
    icon.style.left = `${14 + Math.random() * 72}%`;
    icon.style.setProperty("--e-delay", `${(i * 0.08).toFixed(2)}s`);
    icon.style.setProperty("--e-drift", `${Math.round((Math.random() - 0.5) * 60)}px`);
    icon.style.setProperty("--e-scale", `${(0.9 + Math.random() * 0.45).toFixed(2)}`);
    layer.append(icon);
  }

  containerEl.append(layer);
  setTimeout(() => layer.remove(), 1800);
}

export function triggerDefeatTaunt(tauntId, winnerName = "", containerEl) {
  if (!containerEl) return;
  containerEl.querySelectorAll(".defeat-fx-layer").forEach(node => node.remove());
  const item = SHOP_ITEMS.find(candidate => candidate.category === "defeatTaunt" && candidate.id === tauntId);
  if (!item) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const layer = document.createElement("div");
  layer.className = `defeat-fx-layer ${item.className}`;
  layer.setAttribute("aria-hidden", "true");

  if (tauntId === "defeat-chalk") {
    const formulas = ["F = ma", "Δx = ½at²", "p = mv", "K = ½mv²", "τ = rF"];
    formulas.forEach((formula, idx) => {
      const span = document.createElement("span");
      span.className = "defeat-chalk-formula";
      span.textContent = formula;
      span.style.left = `${10 + idx * 18}%`;
      span.style.setProperty("--c-delay", `${(idx * 0.14).toFixed(2)}s`);
      layer.append(span);
    });
  } else if (tauntId === "defeat-rain") {
    const drops = reducedMotion ? 8 : 22;
    for (let i = 0; i < drops; i++) {
      const drop = document.createElement("i");
      drop.className = "defeat-rain-drop";
      drop.style.left = `${4 + Math.random() * 92}%`;
      drop.style.setProperty("--r-delay", `${(Math.random() * 0.8).toFixed(2)}s`);
      drop.style.setProperty("--r-dur", `${(0.75 + Math.random() * 0.45).toFixed(2)}s`);
      layer.append(drop);
    }
  } else if (tauntId === "defeat-shatter") {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "defeat-shatter-svg");
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("preserveAspectRatio", "none");
    svg.innerHTML = `
      <path d="M50 50 L12 8 M50 50 L88 14 M50 50 L96 64 M50 50 L62 96 M50 50 L8 78 M32 28 L55 18 L72 34 M28 66 L54 74 L74 60" />
    `;
    layer.append(svg);
  } else if (tauntId === "defeat-skulls") {
    const count = reducedMotion ? 6 : 16;
    for (let i = 0; i < count; i++) {
      const skull = document.createElement("span");
      skull.className = "defeat-skull-emoji";
      skull.textContent = "💀";
      skull.style.left = `${5 + Math.random() * 88}%`;
      skull.style.setProperty("--sk-delay", `${(Math.random() * 0.7).toFixed(2)}s`);
      skull.style.setProperty("--sk-dur", `${(1.1 + Math.random() * 0.7).toFixed(2)}s`);
      skull.style.setProperty("--sk-size", `${Math.round(18 + Math.random() * 14)}px`);
      layer.append(skull);
    }
  } else if (tauntId === "defeat-sonion") {
    const meme = document.createElement("div");
    meme.className = "defeat-sonion-meme";
    meme.innerHTML = `
      <span class="defeat-sonion-top">SONION</span>
      <span class="defeat-sonion-art" aria-hidden="true">🧅😭</span>
    `;
    layer.append(meme);
    const count = reducedMotion ? 4 : 10;
    for (let i = 0; i < count; i++) {
      const onion = document.createElement("span");
      onion.className = "defeat-skull-emoji";
      onion.textContent = "🧅";
      onion.style.left = `${6 + Math.random() * 86}%`;
      onion.style.setProperty("--sk-delay", `${(Math.random() * 0.75).toFixed(2)}s`);
      onion.style.setProperty("--sk-dur", `${(1.2 + Math.random() * 0.7).toFixed(2)}s`);
      onion.style.setProperty("--sk-size", `${Math.round(16 + Math.random() * 12)}px`);
      layer.append(onion);
    }
  }

  const stamp = document.createElement("div");
  stamp.className = "defeat-taunt-stamp";
  stamp.textContent = winnerName ? `${winnerName}: ${item.tagline}` : item.tagline;
  layer.append(stamp);

  containerEl.append(layer);
  setTimeout(() => layer.remove(), 3400);
}
