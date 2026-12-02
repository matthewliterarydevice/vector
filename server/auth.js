"use strict";

const crypto = require("crypto");
const { createRemoteJWKSet, jwtVerify } = require("jose");
const { getCosmeticsState, getProfileFrameState } = require("../shop-items");
const { findGuestAccountBySessionHash, mergeGuestAccountData } = require("../guest-account-data");
const { ghostableMatches } = require("../ghost-replay");
const { aggregateTopicPerformance } = require("../topic-performance");
const { hasBlockedUser, usersBlockEachOther } = require("../moderation");

function createAuthService({
  neonAuthEnabled,
  neonAuthBaseUrl,
  neonAuthJwksUrl,
  adminEmails,
  sessions,
  defaultStats,
  storage,
}) {
  const { readAccounts, updateAccounts, NO_ACCOUNT_WRITE } = storage;
  const authJwks = neonAuthEnabled ? createRemoteJWKSet(new URL(neonAuthJwksUrl)) : null;
  const neonAuthIssuer = neonAuthEnabled ? new URL(neonAuthBaseUrl).origin : null;

  function normalizeEmail(value) {
    const email = String(value || "").trim().toLowerCase();
    return email && email.includes("@") ? email : null;
  }

  function isAdmin(user) {
    return Boolean(
      user && !user.isGuest &&
      typeof user.email === "string" &&
      adminEmails.has(user.email.trim().toLowerCase()),
    );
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

  function userStats(user) {
    return { ...defaultStats, ...user.stats };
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
        stats: { ...defaultStats },
        history: [],
        ownedFrames: [],
        equippedFrame: null,
      };
      db.users[guest.id] = guest;
      return guest;
    });
    return { user, newToken: token };
  }

  async function authIdentityFromToken(token) {
    if (!neonAuthEnabled || !token) return null;
    try {
      const { payload } = await jwtVerify(token, authJwks, {
        issuer: neonAuthIssuer,
        audience: neonAuthIssuer,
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

  function cookieHeaders(extra = {}) {
    return { "Content-Type": "application/json", "Cache-Control": "no-store", ...extra };
  }

  function json(res, status, body, headers = {}) {
    res.writeHead(status, cookieHeaders(headers));
    res.end(JSON.stringify(body));
  }

  function accountRequestError(res, error) {
    if (error.message === "Invalid JSON" || error.message === "Request too large") {
      return json(res, 400, { error: error.message });
    }
    console.error("Account request failed:", error);
    return json(res, 503, { error: "Account storage is unavailable. Try again shortly." });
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

  return {
    normalizeEmail,
    isAdmin,
    hashPassword,
    verifyPassword,
    userStats,
    publicUser,
    publicDirectoryUser,
    isInvalidAuthToken,
    parseCookies,
    guestSessionHash,
    guestAccountForRequest,
    linkGuestAccount,
    secureCookieRequest,
    guestCookie,
    clearGuestCookie,
    getOrCreateGuest,
    sessionUser,
    authIdentityFromToken,
    authSubjectFromToken,
    accountRequestError,
    cookieHeaders,
    json,
    rejectRateLimited,
    readBody,
  };
}

module.exports = { createAuthService };
