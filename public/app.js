const $ = id => document.getElementById(id);
let ws, role = null, names = {}, units = {}, diffs = {}, mine = null, t0 = 0, timer = null, ready = false;
let account = null, authMode = "login";

function show(id) {
  document.body.dataset.s = id;
  for (const s of ["lobby", "wait", "game", "end"]) $(s).hidden = s !== id;
}
function msg(t) { $("msg").textContent = t || ""; }
function send(o) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); }
function fmt(ms) { const s = ms / 1000; return Math.floor(s / 60) + ":" + (s % 60).toFixed(1).padStart(4, "0"); }
function opp() { return role === "host" ? "guest" : "host"; }
function playerName() { return ($("name").value.trim() || "Player").slice(0, 16); }

async function api(path, options = {}) {
  const response = await fetch(path, { headers: { "Content-Type": "application/json" }, ...options });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || "Request failed.");
  return body;
}

function showAccount(user) {
  account = user;
  const signedIn = Boolean(user);
  $("authPanel").hidden = signedIn;
  $("profilePanel").hidden = !signedIn;
  $("accountBtn").hidden = !signedIn;
  if (signedIn) {
    $("profileName").textContent = user.username;
    $("name").value = user.username;
    $("name").disabled = true;
    $("statGames").textContent = user.stats.games;
    $("statWins").textContent = user.stats.wins;
    $("statLosses").textContent = user.stats.losses;
    $("statDraws").textContent = user.stats.draws;
    $("accountBtn").textContent = user.username;
  } else {
    $("name").disabled = false;
  }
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
    ready = false; clearInterval(timer);
    $("conn").textContent = "Disconnected. Reload the page to reconnect.";
    if (document.body.dataset.s !== "end") { show("lobby"); msg("Connection lost."); }
  };
}

function buildChips() {
  $("units").innerHTML = Object.entries(units).map(([k, n]) =>
    `<label><input type="checkbox" value="${k}" checked>${n}</label>`).join("");
  $("diffs").innerHTML = Object.entries(diffs).map(([k, n]) =>
    `<label><input type="radio" name="diff" value="${k}"${k === "a" ? " checked" : ""}>${n}</label>`).join("");
}

function handle(m) {
  switch (m.type) {
    case "hello":
      units = m.units; diffs = m.diffs; ready = true; buildChips();
      $("conn").textContent = "Connected";
      if (m.account) showAccount(m.account);
      break;
    case "error": msg(m.message); break;
    case "created":
      role = "host"; show("wait"); $("wcode").textContent = m.code;
      $("wset").textContent = [...m.units].map(k => units[k]).join(", ") + " \u00b7 " + diffs[m.diff] +
        " \u00b7 " + m.total + " questions (2 multiple choice, 2 free response)";
      break;
    case "start":
      if (!role) role = "guest";
      names = m.names; show("game");
      $("n1").textContent = names[role] + " (you)"; $("n2").textContent = names[opp()];
      $("s1").textContent = 0; $("s2").textContent = 0;
      break;
    case "question": {
      mine = null; $("note").textContent = "";
      $("rd").textContent = "Q " + (m.round + 1) + "/" + m.total;
      $("qt").textContent = (m.t === "m" ? "Multiple choice" : "Free response") + " \u00b7 " + (m.round + 1) + " of " + m.total;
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
      clearInterval(timer); role = null; show("lobby"); msg("Your opponent left the match.");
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
  send({ type: "create", name: playerName(), units: u, diff: document.querySelector("#diffs input:checked").value });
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

$("authToggle").onclick = () => {
  authMode = authMode === "login" ? "register" : "login";
  $("authToggle").textContent = authMode === "login" ? "Create account" : "Sign in instead";
  $("authSubmit").textContent = authMode === "login" ? "Sign in" : "Create account";
  $("password").autocomplete = authMode === "login" ? "current-password" : "new-password";
  $("authMsg").textContent = "";
};
$("authSubmit").onclick = submitAuth;
$("logout").onclick = async () => {
  try { await api("/api/logout", { method: "POST", body: "{}" }); } catch {}
  showAccount(null);
  if (ws) ws.close();
  reconnectAfterAuth();
};
$("accountBtn").onclick = () => { show("lobby"); $("profilePanel").scrollIntoView({ behavior: "smooth" }); };

refreshAccount();
connect();
