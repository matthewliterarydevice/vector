/** Shared per-question timing & outcome split renderer for end-of-match and profile reviews. */

function isOwnAnswerCorrect(question) {
  if (question.playerAnswer == null || question.correctAnswer == null) return false;
  if (question.t === "m") return question.playerAnswer === question.correctAnswer;
  return typeof question.playerAnswer === "number" &&
    Math.abs(question.playerAnswer - question.correctAnswer) <=
      (question.tolerance || 0) * Math.abs(question.correctAnswer);
}

function formatSplitSeconds(ms) {
  if (!Number.isFinite(ms) || ms < 0) return null;
  return `${(ms / 1000).toFixed(1)}s`;
}

function buildSplitPill(label, { answered, correct, responseTimeMs }) {
  const pill = document.createElement("span");
  pill.className = "review-split-pill";
  if (!answered) {
    pill.classList.add("is-timeout");
    pill.textContent = `${label}: Timed out`;
    return pill;
  }
  pill.classList.add(correct ? "is-correct" : "is-wrong");
  const timeText = formatSplitSeconds(responseTimeMs);
  const symbol = correct ? "✓" : "✗";
  pill.textContent = timeText ? `${label}: ${timeText} ${symbol}` : `${label}: ${symbol}`;
  return pill;
}

export function createReviewSplitBar(question, { opponentName = "Opponent", playerName = "You" } = {}) {
  const myCorrect = isOwnAnswerCorrect(question);
  const myAnswered = question.playerAnswer != null;
  const myTimeMs = Number.isFinite(question.responseTimeMs) ? question.responseTimeMs : null;

  if (question.opponentSplit) {
    const opp = question.opponentSplit;
    const oppTimeMs = Number.isFinite(opp.responseTimeMs) ? opp.responseTimeMs : null;
    const bar = document.createElement("div");
    bar.className = "review-splits";

    const selfPill = buildSplitPill(playerName, {
      answered: myAnswered,
      correct: myCorrect,
      responseTimeMs: myTimeMs,
    });
    const oppPill = buildSplitPill(opponentName, {
      answered: Boolean(opp.answered),
      correct: Boolean(opp.correct),
      responseTimeMs: oppTimeMs,
    });

    const delta = document.createElement("span");
    delta.className = "review-split-delta";
    if (myCorrect && opp.correct && myTimeMs !== null && oppTimeMs !== null) {
      const diffMs = oppTimeMs - myTimeMs;
      if (Math.abs(diffMs) < 50) {
        delta.textContent = "Even pace";
      } else if (diffMs > 0) {
        delta.classList.add("is-ahead");
        delta.textContent = `${(diffMs / 1000).toFixed(1)}s faster`;
      } else {
        delta.classList.add("is-behind");
        delta.textContent = `${(Math.abs(diffMs) / 1000).toFixed(1)}s slower`;
      }
    } else if (myCorrect && !opp.correct) {
      delta.classList.add("is-ahead");
      delta.textContent = playerName === "You" ? "+1 pt swing" : `${playerName} +1 pt`;
    } else if (!myCorrect && opp.correct) {
      delta.classList.add("is-behind");
      delta.textContent = `${opponentName} +1 pt`;
    } else {
      delta.textContent = "No score";
    }

    bar.append(selfPill, delta, oppPill);
    return bar;
  }

  if (myTimeMs !== null) {
    const bar = document.createElement("div");
    bar.className = "review-splits is-solo";
    bar.append(buildSplitPill(playerName === "You" ? "Your time" : `${playerName}'s time`, {
      answered: myAnswered,
      correct: myCorrect,
      responseTimeMs: myTimeMs,
    }));
    return bar;
  }

  return null;
}
