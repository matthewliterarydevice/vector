import { createAuthClient } from "@neon/auth";
import { formatMatchScore } from "../match-history.js";
import { aggregateTopicPerformance, selectWeakestTopics } from "../topic-performance.js";
import { TOPICS_BY_UNIT, UNIT_LABELS } from "../question-topics.js";
import { PROFILE_FRAMES, SHOP_ITEMS } from "../shop-items.js";
import { applyThemeCosmetics, renderProfileBadges, setPlayerBanner } from "./cosmetics-fx.js";
import { describeQuestionProcess } from "./question-process.js";
import { createReviewSplitBar } from "./review-splits.js";
import { renderQuestionDiagram } from "./question-diagrams.mjs";

const $ = id => document.getElementById(id);

const difficultyLabels = { e: "Easy", m: "Medium", h: "Hard", a: "Hard" };
const SVG_NS = "http://www.w3.org/2000/svg";

function svgElement(name, attributes = {}) {
  const element = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, String(value));
  return element;
}

function topicLabel(topic, index) {
  const angle = -Math.PI / 2 + index * (Math.PI * 2 / 4);
  const x = 220 + Math.cos(angle) * 157;
  const y = 190 + Math.sin(angle) * 157;
  const text = svgElement("text", {
    x, y,
    "text-anchor": Math.abs(x - 220) < 15 ? "middle" : x < 220 ? "end" : "start",
    class: "topic-radar-label",
  });
  const words = topic.label.split(" ");
  const lines = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (candidate.length > 21 && line) {
      lines.push(line);
      line = word;
    } else line = candidate;
  }
  if (line) lines.push(line);
  const lineHeight = 14;
  lines.forEach((value, lineIndex) => {
    const span = svgElement("tspan", {
      x,
      dy: lineIndex === 0 ? `${-(lines.length - 1) * lineHeight / 2}px` : `${lineHeight}px`,
    });
    span.textContent = value;
    text.append(span);
  });
  return text;
}

function renderTopicPerformance(history) {
  const card = $("topicPerformanceCard");
  const matches = Array.isArray(history) ? history : [];
  const hasQuestionHistory = matches.some(match => Array.isArray(match.questions));
  const performance = aggregateTopicPerformance(matches);
  if (!performance.some(topic => topic.attempted)) {
    $("topicPerformanceSelectLabel").hidden = true;
    $("topicPerformanceSubject").hidden = true;
    $("topicPerformanceLayout").hidden = true;
    $("topicPerformanceSummary").textContent = hasQuestionHistory
      ? "Sub-subject data will appear after you play matches that include sub-subject tags."
      : "Play matches to build your sub-subject strengths chart.";
    $("topicPerformanceNote").textContent = hasQuestionHistory
      ? "Older matches without sub-subject tags are not included."
      : "";
    card.hidden = false;
    return;
  }
  $("topicPerformanceSelectLabel").hidden = false;
  $("topicPerformanceSubject").hidden = false;
  $("topicPerformanceLayout").hidden = false;

  const units = Object.keys(TOPICS_BY_UNIT).map(unit => ({
    unit,
    topics: performance.filter(topic => topic.id.startsWith(`${unit}-`)),
    attempted: performance.filter(topic => topic.id.startsWith(`${unit}-`))
      .reduce((total, topic) => total + topic.attempted, 0),
  })).filter(subject => subject.topics.length);
  if (!units.length) return;

  const select = $("topicPerformanceSubject");
  select.replaceChildren();
  for (const subject of units) {
    const option = document.createElement("option");
    option.value = subject.unit;
    option.textContent = `${UNIT_LABELS[subject.unit] || subject.unit} · ${subject.attempted} ${subject.attempted === 1 ? "answer" : "answers"}`;
    select.append(option);
  }
  select.value = units.reduce((best, subject) => subject.attempted > best.attempted ? subject : best).unit;

  function draw() {
    const subject = units.find(candidate => candidate.unit === select.value);
    if (!subject) return;
    const svg = $("topicRadar");
    svg.replaceChildren();
    svg.setAttribute("aria-label", `${UNIT_LABELS[subject.unit] || subject.unit} sub-subject accuracy radar chart`);
    const center = { x: 220, y: 190 };
    const radius = 108;
    for (const level of [0.25, 0.5, 0.75, 1]) {
      const points = subject.topics.map((_, index) => {
        const angle = -Math.PI / 2 + index * Math.PI / 2;
        return `${center.x + Math.cos(angle) * radius * level},${center.y + Math.sin(angle) * radius * level}`;
      }).join(" ");
      svg.append(svgElement("polygon", { points, class: "topic-radar-grid" }));
    }
    subject.topics.forEach((topic, index) => {
      const angle = -Math.PI / 2 + index * Math.PI / 2;
      const end = { x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius };
      svg.append(svgElement("line", {
        x1: center.x, y1: center.y, x2: end.x, y2: end.y, class: "topic-radar-axis",
      }));
      svg.append(topicLabel(topic, index));
    });

    const known = subject.topics.map((topic, index) => topic.attempted
      ? {
          topic,
          x: center.x + Math.cos(-Math.PI / 2 + index * Math.PI / 2) * radius * topic.accuracy,
          y: center.y + Math.sin(-Math.PI / 2 + index * Math.PI / 2) * radius * topic.accuracy,
        }
      : null);
    if (known.every(Boolean)) {
      svg.append(svgElement("polygon", {
        points: known.map(point => `${point.x},${point.y}`).join(" "),
        class: "topic-radar-area",
      }));
    } else {
      for (let index = 0; index < known.length; index++) {
        const next = (index + 1) % known.length;
        if (known[index] && known[next]) {
          svg.append(svgElement("line", {
            x1: known[index].x, y1: known[index].y,
            x2: known[next].x, y2: known[next].y,
            class: "topic-radar-data-line",
          }));
        }
      }
    }
    known.forEach(point => {
      if (point) svg.append(svgElement("circle", {
        cx: point.x, cy: point.y, r: 5, class: "topic-radar-point",
      }));
    });

    const list = $("topicPerformanceList");
    list.replaceChildren();
    for (const topic of subject.topics) {
      const item = document.createElement("li");
      const label = document.createElement("span");
      label.textContent = topic.label;
      const score = document.createElement("strong");
      score.textContent = topic.attempted
        ? `${Math.round(topic.accuracy * 100)}% · ${topic.correct}/${topic.attempted}`
        : "Not tried";
      item.append(label, score);
      list.append(item);
    }

    const ranked = subject.topics.filter(topic => topic.attempted)
      .sort((first, second) => second.accuracy - first.accuracy);
    const summary = $("topicPerformanceSummary");
    if (ranked.length) {
      const strongest = ranked[0];
      const weakest = ranked[ranked.length - 1];
      summary.textContent = strongest === weakest
        ? `Your accuracy in ${strongest.label} is ${Math.round(strongest.accuracy * 100)}% (${strongest.attempted} answers).`
        : `Strongest: ${strongest.label} (${Math.round(strongest.accuracy * 100)}%). Practice: ${weakest.label} (${Math.round(weakest.accuracy * 100)}%).`;
    } else {
      summary.textContent = "Answer questions in this subject to see your strengths and areas to practice.";
    }

    const drillActions = $("radarDrillActions");
    const weakestPick = selectWeakestTopics(performance, { unit: subject.unit });
    if (drillActions) {
      drillActions.hidden = !weakestPick;
      if (weakestPick) {
        const focusText = weakestPick.topics.map(t => t.label).join(", ");
        const buildDrillUrl = mode => {
          const params = new URLSearchParams({
            drill: mode,
            unit: subject.unit,
            topics: weakestPick.topics.map(t => t.id).join(","),
          });
          return `/?${params.toString()}`;
        };
        $("drillPracticeBtn").textContent = `Practice weakest · ${weakestPick.topics[0].label}`;
        $("drillPracticeBtn").title = `Focus practice on ${focusText}`;
        $("drillPracticeBtn").onclick = () => { location.href = buildDrillUrl("practice"); };
        $("drillBotBtn").textContent = "Bot duel on weakest";
        $("drillBotBtn").title = `Play a bot focused on ${focusText}`;
        $("drillBotBtn").onclick = () => { location.href = buildDrillUrl("bot"); };
      }
    }
  }

  select.addEventListener("change", draw);
  draw();
  const hasLegacyQuestions = matches.some(match =>
    Array.isArray(match.questions) && match.questions.some(question => !question.topic));
  $("topicPerformanceNote").textContent = hasLegacyQuestions
    ? "Older matches without sub-subject tags are not included."
    : "Only submitted answers from matches with sub-subject tags are included.";
  card.hidden = false;
}

function answerText(question, value) {
  if (value == null) return "No answer submitted";
  if (question.t === "m") return question.choices?.[value] ?? "Answer unavailable";
  return `${value}${question.unit ? ` ${question.unit}` : ""}`;
}

function questionReview(question, index, opponentName = "Opponent") {
  const item = document.createElement("article");
  item.className = "review-item";
  const heading = document.createElement("h2");
  heading.textContent = `Question ${index + 1}${difficultyLabels[question.difficulty] ? ` · ${difficultyLabels[question.difficulty]}` : ""}`;
  item.append(heading);

  const prompt = document.createElement("p");
  prompt.className = "review-question";
  prompt.textContent = question.prompt;
  item.append(prompt);

  if (question.diagram) {
    const diagramBox = document.createElement("div");
    diagramBox.className = "question-diagram question-diagram-inline question-diagram-review";
    diagramBox.setAttribute("aria-label", "Question diagram");
    renderQuestionDiagram(diagramBox, question.diagram);
    item.append(diagramBox);
  }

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

  const splitBar = createReviewSplitBar(question, { opponentName });
  if (splitBar) item.append(splitBar);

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

  const process = describeQuestionProcess(question);
  const details = document.createElement("details");
  details.className = "review-process";
  const summary = document.createElement("summary");
  summary.textContent = "View step-by-step process";
  const formula = document.createElement("code");
  formula.className = "review-process-formula";
  formula.textContent = process.formula;
  const steps = document.createElement("ol");
  steps.className = "review-process-steps";
  for (const step of process.steps) {
    const item = document.createElement("li");
    item.textContent = step;
    steps.appendChild(item);
  }
  details.append(summary, formula, steps);
  item.append(details);
  return item;
}

function historyRow(match, canReviewQuestions, historyIndex) {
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
  if (match.runId) {
    const runUrl = `${location.origin}/?run=${encodeURIComponent(match.runId)}`;
    if (canReviewQuestions) {
      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "history-run-link";
      copyBtn.textContent = "Copy Beat-My-Run link";
      copyBtn.onclick = async () => {
        try {
          if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(runUrl);
          copyBtn.textContent = "Link copied!";
        } catch {
          copyBtn.textContent = runUrl;
        }
        setTimeout(() => { copyBtn.textContent = "Copy Beat-My-Run link"; }, 2000);
      };
      meta.append(copyBtn);
    } else {
      const challengeLink = document.createElement("a");
      challengeLink.className = "history-run-link";
      challengeLink.href = `/?run=${encodeURIComponent(match.runId)}`;
      challengeLink.textContent = "Race this run";
      meta.append(challengeLink);
    }
  }
  if (canReviewQuestions && Array.isArray(match.questions) && match.questions.length > 0) {
    const ensureWatchUrl = async () => {
      if (match.watchId) return `${location.origin}/replay/${encodeURIComponent(match.watchId)}`;
      const response = await fetch("/api/replays/share", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(await getAuthHeaders()),
        },
        body: JSON.stringify({
          historyIndex,
          ...(match.runId ? { runId: match.runId } : {}),
          ...(match.playedAt ? { playedAt: match.playedAt } : {}),
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Could not create rewatch link.");
      match.watchId = payload.watchId;
      return `${location.origin}${payload.url}`;
    };

    const shareBtn = document.createElement("button");
    shareBtn.type = "button";
    shareBtn.className = "history-run-link";
    shareBtn.textContent = "Copy rewatch link";
    shareBtn.onclick = async () => {
      try {
        shareBtn.disabled = true;
        const watchUrl = await ensureWatchUrl();
        try {
          if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(watchUrl);
          shareBtn.textContent = "Rewatch link copied!";
        } catch {
          shareBtn.textContent = watchUrl;
        }
      } catch (error) {
        shareBtn.textContent = error.message;
      } finally {
        shareBtn.disabled = false;
        setTimeout(() => { shareBtn.textContent = "Copy rewatch link"; }, 2200);
      }
    };

    const watchBtn = document.createElement("button");
    watchBtn.type = "button";
    watchBtn.className = "history-run-link";
    watchBtn.textContent = "Rewatch";
    watchBtn.onclick = async () => {
      try {
        watchBtn.disabled = true;
        const watchUrl = await ensureWatchUrl();
        location.href = watchUrl;
      } catch (error) {
        watchBtn.textContent = error.message;
        watchBtn.disabled = false;
        setTimeout(() => { watchBtn.textContent = "Rewatch"; }, 2200);
      }
    };

    meta.append(shareBtn, watchBtn);
  }
  details.append(meta);

  const score = document.createElement("strong");
  score.className = "history-score";
  score.textContent = formatMatchScore(match);
  row.append(outcome, details, score);
  entry.append(row);

  if (canReviewQuestions && Array.isArray(match.questions) && match.questions.length) {
    const review = document.createElement("details");
    review.className = "history-review";
    const summary = document.createElement("summary");
    summary.textContent = `Review ${match.questions.length} questions`;
    const list = document.createElement("div");
    list.className = "review-list";
    match.questions.forEach((question, index) => list.append(questionReview(question, index, match.opponent || "Opponent")));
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
    const profileAvatar = $("profileAvatar");
    profileAvatar.classList.remove(...PROFILE_FRAMES.map(frame => frame.className));
    const equippedFrame = PROFILE_FRAMES.find(frame => frame.id === user.equippedFrame);
    if (equippedFrame) profileAvatar.classList.add(equippedFrame.className);
    profileAvatar.textContent = user.username.slice(0, 1).toUpperCase();
    if (user.avatar) {
      const avatar = document.createElement("img");
      avatar.src = user.avatar;
      avatar.alt = `${user.username}'s profile picture`;
      avatar.onerror = () => {
        avatar.remove();
        profileAvatar.textContent = user.username.slice(0, 1).toUpperCase();
      };
      profileAvatar.textContent = "";
      profileAvatar.append(avatar);
    }
    renderProfileBadges($("profileBadges"), user.equippedBadges || []);
    applyThemeCosmetics(user.equippedCosmetics || {});
    setPlayerBanner($("profile"), user.equippedCosmetics?.banner || null);
    const cosmeticsEl = $("profileCosmetics");
    if (cosmeticsEl) {
      cosmeticsEl.replaceChildren();
      const equipped = user.equippedCosmetics || {};
      const items = Object.values(equipped)
        .filter(Boolean)
        .map(id => SHOP_ITEMS.find(item => item.id === id))
        .filter(Boolean);
      cosmeticsEl.hidden = items.length === 0;
      for (const item of items) {
        const chip = document.createElement("span");
        chip.className = "profile-cosmetic-chip";
        chip.textContent = item.name;
        cosmeticsEl.append(chip);
      }
    }

    const stats = user.stats;
    $("games").textContent = stats.games;
    $("wins").textContent = stats.wins;
    $("losses").textContent = stats.losses;
    $("draws").textContent = stats.draws;
    $("winRate").textContent = stats.games ? `${Math.round(stats.wins / stats.games * 100)}%` : "0%";
    $("winStreak").textContent = stats.winStreak || 0;
    $("rating").textContent = stats.rating;
    $("rankedWins").textContent = stats.rankedWins;
    $("rankedLosses").textContent = stats.rankedLosses;
    $("rankedGames").textContent = stats.rankedGames;

    const history = Array.isArray(user.history) ? user.history : [];
    if (body.canReviewQuestions) renderTopicPerformance(history);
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
      history.forEach((match, index) => list.append(historyRow(match, body.canReviewQuestions, index)));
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
