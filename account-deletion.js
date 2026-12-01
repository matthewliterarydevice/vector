"use strict";

const PENDING_DELETION_TTL_MS = 24 * 60 * 60 * 1000;

function deleteAccountData(db, userId) {
  const user = db.users[userId];
  if (!user) return false;

  const username = String(user.username || "").toLowerCase();
  delete db.users[userId];

  for (const otherUser of Object.values(db.users)) {
    if (Array.isArray(otherUser.blockedUserIds)) {
      otherUser.blockedUserIds = otherUser.blockedUserIds.filter(id => id !== userId);
    }
    if (!Array.isArray(otherUser.history)) continue;
    for (const match of otherUser.history) {
      const legacyUsernameMatch = !match.opponentId && username && [
        match.opponentUsername,
        match.opponent,
      ].some(value => typeof value === "string" && value.toLowerCase() === username);
      if (match.opponentId !== userId && !legacyUsernameMatch) continue;

      match.opponent = "Deleted player";
      match.opponentUsername = null;
      delete match.opponentId;
    }
  }

  for (const report of Array.isArray(db.reports) ? db.reports : []) {
    if (report.reporterId === userId) {
      delete report.reporterId;
      report.reporterUsername = "Deleted player";
      report.reporterDeleted = true;
    }
    if (report.targetId === userId) {
      delete report.targetId;
      report.targetUsername = "Deleted player";
      report.targetDeleted = true;
    }
  }

  return true;
}

function createPendingAccountDeletion(db, userId, token, now = Date.now()) {
  db.pendingAccountDeletions ||= {};
  for (const [pendingToken, pending] of Object.entries(db.pendingAccountDeletions)) {
    if (!pending || pending.expiresAt <= now) delete db.pendingAccountDeletions[pendingToken];
  }
  db.pendingAccountDeletions[token] = {
    userId,
    expiresAt: now + PENDING_DELETION_TTL_MS,
  };
}

function completePendingAccountDeletion(db, token, now = Date.now()) {
  const pending = db.pendingAccountDeletions?.[token];
  if (!pending || pending.expiresAt <= now) return null;

  delete db.pendingAccountDeletions[token];
  for (const [pendingToken, otherPending] of Object.entries(db.pendingAccountDeletions)) {
    if (otherPending?.userId === pending.userId) delete db.pendingAccountDeletions[pendingToken];
  }
  deleteAccountData(db, pending.userId);
  return pending.userId;
}

module.exports = {
  completePendingAccountDeletion,
  createPendingAccountDeletion,
  deleteAccountData,
};
