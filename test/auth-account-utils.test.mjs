import assert from "node:assert/strict";
import test from "node:test";
import { hasLinkedGoogleAccount } from "../public/auth-account-utils.mjs";

test("detects an existing Google account among linked providers", () => {
  assert.equal(hasLinkedGoogleAccount([{ providerId: "credential" }, { providerId: "google" }]), true);
  assert.equal(hasLinkedGoogleAccount([{ providerId: "credential" }]), false);
  assert.equal(hasLinkedGoogleAccount(null), false);
});
