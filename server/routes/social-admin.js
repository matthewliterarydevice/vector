"use strict";

const crypto = require("crypto");
const { browsePlayers, rankedLeaderboard } = require("../../player-directory");
const {
  hasBlockedUser,
  pruneClosedReports,
  REPORT_REASONS,
  sanitizeReportDetails,
  setBlockedUser,
} = require("../../moderation");

async function handleSocialAdminRoutes(req, res, url, ctx) {
  const { auth, storage, rateLimiters, getWss, matchQueuedPlayers, config } = ctx;
  const { playerPageSize, leaderboardSize, maxBlockedUsers } = config;
  const { readAccounts, updateAccounts, NO_ACCOUNT_WRITE } = storage;
  const {
    isAdmin,
    userStats,
    publicDirectoryUser,
    sessionUser,
    accountRequestError,
    json,
    rejectRateLimited,
    readBody,
  } = auth;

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
    return true;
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
    return true;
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
            (Array.isArray(user.blockedUserIds) ? user.blockedUserIds.length : 0) >= maxBlockedUsers) {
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
      for (const client of getWss().clients) {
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
    return true;
  }

  if (url.pathname === "/api/players" && req.method === "GET") {
    const search = String(url.searchParams.get("search") || "").trim();
    const offsetValue = url.searchParams.get("offset") || "0";
    if (search.length > 32) {
      json(res, 400, { error: "Player search must be 32 characters or fewer." });
      return true;
    }
    if (!/^\d+$/.test(offsetValue) || !Number.isSafeInteger(Number(offsetValue))) {
      json(res, 400, { error: "Invalid player page offset." });
      return true;
    }
    try {
      const db = await readAccounts();
      const viewer = await sessionUser(req);
      if (rejectRateLimited(
        req,
        res,
        rateLimiters.playerSearch,
        viewer?.id || req.socket?.remoteAddress || "unknown",
      )) return true;
      const players = browsePlayers(db.users, {
        search,
        offset: Number(offsetValue),
        limit: playerPageSize + 1,
        getStats: userStats,
        isVisible: user => !hasBlockedUser(user, viewer?.id),
      });
      const hasMore = players.length > playerPageSize;
      json(res, 200, {
        players: players.slice(0, playerPageSize)
          .map(({ user, stats }) => publicDirectoryUser(user, stats, viewer)),
        hasMore,
      });
    } catch (error) {
      accountRequestError(res, error);
    }
    return true;
  }

  if (url.pathname === "/api/leaderboard" && req.method === "GET") {
    try {
      const admin = isAdmin(await sessionUser(req));
      const db = await readAccounts();
      const players = rankedLeaderboard(db.users, {
        limit: admin ? Infinity : leaderboardSize,
        getStats: userStats,
      });
      json(res, 200, {
        isAdmin: admin,
        players: players.map(({ user, stats }) => ({
          ...publicDirectoryUser(user, stats),
          ...(admin ? {
            banned: Boolean(user.banned),
            isAdminPlayer: isAdmin(user),
          } : {}),
        })),
      });
    } catch (error) {
      accountRequestError(res, error);
    }
    return true;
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
    return true;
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
    return true;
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
        for (const client of getWss().clients) {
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
    return true;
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
    return true;
  }

  return false;
}

module.exports = { handleSocialAdminRoutes };
