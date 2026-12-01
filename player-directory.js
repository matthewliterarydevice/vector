"use strict";

function compareUsernames(first, second) {
  const folded = first.username.toLowerCase().localeCompare(second.username.toLowerCase());
  return folded || first.username.localeCompare(second.username) ||
    String(first.id).localeCompare(String(second.id));
}

function browsePlayers(users, {
  search = "",
  offset = 0,
  limit = 30,
  getStats = user => user.stats || {},
  isVisible = () => true,
} = {}) {
  const query = search.trim().toLowerCase();
  return Object.values(users || {})
    .filter(user => !user.isGuest && typeof user.username === "string" &&
      user.username.toLowerCase().includes(query) && isVisible(user))
    .sort(compareUsernames)
    .slice(offset, offset + limit)
    .map(user => ({ user, stats: getStats(user) }));
}

function rankedLeaderboard(users, { limit = 50, getStats = user => user.stats || {} } = {}) {
  const rankedPlayers = Object.values(users || {})
    .filter(user => !user.isGuest && typeof user.username === "string" &&
      Number(getStats(user).rankedGames) > 0);
  rankedPlayers.sort((first, second) => {
    const firstStats = getStats(first);
    const secondStats = getStats(second);
    return secondStats.rating - firstStats.rating ||
      secondStats.rankedWins - firstStats.rankedWins ||
      firstStats.rankedLosses - secondStats.rankedLosses ||
      compareUsernames(first, second);
  });
  return rankedPlayers.slice(0, limit)
    .map(user => ({ user, stats: getStats(user) }));
}

module.exports = { browsePlayers, rankedLeaderboard };
