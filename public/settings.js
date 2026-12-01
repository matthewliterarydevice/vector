import { playCorrectAnswerSound } from "./cosmetics-fx.js";

const $ = id => document.getElementById(id);
const PREFERENCES = {
  sound: "vector_sound",
  effects: "vector_effects_volume",
  ticks: "vector_tick_volume",
};
const DEFAULTS = { sound: true, effects: 80, ticks: 55 };
let soundEnabled = readSoundPreference();
let effectsVolume = readVolumePreference(PREFERENCES.effects, DEFAULTS.effects);
let tickVolume = readVolumePreference(PREFERENCES.ticks, DEFAULTS.ticks);
let audioContext = null;
let masterGain = null;
let effectsGain = null;
let tickGain = null;

function showMessage(message) {
  $("audioPreviewMessage").textContent = message;
}

function readSoundPreference() {
  try {
    return localStorage.getItem(PREFERENCES.sound) !== "off";
  } catch {
    showMessage("Could not read saved audio preferences; defaults are in use.");
    return DEFAULTS.sound;
  }
}

function readVolumePreference(key, fallback) {
  try {
    const stored = localStorage.getItem(key);
    if (stored === null) return fallback;
    const value = Number(stored);
    return Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : fallback;
  } catch {
    showMessage("Could not read saved audio preferences; defaults are in use.");
    return fallback;
  }
}

function savePreference(key, value) {
  try {
    localStorage.setItem(key, value);
    showMessage("Audio settings saved in this browser.");
    return true;
  } catch {
    showMessage("Could not save audio settings in this browser.");
    return false;
  }
}

function updateControls() {
  const soundToggle = $("settingsSoundToggle");
  const label = soundEnabled ? "Mute sound" : "Unmute sound";
  soundToggle.setAttribute("aria-label", label);
  soundToggle.title = label;
  soundToggle.setAttribute("aria-pressed", String(soundEnabled));

  $("effectsVolume").value = String(effectsVolume);
  $("effectsVolumeValue").textContent = `${effectsVolume}%`;
  $("tickVolume").value = String(tickVolume);
  $("tickVolumeValue").textContent = `${tickVolume}%`;
}

function applyAudioVolumes() {
  if (!audioContext || !masterGain) return;
  const now = audioContext.currentTime;
  masterGain.gain.setTargetAtTime(soundEnabled ? 1 : 0, now, 0.02);
  effectsGain.gain.setTargetAtTime(effectsVolume / 100, now, 0.02);
  tickGain.gain.setTargetAtTime(tickVolume / 100, now, 0.02);
}

function ensureAudioContext() {
  const AudioContextType = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextType) return false;
  try {
    audioContext ||= new AudioContextType();
  } catch {
    return false;
  }
  if (!masterGain) {
    masterGain = audioContext.createGain();
    effectsGain = audioContext.createGain();
    tickGain = audioContext.createGain();
    effectsGain.connect(masterGain);
    tickGain.connect(masterGain);
    masterGain.connect(audioContext.destination);
  }
  applyAudioVolumes();
  return true;
}

async function preparePreview() {
  if (!soundEnabled) {
    showMessage("Unmute sound with the speaker button to preview.");
    return false;
  }
  if (!ensureAudioContext()) {
    showMessage("Audio isn't supported in this browser.");
    return false;
  }
  if (audioContext.state === "suspended") {
    try {
      await audioContext.resume();
    } catch {
      showMessage("Audio preview couldn't start. Check your browser's audio permissions.");
      return false;
    }
  }
  showMessage("");
  return true;
}

$("settingsSoundToggle").addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  savePreference(PREFERENCES.sound, soundEnabled ? "on" : "off");
  updateControls();
  applyAudioVolumes();
});

$("effectsVolume").addEventListener("input", event => {
  effectsVolume = Number(event.currentTarget.value);
  $("effectsVolumeValue").textContent = `${effectsVolume}%`;
  savePreference(PREFERENCES.effects, String(effectsVolume));
  applyAudioVolumes();
});

$("tickVolume").addEventListener("input", event => {
  tickVolume = Number(event.currentTarget.value);
  $("tickVolumeValue").textContent = `${tickVolume}%`;
  savePreference(PREFERENCES.ticks, String(tickVolume));
  applyAudioVolumes();
});

$("previewTick").addEventListener("click", async () => {
  if (!await preparePreview()) return;
  const now = audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = "sine";
  oscillator.frequency.value = 1046.5;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.035, now + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
  oscillator.connect(gain);
  gain.connect(tickGain);
  oscillator.start(now);
  oscillator.stop(now + 0.05);
});

$("previewAnswerSound").addEventListener("click", async () => {
  if (!await preparePreview()) return;
  playCorrectAnswerSound(audioContext, null, false, effectsGain);
});

window.addEventListener("storage", event => {
  if (event.key === null || event.key === PREFERENCES.sound) {
    soundEnabled = readSoundPreference();
  }
  if (event.key === null || event.key === PREFERENCES.effects) {
    effectsVolume = readVolumePreference(PREFERENCES.effects, DEFAULTS.effects);
  }
  if (event.key === null || event.key === PREFERENCES.ticks) {
    tickVolume = readVolumePreference(PREFERENCES.ticks, DEFAULTS.ticks);
  }
  if (event.key === null || Object.values(PREFERENCES).includes(event.key)) {
    updateControls();
    applyAudioVolumes();
  }
});

updateControls();
