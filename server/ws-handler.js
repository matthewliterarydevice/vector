"use strict";

const crypto = require("crypto");
const { WebSocketServer } = require("ws");
const { BOT_DIFFICULTIES } = require("../bot-timing");
const { raceComplete } = require("../match-race");
const { usersBlockEachOther } = require("../moderation");
const { InsufficientTopicQuestionsError, TOPICS_BY_UNIT } = require("./question-runtime");
const { COURSES } = require("../question-topics");

function attachWebSocketServer(server, ctx) {
  const {
    bank,
    auth,
    storage,
    questionRuntime,
    matchEngine,
    sessions,
    rooms,
    matchmakingQueue,
    rateLimiters,
    config,
  } = ctx;
  const { neonAuthEnabled, modes } = config;
  const { readAccounts } = storage;
  const { parseCookies, guestAccountForRequest, authSubjectFromToken, publicUser } = auth;
  const { parsePracticeTimer, parseRequestedTopics, parseMatchTopicScope } = questionRuntime;
  const {
    send,
    other,
    broadcastQueueActivity,
    clearRematch,
    onlineCount,
    broadcastPresence,
    sendQuestion,
    endMatch,
    onAnswer,
    onCheatViolation,
    onChat,
    onLaugh,
    makeRoom,
    startMatchSafely,
    leaveQueue,
    chooseSubject,
    matchQueuedPlayers,
    startTailoredBotMatch,
    startGhostMatch,
    startChallengeRunMatch,
  } = matchEngine;

  const wss = new WebSocketServer({
    server,
    maxPayload: 16 * 1024,
    handleProtocols: protocols => protocols.has("vector") ? "vector" : false,
  });

  async function initializeSocket(ws, req) {
    const offeredProtocols = String(req.headers["sec-websocket-protocol"] || "").split(",").map(value => value.trim());
    const authProtocol = offeredProtocols.find(value => value.startsWith("auth."));
    const token = neonAuthEnabled ? authProtocol?.slice("auth.".length) : parseCookies(req).vector_session;
    const accountId = neonAuthEnabled
      ? await authSubjectFromToken(token)
      : token ? sessions.get(token) : null;
    const db = await readAccounts();
    const account = accountId ? db.users[accountId] : guestAccountForRequest(db, req);
    if (account?.banned) {
      send(ws, { type: "error", message: "This account is banned from playing." });
      ws.close(1008, "Account banned.");
      return;
    }
    ws.account = account ? {
      id: account.id,
      username: account.username,
      isGuest: Boolean(account.isGuest),
      blockedUserIds: Array.isArray(account.blockedUserIds) ? [...account.blockedUserIds] : [],
    } : null;
    ws.chatRateKey = ws.account?.id || crypto.randomUUID();
    ws.isAlive = true;
    ws.on("pong", () => { ws.isAlive = true; });
    send(ws, {
      type: "hello",
      units: bank.units,
      courses: COURSES,
      topics: TOPICS_BY_UNIT,
      modes,
      account: ws.account ? publicUser(account) : null,
      online: onlineCount(),
    });
    broadcastPresence();

    ws.on("message", raw => {
      if (ws.account?.banned) return;
      const now = Date.now();
      if (!ws.messageRateWindow || now - ws.messageRateWindow.startedAt >= 10_000) {
        ws.messageRateWindow = { startedAt: now, count: 0 };
      }
      ws.messageRateWindow.count++;
      if (ws.messageRateWindow.count > 60) {
        ws.close(1008, "Too many messages. Please reconnect shortly.");
        return;
      }
      if (!rateLimiters.socketMessages.consume(ws.account?.id || ws.chatRateKey).allowed) {
        ws.close(1008, "Too many messages. Please reconnect shortly.");
        return;
      }
      let m;
      try { m = JSON.parse(raw); } catch { return; }
      const name = ws.account ? ws.account.username : String(m.name || "Player").trim().slice(0, 16) || "Player";

      if (m.type === "cancel_rematch") {
        clearRematch(ws);
        return;
      }

      if (m.type === "rematch") {
        const rematch = ws.rematch;
        if (!rematch || ws.room) {
          clearRematch(ws);
          return send(ws, { type: "rematch_unavailable" });
        }
        if (rematch.practice) {
          if (rematch.players.host.ws !== ws) {
            clearRematch(ws);
            return send(ws, { type: "rematch_unavailable" });
          }
          const { units, players, practiceTimer, focusTopics } = rematch;
          ws.rematch = null;
          try {
            const next = makeRoom(units, "casual",
              { ws, name: players.host.name, accountId: players.host.accountId },
              {
                ws: null,
                name: "Solo Practice",
                accountId: null,
                isPractice: true,
                practiceTimer,
                practiceTopics: focusTopics || null,
              });
            startMatchSafely(next);
          } catch (error) {
            if (error instanceof InsufficientTopicQuestionsError) {
              return send(ws, { type: "error", message: "Not enough questions in those subtopics. Choose more." });
            }
            throw error;
          }
          return;
        }
        if (rematch.bot) {
          if (rematch.players.host.ws !== ws) {
            clearRematch(ws);
            return send(ws, { type: "rematch_unavailable" });
          }
          const { units, mode, players, botDifficulty, botProfile, focusTopics } = rematch;
          ws.rematch = null;
          if (botDifficulty === "tailored") {
            void startTailoredBotMatch(ws, units, focusTopics || null);
            return;
          }
          try {
            const next = makeRoom(units, mode,
              { ws, name: players.host.name, accountId: players.host.accountId },
              {
                ws: null,
                name: players.guest.name,
                accountId: null,
                isBot: true,
                difficulty: botDifficulty,
                botProfile,
                focusTopics: focusTopics || null,
              });
            startMatchSafely(next);
          } catch (error) {
            if (error instanceof InsufficientTopicQuestionsError) {
              return send(ws, { type: "error", message: "Not enough questions in those subtopics. Choose more." });
            }
            throw error;
          }
          return;
        }
        const opponent = rematch.players.host.ws === ws
          ? rematch.players.guest.ws
          : rematch.players.host.ws;
        if (!opponent || opponent.readyState !== 1 || opponent.rematch !== rematch) {
          clearRematch(ws);
          return send(ws, { type: "rematch_unavailable" });
        }
        if (usersBlockEachOther(ws.account, opponent.account)) {
          clearRematch(ws);
          return send(ws, { type: "error", message: "You cannot rematch with a blocked player." });
        }
        rematch.accepted.add(ws);
        if (rematch.accepted.size < 2) {
          send(ws, { type: "rematch_waiting" });
          send(opponent, { type: "rematch_requested" });
          return;
        }
        const { units, mode, players, topicScope } = rematch;
        players.host.ws.rematch = null;
        players.guest.ws.rematch = null;
        rematch.accepted.clear();
        const next = makeRoom(units, mode,
          { ws: players.host.ws, name: players.host.name, accountId: players.host.accountId },
          { ws: players.guest.ws, name: players.guest.name, accountId: players.guest.accountId },
          null, null, topicScope);
        startMatchSafely(next);
        return;
      }

      if (m.type === "unqueue") {
        leaveQueue(ws);
        return send(ws, { type: "queue_cancelled" });
      }

      if (m.type === "queue" && !ws.room) {
        if (!ws.account) return send(ws, { type: "error", message: "Create a guest profile to play." });
        if (ws.queued) return send(ws, { type: "queued" });
        const units = [...new Set(String(m.units || "").split("").filter(k => bank.units[k]))].join("");
        if (!units) return send(ws, { type: "error", message: "Pick at least one unit." });
        const mode = modes[m.mode] ? m.mode : "casual";
        if (mode === "ranked" && ws.account.isGuest) {
          return send(ws, { type: "error", message: "Sign in to play Ranked matches." });
        }
        const parsedScope = parseMatchTopicScope(units, mode, m.topics);
        if (!parsedScope.ok) return send(ws, { type: "error", message: parsedScope.message });
        matchmakingQueue.push({ ws, units, mode, topicScope: parsedScope.topicScope });
        ws.queued = true;
        if (!matchQueuedPlayers()) {
          send(ws, { type: "queued", mode, units, topics: parsedScope.topicScope || [] });
          broadcastQueueActivity(ws, mode);
        }
        return;
      }

      if (m.type === "practice" && !ws.room) {
        if (!ws.account) return send(ws, { type: "error", message: "Create a guest profile to play." });
        if (ws.queued) return send(ws, { type: "error", message: "Cancel your queue before starting practice." });
        const units = [...new Set(String(m.units || "").split("").filter(k => bank.units[k]))].join("");
        if (!units) return send(ws, { type: "error", message: "Pick at least one unit." });
        const unit = chooseSubject(units);
        const parsedTopics = parseRequestedTopics(unit, m.topics);
        if (!parsedTopics.ok) {
          return send(ws, { type: "error", message: "Choose valid subtopics for this subject." });
        }
        const requestedTopics = parsedTopics.topics;
        const practiceTimer = parsePracticeTimer(m.timer);
        let r;
        try {
          r = makeRoom(unit, "casual",
            { ws, name: ws.account.username, accountId: ws.account.id },
            {
              ws: null,
              name: "Solo Practice",
              accountId: null,
              isPractice: true,
              practiceTimer,
              practiceTopics: requestedTopics.length ? requestedTopics : null,
            });
        } catch (error) {
          if (error instanceof InsufficientTopicQuestionsError) {
            return send(ws, { type: "error", message: "Not enough questions in those subtopics. Choose more." });
          }
          throw error;
        }
        startMatchSafely(r);
        return;
      }

      if (m.type === "bot" && !ws.room) {
        if (!ws.account) return send(ws, { type: "error", message: "Create a guest profile to play." });
        if (ws.queued) return send(ws, { type: "error", message: "Cancel your queue before starting a bot match." });
        const units = [...new Set(String(m.units || "").split("").filter(k => bank.units[k]))].join("");
        if (!units) return send(ws, { type: "error", message: "Pick at least one unit." });
        const unit = chooseSubject(units);
        const parsedTopics = parseRequestedTopics(unit, m.topics);
        if (!parsedTopics.ok) {
          return send(ws, { type: "error", message: "Choose valid subtopics for this subject." });
        }
        const requestedTopics = parsedTopics.topics;
        if (m.difficulty === "tailored") {
          void startTailoredBotMatch(ws, unit, requestedTopics.length ? requestedTopics : null);
          return;
        }
        const requestedDiff = m.difficulty === "medium" ? "hard" : m.difficulty;
        const difficulty = BOT_DIFFICULTIES[requestedDiff] ? requestedDiff : null;
        if (!difficulty) return send(ws, { type: "error", message: "Choose a bot difficulty." });
        const botName = `study1v1 Bot (${BOT_DIFFICULTIES[difficulty].label})`;
        let r;
        try {
          r = makeRoom(unit, "casual",
            { ws, name: ws.account.username, accountId: ws.account.id },
            {
              ws: null,
              name: botName,
              accountId: null,
              isBot: true,
              difficulty,
              focusTopics: requestedTopics.length ? requestedTopics : null,
            });
        } catch (error) {
          if (error instanceof InsufficientTopicQuestionsError) {
            return send(ws, { type: "error", message: "Not enough questions in those subtopics. Choose more." });
          }
          throw error;
        }
        startMatchSafely(r);
        return;
      }

      if (m.type === "create" && !ws.room) {
        if (!ws.account) return send(ws, { type: "error", message: "Create a guest profile to play." });
        if (ws.queued) return send(ws, { type: "error", message: "Cancel your queue before creating a private match." });
        const units = [...new Set(String(m.units || "").split("").filter(k => bank.units[k]))].join("");
        if (!units) return send(ws, { type: "error", message: "Pick at least one unit." });
        const mode = modes[m.mode] ? m.mode : "casual";
        if (mode === "ranked" && ws.account.isGuest) {
          return send(ws, { type: "error", message: "Sign in to play Ranked matches." });
        }
        const parsedScope = parseMatchTopicScope(units, mode, m.topics);
        if (!parsedScope.ok) return send(ws, { type: "error", message: parsedScope.message });
        const unit = chooseSubject(units);
        const r = makeRoom(unit, mode, { ws, name, accountId: ws.account.id },
          null, null, null, parsedScope.topicScope);
        send(ws, { type: "created", code: r.code, units: unit, mode, total: r.total, multipleChoice: 3, freeResponse: 2, focusTopics: r.focusTopics });
      }

      else if (m.type === "join" && !ws.room) {
        if (!ws.account) return send(ws, { type: "error", message: "Create a guest profile to play." });
        if (ws.queued) return send(ws, { type: "error", message: "Cancel your queue before joining a private match." });
        const r = rooms.get(String(m.code || "").toUpperCase());
        if (!r) return send(ws, { type: "error", message: "No match with that code." });
        if (r.players.guest || r.phase !== "lobby") return send(ws, { type: "error", message: "That match already started." });
        if (r.mode === "ranked" && ws.account.isGuest) return send(ws, { type: "error", message: "Sign in to play Ranked matches." });
        if (r.players.host.accountId === ws.account.id) return send(ws, { type: "error", message: "Join with a different account." });
        if (usersBlockEachOther(r.players.host.ws?.account, ws.account)) {
          return send(ws, { type: "error", message: "You cannot join a match hosted by a player who has blocked you or whom you have blocked." });
        }
        r.players.guest = { ws, name, accountId: ws.account && ws.account.id };
        ws.room = r; ws.role = "guest";
        startMatchSafely(r);
      }

      else if (m.type === "ghost" && !ws.room) {
        void startGhostMatch(ws, m).catch(error => {
          console.error("Failed to start ghost match:", error);
          send(ws, { type: "error", message: "Could not load that player's match history." });
        });
      }

      else if (m.type === "challenge_run" && !ws.room) {
        void startChallengeRunMatch(ws, m).catch(error => {
          console.error("Failed to start challenge run match:", error);
          send(ws, { type: "error", message: "Could not load that challenge run." });
        });
      }

      else if (m.type === "answer" && ws.room) onAnswer(ws.room, ws.role, m.questionIndex, m.value);
      else if (m.type === "practice_continue" && ws.room) {
        const r = ws.room;
        if (!r.practice || ws.role !== "host" || r.players.host.ws !== ws ||
            r.phase !== "practice_review" || m.questionIndex !== r.questionIndex) return;
        if (raceComplete(r.race, r.total)) void endMatch(r);
        else sendQuestion(r);
      }
      else if (m.type === "cheat_violation" && ws.room) onCheatViolation(ws.room, ws.role, m.questionIndex, m.reason);
      else if (m.type === "laugh" && ws.room) onLaugh(ws.room, ws.role);
      else if (m.type === "chat" && (ws.room || ws.rematch)) onChat(ws, m.text);
    });

    ws.on("close", () => {
      leaveQueue(ws);
      clearRematch(ws);
      broadcastPresence();
      const r = ws.room;
      if (!r) return;
      if (r.phase === "final_break") {
        clearTimeout(r.breakTimer);
        r.breakTimer = null;
        void endMatch(r);
        return;
      }
      clearTimeout(r.timer);
      clearTimeout(r.botTimer);
      clearTimeout(r.questionTimer);
      clearTimeout(r.graceTimer);
      clearTimeout(r.breakTimer);
      rooms.delete(r.code);
      const o = r.players[other(ws.role)];
      if (o && o.ws) { send(o.ws, { type: "left" }); o.ws.room = null; }
    });
  }

  wss.on("connection", (ws, req) => {
    initializeSocket(ws, req).catch(error => {
      console.error("Failed to initialize WebSocket connection:", error);
      ws.close(1011, "Account storage is unavailable.");
    });
  });

  // Drop dead connections (also keeps hosted proxies from idling the socket).
  const heartbeat = setInterval(() => {
    wss.clients.forEach(ws => {
      if (!ws.isAlive) return ws.terminate();
      ws.isAlive = false; ws.ping();
    });
  }, 30000);
  heartbeat.unref();

  return wss;
}

module.exports = { attachWebSocketServer };
