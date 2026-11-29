"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { renameAccountUsername } = require("../account-username");

test("renaming a user updates their history links, including legacy username references", () => {
  const db = {
    users: {
      alice: { id: "alice", username: "Alice", history: [] },
      bob: {
        id: "bob",
        username: "Bob",
        history: [
          { opponentId: "alice", opponent: "Alice", opponentUsername: "Alice" },
          { opponent: "Alice", opponentUsername: "Alice" },
          { opponentId: "other", opponent: "Other", opponentUsername: "Other" },
        ],
      },
    },
  };

  const result = renameAccountUsername(db, "alice", "Alicia");

  assert.equal(result.status, "updated");
  assert.equal(db.users.alice.username, "Alicia");
  assert.deepEqual(db.users.bob.history, [
    { opponentId: "alice", opponent: "Alicia", opponentUsername: "Alicia" },
    { opponent: "Alicia", opponentUsername: "Alicia" },
    { opponentId: "other", opponent: "Other", opponentUsername: "Other" },
  ]);
});

test("renaming rejects another user's username case-insensitively without mutation", () => {
  const db = {
    users: {
      alice: { id: "alice", username: "Alice" },
      bob: { id: "bob", username: "Bob" },
    },
  };

  const result = renameAccountUsername(db, "alice", "bOB");

  assert.equal(result.status, "taken");
  assert.equal(db.users.alice.username, "Alice");
});

test("renaming a missing account reports not found", () => {
  assert.equal(renameAccountUsername({ users: {} }, "missing", "Alicia").status, "not_found");
});
