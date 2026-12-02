"use strict";

const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const WebSocket = require("ws");
const { TOPICS_BY_UNIT } = require("../question-topics");

function createIsolatedServer(t, { adminEmails = "", supportEmail = "" } = {}) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "vector-shop-test-"));
  const accountsFile = path.join(dataDir, "accounts.json");
  fs.writeFileSync(accountsFile, JSON.stringify({ users: {} }, null, 2));

  const previousEnv = {
    DATA_DIR: process.env.DATA_DIR,
    DATABASE_URL: process.env.DATABASE_URL,
    NEON_AUTH_BASE_URL: process.env.NEON_AUTH_BASE_URL,
    NEON_AUTH_JWKS_URL: process.env.NEON_AUTH_JWKS_URL,
    ADMIN_EMAILS: process.env.ADMIN_EMAILS,
    SUPPORT_EMAIL: process.env.SUPPORT_EMAIL,
  };
  process.env.DATA_DIR = dataDir;
  process.env.DATABASE_URL = "";
  process.env.NEON_AUTH_BASE_URL = "";
  process.env.NEON_AUTH_JWKS_URL = "";
  process.env.ADMIN_EMAILS = adminEmails;
  process.env.SUPPORT_EMAIL = supportEmail;

  const serverPath = require.resolve("../server");
  delete require.cache[serverPath];
  const { server } = require("../server");

  t.after(() => {
    delete require.cache[serverPath];
    for (const [key, value] of Object.entries(previousEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    fs.rmSync(dataDir, { recursive: true, force: true });
  });

  return { server, accountsFile };
}

function updateCookies(setCookieHeader, existing = {}) {
  const cookies = { ...existing };
  const headers = Array.isArray(setCookieHeader)
    ? setCookieHeader
    : setCookieHeader ? [setCookieHeader] : [];
  for (const header of headers) {
    const [pair] = String(header).split(";");
    const idx = pair.indexOf("=");
    if (idx === -1) continue;
    const name = pair.slice(0, idx).trim();
    const value = pair.slice(idx + 1).trim();
    if (/Max-Age=0/i.test(header) || value === "") delete cookies[name];
    else cookies[name] = value;
  }
  return cookies;
}

function invokeJson(server, pathname, { method = "GET", body, cookies = {} } = {}) {
  return new Promise((resolve, reject) => {
    const req = new EventEmitter();
    req.url = pathname;
    req.method = method;
    req.socket = { encrypted: false };
    req.headers = { "content-type": "application/json" };
    const cookieStr = Object.entries(cookies).map(([k, v]) => `${k}=${v}`).join("; ");
    if (cookieStr) req.headers.cookie = cookieStr;
    req.destroy = () => {};

    let statusCode = 200;
    let responseHeaders = {};
    const chunks = [];
    const res = {
      writeHead(code, headers = {}) {
        statusCode = code;
        responseHeaders = headers;
      },
      end(chunk) {
        if (chunk !== undefined) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
        const raw = Buffer.concat(chunks).toString("utf8");
        try {
          const data = raw ? JSON.parse(raw) : null;
          const setCookie = responseHeaders["Set-Cookie"] || responseHeaders["set-cookie"];
          resolve({
            status: statusCode,
            data,
            cookies: updateCookies(setCookie, cookies),
          });
        } catch (error) {
          reject(error);
        }
      },
    };

    server.emit("request", req, res);
    process.nextTick(() => {
      if (body !== undefined) req.emit("data", Buffer.from(JSON.stringify(body)));
      req.emit("end");
    });
  });
}

function waitForWebSocketMessage(socket, type, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      clearTimeout(timeout);
      socket.off("message", onMessage);
      socket.off("error", onError);
    };
    const timeout = setTimeout(() => {
      cleanup();
      reject(new Error(`Timed out waiting for WebSocket message: ${type}`));
    }, timeoutMs);
    const onMessage = raw => {
      const message = JSON.parse(raw);
      if (message.type === "error" && type !== "error") {
        cleanup();
        reject(new Error(message.message));
      } else if (message.type === type) {
        cleanup();
        resolve(message);
      }
    };
    const onError = error => {
      cleanup();
      reject(error);
    };
    socket.on("message", onMessage);
    socket.on("error", onError);
  });
}

function closeWebSocket(socket) {
  if (socket.readyState === WebSocket.CLOSED) return Promise.resolve();
  return new Promise(resolve => {
    socket.once("close", resolve);
    socket.close();
  });
}

test("WebSocket hello exposes subtopics for Practice", async t => {
  const { server } = createIsolatedServer(t);
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const address = server.address();
  const socket = new WebSocket(`ws://127.0.0.1:${address.port}`);
  const hello = await new Promise((resolve, reject) => {
    socket.once("message", raw => resolve(JSON.parse(raw)));
    socket.once("error", reject);
  });
  assert.deepEqual(hello.topics, TOPICS_BY_UNIT);
  const closed = new Promise(resolve => socket.once("close", resolve));
  socket.close();
  await closed;
});

test("quick matches use the overlapping selected subtopics for both players", async t => {
  const { server } = createIsolatedServer(t);
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const sockets = [];
  t.after(async () => {
    await Promise.all(sockets.map(closeWebSocket));
    await new Promise(resolve => server.close(resolve));
  });
  const address = server.address();
  const firstProfile = await invokeJson(server, "/api/me");
  const secondProfile = await invokeJson(server, "/api/me");
  assert.notEqual(firstProfile.data.user.id, secondProfile.data.user.id);

  const connectGuest = async cookies => {
    const cookieHeader = Object.entries(cookies).map(([name, value]) => `${name}=${value}`).join("; ");
    const socket = new WebSocket(`ws://127.0.0.1:${address.port}`, {
      headers: { Cookie: cookieHeader },
    });
    sockets.push(socket);
    await waitForWebSocketMessage(socket, "hello");
    return socket;
  };
  const first = await connectGuest(firstProfile.cookies);
  const second = await connectGuest(secondProfile.cookies);

  const firstQueued = waitForWebSocketMessage(first, "queued");
  first.send(JSON.stringify({
    type: "queue",
    units: "F",
    mode: "casual",
    topics: ["F-forces", "F-systems"],
  }));
  await firstQueued;

  const firstMatch = waitForWebSocketMessage(first, "matchup");
  const secondMatch = waitForWebSocketMessage(second, "matchup");
  second.send(JSON.stringify({
    type: "queue",
    units: "F",
    mode: "casual",
    topics: ["F-systems", "F-gravity"],
  }));
  const [firstMatchup, secondMatchup] = await Promise.all([firstMatch, secondMatch]);

  assert.deepEqual(firstMatchup.focusTopics.map(topic => topic.id), ["F-systems"]);
  assert.deepEqual(secondMatchup.focusTopics, firstMatchup.focusTopics);
  const firstQuestion = waitForWebSocketMessage(first, "question");
  const secondQuestion = waitForWebSocketMessage(second, "question");
  const [questionOne, questionTwo] = await Promise.all([firstQuestion, secondQuestion]);
  assert.equal(questionOne.topic, "F-systems");
  assert.equal(questionTwo.topic, questionOne.topic);
});

test("ranked queues use the overlap of both players' selected subtopics", async t => {
  const { server } = createIsolatedServer(t);
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const sockets = [];
  t.after(async () => {
    await Promise.all(sockets.map(closeWebSocket));
    await new Promise(resolve => server.close(resolve));
  });
  const address = server.address();
  const profiles = await Promise.all([invokeJson(server, "/api/me"), invokeJson(server, "/api/me")]);
  const registrations = await Promise.all(profiles.map((profile, index) => invokeJson(server, "/api/register", {
    method: "POST",
    cookies: profile.cookies,
    body: { username: `RankTopic${index}`, password: "password123" },
  })));
  assert.ok(registrations.every(registration => registration.status === 200));
  const connectPlayer = async registration => {
    const cookieHeader = Object.entries(registration.cookies)
      .map(([name, value]) => `${name}=${value}`)
      .join("; ");
    const socket = new WebSocket(`ws://127.0.0.1:${address.port}`, {
      headers: { Cookie: cookieHeader },
    });
    sockets.push(socket);
    await waitForWebSocketMessage(socket, "hello");
    return socket;
  };
  const [first, second] = await Promise.all(registrations.map(connectPlayer));

  const queued = waitForWebSocketMessage(first, "queued");
  first.send(JSON.stringify({
    type: "queue",
    units: "F",
    mode: "ranked",
    topics: ["F-forces", "F-systems"],
  }));
  assert.deepEqual((await queued).topics, ["F-forces", "F-systems"]);

  const firstMatch = waitForWebSocketMessage(first, "matchup");
  const secondMatch = waitForWebSocketMessage(second, "matchup");
  second.send(JSON.stringify({
    type: "queue",
    units: "F",
    mode: "ranked",
    topics: ["F-systems", "F-gravity"],
  }));
  const [firstMatchup, secondMatchup] = await Promise.all([firstMatch, secondMatch]);

  for (const matchup of [firstMatchup, secondMatchup]) {
    assert.equal(matchup.mode, "ranked");
    assert.deepEqual(matchup.focusTopics.map(topic => topic.id), ["F-systems"]);
  }
  const firstQuestion = waitForWebSocketMessage(first, "question");
  const secondQuestion = waitForWebSocketMessage(second, "question");
  const [questionOne, questionTwo] = await Promise.all([firstQuestion, secondQuestion]);
  assert.equal(questionOne.topic, "F-systems");
  assert.equal(questionTwo.topic, questionOne.topic);
});

test("private matches keep the host's selected topic scope", async t => {
  const { server } = createIsolatedServer(t);
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  let socket;
  t.after(async () => {
    if (socket) await closeWebSocket(socket);
    await new Promise(resolve => server.close(resolve));
  });
  const address = server.address();
  const guest = await invokeJson(server, "/api/me");
  const cookieHeader = Object.entries(guest.cookies)
    .map(([name, value]) => `${name}=${value}`)
    .join("; ");
  socket = new WebSocket(`ws://127.0.0.1:${address.port}`, {
    headers: { Cookie: cookieHeader },
  });
  await waitForWebSocketMessage(socket, "hello");

  const created = waitForWebSocketMessage(socket, "created");
  socket.send(JSON.stringify({
    type: "create",
    units: "F",
    mode: "casual",
    topics: ["F-forces", "F-systems"],
  }));
  assert.deepEqual((await created).focusTopics.map(topic => topic.id), ["F-forces", "F-systems"]);
});

test("shop HTTP routes enforce server-authoritative prices, validation, and guest-to-account merging", async t => {
  const { server, accountsFile } = createIsolatedServer(t);

  // Unauthenticated requests are rejected with 401.
  const unauthBuy = await invokeJson(server, "/api/shop/purchase", {
    method: "POST",
    body: { frameId: "mint" },
  });
  assert.equal(unauthBuy.status, 401);

  const unauthEquip = await invokeJson(server, "/api/profile/frame", {
    method: "PUT",
    body: { frameId: "mint" },
  });
  assert.equal(unauthEquip.status, 401);

  // Create a guest session via /api/me.
  const guestMe = await invokeJson(server, "/api/me");
  assert.equal(guestMe.status, 200);
  assert.equal(guestMe.data.user.isGuest, true);
  let cookies = guestMe.cookies;
  const guestId = guestMe.data.user.id;

  // Insufficient Rubies (0 < 100), ignoring any client-spoofed price.
  const tooPoor = await invokeJson(server, "/api/shop/purchase", {
    method: "POST",
    cookies,
    body: { frameId: "mint", price: 0 },
  });
  assert.equal(tooPoor.status, 409);
  assert.match(tooPoor.data.error, /enough Rubies/i);

  // Cannot equip an unowned frame.
  const equipUnowned = await invokeJson(server, "/api/profile/frame", {
    method: "PUT",
    cookies,
    body: { frameId: "mint" },
  });
  assert.equal(equipUnowned.status, 409);

  // Seed 1500 Rubies on the guest account.
  const db = JSON.parse(fs.readFileSync(accountsFile, "utf8"));
  db.users[guestId].stats.rubies = 1500;
  fs.writeFileSync(accountsFile, JSON.stringify(db, null, 2));

  // Purchase Mint Orbit using catalog price (1000), ignoring spoofed price: 1.
  const bought = await invokeJson(server, "/api/shop/purchase", {
    method: "POST",
    cookies,
    body: { frameId: "mint", price: 1 },
  });
  assert.equal(bought.status, 200);
  assert.equal(bought.data.user.stats.rubies, 500);
  assert.deepEqual(bought.data.user.ownedFrames, ["mint"]);
  assert.equal(bought.data.user.equippedFrame, null);

  // Duplicate purchase is rejected with 409 and balance remains unchanged.
  const duplicate = await invokeJson(server, "/api/shop/purchase", {
    method: "POST",
    cookies,
    body: { frameId: "mint" },
  });
  assert.equal(duplicate.status, 409);
  const afterDuplicate = JSON.parse(fs.readFileSync(accountsFile, "utf8"));
  assert.equal(afterDuplicate.users[guestId].stats.rubies, 500);

  // Equip owned Mint Orbit frame.
  const equipped = await invokeJson(server, "/api/profile/frame", {
    method: "PUT",
    cookies,
    body: { frameId: "mint" },
  });
  assert.equal(equipped.status, 200);
  assert.equal(equipped.data.user.equippedFrame, "mint");

  // Unknown frameId returns 400.
  const unknownFrame = await invokeJson(server, "/api/profile/frame", {
    method: "PUT",
    cookies,
    body: { frameId: "nonexistent" },
  });
  assert.equal(unknownFrame.status, 400);

  // Invalid frameId type returns 400.
  const invalidFrameType = await invokeJson(server, "/api/profile/frame", {
    method: "PUT",
    cookies,
    body: { frameId: 123 },
  });
  assert.equal(invalidFrameType.status, 400);

  // Registering a new account preserves the guest's owned/equipped frames and Rubies.
  const registered = await invokeJson(server, "/api/register", {
    method: "POST",
    cookies,
    body: { username: "ShopTester", password: "password123" },
  });
  assert.equal(registered.status, 200);
  assert.equal(registered.data.user.isGuest, false);
  assert.equal(registered.data.user.stats.rubies, 500);
  assert.deepEqual(registered.data.user.ownedFrames, ["mint"]);
  assert.equal(registered.data.user.equippedFrame, "mint");
  cookies = registered.cookies;

  // Public profile and player directory expose the equipped frame.
  const profile = await invokeJson(server, "/api/profiles/ShopTester");
  assert.equal(profile.status, 200);
  assert.equal(profile.data.user.equippedFrame, "mint");

  const players = await invokeJson(server, "/api/players?search=ShopTester");
  assert.equal(players.status, 200);
  assert.equal(players.data.players.length, 1);
  assert.equal(players.data.players[0].avatarFrame, "mint");

  // Unequip frame with frameId: null.
  const unequipped = await invokeJson(server, "/api/profile/frame", {
    method: "PUT",
    cookies,
    body: { frameId: null },
  });
  assert.equal(unequipped.status, 200);
  assert.equal(unequipped.data.user.equippedFrame, null);
  assert.deepEqual(unequipped.data.user.ownedFrames, ["mint"]);

  // Sign out, earn/buy Solar Crown as a new guest, then log back in -> cosmetics merge.
  await invokeJson(server, "/api/logout", { method: "POST", cookies, body: {} });
  const secondGuest = await invokeJson(server, "/api/me");
  assert.equal(secondGuest.status, 200);
  const secondGuestId = secondGuest.data.user.id;
  let guestCookies = secondGuest.cookies;

  const db2 = JSON.parse(fs.readFileSync(accountsFile, "utf8"));
  db2.users[secondGuestId].stats.rubies = 3000;
  fs.writeFileSync(accountsFile, JSON.stringify(db2, null, 2));

  const guestBuy = await invokeJson(server, "/api/shop/purchase", {
    method: "POST",
    cookies: guestCookies,
    body: { frameId: "solar" },
  });
  assert.equal(guestBuy.status, 200);
  assert.equal(guestBuy.data.user.stats.rubies, 500);

  const guestEquip = await invokeJson(server, "/api/profile/frame", {
    method: "PUT",
    cookies: guestCookies,
    body: { frameId: "solar" },
  });
  assert.equal(guestEquip.status, 200);

  const loggedIn = await invokeJson(server, "/api/login", {
    method: "POST",
    cookies: guestCookies,
    body: { username: "ShopTester", password: "password123" },
  });
  assert.equal(loggedIn.status, 200);
  assert.equal(loggedIn.data.user.stats.rubies, 1000);
  assert.deepEqual(loggedIn.data.user.ownedFrames, ["mint", "solar"]);
  assert.equal(loggedIn.data.user.equippedFrame, "solar");

  // Seed Rubies and test purchasing & equipping a custom sound via /api/profile/cosmetic.
  const db3 = JSON.parse(fs.readFileSync(accountsFile, "utf8"));
  const tester = Object.values(db3.users).find(u => u.username === "ShopTester");
  tester.stats.rubies = 10000;
  fs.writeFileSync(accountsFile, JSON.stringify(db3, null, 2));

  const buyLiquidGlass = await invokeJson(server, "/api/shop/purchase", {
    method: "POST",
    cookies: loggedIn.cookies,
    body: { itemId: "card-liquid-glass" },
  });
  assert.equal(buyLiquidGlass.status, 200);
  assert.equal(buyLiquidGlass.data.user.stats.rubies, 6800);
  assert.ok(buyLiquidGlass.data.user.ownedCosmetics.includes("card-liquid-glass"));

  const equipLiquidGlass = await invokeJson(server, "/api/profile/cosmetic", {
    method: "PUT",
    cookies: loggedIn.cookies,
    body: { category: "card", itemId: "card-liquid-glass" },
  });
  assert.equal(equipLiquidGlass.status, 200);
  assert.equal(equipLiquidGlass.data.user.equippedCosmetics.card, "card-liquid-glass");

  const buySound = await invokeJson(server, "/api/shop/purchase", {
    method: "POST",
    cookies: loggedIn.cookies,
    body: { itemId: "sound-chime", price: 0 },
  });
  assert.equal(buySound.status, 200);
  assert.equal(buySound.data.user.stats.rubies, 5300);
  assert.ok(buySound.data.user.ownedCosmetics.includes("sound-chime"));

  const equipWrongCategory = await invokeJson(server, "/api/profile/cosmetic", {
    method: "PUT",
    cookies: loggedIn.cookies,
    body: { category: "background", itemId: "sound-chime" },
  });
  assert.equal(equipWrongCategory.status, 400);

  const equipSound = await invokeJson(server, "/api/profile/cosmetic", {
    method: "PUT",
    cookies: loggedIn.cookies,
    body: { category: "sound", itemId: "sound-chime" },
  });
  assert.equal(equipSound.status, 200);
  assert.equal(equipSound.data.user.equippedCosmetics.sound, "sound-chime");

  const buyOppEffect = await invokeJson(server, "/api/shop/purchase", {
    method: "POST",
    cookies: loggedIn.cookies,
    body: { itemId: "opp-shockwave" },
  });
  assert.equal(buyOppEffect.status, 200);
  assert.equal(buyOppEffect.data.user.stats.rubies, 3300);

  const equipOppEffect = await invokeJson(server, "/api/profile/cosmetic", {
    method: "PUT",
    cookies: loggedIn.cookies,
    body: { category: "opponentEffect", itemId: "opp-shockwave" },
  });
  assert.equal(equipOppEffect.status, 200);
  assert.equal(equipOppEffect.data.user.equippedCosmetics.opponentEffect, "opp-shockwave");

  // Achievement badge cannot be bought with Rubies (returns 400).
  const buyAchievement = await invokeJson(server, "/api/shop/purchase", {
    method: "POST",
    cookies: loggedIn.cookies,
    body: { itemId: "badge-first-win" },
  });
  assert.equal(buyAchievement.status, 400);

  // Shop badge can be bought and displayed via /api/profile/badges (alongside Collector achievement).
  const buyBadge = await invokeJson(server, "/api/shop/purchase", {
    method: "POST",
    cookies: loggedIn.cookies,
    body: { itemId: "badge-ruby" },
  });
  assert.equal(buyBadge.status, 200);
  assert.equal(buyBadge.data.user.stats.rubies, 2100);
  assert.ok(buyBadge.data.user.earnedAchievements.includes("badge-collector"));

  const setBadges = await invokeJson(server, "/api/profile/badges", {
    method: "PUT",
    cookies: loggedIn.cookies,
    body: { badges: ["badge-ruby", "badge-collector"] },
  });
  assert.equal(setBadges.status, 200);
  assert.deepEqual(setBadges.data.user.equippedBadges, ["badge-ruby", "badge-collector"]);

  // Public profile exposes equipped badges.
  const profileWithBadges = await invokeJson(server, "/api/profiles/ShopTester");
  assert.equal(profileWithBadges.status, 200);
  assert.deepEqual(profileWithBadges.data.user.equippedBadges, ["badge-ruby", "badge-collector"]);
});

test("leaderboard admins can manage players and adjust Rubies for admin accounts", async t => {
  const { server, accountsFile } = createIsolatedServer(t, {
    adminEmails: "Admin@Example.com,peer-admin@example.com",
  });
  const admin = await invokeJson(server, "/api/register", {
    method: "POST",
    body: { username: "AdminMod", email: "admin@example.com", password: "admin-password" },
  });
  const peerAdmin = await invokeJson(server, "/api/register", {
    method: "POST",
    body: { username: "AdminPeer", email: "peer-admin@example.com", password: "peer-admin-password" },
  });
  const target = await invokeJson(server, "/api/register", {
    method: "POST",
    body: { username: "RankedTarget", email: "player@example.com", password: "target-password" },
  });
  assert.equal(admin.status, 200);
  assert.equal(peerAdmin.status, 200);
  assert.equal(target.status, 200);

  const db = JSON.parse(fs.readFileSync(accountsFile, "utf8"));
  Object.assign(db.users[peerAdmin.data.user.id].stats, { rankedGames: 1, rankedWins: 1, rating: 1100 });
  Object.assign(db.users[target.data.user.id].stats, { rankedGames: 1, rankedWins: 1, rating: 1200 });
  fs.writeFileSync(accountsFile, JSON.stringify(db, null, 2));

  const publicLeaderboard = await invokeJson(server, "/api/leaderboard");
  assert.equal(publicLeaderboard.data.isAdmin, false);
  assert.equal("banned" in publicLeaderboard.data.players[0], false);

  const deniedAnonymous = await invokeJson(server, "/api/admin/leaderboard-ban", {
    method: "POST",
    body: { username: "RankedTarget", banned: true },
  });
  assert.equal(deniedAnonymous.status, 403);
  const deniedPlayer = await invokeJson(server, "/api/admin/leaderboard-ban", {
    method: "POST",
    cookies: target.cookies,
    body: { username: "RankedTarget", banned: true },
  });
  assert.equal(deniedPlayer.status, 403);

  const adminLeaderboard = await invokeJson(server, "/api/leaderboard", { cookies: admin.cookies });
  assert.equal(adminLeaderboard.data.isAdmin, true);
  assert.equal(adminLeaderboard.data.players[0].banned, false);
  assert.equal(
    adminLeaderboard.data.players.find(player => player.username === "AdminPeer").isAdminPlayer,
    true,
  );

  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const address = server.address();
  const socket = new WebSocket(`ws://127.0.0.1:${address.port}`, {
    headers: {
      Cookie: Object.entries(target.cookies).map(([key, value]) => `${key}=${value}`).join("; "),
    },
  });
  await new Promise((resolve, reject) => {
    socket.once("open", resolve);
    socket.once("error", reject);
  });
  const activeSocketClosed = new Promise((resolve, reject) => {
    socket.once("close", (code, reason) => resolve({ code, reason: reason.toString() }));
    socket.once("error", reject);
  });

  const ban = await invokeJson(server, "/api/admin/leaderboard-ban", {
    method: "POST",
    cookies: admin.cookies,
    body: { username: "RankedTarget", banned: true },
  });
  assert.equal(ban.status, 200);
  assert.equal(ban.data.banned, true);
  assert.deepEqual(await activeSocketClosed, {
    code: 1008,
    reason: "This account has been banned.",
  });
  assert.equal(JSON.parse(fs.readFileSync(accountsFile, "utf8")).users[target.data.user.id].banned, true);

  const deniedReconnect = await new Promise((resolve, reject) => {
    const reconnect = new WebSocket(`ws://127.0.0.1:${address.port}`, {
      headers: {
        Cookie: Object.entries(target.cookies).map(([key, value]) => `${key}=${value}`).join("; "),
      },
    });
    const messages = [];
    reconnect.on("message", raw => messages.push(JSON.parse(raw)));
    reconnect.once("close", (code, reason) => resolve({ code, reason: reason.toString(), messages }));
    reconnect.once("error", reject);
  });
  assert.equal(deniedReconnect.code, 1008);
  assert.ok(deniedReconnect.messages.some(message => message.message === "This account is banned from playing."));

  const deniedAdminBan = await invokeJson(server, "/api/admin/leaderboard-ban", {
    method: "POST",
    cookies: admin.cookies,
    body: { username: "AdminMod", banned: true },
  });
  assert.equal(deniedAdminBan.status, 403);

  const unban = await invokeJson(server, "/api/admin/leaderboard-ban", {
    method: "POST",
    cookies: admin.cookies,
    body: { username: "RankedTarget", banned: false },
  });
  assert.equal(unban.status, 200);
  assert.equal(unban.data.banned, false);
  const unbannedLeaderboard = await invokeJson(server, "/api/leaderboard", { cookies: admin.cookies });
  assert.equal(unbannedLeaderboard.data.players[0].banned, false);

  const adjustRubies = (operation, amount, cookies = admin.cookies) =>
    invokeJson(server, "/api/admin/leaderboard-rubies", {
      method: "POST",
      cookies,
      body: { username: "RankedTarget", operation, amount },
    });
  assert.equal((await adjustRubies("add", 80)).data.balance, 80);
  assert.equal((await adjustRubies("remove", 30)).data.balance, 50);
  assert.equal((await adjustRubies("remove", 51)).status, 400);
  assert.equal((await adjustRubies("add", 1.5)).status, 400);
  assert.equal((await adjustRubies("add", 25, target.cookies)).status, 403);
  assert.equal((await adjustRubies("add", 25, {})).status, 403);
  assert.equal((await adjustRubies("add", 25, admin.cookies)).status, 200);
  assert.equal(JSON.parse(fs.readFileSync(accountsFile, "utf8")).users[target.data.user.id].stats.rubies, 75);

  const adminRubyAddition = await invokeJson(server, "/api/admin/leaderboard-rubies", {
    method: "POST",
    cookies: admin.cookies,
    body: { username: "AdminPeer", operation: "add", amount: 10 },
  });
  assert.equal(adminRubyAddition.status, 200);
  assert.equal(adminRubyAddition.data.balance, 10);
  assert.equal(
    JSON.parse(fs.readFileSync(accountsFile, "utf8")).users[peerAdmin.data.user.id].stats.rubies,
    10,
  );

  const adminRubyRemoval = await invokeJson(server, "/api/admin/leaderboard-rubies", {
    method: "POST",
    cookies: admin.cookies,
    body: { username: "AdminPeer", operation: "remove", amount: 4 },
  });
  assert.equal(adminRubyRemoval.status, 200);
  assert.equal(adminRubyRemoval.data.balance, 6);
  assert.equal(
    JSON.parse(fs.readFileSync(accountsFile, "utf8")).users[peerAdmin.data.user.id].stats.rubies,
    6,
  );
});

test("/api/me exposes topicPerformance and /api/runs/:runId returns safe challenge run metadata", async t => {
  const { server, accountsFile } = createIsolatedServer(t);
  const guestMe = await invokeJson(server, "/api/me");
  assert.equal(guestMe.status, 200);
  assert.equal(Array.isArray(guestMe.data.user.topicPerformance), true);
  assert.ok(guestMe.data.user.topicPerformance.some(topic => topic.id === "K-motion"));

  const guestId = guestMe.data.user.id;
  const db = JSON.parse(fs.readFileSync(accountsFile, "utf8"));
  db.users[guestId].history = [{
    runId: "seedRun99",
    playedAt: "2026-11-30T12:00:00.000Z",
    mode: "practice",
    unitKey: "K",
    questions: Array.from({ length: 5 }, (_, index) => ({
      t: "m",
      topic: "K-motion",
      prompt: `Question ${index + 1}`,
      choices: ["A", "B"],
      difficulty: "e",
      correctAnswer: 1,
      playerAnswer: index < 4 ? 1 : 0,
      responseTimeMs: 4_000,
    })),
  }];
  fs.writeFileSync(accountsFile, JSON.stringify(db, null, 2));

  const missingRun = await invokeJson(server, "/api/runs/doesNotExist");
  assert.equal(missingRun.status, 404);

  const runRes = await invokeJson(server, "/api/runs/seedRun99");
  assert.equal(runRes.status, 200);
  assert.equal(runRes.data.run.runId, "seedRun99");
  assert.equal(runRes.data.run.score, 4);
  assert.equal(runRes.data.run.total, 5);
  assert.equal(runRes.data.run.totalTimeMs, 20000);
  assert.equal(runRes.data.run.questions, undefined);

  const unauthShare = await invokeJson(server, "/api/replays/share", {
    method: "POST",
    body: { historyIndex: 0 },
  });
  assert.equal(unauthShare.status, 401);

  const shareRes = await invokeJson(server, "/api/replays/share", {
    method: "POST",
    cookies: guestMe.cookies,
    body: { historyIndex: 0 },
  });
  assert.equal(shareRes.status, 200);
  assert.match(shareRes.data.watchId, /^[A-Za-z0-9_-]{8,32}$/);
  assert.equal(shareRes.data.url, `/replay/${shareRes.data.watchId}`);

  const shareAgain = await invokeJson(server, "/api/replays/share", {
    method: "POST",
    cookies: guestMe.cookies,
    body: { runId: "seedRun99" },
  });
  assert.equal(shareAgain.status, 200);
  assert.equal(shareAgain.data.watchId, shareRes.data.watchId);

  const missingReplay = await invokeJson(server, "/api/replays/doesNotExist");
  assert.equal(missingReplay.status, 404);

  const replayRes = await invokeJson(server, `/api/replays/${shareRes.data.watchId}`);
  assert.equal(replayRes.status, 200);
  assert.equal(replayRes.data.replay.watchId, shareRes.data.watchId);
  assert.equal(replayRes.data.replay.questions.length, 5);
  assert.equal(replayRes.data.replay.questions[0].durationMs, 30000);

  const blockedViewer = await invokeJson(server, "/api/me");
  assert.equal(blockedViewer.status, 200);
  const blockRes = await invokeJson(server, "/api/blocks", {
    method: "POST",
    cookies: guestMe.cookies,
    body: { username: blockedViewer.data.user.username, blocked: true },
  });
  assert.equal(blockRes.status, 200);
  const hiddenFromBlocked = await invokeJson(server, `/api/replays/${shareRes.data.watchId}`, {
    cookies: blockedViewer.cookies,
  });
  assert.equal(hiddenFromBlocked.status, 404);

  const publicProfile = await invokeJson(server, `/api/profiles/${encodeURIComponent(guestMe.data.user.username)}`);
  assert.equal(publicProfile.status, 200);
  assert.equal(publicProfile.data.user.history[0].watchId, undefined);
  assert.equal(publicProfile.data.user.history[0].questions, undefined);

  // Confirm /api/runs/:runId still omits questions even after a replay is shared
  const runAfterShare = await invokeJson(server, "/api/runs/seedRun99");
  assert.equal(runAfterShare.status, 200);
  assert.equal(runAfterShare.data.run.questions, undefined);

  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const address = server.address();
  const pageRes = await fetch(`http://127.0.0.1:${address.port}/replay/${shareRes.data.watchId}`);
  assert.equal(pageRes.status, 200);
  assert.match(await pageRes.text(), /\/replay\.bundle\.js/);
});

test("players can report and block profiles, and admins can review reports", async t => {
  const { server, accountsFile } = createIsolatedServer(t, {
    adminEmails: "admin@example.com",
  });
  const admin = await invokeJson(server, "/api/register", {
    method: "POST",
    body: { username: "SafetyAdmin", email: "admin@example.com", password: "admin-password" },
  });
  const target = await invokeJson(server, "/api/register", {
    method: "POST",
    body: { username: "SafetyTarget", password: "target-password" },
  });
  assert.equal(admin.status, 200);
  assert.equal(target.status, 200);

  const anonymousReport = await invokeJson(server, "/api/reports", {
    method: "POST",
    body: { username: "SafetyTarget", reason: "harassment" },
  });
  assert.equal(anonymousReport.status, 401);

  const report = await invokeJson(server, "/api/reports", {
    method: "POST",
    cookies: admin.cookies,
    body: {
      username: "SafetyTarget",
      reason: "harassment",
      details: "Repeated rude\u0000 messages.",
    },
  });
  assert.equal(report.status, 201);
  const stored = JSON.parse(fs.readFileSync(accountsFile, "utf8"));
  assert.equal(stored.reports[0].details, "Repeated rude messages.");
  assert.equal(stored.reports[0].reporterId, admin.data.user.id);
  assert.equal(stored.reports[0].targetId, target.data.user.id);

  const forbiddenQueue = await invokeJson(server, "/api/admin/reports");
  assert.equal(forbiddenQueue.status, 403);
  const adminQueue = await invokeJson(server, "/api/admin/reports", { cookies: admin.cookies });
  assert.equal(adminQueue.status, 200);
  assert.equal(adminQueue.data.reports[0].targetUsername, "SafetyTarget");
  const resolved = await invokeJson(server, `/api/admin/reports/${report.data.id}`, {
    method: "POST",
    cookies: admin.cookies,
    body: { status: "resolved" },
  });
  assert.equal(resolved.status, 200);
  assert.equal(resolved.data.status, "resolved");

  const block = await invokeJson(server, "/api/blocks", {
    method: "POST",
    cookies: admin.cookies,
    body: { username: "SafetyTarget", blocked: true },
  });
  assert.equal(block.status, 200);
  assert.equal(block.data.blocked, true);
  const blockList = await invokeJson(server, "/api/blocks", { cookies: admin.cookies });
  assert.deepEqual(blockList.data.players, [{ username: "SafetyTarget" }]);
  const players = await invokeJson(server, "/api/players?search=SafetyTarget", {
    cookies: admin.cookies,
  });
  assert.equal(players.data.players[0].blockedByMe, true);
  assert.equal(players.data.players[0].canGhost, false);
  const blockedProfile = await invokeJson(server, "/api/profiles/SafetyAdmin", {
    cookies: target.cookies,
  });
  assert.equal(blockedProfile.status, 404);

  const unblocked = await invokeJson(server, "/api/blocks", {
    method: "POST",
    cookies: admin.cookies,
    body: { username: "SafetyTarget", blocked: false },
  });
  assert.equal(unblocked.status, 200);
  assert.equal(unblocked.data.blocked, false);
  const clearedBlockList = await invokeJson(server, "/api/blocks", { cookies: admin.cookies });
  assert.deepEqual(clearedBlockList.data.players, []);
});

test("report submissions are rate limited and guest data can be deleted", async t => {
  const { server } = createIsolatedServer(t);
  const reporter = await invokeJson(server, "/api/register", {
    method: "POST",
    body: { username: "RateReporter", password: "reporter-password" },
  });
  await invokeJson(server, "/api/register", {
    method: "POST",
    body: { username: "RateTarget", password: "target-password" },
  });
  for (let attempt = 0; attempt < 5; attempt++) {
    const response = await invokeJson(server, "/api/reports", {
      method: "POST",
      cookies: reporter.cookies,
      body: { username: "RateTarget", reason: "other" },
    });
    assert.equal(response.status, 201);
  }
  const limited = await invokeJson(server, "/api/reports", {
    method: "POST",
    cookies: reporter.cookies,
    body: { username: "RateTarget", reason: "other" },
  });
  assert.equal(limited.status, 429);

  const guest = await invokeJson(server, "/api/me");
  const deletion = await invokeJson(server, "/api/account", {
    method: "DELETE",
    cookies: guest.cookies,
  });
  assert.equal(deletion.status, 200);
  assert.equal(deletion.cookies.study1v1_guest, undefined);
});

test("blocked players cannot enter matchmaking with each other", async t => {
  const { server } = createIsolatedServer(t);
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const sockets = [];
  t.after(async () => {
    await Promise.all(sockets.map(closeWebSocket));
    await new Promise(resolve => server.close(resolve));
  });
  const firstProfile = await invokeJson(server, "/api/me");
  const secondProfile = await invokeJson(server, "/api/me");
  const blocked = await invokeJson(server, "/api/blocks", {
    method: "POST",
    cookies: firstProfile.cookies,
    body: { username: secondProfile.data.user.username, blocked: true },
  });
  assert.equal(blocked.status, 200);

  const address = server.address();
  const connectGuest = async cookies => {
    const cookieHeader = Object.entries(cookies).map(([name, value]) => `${name}=${value}`).join("; ");
    const socket = new WebSocket(`ws://127.0.0.1:${address.port}`, {
      headers: { Cookie: cookieHeader },
    });
    sockets.push(socket);
    await waitForWebSocketMessage(socket, "hello");
    return socket;
  };
  const first = await connectGuest(firstProfile.cookies);
  const second = await connectGuest(secondProfile.cookies);
  const observed = [];
  for (const socket of [first, second]) {
    socket.on("message", raw => observed.push(JSON.parse(raw).type));
  }

  const firstQueued = waitForWebSocketMessage(first, "queued");
  first.send(JSON.stringify({ type: "queue", units: "F", mode: "casual" }));
  await firstQueued;
  const secondQueued = waitForWebSocketMessage(second, "queued");
  second.send(JSON.stringify({ type: "queue", units: "F", mode: "casual" }));
  await secondQueued;
  await new Promise(resolve => setTimeout(resolve, 50));
  assert.equal(observed.includes("matchup"), false);
});

test("privacy page is served and the public config exposes the configured contact address", async t => {
  const { server } = createIsolatedServer(t);
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const address = server.address();
  const response = await fetch(`http://127.0.0.1:${address.port}/privacy`);
  assert.equal(response.status, 200);
  assert.match(await response.text(), /Privacy and account deletion/);

  const config = await invokeJson(server, "/api/config");
  assert.equal(config.status, 200);
  assert.equal(config.data.authEnabled, false);
  assert.equal(config.data.supportEmail, "matthew.lit12@gmail.com");
});

test("privacy contact can be overridden with SUPPORT_EMAIL", async t => {
  const { server } = createIsolatedServer(t, { supportEmail: "privacy@example.com" });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));

  const config = await invokeJson(server, "/api/config");
  assert.equal(config.status, 200);
  assert.equal(config.data.supportEmail, "privacy@example.com");
});
