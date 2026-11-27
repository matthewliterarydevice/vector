const $ = id => document.getElementById(id);

function historyRow(match) {
  const row = document.createElement("article");
  row.className = `history-row ${match.result}`;

  const outcome = document.createElement("span");
  outcome.className = `result-badge ${match.result}`;
  outcome.textContent = match.result;

  const details = document.createElement("div");
  details.className = "history-details";
  const opponent = document.createElement(match.opponentUsername ? "a" : "strong");
  opponent.className = "history-opponent";
  opponent.textContent = match.opponent || "Opponent";
  if (match.opponentUsername) opponent.href = `/profile/${encodeURIComponent(match.opponentUsername)}`;
  details.append(opponent);

  const date = document.createElement("span");
  date.className = "history-date";
  const playedAt = new Date(match.playedAt);
  date.textContent = Number.isNaN(playedAt.getTime()) ? "" : playedAt.toLocaleDateString(undefined, {
    year: "numeric", month: "short", day: "numeric",
  });
  details.append(date);
  const meta = document.createElement("span");
  meta.className = "history-meta";
  const mode = document.createElement("span");
  mode.className = `history-mode ${match.mode || "legacy"}`;
  mode.textContent = match.mode ? match.mode : "Legacy";
  meta.append(mode);
  if (match.mode === "ranked" && Number.isFinite(match.ratingChange)) {
    const change = document.createElement("span");
    change.className = "rating-change";
    change.textContent = `Rating ${match.ratingChange >= 0 ? "+" : ""}${match.ratingChange}`;
    meta.append(change);
  }
  details.append(meta);

  const score = document.createElement("strong");
  score.className = "history-score";
  score.textContent = `${match.score} - ${match.opponentScore}`;
  row.append(outcome, details, score);
  return row;
}

async function loadProfile() {
  const username = decodeURIComponent(location.pathname.split("/").filter(Boolean).pop() || "");
  try {
    const response = await fetch(`/api/profiles/${encodeURIComponent(username)}`);
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || "Could not load profile.");
    const user = body.user;
    document.title = `${user.username} | Vector`;
    $("username").textContent = user.username;
    $("profileAvatar").textContent = user.username.slice(0, 1).toUpperCase();
    if (user.avatar) {
      const avatar = document.createElement("img");
      avatar.src = user.avatar;
      avatar.alt = `${user.username}'s profile picture`;
      $("profileAvatar").textContent = "";
      $("profileAvatar").append(avatar);
    }

    const stats = user.stats;
    $("games").textContent = stats.games;
    $("wins").textContent = stats.wins;
    $("losses").textContent = stats.losses;
    $("draws").textContent = stats.draws;
    $("winRate").textContent = stats.games ? `${Math.round(stats.wins / stats.games * 100)}%` : "0%";
    $("rating").textContent = stats.rating;
    $("rankedWins").textContent = stats.rankedWins;
    $("rankedLosses").textContent = stats.rankedLosses;
    $("rankedGames").textContent = stats.rankedGames;

    const history = Array.isArray(user.history) ? user.history : [];
    $("historyCount").textContent = `${history.length} ${history.length === 1 ? "match" : "matches"}`;
    $("history").replaceChildren();
    if (!history.length) {
      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = "No completed games yet. Play a match to start your history.";
      $("history").append(empty);
    } else {
      const list = document.createElement("div");
      list.className = "history-list";
      history.forEach(match => list.append(historyRow(match)));
      $("history").append(list);
    }
  } catch (error) {
    $("profile").hidden = true;
    document.querySelector(".history-card").hidden = true;
    $("error").textContent = error.message;
    $("error").hidden = false;
  }
}

loadProfile();
