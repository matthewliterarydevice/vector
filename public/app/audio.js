import { playCorrectAnswerSound } from "../cosmetics-fx.js";
import { getQuestionTickIntervalMs } from "../../question-tick-schedule.js";
import { playSfx } from "../sfx.js";

export function readVolumePreference(key, fallback) {
  try {
    const stored = localStorage.getItem(key);
    if (stored === null) return fallback;
    const value = Number(stored);
    return Number.isFinite(value) ? Math.max(0, Math.min(100, value)) / 100 : fallback;
  } catch {
    return fallback;
  }
}

export function createAppAudio({ $, getTickState }) {
  let audioContext = null;
  let audioMasterGain = null;
  let effectsAudioGain = null;
  let tickAudioGain = null;
  let questionTickTimer = null;
  let questionTickAt = null;
  let soundEnabled = true;
  let effectsVolume = readVolumePreference("vector_effects_volume", 0.8);
  let tickVolume = readVolumePreference("vector_tick_volume", 0.55);
  try { soundEnabled = localStorage.getItem("vector_sound") !== "off"; } catch {}

  function updateSoundToggle() {
    const label = soundEnabled ? "Mute sound" : "Unmute sound";
    $("soundToggle").setAttribute("aria-label", label);
    $("soundToggle").title = label;
    $("soundToggle").setAttribute("aria-pressed", String(soundEnabled));
  }

  function applyAudioVolumes() {
    if (!audioContext || !audioMasterGain) return;
    const now = audioContext.currentTime;
    audioMasterGain.gain.setTargetAtTime(soundEnabled ? 1 : 0, now, 0.02);
    effectsAudioGain.gain.setTargetAtTime(effectsVolume, now, 0.02);
    tickAudioGain.gain.setTargetAtTime(tickVolume, now, 0.02);
  }

  function ensureAudioContext() {
    const AudioContextType = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextType) return false;
    audioContext ||= new AudioContextType();
    if (!audioMasterGain) {
      audioMasterGain = audioContext.createGain();
      effectsAudioGain = audioContext.createGain();
      tickAudioGain = audioContext.createGain();
      effectsAudioGain.connect(audioMasterGain);
      tickAudioGain.connect(audioMasterGain);
      audioMasterGain.connect(audioContext.destination);
    }
    applyAudioVolumes();
    if (audioContext.state === "suspended") audioContext.resume();
    return true;
  }

  function clearQuestionTicks() {
    clearTimeout(questionTickTimer);
    questionTickTimer = null;
    questionTickAt = null;
  }

  function scheduleQuestionTick() {
    clearTimeout(questionTickTimer);
    questionTickTimer = null;
    const { mine, deadlineAt, graceEndsAt } = getTickState();
    if (mine !== null || deadlineAt === null || document.visibilityState !== "visible") return;

    const now = performance.now();
    const deadline = graceEndsAt ?? deadlineAt;
    const remaining = deadline - now;
    if (remaining <= 0) {
      clearQuestionTicks();
      return;
    }

    if (questionTickAt === null) {
      questionTickAt = now + getQuestionTickIntervalMs(remaining);
    }
    const scheduledAt = questionTickAt;
    questionTickTimer = setTimeout(() => {
      questionTickTimer = null;
      const tickNow = performance.now();
      const state = getTickState();
      const currentDeadline = state.graceEndsAt ?? state.deadlineAt;
      const tickRemaining = currentDeadline === null ? 0 : currentDeadline - tickNow;
      if (state.mine !== null || tickRemaining <= 0 || document.visibilityState !== "visible") {
        clearQuestionTicks();
        return;
      }

      playSound(state.graceEndsAt !== null || tickRemaining <= 8_000 ? "tickUrgent" : "tick");
      const nextInterval = getQuestionTickIntervalMs(tickRemaining);
      const nextAt = scheduledAt + nextInterval;
      questionTickAt = nextAt > tickNow ? nextAt : tickNow + nextInterval;
      scheduleQuestionTick();
    }, Math.max(0, scheduledAt - now));
  }

  function restartQuestionTickSchedule() {
    clearQuestionTicks();
    scheduleQuestionTick();
  }

  function playSound(kind, options = {}) {
    if (!soundEnabled || !audioContext) return;
    const output = kind === "tick" || kind === "tickUrgent"
      ? tickAudioGain || audioContext.destination
      : effectsAudioGain || audioContext.destination;
    playSfx(audioContext, kind, output, options);
  }

  function playAnswerSound(soundId, isOpponent = false) {
    if (!soundEnabled || !audioContext) return;
    playCorrectAnswerSound(audioContext, soundId, isOpponent, effectsAudioGain);
  }

  function playRubyGemTick(stepIndex = 0, isFinal = false) {
    if (!soundEnabled || !audioContext) return;
    if (audioContext.state === "suspended") void audioContext.resume().catch(() => {});
    const now = audioContext.currentTime;
    const scale = [1046.5, 1174.66, 1318.51, 1567.98, 1760.0, 1975.53, 2093.0, 2349.32];
    const baseFreq = scale[Math.min(stepIndex, scale.length - 1)];

    const osc = audioContext.createOscillator();
    const overtone = audioContext.createOscillator();
    const gain = audioContext.createGain();
    osc.type = "triangle";
    osc.frequency.value = baseFreq;
    overtone.type = "sine";
    overtone.frequency.value = baseFreq * 2;

    const peak = isFinal ? 0.036 : 0.024;
    const dur = isFinal ? 0.22 : 0.12;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    const overtoneGain = audioContext.createGain();
    overtoneGain.gain.value = 0.35;
    osc.connect(gain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(effectsAudioGain || audioContext.destination);
    osc.start(now);
    overtone.start(now);
    osc.stop(now + dur + 0.02);
    overtone.stop(now + dur + 0.02);
  }

  function bindAudioEvents() {
    document.addEventListener("pointerdown", () => {
      if (!soundEnabled) return;
      ensureAudioContext();
    });
    document.addEventListener("keydown", () => {
      if (!soundEnabled) return;
      ensureAudioContext();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") scheduleQuestionTick();
      else clearQuestionTicks();
    });
    $("soundToggle").onclick = () => {
      soundEnabled = !soundEnabled;
      try { localStorage.setItem("vector_sound", soundEnabled ? "on" : "off"); } catch {}
      updateSoundToggle();
      if (soundEnabled) ensureAudioContext();
      applyAudioVolumes();
    };
    window.addEventListener("storage", event => {
      if (event.key === "vector_sound") soundEnabled = event.newValue !== "off";
      if (event.key === "vector_effects_volume") {
        effectsVolume = readVolumePreference("vector_effects_volume", 0.8);
      }
      if (event.key === "vector_tick_volume") {
        tickVolume = readVolumePreference("vector_tick_volume", 0.55);
      }
      if (event.key === null || [
        "vector_sound",
        "vector_effects_volume",
        "vector_tick_volume",
      ].includes(event.key)) {
        updateSoundToggle();
        applyAudioVolumes();
      }
    });
  }

  return {
    updateSoundToggle,
    applyAudioVolumes,
    ensureAudioContext,
    clearQuestionTicks,
    scheduleQuestionTick,
    restartQuestionTickSchedule,
    playSound,
    playAnswerSound,
    playRubyGemTick,
    bindAudioEvents,
  };
}
