"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { createRateLimiter } = require("../rate-limiter");

test("rate limiter enforces a fixed window and resets after expiry", () => {
  let now = 1000;
  const limiter = createRateLimiter({ limit: 2, windowMs: 500, now: () => now });

  assert.equal(limiter.consume("player").allowed, true);
  assert.equal(limiter.consume("player").allowed, true);
  assert.deepEqual(limiter.consume("player"), {
    allowed: false,
    remaining: 0,
    retryAfterMs: 500,
  });

  now += 500;
  assert.equal(limiter.consume("player").allowed, true);
});

test("rate limiter isolates keys and bounds new entries when full", () => {
  let now = 1000;
  const limiter = createRateLimiter({ limit: 1, windowMs: 500, maxEntries: 1, now: () => now });

  assert.equal(limiter.consume("first").allowed, true);
  assert.deepEqual(limiter.consume("second"), {
    allowed: false,
    remaining: 0,
    retryAfterMs: 500,
  });

  now += 500;
  assert.equal(limiter.consume("second").allowed, true);
});
