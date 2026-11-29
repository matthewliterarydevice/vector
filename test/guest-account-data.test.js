"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const {
  findGuestAccountBySessionHash,
  mergeGuestAccountData,
} = require("../guest-account-data");

test("guest account lookup requires a guest record and matching hashed cookie token", () => {
  const guest = { id: "guest-id", isGuest: true, guestSessionHash: "hashed-token" };
  const db = { users: { guest: guest, registered: { id: "registered", guestSessionHash: "hashed-token" } } };

  assert.equal(findGuestAccountBySessionHash(db, "hashed-token"), guest);
  assert.equal(findGuestAccountBySessionHash(db, "wrong-token"), null);
});

test("linking a guest merges casual stats and history without changing Ranked data", () => {
  const account = {
    stats: { games: 4, wins: 3, losses: 1, draws: 0, rubies: 2, rankedGames: 2, rankedWins: 1, rating: 1080 },
    history: [{ playedAt: "2025-02-01T00:00:00Z", id: "registered-match" }],
  };
  const guest = {
    stats: { games: 2, wins: 1, losses: 1, draws: 0, rubies: 5, rankedGames: 99, rankedWins: 99, rating: 9999 },
    history: [{ playedAt: "2025-03-01T00:00:00Z", id: "guest-match" }],
  };

  const merged = mergeGuestAccountData(account, guest);

  assert.deepEqual(merged.stats, {
    games: 6, wins: 4, losses: 2, draws: 0, rubies: 7,
    rankedGames: 2, rankedWins: 1, rating: 1080,
  });
  assert.deepEqual(merged.history.map(match => match.id), ["guest-match", "registered-match"]);
});
