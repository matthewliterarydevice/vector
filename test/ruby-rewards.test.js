"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { awardRubies, randomRubyReward, randomPracticeRubyReward } = require("../ruby-rewards");

test("ruby rewards are random integers from 20 through 40", () => {
  const rewards = Array.from({ length: 250 }, randomRubyReward);

  assert.ok(rewards.every(amount => Number.isInteger(amount) && amount >= 20 && amount <= 40));
  assert.ok(new Set(rewards).size > 1);
});

test("practice ruby rewards are roughly one third of normal rewards (7 through 13)", () => {
  const rewards = Array.from({ length: 250 }, randomPracticeRubyReward);

  assert.ok(rewards.every(amount => Number.isInteger(amount) && amount >= 7 && amount <= 13));
  assert.ok(new Set(rewards).size > 1);
});

test("awarding rubies initializes a missing balance and preserves other stats", () => {
  const stats = { wins: 3 };

  assert.equal(awardRubies(stats, 20), 20);
  assert.deepEqual(stats, { wins: 3, rubies: 20 });
});

test("awarding rubies adds the requested amount to an existing balance", () => {
  const stats = { rubies: 12 };

  assert.equal(awardRubies(stats, 30), 42);
  assert.equal(stats.rubies, 42);
});

test("awarding a match-win bonus adds 50 rubies", () => {
  const stats = { rubies: 12 };

  assert.equal(awardRubies(stats, 50), 62);
});

test("invalid ruby balances and reward amounts are rejected", () => {
  assert.throws(() => awardRubies({ rubies: -1 }, 20), RangeError);
  assert.throws(() => awardRubies({ rubies: Number.MAX_SAFE_INTEGER }, 20), RangeError);
  assert.throws(() => awardRubies({ rubies: 0 }, 0), RangeError);
  assert.throws(() => awardRubies({ rubies: 0 }, -1), RangeError);
  assert.throws(() => awardRubies({ rubies: 0 }, 1.5), RangeError);
});
