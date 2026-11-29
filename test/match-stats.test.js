"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { recordMatchStats } = require("../match-stats");

test("bot games count as games but do not change wins, losses, or draws", () => {
  const stats = {
    games: 2, wins: 1, losses: 1, draws: 0,
    rankedGames: 0, rankedWins: 0, rankedLosses: 0, rankedDraws: 0, rating: 1000,
  };

  recordMatchStats(stats, "loss", "casual", null, false);

  assert.deepEqual(stats, {
    games: 3, wins: 1, losses: 1, draws: 0,
    rankedGames: 0, rankedWins: 0, rankedLosses: 0, rankedDraws: 0, rating: 1000,
  });
});
