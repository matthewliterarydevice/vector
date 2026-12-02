"use strict";

const { renameAccountUsername } = require("../../account-username");
const {
  equipCosmetic,
  equipProfileFrame,
  getCosmeticsState,
  getProfileFrameState,
  purchaseCosmetic,
  setEquippedBadges,
} = require("../../shop-items");
const { getQuestionTimeLimit } = require("../../question-timing");
const { visibleMatchHistory } = require("../../match-history");
const { findReplayableRunById, ghostableMatches } = require("../../ghost-replay");
const { ensureMatchWatchId, findSharedReplayByWatchId } = require("../../match-replay");
const { hasBlockedUser, usersBlockEachOther } = require("../../moderation");

async function handleProfileShopRoutes(req, res, url, ctx) {
  const { auth, storage, bank, getWss, send } = ctx;
  const { readAccounts, updateAccounts, NO_ACCOUNT_WRITE } = storage;
  const { publicUser, sessionUser, accountRequestError, json, readBody } = auth;

  if (url.pathname.startsWith("/api/runs/") && req.method === "GET") {
    let runId;
    try {
      runId = decodeURIComponent(url.pathname.slice("/api/runs/".length));
    } catch {
      json(res, 400, { error: "Invalid run link." });
      return true;
    }
    try {
      const db = await readAccounts();
      const found = findReplayableRunById(db.users, runId);
      if (!found) {
        json(res, 404, { error: "That challenge run could not be found." });
        return true;
      }
      json(res, 200, {
        run: {
          ...found.summary,
          subject: bank.units[found.summary.unitKey] || "AP Physics 1",
          avatar: found.user.avatar || (found.user.isGuest ? "/default-avatar.svg" : null),
          avatarFrame: getProfileFrameState(found.user).equippedFrame,
          badges: getCosmeticsState(found.user).equippedBadges,
        },
      });
    } catch (error) {
      accountRequestError(res, error);
    }
    return true;
  }

  if (url.pathname === "/api/replays/share" && req.method === "POST") {
    try {
      const body = await readBody(req);
      if (!body || typeof body !== "object" || Array.isArray(body) ||
          (typeof body.runId !== "string" && !(Number.isInteger(body.historyIndex) && body.historyIndex >= 0))) {
        json(res, 400, { error: "Choose a valid match to share." });
        return true;
      }
      const user = await sessionUser(req);
      if (!user) {
        json(res, 401, { error: "Sign in to share a match replay." });
        return true;
      }

      let outcome;
      await updateAccounts(db => {
        const account = db.users[user.id];
        outcome = ensureMatchWatchId(db.users, account, {
          historyIndex: body.historyIndex,
          runId: body.runId,
          playedAt: body.playedAt,
        });
        return outcome.status === "created" ? account : NO_ACCOUNT_WRITE;
      });
      if (!outcome || outcome.status === "not-found") {
        json(res, 404, { error: "Match history entry could not be found." });
        return true;
      }
      if (outcome.status === "unreplayable") {
        json(res, 400, { error: "Question replay data is unavailable for this older match." });
        return true;
      }
      json(res, 200, {
        watchId: outcome.watchId,
        url: `/replay/${encodeURIComponent(outcome.watchId)}`,
      });
    } catch (error) {
      accountRequestError(res, error);
    }
    return true;
  }

  if (url.pathname.startsWith("/api/replays/") && req.method === "GET") {
    let watchId;
    try {
      watchId = decodeURIComponent(url.pathname.slice("/api/replays/".length));
    } catch {
      json(res, 400, { error: "Invalid replay link." });
      return true;
    }
    try {
      const db = await readAccounts();
      const found = findSharedReplayByWatchId(db.users, watchId);
      if (!found) {
        json(res, 404, { error: "That match replay could not be found." });
        return true;
      }
      const viewer = await sessionUser(req);
      if (hasBlockedUser(found.user, viewer?.id)) {
        json(res, 404, { error: "That match replay could not be found." });
        return true;
      }
      json(res, 200, {
        replay: {
          watchId: found.match.watchId,
          runId: found.match.runId || null,
          username: found.user.username,
          avatar: found.user.avatar || (found.user.isGuest ? "/default-avatar.svg" : null),
          avatarFrame: getProfileFrameState(found.user).equippedFrame,
          badges: getCosmeticsState(found.user).equippedBadges,
          equippedCosmetics: getCosmeticsState(found.user).equipped,
          opponent: found.match.opponent || "Opponent",
          opponentUsername: found.match.opponentUsername || null,
          mode: found.match.mode || "casual",
          unitKey: found.match.unitKey || null,
          subject: bank.units[found.match.unitKey] || "AP Physics 1",
          result: found.match.result || "draw",
          score: found.match.score ?? 0,
          opponentScore: found.match.opponentScore ?? null,
          total: found.match.total || found.questions.length,
          ratingChange: Number.isFinite(found.match.ratingChange) ? found.match.ratingChange : null,
          playedAt: found.match.playedAt || null,
          questions: found.questions.map(question => ({
            ...question,
            durationMs: getQuestionTimeLimit(question.difficulty),
          })),
        },
      });
    } catch (error) {
      accountRequestError(res, error);
    }
    return true;
  }

  if (url.pathname.startsWith("/api/profiles/") && req.method === "GET") {
    let username;
    try {
      username = decodeURIComponent(url.pathname.slice("/api/profiles/".length));
    } catch {
      json(res, 400, { error: "Invalid profile name." });
      return true;
    }
    try {
      const db = await readAccounts();
      const user = Object.values(db.users).find(candidate => candidate.username.toLowerCase() === username.toLowerCase());
      if (!user) {
        json(res, 404, { error: "Profile not found." });
        return true;
      }
      const viewer = await sessionUser(req);
      if (hasBlockedUser(user, viewer?.id)) {
        json(res, 404, { error: "Profile not found." });
        return true;
      }
      const canReviewQuestions = viewer?.id === user.id;
      const blocked = usersBlockEachOther(viewer, user);
      json(res, 200, {
        canReviewQuestions,
        canGhost: !blocked && ghostableMatches(user.history).length > 0,
        blockedByMe: hasBlockedUser(viewer, user.id),
        blockedByThem: hasBlockedUser(user, viewer?.id),
        user: {
          ...publicUser(user),
          history: visibleMatchHistory(Array.isArray(user.history) ? user.history : [], canReviewQuestions),
        },
      });
    } catch (error) {
      accountRequestError(res, error);
    }
    return true;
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
    return true;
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
    return true;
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
    return true;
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
      for (const client of getWss().clients) {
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
    return true;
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
      for (const client of getWss().clients) {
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
    return true;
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

      for (const client of getWss().clients) {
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
    return true;
  }

  return false;
}

module.exports = { handleProfileShopRoutes };
