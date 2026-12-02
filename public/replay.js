import { createAuthClient } from "@neon/auth";
import { formatMatchScore } from "../match-history.js";
import { PROFILE_FRAMES } from "../shop-items.js";
import { applyThemeCosmetics, renderProfileBadges } from "./cosmetics-fx.js";
import { formatPhysicsNotation, STANDARD_PHYSICS_NOTATION } from "./physics-notation.mjs";
import { describeQuestionProcess } from "./question-process.js";
import { createReviewSplitBar } from "./review-splits.js";
import { renderQuestionDiagram } from "./question-diagrams.mjs";
import { playSfx } from "./sfx.js";

const $ = id => document.getElementById(id);
const PHYSICS_NOTATION_KEY = "vector_physics_notation";
const difficultyLabels = { e: "Easy", m: "Medium", h: "Hard", a: "Hard" };
let replayAudioContext = null;

function playReplaySfx(kind) {
  try {
    if (localStorage.getItem("vector_sound") === "off") return;
  } catch {}
  const AudioContextType = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextType) return;
  replayAudioContext ||= new AudioContextType();
  playSfx(replayAudioContext, kind);
}

function readNotation() {
  try {
    return localStorage.getItem(PHYSICS_NOTATION_KEY) === "alternate"
      ? "alternate"
      : STANDARD_PHYSICS_NOTATION;
  } catch {
    return STANDARD_PHYSICS_NOTATION;
  }
}

function isOwnAnswerCorrect(question) {
  if (question.playerAnswer == null || question.correctAnswer == null) return false;
  if (question.t === "m") return question.playerAnswer === question.correctAnswer;
  return typeof question.playerAnswer === "number" &&
    Math.abs(question.playerAnswer - question.correctAnswer) <=
      (question.tolerance || 0) * Math.abs(question.correctAnswer);
}

function formatAnswerValue(question, value) {
  if (value == null) return "Timed out";
  if (question.t === "m") return question.choices?.[value] ?? "Answer unavailable";
  return `${value}${question.unit ? ` ${question.unit}` : ""}`;
}

async function getOptionalAuthHeaders() {
  try {
    const configResponse = await fetch("/api/config");
    const config = await configResponse.json();
    if (!configResponse.ok || !config.authEnabled || !config.authUrl) return {};
    const authClient = createAuthClient(config.authUrl);
    const { data } = await authClient.getSession();
    const token = data?.session?.token;
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

function getRoundTimeline(question) {
  const playerTimeMs = question.playerAnswer !== null && Number.isFinite(question.responseTimeMs)
    ? Math.max(0, question.responseTimeMs)
    : null;
  const opp = question.opponentSplit;
  const oppTimeMs = opp && opp.answered && Number.isFinite(opp.responseTimeMs)
    ? Math.max(0, opp.responseTimeMs)
    : null;
  const maxActionMs = Math.max(playerTimeMs ?? 0, oppTimeMs ?? 0);
  const simDurationMs = maxActionMs > 0
    ? maxActionMs + 1200
    : Math.min(question.durationMs || 30000, 5000);
  return { playerTimeMs, oppTimeMs, simDurationMs };
}

function renderBreakdown(replay, notation) {
  const list = $("replayBreakdownList");
  list.replaceChildren();
  const isPractice = replay.mode === "practice";
  $("replayBreakdownCount").textContent = `${replay.questions.length} questions`;

  replay.questions.forEach((question, index) => {
    const item = document.createElement("article");
    item.className = "review-item";

    const heading = document.createElement("h2");
    heading.textContent = `${index >= 5 ? "Tiebreaker" : `Question ${index + 1}`}${difficultyLabels[question.difficulty] ? ` · ${difficultyLabels[question.difficulty]}` : ""}`;
    item.append(heading);

    const prompt = document.createElement("p");
    prompt.className = "review-question";
    prompt.textContent = formatPhysicsNotation(question.prompt, notation);
    item.append(prompt);

    if (question.diagram) {
      const diagramBox = document.createElement("div");
      diagramBox.className = "question-diagram question-diagram-inline question-diagram-review";
      diagramBox.setAttribute("aria-label", "Question diagram");
      renderQuestionDiagram(diagramBox, question.diagram, notation);
      item.append(diagramBox);
    }

    if (question.t === "m") {
      const choices = document.createElement("ol");
      choices.className = "review-choices";
      question.choices.forEach((choice, choiceIndex) => {
        const option = document.createElement("li");
        option.textContent = formatPhysicsNotation(choice, notation);
        if (choiceIndex === question.correctAnswer) option.classList.add("correct");
        if (choiceIndex === question.playerAnswer && choiceIndex !== question.correctAnswer) {
          option.classList.add("incorrect");
        }
        choices.append(option);
      });
      item.append(choices);
    }

    const splitBar = createReviewSplitBar(question, {
      playerName: replay.username,
      opponentName: isPractice ? "Practice" : replay.opponent,
    });
    if (splitBar) item.append(splitBar);

    const playerAnswer = document.createElement("p");
    playerAnswer.className = "review-answer";
    playerAnswer.textContent = `${replay.username}'s answer: ${formatPhysicsNotation(formatAnswerValue(question, question.playerAnswer), notation)}`;
    if (question.playerAnswer != null) {
      playerAnswer.classList.add(isOwnAnswerCorrect(question) ? "correct" : "incorrect");
    }
    item.append(playerAnswer);

    const correctAnswer = document.createElement("p");
    correctAnswer.className = "review-answer correct";
    correctAnswer.textContent = `Correct answer: ${formatPhysicsNotation(formatAnswerValue(question, question.correctAnswer), notation)}`;
    item.append(correctAnswer);

    const process = describeQuestionProcess(question);
    const details = document.createElement("details");
    details.className = "review-process";
    const summary = document.createElement("summary");
    summary.textContent = "View step-by-step process";
    const formula = document.createElement("code");
    formula.className = "review-process-formula";
    formula.textContent = formatPhysicsNotation(process.formula, notation);
    const steps = document.createElement("ol");
    steps.className = "review-process-steps";
    for (const step of process.steps) {
      const li = document.createElement("li");
      li.textContent = formatPhysicsNotation(step, notation);
      steps.append(li);
    }
    details.append(summary, formula, steps);
    item.append(details);

    list.append(item);
  });
}

function initTheater(replay, notation) {
  const isPractice = replay.mode === "practice";
  const timelines = replay.questions.map(getRoundTimeline);
  const state = {
    roundIndex: 0,
    elapsedMs: 0,
    playing: true,
    speed: 1,
    holdRemainingMs: 0,
    finishedAll: false,
    rafId: null,
    lastFrameAt: null,
    playerSfxPlayed: false,
    oppSfxPlayed: false,
  };

  $("replayHudName1").textContent = replay.username;
  $("replayHudPlayer2").hidden = isPractice;
  $("replayHudName2").textContent = replay.opponent || "Opponent";

  const tabsContainer = $("replayRoundTabs");
  tabsContainer.replaceChildren();
  const tabButtons = replay.questions.map((_, index) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "replay-round-tab";
    btn.textContent = index >= 5 ? "TB" : `Q${index + 1}`;
    btn.onclick = () => { playReplaySfx("uiClick"); selectRound(index, true); };
    tabsContainer.append(btn);
    return btn;
  });

  function renderHudAndTimeline() {
    const q = replay.questions[state.roundIndex];
    const timeline = timelines[state.roundIndex];
    const isRoundDone = state.elapsedMs >= timeline.simDurationMs ||
      (timeline.playerTimeMs !== null && state.elapsedMs >= timeline.playerTimeMs &&
        (!q.opponentSplit || timeline.oppTimeMs === null || state.elapsedMs >= timeline.oppTimeMs));

    let pScore = 0;
    let oScore = 0;
    $("replayPips1").replaceChildren();
    $("replayPips2").replaceChildren();

    replay.questions.forEach((item, idx) => {
      const t = timelines[idx];
      const pRevealed = idx < state.roundIndex || (idx === state.roundIndex && (
        t.playerTimeMs !== null ? state.elapsedMs >= t.playerTimeMs : state.elapsedMs >= t.simDurationMs
      ));
      const pCorrect = isOwnAnswerCorrect(item);
      if (pRevealed && pCorrect) pScore += 1;

      const pip1 = document.createElement("span");
      pip1.className = "round-pip";
      if (!pRevealed) pip1.classList.add("is-pending");
      else pip1.classList.add(pCorrect ? "is-correct" : "is-wrong");
      $("replayPips1").append(pip1);

      if (!isPractice && item.opponentSplit) {
        const oRevealed = idx < state.roundIndex || (idx === state.roundIndex && (
          t.oppTimeMs !== null ? state.elapsedMs >= t.oppTimeMs : state.elapsedMs >= t.simDurationMs
        ));
        const oCorrect = Boolean(item.opponentSplit.correct);
        if (oRevealed && oCorrect) oScore += 1;

        const pip2 = document.createElement("span");
        pip2.className = "round-pip";
        if (!oRevealed) pip2.classList.add("is-pending");
        else pip2.classList.add(oCorrect ? "is-correct" : "is-wrong");
        $("replayPips2").append(pip2);
      }
    });

    $("replayHudScore1").textContent = `${pScore}/${replay.questions.length}`;
    $("replayHudScore2").textContent = `${oScore}/${replay.questions.length}`;
    $("replayRoundLabel").textContent = state.roundIndex >= 5
      ? "TIEBREAKER"
      : `Q ${state.roundIndex + 1}/${replay.questions.length}`;

    tabButtons.forEach((btn, idx) => {
      btn.classList.toggle("active", idx === state.roundIndex);
    });

    const pct = Math.max(0, Math.min(100, (state.elapsedMs / timeline.simDurationMs) * 100));
    $("replayProgressFill").style.width = `${pct.toFixed(1)}%`;
    $("replayTimeReadout").textContent = `${(state.elapsedMs / 1000).toFixed(1)}s / ${(timeline.simDurationMs / 1000).toFixed(1)}s`;

    if (state.finishedAll) {
      $("replayStageStatus").textContent = "Match replay complete";
    } else if (isRoundDone) {
      $("replayStageStatus").textContent = state.roundIndex < replay.questions.length - 1
        ? "Round complete · Advancing…"
        : "Final round complete";
    } else {
      $("replayStageStatus").textContent = state.playing ? "Playing round…" : "Paused";
    }

    const pRevealedNow = timeline.playerTimeMs !== null
      ? state.elapsedMs >= timeline.playerTimeMs
      : state.elapsedMs >= timeline.simDurationMs;
    const oRevealedNow = !isPractice && q.opponentSplit && (
      timeline.oppTimeMs !== null
        ? state.elapsedMs >= timeline.oppTimeMs
        : state.elapsedMs >= timeline.simDurationMs
    );

    if (q.t === "m") {
      const choiceButtons = $("replayChoices").querySelectorAll(".replay-choice");
      choiceButtons.forEach((choiceEl, choiceIndex) => {
        choiceEl.classList.remove("is-picked-correct", "is-picked-wrong", "is-correct-reveal");
        if (!pRevealedNow) return;
        if (choiceIndex === q.correctAnswer) choiceEl.classList.add("is-correct-reveal");
        if (choiceIndex === q.playerAnswer) {
          choiceEl.classList.add(isOwnAnswerCorrect(q) ? "is-picked-correct" : "is-picked-wrong");
        }
      });
    } else {
      const frqVal = $("replayFrqValue");
      const frqCorrect = $("replayFrqCorrect");
      frqVal.classList.remove("ok", "no");
      if (!pRevealedNow) {
        frqVal.textContent = "Thinking…";
        frqCorrect.hidden = true;
      } else {
        frqVal.textContent = formatPhysicsNotation(formatAnswerValue(q, q.playerAnswer), notation);
        if (q.playerAnswer != null) frqVal.classList.add(isOwnAnswerCorrect(q) ? "ok" : "no");
        frqCorrect.textContent = `Correct answer: ${formatPhysicsNotation(formatAnswerValue(q, q.correctAnswer), notation)}`;
        frqCorrect.hidden = false;
      }
    }

    const feed = $("replayFeed");
    feed.replaceChildren();
    if (pRevealedNow) {
      const pPill = document.createElement("span");
      const pOk = isOwnAnswerCorrect(q);
      pPill.className = `replay-feed-pill ${q.playerAnswer == null ? "is-timeout" : pOk ? "is-correct" : "is-wrong"}`;
      pPill.textContent = q.playerAnswer == null
        ? `${replay.username}: Timed out`
        : `${replay.username}: ${((timeline.playerTimeMs || 0) / 1000).toFixed(1)}s · ${pOk ? "✓ Correct" : "✗ Incorrect"}`;
      feed.append(pPill);
    }
    if (oRevealedNow) {
      const oPill = document.createElement("span");
      const oOk = Boolean(q.opponentSplit.correct);
      oPill.className = `replay-feed-pill ${!q.opponentSplit.answered ? "is-timeout" : oOk ? "is-correct" : "is-wrong"}`;
      oPill.textContent = !q.opponentSplit.answered
        ? `${replay.opponent}: Timed out`
        : `${replay.opponent}: ${((timeline.oppTimeMs || 0) / 1000).toFixed(1)}s · ${oOk ? "✓ Correct" : "✗ Incorrect"}`;
      feed.append(oPill);
    }
  }

  function renderCurrentQuestion() {
    const q = replay.questions[state.roundIndex];
    const qType = q.t === "m" ? "MC" : "FRQ";
    const diffName = difficultyLabels[q.difficulty] || "Medium";
    $("replayQuestionMeta").textContent = [replay.subject, qType, diffName].filter(Boolean).join(" · ");
    $("replayPrompt").textContent = formatPhysicsNotation(q.prompt, notation);

    if (q.diagram) {
      renderQuestionDiagram($("replayDiagram"), q.diagram, notation);
    } else {
      $("replayDiagram").replaceChildren();
      $("replayDiagram").hidden = true;
    }

    const choicesBox = $("replayChoices");
    choicesBox.replaceChildren();
    if (q.t === "m") {
      choicesBox.hidden = false;
      $("replayFrqBox").hidden = true;
      q.choices.forEach(choice => {
        const div = document.createElement("div");
        div.className = "replay-choice";
        div.textContent = formatPhysicsNotation(choice, notation);
        choicesBox.append(div);
      });
    } else {
      choicesBox.hidden = true;
      $("replayFrqBox").hidden = false;
    }

    $("replayPrevBtn").disabled = state.roundIndex === 0;
    $("replayNextBtn").disabled = state.roundIndex >= replay.questions.length - 1;
    renderHudAndTimeline();
  }

  function selectRound(index, keepPlaying = state.playing) {
    state.roundIndex = Math.max(0, Math.min(replay.questions.length - 1, index));
    state.elapsedMs = 0;
    state.holdRemainingMs = 0;
    state.finishedAll = false;
    state.playing = keepPlaying;
    state.playerSfxPlayed = false;
    state.oppSfxPlayed = false;
    $("replayPlayBtn").textContent = state.playing ? "Pause" : "Play";
    renderCurrentQuestion();
  }

  function stepFrame(now) {
    if (state.lastFrameAt === null) state.lastFrameAt = now;
    const rawDt = Math.min(100, Math.max(0, now - state.lastFrameAt));
    state.lastFrameAt = now;

    if (state.playing && !state.finishedAll) {
      const q = replay.questions[state.roundIndex];
      const timeline = timelines[state.roundIndex];
      if (state.elapsedMs < timeline.simDurationMs) {
        state.elapsedMs = Math.min(timeline.simDurationMs, state.elapsedMs + rawDt * state.speed);

        const pReached = timeline.playerTimeMs !== null
          ? state.elapsedMs >= timeline.playerTimeMs
          : state.elapsedMs >= timeline.simDurationMs;
        if (pReached && !state.playerSfxPlayed) {
          state.playerSfxPlayed = true;
          playReplaySfx(q.playerAnswer == null ? "timeout" : isOwnAnswerCorrect(q) ? "answerCorrect" : "answerIncorrect");
        }

        const oReached = !isPractice && q.opponentSplit && (
          timeline.oppTimeMs !== null
            ? state.elapsedMs >= timeline.oppTimeMs
            : state.elapsedMs >= timeline.simDurationMs
        );
        if (oReached && !state.oppSfxPlayed) {
          state.oppSfxPlayed = true;
          if (q.opponentSplit.answered) {
            playReplaySfx(q.opponentSplit.correct ? "opponentCorrect" : "opponentIncorrect");
          }
        }

        if (state.elapsedMs >= timeline.simDurationMs) {
          if (state.roundIndex < replay.questions.length - 1) {
            state.holdRemainingMs = 1400;
          } else {
            state.finishedAll = true;
            state.playing = false;
            $("replayPlayBtn").textContent = "Replay";
          }
        }
      } else if (state.holdRemainingMs > 0) {
        state.holdRemainingMs = Math.max(0, state.holdRemainingMs - rawDt);
        if (state.holdRemainingMs === 0 && state.roundIndex < replay.questions.length - 1) {
          playReplaySfx("roundTransition");
          selectRound(state.roundIndex + 1, true);
        }
      }
      renderHudAndTimeline();
    }

    state.rafId = requestAnimationFrame(stepFrame);
  }

  $("replayPlayBtn").onclick = () => {
    playReplaySfx("uiClick");
    if (state.finishedAll) {
      selectRound(0, true);
      return;
    }
    state.playing = !state.playing;
    $("replayPlayBtn").textContent = state.playing ? "Pause" : "Play";
    renderHudAndTimeline();
  };
  $("replayPrevBtn").onclick = () => { playReplaySfx("uiClick"); selectRound(state.roundIndex - 1, state.playing); };
  $("replayNextBtn").onclick = () => { playReplaySfx("uiClick"); selectRound(state.roundIndex + 1, state.playing); };
  $("replayRestartBtn").onclick = () => { playReplaySfx("uiClick"); selectRound(0, true); };

  document.querySelectorAll(".replay-speed-btn").forEach(btn => {
    btn.onclick = () => {
      playReplaySfx("uiClick");
      const nextSpeed = Number(btn.dataset.speed) || 1;
      state.speed = nextSpeed;
      document.querySelectorAll(".replay-speed-btn").forEach(candidate => {
        candidate.classList.toggle("active", candidate === btn);
      });
    };
  });

  renderCurrentQuestion();
  state.rafId = requestAnimationFrame(stepFrame);
}

async function loadReplay() {
  const watchId = decodeURIComponent(location.pathname.split("/").filter(Boolean).pop() || "");
  try {
    const response = await fetch(`/api/replays/${encodeURIComponent(watchId)}`, {
      headers: await getOptionalAuthHeaders(),
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Could not load match replay.");

    const replay = payload.replay;
    const notation = readNotation();
    const isPractice = replay.mode === "practice";
    const matchup = isPractice
      ? `${replay.username} · Solo Practice`
      : `${replay.username} vs ${replay.opponent}`;
    document.title = `${matchup} replay | study1v1`;

    const avatar = $("replayAvatar");
    avatar.classList.remove(...PROFILE_FRAMES.map(frame => frame.className));
    const equippedFrame = PROFILE_FRAMES.find(frame => frame.id === replay.avatarFrame);
    if (equippedFrame) avatar.classList.add(equippedFrame.className);
    avatar.textContent = replay.username.slice(0, 1).toUpperCase();
    if (replay.avatar) {
      const img = document.createElement("img");
      img.src = replay.avatar;
      img.alt = `${replay.username}'s profile picture`;
      img.onerror = () => {
        img.remove();
        avatar.textContent = replay.username.slice(0, 1).toUpperCase();
      };
      avatar.textContent = "";
      avatar.append(img);
    }

    renderProfileBadges($("replayBadges"), replay.badges || []);
    applyThemeCosmetics(replay.equippedCosmetics || {});

    $("replayResultBadge").textContent = replay.result || "draw";
    $("replayResultBadge").className = `result-badge ${replay.result || "draw"}`;
    $("replayModeBadge").textContent = replay.mode || "casual";
    $("replayModeBadge").className = `history-mode ${replay.mode || "legacy"}`;
    $("replayTitle").textContent = matchup;

    const playedAt = new Date(replay.playedAt);
    const dateLabel = Number.isNaN(playedAt.getTime())
      ? ""
      : playedAt.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
    $("replayMeta").textContent = [replay.subject, dateLabel].filter(Boolean).join(" · ");
    $("replayFinalScore").textContent = formatMatchScore(replay);

    $("replayProfileLink").href = `/profile/${encodeURIComponent(replay.username)}`;
    if (replay.runId) {
      $("raceRunBtn").href = `/?run=${encodeURIComponent(replay.runId)}`;
      $("raceRunBtn").hidden = false;
    }

    $("copyReplayBtn").onclick = async () => {
      const shareUrl = location.href;
      try {
        if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(shareUrl);
        playReplaySfx("copyLink");
        $("copyReplayBtn").textContent = "Rewatch link copied!";
        $("replayShareStatus").textContent = `Share rewatch link: ${shareUrl}`;
      } catch {
        $("replayShareStatus").textContent = `Copy rewatch link: ${shareUrl}`;
      }
      $("replayShareStatus").hidden = false;
      setTimeout(() => { $("copyReplayBtn").textContent = "Copy rewatch link"; }, 2200);
    };

    $("replayHeader").hidden = false;
    $("replayTheater").hidden = false;
    $("replayBreakdown").hidden = false;

    initTheater(replay, notation);
    renderBreakdown(replay, notation);
  } catch (error) {
    $("replayError").textContent = error.message;
    $("replayError").hidden = false;
  }
}

loadReplay();
