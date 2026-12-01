import { createAuthClient } from "@neon/auth";
import { playCorrectAnswerSound } from "./cosmetics-fx.js";
import {
  ALTERNATE_PHYSICS_NOTATION,
  PHYSICS_NOTATION_KEY,
  STANDARD_PHYSICS_NOTATION,
} from "./physics-notation.mjs";
import { hasLinkedGoogleAccount } from "./auth-account-utils.mjs";

const $ = id => document.getElementById(id);
const PREFERENCES = {
  sound: "vector_sound",
  effects: "vector_effects_volume",
  ticks: "vector_tick_volume",
};
const DEFAULTS = { sound: true, effects: 80, ticks: 55 };
let authEnabled = false;
let authClient = null;
let neonSessionActive = false;
let settingsUser = null;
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

function savePreference(key, value, successMessage = "Audio settings saved in this browser.", errorMessage = "Could not save audio settings in this browser.") {
  try {
    localStorage.setItem(key, value);
    showMessage(successMessage);
    return true;
  } catch {
    showMessage(errorMessage);
    return false;
  }
}

async function apiRequest(path, options = {}) {
  const headers = new Headers({ "Content-Type": "application/json", ...(options.headers || {}) });
  if (authEnabled && authClient) {
    const { data, error } = await authClient.getSession();
    if (error) throw new Error(error.message || "Could not retrieve your sign-in session.");
    neonSessionActive = Boolean(data?.user);
    const token = data?.session?.token;
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }
  const response = await fetch(path, { ...options, headers });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || "Request failed.");
  return body;
}

function showProfileMessage(message, success = false) {
  const status = $("profileSettingsMessage");
  status.textContent = message;
  status.classList.toggle("success", success);
}

function showSettingsAvatar(user) {
  const image = $("settingsAvatarImage");
  const fallback = $("settingsAvatarFallback");
  image.hidden = !user.avatar;
  fallback.hidden = Boolean(user.avatar);
  fallback.textContent = user.username.slice(0, 1).toUpperCase();
  if (user.avatar) image.src = user.avatar;
}

async function loadProfileSettings() {
  const config = await apiRequest("/api/config");
  authEnabled = Boolean(config.authEnabled);
  if (authEnabled) {
    if (!config.authUrl) throw new Error("Neon Auth is enabled but its URL is missing.");
    authClient = createAuthClient(config.authUrl);
  }
  const { user } = await apiRequest("/api/me");
  if (!user || typeof user.username !== "string") {
    throw new Error("Could not load your player profile.");
  }
  settingsUser = user;
  $("settingsUsername").value = user.username;
  showSettingsAvatar(user);
  $("settingsUsername").disabled = false;
  $("saveSettingsUsername").disabled = false;
  $("chooseSettingsAvatar").hidden = Boolean(user.isGuest);
  $("chooseSettingsAvatar").disabled = Boolean(user.isGuest);
  $("avatarSettingsNote").textContent = user.isGuest
    ? "Sign in to customize your profile picture."
    : "PNG, JPEG, or WebP; up to 1.5 MB.";
  $("settingsDeleteAccount").textContent = user.isGuest ? "Delete guest data" : "Delete account";
  $("accountDeletionDescription").textContent = user.isGuest
    ? "Permanently delete this guest profile and its saved progress from this browser. This cannot be undone."
    : "Permanently delete your account, profile, and match history. This cannot be undone.";
  $("settingsDeleteAccount").disabled = false;

  if (authEnabled) {
    $("googleLinkSettings").hidden = false;
    const canLinkGoogle = neonSessionActive && !user.isGuest;
    $("googleLinkSignInNote").hidden = canLinkGoogle;
    $("googleLinkSignInLink").hidden = canLinkGoogle;
    $("connectGoogleSettings").hidden = true;
    $("googleLinkedStatus").hidden = true;
    $("googleLinkMessage").textContent = "";
    $("googleLinkMessage").classList.remove("success");
    if (canLinkGoogle) {
      try {
        const { data, error } = await authClient.listAccounts();
        if (error) throw new Error(error.message || "Could not check connected accounts.");
        if (!Array.isArray(data)) throw new Error("Could not check connected accounts.");
        const googleLinked = hasLinkedGoogleAccount(data);
        $("connectGoogleSettings").hidden = googleLinked;
        $("googleLinkedStatus").hidden = !googleLinked;
      } catch (error) {
        $("googleLinkMessage").textContent = error.message || "Could not check connected accounts.";
      }
    }
  }
}

async function deleteSettingsAccount() {
  const user = settingsUser;
  if (!user) {
    $("accountDeletionMessage").textContent = "Could not load your player profile.";
    return;
  }
  const deletingGuest = Boolean(user.isGuest);
  const confirmation = deletingGuest
    ? "Permanently delete this guest profile and its saved progress from this browser? This cannot be undone."
    : "Permanently delete your account, profile, and match history? This cannot be undone.";
  if (!window.confirm(confirmation)) return;

  const button = $("settingsDeleteAccount");
  button.disabled = true;
  $("accountDeletionMessage").textContent = "";
  try {
    if (authEnabled && !deletingGuest) {
      if (!neonSessionActive) throw new Error("Please sign in again before deleting your account.");
      await apiRequest("/api/account/deletion/execute", {
        method: "POST",
        body: "{}",
      });
      location.assign("/?accountDeleted=account");
      return;
    }

    await apiRequest("/api/account", { method: "DELETE", body: "{}" });
    location.assign("/?accountDeleted=guest");
  } catch (error) {
    $("accountDeletionMessage").textContent = error.message || "Could not delete this account.";
    $("accountDeletionMessage").classList.remove("success");
  } finally {
    button.disabled = false;
  }
}

function readPhysicsNotation() {
  try {
    const stored = localStorage.getItem(PHYSICS_NOTATION_KEY);
    return stored === ALTERNATE_PHYSICS_NOTATION ? stored : STANDARD_PHYSICS_NOTATION;
  } catch {
    $("notationSettingsMessage").textContent = "Could not read the saved notation preference; standard notation is selected.";
    return STANDARD_PHYSICS_NOTATION;
  }
}

async function saveProfileUsername(event) {
  event.preventDefault();
  const button = $("saveSettingsUsername");
  button.disabled = true;
  showProfileMessage("");
  try {
    const { user } = await apiRequest("/api/profile/username", {
      method: "PUT",
      body: JSON.stringify({ username: $("settingsUsername").value.trim() }),
    });
    $("settingsUsername").value = user.username;
    showSettingsAvatar(user);
    showProfileMessage("Username saved.", true);
  } catch (error) {
    showProfileMessage(error.message || "Could not save your username.");
  } finally {
    button.disabled = false;
  }
}

async function readAvatarFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        reject(new Error("Could not read the selected picture."));
        return;
      }
      resolve(reader.result);
    };
    reader.onerror = () => reject(new Error("Could not read the selected picture."));
    reader.readAsDataURL(file);
  });
}

async function saveProfileAvatar(file) {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    showProfileMessage("Choose a PNG, JPEG, or WebP picture.");
    return;
  }
  if (file.size > 1.5 * 1024 * 1024) {
    showProfileMessage("Choose a picture smaller than 1.5 MB.");
    return;
  }
  const button = $("chooseSettingsAvatar");
  button.disabled = true;
  showProfileMessage("");
  try {
    const avatar = await readAvatarFile(file);
    const { user } = await apiRequest("/api/profile/avatar", {
      method: "PUT",
      body: JSON.stringify({ avatar }),
    });
    showSettingsAvatar(user);
    showProfileMessage("Profile picture saved.", true);
  } catch (error) {
    showProfileMessage(error.message || "Could not save your profile picture.");
  } finally {
    button.disabled = false;
    $("settingsAvatarFile").value = "";
  }
}

async function connectGoogleAccount() {
  const button = $("connectGoogleSettings");
  button.disabled = true;
  $("googleLinkMessage").textContent = "";
  try {
    if (!authClient || !neonSessionActive || typeof authClient.linkSocial !== "function") {
      throw new Error("Sign in to your existing account before connecting Google.");
    }
    const result = await authClient.linkSocial({
      provider: "google",
      callbackURL: `${location.origin}/settings?googleLink=connected`,
      errorCallbackURL: `${location.origin}/settings?googleLink=failed`,
      disableRedirect: true,
    });
    if (result?.error) throw new Error(result.error.message || "Could not connect Google.");
    if (!result?.data?.url) throw new Error("Google did not return a connection URL. Please try again.");
    location.assign(result.data.url);
  } catch (error) {
    $("googleLinkMessage").textContent = error.message || "Could not connect Google.";
  } finally {
    button.disabled = false;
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

$("profileSettingsForm").addEventListener("submit", saveProfileUsername);
$("chooseSettingsAvatar").addEventListener("click", () => $("settingsAvatarFile").click());
$("settingsAvatarFile").addEventListener("change", event => {
  const input = event.currentTarget;
  const file = input.files?.[0];
  if (file) void saveProfileAvatar(file).finally(() => { input.value = ""; });
});
$("connectGoogleSettings").addEventListener("click", connectGoogleAccount);
$("settingsDeleteAccount").addEventListener("click", deleteSettingsAccount);

$("physicsNotation").value = readPhysicsNotation();
$("physicsNotation").addEventListener("change", event => {
  const notation = event.currentTarget.value === ALTERNATE_PHYSICS_NOTATION
    ? ALTERNATE_PHYSICS_NOTATION
    : STANDARD_PHYSICS_NOTATION;
  try {
    localStorage.setItem(PHYSICS_NOTATION_KEY, notation);
    $("notationSettingsMessage").textContent = "Notation preference saved.";
  } catch {
    $("notationSettingsMessage").textContent = "Could not save your notation preference in this browser.";
  }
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
  if (event.key === null || event.key === PHYSICS_NOTATION_KEY) {
    $("physicsNotation").value = readPhysicsNotation();
  }
  if (event.key === null || Object.values(PREFERENCES).includes(event.key)) {
    updateControls();
    applyAudioVolumes();
  }
});

async function initializeSettings() {
  const params = new URLSearchParams(location.search);
  const linkStatus = params.get("googleLink");
  const linkError = params.get("error");
  if (linkStatus || linkError) {
    params.delete("googleLink");
    params.delete("error");
    const query = params.toString();
    history.replaceState(null, "", `${location.pathname}${query ? `?${query}` : ""}${location.hash}`);
  }
  try {
    await loadProfileSettings();
  } catch (error) {
    showProfileMessage(error.message || "Could not load your player profile.");
  }
  if (linkStatus === "failed" || linkError) {
    $("googleLinkMessage").textContent = "Google could not be connected. Sign in with your existing account and try again.";
  }
}

updateControls();
void initializeSettings();
