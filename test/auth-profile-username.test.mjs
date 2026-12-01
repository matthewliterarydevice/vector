import assert from "node:assert/strict";
import test from "node:test";
import { defaultAuthProfileUsernames } from "../public/auth-profile-username.mjs";

test("Google display names become valid default usernames", () => {
  assert.deepEqual(defaultAuthProfileUsernames({
    id: "google-account-1",
    name: "Zoë Smith",
    email: "zoe@example.com",
  })[0], "Zoe_Smith");
});

test("email and a stable identity suffix provide fallbacks for invalid or taken names", () => {
  const identity = {
    id: "google-account-2",
    name: "李",
    email: "jane.doe+school@example.com",
  };
  const candidates = defaultAuthProfileUsernames(identity);

  assert.equal(candidates[0], "jane_doe_school");
  assert.equal(candidates[1], defaultAuthProfileUsernames(identity)[1]);
  assert.notEqual(candidates[0], candidates[1]);
  assert.ok(candidates.every(username => /^[A-Za-z0-9_-]{3,16}$/.test(username)));
});

test("missing usable Google name and email falls back to Player", () => {
  assert.equal(defaultAuthProfileUsernames({ id: "google-account-3" })[0], "Player");
});
