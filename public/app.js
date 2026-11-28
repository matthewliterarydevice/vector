const $ = id => document.getElementById(id);
let ws, role = null, names = {}, units = {}, modes = {}, mine = null, t0 = 0, timer = null, ready = false;
let account = null, authMode = "login", queued = false, countdownTimer = null;

function show(id) {
  document.body.dataset.s = id;
  for (const s of ["lobby", "wait", "matchup", "game", "end"]) $(s).hidden = s !== id;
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
  const response = await fetch(path, { headers: { "Content-Type": "application/json" }, ...options });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || "Request failed.");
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
  try { showAccount((await api("/api/me")).user); }
  catch { showAccount(null); }
}

async function submitAuth() {
  const username = $("username").value.trim();
  const password = $("password").value;
  $("authMsg").textContent = "";
  try {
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

function connect() {
  ws = new WebSocket((location.protocol === "https:" ? "wss://" : "ws://") + location.host);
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
      role = m.role;
      names = m.names;
      $("matchMode").textContent = `${modes[m.mode].toUpperCase()} MATCH`;
      $("matchHost").textContent = names.host;
      $("matchGuest").textContent = names.guest;
      setMatchupAvatar("Host", m.avatars?.host, names.host);
      setMatchupAvatar("Guest", m.avatars?.guest, names.guest);
      $("matchHostElo").textContent = m.ratings.host;
      $("matchGuestElo").textContent = m.ratings.guest;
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
      mine = null; $("note").textContent = "";
      $("rd").textContent = m.tiebreaker ? "Tiebreaker" : "Q " + (m.round + 1) + "/" + m.total;
      const subject = m.subject ? " \u00b7 " + m.subject : "";
      const mode = modes[m.mode] ? modes[m.mode].toUpperCase() + " \u00b7 " : "";
      $("qt").textContent = m.tiebreaker
        ? mode + "Tiebreaker \u00b7 " + (m.t === "m" ? "Multiple choice" : "Free response") + subject
        : mode + (m.t === "m" ? "Multiple choice" : "Free response") + subject + " \u00b7 " + (m.round + 1) + " of " + m.total;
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
      const my = m.scores[role], op = m.scores[opp()];
      $("res").textContent = my > op ? "Victory" : my < op ? "Defeat" : "Draw";
      $("en1").textContent = names[role] + " (you)"; $("es1").textContent = my;
      $("en2").textContent = names[opp()]; $("es2").textContent = op;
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
$("again").onclick = () => { role = null; names = {}; show("lobby"); };

async function reconnectAfterAuth() {
  await new Promise(resolve => setTimeout(resolve, 50));
  connect();
}

function setAuthMode(mode) {
  authMode = mode;
  $("loginTab").classList.toggle("active", mode === "login");
  $("registerTab").classList.toggle("active", mode === "register");
  $("authSubmit").textContent = mode === "login" ? "Sign in" : "Create account";
  $("password").autocomplete = authMode === "login" ? "current-password" : "new-password";
  $("authMsg").textContent = "";
}
$("loginTab").onclick = () => setAuthMode("login");
$("registerTab").onclick = () => setAuthMode("register");
$("authSubmit").onclick = submitAuth;
$("logout").onclick = async () => {
  try { await api("/api/logout", { method: "POST", body: "{}" }); } catch {}
  showAccount(null);
  if (ws) ws.close();
  reconnectAfterAuth();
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

refreshAccount();
connect();
