"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const {
  hasBlockedUser,
  pruneClosedReports,
  sanitizeReportDetails,
  setBlockedUser,
  usersBlockEachOther,
} = require("../moderation");

test("block list updates are idempotent and blocking either direction prevents interaction", () => {
  const first = { id: "first" };
  const second = { id: "second" };

  assert.equal(setBlockedUser(first, second.id, true), true);
  assert.equal(setBlockedUser(first, second.id, true), false);
  assert.equal(usersBlockEachOther(first, second), true);
  assert.equal(setBlockedUser(first, second.id, false), true);
  assert.equal(hasBlockedUser(first, second.id), false);
  assert.equal(usersBlockEachOther(first, second), false);
});

test("report details remove control characters and stay within the documented limit", () => {
  assert.equal(sanitizeReportDetails("  rude\u0000  messages \n here  "), "rude messages here");
  assert.equal(sanitizeReportDetails("x".repeat(600)).length, 500);
  assert.equal(sanitizeReportDetails(null), "");
});

test("closed reports are retained for 180 days while open reports are never pruned", () => {
  const db = {
    reports: [
      { status: "resolved", closedAt: new Date(0).toISOString() },
      { status: "dismissed", closedAt: new Date(0).toISOString() },
      { status: "open", createdAt: new Date(0).toISOString() },
      { status: "resolved", closedAt: new Date(1000).toISOString() },
    ],
  };
  pruneClosedReports(db, 180 * 24 * 60 * 60 * 1000);
  assert.deepEqual(db.reports.map(report => report.status), ["open", "resolved"]);
});
