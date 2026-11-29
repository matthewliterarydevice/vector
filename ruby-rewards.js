"use strict";

const { randomInt } = require("node:crypto");

function randomRubyReward() {
  return randomInt(20, 31);
}

function awardRubies(stats, amount) {
  if (!Number.isSafeInteger(amount) || amount < 20 || amount > 30) {
    throw new RangeError("Ruby rewards must be between 20 and 30.");
  }
  const balance = stats.rubies ?? 0;
  if (!Number.isSafeInteger(balance) || balance < 0 || balance > Number.MAX_SAFE_INTEGER - amount) {
    throw new RangeError("Ruby balance must be a non-negative safe integer.");
  }
  stats.rubies = balance + amount;
  return stats.rubies;
}

module.exports = { awardRubies, randomRubyReward };
