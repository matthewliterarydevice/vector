import { createAuthClient } from "@neon/auth";

const $ = id => document.getElementById(id);
let ws, role = null, names = {}, units = {}, modes = {}, mine = null, t0 = 0, timer = null, ready = false;
let account = null, authMode = "login", queued = false, countdownTimer = null;
let authEnabled = false, authClient = null, authSessionActive = false, profileSetupRequired = false, audioContext = null;
let reviewQuestions = [], currentReviewQuestion = null;
let soundEnabled = true;
try { soundEnabled = localStorage.getItem("vector_sound") !== "off"; } catch {}

async function getAuthToken() {
  const { data, error } = await authClient.getSession();
  if (error) throw new Error(error.message || "Could not retrieve the sign-in session.");
  return data?.session?.token ?? null;
}

function updateSoundToggle() {
  $("soundToggle").textContent = `Sound: ${soundEnabled ? "On" : "Off"}`;
  $("soundToggle").setAttribute("aria-pressed", String(soundEnabled));
}

function playSound(kind) {
  if (!soundEnabled || !audioContext) return;
  const tones = {
    question: [520],
    start: [523, 659, 784],
    win: [660, 880],
    loss: [330, 247],
  }[kind] || [];
  const now = audioContext.currentTime;
  tones.forEach((frequency, index) => {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const onset = now + index * 0.11;
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, onset);
    gain.gain.exponentialRampToValueAtTime(0.12, onset + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, onset + 0.2);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(onset);
    oscillator.stop(onset + 0.21);
  });
}

document.addEventListener("pointerdown", () => {
  if (!soundEnabled) return;
  const AudioContextType = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextType) return;
  audioContext ||= new AudioContextType();
  if (audioContext.state === "suspended") audioContext.resume();
});

function show(id) {
  document.body.dataset.s = id;
  for (const s of ["lobby", "wait", "matchup", "game", "end"]) $(s).hidden = s !== id;
  window.scrollTo(0, 0);
}
function setLobbySection(section) {
  const botSelected = section === "bot";
  $("onlineTab").classList.toggle("active", !botSelected);
  $("botTab").classList.toggle("active", botSelected);
  $("onlineTab").setAttribute("aria-selected", String(!botSelected));
  $("botTab").setAttribute("aria-selected", String(botSelected));
  $("onlineSection").hidden = botSelected;
  $("botSection").hidden = !botSelected;
}
function msg(t) { $("msg").textContent = t || ""; }
function send(o) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); }
function fmt(ms) { const s = ms / 1000; return Math.floor(s / 60) + ":" + (s % 60).toFixed(1).padStart(4, "0"); }
function opp() { return role === "host" ? "guest" : "host"; }
function playerName() { return account.username; }

function setMatchupAvatar(side, src, name) {
  const image = $(`match${side}Avatar`);
  const fallback = $(`match${side}Fallback`);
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

function updateMatchControls() {
  const canPlay = ready && Boolean(account);
  $("create").disabled = !canPlay || queued;
  $("join").disabled = !canPlay || queued;
  $("queueBtn").disabled = !canPlay;
  $("botMatchBtn").disabled = !canPlay || queued;
  $("queueBtn").textContent = queued ? "Cancel quick-match search" : "Find a quick match";
  $("conn").textContent = !ready ? "Connecting…" : canPlay ? "Connected" : "Sign in to create or join a match.";
}

function updateSelectedModeInfo() {
  const selectedMode = document.querySelector("#modes input:checked")?.value;
  const ratingInfo = $("rankedRatingInfo");
  ratingInfo.hidden = selectedMode !== "ranked";
  if (selectedMode === "ranked") {
    ratingInfo.textContent = account
      ? `Your Ranked rating: ${account.stats.rating} Elo`
      : "Sign in to see your Ranked rating.";
  }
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
  const body = await response.json();
  if (!response.ok) {
    const error = new Error(body.error || "Request failed.");
    error.status = response.status;
    throw error;
  }
  return body;
}

function showAccount(user) {
  account = user;
  const signedIn = Boolean(user);
  $("signedOutView").hidden = signedIn;
  $("signedInView").hidden = !signedIn;
  if (signedIn) {
    $("profileName").textContent = user.username;
    $("profileLink").href = `/profile/${encodeURIComponent(user.username)}`;
    $("profileFallback").textContent = user.username.slice(0, 1).toUpperCase();
    $("avatarFallback").textContent = user.username.slice(0, 1).toUpperCase();
    $("statGames").textContent = user.stats.games;
    $("statWins").textContent = user.stats.wins;
    $("statLosses").textContent = user.stats.losses;
    $("statDraws").textContent = user.stats.draws;
    $("statRating").textContent = user.stats.rating;
    $("rankedRecord").textContent = `${user.stats.rankedWins} wins \u00b7 ${user.stats.rankedLosses} losses`;
    for (const imgId of ["avatarImage", "profileAvatar"]) {
      const img = $(imgId);
      img.hidden = !user.avatar;
      if (user.avatar) img.src = user.avatar;
    }
    $("profileFallback").hidden = Boolean(user.avatar);
    $("avatarFallback").hidden = Boolean(user.avatar);
  } else {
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
        return showAccount(null);
      }
      try {
        showAccount((await api("/api/me")).user);
      } catch (profileError) {
        if (profileError.status !== 404) throw profileError;
        const username = String(data.user.name || "").trim();
        try {
          if (!/^[A-Za-z0-9_-]{3,16}$/.test(username)) {
            throw new Error("Choose a player username to finish setting up your profile.");
          }
          showAccount((await api("/api/profile/claim", {
            method: "POST",
            body: JSON.stringify({ username }),
          })).user);
          profileSetupRequired = false;
        } catch (claimError) {
          if (claimError.status !== 403 && claimError.status !== 409 && !/Choose a player username/.test(claimError.message)) {
            throw claimError;
          }
          profileSetupRequired = true;
          showAccount(null);
          setAuthMode("register");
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
          body: JSON.stringify({ username, legacyPassword: $("legacyPassword").value }),
        });
        profileSetupRequired = false;
        showAccount(profile.user);
        $("legacyPassword").value = "";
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
            legacyPassword: $("legacyPassword").value,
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
      $("legacyPassword").value = "";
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
    ready = false; queued = false; clearInterval(timer);
    clearInterval(countdownTimer);
    $("queueStatus").textContent = "";
    $("conn").textContent = "Disconnected. Reload the page to reconnect.";
    updateMatchControls();
    if (document.body.dataset.s !== "end") { show("lobby"); msg("Connection lost."); }
  };
}

function buildChips() {
  $("units").innerHTML = Object.entries(units).map(([k, n]) =>
    `<label><input type="checkbox" value="${k}">${n}</label>`).join("");
  $("modes").innerHTML = Object.entries(modes).map(([k, n]) =>
    `<label><input type="radio" name="mode" value="${k}"${k === "casual" ? " checked" : ""}>${n}</label>`).join("");
  updateSelectedModeInfo();
}

function renderQuestionReview() {
  const panel = $("reviewPanel");
  panel.replaceChildren();
  reviewQuestions.forEach((question, index) => {
    const item = document.createElement("article");
    item.className = "review-item";
    const heading = document.createElement("h2");
    heading.textContent = question.tiebreaker ? "Tiebreaker" : `Question ${index + 1}`;
    item.appendChild(heading);

    const prompt = document.createElement("p");
    prompt.className = "review-question";
    prompt.textContent = question.prompt;
    item.appendChild(prompt);

    if (question.t === "m") {
      const choices = document.createElement("ol");
      choices.className = "review-choices";
      question.choices.forEach((choice, choiceIndex) => {
        const option = document.createElement("li");
        option.textContent = choice;
        if (choiceIndex === question.correctAnswer) option.className = "correct";
        choices.appendChild(option);
      });
      item.appendChild(choices);
    }

    const formatAnswer = value => {
      if (question.t === "m") return question.choices[value] ?? "Answer unavailable";
      return `${value}${question.unit ? ` ${question.unit}` : ""}`;
    };
    const playerAnswer = document.createElement("p");
    playerAnswer.className = "review-answer";
    playerAnswer.textContent = `Your answer: ${question.playerAnswer == null ? "No answer submitted" : formatAnswer(question.playerAnswer)}`;
    if (question.playerAnswer != null && question.correctAnswer != null) {
      const correct = question.t === "m"
        ? question.playerAnswer === question.correctAnswer
        : Math.abs(question.playerAnswer - question.correctAnswer) <=
          (question.tolerance || 0) * Math.abs(question.correctAnswer);
      playerAnswer.classList.add(correct ? "correct" : "incorrect");
    }
    item.appendChild(playerAnswer);

    const correctAnswer = document.createElement("p");
    correctAnswer.className = "review-answer correct";
    correctAnswer.textContent = `Correct answer: ${question.correctAnswer == null ? "Unavailable" : formatAnswer(question.correctAnswer)}`;
    item.appendChild(correctAnswer);
    panel.appendChild(item);
  });
}

function handle(m) {
  switch (m.type) {
    case "hello":
      units = m.units; modes = m.modes; ready = true; buildChips();
      $("onlineCount").textContent = m.online || 0;
      showAccount(m.account);
      break;
    case "presence":
      $("onlineCount").textContent = m.online;
      break;
    case "queued":
      queued = true;
      $("queueStatus").textContent = `Searching for a ${modes[m.mode]} opponent…`;
      updateMatchControls();
      break;
    case "queue_cancelled":
      queued = false;
      $("queueStatus").textContent = "";
      updateMatchControls();
      break;
    case "error": msg(m.message); break;
    case "created":
      role = "host"; show("wait"); $("wcode").textContent = m.code;
      $("wset").textContent = units[m.units] + " \u00b7 " + modes[m.mode] +
        " \u00b7 " + m.total + " questions (2 multiple choice, 2 free response)";
      break;
    case "matchup": {
      playSound("start");
      reviewQuestions = [];
      currentReviewQuestion = null;
      $("reviewPanel").replaceChildren();
      $("reviewPanel").hidden = true;
      $("reviewToggle").hidden = true;
      $("reviewToggle").textContent = "Review questions";
      $("reviewToggle").setAttribute("aria-expanded", "false");
      role = m.role;
      names = m.names;
      $("matchMode").textContent = `${modes[m.mode].toUpperCase()} MATCH`;
      $("matchHost").textContent = names.host;
      $("matchGuest").textContent = names.guest;
      setMatchupAvatar("Host", m.avatars?.host, names.host);
      setMatchupAvatar("Guest", m.avatars?.guest, names.guest);
      const ranked = m.mode === "ranked" && !m.bot;
      $("matchHostRatingLabel").textContent = m.bot ? "Casual match" : "Ranked Elo";
      $("matchGuestRatingLabel").textContent = m.bot ? `${m.bot.label} bot` : "Ranked Elo";
      $("matchHostRatingLabel").hidden = !ranked && !m.bot;
      $("matchGuestRatingLabel").hidden = !ranked && !m.bot;
      $("matchHostElo").hidden = !ranked;
      $("matchGuestElo").hidden = !ranked;
      $("matchHostElo").textContent = ranked ? m.ratings.host : "";
      $("matchGuestElo").textContent = ranked ? m.ratings.guest : "";
      show("matchup");
      clearInterval(countdownTimer);
      const updateCountdown = () => {
        const remaining = Math.max(0, Math.ceil((m.startsAt - Date.now()) / 1000));
        $("matchCountdown").textContent = remaining || "GO!";
        if (!remaining) clearInterval(countdownTimer);
      };
      updateCountdown();
      countdownTimer = setInterval(updateCountdown, 100);
      break;
    }
    case "start":
      clearInterval(countdownTimer);
      role = m.role || role || "guest";
      queued = false;
      $("queueStatus").textContent = "";
      updateMatchControls();
      names = m.names; show("game");
      $("n1").textContent = names[role] + " (you)"; $("n2").textContent = names[opp()];
      $("s1").textContent = 0; $("s2").textContent = 0;
      break;
    case "question": {
      playSound("question");
      mine = null; $("note").textContent = "";
      currentReviewQuestion = {
        prompt: m.text,
        t: m.t,
        choices: Array.isArray(m.choices) ? m.choices.slice() : [],
        unit: m.unit || "",
        tiebreaker: Boolean(m.tiebreaker),
        playerAnswer: null,
        correctAnswer: null,
      };
      reviewQuestions.push(currentReviewQuestion);
      $("rd").textContent = m.tiebreaker ? "Tiebreaker" : "Q " + (m.round + 1) + "/" + m.total;
      const subject = m.subject ? " \u00b7 " + m.subject : "";
      const difficulty = m.difficulty ? " \u00b7 " + m.difficulty : "";
      const mode = modes[m.mode] ? modes[m.mode].toUpperCase() + " \u00b7 " : "";
      $("qt").textContent = m.tiebreaker
        ? mode + "Tiebreaker \u00b7 " + (m.t === "m" ? "Multiple choice" : "Free response") + difficulty + subject
        : mode + (m.t === "m" ? "Multiple choice" : "Free response") + difficulty + subject + " \u00b7 " + (m.round + 1) + " of " + m.total;
      $("q").textContent = m.text;
      const box = $("chs"); box.textContent = ""; box.hidden = m.t !== "m"; $("frq").hidden = m.t === "m";
      if (m.t === "m") m.choices.forEach((t, i) => {
        const b = document.createElement("button");
        b.className = "ch"; b.textContent = t; b.onclick = () => answer(i); box.appendChild(b);
      });
      else { $("fv").value = ""; $("fv").disabled = false; $("fsub").disabled = false; $("fu").textContent = m.unit; $("fv").focus(); }
      t0 = performance.now(); clearInterval(timer);
      timer = setInterval(() => { $("clock").textContent = fmt(performance.now() - t0); }, 100);
      break;
    }
    case "locked": $("note").textContent = "Answer locked. Waiting for your opponent\u2026"; break;
    case "reveal": {
      playSound(m.winner ? (m.winner === role ? "win" : "loss") : "question");
      if (currentReviewQuestion) {
        currentReviewQuestion.correctAnswer = m.answer;
        currentReviewQuestion.tolerance = m.tolerance;
      }
      clearInterval(timer);
      if (m.ms != null) $("clock").textContent = fmt(m.ms);
      $("s1").textContent = m.scores[role]; $("s2").textContent = m.scores[opp()];
      $("fv").disabled = true; $("fsub").disabled = true;
      if (m.t === "m") [...$("chs").children].forEach((b, i) => {
        b.disabled = true; b.classList.remove("sel");
        if (i === m.answer) b.classList.add("ok"); else if (i === mine) b.classList.add("no");
      });
      const on = names[opp()];
      let t = m.winner === role
        ? (m.ms == null ? "Your opponent answered incorrectly. You take the point." : "Correct and fastest. You take the point.")
        : m.winner
        ? (m.ms == null ? "Incorrect answer. " + on + " takes the point." : on + " answered correctly first.")
        : "Nobody got it. No point.";
      if (m.t === "f") t += " Correct answer: " + m.answer + " " + m.unit + ".";
      $("note").textContent = t;
      break;
    }
    case "end": {
      clearInterval(timer); show("end");
      renderQuestionReview();
      $("reviewToggle").hidden = reviewQuestions.length === 0;
      $("reviewPanel").hidden = true;
      $("reviewToggle").textContent = "Review questions";
      $("reviewToggle").setAttribute("aria-expanded", "false");
      const my = m.scores[role], op = m.scores[opp()];
      $("res").textContent = my > op ? "Victory" : my < op ? "Defeat" : "Draw";
      $("en1").textContent = names[role] + " (you)"; $("es1").textContent = my;
      $("en2").textContent = names[opp()]; $("es2").textContent = op;
      if (m.historySaved === false) $("res").textContent += " · history could not be saved";
      refreshAccount();
      break;
    }
    case "left":
      clearInterval(timer); clearInterval(countdownTimer); role = null; show("lobby"); msg("Your opponent left the match.");
      break;
  }
}

function answer(v) {
  if (mine != null) return;
  mine = v;
  if (currentReviewQuestion) currentReviewQuestion.playerAnswer = v;
  [...$("chs").children].forEach((b, i) => { b.disabled = true; if (i === v) b.classList.add("sel"); });
  $("fv").disabled = true; $("fsub").disabled = true;
  $("note").textContent = "Answer sent\u2026";
  send({ type: "answer", value: v });
}

$("create").onclick = () => {
  if (!ready) return msg("Not connected yet.");
  msg();
  const u = [...document.querySelectorAll("#units input:checked")].map(x => x.value).join("");
  if (!u) return msg("Pick at least one unit.");
  send({ type: "create", name: playerName(), units: u, mode: document.querySelector("#modes input:checked").value });
};
$("modes").onchange = updateSelectedModeInfo;
$("onlineTab").onclick = () => setLobbySection("online");
$("botTab").onclick = () => setLobbySection("bot");
$("queueBtn").onclick = () => {
  if (!ready || !account) return;
  msg();
  if (queued) {
    send({ type: "unqueue" });
    return;
  }
  const u = [...document.querySelectorAll("#units input:checked")].map(x => x.value).join("");
  if (!u) return msg("Pick at least one unit.");
  send({ type: "queue", units: u, mode: document.querySelector("#modes input:checked").value });
};
$("botMatchBtn").onclick = () => {
  if (!ready || !account) return;
  msg();
  const u = [...document.querySelectorAll("#units input:checked")].map(x => x.value).join("");
  if (!u) return msg("Pick at least one unit.");
  send({ type: "bot", units: u, difficulty: $("botDifficulty").value });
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
$("fv").onkeydown = e => { if (e.key === "Enter") $("fsub").click(); };
$("reviewToggle").onclick = () => {
  const panel = $("reviewPanel");
  panel.hidden = !panel.hidden;
  const expanded = !panel.hidden;
  $("reviewToggle").setAttribute("aria-expanded", String(expanded));
  $("reviewToggle").textContent = expanded ? "Hide question review" : "Review questions";
  if (expanded) panel.scrollIntoView({ block: "start" });
};
$("again").onclick = () => { role = null; names = {}; show("lobby"); };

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
  $("password").autocomplete = authMode === "login" ? "current-password" : "new-password";
  $("usernameLabel").hidden = authEnabled && mode === "login" && !profileSetupRequired;
  $("emailLabel").hidden = !authEnabled || profileSetupRequired;
  $("legacyPasswordLabel").hidden = !authEnabled || (mode !== "register" && !profileSetupRequired);
  $("passwordLabel").hidden = profileSetupRequired;
  $("username").required = !authEnabled || mode === "register" || profileSetupRequired;
  $("email").required = authEnabled && !profileSetupRequired;
  $("password").minLength = authEnabled ? 8 : 6;
  $("authMsg").textContent = "";
}
$("loginTab").onclick = () => setAuthMode("login");
$("registerTab").onclick = () => setAuthMode("register");
$("authSubmit").onclick = submitAuth;
$("logout").onclick = async () => {
  try {
    if (authEnabled) {
      const { error } = await authClient.signOut();
      if (error) throw new Error(error.message || "Sign out failed.");
      authSessionActive = false;
      profileSetupRequired = false;
      setAuthMode("login");
    } else await api("/api/logout", { method: "POST", body: "{}" });
    showAccount(null);
    if (ws) ws.close();
    await reconnectAfterAuth();
  } catch (error) { $("authMsg").textContent = error.message; }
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
$("editAvatar").onclick = () => $("avatarFile").click();
$("avatarFile").onchange = () => {
  const file = $("avatarFile").files[0];
  if (!file) return;
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    alert("Choose a PNG, JPEG, or WebP image.");
    return;
  }
  if (file.size > 1.5 * 1024 * 1024) {
    alert("Choose an image smaller than 1.5 MB.");
    return;
  }
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      showAccount((await api("/api/profile/avatar", { method: "PUT", body: JSON.stringify({ avatar: reader.result }) })).user);
    } catch (error) { alert(error.message); }
  };
  reader.readAsDataURL(file);
};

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
    await refreshAccount();
    await connect();
  } catch (error) {
    $("conn").textContent = "Could not initialize the app.";
    $("msg").textContent = error.message;
  }
}

$("soundToggle").onclick = () => {
  soundEnabled = !soundEnabled;
  try { localStorage.setItem("vector_sound", soundEnabled ? "on" : "off"); } catch {}
  updateSoundToggle();
};

setLobbySection("online");
initialize();
