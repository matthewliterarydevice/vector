"use strict";

function shouldCountMatchOutcome({ bot, ghost, practice, selfGhost }) {
  return !bot && !ghost && !practice && !selfGhost;
}

function recordMatchStats(stats, result, mode, ratingChange, countOutcome = true) {
  stats.games++;
  if (countOutcome) {
    if (result === "draw") {
      stats.draws++;
    } else if (result === "win") {
      stats.wins++;
      stats.winStreak = (stats.winStreak || 0) + 1;
      stats.bestWinStreak = Math.max(stats.bestWinStreak || 0, stats.winStreak);
    } else {
      stats.losses++;
      stats.winStreak = 0;
    }
  }

  if (mode !== "ranked") return;
  stats.rankedGames++;
  if (countOutcome) {
    if (result === "draw") stats.rankedDraws++;
    else if (result === "win") stats.rankedWins++;
    else stats.rankedLosses++;
  }
  if (ratingChange != null) stats.rating += ratingChange;
}

module.exports = { recordMatchStats, shouldCountMatchOutcome };
