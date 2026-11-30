"use strict";

const {
  COSMETIC_CATEGORIES,
  PROFILE_FRAMES,
  SHOP_ITEMS,
  getCosmeticsState,
} = require("./shop-items");

const CASUAL_STATS = ["games", "wins", "losses", "draws", "rubies"];
const VALID_ITEM_IDS = new Set(SHOP_ITEMS.map(item => item.id));
const VALID_FRAME_IDS = new Set(PROFILE_FRAMES.map(frame => frame.id));

function findGuestAccountBySessionHash(db, sessionHash) {
  if (!sessionHash) return null;
  return Object.values(db.users || {}).find(user =>
    user?.isGuest && user.guestSessionHash === sessionHash) || null;
}

function mergeGuestAccountData(account, guest) {
  const stats = { ...(account.stats || {}) };
  for (const key of CASUAL_STATS) {
    stats[key] = (Number(stats[key]) || 0) + (Number(guest.stats?.[key]) || 0);
  }
  const history = [
    ...(Array.isArray(account.history) ? account.history : []),
    ...(Array.isArray(guest.history) ? guest.history : []),
  ].sort((a, b) => Date.parse(b.playedAt) - Date.parse(a.playedAt));

  const accountCosmetics = getCosmeticsState(account);
  const guestCosmetics = getCosmeticsState(guest);
  const ownedCosmetics = [...new Set([
    ...(Array.isArray(account.ownedCosmetics) ? account.ownedCosmetics : []),
    ...(Array.isArray(account.ownedFrames) ? account.ownedFrames : []),
    ...(Array.isArray(guest.ownedCosmetics) ? guest.ownedCosmetics : []),
    ...(Array.isArray(guest.ownedFrames) ? guest.ownedFrames : []),
  ])].filter(itemId => VALID_ITEM_IDS.has(itemId));

  const ownedFrames = ownedCosmetics.filter(itemId => VALID_FRAME_IDS.has(itemId));
  const equippedCosmetics = {};
  for (const category of COSMETIC_CATEGORIES) {
    const accountEquipped = accountCosmetics.equipped[category.id];
    const guestEquipped = guestCosmetics.equipped[category.id];
    equippedCosmetics[category.id] = accountEquipped && ownedCosmetics.includes(accountEquipped)
      ? accountEquipped
      : guestEquipped && ownedCosmetics.includes(guestEquipped)
        ? guestEquipped
        : null;
  }
  const equippedFrame = equippedCosmetics.frame;

  return {
    ...account,
    stats,
    history,
    ownedFrames,
    equippedFrame,
    ownedCosmetics,
    equippedCosmetics,
  };
}

module.exports = { findGuestAccountBySessionHash, mergeGuestAccountData };
