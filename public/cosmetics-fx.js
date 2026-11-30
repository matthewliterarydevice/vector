import { PROFILE_FRAMES, SHOP_ITEMS } from "../shop-items.js";

const BACKGROUND_CLASSES = SHOP_ITEMS
  .filter(item => item.category === "background")
  .map(item => item.className);

const CARD_CLASSES = SHOP_ITEMS
  .filter(item => item.category === "card")
  .map(item => item.className);

const QUESTION_EFFECT_CLASSES = SHOP_ITEMS
  .filter(item => item.category === "questionEffect")
  .map(item => item.className);

export function setAvatarFrame(element, frameId) {
  if (!element) return;
  element.classList.remove(...PROFILE_FRAMES.map(frame => frame.className));
  const frame = PROFILE_FRAMES.find(candidate => candidate.id === frameId);
  if (frame) element.classList.add(frame.className);
}

export function applyThemeCosmetics(equippedCosmetics = {}) {
  const body = document.body;
  if (!body) return;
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
