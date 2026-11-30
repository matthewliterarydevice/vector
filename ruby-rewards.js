"use strict";

const { randomInt } = require("node:crypto");

function randomRubyReward() {
  return randomInt(20, 31);
}

function randomPracticeRubyReward() {
  return Math.max(1, Math.round(randomRubyReward() / 3));
}

function awardRubies(stats, amount) {
  if (!Number.isSafeInteger(amount) || amount < 1) {
    throw new RangeError("Ruby rewards must be positive safe integers.");
  }
  const balance = stats.rubies ?? 0;
  if (!Number.isSafeInteger(balance) || balance < 0 || balance > Number.MAX_SAFE_INTEGER - amount) {
    throw new RangeError("Ruby balance must be a non-negative safe integer.");
  }
  stats.rubies = balance + amount;
  return stats.rubies;
}

module.exports = { awardRubies, randomRubyReward, randomPracticeRubyReward };
