"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const {
  COSMETIC_CATEGORIES,
  PROFILE_FRAMES,
  SHOP_ITEMS,
  equipCosmetic,
  equipProfileFrame,
  getCosmeticsState,
  getProfileFrame,
  getProfileFrameState,
  purchaseCosmetic,
  purchaseProfileFrame,
} = require("../shop-items");

test("catalog defines the expected profile frames and prices", () => {
  assert.deepEqual(
    PROFILE_FRAMES.map(frame => ({ id: frame.id, name: frame.name, price: frame.price })),
    [
      { id: "mint", name: "Mint Orbit", price: 100 },
      { id: "solar", name: "Solar Crown", price: 250 },
      { id: "prismatic", name: "Prismatic", price: 500 },
    ],
  );
  assert.equal(getProfileFrame("mint")?.price, 100);
  assert.equal(getProfileFrame("unknown"), null);
});

test("purchasing a profile frame deducts exact catalog rubies and does not charge twice", () => {
  const user = { stats: { games: 3, rubies: 150 }, ownedFrames: [], equippedFrame: null };

  assert.deepEqual(purchaseProfileFrame(user, "mint"), { status: "purchased", balance: 50 });
  assert.deepEqual(user.stats, { games: 3, rubies: 50 });
  assert.deepEqual(user.ownedFrames, ["mint"]);
  assert.equal(user.equippedFrame, null);

  assert.deepEqual(purchaseProfileFrame(user, "mint"), { status: "already-owned" });
  assert.equal(user.stats.rubies, 50);
  assert.deepEqual(user.ownedFrames, ["mint"]);
});

test("purchasing at exact balance succeeds and preserves existing equipped frame", () => {
  const user = { stats: { rubies: 500 }, ownedFrames: ["mint"], equippedFrame: "mint" };

  assert.deepEqual(purchaseProfileFrame(user, "prismatic"), { status: "purchased", balance: 0 });
  assert.equal(user.stats.rubies, 0);
  assert.deepEqual(user.ownedFrames, ["mint", "prismatic"]);
  assert.equal(user.equippedFrame, "mint");
});

test("insufficient rubies and unknown frames do not mutate the account", () => {
  const user = { stats: { rubies: 99 }, ownedFrames: [] };

  assert.deepEqual(purchaseProfileFrame(user, "mint"), { status: "insufficient-rubies" });
  assert.deepEqual(purchaseProfileFrame(user, "solar"), { status: "insufficient-rubies" });
  assert.deepEqual(purchaseProfileFrame(user, "not-a-frame"), { status: "unknown-item" });
  assert.deepEqual(purchaseProfileFrame(user, null), { status: "unknown-item" });
  assert.deepEqual(user, { stats: { rubies: 99 }, ownedFrames: [] });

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
    ["frame", "sound", "questionEffect", "background", "card", "winAnimation"],
  );
  assert.equal(SHOP_ITEMS.length, 18);

  const user = { stats: { rubies: 1000 }, ownedFrames: [], ownedCosmetics: [] };
  assert.equal(purchaseCosmetic(user, "sound-chime").status, "purchased");
  assert.equal(user.stats.rubies, 850);
  assert.equal(purchaseCosmetic(user, "bg-aurora").status, "purchased");
  assert.equal(user.stats.rubies, 650);
  assert.equal(purchaseCosmetic(user, "win-confetti").status, "purchased");
  assert.equal(user.stats.rubies, 450);

  // Category mismatch is rejected.
  assert.deepEqual(equipCosmetic(user, "background", "sound-chime"), { status: "unknown-item" });
  assert.deepEqual(equipCosmetic(user, "invalid-cat", "sound-chime"), { status: "unknown-category" });

  // Valid equips work independently per category.
  assert.equal(equipCosmetic(user, "sound", "sound-chime").status, "equipped");
  assert.equal(equipCosmetic(user, "background", "bg-aurora").status, "equipped");
  assert.equal(equipCosmetic(user, "winAnimation", "win-confetti").status, "equipped");
  assert.deepEqual(getCosmeticsState(user).equipped, {
    frame: null,
    sound: "sound-chime",
    questionEffect: null,
    background: "bg-aurora",
    card: null,
    winAnimation: "win-confetti",
  });

  // Unequipping one category leaves others intact.
  assert.equal(equipCosmetic(user, "sound", null).status, "equipped");
  assert.equal(getCosmeticsState(user).equipped.sound, null);
  assert.equal(getCosmeticsState(user).equipped.background, "bg-aurora");
});
