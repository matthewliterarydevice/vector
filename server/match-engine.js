"use strict";

const crypto = require("crypto");
const { BOT_DIFFICULTIES, createPersonalizedBotDifficulty, getBotAnswerDelay } = require("../bot-timing");
const { recordMatchStats, shouldCountMatchOutcome } = require("../match-stats");
const { awardRubies, randomRubyReward, randomPracticeRubyReward } = require("../ruby-rewards");
const { getCosmeticsState, getProfileFrameState } = require("../shop-items");
const {
  createRaceState,
  addLaughPenalty,
  submitAnswer,
  lockAnswer,
  questionResolved,
  advanceQuestion,
  raceComplete,
  shouldPlayTiebreaker,
  matchWinner,
} = require("../match-race");
const { getGracePeriodMs, getQuestionTimeLimit } = require("../question-timing");
const { createQuestionHistoryEntry, recordPlayerAnswer, questionsForPlayer } = require("../match-history");
const { findReplayableRunById, ghostAnswerDelay, replayableMatches, selectGhostMatch, toGhostReplayItems } = require("../ghost-replay");
const { canShareMatchForRewatch, createUniqueWatchId } = require("../match-replay");
const { hasBlockedUser, usersBlockEachOther } = require("../moderation");
const { InsufficientTopicQuestionsError } = require("../question-selection");

const CHAT_MAX_LENGTH = 160;
const CHAT_COOLDOWN_MS = 400;
const BOT_CHAT_REPLIES = [
  "gg!",
  "Check your units.",
  "F = ma, never forget.",
  "Good luck keeping up.",
  "Nice solve.",
  "Mind the sign on g.",
];

function createMatchEngine({
  bank,
  questionRuntime,
  storage,
  auth,
  rooms,
  matchmakingQueue,
  rateLimiters,
  getWss,
  constants,
}) {
  const { BETWEEN_QUESTIONS_MS, FINAL_SCORE_BREAK_MS, MATCH_COUNTDOWN_MS } = constants;
  const { readAccounts, updateAccounts, NO_ACCOUNT_WRITE } = storage;
  const { userStats } = auth;
  const {
    randInt,
    randChoice,
    questionSelector,
    instantiateQuestion,
    entry,
    parsePracticeTimer,
  } = questionRuntime;

  const sendSerialized = (ws, message) => { if (ws && ws.readyState === 1) ws.send(message); };
  const send = (ws, o) => sendSerialized(ws, JSON.stringify(o));
  const both = (r, o) => { send(r.players.host.ws, o); send(r.players.guest && r.players.guest.ws, o); };
  const other = role => (role === "host" ? "guest" : "host");

  function broadcastQueueActivity(source, mode) {
    getWss().clients.forEach(ws => {
      if (ws !== source && ws.readyState === 1 && ws.account && ws.account.id !== source.account.id) {
        send(ws, { type: "queue_activity", mode });
      }
    });
  }

  function clearRematch(ws) {
    const rematch = ws && ws.rematch;
    if (!rematch) return;
    rematch.accepted.clear();
    for (const player of [rematch.players.host.ws, rematch.players.guest.ws]) {
      if (player && player.rematch === rematch) {
        player.rematch = null;
        if (player !== ws) send(player, { type: "rematch_cancelled" });
      }
    }
  }

  function onlineCount() {
    const players = new Set();
    getWss().clients.forEach(ws => {
      if (ws.readyState === 1 && ws.account) players.add(ws.account.id);
    });
    return players.size;
  }

  function broadcastPresence() {
    const message = { type: "presence", online: onlineCount() };
    getWss().clients.forEach(ws => send(ws, message));
  }

  function scheduleBotAnswer(r, role, overrideDelayMs = null) {
    const questionIndex = r.race.progress[role];
    if (questionIndex >= r.total || r.phase !== "q" || r.race.answers[role] !== null) return;
    clearTimeout(r.botTimer);
    const difficulty = r.botProfile || BOT_DIFFICULTIES[r.botDifficulty];
    const it = r.items[questionIndex];
    const delay = overrideDelayMs ?? getBotAnswerDelay(difficulty, entry(it).diff, randInt);
    r.botAnswerDueAt = Date.now() + delay;
    r.botTimer = setTimeout(() => {
      if (rooms.get(r.code) !== r || r.phase !== "q" ||
          r.race.progress[role] !== questionIndex || r.race.answers[role] !== null) return;
      const question = entry(it);
      let answer;
      if (Math.random() < difficulty.accuracy) answer = question.answer;
      else if (it.t === "m") {
        answer = randChoice(question.choices.map((_, index) => index).filter(index => index !== question.answer));
      } else {
        const offset = Math.max(1, Math.abs(question.answer) * randChoice([0.1, 0.2, 0.35, 0.5]));
        answer = question.answer + (Math.random() < 0.5 ? -offset : offset);
      }
      onAnswer(r, role, questionIndex, answer);
    }, delay);
  }

  function sendProgress(r) {
    for (const role of ["host", "guest"]) {
      send(r.players[role].ws, {
        type: "progress",
        progress: { ...r.race.progress },
        scores: { ...r.race.scores },
        total: r.total,
      });
    }
  }

  function sendRoundState(r) {
    const message = {
      type: "round_state",
      round: r.questionIndex,
      answers: { ...r.race.answers },
      timedOut: {
        host: Boolean(r.roundTimedOut?.host),
        guest: Boolean(r.roundTimedOut?.guest),
      },
      deadlineAt: r.questionDeadlineAt,
      graceEndsAt: r.graceEndsAt,
      graceRemainingMs: r.graceEndsAt === null
        ? null
        : Math.max(0, r.graceEndsAt - Date.now()),
    };
    for (const role of ["host", "guest"]) send(r.players[role].ws, message);
  }

  function sendTimeoutResult(r, role, questionIndex) {
    const it = r.items[questionIndex], b = entry(it);
    send(r.players[role].ws, {
      type: "answer_result",
      questionIndex,
      correct: false,
      timedOut: true,
      finished: questionIndex === r.total - 1,
      answer: b.answer,
      unit: b.unitLabel || null,
      ...(it.t === "f" ? { tolerance: b.tolerance } : {}),
    });
  }

  function showFinalScoreAndEnd(r, correctAnswers, timedOutAnswers) {
    if (r.practice) {
      void endMatch(r);
      return;
    }
    clearTimeout(r.questionTimer);
    clearTimeout(r.graceTimer);
    clearTimeout(r.botTimer);
    clearTimeout(r.ghostTimer);
    clearTimeout(r.breakTimer);
    r.questionTimer = null;
    r.graceTimer = null;
    r.botTimer = null;
    r.ghostTimer = null;
    r.graceEndsAt = null;
    r.phase = "final_break";
    both(r, {
      type: "round_break",
      nextQuestion: r.total,
      total: r.total,
      scores: { ...r.race.scores },
      correctAnswers,
      timedOutAnswers,
      durationMs: FINAL_SCORE_BREAK_MS,
      tiebreaker: r.tiebreakerActive,
      practice: false,
      final: true,
    });
    r.breakTimer = setTimeout(() => {
      if (rooms.get(r.code) !== r || r.phase !== "final_break") return;
      r.breakTimer = null;
      void endMatch(r);
    }, FINAL_SCORE_BREAK_MS);
  }

  function resolveQuestion(r, questionIndex) {
    if (rooms.get(r.code) !== r || r.phase !== "q" ||
        r.questionIndex !== questionIndex || !questionResolved(r.race)) return;
    const correctAnswers = {
      host: r.race.answers.host === "correct",
      guest: r.race.answers.guest === "correct",
    };
    const timedOutAnswers = {
      host: Boolean(r.roundTimedOut?.host),
      guest: Boolean(r.roundTimedOut?.guest),
    };
    clearTimeout(r.questionTimer);
    clearTimeout(r.graceTimer);
    clearTimeout(r.botTimer);
    clearTimeout(r.ghostTimer);
    r.questionTimer = null;
    r.graceTimer = null;
    r.botTimer = null;
    r.ghostTimer = null;
    r.graceEndsAt = null;

    advanceQuestion(r.race, r.total, Date.now() - r.startedAt);
    if (shouldPlayTiebreaker(r.race, r.total, r.tiebreakerItem !== null)) {
      r.items.push(r.tiebreakerItem);
      r.questionHistory.push(createQuestionHistoryEntry(r.tiebreakerItem, entry(r.tiebreakerItem)));
      r.tiebreakerItem = null;
      r.tiebreakerActive = true;
      r.total++;
      r.race.finishedAt = { host: null, guest: null };
    }
    sendProgress(r);
    if (r.practice) {
      r.phase = "practice_review";
      return;
    }
    if (raceComplete(r.race, r.total)) {
      showFinalScoreAndEnd(r, correctAnswers, timedOutAnswers);
      return;
    }
    r.phase = "break";
    const breakDurationMs = r.practice ? 1_400 : BETWEEN_QUESTIONS_MS;
    both(r, {
      type: "round_break",
      nextQuestion: r.race.progress.host + 1,
      total: r.total,
      scores: { ...r.race.scores },
      correctAnswers,
      timedOutAnswers,
      durationMs: breakDurationMs,
      tiebreaker: r.tiebreakerActive,
      practice: Boolean(r.practice),
    });
    r.breakTimer = setTimeout(() => {
      if (rooms.get(r.code) !== r || r.phase !== "break") return;
      r.breakTimer = null;
      sendQuestion(r);
    }, breakDurationMs);
  }

  function lockPendingPlayers(r, questionIndex) {
    for (const role of ["host", "guest"]) {
      if (r.race.answers[role] !== null) continue;
      if (lockAnswer(r.race, role, r.total, Date.now() - r.startedAt)) {
        if (r.roundTimedOut) r.roundTimedOut[role] = true;
        sendTimeoutResult(r, role, questionIndex);
      }
    }
    sendRoundState(r);
  }

  function startGracePeriod(r, questionIndex) {
    const questionDiff = r.items[questionIndex] ? entry(r.items[questionIndex]).diff : null;
    const graceMs = getGracePeriodMs(questionDiff);
    const remainingMs = Math.max(0, (r.questionDeadlineAt || Date.now()) - Date.now());
    const effectiveGraceMs = Math.min(graceMs, remainingMs);
    clearTimeout(r.questionTimer);
    r.questionTimer = null;
    r.graceEndsAt = Date.now() + effectiveGraceMs;
    sendRoundState(r);
    r.graceTimer = setTimeout(() => {
      if (rooms.get(r.code) !== r || r.phase !== "q" ||
          r.questionIndex !== questionIndex || questionResolved(r.race)) return;
      lockPendingPlayers(r, questionIndex);
      resolveQuestion(r, questionIndex);
    }, effectiveGraceMs);
  }

  function sendQuestion(r) {
    const round = r.race.progress.host;
    if (round >= r.total || r.race.progress.guest !== round) return;
    r.phase = "q";
    const it = r.items[round], b = entry(it), t = it.t;
    const untimed = Boolean(r.practice && r.practiceTimer === "none");
    const durationMs = untimed
      ? null
      : (r.practice && Number.isFinite(r.practiceTimer) ? r.practiceTimer * 1000 : getQuestionTimeLimit(b.diff));
    r.questionIndex = round;
    r.questionStartedAt = Date.now();
    r.questionDeadlineAt = untimed ? null : Date.now() + durationMs;
    r.graceEndsAt = null;
    r.roundTimedOut = { host: false, guest: false };
    if (!untimed) {
      r.questionTimer = setTimeout(() => {
        if (rooms.get(r.code) !== r || r.phase !== "q" || r.questionIndex !== round) return;
        lockPendingPlayers(r, round);
        resolveQuestion(r, round);
      }, durationMs);
    }
    const questionMessage = JSON.stringify({
      type: "question", round, total: r.total, t, text: b.q, mode: r.mode,
      subject: bank.units[r.units], unitKey: r.units, topic: it.topic || b.topic || null,
      difficulty: bank.difficulties[b.diff],
      ...(b.diagram === undefined ? {} : { diagram: b.diagram }),
      untimed,
      durationMs, deadlineAt: r.questionDeadlineAt,
      remainingMs: untimed ? null : Math.max(0, r.questionDeadlineAt - Date.now()),
      tiebreaker: r.tiebreakerActive && round === r.baseTotal,
      ...(t === "m" ? { choices: b.choices } : { unit: b.unitLabel }),
    });
    for (const role of ["host", "guest"]) {
      sendSerialized(r.players[role].ws, questionMessage);
    }
    if (r.bot) scheduleBotAnswer(r, "guest");
    if (r.ghost) scheduleGhostAnswer(r, round, durationMs);
  }

  function scheduleGhostAnswer(r, questionIndex, durationMs) {
    clearTimeout(r.ghostTimer);
    r.ghostTimer = null;
    r.ghostAnswerDueAt = null;
    const question = r.players.guest.ghostQuestions[questionIndex];
    if (!question || question.playerAnswer === null) return;
    const delay = ghostAnswerDelay(question, durationMs);
    r.ghostAnswerDueAt = r.questionStartedAt + delay;
    r.ghostTimer = setTimeout(() => {
      if (rooms.get(r.code) !== r || r.phase !== "q" ||
          r.questionIndex !== questionIndex || r.race.answers.guest !== null) return;
      onAnswer(r, "guest", questionIndex, question.playerAnswer, false, delay);
    }, delay);
  }

  function awardRubyReward(player, amount, questionIndex) {
    void updateAccounts(db => {
      const user = db.users[player.accountId];
      if (!user) return NO_ACCOUNT_WRITE;
      user.stats = userStats(user);
      return { amount, balance: awardRubies(user.stats, amount) };
    }).then(reward => {
      if (reward === null) throw new Error("Player account no longer exists.");
      send(player.ws, {
        type: "ruby_balance",
        ...reward,
        ...(questionIndex === undefined ? {} : { questionIndex }),
      });
    }).catch(error => {
      console.error("Failed to award Ruby:", error);
      send(player.ws, {
        type: "ruby_error",
        message: "Your Ruby reward could not be saved. Please try again later.",
      });
    });
  }

  async function recordMatchResult(r) {
    if (!r.players.guest) return { streaks: { host: 0, guest: 0 }, runIds: { host: null, guest: null }, watchIds: { host: null, guest: null } };
    const winner = r.practice ? null : matchWinner(r.race);
    const streaks = { host: 0, guest: 0 };
    const runIds = { host: null, guest: null };
    const watchIds = { host: null, guest: null };
    await updateAccounts(db => {
      const users = {};
      const outcomes = {};
      const ratingChanges = { host: null, guest: null };
      for (const role of ["host", "guest"]) {
        const player = r.players[role];
        users[role] = player && player.accountId ? db.users[player.accountId] : null;
        if (users[role]) users[role].stats = userStats(users[role]);
        outcomes[role] = r.practice ? "practice" : winner === null ? "draw" : winner === role ? "win" : "loss";
      }

      if (r.mode === "ranked" && !r.practice && users.host && users.guest) {
        const hostRating = users.host.stats.rating;
        const guestRating = users.guest.stats.rating;
        const hostScore = outcomes.host === "win" ? 1 : outcomes.host === "draw" ? 0.5 : 0;
        const expectedHost = 1 / (1 + 10 ** ((guestRating - hostRating) / 400));
        ratingChanges.host = Math.round(32 * (hostScore - expectedHost));
        ratingChanges.guest = -ratingChanges.host;
      }

      for (const role of ["host", "guest"]) {
        const user = users[role];
        if (!user) continue;
        const opponent = r.players[other(role)];
        const result = outcomes[role];
        const isSelfGhost = Boolean(r.ghost && r.ghostOwnerId && r.ghostOwnerId === user.id);
        recordMatchStats(user.stats, result, r.mode, ratingChanges[role], shouldCountMatchOutcome({
          bot: r.bot,
          ghost: r.ghost,
          practice: r.practice,
          selfGhost: isSelfGhost,
        }));
        streaks[role] = user.stats.winStreak || 0;
        const playerQuestions = questionsForPlayer(r.questionHistory, role, {
          includeOpponentSplits: !r.practice,
        });
        const runId = replayableMatches([{ questions: playerQuestions }]).length === 1
          ? crypto.randomBytes(6).toString("base64url")
          : null;
        const watchId = canShareMatchForRewatch({ questions: playerQuestions })
          ? createUniqueWatchId(db.users)
          : null;
        runIds[role] = runId;
        watchIds[role] = watchId;
        user.history = Array.isArray(user.history) ? user.history : [];
        user.history.unshift({
          ...(runId ? { runId } : {}),
          ...(watchId ? { watchId } : {}),
          playedAt: new Date().toISOString(),
          mode: r.practice ? "practice" : r.mode,
          unitKey: r.units,
          opponent: r.practice ? "Solo Practice" : opponent.accountId && !db.users[opponent.accountId] ? "Deleted player" : opponent.name,
          opponentUsername: opponent.accountId && db.users[opponent.accountId] ? db.users[opponent.accountId].username : null,
          opponentId: opponent.accountId && db.users[opponent.accountId] ? opponent.accountId : null,
          score: r.race.scores[role],
          opponentScore: r.practice ? null : r.race.scores[other(role)],
          total: r.total,
          result,
          ratingChange: ratingChanges[role],
          questions: playerQuestions,
        });
      }
      return users.host || users.guest ? true : NO_ACCOUNT_WRITE;
    });
    return { streaks, runIds, watchIds };
  }

  async function endMatch(r) {
    if (r.phase === "done") return;
    const winner = r.practice ? null : matchWinner(r.race);
    r.phase = "done";
    clearTimeout(r.botTimer);
    clearTimeout(r.questionTimer);
    clearTimeout(r.graceTimer);
    clearTimeout(r.ghostTimer);
    clearTimeout(r.breakTimer);
    let historySaved = true;
    let updatedStreaks = { host: 0, guest: 0 };
    let runIds = { host: null, guest: null };
    let watchIds = { host: null, guest: null };
    try {
      const recorded = await recordMatchResult(r);
      if (recorded) {
        updatedStreaks = recorded.streaks || updatedStreaks;
        runIds = recorded.runIds || runIds;
        watchIds = recorded.watchIds || watchIds;
      }
    } catch (error) {
      historySaved = false;
      console.error("Failed to save match result:", error);
    }
    const isSelfGhostWinner = Boolean(
      r.ghost && winner && r.ghostOwnerId && r.ghostOwnerId === r.players[winner]?.accountId,
    );
    if (!r.practice && !isSelfGhostWinner && winner && r.players[winner].accountId) {
      awardRubyReward(r.players[winner], 50);
    }
    const winnerWinAnimation = !r.practice && winner && r.playerCosmetics?.[winner]?.winAnimation
      ? r.playerCosmetics[winner].winAnimation
      : null;
    const winnerDefeatTaunt = !r.practice && winner && r.playerCosmetics?.[winner]?.defeatTaunt
      ? r.playerCosmetics[winner].defeatTaunt
      : null;
    const result = {
      type: "end",
      practice: Boolean(r.practice),
      scores: r.race.scores,
      progress: r.race.progress,
      total: r.total,
      winner,
      winnerWinAnimation,
      winnerDefeatTaunt,
      historySaved,
      rematchAllowed: !r.ghost,
    };
    const focusTopics = r.players.guest?.focusTopics || r.players.guest?.practiceTopics || null;
    const rematch = result.rematchAllowed
      ? {
          units: r.units,
          mode: r.mode,
          players: r.players,
          bot: r.bot,
          botDifficulty: r.botDifficulty,
          botProfile: r.botProfile,
          practice: r.practice,
          practiceTimer: r.practiceTimer,
          focusTopics,
          topicScope: r.topicScope,
          accepted: new Set(),
        }
      : null;
    for (const role of ["host", "guest"]) {
      if (r.players[role].ws) r.players[role].ws.rematch = rematch;
      const opponent = r.players[role === "host" ? "guest" : "host"];
      const playerAccount = r.players[role].ws?.account;
      const opponentUsername = !r.practice && !r.bot && !opponent.isGhost && opponent.accountId
        ? opponent.name
        : null;
      send(r.players[role].ws, {
        ...result,
        opponentUsername,
        opponentBlockedByMe: Boolean(opponentUsername && hasBlockedUser(playerAccount, opponent.accountId)),
        winStreak: updatedStreaks[role] || 0,
        runId: runIds[role] || null,
        watchId: watchIds[role] || null,
        questions: questionsForPlayer(r.questionHistory, role, {
          includeOpponentSplits: !r.practice,
        }),
      });
    }
    rooms.delete(r.code);
    [r.players.host.ws, r.players.guest.ws].forEach(w => { if (w) w.room = null; });
  }

  function onAnswer(r, role, questionIndex, v, cheatViolation = false, recordedResponseTimeMs = null) {
    if (r.phase !== "q" || r.race.progress[role] >= r.total ||
        questionIndex !== r.questionIndex || questionIndex !== r.race.progress[role] ||
        r.race.answers[role] !== null) return;
    const activeDeadline = r.graceEndsAt ?? r.questionDeadlineAt;
    if (activeDeadline !== null && Date.now() >= activeDeadline) {
      lockPendingPlayers(r, questionIndex);
      resolveQuestion(r, questionIndex);
      return;
    }
    const it = r.items[questionIndex], b = entry(it);
    recordPlayerAnswer(
      r.questionHistory[questionIndex],
      role,
      cheatViolation ? null : v,
      Number.isFinite(recordedResponseTimeMs) ? recordedResponseTimeMs : Date.now() - r.questionStartedAt,
    );
    const ok = !cheatViolation && (it.t === "m"
      ? v === b.answer
      : typeof v === "number" && isFinite(v) && Math.abs(v - b.answer) <= b.tolerance * Math.abs(b.answer));
    if (role === "guest" && r.bot) clearTimeout(r.botTimer);
    const elapsedMs = Date.now() - r.startedAt;
    if (!submitAnswer(r.race, role, ok, r.total, elapsedMs)) return;
    const rubyReward = ok && r.players[role].accountId
      ? (r.practice ? randomPracticeRubyReward() : randomRubyReward())
      : null;
    const answeredFirst = r.race.answers[other(role)] === null;
    if (r.practice && role === "host" && r.race.answers.guest === null) {
      lockAnswer(r.race, "guest", r.total, elapsedMs);
    }
    const correctSoundId = ok ? (r.playerSounds?.[role] || null) : null;
    const opponentEffectId = ok ? (r.playerOpponentEffects?.[role] || null) : null;
    send(r.players[role].ws, {
      type: "answer_result",
      questionIndex,
      correct: ok,
      finished: questionIndex === r.total - 1,
      answer: b.answer,
      unit: b.unitLabel || null,
      ...(correctSoundId ? { soundId: correctSoundId } : {}),
      ...(cheatViolation ? { cheatViolation: true } : {}),
      ...(it.t === "f" ? { tolerance: b.tolerance } : {}),
    });
    send(r.players[other(role)].ws, {
      type: "opponent_answer",
      correct: ok,
      answeredFirst,
      ...(ok && answeredFirst && correctSoundId ? { soundId: correctSoundId } : {}),
      ...(opponentEffectId ? { opponentEffectId } : {}),
    });
    if (rubyReward !== null) awardRubyReward(r.players[role], rubyReward, questionIndex);
    if (cheatViolation) {
      send(r.players[role].ws, {
        type: "laugh",
        name: r.players[other(role)].name,
      });
    }
    const tiebreakerRound = r.tiebreakerActive && questionIndex === r.baseTotal;
    if (tiebreakerRound && ok && !r.practice) {
      const correctAnswers = {
        host: r.race.answers.host === "correct",
        guest: r.race.answers.guest === "correct",
      };
      const timedOutAnswers = {
        host: Boolean(r.roundTimedOut?.host),
        guest: Boolean(r.roundTimedOut?.guest),
      };
      sendProgress(r);
      showFinalScoreAndEnd(r, correctAnswers, timedOutAnswers);
      return;
    }
    if (ok && !tiebreakerRound && !questionResolved(r.race) && r.graceEndsAt === null) {
      startGracePeriod(r, questionIndex);
    } else {
      sendRoundState(r);
    }
    if (questionResolved(r.race)) {
      resolveQuestion(r, questionIndex);
      return;
    }
    if (r.bot && role === "host" && r.race.answers.guest === null) {
      const effectiveDeadline = r.graceEndsAt !== null
        ? Math.min(r.graceEndsAt, r.questionDeadlineAt || r.graceEndsAt)
        : r.questionDeadlineAt;
      const botWouldTimeOut = Boolean(
        effectiveDeadline && r.botAnswerDueAt && r.botAnswerDueAt > effectiveDeadline,
      );
      const remainingMs = Math.max(0, (r.botAnswerDueAt || 0) - Date.now());
      const followupMs = randInt(700, 1300);
      if (botWouldTimeOut) {
        clearTimeout(r.botTimer);
        const timeoutDelay = Math.min(followupMs, Math.max(0, effectiveDeadline - Date.now()));
        r.botTimer = setTimeout(() => {
          if (rooms.get(r.code) !== r || r.phase !== "q" ||
              r.race.progress.guest !== questionIndex || r.race.answers.guest !== null) return;
          if (lockAnswer(r.race, "guest", r.total, Date.now() - r.startedAt)) {
            if (r.roundTimedOut) r.roundTimedOut.guest = true;
            sendRoundState(r);
            if (questionResolved(r.race)) resolveQuestion(r, questionIndex);
          }
        }, timeoutDelay);
      } else if (remainingMs > followupMs) {
        scheduleBotAnswer(r, "guest", followupMs);
      }
    }
    if (r.ghost && role === "host" && r.race.answers.guest === null) {
      const ghostQuestion = r.players.guest.ghostQuestions[questionIndex];
      const deadline = r.graceEndsAt ?? r.questionDeadlineAt;
      const willAnswerBeforeDeadline = Boolean(
        ghostQuestion && ghostQuestion.playerAnswer !== null &&
        r.ghostAnswerDueAt !== null && r.ghostAnswerDueAt < deadline,
      );
      const remainingMs = willAnswerBeforeDeadline ? Math.max(0, r.ghostAnswerDueAt - Date.now()) : Infinity;
      const followupMs = randInt(700, 1200);
      if (remainingMs > followupMs) {
        clearTimeout(r.ghostTimer);
        r.ghostTimer = setTimeout(() => {
          if (rooms.get(r.code) !== r || r.phase !== "q" ||
              r.questionIndex !== questionIndex || r.race.answers.guest !== null) return;
          if (willAnswerBeforeDeadline) {
            const durationMs = r.questionDeadlineAt ? Math.max(0, r.questionDeadlineAt - r.questionStartedAt) : 120_000;
            onAnswer(r, "guest", questionIndex, ghostQuestion.playerAnswer, false, ghostAnswerDelay(ghostQuestion, durationMs));
          } else {
            lockPendingPlayers(r, questionIndex);
            resolveQuestion(r, questionIndex);
          }
        }, followupMs);
      }
    }
  }

  function onCheatViolation(r, role, questionIndex, reason) {
    if (r.practice) return;
    if (reason !== "paste" && reason !== "window_hidden") return;
    onAnswer(r, role, questionIndex, null, true);
  }

  function sanitizeChatText(value) {
    return String(value ?? "").replace(/\s+/g, " ").trim().slice(0, CHAT_MAX_LENGTH);
  }

  function onChat(ws, rawText) {
    const now = Date.now();
    if (ws.lastChatAt && now - ws.lastChatAt < CHAT_COOLDOWN_MS) return;
    const text = sanitizeChatText(rawText);
    if (!text) return;
    if (!rateLimiters.chat.consume(ws.chatRateKey || ws.account?.id || "unknown").allowed) {
      return send(ws, { type: "chat_error", message: "Chat is limited to 8 messages every 10 seconds." });
    }
    ws.lastChatAt = now;

    if (ws.room) {
      const r = ws.room;
      if (r.practice || !r.players[ws.role]) return;
      const opponent = r.players[ws.role === "host" ? "guest" : "host"];
      if (usersBlockEachOther(ws.account, opponent?.ws?.account)) {
        return send(ws, { type: "chat_error", message: "Chat is unavailable because one player has blocked the other." });
      }
      both(r, {
        type: "chat",
        senderRole: ws.role,
        name: r.players[ws.role].name,
        text,
        timestamp: now,
      });
      if (r.bot && ws.role === "host" && (!r.lastBotChatAt || now - r.lastBotChatAt >= 4000) && Math.random() < 0.75) {
        r.lastBotChatAt = now;
        const botName = r.players.guest.name;
        setTimeout(() => {
          if (rooms.get(r.code) !== r || r.phase === "done") return;
          send(r.players.host.ws, {
            type: "chat",
            senderRole: "guest",
            name: botName,
            text: randChoice(BOT_CHAT_REPLIES),
            timestamp: Date.now(),
          });
        }, randInt(700, 1300));
      }
      return;
    }

    const rematch = ws.rematch;
    if (!rematch || rematch.practice) return;
    const senderRole = ws === rematch.players.host.ws
      ? "host"
      : ws === rematch.players.guest.ws
        ? "guest"
        : null;
    if (!senderRole) return;
    const message = {
      type: "chat",
      senderRole,
      name: rematch.players[senderRole].name,
      text,
      timestamp: now,
    };
    for (const player of [rematch.players.host.ws, rematch.players.guest.ws]) {
      if (player && player.rematch === rematch) send(player, message);
    }
    if (rematch.bot && senderRole === "host" && (!rematch.lastBotChatAt || now - rematch.lastBotChatAt >= 4000)) {
      rematch.lastBotChatAt = now;
      const botName = rematch.players.guest.name;
      setTimeout(() => {
        if (ws.rematch !== rematch) return;
        send(ws, {
          type: "chat",
          senderRole: "guest",
          name: botName,
          text: "gg, run it back!",
          timestamp: Date.now(),
        });
      }, 800);
    }
  }

  function onLaugh(r, role) {
    if (r.phase !== "q" || !r.players[role]) return;
    const penaltyMs = addLaughPenalty(r.race, role);
    const emoteId = r.playerCosmetics?.[role]?.emote || null;
    send(r.players[role].ws, { type: "laugh_result", penaltyMs });
    send(r.players[other(role)].ws, {
      type: "laugh",
      name: r.players[role].name,
      ...(emoteId ? { emoteId } : {}),
    });
  }

  function newCode() {
    const L = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    let c;
    do { c = Array.from({ length: 4 }, () => L[Math.floor(Math.random() * L.length)]).join(""); }
    while (rooms.has(c));
    return c;
  }

  function makeRoom(units, mode, host, guest = null, replayItems = null, replayTiebreaker = null, topicScope = null) {
    clearRematch(host.ws);
    if (guest && guest.ws && guest.ws !== host.ws) clearRematch(guest.ws);
    const { pickWithTopics, pickWithinTopics, pickTiebreaker } = questionSelector;
    const requestedTopics = guest?.focusTopics || guest?.practiceTopics || null;
    const selection = replayItems ? null : topicScope
      ? pickWithinTopics(units, mode, topicScope)
      : pickWithTopics(units, mode, requestedTopics);
    const items = replayItems || selection.questions.map(instantiateQuestion);
    const candidate = (replayItems || (guest && guest.isPractice)) ? null : pickTiebreaker(units, mode, selection.questions, selection.topics);
    const tiebreakerItem = replayItems ? replayTiebreaker : (candidate ? instantiateQuestion(candidate) : null);
    const r = {
      code: newCode(), units, mode, items, total: items.length, phase: guest ? "q" : "lobby",
      focusTopics: selection ? selection.topics : [],
      topicScope,
      baseTotal: items.length,
      tiebreakerItem,
      tiebreakerActive: false,
      bot: Boolean(guest && guest.isBot), botDifficulty: guest && guest.difficulty, botProfile: guest && guest.botProfile || null,
      ghost: Boolean(guest && guest.isGhost),
      practice: Boolean(guest && guest.isPractice),
      practiceTimer: guest && guest.isPractice ? parsePracticeTimer(guest.practiceTimer) : "standard",
      race: createRaceState(),
      questionTimer: null,
      graceTimer: null,
      breakTimer: null,
      questionIndex: null,
      questionDeadlineAt: null,
      graceEndsAt: null,
      players: { host, guest },
      questionHistory: items.map(item => createQuestionHistoryEntry(item, entry(item))),
    };
    rooms.set(r.code, r);
    host.ws.room = r; host.ws.role = "host"; host.ws.queued = false;
    if (guest && guest.ws) { guest.ws.room = r; guest.ws.role = "guest"; guest.ws.queued = false; }
    return r;
  }

  async function startMatch(r) {
    const names = { host: r.players.host.name, guest: r.players.guest.name };
    const db = await readAccounts();
    const ratings = {
      host: db.users[r.players.host.accountId] ? userStats(db.users[r.players.host.accountId]).rating : 1000,
      guest: r.bot ? null : db.users[r.players.guest.accountId] ? userStats(db.users[r.players.guest.accountId]).rating : 1000,
    };
    const avatars = {
      host: db.users[r.players.host.accountId]?.avatar ||
        (db.users[r.players.host.accountId]?.isGuest ? "/default-avatar.svg" : null),
      guest: r.bot ? null : r.players.guest.isGhost
        ? r.players.guest.avatar || "/default-avatar.svg"
        : db.users[r.players.guest.accountId]?.avatar ||
          (db.users[r.players.guest.accountId]?.isGuest ? "/default-avatar.svg" : null),
    };
    const avatarFrames = {
      host: db.users[r.players.host.accountId]
        ? getProfileFrameState(db.users[r.players.host.accountId]).equippedFrame
        : null,
      guest: r.bot ? null : r.players.guest.isGhost
        ? r.players.guest.avatarFrame || null
        : db.users[r.players.guest.accountId]
          ? getProfileFrameState(db.users[r.players.guest.accountId]).equippedFrame
          : null,
    };
    r.playerSounds = {
      host: db.users[r.players.host.accountId]
        ? getCosmeticsState(db.users[r.players.host.accountId]).equipped.sound
        : null,
      guest: r.bot ? null : r.players.guest.isGhost
        ? r.players.guest.soundId || null
        : db.users[r.players.guest.accountId]
          ? getCosmeticsState(db.users[r.players.guest.accountId]).equipped.sound
          : null,
    };
    r.playerOpponentEffects = {
      host: db.users[r.players.host.accountId]
        ? getCosmeticsState(db.users[r.players.host.accountId]).equipped.opponentEffect
        : null,
      guest: r.bot ? null : r.players.guest.isGhost
        ? r.players.guest.opponentEffectId || null
        : db.users[r.players.guest.accountId]
          ? getCosmeticsState(db.users[r.players.guest.accountId]).equipped.opponentEffect
          : null,
    };
    const avatarBadges = {
      host: db.users[r.players.host.accountId]
        ? getCosmeticsState(db.users[r.players.host.accountId]).equippedBadges
        : [],
      guest: r.bot ? [] : r.players.guest.isGhost
        ? r.players.guest.badges || []
        : db.users[r.players.guest.accountId]
          ? getCosmeticsState(db.users[r.players.guest.accountId]).equippedBadges
          : [],
    };
    const playerCosmetics = {
      host: db.users[r.players.host.accountId]
        ? getCosmeticsState(db.users[r.players.host.accountId]).equipped
        : {},
      guest: r.bot ? {} : r.players.guest.isGhost
        ? r.players.guest.cosmetics || {}
        : db.users[r.players.guest.accountId]
          ? getCosmeticsState(db.users[r.players.guest.accountId]).equipped
          : {},
    };
    r.playerCosmetics = playerCosmetics;
    if (r.practice) {
      r.startedAt = Date.now();
      send(r.players.host.ws, {
        type: "start",
        names,
        role: "host",
        avatars,
        avatarFrames,
        playerCosmetics,
        total: r.total,
        practice: true,
      });
      r.phase = "q";
      sendProgress(r);
      sendQuestion(r);
      return;
    }
    const bot = r.bot ? { difficulty: r.botDifficulty, label: (r.botProfile || BOT_DIFFICULTIES[r.botDifficulty]).label } : null;
    const ghost = r.ghost ? { source: r.ghostSource } : null;
    r.phase = "countdown";
    send(r.players.host.ws, { type: "matchup", names, role: "host", mode: r.mode, ratings, avatars, avatarFrames, avatarBadges, playerCosmetics, bot, ghost, focusTopics: r.focusTopics, remainingMs: MATCH_COUNTDOWN_MS });
    send(r.players.guest.ws, { type: "matchup", names, role: "guest", mode: r.mode, ratings, avatars, avatarFrames, avatarBadges, playerCosmetics, bot, ghost, focusTopics: r.focusTopics, remainingMs: MATCH_COUNTDOWN_MS });
    r.timer = setTimeout(() => {
      if (rooms.get(r.code) !== r || r.phase !== "countdown") return;
      r.startedAt = Date.now();
      send(r.players.host.ws, { type: "start", names, role: "host", avatars, avatarFrames, playerCosmetics, total: r.total });
      send(r.players.guest.ws, { type: "start", names, role: "guest", avatars, avatarFrames, playerCosmetics, total: r.total });
      r.phase = "q";
      sendProgress(r);
      sendQuestion(r);
    }, MATCH_COUNTDOWN_MS);
  }

  function startMatchSafely(r) {
    startMatch(r).catch(error => {
      console.error("Failed to start match:", error);
      both(r, { type: "error", message: "Match could not start because account storage is unavailable." });
      rooms.delete(r.code);
      [r.players.host.ws, r.players.guest && r.players.guest.ws].forEach(playerSocket => {
        if (playerSocket) playerSocket.room = null;
      });
    });
  }

  function leaveQueue(ws) {
    const index = matchmakingQueue.findIndex(item => item.ws === ws);
    if (index !== -1) matchmakingQueue.splice(index, 1);
    ws.queued = false;
  }

  function chooseSubject(units) {
    return units[Math.floor(Math.random() * units.length)];
  }

  function compatibleTopicScope(unit, mode, first, second) {
    const constrainedEntries = [first, second]
      .filter(item => item.units === unit && item.topicScope);
    if (!constrainedEntries.length) return { compatible: true, topicScope: null };
    const topicScope = constrainedEntries[0].topicScope
      .filter(topicId => constrainedEntries.every(item => item.topicScope.includes(topicId)));
    if (!topicScope.length) return { compatible: false, topicScope: null };
    try {
      questionSelector.pickWithinTopics(unit, mode, topicScope);
    } catch (error) {
      if (error instanceof InsufficientTopicQuestionsError) return { compatible: false, topicScope: null };
      throw error;
    }
    return { compatible: true, topicScope };
  }

  function matchQueuedPlayers() {
    for (let i = 0; i < matchmakingQueue.length; i++) {
      for (let j = i + 1; j < matchmakingQueue.length; j++) {
        const host = matchmakingQueue[i];
        const guest = matchmakingQueue[j];
        if (host.ws.account.id === guest.ws.account.id) continue;
        if (usersBlockEachOther(host.ws.account, guest.ws.account)) continue;
        if (host.mode !== guest.mode) continue;
        const sharedUnits = [...host.units].filter(unit => guest.units.includes(unit));
        const compatibleUnits = sharedUnits
          .map(unit => ({ unit, ...compatibleTopicScope(unit, host.mode, host, guest) }))
          .filter(candidate => candidate.compatible);
        if (!compatibleUnits.length) continue;

        matchmakingQueue.splice(j, 1);
        matchmakingQueue.splice(i, 1);
        const match = chooseSubject(compatibleUnits);
        const r = makeRoom(match.unit, host.mode,
          { ws: host.ws, name: host.ws.account.username, accountId: host.ws.account.id },
          { ws: guest.ws, name: guest.ws.account.username, accountId: guest.ws.account.id },
          null, null, match.topicScope);
        startMatchSafely(r);
        return true;
      }
    }
    return false;
  }

  async function startTailoredBotMatch(ws, units, focusTopics = null) {
    if (!ws.account || ws.room || ws.queued) return;
    try {
      const db = await readAccounts();
      const user = db.users[ws.account.id];
      const botProfile = createPersonalizedBotDifficulty(user?.history || []);
      if (ws.room || ws.queued || ws.readyState !== 1) return;
      const unit = chooseSubject(units);
      const botName = `study1v1 Bot (${botProfile.label})`;
      let r;
      try {
        r = makeRoom(unit, "casual",
          { ws, name: ws.account.username, accountId: ws.account.id },
          { ws: null, name: botName, accountId: null, isBot: true, difficulty: "tailored", botProfile, focusTopics });
      } catch (error) {
        if (error instanceof InsufficientTopicQuestionsError) {
          return send(ws, { type: "error", message: "Not enough questions in those subtopics. Choose more." });
        }
        throw error;
      }
      startMatchSafely(r);
    } catch (error) {
      console.error("Failed to start tailored bot match:", error);
      send(ws, { type: "error", message: "Could not start tailored bot match." });
    }
  }

  function launchGhostReplayRoom(ws, target, replay, fallbackUnits, challengeRunId = null) {
    const mappedItems = toGhostReplayItems(replay.questions);
    const items = mappedItems.slice(0, 5);
    const replayTiebreaker = mappedItems[5] || null;
    const unit = replay.match.unitKey && bank.units[replay.match.unitKey]
      ? replay.match.unitKey
      : chooseSubject(fallbackUnits);
    const guest = {
      ws: null,
      name: `${target.username}'s ghost`,
      accountId: null,
      isGhost: true,
      ghostQuestions: replay.questions,
      avatar: target.avatar || null,
      avatarFrame: getProfileFrameState(target).equippedFrame,
      badges: getCosmeticsState(target).equippedBadges,
      cosmetics: getCosmeticsState(target).equipped,
      soundId: getCosmeticsState(target).equipped.sound,
      opponentEffectId: getCosmeticsState(target).equipped.opponentEffect,
    };
    const room = makeRoom(unit, "casual", {
      ws, name: ws.account.username, accountId: ws.account.id,
    }, guest, items, replayTiebreaker);
    room.ghostSource = target.username;
    room.ghostOwnerId = target.id;
    room.challengeRunId = challengeRunId;
    startMatchSafely(room);
  }

  async function startGhostMatch(ws, message) {
    if (!ws.account) return send(ws, { type: "error", message: "Create a guest profile to play." });
    if (ws.queued) return send(ws, { type: "error", message: "Cancel your queue before starting a ghost match." });
    const units = [...new Set(String(message.units || "").split("").filter(key => bank.units[key]))].join("");
    if (!units) return send(ws, { type: "error", message: "Pick at least one unit." });
    const username = String(message.username || "").trim();
    if (!username) return send(ws, { type: "error", message: "Enter a player's username." });
    const db = await readAccounts();
    const target = Object.values(db.users).find(user =>
      user.username.toLowerCase() === username.toLowerCase());
    if (!target) return send(ws, { type: "error", message: "No player found with that username." });
    if (usersBlockEachOther(ws.account, target)) {
      return send(ws, { type: "error", message: "You cannot challenge a player who has blocked you or whom you have blocked." });
    }
    const replay = selectGhostMatch(target.history);
    if (!replay) return send(ws, {
      type: "error",
      message: "That player has no recent match with at least 3 of 5 correct to replay.",
    });
    launchGhostReplayRoom(ws, target, replay, units);
  }

  async function startChallengeRunMatch(ws, message) {
    if (!ws.account) return send(ws, { type: "error", message: "Create a guest profile to play." });
    if (ws.queued) return send(ws, { type: "error", message: "Cancel your queue before starting a challenge run." });
    const runId = String(message.runId || "").trim();
    const db = await readAccounts();
    const found = findReplayableRunById(db.users, runId);
    if (!found) return send(ws, { type: "error", message: "That challenge run could not be found." });
    if (usersBlockEachOther(ws.account, found.user)) {
      return send(ws, { type: "error", message: "You cannot challenge a player who has blocked you or whom you have blocked." });
    }
    const defaultUnit = Object.keys(bank.units)[0];
    launchGhostReplayRoom(ws, found.user, found, defaultUnit, found.summary.runId);
  }

  return {
    sendSerialized,
    send,
    both,
    other,
    broadcastQueueActivity,
    clearRematch,
    onlineCount,
    broadcastPresence,
    scheduleBotAnswer,
    sendProgress,
    sendRoundState,
    sendTimeoutResult,
    showFinalScoreAndEnd,
    resolveQuestion,
    lockPendingPlayers,
    startGracePeriod,
    sendQuestion,
    scheduleGhostAnswer,
    endMatch,
    awardRubyReward,
    recordMatchResult,
    onAnswer,
    onCheatViolation,
    sanitizeChatText,
    onChat,
    onLaugh,
    newCode,
    makeRoom,
    startMatch,
    startMatchSafely,
    leaveQueue,
    chooseSubject,
    compatibleTopicScope,
    matchQueuedPlayers,
    startTailoredBotMatch,
    launchGhostReplayRoom,
    startGhostMatch,
    startChallengeRunMatch,
  };
}

module.exports = { createMatchEngine };
