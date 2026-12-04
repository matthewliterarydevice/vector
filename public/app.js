import { createAuthClient } from "@neon/auth";
import { createClipboardDecoyText } from "../clipboard-decoys.js";
import { SHOP_ITEMS } from "../shop-items.js";
import {
  applyThemeCosmetics,
  getEmoteConfig,
  renderProfileBadges,
  setAvatarFrame,
  setPlayerBanner,
  triggerDefeatTaunt,
  triggerEmoteBurst,
  triggerOpponentEffect,
  triggerQuestionEffect,
  triggerWinAnimation,
} from "./cosmetics-fx.js";
import { defaultAuthProfileUsernames } from "./auth-profile-username.mjs";
import {
  formatPhysicsNotation,
  PHYSICS_NOTATION_KEY,
  STANDARD_PHYSICS_NOTATION,
} from "./physics-notation.mjs";
import { renderQuestionDiagram } from "./question-diagrams.mjs";
import { createAppAudio } from "./app/audio.js";
import { createRubyFx } from "./app/ruby-fx.js";
import { createMatchPopups } from "./app/popups.js";
import { createMatchChat } from "./app/chat.js";
import { createPlayerDirectory } from "./app/directory.js";
import { createQuestionReview } from "./app/review.js";
import { createTopicPickers } from "./app/topic-pickers.js";

const $ = id => document.getElementById(id);
function readPhysicsNotation() {
  try {
    return localStorage.getItem(PHYSICS_NOTATION_KEY) === "alternate" ? "alternate" : STANDARD_PHYSICS_NOTATION;
  } catch (error) {
    console.warn("Could not read the saved physics notation preference; standard notation is in use.", error);
    return STANDARD_PHYSICS_NOTATION;
  }
}
let physicsNotation = readPhysicsNotation();
window.addEventListener("storage", event => {
  if (event.key === null || event.key === PHYSICS_NOTATION_KEY) {
    physicsNotation = readPhysicsNotation();
    updateCurrentQuestionNotation();
  }
});
window.addEventListener("pageshow", () => {
  physicsNotation = readPhysicsNotation();
  updateCurrentQuestionNotation();
});

const PRACTICE_TIMER_PRESETS = Object.freeze([
  Object.freeze({ value: "standard", label: "Standard (30s / 60s / 120s)" }),
  Object.freeze({ value: "none", label: "No timer" }),
  Object.freeze({ value: "30", label: "30 seconds per question" }),
  Object.freeze({ value: "60", label: "60 seconds per question" }),
  Object.freeze({ value: "90", label: "90 seconds per question" }),
  Object.freeze({ value: "120", label: "2 minutes per question" }),
  Object.freeze({ value: "180", label: "3 minutes per question" }),
]);
const COURSE_PREFERENCE_KEY = "vector_course";
function readSavedCourse() {
  try {
    return localStorage.getItem(COURSE_PREFERENCE_KEY) === "precalc12" ? "precalc12" : "physics1";
  } catch {
    return "physics1";
  }
}
let ws, role = null, names = {}, units = {}, courses = {}, activeCourse = readSavedCourse(), topics = {}, modes = {}, mine = null, questionIndex = null, deadlineAt = null, graceEndsAt = null, timer = null, ready = false;
let account = null, authMode = "login", queued = false, countdownTimer = null;
let endOpponentUsername = null, endOpponentBlocked = false;
let authEnabled = false, authClient = null, authSessionActive = false, profileSetupRequired = false;
let reviewQuestions = [], currentReviewQuestion = null, matchAvatars = {}, matchAvatarFrames = {}, matchPlayerCosmetics = {}, opponentFinished = false, lastAnswerMessage = "";
let suddenDeathInterval = null, suddenDeathActive = false, ownMatchFinished = false, practiceMode = false;
let laughReactionTimer = null, roundTransitionTimer = null;
let questionWarningPlayed = false;
let questionStartingScores = { host: 0, guest: 0 };
let matchTotal = 5, roundPips = { host: [], guest: [] };
let questionDurationMs = null, graceDurationMs = null, wrongShakeTimer = null;
let roundTransitionQuestionIndex = null;
let lastRunId = null;
let lastWatchId = null;
let pendingChallengeRunId = new URLSearchParams(location.search).get("run");
let pendingDrillParams = (() => {
  const params = new URLSearchParams(location.search);
  const mode = params.get("drill");
  if (mode !== "practice" && mode !== "bot") return null;
  const unit = params.get("unit") || "";
  const topicIds = String(params.get("topics") || "").split(",").map(s => s.trim()).filter(Boolean);
  return { mode, unit, topicIds };
})();
let queueActivityTimer = null;

const {
  updateSoundToggle,
  clearQuestionTicks,
  scheduleQuestionTick,
  restartQuestionTickSchedule,
  playSound,
  playAnswerSound,
  playRubyGemTick,
  bindAudioEvents,
} = createAppAudio({
  $,
  getTickState: () => ({ mine, deadlineAt, graceEndsAt }),
});
bindAudioEvents();

async function getAuthToken() {
  const { data, error } = await authClient.getSession();
  if (error) throw new Error(error.message || "Could not retrieve the sign-in session.");
  return data?.session?.token ?? null;
}

document.addEventListener("copy", event => {
  if (practiceMode) return;
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || !event.clipboardData) return;
  const range = selection.getRangeAt(0);
  const questionText = $("q");
  const choices = $("chs");
  const isQuizText = node => questionText.contains(node) || choices.contains(node);
  if (!isQuizText(range.startContainer) || !isQuizText(range.endContainer)) return;

  const displayedTexts = [
    questionText.textContent,
    ...Array.from(choices.querySelectorAll(".ch"), button => button.textContent),
  ];
  const copiedText = createClipboardDecoyText(selection.toString(), displayedTexts);
  if (copiedText === selection.toString()) return;
  event.clipboardData.setData("text/plain", copiedText);
  event.preventDefault();
});

function show(id) {
  document.body.dataset.s = id;
  for (const s of ["lobby", "wait", "matchup", "game", "end"]) $(s).hidden = s !== id;
  if (id !== "end") closeDiagramPopup();
  window.scrollTo(0, 0);
}
function setLobbySection(section) {
  const sections = {
    online: ["onlineTab", "onlineSection"],
    bot: ["botTab", "botSection"],
    players: ["playersTab", "playersSection"],
    practice: ["practiceTab", "practiceSection"],
  };
  for (const [name, [tabId, sectionId]] of Object.entries(sections)) {
    const selected = name === section;
    $(tabId).classList.toggle("active", selected);
    $(tabId).setAttribute("aria-selected", String(selected));
    $(sectionId).hidden = !selected;
  }
  $("matchUnitControls").hidden = section === "bot" || section === "practice";
  $("matchUnitControls").open = section === "online";
  if (section === "players") {
    void loadPlayers(true);
    void loadBlockedPlayers();
  }
}
function msg(t) { $("msg").textContent = t || ""; }
function send(o) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); }
function fmt(ms) { const s = ms / 1000; return Math.floor(s / 60) + ":" + (s % 60).toFixed(1).padStart(4, "0"); }
function opp() { return role === "host" ? "guest" : "host"; }
function playerName() { return account.username; }

function setMatchupAvatar(side, src, name) {
  const image = $(`match${side}Avatar`);
  const fallback = $(`match${side}Fallback`);
  setAvatarFrame(image.parentElement, matchAvatarFrames[side.toLowerCase()]);
  fallback.textContent = name.slice(0, 1).toUpperCase();
  image.onerror = () => {
    image.hidden = true;
    fallback.hidden = false;
  };
  image.hidden = !src;
  fallback.hidden = Boolean(src);
  if (src) image.src = src;
  else image.removeAttribute("src");
}

function setGameAvatar(position, src, name, frameId) {
  const image = $(`gameAvatar${position}`);
  const fallback = $(`gameFallback${position}`);
  setAvatarFrame(image.parentElement, frameId);
  fallback.textContent = name.slice(0, 1).toUpperCase();
  image.onerror = () => {
    image.hidden = true;
    fallback.hidden = false;
  };
  image.hidden = !src;
  fallback.hidden = Boolean(src);
  if (src) image.src = src;
  else image.removeAttribute("src");
}

function clearSuddenDeath() {
  clearInterval(suddenDeathInterval);
  suddenDeathInterval = null;
  suddenDeathActive = false;
  $("suddenDeathCard").hidden = true;
  $("clock").hidden = ownMatchFinished;
}

function hideRoundTransition() {
  clearInterval(roundTransitionTimer);
  roundTransitionTimer = null;
  $("roundTransition").hidden = true;
  roundTransitionQuestionIndex = null;
}

const {
  updateRubyWallet,
  tryAnimateRubyReward,
  receiveRubyReward,
  flushPendingRubyRewards,
} = createRubyFx({
  $,
  getAccount: () => account,
  getRole: () => role,
  getQuestionIndex: () => questionIndex,
  getRoundTransitionQuestionIndex: () => roundTransitionQuestionIndex,
  playRubyGemTick,
});

function animateRoundScore(element, from, to, total) {
  const start = Number.isFinite(from) ? from : to;
  const formatScore = score => `${score}/${total}`;
  element.textContent = formatScore(start);
  if (start === to || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    element.textContent = formatScore(to);
    return;
  }
  const startedAt = performance.now();
  const duration = 600;
  const update = now => {
    const progress = Math.min(1, (now - startedAt) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    element.textContent = formatScore(Math.round(start + (to - start) * eased));
    if (progress < 1) requestAnimationFrame(update);
  };
  requestAnimationFrame(update);
}

function renderRoundPips() {
  if (!role || !$("pips1") || !$("pips2")) return;
  const sideRoles = [[$("pips1"), role], [$("pips2"), opp()]];
  for (const [container, sideRole] of sideRoles) {
    container.replaceChildren();
    const entries = roundPips[sideRole] || [];
    for (let i = 0; i < matchTotal; i++) {
      const pip = document.createElement("span");
      const status = entries[i];
      pip.className = "round-pip";
      if (status === "correct") pip.classList.add("is-correct");
      else if (status === "wrong") pip.classList.add("is-wrong");
      else if (status === "timeout") pip.classList.add("is-timeout");
      else if (i === questionIndex) pip.classList.add("is-active");
      container.append(pip);
    }
  }
}

function showRoundTransition(nextQuestion, total, scores, previousScores, correctAnswers, durationMs, tiebreaker = false, timedOutAnswers = null, final = false) {
  clearInterval(roundTransitionTimer);
  $("roundTransitionKicker").textContent = final ? "FINAL SCORE" : "SCORE UPDATE";
  $("roundNextLabel").textContent = final ? "MATCH COMPLETE" : "UP NEXT";
  setGameAvatar("Break1", matchAvatars[role], names[role], matchAvatarFrames[role]);
  setGameAvatar("Break2", matchAvatars[opp()], names[opp()], matchAvatarFrames[opp()]);
  setPlayerBanner($("gameAvatarBreak1").closest(".round-transition-player"), matchPlayerCosmetics[role]?.banner || null);
  setPlayerBanner($("gameAvatarBreak2").closest(".round-transition-player"), matchPlayerCosmetics[opp()]?.banner || null);
  $("roundPlayer1").textContent = names[role];
  $("roundPlayer2").textContent = names[opp()];
  for (const [index, playerRole] of [[1, role], [2, opp()]]) {
    const player = $(`roundScore${index}`).parentElement;
    const correct = correctAnswers[playerRole];
    const timedOut = Boolean(timedOutAnswers?.[playerRole]);
    const result = $(`roundResult${index}`);
    player.classList.toggle("scored", correct);
    result.className = `round-player-result ${correct ? "correct" : "incorrect"}`;
    result.textContent = correct ? "CORRECT" : timedOut ? "RAN OUT OF TIME" : "INCORRECT";
    animateRoundScore(
      $(`roundScore${index}`),
      previousScores[playerRole],
      scores[playerRole],
      total,
    );
  }
  $("roundNextQuestion").textContent = final
    ? "FINAL RESULTS"
    : tiebreaker
      ? `TIEBREAKER · QUESTION ${nextQuestion} / ${total}`
      : `QUESTION ${nextQuestion} / ${total}`;
  $("roundTransition").hidden = false;
  requestAnimationFrame(() => tryAnimateRubyReward(roundTransitionQuestionIndex));
  const nextAt = performance.now() + durationMs;
  const updateCountdown = () => {
    const remaining = Math.max(0, nextAt - performance.now());
    const count = Math.ceil(remaining / 1_000);
    $("roundTransitionCountdown").textContent = count > 0 ? String(Math.min(3, count)) : "";
    if (!remaining) {
      clearInterval(roundTransitionTimer);
      roundTransitionTimer = null;
    }
  };
  updateCountdown();
  roundTransitionTimer = setInterval(updateCountdown, 50);
}

function startSuddenDeathCountdown(durationMs, remainingRole) {
  clearSuddenDeath();
  suddenDeathActive = true;
  $("clock").hidden = true;
  $("suddenDeathMessage").textContent = role === remainingRole
    ? "Finish your remaining questions before time runs out."
    : `${names[remainingRole]} has until this timer expires to finish.`;
  $("suddenDeathCard").hidden = false;
  const deadline = performance.now() + durationMs;
  const update = () => {
    const seconds = Math.ceil(Math.max(0, deadline - performance.now()) / 1000);
    $("suddenDeathClock").textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  };
  update();
  suddenDeathInterval = setInterval(update, 100);
}

function showLaughReaction(name, emoteId = null) {
  clearTimeout(laughReactionTimer);
  const emote = getEmoteConfig(emoteId);
  $("gameReaction").textContent = `${name} ${emote.reactionText}`;
  $("gameReaction").hidden = false;
  triggerEmoteBurst(emoteId, document.body);
  laughReactionTimer = setTimeout(() => {
    $("gameReaction").hidden = true;
  }, 2500);
}

function updateGameProgress(progress, scores, total) {
  const otherRole = opp();
  const ownProgress = progress[role];
  const otherProgress = progress[otherRole];
  const practiceReviewVisible = practiceMode && !$("practiceFeedback").hidden;
  $("s1").textContent = `${scores[role]}/${total}`;
  $("s2").textContent = `${scores[otherRole]}/${total}`;
  opponentFinished = !practiceMode && otherProgress >= total;
  ownMatchFinished = ownProgress >= total;
  $("waitingReviewToggle").hidden = !ownMatchFinished || reviewQuestions.length === 0;
  $("questionCard").hidden = ownMatchFinished && !practiceReviewVisible;
  $("waitingCard").hidden = !ownMatchFinished || practiceReviewVisible;
  $("clock").hidden = ownMatchFinished || practiceReviewVisible || suddenDeathActive;
  if (ownMatchFinished) {
    clearInterval(timer);
    clearQuestionTicks();
    $("waitingTitle").textContent = practiceMode ? "Practice complete" : "All questions answered";
    $("waitingMessage").textContent = practiceMode
      ? `Final score: ${scores[role]}/${total}`
      : `Waiting for ${names[otherRole]} to finish.`;
    lastAnswerMessage = "";
  } else if (!practiceMode && opponentFinished) {
    $("note").textContent = `${names[otherRole]} answered all questions; keep going.`;
  }
}

function updateMatchControls() {
  const canPlay = ready && Boolean(account);
  $("create").disabled = !canPlay || queued;
  $("join").disabled = !canPlay || queued;
  $("queueBtn").disabled = !canPlay;
  $("botMatchBtn").disabled = !canPlay || queued;
  $("practiceBtn").disabled = !canPlay || queued;
  document.querySelectorAll("#units input, #onlineTopics input")
    .forEach(input => { input.disabled = queued; });
  if ($("acceptChallengeBtn")) {
    $("acceptChallengeBtn").disabled = !canPlay || queued || !pendingChallengeRunId;
  }
  document.querySelectorAll("[data-ghost-username]").forEach(button => {
    button.disabled = !canPlay || queued || button.dataset.canGhost !== "true";
  });
  $("queueBtn").textContent = queued ? "Cancel quick-match search" : "Find a quick match";
  updateCourseSwitcherUi();
  $("conn").hidden = ready && canPlay && !account.isGuest;
  $("conn").textContent = !ready ? "Connecting…" : !canPlay ? "Creating your guest profile…" :
    account.isGuest ? "Guest mode · Sign in to unlock Ranked." : "";
}

function resetRematch() {
  $("rematchBtn").hidden = true;
  $("rematchBtn").disabled = false;
  $("rematchBtn").textContent = "Rematch";
  $("rematchStatus").textContent = "";
}

function updateSelectedModeInfo() {
  const selectedMode = document.querySelector("#modes input:checked")?.value;
  const ratingInfo = $("rankedRatingInfo");
  ratingInfo.hidden = selectedMode !== "ranked";
  if (selectedMode === "ranked") {
    ratingInfo.textContent = account?.isGuest
      ? "Sign in to unlock Ranked matches."
      : account
      ? `Your Ranked rating: ${account.stats.rating} Elo`
      : "Sign in to see your Ranked rating.";
  }
  updateOnlineTopicPicker();
}

const {
  openReportDialog,
  togglePlayerBlock,
  loadPlayers,
  loadBlockedPlayers,
  bindDirectoryEvents,
} = createPlayerDirectory({
  $,
  api: (...args) => api(...args),
  getAccount: () => account,
  getReady: () => ready,
  getQueued: () => queued,
  challengeGhost,
});
bindDirectoryEvents();

function challengeGhost(username) {
  if (!ready || !account) return msg("Connecting…");
  const units = [...document.querySelectorAll("#units input:checked")]
    .map(input => input.value).join("");
  if (!units) return msg("Pick at least one subject before challenging a ghost.");
  msg();
  send({ type: "ghost", username, units });
}

async function api(path, options = {}) {
  const headers = new Headers({ "Content-Type": "application/json", ...(options.headers || {}) });
  if (authEnabled && authClient && authSessionActive) {
    const token = await getAuthToken();
    if (!token) {
      authSessionActive = false;
      throw new Error("Neon Auth did not provide a session token. Please sign in again.");
    }
    headers.set("Authorization", `Bearer ${token}`);
  }
  const response = await fetch(path, { ...options, headers });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(body.error || "Request failed.");
    error.status = response.status;
    throw error;
  }
  return body;
}

async function completeAccountDeletion(token) {
  const response = await fetch("/api/account/deletion/complete", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token }),
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || "Could not complete account deletion.");
}

function showAccount(user) {
  account = user;
  const signedIn = Boolean(user);
  const rubies = user ? Number(user.stats?.rubies) || 0 : 0;
  $("statRubies").textContent = String(rubies);
  if (user && user.stats) user.stats.rubies = rubies;
  updateRubyWallet();
  setAvatarFrame($("accountBtn"), user?.equippedFrame || null);
  setAvatarFrame($("profileAvatar").parentElement, user?.equippedFrame || null);
  renderProfileBadges($("profileMenuBadges"), user?.equippedBadges || [], { compact: true });
  applyThemeCosmetics(user?.equippedCosmetics);
  $("laughButton").textContent = getEmoteConfig(user?.equippedCosmetics?.emote).buttonLabel;
  $("signedOutView").hidden = signedIn;
  $("signedInView").hidden = !signedIn;
  $("accountSettingsLink").hidden = !signedIn;
  $("footerSettingsLink").hidden = !signedIn;
  $("guestAuthNotice").hidden = true;
  if (signedIn) {
    $("profileName").textContent = user.username;
    $("profileCaption").textContent = user.isGuest ? "Guest profile · saved in this browser" : "Player profile";
    $("profileLink").href = `/profile/${encodeURIComponent(user.username)}`;
    $("profileFallback").textContent = user.username.slice(0, 1).toUpperCase();
    $("avatarFallback").textContent = user.username.slice(0, 1).toUpperCase();
    $("statGames").textContent = user.stats.games;
    $("statWins").textContent = user.stats.wins;
    $("statLosses").textContent = user.stats.losses;
    $("statDraws").textContent = user.stats.draws;
    const streak = Number(user.stats.winStreak) || 0;
    const bestStreak = Number(user.stats.bestWinStreak) || 0;
    $("accountStreakBanner").hidden = streak < 1 && bestStreak < 1;
    $("statWinStreak").textContent = String(streak);
    $("statBestStreak").textContent = bestStreak > streak ? `Best: ${bestStreak}` : "";
    $("lobbyStreakPill").hidden = streak < 1;
    $("lobbyWinStreak").textContent = String(streak);
    $("statRubies").textContent = String(rubies);
    $("statRating").textContent = user.stats.rating;
    $("rankedRecord").textContent = `${user.stats.rankedWins} wins \u00b7 ${user.stats.rankedLosses} losses`;
    $("guestNote").hidden = !user.isGuest;
    $("guestLinkAccount").hidden = !user.isGuest;
    $("rankedSummary").hidden = Boolean(user.isGuest);
    $("logout").hidden = Boolean(user.isGuest);
    for (const imgId of ["avatarImage", "profileAvatar"]) {
      const img = $(imgId);
      img.hidden = !user.avatar;
      if (user.avatar) img.src = user.avatar;
    }
    $("profileFallback").hidden = Boolean(user.avatar);
    $("avatarFallback").hidden = Boolean(user.avatar);
  } else {
    $("guestNote").hidden = true;
    $("guestLinkAccount").hidden = true;
    $("avatarImage").hidden = true;
    $("avatarFallback").hidden = false;
    $("avatarFallback").textContent = "?";
  }
  updateSelectedModeInfo();
  updateMatchControls();
}

async function refreshAccount() {
  try {
    if (authEnabled) {
      authSessionActive = false;
      const { data, error } = await authClient.getSession();
      if (error) throw new Error(error.message || "Could not restore your sign-in session.");
      authSessionActive = Boolean(data?.user);
      if (!data?.user) {
        profileSetupRequired = false;
        return showAccount((await api("/api/me")).user);
      }
      try {
        showAccount((await api("/api/me")).user);
      } catch (profileError) {
        if (profileError.status !== 404) throw profileError;
        try {
          let profile;
          let claimError;
          for (const username of defaultAuthProfileUsernames(data.user)) {
            try {
              profile = await api("/api/profile/claim", {
                method: "POST",
                body: JSON.stringify({ username }),
              });
              break;
            } catch (error) {
              if (error.status !== 409) throw error;
              claimError = error;
            }
          }
          if (!profile) throw claimError || new Error("Could not create your player profile.");
          showAccount(profile.user);
          profileSetupRequired = false;
        } catch (claimError) {
          if (claimError.status !== 403 && claimError.status !== 409 && !/Choose a player username/.test(claimError.message)) {
            throw claimError;
          }
          profileSetupRequired = true;
          showAccount(null);
          setAuthMode("register");
          $("username").value = defaultAuthProfileUsernames(data.user)[0];
          $("authMsg").textContent = claimError.message;
        }
      }
      return;
    }
    showAccount((await api("/api/me")).user);
  } catch (error) {
    if (!authEnabled) authSessionActive = false;
    showAccount(null);
    if (authEnabled && error.message !== "Not signed in.") $("authMsg").textContent = error.message;
  }
}

async function submitAuth() {
  const username = $("username").value.trim();
  const email = $("email").value.trim();
  const password = $("password").value;
  $("authMsg").textContent = "";
  try {
    if (authEnabled) {
      if (profileSetupRequired) {
        if (!/^[A-Za-z0-9_-]{3,16}$/.test(username)) {
          throw new Error("Username must be 3-16 letters, numbers, _ or -.");
        }
        const profile = await api("/api/profile/claim", {
          method: "POST",
          body: JSON.stringify({ username }),
        });
        profileSetupRequired = false;
        showAccount(profile.user);
        setAuthMode("login");
        if (ws) ws.close();
        await reconnectAfterAuth();
        return;
      }
      if (!email) throw new Error("Enter your email address.");
      if (authMode === "register" && !/^[A-Za-z0-9_-]{3,16}$/.test(username)) {
        throw new Error("Username must be 3-16 letters, numbers, _ or -.");
      }
      if (authMode === "register" && password.length < 8) throw new Error("Password must be at least 8 characters.");
      const result = authMode === "register"
        ? await authClient.signUp.email({ email, password, name: username })
        : await authClient.signIn.email({ email, password });
      if (result.error) throw new Error(result.error.message || "Authentication failed.");
      authSessionActive = true;
      let profile;
      try {
        profile = await api("/api/profile/claim", {
          method: "POST",
          body: JSON.stringify({
            username: authMode === "register" ? username : result.data?.user?.name,
          }),
        });
      } catch (claimError) {
        if (claimError.status !== 403 && claimError.status !== 409) throw claimError;
        profileSetupRequired = true;
        setAuthMode("register");
        $("authMsg").textContent = claimError.message;
        return;
      }
      profileSetupRequired = false;
      showAccount(profile.user);
      $("password").value = "";
      setAuthMode("login");
      if (ws) ws.close();
      await reconnectAfterAuth();
      return;
    }
    const body = await api(authMode === "register" ? "/api/register" : "/api/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    });
    showAccount(body.user);
    $("password").value = "";
    if (ws) ws.close();
    reconnectAfterAuth();
  } catch (error) { $("authMsg").textContent = error.message; }
}

async function connect() {
  const url = (location.protocol === "https:" ? "wss://" : "ws://") + location.host;
  let protocols;
  if (authEnabled && authClient && authSessionActive) {
    const token = await getAuthToken();
    if (!token) {
      authSessionActive = false;
      throw new Error("Neon Auth did not provide a session token. Please sign in again.");
    }
    protocols = ["vector", `auth.${token}`];
  }
  ws = new WebSocket(url, protocols);
  ws.onmessage = e => handle(JSON.parse(e.data));
  ws.onclose = () => {
    ready = false; queued = false; clearInterval(timer); clearQuestionTicks();
    clearInterval(countdownTimer);
    hideRoundTransition();
    $("queueStatus").textContent = "";
    $("conn").textContent = "Disconnected. Reload the page to reconnect.";
    updateMatchControls();
    if (document.body.dataset.s !== "end") { show("lobby"); msg("Connection lost."); }
  };
}

function getActiveCourseUnits() {
  const course = courses[activeCourse];
  if (!course || !Array.isArray(course.units) || !course.units.length) return units;
  const filtered = {};
  for (const key of course.units) {
    if (units[key]) filtered[key] = units[key];
  }
  return filtered;
}

function updateCourseSwitcherUi() {
  const pBtn = $("coursePhysics1");
  const cBtn = $("coursePrecalc12");
  if (pBtn && cBtn) {
    for (const [id, btn] of [["physics1", pBtn], ["precalc12", cBtn]]) {
      const selected = activeCourse === id;
      btn.classList.toggle("active", selected);
      btn.setAttribute("aria-selected", String(selected));
      btn.disabled = queued;
    }
  }
  const heroSub = $("heroSub");
  const sub = courses[activeCourse]?.subtitle;
  if (heroSub && sub) heroSub.textContent = sub;
}

function setActiveCourse(courseId, { persist = true } = {}) {
  if (queued) {
    msg("Leave the queue before switching courses.");
    return;
  }
  if (courseId !== "physics1" && courseId !== "precalc12") return;
  if (activeCourse === courseId && persist) {
    updateCourseSwitcherUi();
    return;
  }
  activeCourse = courseId;
  if (persist) {
    try { localStorage.setItem(COURSE_PREFERENCE_KEY, activeCourse); } catch {}
  }
  updateCourseSwitcherUi();
  if (ready) buildChips();
}

function switchCourseForUnit(unitKey) {
  for (const [courseId, course] of Object.entries(courses)) {
    if (Array.isArray(course.units) && course.units.includes(unitKey)) {
      if (activeCourse !== courseId) setActiveCourse(courseId);
      return;
    }
  }
}

const {
  buildChips,
  updateOnlineTopicPicker,
  getOnlineTopicScope,
  renderTopicPicker,
  targetWeakestForMode,
  updateSubjectSummary,
} = createTopicPickers({
  $,
  getUnits: getActiveCourseUnits,
  getAllUnits: () => units,
  getTopics: () => topics,
  getModes: () => modes,
  getAccount: () => account,
  getReady: () => ready,
  msg,
  updateSelectedModeInfo,
  setLobbySection,
  switchCourseForUnit,
  consumePendingDrillParams: () => {
    const drill = pendingDrillParams;
    pendingDrillParams = null;
    return drill;
  },
});

const {
  renderPracticeFeedback,
  renderQuestionReview,
  toggleQuestionReview,
} = createQuestionReview({
  $,
  getPhysicsNotation: () => physicsNotation,
  getReviewQuestions: () => reviewQuestions,
  getCurrentReviewQuestion: () => currentReviewQuestion,
  getPracticeMode: () => practiceMode,
  getOpponentName: () => names[opp()],
  openDiagramPopup: (...args) => openDiagramPopup(...args),
});

function handle(m) {
  switch (m.type) {
    case "hello":
      units = m.units; courses = m.courses || {}; topics = m.topics || {}; modes = m.modes; ready = true;
      updateCourseSwitcherUi();
      buildChips();
      $("onlineCount").textContent = m.online || 0;
      showAccount(m.account);
      break;
    case "presence":
      $("onlineCount").textContent = m.online;
      break;
    case "queue_activity":
      $("queueActivity").textContent = `Another player just started searching for a ${modes[m.mode] || "quick match"} quick match.`;
      $("queueActivity").hidden = false;
      clearTimeout(queueActivityTimer);
      queueActivityTimer = setTimeout(() => {
        $("queueActivity").hidden = true;
        $("queueActivity").textContent = "";
      }, 6000);
      break;
    case "player_renamed":
      names[m.role] = m.username;
      $("matchHost").textContent = names.host || "";
      $("matchGuest").textContent = names.guest || "";
      if (m.role === role) {
        $("n1").textContent = `${m.username} (you)`;
        setGameAvatar(1, matchAvatars[m.role], m.username, matchAvatarFrames[m.role]);
      } else if (role && m.role === opp()) {
        $("n2").textContent = m.username;
        setGameAvatar(2, matchAvatars[m.role], m.username, matchAvatarFrames[m.role]);
      }
      $("roundPlayer1").textContent = names[role] || "";
      $("roundPlayer2").textContent = names[opp()] || "";
      break;
    case "player_frame_updated":
      matchAvatarFrames[m.role] = m.avatarFrame || null;
      setAvatarFrame($("matchHostAvatar").parentElement, matchAvatarFrames.host);
      setAvatarFrame($("matchGuestAvatar").parentElement, matchAvatarFrames.guest);
      if (m.role === role) {
        setAvatarFrame($("gameAvatar1").parentElement, matchAvatarFrames[role]);
        setAvatarFrame($("gameAvatarBreak1").parentElement, matchAvatarFrames[role]);
      } else if (role && m.role === opp()) {
        setAvatarFrame($("gameAvatar2").parentElement, matchAvatarFrames[opp()]);
        setAvatarFrame($("gameAvatarBreak2").parentElement, matchAvatarFrames[opp()]);
      }
      break;
    case "player_banner_updated":
      matchPlayerCosmetics[m.role] = { ...(matchPlayerCosmetics[m.role] || {}), banner: m.bannerId || null };
      setPlayerBanner($("matchHost").closest(".matchup-player"), matchPlayerCosmetics.host?.banner || null);
      setPlayerBanner($("matchGuest").closest(".matchup-player"), matchPlayerCosmetics.guest?.banner || null);
      if (m.role === role) {
        setPlayerBanner($("gameAvatar1").closest(".game-player"), matchPlayerCosmetics[role]?.banner || null);
        setPlayerBanner($("gameAvatarBreak1").closest(".round-transition-player"), matchPlayerCosmetics[role]?.banner || null);
      } else if (role && m.role === opp()) {
        setPlayerBanner($("gameAvatar2").closest(".game-player"), matchPlayerCosmetics[opp()]?.banner || null);
        setPlayerBanner($("gameAvatarBreak2").closest(".round-transition-player"), matchPlayerCosmetics[opp()]?.banner || null);
      }
      break;
    case "queued": {
      queued = true;
      playSound("queueJoin");
      const selectedTopicCount = (m.topics || []).length;
      const queueScope = m.units
        ? `${units[m.units]}${selectedTopicCount ? ` · ${selectedTopicCount} topics` : ""}`
        : "your selected subjects";
      $("queueStatus").textContent = `Searching for a ${modes[m.mode]} opponent · ${queueScope}…`;
      updateMatchControls();
      break;
    }
    case "queue_cancelled":
      queued = false;
      playSound("queueCancel");
      $("queueStatus").textContent = "";
      updateMatchControls();
      break;
    case "error": msg(m.message); break;
    case "ruby_error":
      if (!$("game").hidden) {
        $("gameReaction").textContent = m.message;
        $("gameReaction").hidden = false;
      } else if (!$("end").hidden) {
        $("res").textContent += ` · ${m.message}`;
      } else {
        msg(m.message);
      }
      break;
    case "created": {
      role = "host"; show("wait"); $("wcode").textContent = m.code;
      playSound("queueJoin");
      $("wset").textContent = units[m.units] + " \u00b7 " + modes[m.mode] +
        ` · ${m.total} questions (${m.multipleChoice} multiple choice, ${m.freeResponse} free response)`;
      const focusTopics = m.focusTopics || [];
      $("wtopics").textContent = focusTopics.length
        ? `Quiz focus: ${focusTopics.map(topic => topic.label).join(", ")}`
        : "";
      $("wtopics").hidden = focusTopics.length === 0;
      break;
    }
    case "matchup": {
      resetRematch();
      playSound("vs");
      reviewQuestions = [];
      currentReviewQuestion = null;
      $("reviewPanel").replaceChildren();
      $("reviewPanel").hidden = true;
      $("reviewToggle").hidden = true;
      $("reviewToggle").textContent = "Review questions";
      $("reviewToggle").setAttribute("aria-expanded", "false");
      $("waitingReviewToggle").hidden = true;
      $("waitingReviewToggle").textContent = "Review questions";
      $("waitingReviewToggle").setAttribute("aria-expanded", "false");
      $("waitingReviewPanel").replaceChildren();
      $("waitingReviewPanel").hidden = true;
      role = m.role;
      names = m.names;
      matchAvatars = m.avatars || {};
      matchAvatarFrames = m.avatarFrames || {};
      matchPlayerCosmetics = m.playerCosmetics || {};
      opponentFinished = false;
      $("matchMode").textContent = m.ghost ? "GHOST MATCH" : `${modes[m.mode].toUpperCase()} MATCH`;
      const focusTopics = m.focusTopics || [];
      $("matchFocusTopics").textContent = focusTopics.length
        ? focusTopics.map(topic => topic.label).join("  ·  ")
        : "";
      $("matchFocusTopics").hidden = focusTopics.length === 0;
      $("matchHost").textContent = names.host;
      $("matchGuest").textContent = m.bot ? "study1v1 Bot" : names.guest;
      setMatchupAvatar("Host", m.avatars?.host, names.host);
      setMatchupAvatar("Guest", m.avatars?.guest, names.guest);
      renderProfileBadges($("matchHostBadges"), m.avatarBadges?.host || [], { compact: true });
      renderProfileBadges($("matchGuestBadges"), m.avatarBadges?.guest || [], { compact: true });
      const cardClasses = SHOP_ITEMS.filter(item => item.category === "card").map(item => item.className);
      for (const [side, sideKey] of [["Host", "host"], ["Guest", "guest"]]) {
        const playerCard = $(`match${side}`).closest(".matchup-player");
        const equipped = m.playerCosmetics?.[sideKey] || {};
        if (playerCard) {
          playerCard.classList.remove(...cardClasses);
          const cardItem = SHOP_ITEMS.find(item => item.category === "card" && item.id === equipped.card);
          if (cardItem) playerCard.classList.add(cardItem.className);
          setPlayerBanner(playerCard, equipped.banner || null);
        }
      }
      const ranked = m.mode === "ranked" && !m.bot;
      $("matchHostRatingLabel").textContent = ranked ? "Ranked Elo" : "";
      $("matchGuestRatingLabel").textContent = m.bot ? `${m.bot.label} bot` : m.ghost ? "Ghost replay" : ranked ? "Ranked Elo" : "";
      $("matchHostRatingLabel").hidden = !ranked;
      $("matchGuestRatingLabel").hidden = !ranked && !m.bot && !m.ghost;
      $("matchHostElo").hidden = !ranked;
      $("matchGuestElo").hidden = !ranked;
      $("matchHostElo").textContent = ranked ? m.ratings.host : "";
      $("matchGuestElo").textContent = ranked ? m.ratings.guest : "";
      show("matchup");
      clearInterval(countdownTimer);
      let previousCountdown = null;
      const countdownDeadline = performance.now() + m.remainingMs;
      const updateCountdown = () => {
        const remaining = Math.max(0, Math.ceil((countdownDeadline - performance.now()) / 1000));
        $("matchCountdown").textContent = remaining || "";
        if (remaining && remaining !== previousCountdown) {
          playSound("countdown", { step: remaining });
          previousCountdown = remaining;
        }
        if (!remaining) clearInterval(countdownTimer);
      };
      updateCountdown();
      countdownTimer = setInterval(updateCountdown, 100);
      break;
    }
    case "start":
      playSound("countdownGo");
      clearInterval(countdownTimer);
      clearQuestionTicks();
      hideRoundTransition();
      role = m.role || role || "guest";
      practiceMode = Boolean(m.practice);
      queued = false;
      $("queueStatus").textContent = "";
      updateMatchControls();
      names = m.names; matchAvatars = m.avatars || matchAvatars; matchAvatarFrames = m.avatarFrames || matchAvatarFrames; matchPlayerCosmetics = m.playerCosmetics || matchPlayerCosmetics; show("game");
      $("n1").textContent = practiceMode ? `${names[role]} · Practice` : names[role] + " (you)";
      $("n2").textContent = names[opp()];
      $("gameAvatar2").closest(".game-player").hidden = practiceMode;
      setGameAvatar(1, matchAvatars[role], names[role], matchAvatarFrames[role]);
      setGameAvatar(2, matchAvatars[opp()], names[opp()], matchAvatarFrames[opp()]);
      setPlayerBanner($("gameAvatar1").closest(".game-player"), matchPlayerCosmetics[role]?.banner || null);
      setPlayerBanner($("gameAvatar2").closest(".game-player"), practiceMode ? null : matchPlayerCosmetics[opp()]?.banner || null);
      $("s1").textContent = `0/${m.total}`; $("s2").textContent = `0/${m.total}`;
      matchTotal = m.total || 5;
      roundPips = { host: [], guest: [] };
      renderRoundPips();
      questionStartingScores = { host: 0, guest: 0 };
      ownMatchFinished = false;
      reviewQuestions = [];
      $("questionCard").hidden = false; $("waitingCard").hidden = true; $("clock").hidden = false;
      $("formulaDrawer").hidden = true;
      $("formulaToggle").setAttribute("aria-expanded", "false");
      $("diagramToggle").hidden = true;
      applyQuestionDiagramPlacement();
      closeDiagramPopup();
      resetMatchChat();
      $("chatToggle").hidden = practiceMode;
      $("endChatToggle").hidden = true;
      clearSuddenDeath();
      clearTimeout(laughReactionTimer);
      $("gameReaction").hidden = true;
      $("laughButton").hidden = practiceMode;
      $("laughButton").disabled = practiceMode;
      $("note").textContent = ""; questionIndex = null; mine = null; lastAnswerMessage = "";
      $("practiceFeedback").hidden = true;
      $("practiceContinue").disabled = true;
      deadlineAt = null; graceEndsAt = null;
      break;
    case "progress":
      updateGameProgress(m.progress, m.scores, m.total);
      break;
    case "round_break":
      clearInterval(timer);
      clearQuestionTicks();
      $("questionCard").hidden = true;
      $("waitingCard").hidden = true;
      $("clock").hidden = true;
      $("laughButton").disabled = true;
      roundTransitionQuestionIndex = questionIndex;
      if (questionIndex !== null) {
        if (m.correctAnswers) {
          roundPips.host[questionIndex] = m.correctAnswers.host ? "correct" : m.timedOutAnswers?.host ? "timeout" : "wrong";
          roundPips.guest[questionIndex] = m.correctAnswers.guest ? "correct" : m.timedOutAnswers?.guest ? "timeout" : "wrong";
        }
        matchTotal = Math.max(matchTotal, m.total || 5);
        renderRoundPips();
      }
      if (m.practice) {
        flushPendingRubyRewards();
        break;
      }
      playSound("roundTransition");
      showRoundTransition(
        m.nextQuestion,
        m.total,
        m.scores,
        questionStartingScores,
        m.correctAnswers,
        m.durationMs,
        m.tiebreaker,
        m.timedOutAnswers,
        Boolean(m.final),
      );
      break;
    case "sudden_death":
      playSound("suddenDeath");
      startSuddenDeathCountdown(m.durationMs, m.remainingRole);
      break;
    case "laugh":
      playSound("laugh");
      showLaughReaction(m.name, m.emoteId || null);
      break;
    case "laugh_result":
      break;
    case "chat":
      appendChatMessage(m);
      break;
    case "chat_error":
      $("chatStatus").textContent = m.message;
      break;
    case "question": {
      hideRoundTransition();
      clearQuestionTicks();
      questionStartingScores = {
        [role]: Number.parseInt($("s1").textContent, 10) || 0,
        [opp()]: Number.parseInt($("s2").textContent, 10) || 0,
      };
      $("questionCard").hidden = false;
      $("waitingCard").hidden = true;
      $("laughButton").disabled = false;
      playSound(m.tiebreaker ? "tiebreaker" : "question");
      triggerQuestionEffect($("questionCard"), account?.equippedCosmetics?.questionEffect, "question");
      mine = null;
      deadlineAt = m.untimed || m.remainingMs == null ? null : performance.now() + m.remainingMs;
      graceEndsAt = null;
      questionDurationMs = m.untimed ? null : (m.durationMs || m.remainingMs || null);
      graceDurationMs = null;
      $("clock").hidden = false;
      $("questionCard").classList.remove("is-grace", "is-wrong-shake");
      if ($("tensionTrack")) {
        $("tensionTrack").hidden = Boolean(m.untimed || !questionDurationMs);
        $("tensionTrack").classList.remove("is-grace", "is-urgent");
        $("tensionFill").style.width = "100%";
      }
      $("note").textContent = "";
      $("practiceFeedback").hidden = true;
      $("practiceContinue").disabled = true;
      lastAnswerMessage = "";
      questionWarningPlayed = false;
      questionIndex = m.round;
      matchTotal = Math.max(matchTotal, m.total || 5);
      renderRoundPips();
      currentReviewQuestion = {
        prompt: m.text,
        t: m.t,
        choices: Array.isArray(m.choices) ? m.choices.slice() : [],
        diagram: m.diagram,
        topic: m.topic,
        unitKey: m.unitKey,
        unit: m.unit || "",
        playerAnswer: null,
        correctAnswer: null,
      };
      reviewQuestions.push(currentReviewQuestion);
      $("rd").textContent = m.tiebreaker ? "TIEBREAKER" : "Q " + (m.round + 1) + "/" + m.total;
      const questionType = m.t === "m" ? "MC" : "FRQ";
      $("qt").textContent = [m.subject, questionType, m.difficulty].filter(Boolean).join(" - ");
      renderFormulaPopup(m.topic, m.unitKey);
      $("q").textContent = formatPhysicsNotation(m.text, physicsNotation);
      closeDiagramPopup();
      applyQuestionDiagramPlacement();
      $("diagramToggle").hidden = !m.diagram;
      renderQuestionDiagram($("questionDiagramInline"), m.diagram, physicsNotation);
      renderQuestionDiagram($("diagramContent"), m.diagram, physicsNotation);
      $("clock").classList.remove("opponent-answered");
      const box = $("chs"); box.textContent = ""; box.hidden = m.t !== "m"; $("frq").hidden = m.t === "m";
      $("fv").classList.remove("ok", "no");
      if (m.t === "m") m.choices.forEach((t, i) => {
        const b = document.createElement("button");
        b.className = "ch"; b.textContent = formatPhysicsNotation(t, physicsNotation); b.onclick = () => answer(i); box.appendChild(b);
      });
      else { $("fv").value = ""; $("fv").disabled = false; $("fsub").disabled = false; $("fu").textContent = m.unit; $("fv").focus(); }
      clearInterval(timer);
      if (m.untimed || deadlineAt === null) {
        $("clock").textContent = "Untimed";
      } else {
        const updateQuestionClock = () => {
          const deadline = graceEndsAt ?? deadlineAt;
          const remaining = Math.max(0, deadline - performance.now());
          $("clock").textContent = fmt(remaining);
          if ($("tensionTrack") && !$("tensionTrack").hidden) {
            const windowMs = graceEndsAt !== null ? (graceDurationMs || 10_000) : (questionDurationMs || 1);
            const pct = Math.max(0, Math.min(100, (remaining / windowMs) * 100));
            $("tensionFill").style.width = `${pct.toFixed(1)}%`;
            $("tensionTrack").classList.toggle("is-urgent", graceEndsAt !== null || remaining <= 8_000);
          }
          if (remaining > 0 && mine === null && document.visibilityState === "visible") {
            if (remaining <= 5_000 && !questionWarningPlayed) {
              playSound("warning");
              questionWarningPlayed = true;
            }
          }
        };
        updateQuestionClock();
        scheduleQuestionTick();
        timer = setInterval(updateQuestionClock, 100);
      }
      break;
    }
    case "round_state": {
      graceEndsAt = m.graceRemainingMs === null
        ? null
        : performance.now() + m.graceRemainingMs;
      restartQuestionTickSchedule();
      if (m.graceRemainingMs !== null && graceDurationMs === null) {
        graceDurationMs = Math.max(1, m.graceRemainingMs);
        $("tensionTrack")?.classList.add("is-grace", "is-urgent");
        $("questionCard")?.classList.add("is-grace");
        if (mine === null) playSound("graceStart");
      }
      if (!practiceMode) {
        const opponentAnswer = m.answers[opp()];
        if (m.answers[role] === "locked") {
          if (!lastAnswerMessage) {
            $("note").textContent = opponentAnswer === "correct"
              ? `${names[opp()]} got it right; advancing soon.`
              : `Waiting for ${names[opp()]}…`;
          }
        } else if (opponentAnswer === "correct") {
          $("note").textContent = `${names[opp()]} got it right. Your time is limited.`;
        } else if (opponentAnswer === "locked") {
          $("note").textContent = m.timedOut?.[opp()]
            ? `${names[opp()]} ran out of time.`
            : `${names[opp()]} is incorrect.`;
        }
      }
      break;
    }
    case "answer_result": {
      if (currentReviewQuestion && m.questionIndex === questionIndex) {
        currentReviewQuestion.correctAnswer = m.answer;
        currentReviewQuestion.tolerance = m.tolerance;
      }
      if (!m.timedOut && !m.cheatViolation && currentReviewQuestion?.t === "m" && typeof mine === "number") {
        $("chs").children[mine]?.classList.add(m.correct ? "ok" : "no");
      } else if (!m.timedOut && !m.cheatViolation && currentReviewQuestion?.t === "f") {
        $("fv").classList.add(m.correct ? "ok" : "no");
      }
      if (practiceMode && currentReviewQuestion?.t === "m" && Number.isInteger(m.answer)) {
        $("chs").children[m.answer]?.classList.add("ok");
      }
      if (typeof m.questionIndex === "number") {
        roundPips[role][m.questionIndex] = m.correct ? "correct" : m.timedOut ? "timeout" : "wrong";
        renderRoundPips();
      }
      if (!m.timedOut) {
        if (m.correct) {
          playAnswerSound(m.soundId || account?.equippedCosmetics?.sound || null, false);
          triggerQuestionEffect($("questionCard"), account?.equippedCosmetics?.questionEffect, "correct");
        } else {
          playSound("answerIncorrect");
          clearTimeout(wrongShakeTimer);
          $("questionCard").classList.remove("is-wrong-shake");
          void $("questionCard").offsetWidth;
          $("questionCard").classList.add("is-wrong-shake");
          wrongShakeTimer = setTimeout(() => $("questionCard").classList.remove("is-wrong-shake"), 450);
        }
      }
      if (m.timedOut || m.cheatViolation) {
        if (m.timedOut) playSound("timeout");
        mine = m.cheatViolation ? "cheating" : "timed-out";
        $("chs").querySelectorAll("button").forEach(button => { button.disabled = true; });
        $("fv").disabled = true; $("fsub").disabled = true;
      }
      if (practiceMode) {
        clearInterval(timer);
        timer = null;
        renderPracticeFeedback(m);
      }
      lastAnswerMessage = m.correct
        ? (practiceMode ? "Correct!" : "Correct — waiting for the other player.")
        : m.cheatViolation
          ? `Cheating detected — wrong answer. ${names[opp()]} laughed at you 😂`
        : m.timedOut
          ? "Time's up."
          : "Incorrect.";
      $("note").textContent = practiceMode ? "" : lastAnswerMessage;
      if (m.timedOut) lastAnswerMessage = "";
      break;
    }
    case "ruby_balance":
      receiveRubyReward(m);
      break;
    case "rematch_requested":
      playSound("rematchRequest");
      $("rematchBtn").hidden = false;
      $("rematchBtn").disabled = false;
      $("rematchBtn").textContent = "Accept rematch";
      $("rematchStatus").textContent = `${names[opp()]} wants to play again.`;
      break;
    case "rematch_waiting":
      $("rematchBtn").hidden = false;
      $("rematchBtn").disabled = true;
      $("rematchBtn").textContent = "Waiting for opponent";
      $("rematchStatus").textContent = "Waiting for your opponent to accept the rematch…";
      break;
    case "rematch_cancelled":
      $("rematchBtn").hidden = false;
      $("rematchBtn").disabled = true;
      $("rematchBtn").textContent = "Rematch unavailable";
      $("rematchStatus").textContent = "The rematch request was canceled.";
      break;
    case "rematch_unavailable":
      $("rematchBtn").hidden = false;
      $("rematchBtn").disabled = true;
      $("rematchBtn").textContent = "Rematch unavailable";
      $("rematchStatus").textContent = "Your opponent is no longer available for a rematch.";
      break;
    case "opponent_answer":
      $("clock").classList.add("opponent-answered");
      if (questionIndex !== null) {
        roundPips[opp()][questionIndex] = m.correct ? "correct" : "wrong";
        renderRoundPips();
      }
      if (m.correct) {
        const beatMeToIt = m.answeredFirst !== false && mine === null;
        playAnswerSound(beatMeToIt ? (m.soundId || null) : null, true);
        if (m.opponentEffectId) triggerOpponentEffect(m.opponentEffectId, names[opp()], document.body);
      } else {
        playSound("opponentIncorrect");
      }
      break;
    case "end": {
      const wonMatch = m.winner && m.winner === role;
      playSound(m.winner ? (wonMatch ? "win" : "loss") : "draw");
      if (wonMatch && !Boolean(m.practice || practiceMode) && (Number(m.winStreak) || 0) >= 2) {
        setTimeout(() => playSound("streak"), 620);
      }
      clearInterval(timer);
      clearQuestionTicks();
      flushPendingRubyRewards();
      hideRoundTransition();
      clearSuddenDeath();
      clearTimeout(laughReactionTimer);
      $("laughButton").disabled = true;
      $("formulaDrawer").hidden = true;
      $("formulaToggle").setAttribute("aria-expanded", "false");
      closeDiagramPopup();
      $("diagramToggle").hidden = true;
      applyQuestionDiagramPlacement();
      $("fv").disabled = true; $("fsub").disabled = true;
      show("end");
      if (m.winner === role) {
        const winAnim = m.winnerWinAnimation || account?.equippedCosmetics?.winAnimation;
        if (winAnim) triggerWinAnimation($("end"), winAnim);
      } else if (m.winner) {
        if (m.winnerDefeatTaunt) {
          triggerDefeatTaunt(m.winnerDefeatTaunt, names[opp()], $("end"));
        } else if (m.winnerWinAnimation) {
          triggerWinAnimation($("end"), m.winnerWinAnimation);
        }
      }
      if (Array.isArray(m.questions)) reviewQuestions = m.questions;
      lastRunId = m.runId || null;
      lastWatchId = m.watchId || null;
      if ($("shareRunBtn")) {
        $("shareRunBtn").hidden = !lastRunId;
        $("shareRunBtn").textContent = "Challenge a friend · Beat my run";
      }
      if ($("shareWatchBtn")) {
        $("shareWatchBtn").hidden = !lastWatchId;
        $("shareWatchBtn").textContent = "Share match rewatch link";
      }
      if ($("shareRunStatus")) {
        $("shareRunStatus").hidden = true;
        $("shareRunStatus").textContent = "";
      }
      renderQuestionReview();
      $("reviewToggle").hidden = reviewQuestions.length === 0;
      $("reviewPanel").hidden = true;
      $("reviewToggle").textContent = "Review questions";
      $("reviewToggle").setAttribute("aria-expanded", "false");
      const my = m.scores[role], op = m.scores[opp()];
      const endedPractice = Boolean(m.practice || practiceMode);
      practiceMode = false;
      $("res").textContent = endedPractice
        ? `Practice complete · ${my}/${m.total}`
        : m.winner === role ? "Victory" : m.winner ? "Defeat" : "Draw";
      if ($("endFlavor")) {
        let flavor = "";
        if (endedPractice) {
          flavor = my === m.total ? `Clean sweep — ${my} for ${m.total}.` : "";
        } else if (m.winner === role) {
          if (my === m.total) flavor = "Clean sweep — not a single miss.";
          else if (m.total > 5) flavor = "Photo finish — clutch in sudden death.";
          else if (my - op >= 2) flavor = "Out-calculated.";
          else flavor = "Beat the clock.";
        } else if (m.winner) {
          flavor = m.total > 5 ? "Down to the wire — run it back." : "Check the solutions and run it back.";
        } else {
          flavor = "Dead even — neck and neck.";
        }
        $("endFlavor").textContent = flavor;
        $("endFlavor").hidden = !flavor;
      }
      const endStreak = Number(m.winStreak) || 0;
      $("endStreakPill").hidden = endedPractice || endStreak < 1;
      $("endStreakPill").textContent = endStreak >= 1 ? `🔥 ${endStreak} win streak` : "";
      $("endOpponentCard").hidden = endedPractice;
      $("endChatToggle").hidden = endedPractice;
      endOpponentUsername = m.opponentUsername || null;
      endOpponentBlocked = Boolean(m.opponentBlockedByMe);
      $("endSafetyActions").hidden = endedPractice || !endOpponentUsername || !account;
      $("blockOpponentBtn").textContent = endOpponentBlocked ? "Unblock player" : "Block player";
      if (endedPractice) setChatOpen(false);
      $("rematchBtn").hidden = !m.rematchAllowed;
      $("rematchBtn").disabled = false;
      $("rematchBtn").textContent = endedPractice ? "Practice again" : "Rematch";
      $("rematchStatus").textContent = "";
      if (!endedPractice && lastAnswerMessage.includes("laughed at you")) $("res").textContent += ` · ${lastAnswerMessage}`;
      $("en1").textContent = endedPractice ? `${names[role]} · Score` : names[role] + " (you)"; $("es1").textContent = `${my}/${m.total}`;
      $("en2").textContent = names[opp()]; $("es2").textContent = `${op}/${m.total}`;
      if (m.historySaved === false) $("res").textContent += " · history could not be saved";
      refreshAccount();
      break;
    }
    case "left":
      clearInterval(timer); clearQuestionTicks(); clearInterval(countdownTimer); hideRoundTransition(); clearSuddenDeath(); clearTimeout(laughReactionTimer); $("laughButton").disabled = true; resetMatchChat(); role = null; matchAvatarFrames = {}; matchPlayerCosmetics = {}; show("lobby"); msg("Your opponent left the match.");
      break;
  }
}

function answer(v) {
  if (mine != null || questionIndex == null) return;
  mine = v;
  clearQuestionTicks();
  playSound("answerSubmit");
  if (currentReviewQuestion) currentReviewQuestion.playerAnswer = v;
  [...$("chs").children].forEach((b, i) => { b.disabled = true; if (i === v) b.classList.add("sel"); });
  $("fv").disabled = true; $("fsub").disabled = true;
  $("note").textContent = "";
  send({ type: "answer", questionIndex, value: v });
}

function reportCheatViolation(reason) {
  if (practiceMode || mine != null || questionIndex == null || $("game").hidden || $("questionCard").hidden) return;
  mine = "cheating";
  if (currentReviewQuestion) currentReviewQuestion.playerAnswer = null;
  $("chs").querySelectorAll("button").forEach(button => { button.disabled = true; });
  $("fv").disabled = true; $("fsub").disabled = true;
  $("note").textContent = reason === "paste"
    ? "Pasting into an answer field counts as a wrong answer."
    : "Leaving the game tab counts as a wrong answer.";
  send({ type: "cheat_violation", questionIndex, reason });
}

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") reportCheatViolation("window_hidden");
});
$("fv").addEventListener("paste", event => {
  if (practiceMode || mine != null || questionIndex == null) return;
  event.preventDefault();
  reportCheatViolation("paste");
});

$("create").onclick = () => {
  if (!ready) return msg("Not connected yet.");
  msg();
  const u = [...document.querySelectorAll("#units input:checked")].map(x => x.value).join("");
  if (!u) return msg("Pick at least one unit.");
  send({
    type: "create",
    name: playerName(),
    units: u,
    mode: document.querySelector("#modes input:checked").value,
    topics: getOnlineTopicScope(),
  });
};
$("modes").onchange = updateSelectedModeInfo;
$("units").addEventListener("change", updateSubjectSummary);
$("onlineTab").onclick = () => { playSound("uiClick"); setLobbySection("online"); };
$("botTab").onclick = () => { playSound("uiClick"); setLobbySection("bot"); };
$("playersTab").onclick = () => { playSound("uiClick"); setLobbySection("players"); };
$("practiceTab").onclick = () => { playSound("uiClick"); setLobbySection("practice"); };
$("coursePhysics1").onclick = () => { playSound("uiClick"); setActiveCourse("physics1"); };
$("coursePrecalc12").onclick = () => { playSound("uiClick"); setActiveCourse("precalc12"); };
updateCourseSwitcherUi();
$("botSubject").addEventListener("change", () => renderTopicPicker("bot"));
$("practiceSubject").addEventListener("change", () => renderTopicPicker("practice"));
$("botWeakestBtn").onclick = () => targetWeakestForMode("bot");
$("practiceWeakestBtn").onclick = () => targetWeakestForMode("practice");
$("practiceTimer").addEventListener("input", () => {
  const preset = PRACTICE_TIMER_PRESETS[Number($("practiceTimer").value)];
  if (!preset) throw new RangeError("Invalid practice timer slider value.");
  $("practiceTimerValue").textContent = preset.label;
  $("practiceTimer").setAttribute("aria-valuetext", preset.label);
});
$("practiceTimer").dispatchEvent(new Event("input"));
$("practiceBtn").onclick = () => {
  if (!ready || !account) return;
  msg();
  const u = $("practiceSubject").value;
  if (!u) return msg("Pick a subject.");
  const timer = PRACTICE_TIMER_PRESETS[Number($("practiceTimer").value)];
  if (!timer) return msg("Choose a valid practice timer.");
  const selectedTopics = [...$("practiceTopics").querySelectorAll("input:checked")]
    .map(input => input.value);
  send({ type: "practice", units: u, timer: timer.value, topics: selectedTopics });
};
const {
  renderFormulaPopup,
  updateCurrentQuestionNotation,
  openDiagramPopup,
  closeDiagramPopup,
  applyQuestionDiagramPlacement,
  bindPopupEvents,
} = createMatchPopups({
  $,
  getCurrentReviewQuestion: () => currentReviewQuestion,
  getPhysicsNotation: () => physicsNotation,
  renderQuestionReview: (...args) => renderQuestionReview(...args),
  playSound,
});
bindPopupEvents();

const {
  resetMatchChat,
  setChatOpen,
  appendChatMessage,
  bindChatEvents,
} = createMatchChat({
  $,
  getRole: () => role,
  send,
  playSound,
});
bindChatEvents();
$("queueBtn").onclick = () => {
  if (!ready || !account) return;
  msg();
  if (queued) {
    send({ type: "unqueue" });
    return;
  }
  const u = [...document.querySelectorAll("#units input:checked")].map(x => x.value).join("");
  if (!u) return msg("Pick at least one unit.");
  send({
    type: "queue",
    units: u,
    mode: document.querySelector("#modes input:checked").value,
    topics: getOnlineTopicScope(),
  });
};
$("botMatchBtn").onclick = () => {
  if (!ready || !account) return;
  msg();
  const u = $("botSubject").value;
  if (!u) return msg("Pick a subject.");
  const selectedTopics = [...$("botTopics").querySelectorAll("input:checked")]
    .map(input => input.value);
  send({ type: "bot", units: u, difficulty: $("botDifficulty").value, topics: selectedTopics });
};
$("join").onclick = () => {
  if (!ready) return msg("Not connected yet.");
  msg();
  const c = $("joinCode").value.trim().toUpperCase();
  if (c.length !== 4) return msg("Enter the 4-letter code.");
  send({ type: "join", name: playerName(), code: c });
};
$("fsub").onclick = () => {
  const v = parseFloat($("fv").value);
  if (!isFinite(v)) { $("note").textContent = "Enter a number."; return; }
  answer(v);
};
$("practiceContinue").onclick = () => {
  if (!practiceMode || $("practiceContinue").disabled || !currentReviewQuestion) return;
  $("practiceContinue").disabled = true;
  send({ type: "practice_continue", questionIndex });
};
$("laughButton").onclick = () => {
  if ($("laughButton").disabled) return;
  send({ type: "laugh" });
  $("laughButton").disabled = true;
  setTimeout(() => {
    if (!$("game").hidden && $("roundTransition").hidden && !ownMatchFinished) {
      $("laughButton").disabled = false;
    }
  }, 2000);
};
$("rematchBtn").onclick = () => {
  if ($("rematchBtn").disabled) return;
  playSound("rematchRequest");
  $("rematchBtn").disabled = true;
  $("rematchBtn").textContent = "Waiting for opponent";
  $("rematchStatus").textContent = "Waiting for your opponent to accept the rematch…";
  send({ type: "rematch" });
};
$("fv").onkeydown = e => { if (e.key === "Enter") $("fsub").click(); };
$("reviewToggle").onclick = () => {
  toggleQuestionReview($("reviewToggle"), $("reviewPanel"));
};
$("shareRunBtn").onclick = async () => {
  if (!lastRunId) return;
  const runUrl = `${location.origin}/?run=${encodeURIComponent(lastRunId)}`;
  try {
    if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(runUrl);
    playSound("copyLink");
    $("shareRunBtn").textContent = "Challenge link copied!";
    $("shareRunStatus").textContent = `Share this link: ${runUrl}`;
  } catch {
    $("shareRunStatus").textContent = `Copy this link: ${runUrl}`;
  }
  $("shareRunStatus").hidden = false;
  setTimeout(() => {
    if ($("shareRunBtn")) $("shareRunBtn").textContent = "Challenge a friend · Beat my run";
  }, 2400);
};
$("shareWatchBtn").onclick = async () => {
  if (!lastWatchId) return;
  const watchUrl = `${location.origin}/replay/${encodeURIComponent(lastWatchId)}`;
  try {
    if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(watchUrl);
    playSound("copyLink");
    $("shareWatchBtn").textContent = "Rewatch link copied!";
    $("shareRunStatus").textContent = `Share rewatch link: ${watchUrl}`;
  } catch {
    $("shareRunStatus").textContent = `Copy rewatch link: ${watchUrl}`;
  }
  $("shareRunStatus").hidden = false;
  setTimeout(() => {
    if ($("shareWatchBtn")) $("shareWatchBtn").textContent = "Share match rewatch link";
  }, 2400);
};
$("acceptChallengeBtn").onclick = () => {
  if (!ready || !account || !pendingChallengeRunId) return;
  msg();
  send({ type: "challenge_run", runId: pendingChallengeRunId });
};
$("dismissChallengeBtn").onclick = () => {
  pendingChallengeRunId = null;
  $("challengeRunBanner").hidden = true;
  const url = new URL(location.href);
  url.searchParams.delete("run");
  history.replaceState(null, "", url.pathname + url.search + url.hash);
  updateMatchControls();
};
$("waitingReviewToggle").onclick = () => {
  toggleQuestionReview($("waitingReviewToggle"), $("waitingReviewPanel"));
};
$("again").onclick = () => {
  if (!$("rematchBtn").hidden) send({ type: "cancel_rematch" });
  resetRematch();
  resetMatchChat();
  role = null; names = {}; matchAvatarFrames = {}; matchPlayerCosmetics = {}; show("lobby");
};

async function reconnectAfterAuth() {
  await new Promise(resolve => setTimeout(resolve, 50));
  connect();
}

function setAuthMode(mode) {
  authMode = mode;
  $("loginTab").classList.toggle("active", mode === "login");
  $("registerTab").classList.toggle("active", mode === "register");
  $("authTabs").hidden = profileSetupRequired;
  $("authSubmit").textContent = profileSetupRequired ? "Finish profile" : mode === "login" ? "Sign in" : "Create account";
  $("email").autocomplete = authMode === "login" ? "username" : "email";
  $("password").autocomplete = authMode === "login" ? "current-password" : "new-password";
  $("usernameLabel").hidden = authEnabled && mode === "login" && !profileSetupRequired;
  $("emailLabel").hidden = !authEnabled || profileSetupRequired;
  $("passwordLabel").hidden = profileSetupRequired;
  $("googleAuthDivider").hidden = !authEnabled || profileSetupRequired;
  $("googleSignIn").hidden = !authEnabled || profileSetupRequired;
  $("username").required = !authEnabled || mode === "register" || profileSetupRequired;
  $("email").required = authEnabled && !profileSetupRequired;
  $("password").minLength = authEnabled ? 8 : 6;
  $("authMsg").textContent = "";
  $("authMsg").classList.remove("success");
}
$("loginTab").onclick = () => setAuthMode("login");
$("registerTab").onclick = () => setAuthMode("register");
$("authSubmit").onclick = submitAuth;
$("googleSignIn").onclick = async () => {
  const button = $("googleSignIn");
  button.disabled = true;
  $("authMsg").textContent = "";
  try {
    if (!authEnabled || !authClient) throw new Error("Google sign-in is unavailable.");
    const result = await authClient.signIn.social({
      provider: "google",
      callbackURL: location.origin,
    });
    if (result?.error) throw new Error(result.error.message || "Google sign-in failed.");
  } catch (error) {
    $("authMsg").textContent = error.message || "Google sign-in failed.";
  } finally {
    button.disabled = false;
  }
};
$("guestLinkAccount").onclick = () => {
  $("signedInView").hidden = true;
  $("signedOutView").hidden = false;
  $("guestAuthNotice").hidden = false;
  setAuthMode("login");
};
$("guestBack").onclick = () => showAccount(account);
$("logout").onclick = async () => {
  try {
    if (authEnabled) {
      const { error } = await authClient.signOut();
      if (error) throw new Error(error.message || "Sign out failed.");
      authSessionActive = false;
      profileSetupRequired = false;
      setAuthMode("login");
    }
    await api("/api/logout", { method: "POST", body: "{}" });
    showAccount((await api("/api/me")).user);
    if (ws) ws.close();
    await reconnectAfterAuth();
  } catch (error) { $("authMsg").textContent = error.message; }
};
$("reportOpponentBtn").onclick = () => {
  if (endOpponentUsername) openReportDialog(endOpponentUsername);
};
$("blockOpponentBtn").onclick = async () => {
  if (!endOpponentUsername) return;
  const button = $("blockOpponentBtn");
  button.disabled = true;
  try {
    const result = await togglePlayerBlock(endOpponentUsername, endOpponentBlocked);
    endOpponentBlocked = result.blocked;
    button.textContent = endOpponentBlocked ? "Unblock player" : "Block player";
    $("rematchStatus").textContent = endOpponentBlocked
      ? `${endOpponentUsername} is blocked. They cannot match or chat with you.`
      : `${endOpponentUsername} is unblocked.`;
  } catch (error) {
    $("rematchStatus").textContent = error.message;
  } finally {
    button.disabled = false;
  }
};
$("accountBtn").onclick = () => {
  const open = $("accountDropdown").hidden;
  $("accountDropdown").hidden = !open;
  $("accountBtn").setAttribute("aria-expanded", String(open));
};
document.addEventListener("click", event => {
  if (!event.target.closest(".account-menu")) {
    $("accountDropdown").hidden = true;
    $("accountBtn").setAttribute("aria-expanded", "false");
  }
});
async function loadChallengeRunBanner() {
  if (!pendingChallengeRunId) return;
  try {
    const { run } = await api(`/api/runs/${encodeURIComponent(pendingChallengeRunId)}`);
    const avatar = $("challengeRunAvatar");
    avatar.replaceChildren();
    setAvatarFrame(avatar, run.avatarFrame || null);
    if (run.avatar) {
      const image = document.createElement("img");
      image.src = run.avatar;
      image.alt = "";
      image.onerror = () => {
        image.remove();
        avatar.textContent = run.username.slice(0, 1).toUpperCase();
      };
      avatar.append(image);
    } else {
      avatar.textContent = run.username.slice(0, 1).toUpperCase();
    }
    $("challengeRunTitle").textContent = `Beat ${run.username}'s run`;
    const totalSec = (Number(run.totalTimeMs || 0) / 1000).toFixed(1);
    $("challengeRunMeta").textContent = `${run.subject} · ${run.score}/${run.total} correct · ${totalSec}s total`;
    $("challengeRunBanner").hidden = false;
    updateMatchControls();
  } catch (error) {
    pendingChallengeRunId = null;
    $("challengeRunBanner").hidden = true;
    const url = new URL(location.href);
    url.searchParams.delete("run");
    history.replaceState(null, "", url.pathname + url.search + url.hash);
    msg(error.message);
  }
}

async function initialize() {
  try {
    const config = await api("/api/config");
    authEnabled = config.authEnabled;
    if (authEnabled) {
      if (!config.authUrl) throw new Error("Neon Auth is enabled but its URL is missing.");
      authClient = createAuthClient(config.authUrl);
    }
    setAuthMode(authMode);
    updateSoundToggle();
    const query = new URLSearchParams(location.search);
    const authRedirectError = query.get("error");
    const accountDeleted = query.get("accountDeleted");
    if (authRedirectError) query.delete("error");
    if (accountDeleted) query.delete("accountDeleted");
    if (authRedirectError || accountDeleted) {
      const queryString = query.toString();
      history.replaceState(null, "", `${location.pathname}${queryString ? `?${queryString}` : ""}${location.hash}`);
    }
    const deletionToken = query.get("accountDeletion");
    let deletionMessage = "";
    if (deletionToken) {
      try {
        await completeAccountDeletion(deletionToken);
        history.replaceState(null, "", location.pathname + location.hash);
        deletionMessage = "Your account, profile, and match history were deleted.";
      } catch (error) {
        deletionMessage = error.message;
      }
    } else if (accountDeleted === "guest") {
      deletionMessage = "Your guest profile and saved progress were deleted.";
    } else if (accountDeleted === "account") {
      deletionMessage = "Your account, profile, and match history were deleted.";
    }
    await Promise.all([refreshAccount(), loadChallengeRunBanner()]);
    if (authRedirectError) {
      $("accountDropdown").hidden = false;
      $("accountBtn").setAttribute("aria-expanded", "true");
      $("accountActionMsg").textContent = authRedirectError === "account_not_linked"
        ? "Account already exists, link in settings first"
        : "Google sign-in did not finish. Neon creates an account when no user matches; for an existing account, sign in with its current method and connect Google in Settings.";
      $("accountActionMsg").classList.remove("success");
    }
    if (deletionMessage) {
      $("accountDropdown").hidden = false;
      $("accountBtn").setAttribute("aria-expanded", "true");
      const message = account ? $("accountActionMsg") : $("authMsg");
      message.textContent = deletionMessage;
      message.classList.toggle("success", deletionMessage.startsWith("Your account,") || deletionMessage.startsWith("Your guest profile"));
    }
    await connect();
  } catch (error) {
    $("conn").textContent = "Could not initialize the app.";
    $("msg").textContent = error.message;
  }
}

setLobbySection("online");
const ghostUsername = new URLSearchParams(location.search).get("ghost");
if (ghostUsername) {
  $("playerSearch").value = ghostUsername.slice(0, 32);
  setLobbySection("players");
}
initialize();
