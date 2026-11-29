"use strict";

const CASUAL_STATS = ["games", "wins", "losses", "draws", "rubies"];

function findGuestAccountBySessionHash(db, sessionHash) {
  if (!sessionHash) return null;
  return Object.values(db.users || {}).find(user =>
    user?.isGuest && user.guestSessionHash === sessionHash) || null;
}

function mergeGuestAccountData(account, guest) {
  const stats = { ...(account.stats || {}) };
  for (const key of CASUAL_STATS) {
    stats[key] = (Number(stats[key]) || 0) + (Number(guest.stats?.[key]) || 0);
  }
  const history = [
    ...(Array.isArray(account.history) ? account.history : []),
    ...(Array.isArray(guest.history) ? guest.history : []),
  ].sort((a, b) => Date.parse(b.playedAt) - Date.parse(a.playedAt));
  return { ...account, stats, history };
}

module.exports = { findGuestAccountBySessionHash, mergeGuestAccountData };
