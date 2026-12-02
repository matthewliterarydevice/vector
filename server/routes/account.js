"use strict";

const crypto = require("crypto");
const {
  completePendingAccountDeletion,
  createPendingAccountDeletion,
  deleteAccountData,
} = require("../../account-deletion");
const { deleteNeonAuthUser, NeonAuthApiError } = require("../../neon-auth-api");

async function handleAccountRoutes(req, res, url, ctx) {
  const { auth, storage, rateLimiters, sessions, getWss, config } = ctx;
  const { neonAuthEnabled, neonAuthBaseUrl, supportEmail, defaultStats } = config;
  const { updateAccounts, NO_ACCOUNT_WRITE } = storage;
  const {
    normalizeEmail,
    hashPassword,
    verifyPassword,
    publicUser,
    linkGuestAccount,
    guestAccountForRequest,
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
    parseCookies,
  } = auth;

  if (url.pathname === "/api/config" && req.method === "GET") {
    json(res, 200, {
      authEnabled: neonAuthEnabled,
      authUrl: neonAuthEnabled ? neonAuthBaseUrl : null,
      supportEmail,
    });
    return true;
  }

  if (url.pathname === "/api/register" && req.method === "POST") {
    if (neonAuthEnabled) {
      json(res, 404, { error: "Use Neon Auth to create an account." });
      return true;
    }
    if (rejectRateLimited(req, res, rateLimiters.auth)) return true;
    readBody(req).then(async body => {
      const username = String(body.username || "").trim().slice(0, 16);
      const email = normalizeEmail(body.email);
      const password = String(body.password || "");
      if (!/^[A-Za-z0-9_-]{3,16}$/.test(username)) {
        return json(res, 400, { error: "Username must be 3-16 letters, numbers, _ or -." });
      }
      if (password.length < 6) {
        return json(res, 400, { error: "Password must be at least 6 characters." });
      }
      const id = crypto.randomUUID();
      const user = {
        id,
        username,
        ...(email ? { email } : {}),
        passwordHash: hashPassword(password),
        stats: { ...defaultStats },
        ownedFrames: [],
        equippedFrame: null,
      };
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
    return true;
  }

  if (url.pathname === "/api/login" && req.method === "POST") {
    if (neonAuthEnabled) {
      json(res, 404, { error: "Use Neon Auth to sign in." });
      return true;
    }
    if (rejectRateLimited(req, res, rateLimiters.auth)) return true;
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
    return true;
  }

  if (url.pathname === "/api/me" && req.method === "GET") {
    try {
      const user = await sessionUser(req);
      if (user) {
        json(res, 200, { user: publicUser(user) });
        return true;
      }
      if (neonAuthEnabled) {
        const token = String(req.headers.authorization || "").match(/^Bearer (.+)$/i)?.[1];
        if (await authSubjectFromToken(token)) {
          json(res, 404, { error: "Complete your player profile to continue." });
          return true;
        }
      }
      const guest = await getOrCreateGuest(req);
      json(
        res,
        200,
        { user: publicUser(guest.user) },
        guest.newToken ? { "Set-Cookie": guestCookie(req, guest.newToken) } : {},
      );
    } catch (error) {
      accountRequestError(res, error);
    }
    return true;
  }

  if (url.pathname === "/api/account" && req.method === "DELETE") {
    (async () => {
      const user = await sessionUser(req);
      if (!user) return json(res, 401, { error: "Sign in to delete your account." });
      if (neonAuthEnabled && !user.isGuest) {
        return json(res, 404, { error: "Use Neon Auth to delete your account." });
      }
      if (rejectRateLimited(req, res, rateLimiters.deletions, user.id)) return;
      const userId = user.id;

      await updateAccounts(db => deleteAccountData(db, userId) ? true : NO_ACCOUNT_WRITE);
      for (const client of getWss().clients) {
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
    return true;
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
    return true;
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
      for (const client of getWss().clients) {
        if (client.account?.id === subject) client.close(1000, "Account deleted");
      }
      return json(res, 200, { ok: true });
    })().catch(error => {
      if (error instanceof NeonAuthApiError) {
        return json(res, error.statusCode, { error: error.message });
      }
      return accountRequestError(res, error);
    });
    return true;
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
      for (const client of getWss().clients) {
        if (client.account?.id === userId) client.close(1000, "Account deleted");
      }
      return json(res, 200, { ok: true });
    })().catch(error => accountRequestError(res, error));
    return true;
  }

  if (url.pathname === "/api/profile/claim" && req.method === "POST" && neonAuthEnabled) {
    try {
      const identity = await authIdentityFromToken(String(req.headers.authorization || "").match(/^Bearer (.+)$/i)?.[1]);
      const subject = identity?.sub || null;
      if (!subject) {
        json(res, 401, { error: "Sign in to create your profile." });
        return true;
      }
      if (rejectRateLimited(req, res, rateLimiters.auth, subject)) return true;
      const body = await readBody(req);
      const username = String(body.username || "").trim().slice(0, 16);
      if (!/^[A-Za-z0-9_-]{3,16}$/.test(username)) {
        json(res, 400, { error: "Username must be 3-16 letters, numbers, _ or -." });
        return true;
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
        const created = {
          id: subject,
          username,
          ...(identity.email ? { email: identity.email } : {}),
          stats: { ...defaultStats },
          ownedFrames: [],
          equippedFrame: null,
        };
        linkedGuest = linkGuestAccount(db, req, created);
        db.users[subject] = created;
        return created;
      });
      if (!saved && !existingUser) {
        json(res, 409, { error: "That username is taken or differs from your existing profile." });
        return true;
      }
      const user = saved || existingUser;
      json(
        res,
        200,
        { user: publicUser(user) },
        linkedGuest ? { "Set-Cookie": clearGuestCookie(req) } : {},
      );
    } catch (error) {
      accountRequestError(res, error);
    }
    return true;
  }

  if (url.pathname === "/api/logout" && req.method === "POST") {
    if (neonAuthEnabled) {
      json(res, 200, { ok: true }, { "Set-Cookie": clearGuestCookie(req) });
      return true;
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
    return true;
  }

  return false;
}

module.exports = { handleAccountRoutes };
