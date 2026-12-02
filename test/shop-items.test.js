"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const {
  COSMETIC_CATEGORIES,
  MAX_EQUIPPED_BADGES,
  PROFILE_BADGES,
  PROFILE_FRAMES,
  SHOP_ITEMS,
  equipCosmetic,
  equipProfileFrame,
  getCosmeticsState,
  getProfileFrame,
  getProfileFrameState,
  purchaseCosmetic,
  purchaseProfileFrame,
  setEquippedBadges,
} = require("../shop-items");

test("catalog defines the expected profile frames and prices", () => {
  assert.deepEqual(
    PROFILE_FRAMES.map(frame => ({ id: frame.id, name: frame.name, price: frame.price })),
    [
      { id: "mint", name: "Mint Orbit", price: 1000 },
      { id: "solar", name: "Solar Crown", price: 2500 },
      { id: "prismatic", name: "Prismatic", price: 5000 },
    ],
  );
  assert.equal(getProfileFrame("mint")?.price, 1000);
  assert.equal(getProfileFrame("unknown"), null);
});

test("purchasing a profile frame deducts exact catalog rubies and does not charge twice", () => {
  const user = { stats: { games: 3, rubies: 1500 }, ownedFrames: [], equippedFrame: null };

  assert.deepEqual(purchaseProfileFrame(user, "mint"), { status: "purchased", balance: 500 });
  assert.deepEqual(user.stats, { games: 3, rubies: 500 });
  assert.deepEqual(user.ownedFrames, ["mint"]);
  assert.equal(user.equippedFrame, null);

  assert.deepEqual(purchaseProfileFrame(user, "mint"), { status: "already-owned" });
  assert.equal(user.stats.rubies, 500);
  assert.deepEqual(user.ownedFrames, ["mint"]);
});

test("purchasing at exact balance succeeds and preserves existing equipped frame", () => {
  const user = { stats: { rubies: 5000 }, ownedFrames: ["mint"], equippedFrame: "mint" };

  assert.deepEqual(purchaseProfileFrame(user, "prismatic"), { status: "purchased", balance: 0 });
  assert.equal(user.stats.rubies, 0);
  assert.deepEqual(user.ownedFrames, ["mint", "prismatic"]);
  assert.equal(user.equippedFrame, "mint");
});

test("insufficient rubies and unknown frames do not mutate the account", () => {
  const user = { stats: { rubies: 999 }, ownedFrames: [] };

  assert.deepEqual(purchaseProfileFrame(user, "mint"), { status: "insufficient-rubies" });
  assert.deepEqual(purchaseProfileFrame(user, "solar"), { status: "insufficient-rubies" });
  assert.deepEqual(purchaseProfileFrame(user, "not-a-frame"), { status: "unknown-item" });
  assert.deepEqual(purchaseProfileFrame(user, null), { status: "unknown-item" });
  assert.deepEqual(user, { stats: { rubies: 999 }, ownedFrames: [] });

  const brokenBalanceUser = { stats: { rubies: -50 }, ownedFrames: [] };
  assert.deepEqual(purchaseProfileFrame(brokenBalanceUser, "mint"), { status: "insufficient-rubies" });
  assert.deepEqual(brokenBalanceUser, { stats: { rubies: -50 }, ownedFrames: [] });
});

test("only owned frames can be equipped, switched, or unequipped and invalid saved frames are ignored", () => {
  const user = { stats: { rubies: 0 }, ownedFrames: ["mint", "bogus", "mint"], equippedFrame: "missing" };

  assert.deepEqual(getProfileFrameState(user), { ownedFrames: ["mint"], equippedFrame: null });
  assert.deepEqual(equipProfileFrame(user, "solar"), { status: "not-owned" });
  assert.equal(user.equippedFrame, "missing");

  assert.deepEqual(equipProfileFrame(user, "mint"), { status: "equipped", equippedFrame: "mint" });
  assert.equal(user.equippedFrame, "mint");

  assert.deepEqual(equipProfileFrame(user, "solar"), { status: "not-owned" });
  assert.deepEqual(equipProfileFrame(user, "not-a-frame"), { status: "unknown-item" });
  assert.equal(user.equippedFrame, "mint");

  assert.deepEqual(equipProfileFrame(user, null), { status: "equipped", equippedFrame: null });
  assert.equal(user.equippedFrame, null);
});

test("all cosmetic categories support server-authoritative purchase and category-validated equip", () => {
  assert.deepEqual(
    COSMETIC_CATEGORIES.map(c => c.id),
    ["frame", "badge", "banner", "sound", "questionEffect", "opponentEffect", "background", "card", "winAnimation", "defeatTaunt", "emote"],
  );
  assert.equal(SHOP_ITEMS.length, 60);
  assert.equal(PROFILE_BADGES.length, 10);
  assert.equal(MAX_EQUIPPED_BADGES, 3);
  const soundIds = SHOP_ITEMS.filter(item => item.category === "sound").map(item => item.id);
  assert.deepEqual(soundIds, [
    "sound-chime",
    "sound-arcade",
    "sound-laser",
    "sound-piano",
    "sound-marimba",
    "sound-bell",
    "sound-bass",
    "sound-cosmic",
  ]);

  const user = { stats: { rubies: 20000 }, ownedFrames: [], ownedCosmetics: [] };
  assert.equal(purchaseCosmetic(user, "banner-circuit").status, "purchased");
  assert.equal(user.stats.rubies, 18200);
  assert.equal(purchaseCosmetic(user, "sound-chime").status, "purchased");
  assert.equal(user.stats.rubies, 16700);
  assert.equal(purchaseCosmetic(user, "opp-lightning").status, "purchased");
  assert.equal(user.stats.rubies, 13500);
  assert.equal(purchaseCosmetic(user, "bg-aurora").status, "purchased");
  assert.equal(user.stats.rubies, 11500);
  assert.equal(purchaseCosmetic(user, "win-confetti").status, "purchased");
  assert.equal(user.stats.rubies, 9500);
  assert.equal(purchaseCosmetic(user, "defeat-chalk").status, "purchased");
  assert.equal(user.stats.rubies, 7500);
  assert.equal(purchaseCosmetic(user, "emote-skull").status, "purchased");
  assert.equal(user.stats.rubies, 4000);
  assert.equal(purchaseCosmetic(user, "card-liquid-glass").status, "purchased");
  assert.equal(user.stats.rubies, 800);

  // Category mismatch is rejected.
  assert.deepEqual(equipCosmetic(user, "background", "sound-chime"), { status: "unknown-item" });
  assert.deepEqual(equipCosmetic(user, "invalid-cat", "sound-chime"), { status: "unknown-category" });

  // Valid equips work independently per category.
  assert.equal(equipCosmetic(user, "banner", "banner-circuit").status, "equipped");
  assert.equal(equipCosmetic(user, "sound", "sound-chime").status, "equipped");
  assert.equal(equipCosmetic(user, "opponentEffect", "opp-lightning").status, "equipped");
  assert.equal(equipCosmetic(user, "background", "bg-aurora").status, "equipped");
  assert.equal(equipCosmetic(user, "winAnimation", "win-confetti").status, "equipped");
  assert.equal(equipCosmetic(user, "defeatTaunt", "defeat-chalk").status, "equipped");
  assert.equal(equipCosmetic(user, "emote", "emote-skull").status, "equipped");
  assert.equal(equipCosmetic(user, "card", "card-liquid-glass").status, "equipped");
  assert.deepEqual(getCosmeticsState(user).equipped, {
    frame: null,
    banner: "banner-circuit",
    sound: "sound-chime",
    questionEffect: null,
    opponentEffect: "opp-lightning",
    background: "bg-aurora",
    card: "card-liquid-glass",
    winAnimation: "win-confetti",
    defeatTaunt: "defeat-chalk",
    emote: "emote-skull",
  });

  // Unequipping one category leaves others intact.
  assert.equal(equipCosmetic(user, "sound", null).status, "equipped");
  assert.equal(getCosmeticsState(user).equipped.sound, null);
  assert.equal(getCosmeticsState(user).equipped.background, "bg-aurora");
});

test("profile badges support Ruby purchases, automatic achievements, and max-3 display limit", () => {
  const user = {
    stats: { games: 10, wins: 1, rankedGames: 2, rating: 1120, rubies: 6000 },
    ownedFrames: [],
    ownedCosmetics: [],
    equippedBadges: [],
  };

  // Achievements unlock automatically from stats and cannot be bought with Rubies.
  assert.deepEqual(purchaseCosmetic(user, "badge-first-win"), { status: "achievement-only" });
  const initial = getCosmeticsState(user);
  assert.deepEqual(initial.earnedAchievements, ["badge-first-win", "badge-veteran", "badge-ranked-ace"]);

  // Cannot equip an unowned shop badge.
  assert.deepEqual(setEquippedBadges(user, ["badge-ruby"]), { status: "not-owned" });

  // Buy Ruby Patron badge and equip up to 3 badges (mix of shop + achievement).
  assert.equal(purchaseCosmetic(user, "badge-ruby").status, "purchased");
  assert.equal(user.stats.rubies, 4800);

  assert.deepEqual(
    setEquippedBadges(user, ["badge-ruby", "badge-first-win", "badge-ranked-ace"]),
    { status: "equipped", equippedBadges: ["badge-ruby", "badge-first-win", "badge-ranked-ace"] },
  );

  // Exceeding max 3 badges is rejected.
  assert.deepEqual(
    setEquippedBadges(user, ["badge-ruby", "badge-first-win", "badge-ranked-ace", "badge-veteran"]),
    { status: "too-many-badges" },
  );
  assert.deepEqual(user.equippedBadges, ["badge-ruby", "badge-first-win", "badge-ranked-ace"]);
});

test("new toxic cosmetics can be purchased and equipped in their respective categories", () => {
  const user = { stats: { rubies: 20000 }, ownedFrames: [], ownedCosmetics: [], equippedBadges: [] };

  assert.equal(purchaseCosmetic(user, "emote-clown").status, "purchased");
  assert.equal(purchaseCosmetic(user, "defeat-ratio").status, "purchased");
  assert.equal(purchaseCosmetic(user, "opp-toxic").status, "purchased");
  assert.equal(purchaseCosmetic(user, "badge-toxic").status, "purchased");

  assert.equal(equipCosmetic(user, "emote", "emote-clown").status, "equipped");
  assert.equal(equipCosmetic(user, "defeatTaunt", "defeat-ratio").status, "equipped");
  assert.equal(equipCosmetic(user, "opponentEffect", "opp-toxic").status, "equipped");
  assert.equal(setEquippedBadges(user, ["badge-toxic"]).status, "equipped");

  const state = getCosmeticsState(user);
  assert.equal(state.equipped.emote, "emote-clown");
  assert.equal(state.equipped.defeatTaunt, "defeat-ratio");
  assert.equal(state.equipped.opponentEffect, "opp-toxic");
  assert.deepEqual(state.equippedBadges, ["badge-toxic"]);
});
