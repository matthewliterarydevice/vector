// Vector: AP Physics 1 head-to-head. Static file server + WebSocket game server.
// The server grades answers and keeps the answer key private.
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { WebSocketServer } = require("ws");

const bank = JSON.parse(fs.readFileSync(path.join(__dirname, "questions.json"), "utf8"));
const PUB = path.join(__dirname, "public");
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml" };
const REVEAL_MS = 4500;
const DATA_FILE = path.join(__dirname, "accounts.json");
const sessions = new Map();

function readAccounts() {
  if (!fs.existsSync(DATA_FILE)) return { users: {} };
  try { return JSON.parse(fs.readFileSync(DATA_FILE, "utf8")); }
  catch { return { users: {} }; }
}

function writeAccounts(db) {
  const tmp = DATA_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DATA_FILE);
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

function verifyPassword(password, stored) {
  const parts = String(stored || "").split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const actual = crypto.scryptSync(password, parts[1], 64);
  const expected = Buffer.from(parts[2], "hex");
  return expected.length === actual.length && crypto.timingSafeEqual(actual, expected);
}

function publicUser(user) {
  return {
    id: user.id,
    username: user.username,
    avatar: user.avatar || null,
    stats: user.stats || { games: 0, wins: 0, losses: 0, draws: 0 },
  };
}

function parseCookies(req) {
  return Object.fromEntries(String(req.headers.cookie || "").split(";").filter(Boolean).map(part => {
    const i = part.indexOf("=");
    return [part.slice(0, i).trim(), decodeURIComponent(part.slice(i + 1).trim())];
  }));
}

function sessionUser(req) {
  const token = parseCookies(req).vector_session;
  const id = token && sessions.get(token);
  return id ? readAccounts().users[id] : null;
}

function cookieHeaders(extra = {}) {
  return { "Content-Type": "application/json", "Cache-Control": "no-store", ...extra };
}

function json(res, status, body) {
  res.writeHead(status, cookieHeaders());
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", chunk => {
      body += chunk;
      if (body.length > 2 * 1024 * 1024) {
        reject(new Error("Request too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      try { resolve(body ? JSON.parse(body) : {}); } catch { reject(new Error("Invalid JSON")); }
    });
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname === "/api/register" && req.method === "POST") {
    readBody(req).then(body => {
      const username = String(body.username || "").trim().slice(0, 16);
      const password = String(body.password || "");
      if (!/^[A-Za-z0-9_-]{3,16}$/.test(username)) return json(res, 400, { error: "Username must be 3-16 letters, numbers, _ or -." });
      if (password.length < 6) return json(res, 400, { error: "Password must be at least 6 characters." });
      const db = readAccounts();
      if (Object.values(db.users).some(user => user.username.toLowerCase() === username.toLowerCase())) {
        return json(res, 409, { error: "That username is already taken." });
      }
      const id = crypto.randomUUID();
      const user = { id, username, passwordHash: hashPassword(password), stats: { games: 0, wins: 0, losses: 0, draws: 0 } };
      db.users[id] = user;
      writeAccounts(db);
      const token = crypto.randomBytes(32).toString("hex");
      sessions.set(token, id);
      res.writeHead(200, cookieHeaders({ "Set-Cookie": `vector_session=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=2592000` }));
      res.end(JSON.stringify({ user: publicUser(user) }));
    }).catch(error => json(res, 400, { error: error.message }));
    return;
  }

  if (url.pathname === "/api/login" && req.method === "POST") {
    readBody(req).then(body => {
      const username = String(body.username || "").trim();
      const password = String(body.password || "");
      const db = readAccounts();
      const user = Object.values(db.users).find(candidate => candidate.username.toLowerCase() === username.toLowerCase());
      if (!user || !verifyPassword(password, user.passwordHash)) return json(res, 401, { error: "Invalid username or password." });
      const token = crypto.randomBytes(32).toString("hex");
      sessions.set(token, user.id);
      res.writeHead(200, cookieHeaders({ "Set-Cookie": `vector_session=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=2592000` }));
      res.end(JSON.stringify({ user: publicUser(user) }));
    }).catch(error => json(res, 400, { error: error.message }));
    return;
  }

  if (url.pathname === "/api/me" && req.method === "GET") {
    const user = sessionUser(req);
    return json(res, user ? 200 : 401, user ? { user: publicUser(user) } : { error: "Not signed in." });
  }

  if (url.pathname.startsWith("/api/profiles/") && req.method === "GET") {
    let username;
    try { username = decodeURIComponent(url.pathname.slice("/api/profiles/".length)); }
    catch { return json(res, 400, { error: "Invalid profile name." }); }
    const db = readAccounts();
    const user = Object.values(db.users).find(candidate => candidate.username.toLowerCase() === username.toLowerCase());
    if (!user) return json(res, 404, { error: "Profile not found." });
    return json(res, 200, {
      user: {
        ...publicUser(user),
        history: Array.isArray(user.history) ? user.history : [],
      },
    });
  }

  if (url.pathname === "/api/profile/avatar" && req.method === "PUT") {
    readBody(req).then(body => {
      const user = sessionUser(req);
      if (!user) return json(res, 401, { error: "Sign in to edit your profile." });
      const avatar = typeof body.avatar === "string" ? body.avatar : null;
      if (avatar && !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(avatar)) {
        return json(res, 400, { error: "Choose a PNG, JPEG, or WebP image." });
      }
      const db = readAccounts();
      db.users[user.id].avatar = avatar;
      writeAccounts(db);
      json(res, 200, { user: publicUser(db.users[user.id]) });
    }).catch(error => json(res, 400, { error: error.message }));
    return;
  }

  if (url.pathname === "/api/logout" && req.method === "POST") {
    const token = parseCookies(req).vector_session;
    if (token) sessions.delete(token);
    res.writeHead(200, cookieHeaders({ "Set-Cookie": "vector_session=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0" }));
    res.end(JSON.stringify({ ok: true }));
    return;
  }

  let p = decodeURIComponent(req.url.split("?")[0]);
  if (p === "/") p = "/index.html";
  if (/^\/profile\/[A-Za-z0-9_-]{3,16}\/?$/.test(p)) p = "/profile.html";
  const file = path.join(PUB, path.normalize(p));
  if (!file.startsWith(PUB)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end("Not found"); }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
    res.end(data);
  });
});

const wss = new WebSocketServer({ server });
const rooms = new Map();

const send = (ws, o) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };
const both = (r, o) => { send(r.players.host.ws, o); send(r.players.guest && r.players.guest.ws, o); };
const other = role => (role === "host" ? "guest" : "host");

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// 2 multiple choice + 2 free response, filtered by units and difficulty.
// If the filter leaves too few, fall back to nearby difficulty, then any unit.
function pick(units, diff) {
  const tiers = { e: ["e", "h", "a"], h: ["h", "a", "e"], a: ["a", "h", "e"] }[diff] || ["a", "h", "e"];
  const sel = (list, n) => {
    const all = list.map((_, k) => k), out = [];
    for (const t of tiers) {
      const pool = shuffle(all.filter(k => units.includes(list[k].unit) && list[k].diff === t));
      for (const k of pool) if (out.length < n) out.push(k);
    }
    for (const k of shuffle(all.filter(k => !out.includes(k)))) if (out.length < n) out.push(k);
    return out;
  };
  return [
    ...sel(bank.mc, 2).map(i => ({ t: "m", i })),
    ...sel(bank.frq, 2).map(i => ({ t: "f", i })),
  ];
}

const entry = it => (it.t === "m" ? bank.mc[it.i] : bank.frq[it.i]);

function startRound(r) {
  r.phase = "q";
  r.locked = { host: false, guest: false };
  r.start = Date.now();
  const b = entry(r.items[r.round]), t = r.items[r.round].t;
  both(r, {
    type: "question", round: r.round, total: r.mainTotal, t, text: b.q,
    tiebreaker: r.round >= r.mainTotal,
    ...(t === "m" ? { choices: b.choices } : { unit: b.unitLabel }),
  });
}

function endRound(r, winner, ms) {
  r.phase = "reveal";
  if (winner) r.scores[winner]++;
  const it = r.items[r.round], b = entry(it);
  both(r, {
    type: "reveal", t: it.t, winner, ms, answer: b.answer, unit: b.unitLabel || null, scores: r.scores,
  });
  r.timer = setTimeout(() => {
    r.round++;
    if (r.round === r.mainTotal && r.scores.host === r.scores.guest) {
      const candidates = pick(r.units, r.diff);
      r.items.push(candidates[Math.floor(Math.random() * candidates.length)]);
      return startRound(r);
    }
    if (r.round >= r.items.length) {
      r.phase = "done";
      recordMatchResult(r);
      both(r, { type: "end", scores: r.scores });
      rooms.delete(r.code);
      [r.players.host.ws, r.players.guest.ws].forEach(w => { w.room = null; });
    } else startRound(r);
  }, REVEAL_MS);
}

function recordMatchResult(r) {
  if (!r.players.guest) return;
  const db = readAccounts();
  let changed = false;
  for (const role of ["host", "guest"]) {
    const player = r.players[role];
    const user = player && player.accountId ? db.users[player.accountId] : null;
    if (!user) continue;
    user.stats = user.stats || { games: 0, wins: 0, losses: 0, draws: 0 };
    const opponent = r.players[other(role)];
    const won = (role === "host" && r.scores.host > r.scores.guest) || (role === "guest" && r.scores.guest > r.scores.host);
    const lost = (role === "host" && r.scores.host < r.scores.guest) || (role === "guest" && r.scores.guest < r.scores.host);
    user.stats.games++;
    if (r.scores.host === r.scores.guest) user.stats.draws++;
    else if (won) user.stats.wins++;
    else user.stats.losses++;
    user.history = Array.isArray(user.history) ? user.history : [];
    user.history.unshift({
      playedAt: new Date().toISOString(),
      opponent: opponent.name,
      opponentUsername: opponent.accountId && db.users[opponent.accountId] ? db.users[opponent.accountId].username : null,
      score: r.scores[role],
      opponentScore: r.scores[other(role)],
      result: won ? "win" : lost ? "loss" : "draw",
    });
    changed = true;
  }
  if (changed) writeAccounts(db);
}

function onAnswer(r, role, v) {
  if (r.phase !== "q" || r.locked[role]) return;
  const it = r.items[r.round], b = entry(it);
  const ok = it.t === "m"
    ? v === b.answer
    : typeof v === "number" && isFinite(v) && Math.abs(v - b.answer) <= b.tolerance * Math.abs(b.answer);
  r.locked[role] = true;
  if (ok) return endRound(r, role, Date.now() - r.start); // first correct answer stops the clock
  endRound(r, other(role), null);
}

function newCode() {
  const L = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  let c;
  do { c = Array.from({ length: 4 }, () => L[Math.floor(Math.random() * L.length)]).join(""); }
  while (rooms.has(c));
  return c;
}

wss.on("connection", (ws, req) => {
  const token = parseCookies(req).vector_session;
  const accountId = token ? sessions.get(token) : null;
  const db = readAccounts();
  const account = accountId ? db.users[accountId] : null;
  ws.account = account ? { id: account.id, username: account.username } : null;
  ws.isAlive = true;
  ws.on("pong", () => { ws.isAlive = true; });
  send(ws, { type: "hello", units: bank.units, diffs: bank.difficulties, account: ws.account ? publicUser(account) : null });

  ws.on("message", raw => {
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    const name = ws.account ? ws.account.username : String(m.name || "Player").trim().slice(0, 16) || "Player";

    if (m.type === "create" && !ws.room) {
      if (!ws.account) return send(ws, { type: "error", message: "Sign in to create a match." });
      const units = String(m.units || "").split("").filter(k => bank.units[k]).join("");
      if (!units) return send(ws, { type: "error", message: "Pick at least one unit." });
      const diff = bank.difficulties[m.diff] ? m.diff : "a";
      const r = {
        code: newCode(), units, diff, items: pick(units, diff), mainTotal: 4, round: 0, phase: "lobby",
        scores: { host: 0, guest: 0 }, locked: {}, players: { host: { ws, name, accountId: ws.account && ws.account.id }, guest: null },
      };
      rooms.set(r.code, r);
      ws.room = r; ws.role = "host";
      send(ws, { type: "created", code: r.code, units, diff, total: r.mainTotal });
    }

    else if (m.type === "join" && !ws.room) {
      if (!ws.account) return send(ws, { type: "error", message: "Sign in to join a match." });
      const r = rooms.get(String(m.code || "").toUpperCase());
      if (!r) return send(ws, { type: "error", message: "No match with that code." });
      if (r.players.guest || r.phase !== "lobby") return send(ws, { type: "error", message: "That match already started." });
      r.players.guest = { ws, name, accountId: ws.account && ws.account.id };
      ws.room = r; ws.role = "guest";
      both(r, { type: "start", names: { host: r.players.host.name, guest: name } });
      startRound(r);
    }

    else if (m.type === "answer" && ws.room) onAnswer(ws.room, ws.role, m.value);
  });

  ws.on("close", () => {
    const r = ws.room;
    if (!r) return;
    clearTimeout(r.timer);
    rooms.delete(r.code);
    const o = r.players[other(ws.role)];
    if (o) { send(o.ws, { type: "left" }); o.ws.room = null; }
  });
});

// Drop dead connections (also keeps hosted proxies from idling the socket).
setInterval(() => {
  wss.clients.forEach(ws => {
    if (!ws.isAlive) return ws.terminate();
    ws.isAlive = false; ws.ping();
  });
}, 30000);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log("Vector running on http://localhost:" + PORT));
