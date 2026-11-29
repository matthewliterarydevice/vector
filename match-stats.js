"use strict";

function recordMatchStats(stats, result, mode, ratingChange, countOutcome = true) {
  stats.games++;
  if (countOutcome) {
    if (result === "draw") stats.draws++;
    else if (result === "win") stats.wins++;
    else stats.losses++;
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

module.exports = { recordMatchStats };
