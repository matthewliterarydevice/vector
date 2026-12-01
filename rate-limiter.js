"use strict";

function createRateLimiter({ limit, windowMs, maxEntries = 10000, now = Date.now }) {
  if (!Number.isSafeInteger(limit) || limit < 1 ||
      !Number.isSafeInteger(windowMs) || windowMs < 1 ||
      !Number.isSafeInteger(maxEntries) || maxEntries < 1) {
    throw new TypeError("Rate-limit settings must be positive whole numbers.");
  }

  const entries = new Map();

  return {
    consume(key) {
      const normalizedKey = String(key || "");
      if (!normalizedKey) throw new TypeError("A rate-limit key is required.");

      const timestamp = now();
      let entry = entries.get(normalizedKey);
      if (!entry || timestamp >= entry.resetAt) {
        if (entries.size >= maxEntries) {
          for (const [entryKey, current] of entries) {
            if (timestamp >= current.resetAt) entries.delete(entryKey);
          }
        }
        if (entries.size >= maxEntries && !entries.has(normalizedKey)) {
          return { allowed: false, remaining: 0, retryAfterMs: windowMs };
        }
        entry = { count: 0, resetAt: timestamp + windowMs };
        entries.set(normalizedKey, entry);
      }

      if (entry.count >= limit) {
        return {
          allowed: false,
          remaining: 0,
          retryAfterMs: Math.max(1, entry.resetAt - timestamp),
        };
      }

      entry.count++;
      return {
        allowed: true,
        remaining: limit - entry.count,
        retryAfterMs: 0,
      };
    },
  };
}

module.exports = { createRateLimiter };
