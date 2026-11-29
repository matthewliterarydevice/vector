"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { browsePlayers, rankedLeaderboard } = require("../player-directory");

const users = {
  guest: { id: "guest", username: "Guest", isGuest: true, stats: { rankedGames: 20, rating: 4000 } },
  alex: { id: "alex", username: "Alex", stats: { games: 4, rankedGames: 0, rating: 1000 } },
  bea: { id: "bea", username: "Bea", stats: { games: 8, rankedGames: 3, rankedWins: 2, rankedLosses: 1, rating: 1200 } },
  chris: { id: "chris", username: "Chris", stats: { games: 5, rankedGames: 2, rankedWins: 2, rankedLosses: 0, rating: 1200 } },
};

test("player browsing searches registered profiles and paginates alphabetically", () => {
  const page = browsePlayers(users, { search: "a", offset: 0, limit: 1 });
  assert.deepEqual(page.map(({ user }) => user.username), ["Alex"]);
  const nextPage = browsePlayers(users, { offset: 1, limit: 1 });
  assert.deepEqual(nextPage.map(({ user }) => user.username), ["Bea"]);
  assert.deepEqual(browsePlayers(users, { search: "bea" }).map(({ user }) => user.username), ["Bea"]);
});

test("leaderboard excludes guests and unranked profiles and sorts ranked performance", () => {
  const leaders = rankedLeaderboard(users);
  assert.deepEqual(leaders.map(({ user }) => user.username), ["Chris", "Bea"]);
});
