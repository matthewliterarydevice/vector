// study1v1: AP Physics 1 head-to-head. Static file server + WebSocket game server.
// The server grades answers and keeps the answer key private.
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { WebSocketServer } = require("ws");
const {
  createQuestionSelector,
  InsufficientTopicQuestionsError,
} = require("./question-selection");
const { TOPICS_BY_UNIT } = require("./question-topics");
const { attachTemplates } = require("./template-engine");
const {
  completePendingAccountDeletion,
  createPendingAccountDeletion,
  deleteAccountData,
} = require("./account-deletion");
const { deleteNeonAuthUser, NeonAuthApiError } = require("./neon-auth-api");
const { renameAccountUsername } = require("./account-username");
const { BOT_DIFFICULTIES, createPersonalizedBotDifficulty, getBotAnswerDelay } = require("./bot-timing");
const { recordMatchStats } = require("./match-stats");
const { awardRubies, randomRubyReward, randomPracticeRubyReward } = require("./ruby-rewards");
const {
  equipCosmetic,
  equipProfileFrame,
  getCosmeticsState,
  getProfileFrameState,
  purchaseCosmetic,
  setEquippedBadges,
} = require("./shop-items");
const {
  createRaceState,
  addLaughPenalty,
  submitAnswer,
  lockAnswer,
  questionResolved,
  advanceQuestion,
  raceComplete,
  shouldPlayTiebreaker,
  matchWinner,
} = require("./match-race");
const { getGracePeriodMs, getQuestionTimeLimit } = require("./question-timing");
const {
  createQuestionHistoryEntry,
  recordPlayerAnswer,
  questionsForPlayer,
  visibleMatchHistory,
} = require("./match-history");
const { findGuestAccountBySessionHash, mergeGuestAccountData } = require("./guest-account-data");
const { findReplayableRunById, ghostAnswerDelay, ghostableMatches, replayableMatches, selectGhostMatch } = require("./ghost-replay");
const { aggregateTopicPerformance } = require("./topic-performance");
const { browsePlayers, rankedLeaderboard } = require("./player-directory");
const { createRateLimiter } = require("./rate-limiter");
const {
  hasBlockedUser,
  pruneClosedReports,
  REPORT_REASONS,
  sanitizeReportDetails,
  setBlockedUser,
  usersBlockEachOther,
} = require("./moderation");
const {
  createCollisionTimeVariant,
  createFreeFallComparisonVariant,
  createTopAccelerationVariant,
} = require("./kinematics-variants");
const { createProjectileRangeVariant } = require("./projectile-variant");
require("dotenv").config({ path: path.join(__dirname, ".env.local") });
require("dotenv").config();
const { Pool } = require("pg");
const { createRemoteJWKSet, jwtVerify } = require("jose");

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
const authJwks = neonAuthEnabled ? createRemoteJWKSet(new URL(NEON_AUTH_JWKS_URL)) : null;
const NEON_AUTH_ISSUER = neonAuthEnabled ? new URL(NEON_AUTH_BASE_URL).origin : null;
if (neonAuthEnabled && !DATABASE_URL) {
  throw new Error("DATABASE_URL is required when Neon Auth is enabled.");
}
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : __dirname;
if (!DATABASE_URL && (!fs.existsSync(DATA_DIR) || !fs.statSync(DATA_DIR).isDirectory())) {
  throw new Error(`Account data directory does not exist: ${DATA_DIR}`);
}
const DATA_FILE = path.join(DATA_DIR, "accounts.json");
const LEGACY_DATA_FILE = path.join(__dirname, "accounts.json");
if (!DATABASE_URL && process.env.DATA_DIR && DATA_FILE !== LEGACY_DATA_FILE && !fs.existsSync(DATA_FILE) && fs.existsSync(LEGACY_DATA_FILE)) {
  throw new Error(`Copy existing account data from ${LEGACY_DATA_FILE} to ${DATA_FILE} before setting DATA_DIR.`);
}
const ACCOUNT_TABLE = "vector_account_state";
const pool = DATABASE_URL
  ? new Pool({ connectionString: DATABASE_URL, max: 5, idleTimeoutMillis: 10000, connectionTimeoutMillis: 10000 })
  : null;
const sessions = new Map();
const MODES = { casual: "Casual", ranked: "Ranked" };
const MODE_LEVELS = { casual: ["e", "m", "h"], ranked: ["e", "m", "h"] };
const DEFAULT_STATS = { games: 0, wins: 0, losses: 0, draws: 0, winStreak: 0, bestWinStreak: 0, rubies: 0, rankedGames: 0, rankedWins: 0, rankedLosses: 0, rankedDraws: 0, rating: 1000 };
const PLAYER_PAGE_SIZE = 30;
const LEADERBOARD_SIZE = 50;
const MAX_BLOCKED_USERS = 500;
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
const ADMIN_EMAILS = new Set(
  String(process.env.ADMIN_EMAILS || "")
    .split(",")
    .map(email => email.trim().toLowerCase())
    .filter(Boolean),
);

function normalizeEmail(value) {
  const email = String(value || "").trim().toLowerCase();
  return email && email.includes("@") ? email : null;
}

function isAdmin(user) {
  return Boolean(user && !user.isGuest &&
    typeof user.email === "string" &&
    ADMIN_EMAILS.has(user.email.trim().toLowerCase()));
}

function readLocalAccounts() {
  if (!fs.existsSync(DATA_FILE)) return { users: {} };
  try { return JSON.parse(fs.readFileSync(DATA_FILE, "utf8")); }
  catch (error) { throw new Error(`Failed to read account data from ${DATA_FILE}.`, { cause: error }); }
}

function writeLocalAccounts(db) {
  const tmp = DATA_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DATA_FILE);
}

async function readAccounts() {
  if (!pool) return readLocalAccounts();
  const result = await pool.query(`SELECT data FROM ${ACCOUNT_TABLE} WHERE id = TRUE`);
  if (!result.rows.length) throw new Error("Neon account storage has not been initialized.");
  return result.rows[0].data;
}

const NO_ACCOUNT_WRITE = Symbol("no account write");

async function updateAccounts(update) {
  if (!pool) {
    const db = readLocalAccounts();
    const result = update(db);
    if (result !== NO_ACCOUNT_WRITE) writeLocalAccounts(db);
    return result === NO_ACCOUNT_WRITE ? null : result;
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query(`SELECT data FROM ${ACCOUNT_TABLE} WHERE id = TRUE FOR UPDATE`);
    if (!result.rows.length) throw new Error("Neon account storage has not been initialized.");
    const db = result.rows[0].data;
    const value = update(db);
    if (value === NO_ACCOUNT_WRITE) {
      await client.query("ROLLBACK");
      return null;
    }
    await client.query(`UPDATE ${ACCOUNT_TABLE} SET data = $1 WHERE id = TRUE`, [JSON.stringify(db)]);
    await client.query("COMMIT");
    return value;
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      throw new AggregateError([error, rollbackError], "Account update failed and its transaction could not be rolled back.");
    }
    throw error;
  } finally {
    client.release();
  }
}

async function initializeStorage() {
  if (!pool) {
    readLocalAccounts();
    return;
  }
  await pool.query(`
    CREATE TABLE IF NOT EXISTS ${ACCOUNT_TABLE} (
      id BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (id),
      data JSONB NOT NULL
    )
  `);
  await pool.query(
    `INSERT INTO ${ACCOUNT_TABLE} (id, data) VALUES (TRUE, $1::jsonb) ON CONFLICT (id) DO NOTHING`,
    [JSON.stringify({ users: {} })],
  );
}

if (pool) pool.on("error", error => console.error("Neon account storage connection error:", error));

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

function userStats(user) {
  return { ...DEFAULT_STATS, ...user.stats };
}

function verifyPassword(password, stored) {
  const parts = String(stored || "").split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const actual = crypto.scryptSync(password, parts[1], 64);
  const expected = Buffer.from(parts[2], "hex");
  return expected.length === actual.length && crypto.timingSafeEqual(actual, expected);
}

function publicUser(user) {
  const { ownedFrames, equippedFrame } = getProfileFrameState(user);
  const {
    owned: ownedCosmetics,
    equipped: equippedCosmetics,
    equippedBadges,
    earnedAchievements,
  } = getCosmeticsState(user);
  return {
    id: user.id,
    username: user.username,
    avatar: user.avatar || (user.isGuest ? "/default-avatar.svg" : null),
    isGuest: Boolean(user.isGuest),
    stats: userStats(user),
    topicPerformance: aggregateTopicPerformance(user.history),
    ownedFrames,
    equippedFrame,
    ownedCosmetics,
    equippedCosmetics,
    equippedBadges,
    earnedAchievements,
  };
}

function publicDirectoryUser(user, stats, viewer = null) {
  const cosmetics = getCosmeticsState(user);
  const blocked = usersBlockEachOther(viewer, user);
  return {
    username: user.username,
    avatar: user.avatar || null,
    avatarFrame: cosmetics.equipped.frame,
    badges: cosmetics.equippedBadges,
    stats,
    canGhost: !blocked && ghostableMatches(user.history).length > 0,
    isSelf: viewer?.id === user.id,
    blockedByMe: hasBlockedUser(viewer, user.id),
    blockedByThem: hasBlockedUser(user, viewer?.id),
  };
}

function isInvalidAuthToken(error) {
  return [
    "ERR_JWT_EXPIRED",
    "ERR_JWS_SIGNATURE_VERIFICATION_FAILED",
    "ERR_JWT_CLAIM_VALIDATION_FAILED",
    "ERR_JWS_INVALID",
    "ERR_JWT_INVALID",
    "ERR_JOSE_ALG_NOT_ALLOWED",
    "ERR_JWKS_NO_MATCHING_KEY",
  ].includes(error.code);
}

function parseCookies(req) {
  return Object.fromEntries(String(req.headers.cookie || "").split(";").filter(Boolean).map(part => {
    const i = part.indexOf("=");
    return [part.slice(0, i).trim(), decodeURIComponent(part.slice(i + 1).trim())];
  }));
}

function guestSessionHash(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function guestAccountForRequest(db, req) {
  const token = parseCookies(req).study1v1_guest;
  return token ? findGuestAccountBySessionHash(db, guestSessionHash(token)) : null;
}

function linkGuestAccount(db, req, account) {
  const guest = guestAccountForRequest(db, req);
  if (!guest || guest.id === account.id) return false;
  Object.assign(account, mergeGuestAccountData(account, guest));
  delete db.users[guest.id];
  return true;
}

function secureCookieRequest(req) {
  return Boolean(req.socket.encrypted) || String(req.headers["x-forwarded-proto"] || "")
    .split(",")[0].trim().toLowerCase() === "https";
}

function guestCookie(req, token, maxAge = 31_536_000) {
  return `study1v1_guest=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAge}${secureCookieRequest(req) ? "; Secure" : ""}`;
}

function clearGuestCookie(req) {
  return guestCookie(req, "", 0);
}

async function getOrCreateGuest(req) {
  const existingToken = parseCookies(req).study1v1_guest;
  if (existingToken) {
    const db = await readAccounts();
    const existing = guestAccountForRequest(db, req);
    if (existing) return { user: existing, newToken: null };
  }

  const token = crypto.randomBytes(32).toString("base64url");
  const user = await updateAccounts(db => {
    let username;
    do {
      username = `Guest_${crypto.randomBytes(4).toString("hex")}`;
    } while (Object.values(db.users).some(candidate =>
      candidate.username.toLowerCase() === username.toLowerCase()));
    const guest = {
      id: crypto.randomUUID(),
      username,
      isGuest: true,
      guestSessionHash: guestSessionHash(token),
      stats: { ...DEFAULT_STATS },
      history: [],
      ownedFrames: [],
      equippedFrame: null,
    };
    db.users[guest.id] = guest;
    return guest;
  });
  return { user, newToken: token };
}

async function sessionUser(req) {
  if (neonAuthEnabled) {
    const token = String(req.headers.authorization || "").match(/^Bearer (.+)$/i)?.[1];
    if (token) {
      const identity = await authIdentityFromToken(token);
      if (identity?.sub) {
        const db = await readAccounts();
        const user = db.users[identity.sub] || null;
        if (user && identity.email && user.email !== identity.email) {
          await updateAccounts(currentDb => {
            const target = currentDb.users[identity.sub];
            if (!target || target.email === identity.email) return NO_ACCOUNT_WRITE;
            target.email = identity.email;
            return target;
          }).catch(() => {});
          return { ...user, email: identity.email };
        }
        return user;
      }
    }
  } else {
    const token = parseCookies(req).vector_session;
    const id = token && sessions.get(token);
    if (id) {
      const db = await readAccounts();
      if (db.users[id]) return db.users[id];
    }
  }

  const guestToken = parseCookies(req).study1v1_guest;
  if (!guestToken) return null;
  const db = await readAccounts();
  return guestAccountForRequest(db, req);
}

async function authIdentityFromToken(token) {
  if (!neonAuthEnabled || !token) return null;
  try {
    const { payload } = await jwtVerify(token, authJwks, {
      issuer: NEON_AUTH_ISSUER,
      audience: NEON_AUTH_ISSUER,
      algorithms: ["EdDSA"],
    });
    if (typeof payload.sub !== "string") return null;
    return { sub: payload.sub, email: normalizeEmail(payload.email) };
  } catch (error) {
    if (isInvalidAuthToken(error)) return null;
    throw error;
  }
}

async function authSubjectFromToken(token) {
  const identity = await authIdentityFromToken(token);
  return identity ? identity.sub : null;
}

function accountRequestError(res, error) {
  if (error.message === "Invalid JSON" || error.message === "Request too large") {
    return json(res, 400, { error: error.message });
  }
  console.error("Account request failed:", error);
  return json(res, 503, { error: "Account storage is unavailable. Try again shortly." });
}

function cookieHeaders(extra = {}) {
  return { "Content-Type": "application/json", "Cache-Control": "no-store", ...extra };
}

function json(res, status, body, headers = {}) {
  res.writeHead(status, cookieHeaders(headers));
  res.end(JSON.stringify(body));
}

function rejectRateLimited(req, res, limiter, key = req.socket?.remoteAddress || "unknown") {
  const result = limiter.consume(key);
  if (result.allowed) return false;
  const retryAfterSeconds = Math.max(1, Math.ceil(result.retryAfterMs / 1000));
  json(res, 429, { error: "Too many requests. Please try again shortly." }, {
    "Retry-After": String(retryAfterSeconds),
  });
  return true;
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

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname === "/api/config" && req.method === "GET") {
    return json(res, 200, {
      authEnabled: neonAuthEnabled,
      authUrl: neonAuthEnabled ? NEON_AUTH_BASE_URL : null,
      supportEmail: SUPPORT_EMAIL,
    });
  }
  if (url.pathname === "/api/register" && req.method === "POST") {
    if (neonAuthEnabled) return json(res, 404, { error: "Use Neon Auth to create an account." });
    if (rejectRateLimited(req, res, rateLimiters.auth)) return;
    readBody(req).then(async body => {
      const username = String(body.username || "").trim().slice(0, 16);
      const email = normalizeEmail(body.email);
      const password = String(body.password || "");
      if (!/^[A-Za-z0-9_-]{3,16}$/.test(username)) return json(res, 400, { error: "Username must be 3-16 letters, numbers, _ or -." });
      if (password.length < 6) return json(res, 400, { error: "Password must be at least 6 characters." });
      const id = crypto.randomUUID();
      const user = { id, username, ...(email ? { email } : {}), passwordHash: hashPassword(password), stats: { ...DEFAULT_STATS }, ownedFrames: [], equippedFrame: null };
      const saved = await updateAccounts(db => {
        if (Object.values(db.users).some(candidate => candidate.username.toLowerCase() === username.toLowerCase())) {
          return NO_ACCOUNT_WRITE;
        }
        linkGuestAccount(db, req, user);
        db.users[id] = user;
        return user;
      });
      if (!saved) return json(res, 409, { error: "That username is already taken." });
      const token = crypto.randomBytes(32).toString("hex");
      sessions.set(token, id);
      res.writeHead(200, cookieHeaders({
        "Set-Cookie": [
          `vector_session=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=2592000`,
          clearGuestCookie(req),
        ],
      }));
      res.end(JSON.stringify({ user: publicUser(user) }));
    }).catch(error => accountRequestError(res, error));
    return;
  }

  if (url.pathname === "/api/login" && req.method === "POST") {
    if (neonAuthEnabled) return json(res, 404, { error: "Use Neon Auth to sign in." });
    if (rejectRateLimited(req, res, rateLimiters.auth)) return;
    readBody(req).then(async body => {
      const username = String(body.username || "").trim();
      const password = String(body.password || "");
      const user = await updateAccounts(db => {
        const found = Object.values(db.users).find(candidate =>
          !candidate.isGuest && candidate.username.toLowerCase() === username.toLowerCase());
        if (!found || !verifyPassword(password, found.passwordHash)) return NO_ACCOUNT_WRITE;
        linkGuestAccount(db, req, found);
        return found;
      });
      if (!user) return json(res, 401, { error: "Invalid username or password." });
      const token = crypto.randomBytes(32).toString("hex");
      sessions.set(token, user.id);
      res.writeHead(200, cookieHeaders({
        "Set-Cookie": [
          `vector_session=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=2592000`,
          clearGuestCookie(req),
        ],
      }));
      res.end(JSON.stringify({ user: publicUser(user) }));
    }).catch(error => accountRequestError(res, error));
    return;
  }

  if (url.pathname === "/api/me" && req.method === "GET") {
    try {
      const user = await sessionUser(req);
      if (user) return json(res, 200, { user: publicUser(user) });
      if (neonAuthEnabled) {
        const token = String(req.headers.authorization || "").match(/^Bearer (.+)$/i)?.[1];
        if (await authSubjectFromToken(token)) {
          return json(res, 404, { error: "Complete your player profile to continue." });
        }
      }
      const guest = await getOrCreateGuest(req);
      return json(res, 200, { user: publicUser(guest.user) },
        guest.newToken ? { "Set-Cookie": guestCookie(req, guest.newToken) } : {});
    } catch (error) { return accountRequestError(res, error); }
  }

  if (url.pathname === "/api/account" && req.method === "DELETE") {
    (async () => {
      const user = await sessionUser(req);
      if (!user) return json(res, 401, { error: "Sign in to delete your account." });
      if (neonAuthEnabled && !user.isGuest) return json(res, 404, { error: "Use Neon Auth to delete your account." });
      if (rejectRateLimited(req, res, rateLimiters.deletions, user.id)) return;
      const userId = user.id;

      await updateAccounts(db => deleteAccountData(db, userId) ? true : NO_ACCOUNT_WRITE);
      for (const client of wss.clients) {
        if (client.account?.id === userId) client.close(1000, "Account deleted");
      }
      for (const [token, sessionUserId] of sessions) {
        if (sessionUserId === userId) sessions.delete(token);
      }
      res.writeHead(200, cookieHeaders({
        "Set-Cookie": [
          "vector_session=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0",
          clearGuestCookie(req),
        ],
      }));
      res.end(JSON.stringify({ ok: true }));
    })().catch(error => accountRequestError(res, error));
    return;
  }

  if (url.pathname === "/api/account/deletion" && req.method === "POST" && neonAuthEnabled) {
    (async () => {
      const subject = await authSubjectFromToken(
        String(req.headers.authorization || "").match(/^Bearer (.+)$/i)?.[1],
      );
      if (!subject) return json(res, 401, { error: "Sign in to delete your account." });
      if (rejectRateLimited(req, res, rateLimiters.deletions, subject)) return;

      const token = crypto.randomBytes(32).toString("base64url");
      await updateAccounts(db => {
        createPendingAccountDeletion(db, subject, token);
        return token;
      });
      return json(res, 201, { token });
    })().catch(error => accountRequestError(res, error));
    return;
  }

  if (url.pathname === "/api/account/deletion/execute" && req.method === "POST" && neonAuthEnabled) {
    (async () => {
      const subject = await authSubjectFromToken(
        String(req.headers.authorization || "").match(/^Bearer (.+)$/i)?.[1],
      );
      if (!subject) return json(res, 401, { error: "Sign in to delete your account." });
      if (rejectRateLimited(req, res, rateLimiters.deletions, subject)) return;

      await deleteNeonAuthUser(subject);
      await updateAccounts(db => {
        deleteAccountData(db, subject);
        return subject;
      });
      for (const client of wss.clients) {
        if (client.account?.id === subject) client.close(1000, "Account deleted");
      }
      return json(res, 200, { ok: true });
    })().catch(error => {
      if (error instanceof NeonAuthApiError) {
        return json(res, error.statusCode, { error: error.message });
      }
      return accountRequestError(res, error);
    });
    return;
  }

  if (url.pathname === "/api/account/deletion/complete" && req.method === "POST" && neonAuthEnabled) {
    (async () => {
      const body = await readBody(req);
      const token = String(body.token || "");
      if (!/^[A-Za-z0-9_-]{43}$/.test(token)) {
        return json(res, 400, { error: "Invalid account deletion confirmation." });
      }
      const tokenKey = crypto.createHash("sha256").update(token).digest("hex");
      if (rejectRateLimited(req, res, rateLimiters.deletions, `completion:${tokenKey}`)) return;

      const userId = await updateAccounts(db =>
        completePendingAccountDeletion(db, token) || NO_ACCOUNT_WRITE,
      );
      if (!userId) return json(res, 404, { error: "The account deletion request expired or was already completed." });
      for (const client of wss.clients) {
        if (client.account?.id === userId) client.close(1000, "Account deleted");
      }
      return json(res, 200, { ok: true });
    })().catch(error => accountRequestError(res, error));
    return;
  }

  if (url.pathname === "/api/profile/claim" && req.method === "POST" && neonAuthEnabled) {
    try {
      const identity = await authIdentityFromToken(String(req.headers.authorization || "").match(/^Bearer (.+)$/i)?.[1]);
      const subject = identity?.sub || null;
      if (!subject) return json(res, 401, { error: "Sign in to create your profile." });
      if (rejectRateLimited(req, res, rateLimiters.auth, subject)) return;
      const body = await readBody(req);
      const username = String(body.username || "").trim().slice(0, 16);
      if (!/^[A-Za-z0-9_-]{3,16}$/.test(username)) {
        return json(res, 400, { error: "Username must be 3-16 letters, numbers, _ or -." });
      }
      let linkedGuest = false;
      let existingUser = null;
      const saved = await updateAccounts(db => {
        const existing = db.users[subject];
        if (existing) {
          if (existing.username.toLowerCase() === username.toLowerCase()) {
            const emailUpdated = Boolean(identity.email && existing.email !== identity.email);
            if (emailUpdated) existing.email = identity.email;
            linkedGuest = linkGuestAccount(db, req, existing);
            if (linkedGuest || emailUpdated) return existing;
            existingUser = existing;
          }
          return NO_ACCOUNT_WRITE;
        }
        const prior = Object.values(db.users).find(candidate => candidate.username.toLowerCase() === username.toLowerCase());
        const guest = guestAccountForRequest(db, req);
        if (prior && prior.id !== guest?.id) return NO_ACCOUNT_WRITE;
        const created = { id: subject, username, ...(identity.email ? { email: identity.email } : {}), stats: { ...DEFAULT_STATS }, ownedFrames: [], equippedFrame: null };
        linkedGuest = linkGuestAccount(db, req, created);
        db.users[subject] = created;
        return created;
      });
      if (!saved && !existingUser) return json(res, 409, { error: "That username is taken or differs from your existing profile." });
      const user = saved || existingUser;
      return json(res, 200, { user: publicUser(user) },
        linkedGuest ? { "Set-Cookie": clearGuestCookie(req) } : {});
    } catch (error) { return accountRequestError(res, error); }
  }

  if (url.pathname === "/api/reports" && req.method === "POST") {
    (async () => {
      const reporter = await sessionUser(req);
      if (!reporter) return json(res, 401, { error: "Sign in or create a guest profile to report a player." });
      if (rejectRateLimited(req, res, rateLimiters.reports, reporter.id)) return;

      const body = await readBody(req);
      if (!body || typeof body !== "object" || Array.isArray(body)) {
        return json(res, 400, { error: "Provide a valid player report." });
      }
      const username = String(body.username || "").trim();
      if (!/^[A-Za-z0-9_-]{3,16}$/.test(username) ||
          !REPORT_REASONS.includes(body.reason) ||
          (body.details !== undefined && typeof body.details !== "string")) {
        return json(res, 400, { error: "Provide a valid player, report reason, and optional details." });
      }

      let outcome;
      const report = await updateAccounts(db => {
        const target = Object.values(db.users).find(user =>
          user.username.toLowerCase() === username.toLowerCase());
        if (!target) {
          outcome = "not-found";
          return NO_ACCOUNT_WRITE;
        }
        if (target.id === reporter.id) {
          outcome = "self";
          return NO_ACCOUNT_WRITE;
        }
        pruneClosedReports(db);
        const created = {
          id: crypto.randomUUID(),
          reporterId: reporter.id,
          reporterUsername: reporter.username,
          targetId: target.id,
          targetUsername: target.username,
          reason: body.reason,
          details: sanitizeReportDetails(body.details),
          status: "open",
          createdAt: new Date().toISOString(),
        };
        db.reports.unshift(created);
        outcome = "created";
        return { id: created.id, status: created.status };
      });

      if (!report) {
        if (outcome === "not-found") return json(res, 404, { error: "Player not found." });
        if (outcome === "self") return json(res, 400, { error: "You cannot report your own profile." });
      }
      return json(res, 201, report);
    })().catch(error => accountRequestError(res, error));
    return;
  }

  if (url.pathname === "/api/blocks" && req.method === "GET") {
    (async () => {
      const actor = await sessionUser(req);
      if (!actor) return json(res, 401, { error: "Create a player profile to manage blocked players." });
      if (rejectRateLimited(req, res, rateLimiters.blockList, actor.id)) return;
      const db = await readAccounts();
      const user = db.users[actor.id];
      if (!user) return json(res, 404, { error: "Profile not found." });
      const players = (Array.isArray(user.blockedUserIds) ? user.blockedUserIds : [])
        .map(id => db.users[id])
        .filter(Boolean)
        .map(blockedUser => ({ username: blockedUser.username }));
      return json(res, 200, { players });
    })().catch(error => accountRequestError(res, error));
    return;
  }

  if (url.pathname === "/api/blocks" && req.method === "POST") {
    (async () => {
      const actor = await sessionUser(req);
      if (!actor) return json(res, 401, { error: "Sign in or create a guest profile to block a player." });
      if (rejectRateLimited(req, res, rateLimiters.blocks, actor.id)) return;

      const body = await readBody(req);
      if (!body || typeof body !== "object" || Array.isArray(body)) {
        return json(res, 400, { error: "Provide a valid block request." });
      }
      const username = String(body.username || "").trim();
      if (!/^[A-Za-z0-9_-]{3,16}$/.test(username) || typeof body.blocked !== "boolean") {
        return json(res, 400, { error: "Provide a valid player and block status." });
      }

      let outcome;
      const updated = await updateAccounts(db => {
        const user = db.users[actor.id];
        const target = Object.values(db.users).find(candidate =>
          candidate.username.toLowerCase() === username.toLowerCase());
        if (!user || !target) {
          outcome = "not-found";
          return NO_ACCOUNT_WRITE;
        }
        if (user.id === target.id) {
          outcome = "self";
          return NO_ACCOUNT_WRITE;
        }
        const alreadyBlocked = hasBlockedUser(user, target.id);
        if (body.blocked && !alreadyBlocked &&
            (Array.isArray(user.blockedUserIds) ? user.blockedUserIds.length : 0) >= MAX_BLOCKED_USERS) {
          outcome = "limit";
          return NO_ACCOUNT_WRITE;
        }
        const changed = setBlockedUser(user, target.id, body.blocked);
        outcome = "updated";
        return {
          id: user.id,
          blockedUserIds: user.blockedUserIds,
          username: target.username,
          blocked: body.blocked,
          changed,
        };
      });

      if (!updated) {
        if (outcome === "not-found") return json(res, 404, { error: "Player not found." });
        if (outcome === "self") return json(res, 400, { error: "You cannot block your own profile." });
        if (outcome === "limit") return json(res, 409, { error: "Your block list is full. Unblock someone before adding another player." });
      }
      for (const client of wss.clients) {
        if (client.account?.id === updated.id) {
          client.account.blockedUserIds = updated.blockedUserIds;
        }
      }
      while (matchQueuedPlayers()) {}
      return json(res, 200, {
        username: updated.username,
        blocked: updated.blocked,
        changed: updated.changed,
      });
    })().catch(error => accountRequestError(res, error));
    return;
  }

  if (url.pathname === "/api/players" && req.method === "GET") {
    const search = String(url.searchParams.get("search") || "").trim();
    const offsetValue = url.searchParams.get("offset") || "0";
    if (search.length > 32) return json(res, 400, { error: "Player search must be 32 characters or fewer." });
    if (!/^\d+$/.test(offsetValue) || !Number.isSafeInteger(Number(offsetValue))) {
      return json(res, 400, { error: "Invalid player page offset." });
    }
    try {
      const db = await readAccounts();
      const viewer = await sessionUser(req);
      if (rejectRateLimited(
        req,
        res,
        rateLimiters.playerSearch,
        viewer?.id || req.socket?.remoteAddress || "unknown",
      )) return;
      const players = browsePlayers(db.users, {
        search,
        offset: Number(offsetValue),
        limit: PLAYER_PAGE_SIZE + 1,
        getStats: userStats,
        isVisible: user => !hasBlockedUser(user, viewer?.id),
      });
      const hasMore = players.length > PLAYER_PAGE_SIZE;
      return json(res, 200, {
        players: players.slice(0, PLAYER_PAGE_SIZE)
          .map(({ user, stats }) => publicDirectoryUser(user, stats, viewer)),
        hasMore,
      });
    } catch (error) { return accountRequestError(res, error); }
  }

  if (url.pathname === "/api/leaderboard" && req.method === "GET") {
    try {
      const admin = isAdmin(await sessionUser(req));
      const db = await readAccounts();
      const players = rankedLeaderboard(db.users, {
        limit: admin ? Infinity : LEADERBOARD_SIZE,
        getStats: userStats,
      });
      return json(res, 200, {
        isAdmin: admin,
        players: players.map(({ user, stats }) => ({
          ...publicDirectoryUser(user, stats),
          ...(admin ? {
            banned: Boolean(user.banned),
            isAdminPlayer: isAdmin(user),
          } : {}),
        })),
      });
    } catch (error) { return accountRequestError(res, error); }
  }

  if (url.pathname === "/api/admin/reports" && req.method === "GET") {
    (async () => {
      const actor = await sessionUser(req);
      if (!isAdmin(actor)) return json(res, 403, { error: "Admin access is required." });
      if (rejectRateLimited(req, res, rateLimiters.adminReports, actor.id)) return;

      const db = await readAccounts();
      const oldCount = Array.isArray(db.reports) ? db.reports.length : 0;
      pruneClosedReports(db);
      if (db.reports.length !== oldCount) {
        await updateAccounts(currentDb => {
          pruneClosedReports(currentDb);
          return true;
        });
      }
      const sortedReports = [...db.reports]
        .sort((first, second) => Date.parse(second.createdAt) - Date.parse(first.createdAt));
      const reports = [
        ...sortedReports.filter(report => report.status === "open"),
        ...sortedReports.filter(report => report.status !== "open").slice(0, 100),
      ]
        .map(report => ({
          id: report.id,
          reporterUsername: report.reporterUsername,
          reporterDeleted: Boolean(report.reporterDeleted),
          targetUsername: report.targetUsername,
          targetDeleted: Boolean(report.targetDeleted),
          reason: report.reason,
          details: report.details,
          status: report.status,
          createdAt: report.createdAt,
          closedAt: report.closedAt || null,
        }));
      return json(res, 200, { reports });
    })().catch(error => accountRequestError(res, error));
    return;
  }

  if (url.pathname.startsWith("/api/admin/reports/") && req.method === "POST") {
    (async () => {
      const actor = await sessionUser(req);
      if (!isAdmin(actor)) return json(res, 403, { error: "Admin access is required." });
      if (rejectRateLimited(req, res, rateLimiters.adminReports, actor.id)) return;

      let reportId;
      try {
        reportId = decodeURIComponent(url.pathname.slice("/api/admin/reports/".length));
      } catch {
        return json(res, 400, { error: "Invalid report identifier." });
      }
      const body = await readBody(req);
      if (!body || typeof body !== "object" || Array.isArray(body) ||
          !reportId || !["resolved", "dismissed"].includes(body.status)) {
        return json(res, 400, { error: "Choose resolved or dismissed for this report." });
      }

      let outcome;
      const updated = await updateAccounts(db => {
        const report = (Array.isArray(db.reports) ? db.reports : [])
          .find(candidate => candidate.id === reportId);
        if (!report) {
          outcome = "not-found";
          return NO_ACCOUNT_WRITE;
        }
        if (report.status === body.status) {
          outcome = "unchanged";
          return NO_ACCOUNT_WRITE;
        }
        report.status = body.status;
        report.closedAt = new Date().toISOString();
        outcome = "updated";
        return { id: report.id, status: report.status, closedAt: report.closedAt };
      });
      if (!updated) {
        if (outcome === "not-found") return json(res, 404, { error: "Report not found." });
        if (outcome === "unchanged") return json(res, 200, { id: reportId, status: body.status, changed: false });
      }
      return json(res, 200, { ...updated, changed: true });
    })().catch(error => accountRequestError(res, error));
    return;
  }

  if (url.pathname === "/api/admin/leaderboard-ban" && req.method === "POST") {
    (async () => {
      const actor = await sessionUser(req);
      if (!isAdmin(actor)) return json(res, 403, { error: "Admin access is required." });

      const body = await readBody(req);
      const username = String(body.username || "").trim();
      if (!/^[A-Za-z0-9_-]{3,16}$/.test(username) || typeof body.banned !== "boolean") {
        return json(res, 400, { error: "Provide a valid username and ban status." });
      }

      let outcome;
      const updated = await updateAccounts(db => {
        const target = Object.values(db.users).find(user =>
          user.username.toLowerCase() === username.toLowerCase());
        if (!target) {
          outcome = "not-found";
          return NO_ACCOUNT_WRITE;
        }
        if (isAdmin(target)) {
          outcome = "admin";
          return NO_ACCOUNT_WRITE;
        }
        if (Boolean(target.banned) === body.banned) {
          outcome = "unchanged";
          return NO_ACCOUNT_WRITE;
        }
        target.banned = body.banned;
        outcome = "updated";
        return { id: target.id, username: target.username, banned: target.banned };
      });

      if (!updated) {
        if (outcome === "not-found") return json(res, 404, { error: "Player not found." });
        if (outcome === "admin") return json(res, 403, { error: "Admins cannot be banned." });
        if (outcome === "unchanged") {
          return json(res, 200, { username, banned: body.banned, changed: false });
        }
      }

      if (updated.banned) {
        for (const client of wss.clients) {
          if (client.account?.id !== updated.id) continue;
          client.account.banned = true;
          client.close(1008, "This account has been banned.");
        }
      }
      return json(res, 200, {
        username: updated.username,
        banned: updated.banned,
        changed: true,
      });
    })().catch(error => accountRequestError(res, error));
    return;
  }

  if (url.pathname === "/api/admin/leaderboard-rubies" && req.method === "POST") {
    (async () => {
      const actor = await sessionUser(req);
      if (!isAdmin(actor)) return json(res, 403, { error: "Admin access is required." });

      const body = await readBody(req);
      const username = String(body.username || "").trim();
      if (!/^[A-Za-z0-9_-]{3,16}$/.test(username) ||
          !["add", "remove"].includes(body.operation) ||
          !Number.isSafeInteger(body.amount) || body.amount < 1) {
        return json(res, 400, { error: "Provide a valid player, operation, and positive whole-number amount." });
      }

      let outcome;
      const updated = await updateAccounts(db => {
        const target = Object.values(db.users).find(user =>
          user.username.toLowerCase() === username.toLowerCase());
        if (!target) {
          outcome = "not-found";
          return NO_ACCOUNT_WRITE;
        }
        target.stats = userStats(target);
        const balance = target.stats.rubies;
        if (!Number.isSafeInteger(balance) || balance < 0) {
          outcome = "invalid-balance";
          return NO_ACCOUNT_WRITE;
        }
        if (body.operation === "remove" && body.amount > balance) {
          outcome = "insufficient-balance";
          return NO_ACCOUNT_WRITE;
        }
        if (body.operation === "add" && body.amount > Number.MAX_SAFE_INTEGER - balance) {
          outcome = "balance-overflow";
          return NO_ACCOUNT_WRITE;
        }

        target.stats.rubies += body.operation === "add" ? body.amount : -body.amount;
        outcome = "updated";
        return {
          username: target.username,
          operation: body.operation,
          amount: body.amount,
          balance: target.stats.rubies,
        };
      });

      if (!updated) {
        if (outcome === "not-found") return json(res, 404, { error: "Player not found." });
        if (outcome === "insufficient-balance") {
          return json(res, 400, { error: "The player does not have enough Rubies to remove that amount." });
        }
        if (outcome === "balance-overflow") {
          return json(res, 400, { error: "That amount exceeds the maximum Ruby balance." });
        }
        if (outcome === "invalid-balance") {
          return json(res, 409, { error: "The player's Ruby balance is invalid and could not be changed." });
        }
      }
      return json(res, 200, updated);
    })().catch(error => accountRequestError(res, error));
    return;
  }

  if (url.pathname.startsWith("/api/runs/") && req.method === "GET") {
    let runId;
    try { runId = decodeURIComponent(url.pathname.slice("/api/runs/".length)); }
    catch { return json(res, 400, { error: "Invalid run link." }); }
    try {
      const db = await readAccounts();
      const found = findReplayableRunById(db.users, runId);
      if (!found) return json(res, 404, { error: "That challenge run could not be found." });
      return json(res, 200, {
        run: {
          ...found.summary,
          subject: bank.units[found.summary.unitKey] || "AP Physics 1",
          avatar: found.user.avatar || (found.user.isGuest ? "/default-avatar.svg" : null),
          avatarFrame: getProfileFrameState(found.user).equippedFrame,
          badges: getCosmeticsState(found.user).equippedBadges,
        },
      });
    } catch (error) { return accountRequestError(res, error); }
  }

  if (url.pathname.startsWith("/api/profiles/") && req.method === "GET") {
    let username;
    try { username = decodeURIComponent(url.pathname.slice("/api/profiles/".length)); }
    catch { return json(res, 400, { error: "Invalid profile name." }); }
    try {
      const db = await readAccounts();
      const user = Object.values(db.users).find(candidate => candidate.username.toLowerCase() === username.toLowerCase());
      if (!user) return json(res, 404, { error: "Profile not found." });
      const viewer = await sessionUser(req);
      if (hasBlockedUser(user, viewer?.id)) return json(res, 404, { error: "Profile not found." });
      const canReviewQuestions = viewer?.id === user.id;
      const blocked = usersBlockEachOther(viewer, user);
      return json(res, 200, {
        canReviewQuestions,
        canGhost: !blocked && ghostableMatches(user.history).length > 0,
        blockedByMe: hasBlockedUser(viewer, user.id),
        blockedByThem: hasBlockedUser(user, viewer?.id),
        user: {
          ...publicUser(user),
          history: visibleMatchHistory(Array.isArray(user.history) ? user.history : [], canReviewQuestions),
        },
      });
    } catch (error) { return accountRequestError(res, error); }
  }

  if (url.pathname === "/api/profile/avatar" && req.method === "PUT") {
    (async () => {
      const body = await readBody(req);
      const user = await sessionUser(req);
      if (!user) return json(res, 401, { error: "Sign in to edit your profile." });
      if (user.isGuest) return json(res, 403, { error: "Sign in to customize your profile picture." });
      const avatar = typeof body.avatar === "string" ? body.avatar : null;
      if (avatar && !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(avatar)) {
        return json(res, 400, { error: "Choose a PNG, JPEG, or WebP image." });
      }
      const updated = await updateAccounts(db => {
        if (!db.users[user.id]) return NO_ACCOUNT_WRITE;
        db.users[user.id].avatar = avatar;
        return db.users[user.id];
      });
      if (!updated) return json(res, 404, { error: "Profile not found." });
      return json(res, 200, { user: publicUser(updated) });
    })().catch(error => accountRequestError(res, error));
    return;
  }

  if (url.pathname === "/api/shop/purchase" && req.method === "POST") {
    (async () => {
      const body = await readBody(req);
      const itemId = body && typeof body === "object" && !Array.isArray(body)
        ? (body.itemId ?? body.frameId)
        : undefined;
      const user = await sessionUser(req);
      if (!user) return json(res, 401, { error: "Create a profile before shopping." });

      let outcome;
      const updated = await updateAccounts(db => {
        const account = db.users[user.id];
        if (!account) {
          outcome = "not-found";
          return NO_ACCOUNT_WRITE;
        }
        outcome = purchaseCosmetic(account, itemId).status;
        return outcome === "purchased" ? account : NO_ACCOUNT_WRITE;
      });
      if (!updated) {
        if (outcome === "unknown-item") return json(res, 400, { error: "That item is not available." });
        if (outcome === "achievement-only") return json(res, 400, { error: "That badge is unlocked by an achievement, not Rubies." });
        if (outcome === "already-owned") return json(res, 409, { error: "You already own that item." });
        if (outcome === "insufficient-rubies") return json(res, 409, { error: "You don't have enough Rubies for that item." });
        return json(res, 404, { error: "Profile not found." });
      }
      return json(res, 200, { user: publicUser(updated) });
    })().catch(error => accountRequestError(res, error));
    return;
  }

  if (url.pathname === "/api/profile/badges" && req.method === "PUT") {
    (async () => {
      const body = await readBody(req);
      if (!body || typeof body !== "object" || Array.isArray(body) || !Array.isArray(body.badges)) {
        return json(res, 400, { error: "Choose valid profile badges." });
      }
      const user = await sessionUser(req);
      if (!user) return json(res, 401, { error: "Sign in to customize your profile." });

      let outcome;
      const updated = await updateAccounts(db => {
        const account = db.users[user.id];
        if (!account) {
          outcome = "not-found";
          return NO_ACCOUNT_WRITE;
        }
        outcome = setEquippedBadges(account, body.badges).status;
        return outcome === "equipped" ? account : NO_ACCOUNT_WRITE;
      });
      if (!updated) {
        if (outcome === "too-many-badges") return json(res, 400, { error: "You can display up to 3 badges at once." });
        if (outcome === "unknown-item" || outcome === "invalid-badges") {
          return json(res, 400, { error: "Choose valid profile badges." });
        }
        if (outcome === "not-owned") return json(res, 409, { error: "Unlock that badge before displaying it." });
        return json(res, 404, { error: "Profile not found." });
      }
      return json(res, 200, { user: publicUser(updated) });
    })().catch(error => accountRequestError(res, error));
    return;
  }

  if (url.pathname === "/api/profile/cosmetic" && req.method === "PUT") {
    (async () => {
      const body = await readBody(req);
      if (!body || typeof body !== "object" || Array.isArray(body) ||
          typeof body.category !== "string" ||
          (body.itemId !== null && typeof body.itemId !== "string")) {
        return json(res, 400, { error: "Choose a valid cosmetic item." });
      }
      const user = await sessionUser(req);
      if (!user) return json(res, 401, { error: "Sign in to customize your profile." });

      let outcome;
      const updated = await updateAccounts(db => {
        const account = db.users[user.id];
        if (!account) {
          outcome = "not-found";
          return NO_ACCOUNT_WRITE;
        }
        outcome = equipCosmetic(account, body.category, body.itemId).status;
        return outcome === "equipped" ? account : NO_ACCOUNT_WRITE;
      });
      if (!updated) {
        if (outcome === "unknown-category" || outcome === "unknown-item") {
          return json(res, 400, { error: "That cosmetic item is not available." });
        }
        if (outcome === "not-owned") return json(res, 409, { error: "Buy that item before equipping it." });
        return json(res, 404, { error: "Profile not found." });
      }

      const cosmetics = getCosmeticsState(updated).equipped;
      for (const client of wss.clients) {
        if (client.account?.id !== user.id) continue;
        const room = client.room;
        const role = client.role;
        const player = room?.players?.[role];
        if (!player || player.accountId !== user.id) continue;
        if (body.category === "sound" && room.playerSounds) {
          room.playerSounds[role] = cosmetics.sound;
        }
        if (body.category === "opponentEffect" && room.playerOpponentEffects) {
          room.playerOpponentEffects[role] = cosmetics.opponentEffect;
        }
        if (room.playerCosmetics?.[role]) {
          room.playerCosmetics[role] = cosmetics;
        }
        if (body.category === "frame") {
          for (const participantRole of ["host", "guest"]) {
            const participant = room.players[participantRole];
            if (participant?.ws) send(participant.ws, {
              type: "player_frame_updated",
              role,
              avatarFrame: cosmetics.frame,
            });
          }
        }
        if (body.category === "banner") {
          for (const participantRole of ["host", "guest"]) {
            const participant = room.players[participantRole];
            if (participant?.ws) send(participant.ws, {
              type: "player_banner_updated",
              role,
              bannerId: cosmetics.banner,
            });
          }
        }
      }
      return json(res, 200, { user: publicUser(updated) });
    })().catch(error => accountRequestError(res, error));
    return;
  }

  if (url.pathname === "/api/profile/frame" && req.method === "PUT") {
    (async () => {
      const body = await readBody(req);
      if (!body || typeof body !== "object" || Array.isArray(body) ||
          (body.frameId !== null && typeof body.frameId !== "string")) {
        return json(res, 400, { error: "Choose a valid profile frame." });
      }
      const user = await sessionUser(req);
      if (!user) return json(res, 401, { error: "Sign in to customize your profile." });

      let outcome;
      const updated = await updateAccounts(db => {
        const account = db.users[user.id];
        if (!account) {
          outcome = "not-found";
          return NO_ACCOUNT_WRITE;
        }
        outcome = equipProfileFrame(account, body.frameId).status;
        return outcome === "equipped" ? account : NO_ACCOUNT_WRITE;
      });
      if (!updated) {
        if (outcome === "unknown-item") return json(res, 400, { error: "That frame is not available." });
        if (outcome === "not-owned") return json(res, 409, { error: "Buy that frame before equipping it." });
        return json(res, 404, { error: "Profile not found." });
      }

      const equippedFrame = getProfileFrameState(updated).equippedFrame;
      for (const client of wss.clients) {
        if (client.account?.id !== user.id) continue;
        const room = client.room;
        const role = client.role;
        const player = room?.players?.[role];
        if (!player || player.accountId !== user.id) continue;
        for (const participantRole of ["host", "guest"]) {
          const participant = room.players[participantRole];
          if (participant?.ws) send(participant.ws, {
            type: "player_frame_updated",
            role,
            avatarFrame: equippedFrame,
          });
        }
      }
      return json(res, 200, { user: publicUser(updated) });
    })().catch(error => accountRequestError(res, error));
    return;
  }

  if (url.pathname === "/api/profile/username" && req.method === "PUT") {
    (async () => {
      const body = await readBody(req);
      const username = String(body.username || "").trim();
      if (!/^[A-Za-z0-9_-]{3,16}$/.test(username)) {
        return json(res, 400, { error: "Username must be 3-16 letters, numbers, _ or -." });
      }
      const user = await sessionUser(req);
      if (!user) return json(res, 401, { error: "Sign in to change your username." });

      let outcome;
      const updated = await updateAccounts(db => {
        outcome = renameAccountUsername(db, user.id, username);
        return outcome.status === "updated" ? outcome.user : NO_ACCOUNT_WRITE;
      });
      if (!updated) {
        if (outcome?.status === "taken") return json(res, 409, { error: "That username is already taken." });
        return json(res, 404, { error: "Profile not found." });
      }

      for (const client of wss.clients) {
        if (client.account?.id !== user.id) continue;
        client.account.username = updated.username;
        const room = client.room;
        const role = client.role;
        const player = room?.players?.[role];
        if (!player || player.accountId !== user.id) continue;
        player.name = updated.username;
        for (const participantRole of ["host", "guest"]) {
          const participant = room.players[participantRole];
          if (participant?.ws) send(participant.ws, {
            type: "player_renamed",
            role,
            username: updated.username,
          });
        }
      }
      return json(res, 200, { user: publicUser(updated) });
    })().catch(error => accountRequestError(res, error));
    return;
  }

  if (url.pathname === "/api/logout" && req.method === "POST") {
    if (neonAuthEnabled) {
      return json(res, 200, { ok: true }, { "Set-Cookie": clearGuestCookie(req) });
    }
    const token = parseCookies(req).vector_session;
    if (token) sessions.delete(token);
    res.writeHead(200, cookieHeaders({
      "Set-Cookie": [
        "vector_session=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0",
        clearGuestCookie(req),
      ],
    }));
    res.end(JSON.stringify({ ok: true }));
    return;
  }

  let p = decodeURIComponent(req.url.split("?")[0]);
  if (p === "/") p = "/index.html";
  if (p === "/shop" || p === "/shop/") p = "/shop.html";
  if (p === "/settings" || p === "/settings/") p = "/settings.html";
  if (p === "/leaderboard" || p === "/leaderboard/") p = "/leaderboard.html";
  if (p === "/privacy" || p === "/privacy/") p = "/privacy.html";
  if (/^\/profile\/[A-Za-z0-9_-]{3,16}\/?$/.test(p)) p = "/profile.html";
  const file = path.join(PUB, path.normalize(p));
  if (!file.startsWith(PUB)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end("Not found"); }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
    res.end(data);
  });
});

const wss = new WebSocketServer({
  server,
  maxPayload: 16 * 1024,
  handleProtocols: protocols => protocols.has("vector") ? "vector" : false,
});
const rooms = new Map();
const matchmakingQueue = [];

const sendSerialized = (ws, message) => { if (ws && ws.readyState === 1) ws.send(message); };
const send = (ws, o) => sendSerialized(ws, JSON.stringify(o));
const both = (r, o) => { send(r.players.host.ws, o); send(r.players.guest && r.players.guest.ws, o); };
const other = role => (role === "host" ? "guest" : "host");

function broadcastQueueActivity(source, mode) {
  wss.clients.forEach(ws => {
    if (ws !== source && ws.readyState === 1 && ws.account && ws.account.id !== source.account.id) {
      send(ws, { type: "queue_activity", mode });
    }
  });
}

function clearRematch(ws) {
  const rematch = ws && ws.rematch;
  if (!rematch) return;
  rematch.accepted.clear();
  for (const player of [rematch.players.host.ws, rematch.players.guest.ws]) {
    if (player && player.rematch === rematch) {
      player.rematch = null;
      if (player !== ws) send(player, { type: "rematch_cancelled" });
    }
  }
}

function onlineCount() {
  const players = new Set();
  wss.clients.forEach(ws => {
    if (ws.readyState === 1 && ws.account) players.add(ws.account.id);
  });
  return players.size;
}

function broadcastPresence() {
  const message = { type: "presence", online: onlineCount() };
  wss.clients.forEach(ws => send(ws, message));
}

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randChoice(values) {
  return values[randInt(0, values.length - 1)];
}

function formatNumber(value) {
  return String(Number(value.toFixed(3)));
}

function makeMC(index, text, answer, distractors, unit) {
  const suffix = unit ? ` ${unit}` : "";
  const correct = formatNumber(answer) + suffix;
  const choices = [...new Set([correct, ...distractors.map(value => formatNumber(value) + suffix)])];
  for (const factor of [0.5, 2, 1.5, 0.75, 3]) {
    if (choices.length === 4) break;
    const alternative = formatNumber(answer === 0 ? choices.length : answer * factor) + suffix;
    if (!choices.includes(alternative)) choices.push(alternative);
  }
  shuffle(choices);
  const original = bank.mc[index];
  return { ...original, q: text, choices, answer: choices.indexOf(correct) };
}

function makeChoiceMC(index, text, correct, distractors) {
  const choices = shuffle([correct, ...distractors]);
  return { ...bank.mc[index], q: text, choices, answer: choices.indexOf(correct) };
}

function makeFRQ(index, text, answer) {
  return { ...bank.frq[index], q: text, answer: Number(answer.toFixed(4)) };
}

const mcVariants = {
  0: () => {
    const distance = randInt(200, 800), time = randInt(25, 90), speed = distance / time;
    return {
      ...makeMC(0, `A runner completes one full lap around a ${distance} m circular track in ${time} s. What is her average velocity for the lap?`, 0, [speed, -speed, speed * 2], "m/s"),
      diagram: {
        type: "circular-motion",
        variant: "flat-curve",
        radiusLabel: `1 lap = ${distance} m`,
        speedLabel: `t = ${time} s`,
        centerLabel: "v_avg = ?",
        description: `A runner completing one full ${distance} m circular lap in ${time} seconds, returning to the start.`,
      },
    };
  },
  1: () => createCollisionTimeVariant(randChoice, makeMC),
  2: () => createTopAccelerationVariant(randInt, randChoice, (_idx, text, ans, dist, unit) => makeMC(2, text, ans, dist, unit)),
  4: () => createFreeFallComparisonVariant(randInt, randChoice, (_idx, text, correct, dist) => makeChoiceMC(4, text, correct, dist)),
  5: () => createProjectileRangeVariant(bank.mc[5], randChoice, shuffle),
};

const frqVariants = {};

// Question templates (templates/*.js): adds randomized questions to the bank and makes every question eligible.
attachTemplates({ bank, mcVariants, frqVariants });

const questionSelector = createQuestionSelector({
  bank,
  modeLevels: MODE_LEVELS,
  mcVariants,
  frqVariants,
  shuffle,
});

function scheduleBotAnswer(r, role, overrideDelayMs = null) {
  const questionIndex = r.race.progress[role];
  if (questionIndex >= r.total || r.phase !== "q" || r.race.answers[role] !== null) return;
  clearTimeout(r.botTimer);
  const difficulty = r.botProfile || BOT_DIFFICULTIES[r.botDifficulty];
  const it = r.items[questionIndex];
  const delay = overrideDelayMs ?? getBotAnswerDelay(difficulty, entry(it).diff, randInt);
  r.botAnswerDueAt = Date.now() + delay;
  r.botTimer = setTimeout(() => {
    if (rooms.get(r.code) !== r || r.phase !== "q" ||
        r.race.progress[role] !== questionIndex || r.race.answers[role] !== null) return;
    const question = entry(it);
    let answer;
    if (Math.random() < difficulty.accuracy) answer = question.answer;
    else if (it.t === "m") {
      answer = randChoice(question.choices.map((_, index) => index).filter(index => index !== question.answer));
    } else {
      const offset = Math.max(1, Math.abs(question.answer) * randChoice([0.1, 0.2, 0.35, 0.5]));
      answer = question.answer + (Math.random() < 0.5 ? -offset : offset);
    }
    onAnswer(r, role, questionIndex, answer);
  }, delay);
}

function instantiateQuestion(it) {
  const source = it.t === "m" ? bank.mc[it.i] : bank.frq[it.i];
  let question;
  if (it.t === "m") {
    question = mcVariants[it.i]?.();
    if (!question) {
      const correct = source.choices[source.answer];
      const choices = shuffle([...source.choices]);
      question = { ...source, choices, answer: choices.indexOf(correct) };
    }
  } else question = frqVariants[it.i]?.() || source;
  return { ...it, question };
}

const entry = it => it.question || (it.t === "m" ? bank.mc[it.i] : bank.frq[it.i]);

function sendProgress(r) {
  for (const role of ["host", "guest"]) {
    send(r.players[role].ws, {
      type: "progress",
      progress: { ...r.race.progress },
      scores: { ...r.race.scores },
      total: r.total,
    });
  }
}

function sendRoundState(r) {
  const message = {
    type: "round_state",
    round: r.questionIndex,
    answers: { ...r.race.answers },
    timedOut: {
      host: Boolean(r.roundTimedOut?.host),
      guest: Boolean(r.roundTimedOut?.guest),
    },
    deadlineAt: r.questionDeadlineAt,
    graceEndsAt: r.graceEndsAt,
    graceRemainingMs: r.graceEndsAt === null
      ? null
      : Math.max(0, r.graceEndsAt - Date.now()),
  };
  for (const role of ["host", "guest"]) send(r.players[role].ws, message);
}

function sendTimeoutResult(r, role, questionIndex) {
  const it = r.items[questionIndex], b = entry(it);
  send(r.players[role].ws, {
    type: "answer_result",
    questionIndex,
    correct: false,
    timedOut: true,
    finished: questionIndex === r.total - 1,
    answer: b.answer,
    unit: b.unitLabel || null,
    ...(it.t === "f" ? { tolerance: b.tolerance } : {}),
  });
}

function showFinalScoreAndEnd(r, correctAnswers, timedOutAnswers) {
  if (r.practice) {
    void endMatch(r);
    return;
  }
  clearTimeout(r.questionTimer);
  clearTimeout(r.graceTimer);
  clearTimeout(r.botTimer);
  clearTimeout(r.ghostTimer);
  clearTimeout(r.breakTimer);
  r.questionTimer = null;
  r.graceTimer = null;
  r.botTimer = null;
  r.ghostTimer = null;
  r.graceEndsAt = null;
  r.phase = "final_break";
  both(r, {
    type: "round_break",
    nextQuestion: r.total,
    total: r.total,
    scores: { ...r.race.scores },
    correctAnswers,
    timedOutAnswers,
    durationMs: FINAL_SCORE_BREAK_MS,
    tiebreaker: r.tiebreakerActive,
    practice: false,
    final: true,
  });
  r.breakTimer = setTimeout(() => {
    if (rooms.get(r.code) !== r || r.phase !== "final_break") return;
    r.breakTimer = null;
    void endMatch(r);
  }, FINAL_SCORE_BREAK_MS);
}

function resolveQuestion(r, questionIndex) {
  if (rooms.get(r.code) !== r || r.phase !== "q" ||
      r.questionIndex !== questionIndex || !questionResolved(r.race)) return;
  const correctAnswers = {
    host: r.race.answers.host === "correct",
    guest: r.race.answers.guest === "correct",
  };
  const timedOutAnswers = {
    host: Boolean(r.roundTimedOut?.host),
    guest: Boolean(r.roundTimedOut?.guest),
  };
  clearTimeout(r.questionTimer);
  clearTimeout(r.graceTimer);
  clearTimeout(r.botTimer);
  clearTimeout(r.ghostTimer);
  r.questionTimer = null;
  r.graceTimer = null;
  r.botTimer = null;
  r.ghostTimer = null;
  r.graceEndsAt = null;

  advanceQuestion(r.race, r.total, Date.now() - r.startedAt);
  if (shouldPlayTiebreaker(r.race, r.total, r.tiebreakerItem !== null)) {
    r.items.push(r.tiebreakerItem);
    r.questionHistory.push(createQuestionHistoryEntry(r.tiebreakerItem, entry(r.tiebreakerItem)));
    r.tiebreakerItem = null;
    r.tiebreakerActive = true;
    r.total++;
    r.race.finishedAt = { host: null, guest: null };
  }
  sendProgress(r);
  if (r.practice) {
    r.phase = "practice_review";
    return;
  }
  if (raceComplete(r.race, r.total)) {
    showFinalScoreAndEnd(r, correctAnswers, timedOutAnswers);
    return;
  }
  r.phase = "break";
  const breakDurationMs = r.practice ? 1_400 : BETWEEN_QUESTIONS_MS;
  both(r, {
    type: "round_break",
    nextQuestion: r.race.progress.host + 1,
    total: r.total,
    scores: { ...r.race.scores },
    correctAnswers,
    timedOutAnswers,
    durationMs: breakDurationMs,
    tiebreaker: r.tiebreakerActive,
    practice: Boolean(r.practice),
  });
  r.breakTimer = setTimeout(() => {
    if (rooms.get(r.code) !== r || r.phase !== "break") return;
    r.breakTimer = null;
    sendQuestion(r);
  }, breakDurationMs);
}

function lockPendingPlayers(r, questionIndex) {
  for (const role of ["host", "guest"]) {
    if (r.race.answers[role] !== null) continue;
    if (lockAnswer(r.race, role, r.total, Date.now() - r.startedAt)) {
      if (r.roundTimedOut) r.roundTimedOut[role] = true;
      sendTimeoutResult(r, role, questionIndex);
    }
  }
  sendRoundState(r);
}

function startGracePeriod(r, questionIndex) {
  const questionDiff = r.items[questionIndex] ? entry(r.items[questionIndex]).diff : null;
  const graceMs = getGracePeriodMs(questionDiff);
  const remainingMs = Math.max(0, (r.questionDeadlineAt || Date.now()) - Date.now());
  const effectiveGraceMs = Math.min(graceMs, remainingMs);
  clearTimeout(r.questionTimer);
  r.questionTimer = null;
  r.graceEndsAt = Date.now() + effectiveGraceMs;
  sendRoundState(r);
  r.graceTimer = setTimeout(() => {
    if (rooms.get(r.code) !== r || r.phase !== "q" ||
        r.questionIndex !== questionIndex || questionResolved(r.race)) return;
    lockPendingPlayers(r, questionIndex);
    resolveQuestion(r, questionIndex);
  }, effectiveGraceMs);
}

function parsePracticeTimer(raw) {
  if (raw === "none") return "none";
  if (raw === "standard" || raw === undefined || raw === null || raw === "") return "standard";
  const seconds = Number(raw);
  if (Number.isInteger(seconds) && seconds >= 10 && seconds <= 600) return seconds;
  return "standard";
}

function sendQuestion(r) {
  const round = r.race.progress.host;
  if (round >= r.total || r.race.progress.guest !== round) return;
  r.phase = "q";
  const it = r.items[round], b = entry(it), t = it.t;
  const untimed = Boolean(r.practice && r.practiceTimer === "none");
  const durationMs = untimed
    ? null
    : (r.practice && Number.isFinite(r.practiceTimer) ? r.practiceTimer * 1000 : getQuestionTimeLimit(b.diff));
  r.questionIndex = round;
  r.questionStartedAt = Date.now();
  r.questionDeadlineAt = untimed ? null : Date.now() + durationMs;
  r.graceEndsAt = null;
  r.roundTimedOut = { host: false, guest: false };
  if (!untimed) {
    r.questionTimer = setTimeout(() => {
      if (rooms.get(r.code) !== r || r.phase !== "q" || r.questionIndex !== round) return;
      lockPendingPlayers(r, round);
      resolveQuestion(r, round);
    }, durationMs);
  }
  const questionMessage = JSON.stringify({
    type: "question", round, total: r.total, t, text: b.q, mode: r.mode,
    subject: bank.units[r.units], unitKey: r.units, topic: it.topic || b.topic || null,
    difficulty: bank.difficulties[b.diff],
    ...(b.diagram === undefined ? {} : { diagram: b.diagram }),
    untimed,
    durationMs, deadlineAt: r.questionDeadlineAt,
    remainingMs: untimed ? null : Math.max(0, r.questionDeadlineAt - Date.now()),
    tiebreaker: r.tiebreakerActive && round === r.baseTotal,
    ...(t === "m" ? { choices: b.choices } : { unit: b.unitLabel }),
  });
  for (const role of ["host", "guest"]) {
    sendSerialized(r.players[role].ws, questionMessage);
  }
  if (r.bot) scheduleBotAnswer(r, "guest");
  if (r.ghost) scheduleGhostAnswer(r, round, durationMs);
}

function scheduleGhostAnswer(r, questionIndex, durationMs) {
  clearTimeout(r.ghostTimer);
  r.ghostTimer = null;
  r.ghostAnswerDueAt = null;
  const question = r.players.guest.ghostQuestions[questionIndex];
  if (!question || question.playerAnswer === null) return;
  const delay = ghostAnswerDelay(question, durationMs);
  r.ghostAnswerDueAt = r.questionStartedAt + delay;
  r.ghostTimer = setTimeout(() => {
    if (rooms.get(r.code) !== r || r.phase !== "q" ||
        r.questionIndex !== questionIndex || r.race.answers.guest !== null) return;
    onAnswer(r, "guest", questionIndex, question.playerAnswer, false, delay);
  }, delay);
}

async function endMatch(r) {
  if (r.phase === "done") return;
  const winner = r.practice ? null : matchWinner(r.race);
  r.phase = "done";
  clearTimeout(r.botTimer);
  clearTimeout(r.questionTimer);
  clearTimeout(r.graceTimer);
  clearTimeout(r.ghostTimer);
  clearTimeout(r.breakTimer);
  let historySaved = true;
  let updatedStreaks = { host: 0, guest: 0 };
  let runIds = { host: null, guest: null };
  try {
    const recorded = await recordMatchResult(r);
    if (recorded) {
      updatedStreaks = recorded.streaks || updatedStreaks;
      runIds = recorded.runIds || runIds;
    }
  } catch (error) {
    historySaved = false;
    console.error("Failed to save match result:", error);
  }
  const isSelfGhostWinner = Boolean(
    r.ghost && winner && r.ghostOwnerId && r.ghostOwnerId === r.players[winner]?.accountId,
  );
  if (!r.practice && !isSelfGhostWinner && winner && r.players[winner].accountId) {
    awardRubyReward(r.players[winner], 50);
  }
  const winnerWinAnimation = !r.practice && winner && r.playerCosmetics?.[winner]?.winAnimation
    ? r.playerCosmetics[winner].winAnimation
    : null;
  const winnerDefeatTaunt = !r.practice && winner && r.playerCosmetics?.[winner]?.defeatTaunt
    ? r.playerCosmetics[winner].defeatTaunt
    : null;
  const result = {
    type: "end",
    practice: Boolean(r.practice),
    scores: r.race.scores,
    progress: r.race.progress,
    total: r.total,
    winner,
    winnerWinAnimation,
    winnerDefeatTaunt,
    historySaved,
    rematchAllowed: !r.ghost,
  };
  const focusTopics = r.players.guest?.focusTopics || r.players.guest?.practiceTopics || null;
  const rematch = result.rematchAllowed
    ? {
        units: r.units,
        mode: r.mode,
        players: r.players,
        bot: r.bot,
        botDifficulty: r.botDifficulty,
        botProfile: r.botProfile,
        practice: r.practice,
        practiceTimer: r.practiceTimer,
        focusTopics,
        topicScope: r.topicScope,
        accepted: new Set(),
      }
    : null;
  for (const role of ["host", "guest"]) {
    if (r.players[role].ws) r.players[role].ws.rematch = rematch;
    const opponent = r.players[role === "host" ? "guest" : "host"];
    const playerAccount = r.players[role].ws?.account;
    const opponentUsername = !r.practice && !r.bot && !opponent.isGhost && opponent.accountId
      ? opponent.name
      : null;
    send(r.players[role].ws, {
      ...result,
      opponentUsername,
      opponentBlockedByMe: Boolean(opponentUsername && hasBlockedUser(playerAccount, opponent.accountId)),
      winStreak: updatedStreaks[role] || 0,
      runId: runIds[role] || null,
      questions: questionsForPlayer(r.questionHistory, role, {
        includeOpponentSplits: !r.practice,
      }),
    });
  }
  rooms.delete(r.code);
  [r.players.host.ws, r.players.guest.ws].forEach(w => { if (w) w.room = null; });
}

function awardRubyReward(player, amount, questionIndex) {
  void updateAccounts(db => {
    const user = db.users[player.accountId];
    if (!user) return NO_ACCOUNT_WRITE;
    user.stats = userStats(user);
    return { amount, balance: awardRubies(user.stats, amount) };
  }).then(reward => {
    if (reward === null) throw new Error("Player account no longer exists.");
    send(player.ws, {
      type: "ruby_balance",
      ...reward,
      ...(questionIndex === undefined ? {} : { questionIndex }),
    });
  }).catch(error => {
    console.error("Failed to award Ruby:", error);
    send(player.ws, {
      type: "ruby_error",
      message: "Your Ruby reward could not be saved. Please try again later.",
    });
  });
}

async function recordMatchResult(r) {
  if (!r.players.guest) return { streaks: { host: 0, guest: 0 }, runIds: { host: null, guest: null } };
  const winner = r.practice ? null : matchWinner(r.race);
  const streaks = { host: 0, guest: 0 };
  const runIds = { host: null, guest: null };
  await updateAccounts(db => {
    const users = {};
    const outcomes = {};
    const ratingChanges = { host: null, guest: null };
    for (const role of ["host", "guest"]) {
      const player = r.players[role];
      users[role] = player && player.accountId ? db.users[player.accountId] : null;
      if (users[role]) users[role].stats = userStats(users[role]);
      outcomes[role] = r.practice ? "practice" : winner === null ? "draw" : winner === role ? "win" : "loss";
    }

    if (r.mode === "ranked" && !r.practice && users.host && users.guest) {
      const hostRating = users.host.stats.rating;
      const guestRating = users.guest.stats.rating;
      const hostScore = outcomes.host === "win" ? 1 : outcomes.host === "draw" ? 0.5 : 0;
      const expectedHost = 1 / (1 + 10 ** ((guestRating - hostRating) / 400));
      ratingChanges.host = Math.round(32 * (hostScore - expectedHost));
      ratingChanges.guest = -ratingChanges.host;
    }

    for (const role of ["host", "guest"]) {
      const user = users[role];
      if (!user) continue;
      const opponent = r.players[other(role)];
      const result = outcomes[role];
      const isSelfGhost = Boolean(r.ghost && r.ghostOwnerId && r.ghostOwnerId === user.id);
      recordMatchStats(user.stats, result, r.mode, ratingChanges[role], !r.bot && !r.practice && !isSelfGhost);
      streaks[role] = user.stats.winStreak || 0;
      const playerQuestions = questionsForPlayer(r.questionHistory, role, {
        includeOpponentSplits: !r.practice,
      });
      const runId = replayableMatches([{ questions: playerQuestions }]).length === 1
        ? crypto.randomBytes(6).toString("base64url")
        : null;
      runIds[role] = runId;
      user.history = Array.isArray(user.history) ? user.history : [];
      user.history.unshift({
        ...(runId ? { runId } : {}),
        playedAt: new Date().toISOString(),
        mode: r.practice ? "practice" : r.mode,
        unitKey: r.units,
        opponent: r.practice ? "Solo Practice" : opponent.accountId && !db.users[opponent.accountId] ? "Deleted player" : opponent.name,
        opponentUsername: opponent.accountId && db.users[opponent.accountId] ? db.users[opponent.accountId].username : null,
        opponentId: opponent.accountId && db.users[opponent.accountId] ? opponent.accountId : null,
        score: r.race.scores[role],
        opponentScore: r.practice ? null : r.race.scores[other(role)],
        total: r.total,
        result,
        ratingChange: ratingChanges[role],
        questions: playerQuestions,
      });
    }
    return users.host || users.guest ? true : NO_ACCOUNT_WRITE;
  });
  return { streaks, runIds };
}

function onAnswer(r, role, questionIndex, v, cheatViolation = false, recordedResponseTimeMs = null) {
  if (r.phase !== "q" || r.race.progress[role] >= r.total ||
      questionIndex !== r.questionIndex || questionIndex !== r.race.progress[role] ||
      r.race.answers[role] !== null) return;
  const activeDeadline = r.graceEndsAt ?? r.questionDeadlineAt;
  if (activeDeadline !== null && Date.now() >= activeDeadline) {
    lockPendingPlayers(r, questionIndex);
    resolveQuestion(r, questionIndex);
    return;
  }
  const it = r.items[questionIndex], b = entry(it);
  recordPlayerAnswer(
    r.questionHistory[questionIndex],
    role,
    cheatViolation ? null : v,
    Number.isFinite(recordedResponseTimeMs) ? recordedResponseTimeMs : Date.now() - r.questionStartedAt,
  );
  const ok = !cheatViolation && (it.t === "m"
    ? v === b.answer
    : typeof v === "number" && isFinite(v) && Math.abs(v - b.answer) <= b.tolerance * Math.abs(b.answer));
  if (role === "guest" && r.bot) clearTimeout(r.botTimer);
  const elapsedMs = Date.now() - r.startedAt;
  if (!submitAnswer(r.race, role, ok, r.total, elapsedMs)) return;
  const rubyReward = ok && r.players[role].accountId
    ? (r.practice ? randomPracticeRubyReward() : randomRubyReward())
    : null;
  const answeredFirst = r.race.answers[other(role)] === null;
  if (r.practice && role === "host" && r.race.answers.guest === null) {
    lockAnswer(r.race, "guest", r.total, elapsedMs);
  }
  const correctSoundId = ok ? (r.playerSounds?.[role] || null) : null;
  const opponentEffectId = ok ? (r.playerOpponentEffects?.[role] || null) : null;
  send(r.players[role].ws, {
    type: "answer_result",
    questionIndex,
    correct: ok,
    finished: questionIndex === r.total - 1,
    answer: b.answer,
    unit: b.unitLabel || null,
    ...(correctSoundId ? { soundId: correctSoundId } : {}),
    ...(cheatViolation ? { cheatViolation: true } : {}),
    ...(it.t === "f" ? { tolerance: b.tolerance } : {}),
  });
  send(r.players[other(role)].ws, {
    type: "opponent_answer",
    correct: ok,
    answeredFirst,
    ...(ok && answeredFirst && correctSoundId ? { soundId: correctSoundId } : {}),
    ...(opponentEffectId ? { opponentEffectId } : {}),
  });
  if (rubyReward !== null) awardRubyReward(r.players[role], rubyReward, questionIndex);
  if (cheatViolation) {
    send(r.players[role].ws, {
      type: "laugh",
      name: r.players[other(role)].name,
    });
  }
  const tiebreakerRound = r.tiebreakerActive && questionIndex === r.baseTotal;
  if (tiebreakerRound && ok && !r.practice) {
    const correctAnswers = {
      host: r.race.answers.host === "correct",
      guest: r.race.answers.guest === "correct",
    };
    const timedOutAnswers = {
      host: Boolean(r.roundTimedOut?.host),
      guest: Boolean(r.roundTimedOut?.guest),
    };
    sendProgress(r);
    showFinalScoreAndEnd(r, correctAnswers, timedOutAnswers);
    return;
  }
  if (ok && !tiebreakerRound && !questionResolved(r.race) && r.graceEndsAt === null) {
    startGracePeriod(r, questionIndex);
  } else {
    sendRoundState(r);
  }
  if (questionResolved(r.race)) {
    resolveQuestion(r, questionIndex);
    return;
  }
  if (r.bot && role === "host" && r.race.answers.guest === null) {
    const effectiveDeadline = r.graceEndsAt !== null
      ? Math.min(r.graceEndsAt, r.questionDeadlineAt || r.graceEndsAt)
      : r.questionDeadlineAt;
    const botWouldTimeOut = Boolean(
      effectiveDeadline && r.botAnswerDueAt && r.botAnswerDueAt > effectiveDeadline,
    );
    const remainingMs = Math.max(0, (r.botAnswerDueAt || 0) - Date.now());
    const followupMs = randInt(700, 1300);
    if (botWouldTimeOut) {
      clearTimeout(r.botTimer);
      const timeoutDelay = Math.min(followupMs, Math.max(0, effectiveDeadline - Date.now()));
      r.botTimer = setTimeout(() => {
        if (rooms.get(r.code) !== r || r.phase !== "q" ||
            r.race.progress.guest !== questionIndex || r.race.answers.guest !== null) return;
        if (lockAnswer(r.race, "guest", r.total, Date.now() - r.startedAt)) {
          if (r.roundTimedOut) r.roundTimedOut.guest = true;
          sendRoundState(r);
          if (questionResolved(r.race)) resolveQuestion(r, questionIndex);
        }
      }, timeoutDelay);
    } else if (remainingMs > followupMs) {
      scheduleBotAnswer(r, "guest", followupMs);
    }
  }
  if (r.ghost && role === "host" && r.race.answers.guest === null) {
    const ghostQuestion = r.players.guest.ghostQuestions[questionIndex];
    const deadline = r.graceEndsAt ?? r.questionDeadlineAt;
    const willAnswerBeforeDeadline = Boolean(
      ghostQuestion && ghostQuestion.playerAnswer !== null &&
      r.ghostAnswerDueAt !== null && r.ghostAnswerDueAt < deadline,
    );
    const remainingMs = willAnswerBeforeDeadline ? Math.max(0, r.ghostAnswerDueAt - Date.now()) : Infinity;
    const followupMs = randInt(700, 1200);
    if (remainingMs > followupMs) {
      clearTimeout(r.ghostTimer);
      r.ghostTimer = setTimeout(() => {
        if (rooms.get(r.code) !== r || r.phase !== "q" ||
            r.questionIndex !== questionIndex || r.race.answers.guest !== null) return;
        if (willAnswerBeforeDeadline) {
          const durationMs = r.questionDeadlineAt ? Math.max(0, r.questionDeadlineAt - r.questionStartedAt) : 120_000;
          onAnswer(r, "guest", questionIndex, ghostQuestion.playerAnswer, false, ghostAnswerDelay(ghostQuestion, durationMs));
        } else {
          lockPendingPlayers(r, questionIndex);
          resolveQuestion(r, questionIndex);
        }
      }, followupMs);
    }
  }
}

function onCheatViolation(r, role, questionIndex, reason) {
  if (r.practice) return;
  if (reason !== "paste" && reason !== "window_hidden") return;
  onAnswer(r, role, questionIndex, null, true);
}

const CHAT_MAX_LENGTH = 160;
const CHAT_COOLDOWN_MS = 400;
const BOT_CHAT_REPLIES = [
  "gg!",
  "Check your units.",
  "F = ma, never forget.",
  "Good luck keeping up.",
  "Nice solve.",
  "Mind the sign on g.",
];

function sanitizeChatText(value) {
  return String(value ?? "").replace(/\s+/g, " ").trim().slice(0, CHAT_MAX_LENGTH);
}

function onChat(ws, rawText) {
  const now = Date.now();
  if (ws.lastChatAt && now - ws.lastChatAt < CHAT_COOLDOWN_MS) return;
  const text = sanitizeChatText(rawText);
  if (!text) return;
  if (!rateLimiters.chat.consume(ws.chatRateKey || ws.account?.id || "unknown").allowed) {
    return send(ws, { type: "chat_error", message: "Chat is limited to 8 messages every 10 seconds." });
  }
  ws.lastChatAt = now;

  if (ws.room) {
    const r = ws.room;
    if (r.practice || !r.players[ws.role]) return;
    const opponent = r.players[ws.role === "host" ? "guest" : "host"];
    if (usersBlockEachOther(ws.account, opponent?.ws?.account)) {
      return send(ws, { type: "chat_error", message: "Chat is unavailable because one player has blocked the other." });
    }
    both(r, {
      type: "chat",
      senderRole: ws.role,
      name: r.players[ws.role].name,
      text,
      timestamp: now,
    });
    if (r.bot && ws.role === "host" && (!r.lastBotChatAt || now - r.lastBotChatAt >= 4000) && Math.random() < 0.75) {
      r.lastBotChatAt = now;
      const botName = r.players.guest.name;
      setTimeout(() => {
        if (rooms.get(r.code) !== r || r.phase === "done") return;
        send(r.players.host.ws, {
          type: "chat",
          senderRole: "guest",
          name: botName,
          text: randChoice(BOT_CHAT_REPLIES),
          timestamp: Date.now(),
        });
      }, randInt(700, 1300));
    }
    return;
  }

  const rematch = ws.rematch;
  if (!rematch || rematch.practice) return;
  const senderRole = ws === rematch.players.host.ws
    ? "host"
    : ws === rematch.players.guest.ws
      ? "guest"
      : null;
  if (!senderRole) return;
  const message = {
    type: "chat",
    senderRole,
    name: rematch.players[senderRole].name,
    text,
    timestamp: now,
  };
  for (const player of [rematch.players.host.ws, rematch.players.guest.ws]) {
    if (player && player.rematch === rematch) send(player, message);
  }
  if (rematch.bot && senderRole === "host" && (!rematch.lastBotChatAt || now - rematch.lastBotChatAt >= 4000)) {
    rematch.lastBotChatAt = now;
    const botName = rematch.players.guest.name;
    setTimeout(() => {
      if (ws.rematch !== rematch) return;
      send(ws, {
        type: "chat",
        senderRole: "guest",
        name: botName,
        text: "gg, run it back!",
        timestamp: Date.now(),
      });
    }, 800);
  }
}

function onLaugh(r, role) {
  if (r.phase !== "q" || !r.players[role]) return;
  const penaltyMs = addLaughPenalty(r.race, role);
  const emoteId = r.playerCosmetics?.[role]?.emote || null;
  send(r.players[role].ws, { type: "laugh_result", penaltyMs });
  send(r.players[other(role)].ws, {
    type: "laugh",
    name: r.players[role].name,
    ...(emoteId ? { emoteId } : {}),
  });
}

function newCode() {
  const L = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  let c;
  do { c = Array.from({ length: 4 }, () => L[Math.floor(Math.random() * L.length)]).join(""); }
  while (rooms.has(c));
  return c;
}

function makeRoom(units, mode, host, guest = null, replayItems = null, replayTiebreaker = null, topicScope = null) {
  clearRematch(host.ws);
  if (guest && guest.ws && guest.ws !== host.ws) clearRematch(guest.ws);
  const { pickWithTopics, pickWithinTopics, pickTiebreaker } = questionSelector;
  const requestedTopics = guest?.focusTopics || guest?.practiceTopics || null;
  const selection = replayItems ? null : topicScope
    ? pickWithinTopics(units, mode, topicScope)
    : pickWithTopics(units, mode, requestedTopics);
  const items = replayItems || selection.questions.map(instantiateQuestion);
  const candidate = (replayItems || (guest && guest.isPractice)) ? null : pickTiebreaker(units, mode, selection.questions, selection.topics);
  const tiebreakerItem = replayItems ? replayTiebreaker : (candidate ? instantiateQuestion(candidate) : null);
  const r = {
    code: newCode(), units, mode, items, total: items.length, phase: guest ? "q" : "lobby",
    focusTopics: selection ? selection.topics : [],
    topicScope,
    baseTotal: items.length,
    tiebreakerItem,
    tiebreakerActive: false,
    bot: Boolean(guest && guest.isBot), botDifficulty: guest && guest.difficulty, botProfile: guest && guest.botProfile || null,
    ghost: Boolean(guest && guest.isGhost),
    practice: Boolean(guest && guest.isPractice),
    practiceTimer: guest && guest.isPractice ? parsePracticeTimer(guest.practiceTimer) : "standard",
    race: createRaceState(),
    questionTimer: null,
    graceTimer: null,
    breakTimer: null,
    questionIndex: null,
    questionDeadlineAt: null,
    graceEndsAt: null,
    players: { host, guest },
    questionHistory: items.map(item => createQuestionHistoryEntry(item, entry(item))),
  };
  rooms.set(r.code, r);
  host.ws.room = r; host.ws.role = "host"; host.ws.queued = false;
  if (guest && guest.ws) { guest.ws.room = r; guest.ws.role = "guest"; guest.ws.queued = false; }
  return r;
}

async function startMatch(r) {
  const names = { host: r.players.host.name, guest: r.players.guest.name };
  const db = await readAccounts();
  const ratings = {
    host: db.users[r.players.host.accountId] ? userStats(db.users[r.players.host.accountId]).rating : 1000,
    guest: r.bot ? null : db.users[r.players.guest.accountId] ? userStats(db.users[r.players.guest.accountId]).rating : 1000,
  };
  const avatars = {
    host: db.users[r.players.host.accountId]?.avatar ||
      (db.users[r.players.host.accountId]?.isGuest ? "/default-avatar.svg" : null),
    guest: r.bot ? null : r.players.guest.isGhost
      ? r.players.guest.avatar || "/default-avatar.svg"
      : db.users[r.players.guest.accountId]?.avatar ||
        (db.users[r.players.guest.accountId]?.isGuest ? "/default-avatar.svg" : null),
  };
  const avatarFrames = {
    host: db.users[r.players.host.accountId]
      ? getProfileFrameState(db.users[r.players.host.accountId]).equippedFrame
      : null,
    guest: r.bot ? null : r.players.guest.isGhost
      ? r.players.guest.avatarFrame || null
      : db.users[r.players.guest.accountId]
        ? getProfileFrameState(db.users[r.players.guest.accountId]).equippedFrame
        : null,
  };
  r.playerSounds = {
    host: db.users[r.players.host.accountId]
      ? getCosmeticsState(db.users[r.players.host.accountId]).equipped.sound
      : null,
    guest: r.bot ? null : r.players.guest.isGhost
      ? r.players.guest.soundId || null
      : db.users[r.players.guest.accountId]
        ? getCosmeticsState(db.users[r.players.guest.accountId]).equipped.sound
        : null,
  };
  r.playerOpponentEffects = {
    host: db.users[r.players.host.accountId]
      ? getCosmeticsState(db.users[r.players.host.accountId]).equipped.opponentEffect
      : null,
    guest: r.bot ? null : r.players.guest.isGhost
      ? r.players.guest.opponentEffectId || null
      : db.users[r.players.guest.accountId]
        ? getCosmeticsState(db.users[r.players.guest.accountId]).equipped.opponentEffect
        : null,
  };
  const avatarBadges = {
    host: db.users[r.players.host.accountId]
      ? getCosmeticsState(db.users[r.players.host.accountId]).equippedBadges
      : [],
    guest: r.bot ? [] : r.players.guest.isGhost
      ? r.players.guest.badges || []
      : db.users[r.players.guest.accountId]
        ? getCosmeticsState(db.users[r.players.guest.accountId]).equippedBadges
        : [],
  };
  const playerCosmetics = {
    host: db.users[r.players.host.accountId]
      ? getCosmeticsState(db.users[r.players.host.accountId]).equipped
      : {},
    guest: r.bot ? {} : r.players.guest.isGhost
      ? r.players.guest.cosmetics || {}
      : db.users[r.players.guest.accountId]
        ? getCosmeticsState(db.users[r.players.guest.accountId]).equipped
        : {},
  };
  r.playerCosmetics = playerCosmetics;
  if (r.practice) {
    r.startedAt = Date.now();
    send(r.players.host.ws, {
      type: "start",
      names,
      role: "host",
      avatars,
      avatarFrames,
      playerCosmetics,
      total: r.total,
      practice: true,
    });
    r.phase = "q";
    sendProgress(r);
    sendQuestion(r);
    return;
  }
  const bot = r.bot ? { difficulty: r.botDifficulty, label: (r.botProfile || BOT_DIFFICULTIES[r.botDifficulty]).label } : null;
  const ghost = r.ghost ? { source: r.ghostSource } : null;
  r.phase = "countdown";
  send(r.players.host.ws, { type: "matchup", names, role: "host", mode: r.mode, ratings, avatars, avatarFrames, avatarBadges, playerCosmetics, bot, ghost, focusTopics: r.focusTopics, remainingMs: MATCH_COUNTDOWN_MS });
  send(r.players.guest.ws, { type: "matchup", names, role: "guest", mode: r.mode, ratings, avatars, avatarFrames, avatarBadges, playerCosmetics, bot, ghost, focusTopics: r.focusTopics, remainingMs: MATCH_COUNTDOWN_MS });
  r.timer = setTimeout(() => {
    if (rooms.get(r.code) !== r || r.phase !== "countdown") return;
    r.startedAt = Date.now();
    send(r.players.host.ws, { type: "start", names, role: "host", avatars, avatarFrames, playerCosmetics, total: r.total });
    send(r.players.guest.ws, { type: "start", names, role: "guest", avatars, avatarFrames, playerCosmetics, total: r.total });
    r.phase = "q";
    sendProgress(r);
    sendQuestion(r);
  }, MATCH_COUNTDOWN_MS);
}

function startMatchSafely(r) {
  startMatch(r).catch(error => {
    console.error("Failed to start match:", error);
    both(r, { type: "error", message: "Match could not start because account storage is unavailable." });
    rooms.delete(r.code);
    [r.players.host.ws, r.players.guest && r.players.guest.ws].forEach(playerSocket => {
      if (playerSocket) playerSocket.room = null;
    });
  });
}

function leaveQueue(ws) {
  const index = matchmakingQueue.findIndex(entry => entry.ws === ws);
  if (index !== -1) matchmakingQueue.splice(index, 1);
  ws.queued = false;
}

function chooseSubject(units) {
  return units[Math.floor(Math.random() * units.length)];
}

function compatibleTopicScope(unit, mode, first, second) {
  const constrainedEntries = [first, second]
    .filter(entry => entry.units === unit && entry.topicScope);
  if (!constrainedEntries.length) return { compatible: true, topicScope: null };
  const topicScope = constrainedEntries[0].topicScope
    .filter(topicId => constrainedEntries.every(entry => entry.topicScope.includes(topicId)));
  if (!topicScope.length) return { compatible: false, topicScope: null };
  try {
    questionSelector.pickWithinTopics(unit, mode, topicScope);
  } catch (error) {
    if (error instanceof InsufficientTopicQuestionsError) return { compatible: false, topicScope: null };
    throw error;
  }
  return { compatible: true, topicScope };
}

function matchQueuedPlayers() {
  for (let i = 0; i < matchmakingQueue.length; i++) {
    for (let j = i + 1; j < matchmakingQueue.length; j++) {
      const host = matchmakingQueue[i];
      const guest = matchmakingQueue[j];
      if (host.ws.account.id === guest.ws.account.id) continue;
      if (usersBlockEachOther(host.ws.account, guest.ws.account)) continue;
      if (host.mode !== guest.mode) continue;
      const sharedUnits = [...host.units].filter(unit => guest.units.includes(unit));
      const compatibleUnits = sharedUnits
        .map(unit => ({ unit, ...compatibleTopicScope(unit, host.mode, host, guest) }))
        .filter(candidate => candidate.compatible);
      if (!compatibleUnits.length) continue;

      matchmakingQueue.splice(j, 1);
      matchmakingQueue.splice(i, 1);
      const match = chooseSubject(compatibleUnits);
      const r = makeRoom(match.unit, host.mode,
        { ws: host.ws, name: host.ws.account.username, accountId: host.ws.account.id },
        { ws: guest.ws, name: guest.ws.account.username, accountId: guest.ws.account.id },
        null, null, match.topicScope);
      startMatchSafely(r);
      return true;
    }
  }
  return false;
}

wss.on("connection", (ws, req) => {
  initializeSocket(ws, req).catch(error => {
    console.error("Failed to initialize WebSocket connection:", error);
    ws.close(1011, "Account storage is unavailable.");
  });
});

async function initializeSocket(ws, req) {
  const offeredProtocols = String(req.headers["sec-websocket-protocol"] || "").split(",").map(value => value.trim());
  const authProtocol = offeredProtocols.find(value => value.startsWith("auth."));
  const token = neonAuthEnabled ? authProtocol?.slice("auth.".length) : parseCookies(req).vector_session;
  const accountId = neonAuthEnabled
    ? await authSubjectFromToken(token)
    : token ? sessions.get(token) : null;
  const db = await readAccounts();
  const account = accountId ? db.users[accountId] : guestAccountForRequest(db, req);
  if (account?.banned) {
    send(ws, { type: "error", message: "This account is banned from playing." });
    ws.close(1008, "Account banned.");
    return;
  }
  ws.account = account ? {
    id: account.id,
    username: account.username,
    isGuest: Boolean(account.isGuest),
    blockedUserIds: Array.isArray(account.blockedUserIds) ? [...account.blockedUserIds] : [],
  } : null;
  ws.chatRateKey = ws.account?.id || crypto.randomUUID();
  ws.isAlive = true;
  ws.on("pong", () => { ws.isAlive = true; });
  send(ws, {
    type: "hello",
    units: bank.units,
    topics: TOPICS_BY_UNIT,
    modes: MODES,
    account: ws.account ? publicUser(account) : null,
    online: onlineCount(),
  });
  broadcastPresence();

  ws.on("message", raw => {
    if (ws.account?.banned) return;
    const now = Date.now();
    if (!ws.messageRateWindow || now - ws.messageRateWindow.startedAt >= 10_000) {
      ws.messageRateWindow = { startedAt: now, count: 0 };
    }
    ws.messageRateWindow.count++;
    if (ws.messageRateWindow.count > 60) {
      ws.close(1008, "Too many messages. Please reconnect shortly.");
      return;
    }
    if (!rateLimiters.socketMessages.consume(ws.account?.id || ws.chatRateKey).allowed) {
      ws.close(1008, "Too many messages. Please reconnect shortly.");
      return;
    }
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    const name = ws.account ? ws.account.username : String(m.name || "Player").trim().slice(0, 16) || "Player";

    if (m.type === "cancel_rematch") {
      clearRematch(ws);
      return;
    }

    if (m.type === "rematch") {
      const rematch = ws.rematch;
      if (!rematch || ws.room) {
        clearRematch(ws);
        return send(ws, { type: "rematch_unavailable" });
      }
      if (rematch.practice) {
        if (rematch.players.host.ws !== ws) {
          clearRematch(ws);
          return send(ws, { type: "rematch_unavailable" });
        }
        const { units, players, practiceTimer, focusTopics } = rematch;
        ws.rematch = null;
        try {
          const next = makeRoom(units, "casual",
            { ws, name: players.host.name, accountId: players.host.accountId },
            {
              ws: null,
              name: "Solo Practice",
              accountId: null,
              isPractice: true,
              practiceTimer,
              practiceTopics: focusTopics || null,
            });
          startMatchSafely(next);
        } catch (error) {
          if (error instanceof InsufficientTopicQuestionsError) {
            return send(ws, { type: "error", message: "Not enough questions in those subtopics. Choose more." });
          }
          throw error;
        }
        return;
      }
      if (rematch.bot) {
        if (rematch.players.host.ws !== ws) {
          clearRematch(ws);
          return send(ws, { type: "rematch_unavailable" });
        }
        const { units, mode, players, botDifficulty, botProfile, focusTopics } = rematch;
        ws.rematch = null;
        if (botDifficulty === "tailored") {
          void startTailoredBotMatch(ws, units, focusTopics || null);
          return;
        }
        try {
          const next = makeRoom(units, mode,
            { ws, name: players.host.name, accountId: players.host.accountId },
            {
              ws: null,
              name: players.guest.name,
              accountId: null,
              isBot: true,
              difficulty: botDifficulty,
              botProfile,
              focusTopics: focusTopics || null,
            });
          startMatchSafely(next);
        } catch (error) {
          if (error instanceof InsufficientTopicQuestionsError) {
            return send(ws, { type: "error", message: "Not enough questions in those subtopics. Choose more." });
          }
          throw error;
        }
        return;
      }
      const opponent = rematch.players.host.ws === ws
        ? rematch.players.guest.ws
        : rematch.players.host.ws;
      if (!opponent || opponent.readyState !== 1 || opponent.rematch !== rematch) {
        clearRematch(ws);
        return send(ws, { type: "rematch_unavailable" });
      }
      if (usersBlockEachOther(ws.account, opponent.account)) {
        clearRematch(ws);
        return send(ws, { type: "error", message: "You cannot rematch with a blocked player." });
      }
      rematch.accepted.add(ws);
      if (rematch.accepted.size < 2) {
        send(ws, { type: "rematch_waiting" });
        send(opponent, { type: "rematch_requested" });
        return;
      }
      const { units, mode, players, topicScope } = rematch;
      players.host.ws.rematch = null;
      players.guest.ws.rematch = null;
      rematch.accepted.clear();
      const next = makeRoom(units, mode,
        { ws: players.host.ws, name: players.host.name, accountId: players.host.accountId },
        { ws: players.guest.ws, name: players.guest.name, accountId: players.guest.accountId },
        null, null, topicScope);
      startMatchSafely(next);
      return;
    }

    if (m.type === "unqueue") {
      leaveQueue(ws);
      return send(ws, { type: "queue_cancelled" });
    }

    if (m.type === "queue" && !ws.room) {
      if (!ws.account) return send(ws, { type: "error", message: "Create a guest profile to play." });
      if (ws.queued) return send(ws, { type: "queued" });
      const units = [...new Set(String(m.units || "").split("").filter(k => bank.units[k]))].join("");
      if (!units) return send(ws, { type: "error", message: "Pick at least one unit." });
      const mode = MODES[m.mode] ? m.mode : "casual";
      if (mode === "ranked" && ws.account.isGuest) {
        return send(ws, { type: "error", message: "Sign in to play Ranked matches." });
      }
      const parsedScope = parseMatchTopicScope(units, mode, m.topics);
      if (!parsedScope.ok) return send(ws, { type: "error", message: parsedScope.message });
      matchmakingQueue.push({ ws, units, mode, topicScope: parsedScope.topicScope });
      ws.queued = true;
      if (!matchQueuedPlayers()) {
        send(ws, { type: "queued", mode, units, topics: parsedScope.topicScope || [] });
        broadcastQueueActivity(ws, mode);
      }
      return;
    }

    if (m.type === "practice" && !ws.room) {
      if (!ws.account) return send(ws, { type: "error", message: "Create a guest profile to play." });
      if (ws.queued) return send(ws, { type: "error", message: "Cancel your queue before starting practice." });
      const units = [...new Set(String(m.units || "").split("").filter(k => bank.units[k]))].join("");
      if (!units) return send(ws, { type: "error", message: "Pick at least one unit." });
      const unit = chooseSubject(units);
      const parsedTopics = parseRequestedTopics(unit, m.topics);
      if (!parsedTopics.ok) {
        return send(ws, { type: "error", message: "Choose valid subtopics for this subject." });
      }
      const requestedTopics = parsedTopics.topics;
      const practiceTimer = parsePracticeTimer(m.timer);
      let r;
      try {
        r = makeRoom(unit, "casual",
          { ws, name: ws.account.username, accountId: ws.account.id },
          {
            ws: null,
            name: "Solo Practice",
            accountId: null,
            isPractice: true,
            practiceTimer,
            practiceTopics: requestedTopics.length ? requestedTopics : null,
          });
      } catch (error) {
        if (error instanceof InsufficientTopicQuestionsError) {
          return send(ws, { type: "error", message: "Not enough questions in those subtopics. Choose more." });
        }
        throw error;
      }
      startMatchSafely(r);
      return;
    }

    if (m.type === "bot" && !ws.room) {
      if (!ws.account) return send(ws, { type: "error", message: "Create a guest profile to play." });
      if (ws.queued) return send(ws, { type: "error", message: "Cancel your queue before starting a bot match." });
      const units = [...new Set(String(m.units || "").split("").filter(k => bank.units[k]))].join("");
      if (!units) return send(ws, { type: "error", message: "Pick at least one unit." });
      const unit = chooseSubject(units);
      const parsedTopics = parseRequestedTopics(unit, m.topics);
      if (!parsedTopics.ok) {
        return send(ws, { type: "error", message: "Choose valid subtopics for this subject." });
      }
      const requestedTopics = parsedTopics.topics;
      if (m.difficulty === "tailored") {
        void startTailoredBotMatch(ws, unit, requestedTopics.length ? requestedTopics : null);
        return;
      }
      const requestedDiff = m.difficulty === "medium" ? "hard" : m.difficulty;
      const difficulty = BOT_DIFFICULTIES[requestedDiff] ? requestedDiff : null;
      if (!difficulty) return send(ws, { type: "error", message: "Choose a bot difficulty." });
      const botName = `study1v1 Bot (${BOT_DIFFICULTIES[difficulty].label})`;
      let r;
      try {
        r = makeRoom(unit, "casual",
          { ws, name: ws.account.username, accountId: ws.account.id },
          {
            ws: null,
            name: botName,
            accountId: null,
            isBot: true,
            difficulty,
            focusTopics: requestedTopics.length ? requestedTopics : null,
          });
      } catch (error) {
        if (error instanceof InsufficientTopicQuestionsError) {
          return send(ws, { type: "error", message: "Not enough questions in those subtopics. Choose more." });
        }
        throw error;
      }
      startMatchSafely(r);
      return;
    }

    if (m.type === "create" && !ws.room) {
      if (!ws.account) return send(ws, { type: "error", message: "Create a guest profile to play." });
      if (ws.queued) return send(ws, { type: "error", message: "Cancel your queue before creating a private match." });
      const units = [...new Set(String(m.units || "").split("").filter(k => bank.units[k]))].join("");
      if (!units) return send(ws, { type: "error", message: "Pick at least one unit." });
      const mode = MODES[m.mode] ? m.mode : "casual";
      if (mode === "ranked" && ws.account.isGuest) {
        return send(ws, { type: "error", message: "Sign in to play Ranked matches." });
      }
      const parsedScope = parseMatchTopicScope(units, mode, m.topics);
      if (!parsedScope.ok) return send(ws, { type: "error", message: parsedScope.message });
      const unit = chooseSubject(units);
      const r = makeRoom(unit, mode, { ws, name, accountId: ws.account.id },
        null, null, null, parsedScope.topicScope);
      send(ws, { type: "created", code: r.code, units: unit, mode, total: r.total, multipleChoice: 3, freeResponse: 2, focusTopics: r.focusTopics });
    }

    else if (m.type === "join" && !ws.room) {
      if (!ws.account) return send(ws, { type: "error", message: "Create a guest profile to play." });
      if (ws.queued) return send(ws, { type: "error", message: "Cancel your queue before joining a private match." });
      const r = rooms.get(String(m.code || "").toUpperCase());
      if (!r) return send(ws, { type: "error", message: "No match with that code." });
      if (r.players.guest || r.phase !== "lobby") return send(ws, { type: "error", message: "That match already started." });
      if (r.mode === "ranked" && ws.account.isGuest) return send(ws, { type: "error", message: "Sign in to play Ranked matches." });
      if (r.players.host.accountId === ws.account.id) return send(ws, { type: "error", message: "Join with a different account." });
      if (usersBlockEachOther(r.players.host.ws?.account, ws.account)) {
        return send(ws, { type: "error", message: "You cannot join a match hosted by a player who has blocked you or whom you have blocked." });
      }
      r.players.guest = { ws, name, accountId: ws.account && ws.account.id };
      ws.room = r; ws.role = "guest";
      startMatchSafely(r);
    }

    else if (m.type === "ghost" && !ws.room) {
      void startGhostMatch(ws, m).catch(error => {
        console.error("Failed to start ghost match:", error);
        send(ws, { type: "error", message: "Could not load that player's match history." });
      });
    }

    else if (m.type === "challenge_run" && !ws.room) {
      void startChallengeRunMatch(ws, m).catch(error => {
        console.error("Failed to start challenge run match:", error);
        send(ws, { type: "error", message: "Could not load that challenge run." });
      });
    }

    else if (m.type === "answer" && ws.room) onAnswer(ws.room, ws.role, m.questionIndex, m.value);
    else if (m.type === "practice_continue" && ws.room) {
      const r = ws.room;
      if (!r.practice || ws.role !== "host" || r.players.host.ws !== ws ||
          r.phase !== "practice_review" || m.questionIndex !== r.questionIndex) return;
      if (raceComplete(r.race, r.total)) void endMatch(r);
      else sendQuestion(r);
    }
    else if (m.type === "cheat_violation" && ws.room) onCheatViolation(ws.room, ws.role, m.questionIndex, m.reason);
    else if (m.type === "laugh" && ws.room) onLaugh(ws.room, ws.role);
    else if (m.type === "chat" && (ws.room || ws.rematch)) onChat(ws, m.text);
  });

  ws.on("close", () => {
    leaveQueue(ws);
    clearRematch(ws);
    broadcastPresence();
    const r = ws.room;
    if (!r) return;
    if (r.phase === "final_break") {
      clearTimeout(r.breakTimer);
      r.breakTimer = null;
      void endMatch(r);
      return;
    }
    clearTimeout(r.timer);
    clearTimeout(r.botTimer);
    clearTimeout(r.questionTimer);
    clearTimeout(r.graceTimer);
    clearTimeout(r.breakTimer);
    rooms.delete(r.code);
    const o = r.players[other(ws.role)];
    if (o && o.ws) { send(o.ws, { type: "left" }); o.ws.room = null; }
  });
}

function parseRequestedTopics(unit, rawTopics) {
  const requestedTopics = rawTopics === undefined || rawTopics === null ? [] : rawTopics;
  const availableTopicIds = new Set((TOPICS_BY_UNIT[unit] || []).map(topic => topic.id));
  if (!Array.isArray(requestedTopics) ||
      requestedTopics.length > availableTopicIds.size ||
      new Set(requestedTopics).size !== requestedTopics.length ||
      requestedTopics.some(topicId => typeof topicId !== "string" || !availableTopicIds.has(topicId))) {
    return { ok: false, topics: [] };
  }
  return { ok: true, topics: requestedTopics };
}

function parseMatchTopicScope(units, mode, rawTopics) {
  const requestedTopics = rawTopics === undefined || rawTopics === null ? [] : rawTopics;
  if (!Array.isArray(requestedTopics)) {
    return { ok: false, topicScope: null, message: "Choose valid subtopics for this subject." };
  }
  if (!requestedTopics.length) return { ok: true, topicScope: null };
  if (units.length !== 1) {
    return { ok: false, topicScope: null, message: "Choose one subject to limit a match to subtopics." };
  }
  const parsed = parseRequestedTopics(units, requestedTopics);
  if (!parsed.ok) {
    return { ok: false, topicScope: null, message: "Choose valid subtopics for this subject." };
  }
  try {
    questionSelector.pickWithinTopics(units, mode, parsed.topics);
  } catch (error) {
    if (error instanceof InsufficientTopicQuestionsError) {
      return { ok: false, topicScope: null, message: "Not enough questions in those subtopics. Choose more." };
    }
    throw error;
  }
  return { ok: true, topicScope: parsed.topics };
}

async function startTailoredBotMatch(ws, units, focusTopics = null) {
  if (!ws.account || ws.room || ws.queued) return;
  try {
    const db = await readAccounts();
    const user = db.users[ws.account.id];
    const botProfile = createPersonalizedBotDifficulty(user?.history || []);
    if (ws.room || ws.queued || ws.readyState !== 1) return;
    const unit = chooseSubject(units);
    const botName = `study1v1 Bot (${botProfile.label})`;
    let r;
    try {
      r = makeRoom(unit, "casual",
        { ws, name: ws.account.username, accountId: ws.account.id },
        { ws: null, name: botName, accountId: null, isBot: true, difficulty: "tailored", botProfile, focusTopics });
    } catch (error) {
      if (error instanceof InsufficientTopicQuestionsError) {
        return send(ws, { type: "error", message: "Not enough questions in those subtopics. Choose more." });
      }
      throw error;
    }
    startMatchSafely(r);
  } catch (error) {
    console.error("Failed to start tailored bot match:", error);
    send(ws, { type: "error", message: "Could not start tailored bot match." });
  }
}

function launchGhostReplayRoom(ws, target, replay, fallbackUnits, challengeRunId = null) {
  const mappedItems = replay.questions.map(question => ({
    t: question.t,
    diff: question.difficulty,
    ...(question.topic ? { topic: question.topic } : {}),
    question: {
      q: question.prompt,
      choices: question.choices,
      answer: question.correctAnswer,
      diff: question.difficulty,
      unitLabel: question.unit || "",
      tolerance: question.tolerance,
      ...(question.topic ? { topic: question.topic } : {}),
    },
  }));
  const items = mappedItems.slice(0, 5);
  const replayTiebreaker = mappedItems[5] || null;
  const unit = replay.match.unitKey && bank.units[replay.match.unitKey]
    ? replay.match.unitKey
    : chooseSubject(fallbackUnits);
  const guest = {
    ws: null,
    name: `${target.username}'s ghost`,
    accountId: null,
    isGhost: true,
    ghostQuestions: replay.questions,
    avatar: target.avatar || null,
    avatarFrame: getProfileFrameState(target).equippedFrame,
    badges: getCosmeticsState(target).equippedBadges,
    cosmetics: getCosmeticsState(target).equipped,
    soundId: getCosmeticsState(target).equipped.sound,
    opponentEffectId: getCosmeticsState(target).equipped.opponentEffect,
  };
  const room = makeRoom(unit, "casual", {
    ws, name: ws.account.username, accountId: ws.account.id,
  }, guest, items, replayTiebreaker);
  room.ghostSource = target.username;
  room.ghostOwnerId = target.id;
  room.challengeRunId = challengeRunId;
  startMatchSafely(room);
}

async function startGhostMatch(ws, message) {
  if (!ws.account) return send(ws, { type: "error", message: "Create a guest profile to play." });
  if (ws.queued) return send(ws, { type: "error", message: "Cancel your queue before starting a ghost match." });
  const units = [...new Set(String(message.units || "").split("").filter(key => bank.units[key]))].join("");
  if (!units) return send(ws, { type: "error", message: "Pick at least one unit." });
  const username = String(message.username || "").trim();
  if (!username) return send(ws, { type: "error", message: "Enter a player's username." });
  const db = await readAccounts();
  const target = Object.values(db.users).find(user =>
    user.username.toLowerCase() === username.toLowerCase());
  if (!target) return send(ws, { type: "error", message: "No player found with that username." });
  if (usersBlockEachOther(ws.account, target)) {
    return send(ws, { type: "error", message: "You cannot challenge a player who has blocked you or whom you have blocked." });
  }
  const replay = selectGhostMatch(target.history);
  if (!replay) return send(ws, {
    type: "error",
    message: "That player has no recent match with at least 3 of 5 correct to replay.",
  });
  launchGhostReplayRoom(ws, target, replay, units);
}

async function startChallengeRunMatch(ws, message) {
  if (!ws.account) return send(ws, { type: "error", message: "Create a guest profile to play." });
  if (ws.queued) return send(ws, { type: "error", message: "Cancel your queue before starting a challenge run." });
  const runId = String(message.runId || "").trim();
  const db = await readAccounts();
  const found = findReplayableRunById(db.users, runId);
  if (!found) return send(ws, { type: "error", message: "That challenge run could not be found." });
  if (usersBlockEachOther(ws.account, found.user)) {
    return send(ws, { type: "error", message: "You cannot challenge a player who has blocked you or whom you have blocked." });
  }
  const defaultUnit = Object.keys(bank.units)[0];
  launchGhostReplayRoom(ws, found.user, found, defaultUnit, found.summary.runId);
}

// Drop dead connections (also keeps hosted proxies from idling the socket).
const heartbeat = setInterval(() => {
  wss.clients.forEach(ws => {
    if (!ws.isAlive) return ws.terminate();
    ws.isAlive = false; ws.ping();
  });
}, 30000);
heartbeat.unref();

const reportCleanup = setInterval(() => {
  void updateAccounts(db => pruneClosedReports(db) ? true : NO_ACCOUNT_WRITE)
    .catch(error => console.error("Failed to expire old moderation reports:", error));
}, 60 * 60 * 1000);
reportCleanup.unref();

const PORT = process.env.PORT || 3000;
if (require.main === module) {
  initializeStorage()
    .then(() => server.listen(PORT, () => console.log("study1v1 running on http://localhost:" + PORT)))
    .catch(error => {
      console.error("Failed to initialize account storage:", error);
      process.exitCode = 1;
    });
}

module.exports = { server, initializeStorage };
