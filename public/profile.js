import { createAuthClient } from "@neon/auth";

const $ = id => document.getElementById(id);

const difficultyLabels = { e: "Easy", h: "Hard", a: "AP exam" };

function answerText(question, value) {
  if (value == null) return "No answer submitted";
  if (question.t === "m") return question.choices?.[value] ?? "Answer unavailable";
  return `${value}${question.unit ? ` ${question.unit}` : ""}`;
}

function questionReview(question, index) {
  const item = document.createElement("article");
  item.className = "review-item";
  const heading = document.createElement("h2");
  heading.textContent = `Question ${index + 1}${difficultyLabels[question.difficulty] ? ` · ${difficultyLabels[question.difficulty]}` : ""}`;
  item.append(heading);

  const prompt = document.createElement("p");
  prompt.className = "review-question";
  prompt.textContent = question.prompt;
  item.append(prompt);

  if (question.t === "m") {
    const choices = document.createElement("ol");
    choices.className = "review-choices";
    question.choices.forEach((choice, choiceIndex) => {
      const option = document.createElement("li");
      option.textContent = choice;
      if (choiceIndex === question.correctAnswer) option.classList.add("correct");
      if (choiceIndex === question.playerAnswer && choiceIndex !== question.correctAnswer) {
        option.classList.add("incorrect");
      }
      choices.append(option);
    });
    item.append(choices);
  }

  const playerAnswer = document.createElement("p");
  playerAnswer.className = "review-answer";
  playerAnswer.textContent = `Your answer: ${answerText(question, question.playerAnswer)}`;
  if (question.playerAnswer != null) {
    const isCorrect = question.t === "m"
      ? question.playerAnswer === question.correctAnswer
      : Math.abs(question.playerAnswer - question.correctAnswer) <=
        (question.tolerance || 0) * Math.abs(question.correctAnswer);
    playerAnswer.classList.add(isCorrect ? "correct" : "incorrect");
  }
  item.append(playerAnswer);

  const correctAnswer = document.createElement("p");
  correctAnswer.className = "review-answer correct";
  correctAnswer.textContent = `Correct answer: ${answerText(question, question.correctAnswer)}`;
  item.append(correctAnswer);
  return item;
}

function historyRow(match, canReviewQuestions) {
  const entry = document.createElement("article");
  entry.className = "history-entry";
  const row = document.createElement("div");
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
  entry.append(row);

  if (canReviewQuestions && Array.isArray(match.questions) && match.questions.length) {
    const review = document.createElement("details");
    review.className = "history-review";
    const summary = document.createElement("summary");
    summary.textContent = `Review ${match.questions.length} questions`;
    const list = document.createElement("div");
    list.className = "review-list";
    match.questions.forEach((question, index) => list.append(questionReview(question, index)));
    review.append(summary, list);
    entry.append(review);
  } else if (canReviewQuestions && !Array.isArray(match.questions)) {
    const unavailable = document.createElement("p");
    unavailable.className = "history-review-unavailable";
    unavailable.textContent = "Question review is unavailable for this older game.";
    entry.append(unavailable);
  }
  return entry;
}

async function getAuthHeaders() {
  const configResponse = await fetch("/api/config");
  const config = await configResponse.json();
  if (!configResponse.ok) throw new Error(config.error || "Could not load profile settings.");
  if (!config.authEnabled) return {};

  const authClient = createAuthClient(config.authUrl);
  const { data, error } = await authClient.getSession();
  if (error) throw new Error(error.message || "Could not retrieve the sign-in session.");
  const token = data?.session?.token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function loadProfile() {
  const username = decodeURIComponent(location.pathname.split("/").filter(Boolean).pop() || "");
  try {
    const response = await fetch(`/api/profiles/${encodeURIComponent(username)}`, {
      headers: await getAuthHeaders(),
    });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || "Could not load profile.");
    const user = body.user;
    document.title = `${user.username} | study1v1`;
    $("username").textContent = user.username;
    if (body.canGhost) {
      const challengeButton = $("challengeGhost");
      challengeButton.hidden = false;
      challengeButton.onclick = () => {
        location.href = `/?ghost=${encodeURIComponent(user.username)}`;
      };
    }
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
      history.forEach(match => list.append(historyRow(match, body.canReviewQuestions)));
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
