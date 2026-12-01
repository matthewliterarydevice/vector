"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const {
  completePendingAccountDeletion,
  createPendingAccountDeletion,
  deleteAccountData,
} = require("../account-deletion");

test("deleting an account removes its profile and anonymizes opponent history", () => {
  const db = {
    users: {
      deleted: {
        username: "VectorPlayer",
        history: [{ opponent: "OtherPlayer" }],
        blockedUserIds: ["other"],
      },
      other: {
        username: "OtherPlayer",
        blockedUserIds: ["deleted", "another"],
        history: [
          { opponent: "VectorPlayer", opponentUsername: "VectorPlayer", opponentId: "deleted" },
          { opponent: "vectorplayer", opponentUsername: "VectorPlayer" },
          { opponent: "Unrelated", opponentUsername: "Unrelated", opponentId: "unrelated" },
        ],
      },
    },
    reports: [
      { reporterId: "deleted", reporterUsername: "VectorPlayer", targetId: "other", targetUsername: "OtherPlayer" },
      { reporterId: "other", reporterUsername: "OtherPlayer", targetId: "deleted", targetUsername: "VectorPlayer" },
    ],
  };

  assert.equal(deleteAccountData(db, "deleted"), true);
  assert.equal(db.users.deleted, undefined);
  assert.deepEqual(db.users.other.blockedUserIds, ["another"]);
  assert.deepEqual(db.users.other.history, [
    { opponent: "Deleted player", opponentUsername: null },
    { opponent: "Deleted player", opponentUsername: null },
    { opponent: "Unrelated", opponentUsername: "Unrelated", opponentId: "unrelated" },
  ]);
  assert.deepEqual(db.reports, [
    { reporterUsername: "Deleted player", targetId: "other", targetUsername: "OtherPlayer", reporterDeleted: true },
    { reporterId: "other", reporterUsername: "OtherPlayer", targetUsername: "Deleted player", targetDeleted: true },
  ]);
});

test("deleting a missing account leaves the account store unchanged", () => {
  const db = { users: { other: { username: "OtherPlayer" } } };
  const before = structuredClone(db);

  assert.equal(deleteAccountData(db, "missing"), false);
  assert.deepEqual(db, before);
});

test("pending account deletion removes data only when completed before expiry", () => {
  const db = { users: { player: { username: "VectorPlayer" } } };
  createPendingAccountDeletion(db, "player", "valid", 1000);
  createPendingAccountDeletion(db, "player", "expired", 1000);

  assert.equal(completePendingAccountDeletion(db, "valid", 1001), "player");
  assert.equal(db.users.player, undefined);
  assert.deepEqual(db.pendingAccountDeletions, {});
});

test("expired and unknown deletion tokens cannot remove an account", () => {
  const db = { users: { player: { username: "VectorPlayer" } } };
  createPendingAccountDeletion(db, "player", "expired", 1000);

  assert.equal(completePendingAccountDeletion(db, "expired", 1000 + 24 * 60 * 60 * 1000), null);
  assert.equal(completePendingAccountDeletion(db, "unknown", 1001), null);
  assert.equal(db.users.player.username, "VectorPlayer");
});
