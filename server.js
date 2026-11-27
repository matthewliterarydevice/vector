// Vector: AP Physics 1 head-to-head. Static file server + WebSocket game server.
// The server grades answers and keeps the answer key private.
const http = require("http");
const fs = require("fs");
const path = require("path");
const { WebSocketServer } = require("ws");

const bank = JSON.parse(fs.readFileSync(path.join(__dirname, "questions.json"), "utf8"));
const PUB = path.join(__dirname, "public");
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml" };
const REVEAL_MS = 4500;

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]);
  if (p === "/") p = "/index.html";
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
    type: "question", round: r.round, total: r.items.length, t, text: b.q,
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
    if (r.round >= r.items.length) {
      r.phase = "done";
      both(r, { type: "end", scores: r.scores });
      rooms.delete(r.code);
      [r.players.host.ws, r.players.guest.ws].forEach(w => { w.room = null; });
    } else startRound(r);
  }, REVEAL_MS);
}

function onAnswer(r, role, v) {
  if (r.phase !== "q" || r.locked[role]) return;
  const it = r.items[r.round], b = entry(it);
  const ok = it.t === "m"
    ? v === b.answer
    : typeof v === "number" && isFinite(v) && Math.abs(v - b.answer) <= b.tolerance * Math.abs(b.answer);
  r.locked[role] = true;
  if (ok) return endRound(r, role, Date.now() - r.start); // first correct answer stops the clock
  send(r.players[role].ws, { type: "locked" });
  if (r.locked.host && r.locked.guest) endRound(r, null, null); // both wrong
}

function newCode() {
  const L = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  let c;
  do { c = Array.from({ length: 4 }, () => L[Math.floor(Math.random() * L.length)]).join(""); }
  while (rooms.has(c));
  return c;
}

wss.on("connection", ws => {
  ws.isAlive = true;
  ws.on("pong", () => { ws.isAlive = true; });
  send(ws, { type: "hello", units: bank.units, diffs: bank.difficulties });

  ws.on("message", raw => {
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    const name = String(m.name || "Player").trim().slice(0, 16) || "Player";

    if (m.type === "create" && !ws.room) {
      const units = String(m.units || "").split("").filter(k => bank.units[k]).join("");
      if (!units) return send(ws, { type: "error", message: "Pick at least one unit." });
      const diff = bank.difficulties[m.diff] ? m.diff : "a";
      const r = {
        code: newCode(), units, diff, items: pick(units, diff), round: 0, phase: "lobby",
        scores: { host: 0, guest: 0 }, locked: {}, players: { host: { ws, name }, guest: null },
      };
      rooms.set(r.code, r);
      ws.room = r; ws.role = "host";
      send(ws, { type: "created", code: r.code, units, diff, total: r.items.length });
    }

    else if (m.type === "join" && !ws.room) {
      const r = rooms.get(String(m.code || "").toUpperCase());
      if (!r) return send(ws, { type: "error", message: "No match with that code." });
      if (r.players.guest || r.phase !== "lobby") return send(ws, { type: "error", message: "That match already started." });
      r.players.guest = { ws, name };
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
