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
    blockedUserIds: ["registered-block"],
    ownedFrames: ["mint"],
    equippedFrame: "mint",
  };
  const guest = {
    stats: { games: 2, wins: 1, losses: 1, draws: 0, rubies: 5, rankedGames: 99, rankedWins: 99, rating: 9999 },
    history: [{ playedAt: "2025-03-01T00:00:00Z", id: "guest-match" }],
    blockedUserIds: ["guest-block", "registered-block"],
    ownedFrames: ["solar", "mint"],
    equippedFrame: "solar",
  };

  const merged = mergeGuestAccountData(account, guest);

  assert.deepEqual(merged.stats, {
    games: 6, wins: 4, losses: 2, draws: 0, rubies: 7,
    rankedGames: 2, rankedWins: 1, rating: 1080,
  });
  assert.deepEqual(merged.history.map(match => match.id), ["guest-match", "registered-match"]);
  assert.deepEqual(merged.blockedUserIds, ["registered-block", "guest-block"]);
  assert.deepEqual(merged.ownedFrames, ["mint", "solar"]);
  assert.equal(merged.equippedFrame, "mint");
});

test("linking a guest preserves its equipped frame when the registered account has none", () => {
  const merged = mergeGuestAccountData(
    { stats: {}, ownedFrames: [], equippedFrame: null },
    { stats: {}, ownedFrames: ["solar"], equippedFrame: "solar" },
  );

  assert.deepEqual(merged.ownedFrames, ["solar"]);
  assert.equal(merged.equippedFrame, "solar");
});

test("linking a guest ignores invalid frame ids and preserves valid guest cosmetics", () => {
  const merged = mergeGuestAccountData(
    { stats: { rubies: 20 }, ownedFrames: ["bogus"], equippedFrame: "bogus" },
    { stats: { rubies: 80 }, ownedFrames: ["prismatic", "invalid"], equippedFrame: "prismatic" },
  );

  assert.equal(merged.stats.rubies, 100);
  assert.deepEqual(merged.ownedFrames, ["prismatic"]);
  assert.equal(merged.equippedFrame, "prismatic");
});

test("linking a guest with no cosmetics preserves the registered account's frames", () => {
  const merged = mergeGuestAccountData(
    { stats: { rubies: 40 }, ownedFrames: ["mint", "solar"], equippedFrame: "solar" },
    { stats: { rubies: 15 } },
  );

  assert.equal(merged.stats.rubies, 55);
  assert.deepEqual(merged.ownedFrames, ["mint", "solar"]);
  assert.equal(merged.equippedFrame, "solar");
});

test("linking a guest merges non-frame cosmetics across all categories", () => {
  const merged = mergeGuestAccountData(
    {
      stats: { rubies: 50 },
      ownedCosmetics: ["sound-chime"],
      equippedCosmetics: { sound: "sound-chime", background: null },
    },
    {
      stats: { rubies: 75 },
      ownedCosmetics: ["sound-arcade", "bg-cosmos", "win-crown"],
      equippedCosmetics: { sound: "sound-arcade", background: "bg-cosmos", winAnimation: "win-crown" },
    },
  );

  assert.equal(merged.stats.rubies, 125);
  assert.deepEqual(merged.ownedCosmetics, ["sound-chime", "sound-arcade", "bg-cosmos", "win-crown"]);
  assert.equal(merged.equippedCosmetics.sound, "sound-chime");
  assert.equal(merged.equippedCosmetics.background, "bg-cosmos");
  assert.equal(merged.equippedCosmetics.winAnimation, "win-crown");
});
