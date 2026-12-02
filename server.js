// study1v1: AP Physics 1 head-to-head. Static file server + WebSocket game server.
// The server grades answers and keeps the answer key private.
const http = require("http");
const fs = require("fs");
const path = require("path");
const { createRateLimiter } = require("./rate-limiter");
const { pruneClosedReports } = require("./moderation");
const { createAccountStorage } = require("./server/storage");
const { createAuthService } = require("./server/auth");
const { createQuestionRuntime } = require("./server/question-runtime");
const { createMatchEngine } = require("./server/match-engine");
const { attachWebSocketServer } = require("./server/ws-handler");
const { handleAccountRoutes } = require("./server/routes/account");
const { handleSocialAdminRoutes } = require("./server/routes/social-admin");
const { handleProfileShopRoutes } = require("./server/routes/profile-shop");
require("dotenv").config({ path: path.join(__dirname, ".env.local") });
require("dotenv").config();

const BETWEEN_QUESTIONS_MS = 3_000;
const FINAL_SCORE_BREAK_MS = 3_000;
const MATCH_COUNTDOWN_MS = 5_000;
const bank = JSON.parse(fs.readFileSync(path.join(__dirname, "questions.json"), "utf8"));
const PUB = path.join(__dirname, "public");
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png" };
const DATABASE_URL = process.env.DATABASE_URL;
const NEON_AUTH_BASE_URL = process.env.NEON_AUTH_BASE_URL;
const NEON_AUTH_JWKS_URL = process.env.NEON_AUTH_JWKS_URL;
const SUPPORT_EMAIL = process.env.SUPPORT_EMAIL?.trim() || "matthew.lit12@gmail.com";
if (Boolean(NEON_AUTH_BASE_URL) !== Boolean(NEON_AUTH_JWKS_URL)) {
  throw new Error("Both NEON_AUTH_BASE_URL and NEON_AUTH_JWKS_URL are required to enable Neon Auth.");
}
const neonAuthEnabled = Boolean(NEON_AUTH_BASE_URL && NEON_AUTH_JWKS_URL);
if (neonAuthEnabled && !DATABASE_URL) {
  throw new Error("DATABASE_URL is required when Neon Auth is enabled.");
}

const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : __dirname;
const LEGACY_DATA_FILE = path.join(__dirname, "accounts.json");
const ADMIN_EMAILS = new Set(
  String(process.env.ADMIN_EMAILS || "")
    .split(",")
    .map(email => email.trim().toLowerCase())
    .filter(Boolean),
);
const MODES = { casual: "Casual", ranked: "Ranked" };
const MODE_LEVELS = { casual: ["e", "m", "h"], ranked: ["e", "m", "h"] };
const DEFAULT_STATS = { games: 0, wins: 0, losses: 0, draws: 0, winStreak: 0, bestWinStreak: 0, rubies: 0, rankedGames: 0, rankedWins: 0, rankedLosses: 0, rankedDraws: 0, rating: 1000 };
const PLAYER_PAGE_SIZE = 30;
const LEADERBOARD_SIZE = 50;
const MAX_BLOCKED_USERS = 500;

const sessions = new Map();
const rooms = new Map();
const matchmakingQueue = [];
const rateLimiters = {
  auth: createRateLimiter({ limit: 8, windowMs: 15 * 60 * 1000 }),
  playerSearch: createRateLimiter({ limit: 120, windowMs: 60 * 1000 }),
  reports: createRateLimiter({ limit: 5, windowMs: 60 * 60 * 1000 }),
  blocks: createRateLimiter({ limit: 30, windowMs: 60 * 1000 }),
  blockList: createRateLimiter({ limit: 120, windowMs: 60 * 1000 }),
  adminReports: createRateLimiter({ limit: 60, windowMs: 60 * 1000 }),
  deletions: createRateLimiter({ limit: 5, windowMs: 60 * 60 * 1000 }),
  chat: createRateLimiter({ limit: 8, windowMs: 10 * 1000 }),
  socketMessages: createRateLimiter({ limit: 120, windowMs: 10 * 1000 }),
};

const storage = createAccountStorage({
  dataDir: DATA_DIR,
  legacyDataFile: LEGACY_DATA_FILE,
  databaseUrl: DATABASE_URL,
});

const auth = createAuthService({
  neonAuthEnabled,
  neonAuthBaseUrl: NEON_AUTH_BASE_URL,
  neonAuthJwksUrl: NEON_AUTH_JWKS_URL,
  adminEmails: ADMIN_EMAILS,
  sessions,
  defaultStats: DEFAULT_STATS,
  storage,
});

const questionRuntime = createQuestionRuntime({ bank, modeLevels: MODE_LEVELS });

let wss = null;
const getWss = () => wss;

const matchEngine = createMatchEngine({
  bank,
  questionRuntime,
  storage,
  auth,
  rooms,
  matchmakingQueue,
  rateLimiters,
  getWss,
  constants: {
    BETWEEN_QUESTIONS_MS,
    FINAL_SCORE_BREAK_MS,
    MATCH_COUNTDOWN_MS,
    MODES,
  },
});

const routeCtx = {
  auth,
  storage,
  bank,
  rateLimiters,
  sessions,
  getWss,
  send: matchEngine.send,
  matchQueuedPlayers: matchEngine.matchQueuedPlayers,
  config: {
    neonAuthEnabled,
    neonAuthBaseUrl: NEON_AUTH_BASE_URL,
    supportEmail: SUPPORT_EMAIL,
    defaultStats: DEFAULT_STATS,
    playerPageSize: PLAYER_PAGE_SIZE,
    leaderboardSize: LEADERBOARD_SIZE,
    maxBlockedUsers: MAX_BLOCKED_USERS,
  },
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (await handleAccountRoutes(req, res, url, routeCtx)) return;
  if (await handleSocialAdminRoutes(req, res, url, routeCtx)) return;
  if (await handleProfileShopRoutes(req, res, url, routeCtx)) return;

  let p = decodeURIComponent(req.url.split("?")[0]);
  if (p === "/") p = "/index.html";
  if (p === "/shop" || p === "/shop/") p = "/shop.html";
  if (p === "/settings" || p === "/settings/") p = "/settings.html";
  if (p === "/leaderboard" || p === "/leaderboard/") p = "/leaderboard.html";
  if (p === "/privacy" || p === "/privacy/") p = "/privacy.html";
  if (/^\/profile\/[A-Za-z0-9_-]{3,16}\/?$/.test(p)) p = "/profile.html";
  if (/^\/replay\/[A-Za-z0-9_-]{8,32}\/?$/.test(p)) p = "/replay.html";
  const file = path.join(PUB, path.normalize(p));
  if (!file.startsWith(PUB)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end("Not found"); }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
    res.end(data);
  });
});

wss = attachWebSocketServer(server, {
  bank,
  auth,
  storage,
  questionRuntime,
  matchEngine,
  sessions,
  rooms,
  matchmakingQueue,
  rateLimiters,
  config: { neonAuthEnabled, modes: MODES },
});

const reportCleanup = setInterval(() => {
  void storage.updateAccounts(db => pruneClosedReports(db) ? true : storage.NO_ACCOUNT_WRITE)
    .catch(error => console.error("Failed to expire old moderation reports:", error));
}, 60 * 60 * 1000);
reportCleanup.unref();

const PORT = process.env.PORT || 3000;
if (require.main === module) {
  storage.initializeStorage()
    .then(() => server.listen(PORT, () => console.log("study1v1 running on http://localhost:" + PORT)))
    .catch(error => {
      console.error("Failed to initialize account storage:", error);
      process.exitCode = 1;
    });
}

module.exports = { server, initializeStorage: storage.initializeStorage };
