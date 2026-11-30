"use strict";

const COSMETIC_CATEGORIES = Object.freeze([
  Object.freeze({
    id: "frame",
    label: "Profile Frames",
    subtitle: "Custom rings around your avatar across matches, profiles, and leaderboards.",
  }),
  Object.freeze({
    id: "sound",
    label: "Correct Sounds",
    subtitle: "Custom audio chime when you get a question right — heard by your opponent too.",
  }),
  Object.freeze({
    id: "questionEffect",
    label: "Question Effects",
    subtitle: "Visual flair on the question card when questions appear and answers hit.",
  }),
  Object.freeze({
    id: "background",
    label: "Backgrounds",
    subtitle: "Atmosphere themes that transform the arena behind your matches.",
  }),
  Object.freeze({
    id: "card",
    label: "Card Styles",
    subtitle: "Custom surface finishes and borders for lobby, question, and result cards.",
  }),
  Object.freeze({
    id: "winAnimation",
    label: "Win Animations",
    subtitle: "Victory celebrations that trigger whenever you win a match.",
  }),
]);

const PROFILE_FRAMES = Object.freeze([
  Object.freeze({
    id: "mint",
    category: "frame",
    name: "Mint Orbit",
    description: "A cool green glow for your profile.",
    price: 100,
    className: "avatar-frame--mint",
  }),
  Object.freeze({
    id: "solar",
    category: "frame",
    name: "Solar Crown",
    description: "A bright gold frame that stands out.",
    price: 250,
    className: "avatar-frame--solar",
  }),
  Object.freeze({
    id: "prismatic",
    category: "frame",
    name: "Prismatic",
    description: "A shifting spectrum around your picture.",
    price: 500,
    className: "avatar-frame--prismatic",
  }),
]);

const OTHER_COSMETICS = Object.freeze([
  // Correct-answer sounds (also heard on opponent's side)
  Object.freeze({
    id: "sound-chime",
    category: "sound",
    name: "Crystal Chime",
    description: "A shimmering bell triad when you lock in a right answer.",
    price: 150,
    className: "sound-chime",
  }),
  Object.freeze({
    id: "sound-arcade",
    category: "sound",
    name: "Arcade Up",
    description: "A crisp retro 8-bit level-up arpeggio.",
    price: 220,
    className: "sound-arcade",
  }),
  Object.freeze({
    id: "sound-laser",
    category: "sound",
    name: "Quantum Zap",
    description: "A sleek sci-fi synth sweep with a bright harmonic finish.",
    price: 320,
    className: "sound-laser",
  }),

  // Question effects
  Object.freeze({
    id: "effect-pulse",
    category: "questionEffect",
    name: "Neon Pulse",
    description: "An electric indigo-cyan energy pulse around the question card.",
    price: 180,
    className: "q-effect--pulse",
  }),
  Object.freeze({
    id: "effect-spark",
    category: "questionEffect",
    name: "Gold Sparks",
    description: "A burst of golden sparks every time you answer correctly.",
    price: 280,
    className: "q-effect--spark",
  }),
  Object.freeze({
    id: "effect-warp",
    category: "questionEffect",
    name: "Quantum Warp",
    description: "Kinetic warp reveal with a prismatic flash on question transitions.",
    price: 400,
    className: "q-effect--warp",
  }),

  // Backgrounds
  Object.freeze({
    id: "bg-aurora",
    category: "background",
    name: "Aurora Lab",
    description: "Luminous mint and indigo aurora waves drifting behind the arena.",
    price: 200,
    className: "theme-bg--aurora",
  }),
  Object.freeze({
    id: "bg-blueprint",
    category: "background",
    name: "Blueprint Grid",
    description: "Precision physics graph paper with crisp technical gridlines.",
    price: 300,
    className: "theme-bg--blueprint",
  }),
  Object.freeze({
    id: "bg-cosmos",
    category: "background",
    name: "Deep Cosmos",
    description: "A sleek midnight nebula and starfield backdrop.",
    price: 450,
    className: "theme-bg--cosmos",
  }),

  // Background cards (card styles)
  Object.freeze({
    id: "card-glass",
    category: "card",
    name: "Frosted Glass",
    description: "Translucent frosted cards with a crisp top highlight.",
    price: 180,
    className: "theme-card--glass",
  }),
  Object.freeze({
    id: "card-slate",
    category: "card",
    name: "Carbon Slate",
    description: "Refined slate-rimmed cards with subtle machined depth.",
    price: 280,
    className: "theme-card--slate",
  }),
  Object.freeze({
    id: "card-gilded",
    category: "card",
    name: "Gilded Ivory",
    description: "Warm champagne-gold borders with a subtle luxury accent.",
    price: 380,
    className: "theme-card--gilded",
  }),

  // Win animations
  Object.freeze({
    id: "win-confetti",
    category: "winAnimation",
    name: "Physics Confetti",
    description: "A celebratory burst of colorful confetti when you claim victory.",
    price: 200,
    className: "win-anim--confetti",
  }),
  Object.freeze({
    id: "win-fireworks",
    category: "winAnimation",
    name: "Nova Fireworks",
    description: "Radiant starburst fireworks lighting up your victory screen.",
    price: 350,
    className: "win-anim--fireworks",
  }),
  Object.freeze({
    id: "win-crown",
    category: "winAnimation",
    name: "Champion Crown",
    description: "A rising golden crown with radiant halo rays on victory.",
    price: 500,
    className: "win-anim--crown",
  }),
]);

const SHOP_ITEMS = Object.freeze([...PROFILE_FRAMES, ...OTHER_COSMETICS]);
const CATEGORY_IDS = new Set(COSMETIC_CATEGORIES.map(category => category.id));
const ITEM_BY_ID = new Map(SHOP_ITEMS.map(item => [item.id, item]));

function getCosmeticItem(itemId) {
  return ITEM_BY_ID.get(itemId) || null;
}

function getProfileFrame(frameId) {
  const item = ITEM_BY_ID.get(frameId);
  return item && item.category === "frame" ? item : null;
}

function getCosmeticsState(user) {
  const rawOwned = new Set([
    ...(Array.isArray(user?.ownedFrames) ? user.ownedFrames : []),
    ...(Array.isArray(user?.ownedCosmetics) ? user.ownedCosmetics : []),
  ]);
  const owned = SHOP_ITEMS
    .map(item => item.id)
    .filter(itemId => rawOwned.has(itemId));
  const ownedSet = new Set(owned);

  const equipped = {};
  for (const category of COSMETIC_CATEGORIES) {
    const candidate = category.id === "frame"
      ? (user?.equippedCosmetics?.frame ?? user?.equippedFrame)
      : user?.equippedCosmetics?.[category.id];
    const item = ITEM_BY_ID.get(candidate);
    equipped[category.id] = item && item.category === category.id && ownedSet.has(item.id)
      ? item.id
      : null;
  }

  return { owned, equipped };
}

function getProfileFrameState(user) {
  const { owned, equipped } = getCosmeticsState(user);
  const ownedFrames = PROFILE_FRAMES
    .map(frame => frame.id)
    .filter(frameId => owned.includes(frameId));
  return {
    ownedFrames,
    equippedFrame: equipped.frame,
  };
}

function purchaseCosmetic(user, itemId) {
  const item = getCosmeticItem(itemId);
  if (!item) return { status: "unknown-item" };

  const { owned } = getCosmeticsState(user);
  if (owned.includes(itemId)) return { status: "already-owned" };

  const balance = Number(user?.stats?.rubies);
  const rubies = Number.isSafeInteger(balance) && balance >= 0 ? balance : 0;
  if (rubies < item.price) return { status: "insufficient-rubies" };

  user.stats = { ...user.stats, rubies: rubies - item.price };
  const nextOwned = [...owned, itemId];
  user.ownedCosmetics = nextOwned;
  user.ownedFrames = PROFILE_FRAMES
    .map(frame => frame.id)
    .filter(frameId => nextOwned.includes(frameId));
  return { status: "purchased", balance: user.stats.rubies, item };
}

function equipCosmetic(user, category, itemId) {
  if (!CATEGORY_IDS.has(category)) return { status: "unknown-category" };

  const { owned, equipped } = getCosmeticsState(user);
  if (itemId === null) {
    user.equippedCosmetics = { ...equipped, [category]: null };
    if (category === "frame") user.equippedFrame = null;
    return { status: "equipped", category, itemId: null };
  }

  const item = getCosmeticItem(itemId);
  if (!item || item.category !== category) return { status: "unknown-item" };
  if (!owned.includes(itemId)) return { status: "not-owned" };

  user.equippedCosmetics = { ...equipped, [category]: itemId };
  if (category === "frame") user.equippedFrame = itemId;
  return { status: "equipped", category, itemId };
}

function purchaseProfileFrame(user, frameId) {
  if (!getProfileFrame(frameId)) return { status: "unknown-item" };
  const result = purchaseCosmetic(user, frameId);
  if (result.status !== "purchased") return result;
  return { status: "purchased", balance: result.balance };
}

function equipProfileFrame(user, frameId) {
  const result = equipCosmetic(user, "frame", frameId);
  if (result.status !== "equipped") return result;
  return { status: "equipped", equippedFrame: result.itemId };
}

module.exports = {
  COSMETIC_CATEGORIES,
  PROFILE_FRAMES,
  SHOP_ITEMS,
  equipCosmetic,
  equipProfileFrame,
  getCosmeticItem,
  getCosmeticsState,
  getProfileFrame,
  getProfileFrameState,
  purchaseCosmetic,
  purchaseProfileFrame,
};
