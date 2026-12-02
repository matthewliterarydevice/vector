"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { recordMatchStats, shouldCountMatchOutcome } = require("../match-stats");

test("bot, ghost, practice, and self-ghost matches do not count as outcomes", () => {
  assert.equal(shouldCountMatchOutcome({ bot: true }), false);
  assert.equal(shouldCountMatchOutcome({ ghost: true }), false);
  assert.equal(shouldCountMatchOutcome({ practice: true }), false);
  assert.equal(shouldCountMatchOutcome({ selfGhost: true }), false);
  assert.equal(shouldCountMatchOutcome({}), true);
});

test("bot games count as games but do not change wins, losses, or draws", () => {
  const stats = {
    games: 2, wins: 1, losses: 1, draws: 0,
    winStreak: 2, bestWinStreak: 3,
    rankedGames: 0, rankedWins: 0, rankedLosses: 0, rankedDraws: 0, rating: 1000,
  };

  recordMatchStats(stats, "loss", "casual", null, false);

  assert.deepEqual(stats, {
    games: 3, wins: 1, losses: 1, draws: 0,
    winStreak: 2, bestWinStreak: 3,
    rankedGames: 0, rankedWins: 0, rankedLosses: 0, rankedDraws: 0, rating: 1000,
  });
});

test("winStreak increments on wins, persists on draws, and resets on losses", () => {
  const stats = {
    games: 0, wins: 0, losses: 0, draws: 0, winStreak: 0, bestWinStreak: 0,
    rankedGames: 0, rankedWins: 0, rankedLosses: 0, rankedDraws: 0, rating: 1000,
  };
  recordMatchStats(stats, "win", "casual", null, true);
  recordMatchStats(stats, "win", "ranked", 16, true);
  assert.equal(stats.winStreak, 2);
  assert.equal(stats.bestWinStreak, 2);
  recordMatchStats(stats, "draw", "casual", null, true);
  assert.equal(stats.winStreak, 2);
  recordMatchStats(stats, "loss", "casual", null, false); // bot/practice does not break streak
  assert.equal(stats.winStreak, 2);
  recordMatchStats(stats, "loss", "casual", null, true);
  assert.equal(stats.winStreak, 0);
  assert.equal(stats.bestWinStreak, 2);
});
