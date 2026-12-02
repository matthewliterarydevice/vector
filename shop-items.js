"use strict";

const MAX_EQUIPPED_BADGES = 3;

const COSMETIC_CATEGORIES = Object.freeze([
  Object.freeze({
    id: "frame",
    label: "Profile Frames",
    subtitle: "Custom rings around your avatar across matches, profiles, and leaderboards.",
  }),
  Object.freeze({
    id: "badge",
    label: "Profile Badges",
    subtitle: "Display up to 3 badges under your profile picture — buy with Rubies or unlock via achievements.",
  }),
  Object.freeze({
    id: "banner",
    label: "Player Banners",
    subtitle: "Decorated player cards shown around your profile during VS, in-match HUD, and score updates.",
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
    id: "opponentEffect",
    label: "Opponent Effects",
    subtitle: "Visual effects that flash on your opponent's screen when you get a question right.",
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
  Object.freeze({
    id: "defeatTaunt",
    label: "Defeat Screens",
    subtitle: "Custom effects shown on your opponent's Defeat screen when you beat them.",
  }),
  Object.freeze({
    id: "emote",
    label: "Match Emotes",
    subtitle: "Custom BM emotes that replace the Laugh button and burst across your opponent's screen.",
  }),
]);

const PROFILE_FRAMES = Object.freeze([
  Object.freeze({
    id: "mint",
    category: "frame",
    name: "Mint Orbit",
    description: "A cool green glow for your profile.",
    price: 1000,
    className: "avatar-frame--mint",
  }),
  Object.freeze({
    id: "solar",
    category: "frame",
    name: "Solar Crown",
    description: "A bright gold frame that stands out.",
    price: 2500,
    className: "avatar-frame--solar",
  }),
  Object.freeze({
    id: "prismatic",
    category: "frame",
    name: "Prismatic",
    description: "A shifting spectrum around your picture.",
    price: 5000,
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
    price: 1500,
    className: "sound-chime",
  }),
  Object.freeze({
    id: "sound-arcade",
    category: "sound",
    name: "Arcade Up",
    description: "A crisp retro 8-bit level-up arpeggio.",
    price: 2200,
    className: "sound-arcade",
  }),
  Object.freeze({
    id: "sound-laser",
    category: "sound",
    name: "Quantum Zap",
    description: "A sleek sci-fi synth sweep with a bright harmonic finish.",
    price: 3200,
    className: "sound-laser",
  }),
  Object.freeze({
    id: "sound-piano",
    category: "sound",
    name: "Grand Chord",
    description: "A warm acoustic piano major-ninth chord roll.",
    price: 1800,
    className: "sound-piano",
  }),
  Object.freeze({
    id: "sound-marimba",
    category: "sound",
    name: "Lab Marimba",
    description: "A woody resonant marimba triad with a crisp mallet hit.",
    price: 2000,
    className: "sound-marimba",
  }),
  Object.freeze({
    id: "sound-bell",
    category: "sound",
    name: "Tuning Fork",
    description: "A pure resonant physics tuning-fork bell with shimmering overtones.",
    price: 2500,
    className: "sound-bell",
  }),
  Object.freeze({
    id: "sound-bass",
    category: "sound",
    name: "Momentum Drop",
    description: "A punchy sub-bass impact paired with a glassy harmonic ping.",
    price: 3000,
    className: "sound-bass",
  }),
  Object.freeze({
    id: "sound-cosmic",
    category: "sound",
    name: "Stellar Harp",
    description: "An ethereal cascading pentatonic harp shimmer.",
    price: 4200,
    className: "sound-cosmic",
  }),

  // Question effects
  Object.freeze({
    id: "effect-pulse",
    category: "questionEffect",
    name: "Neon Pulse",
    description: "An electric indigo-cyan energy pulse around the question card.",
    price: 1800,
    className: "q-effect--pulse",
  }),
  Object.freeze({
    id: "effect-spark",
    category: "questionEffect",
    name: "Gold Sparks",
    description: "A burst of golden sparks every time you answer correctly.",
    price: 2800,
    className: "q-effect--spark",
  }),
  Object.freeze({
    id: "effect-warp",
    category: "questionEffect",
    name: "Quantum Warp",
    description: "Kinetic warp reveal with a prismatic flash on question transitions.",
    price: 4000,
    className: "q-effect--warp",
  }),

  // Opponent effects (shown on opponent's screen when you answer correctly)
  Object.freeze({
    id: "opp-shockwave",
    category: "opponentEffect",
    name: "Shockwave Ring",
    description: "Sends an electric shockwave pulse across your opponent's screen.",
    price: 2000,
    className: "opp-fx--shockwave",
  }),
  Object.freeze({
    id: "opp-lightning",
    category: "opponentEffect",
    name: "Arc Lightning",
    description: "Crackles twin bolts of lightning along your opponent's screen edges.",
    price: 3200,
    className: "opp-fx--lightning",
  }),
  Object.freeze({
    id: "opp-meteor",
    category: "opponentEffect",
    name: "Meteor Streak",
    description: "Launches blazing meteor streaks across your opponent's screen.",
    price: 4500,
    className: "opp-fx--meteor",
  }),
  Object.freeze({
    id: "opp-toxic",
    category: "opponentEffect",
    name: "Toxic Ooze ☣️",
    description: "Drips radioactive neon slime down your opponent's screen when you score.",
    price: 3600,
    className: "opp-fx--toxic",
  }),
  Object.freeze({
    id: "opp-siren",
    category: "opponentEffect",
    name: "Too Slow Siren 🚨",
    description: "Flashes a tilted 'TOO SLOW' warning banner across your opponent's screen.",
    price: 4800,
    className: "opp-fx--siren",
  }),

  // Backgrounds
  Object.freeze({
    id: "bg-aurora",
    category: "background",
    name: "Aurora Lab",
    description: "Luminous mint and indigo aurora waves drifting behind the arena.",
    price: 2000,
    className: "theme-bg--aurora",
  }),
  Object.freeze({
    id: "bg-paper",
    category: "background",
    name: "Notebook Paper",
    description: "Warm college-ruled loose-leaf paper with ink-blue lines and a red margin.",
    price: 2500,
    className: "theme-bg--paper",
  }),
  Object.freeze({
    id: "bg-blueprint",
    category: "background",
    name: "Blueprint Grid",
    description: "Precision physics graph paper with crisp technical gridlines.",
    price: 3000,
    className: "theme-bg--blueprint",
  }),
  Object.freeze({
    id: "bg-cosmos",
    category: "background",
    name: "Deep Cosmos",
    description: "A sleek midnight nebula and starfield backdrop.",
    price: 4500,
    className: "theme-bg--cosmos",
  }),

  // Background cards (card styles)
  Object.freeze({
    id: "card-glass",
    category: "card",
    name: "Frosted Glass",
    description: "Translucent frosted cards with a crisp top highlight.",
    price: 1800,
    className: "theme-card--glass",
  }),
  Object.freeze({
    id: "card-liquid-glass",
    category: "card",
    name: "Prism Glass",
    description: "Crystal-clear curved lens glass with specular meniscus rims and chromatic refraction.",
    price: 3200,
    className: "theme-card--liquid-glass",
  }),
  Object.freeze({
    id: "card-slate",
    category: "card",
    name: "Carbon Slate",
    description: "Refined slate-rimmed cards with subtle machined depth.",
    price: 2800,
    className: "theme-card--slate",
  }),
  Object.freeze({
    id: "card-gilded",
    category: "card",
    name: "Gilded Ivory",
    description: "Warm champagne-gold borders with a subtle luxury accent.",
    price: 3800,
    className: "theme-card--gilded",
  }),

  // Player banners (decorations around your player card in VS, HUD, and score updates)
  Object.freeze({
    id: "banner-circuit",
    category: "banner",
    name: "Circuit Trace",
    description: "Glowing cyan circuit traces and precision corner ticks around your player card.",
    price: 1800,
    className: "player-banner--circuit",
  }),
  Object.freeze({
    id: "banner-inferno",
    category: "banner",
    name: "Inferno Blaze",
    description: "A molten amber-and-crimson energy border framing your profile card.",
    price: 2800,
    className: "player-banner--inferno",
  }),
  Object.freeze({
    id: "banner-hologram",
    category: "banner",
    name: "Hologram Foil",
    description: "Iridescent foil shimmer and prismatic trim across your match card.",
    price: 3800,
    className: "player-banner--hologram",
  }),
  Object.freeze({
    id: "banner-royal",
    category: "banner",
    name: "Royal Varsity",
    description: "Midnight-navy varsity banner with gold chevrons and championship trim.",
    price: 4800,
    className: "player-banner--royal",
  }),

  // Win animations
  Object.freeze({
    id: "win-confetti",
    category: "winAnimation",
    name: "Physics Confetti",
    description: "A celebratory burst of colorful confetti when you claim victory.",
    price: 2000,
    className: "win-anim--confetti",
  }),
  Object.freeze({
    id: "win-fireworks",
    category: "winAnimation",
    name: "Nova Fireworks",
    description: "Radiant starburst fireworks lighting up your victory screen.",
    price: 3500,
    className: "win-anim--fireworks",
  }),
  Object.freeze({
    id: "win-crown",
    category: "winAnimation",
    name: "Champion Crown",
    description: "A rising golden crown with radiant halo rays on victory.",
    price: 5000,
    className: "win-anim--crown",
  }),

  // Defeat screens (shown on opponent's screen when they lose to you)
  Object.freeze({
    id: "defeat-chalk",
    category: "defeatTaunt",
    name: "Back to the Chalkboard",
    description: "Sends your defeated opponent back to the chalkboard with floating formulas.",
    price: 2000,
    className: "defeat-taunt--chalk",
    tagline: "Back to the chalkboard! 📚",
  }),
  Object.freeze({
    id: "defeat-rain",
    category: "defeatTaunt",
    name: "Storm Cloud",
    description: "Pours a dramatic rain shower over your opponent's defeat card.",
    price: 3200,
    className: "defeat-taunt--rain",
    tagline: "Better luck next time 🌧️",
  }),
  Object.freeze({
    id: "defeat-shatter",
    category: "defeatTaunt",
    name: "Shattered Glass",
    description: "Cracks your opponent's defeat screen with an electric shatter stamp.",
    price: 4500,
    className: "defeat-taunt--shatter",
    tagline: "Outclassed! 💥",
  }),
  Object.freeze({
    id: "defeat-skulls",
    category: "defeatTaunt",
    name: "Skull Rain 💀",
    description: "Showers your opponent's defeat screen in nothing but skull emojis.",
    price: 3000,
    className: "defeat-taunt--skulls",
    tagline: "💀💀💀",
  }),
  Object.freeze({
    id: "defeat-sonion",
    category: "defeatTaunt",
    name: "Sonion 🧅",
    description: "Hit your opponent's defeat screen with the legendary Sonion meme.",
    price: 4000,
    className: "defeat-taunt--sonion",
    tagline: "SONION 🧅",
  }),
  Object.freeze({
    id: "defeat-clown",
    category: "defeatTaunt",
    name: "Circus Act 🤡",
    description: "Floods your defeated opponent's screen with clown emojis.",
    price: 2800,
    className: "defeat-taunt--clown",
    tagline: "Honk honk 🤡🎪",
  }),
  Object.freeze({
    id: "defeat-ratio",
    category: "defeatTaunt",
    name: "Elo Crash 📉",
    description: "Plunges a red crashing chart across your opponent's defeat card.",
    price: 3600,
    className: "defeat-taunt--ratio",
    tagline: "L + Ratio 📉",
  }),
  Object.freeze({
    id: "defeat-tombstone",
    category: "defeatTaunt",
    name: "Pack Watch 🪦",
    description: "Drops a smoky tombstone meme card on your opponent's defeat screen.",
    price: 4800,
    className: "defeat-taunt--tombstone",
    tagline: "RIP Bozo 🪦💨",
  }),

  // Match BM emotes (replaces the Laugh button; still costs 0.5s finish time)
  Object.freeze({
    id: "emote-nerd",
    category: "emote",
    name: "Actually… 🤓",
    description: "Push up your glasses at your opponent mid-match.",
    price: 1500,
    emoji: "🤓",
    buttonLabel: "Push up glasses 🤓",
    reactionText: "pushed up their glasses at you 🤓",
    className: "emote--nerd",
  }),
  Object.freeze({
    id: "emote-yawn",
    category: "emote",
    name: "Too Easy 🥱",
    description: "Let your opponent know you're barely breaking a sweat.",
    price: 2400,
    emoji: "🥱",
    buttonLabel: "Yawn at opponent 🥱",
    reactionText: "yawned at your speed 🥱",
    className: "emote--yawn",
  }),
  Object.freeze({
    id: "emote-skull",
    category: "emote",
    name: "Cooked 💀",
    description: "Drop a skull burst across your opponent's screen.",
    price: 3500,
    emoji: "💀",
    buttonLabel: "Send skull 💀",
    reactionText: "thinks you're cooked 💀",
    className: "emote--skull",
  }),
  Object.freeze({
    id: "emote-nolife",
    category: "emote",
    name: "No Life 🥀",
    description: "Drop a wilted rose on your opponent mid-match.",
    price: 4500,
    emoji: "🥀",
    buttonLabel: "No life 🥀",
    reactionText: "called you no life 🥀",
    className: "emote--nolife",
  }),
  Object.freeze({
    id: "emote-clown",
    category: "emote",
    name: "Clowned 🤡",
    description: "Send a wave of clown emojis across your opponent's screen.",
    price: 2000,
    emoji: "🤡",
    buttonLabel: "Clown opponent 🤡",
    reactionText: "called you a clown 🤡",
    className: "emote--clown",
  }),
  Object.freeze({
    id: "emote-ratio",
    category: "emote",
    name: "Ratio'd 📉",
    description: "Flex a crashing chart emote mid-match.",
    price: 2800,
    emoji: "📉",
    buttonLabel: "Drop ratio 📉",
    reactionText: "ratio'd your Elo 📉",
    className: "emote--ratio",
  }),
  Object.freeze({
    id: "emote-cry",
    category: "emote",
    name: "Cry About It 😭",
    description: "Shower your opponent in crocodile tears mid-match.",
    price: 3200,
    emoji: "😭",
    buttonLabel: "Cry about it 😭",
    reactionText: "told you to cry about it 😭",
    className: "emote--cry",
  }),
  Object.freeze({
    id: "emote-trash",
    category: "emote",
    name: "Skill Issue 🗑️",
    description: "Drop a skill-issue trash can burst on your opponent.",
    price: 4200,
    emoji: "🗑️",
    buttonLabel: "Skill issue 🗑️",
    reactionText: "diagnosed a skill issue 🗑️",
    className: "emote--trash",
  }),
]);

const PROFILE_BADGES = Object.freeze([
  // Purchased with Rubies
  Object.freeze({
    id: "badge-ruby",
    category: "badge",
    name: "Ruby Patron",
    description: "A gleaming ruby crest for dedicated shop supporters.",
    icon: "♦",
    tone: "ruby",
    unlockType: "shop",
    price: 1200,
    className: "profile-badge--ruby",
  }),
  Object.freeze({
    id: "badge-newton",
    category: "badge",
    name: "Newton's Apple",
    description: "Certified classical mechanics enthusiast.",
    icon: "🍎",
    tone: "emerald",
    unlockType: "shop",
    price: 2000,
    className: "profile-badge--emerald",
  }),
  Object.freeze({
    id: "badge-spark",
    category: "badge",
    name: "High Voltage",
    description: "Charged up and ready to dominate every round.",
    icon: "⚡",
    tone: "gold",
    unlockType: "shop",
    price: 3000,
    className: "profile-badge--gold",
  }),
  Object.freeze({
    id: "badge-galaxy",
    category: "badge",
    name: "Quantum Elite",
    description: "Prestige emblem reserved for top-tier physicists.",
    icon: "✦",
    tone: "violet",
    unlockType: "shop",
    price: 4500,
    className: "profile-badge--violet",
  }),
  Object.freeze({
    id: "badge-toxic",
    category: "badge",
    name: "Certified Toxic",
    description: "Biohazard emblem for players who live for maximum BM.",
    icon: "☣️",
    tone: "toxic",
    unlockType: "shop",
    price: 2500,
    className: "profile-badge--toxic",
  }),
  Object.freeze({
    id: "badge-menace",
    category: "badge",
    name: "Arena Menace",
    description: "Crimson menace crest for relentless trash-talkers.",
    icon: "😈",
    tone: "crimson",
    unlockType: "shop",
    price: 3800,
    className: "profile-badge--crimson",
  }),

  // Unlocked via achievements
  Object.freeze({
    id: "badge-first-win",
    category: "badge",
    name: "First Victory",
    description: "Awarded for winning your first head-to-head match.",
    requirement: "Win 1 match",
    icon: "🏆",
    tone: "gold",
    unlockType: "achievement",
    price: 0,
    className: "profile-badge--gold",
  }),
  Object.freeze({
    id: "badge-veteran",
    category: "badge",
    name: "Arena Veteran",
    description: "Awarded for completing 10 matches in study1v1.",
    requirement: "Play 10 matches",
    icon: "🎯",
    tone: "sky",
    unlockType: "achievement",
    price: 0,
    className: "profile-badge--sky",
  }),
  Object.freeze({
    id: "badge-ranked-ace",
    category: "badge",
    name: "Ranked Ace",
    description: "Awarded for reaching 1100+ Ranked Elo rating.",
    requirement: "Reach 1100 Ranked Elo",
    icon: "👑",
    tone: "indigo",
    unlockType: "achievement",
    price: 0,
    className: "profile-badge--indigo",
  }),
  Object.freeze({
    id: "badge-collector",
    category: "badge",
    name: "Collector",
    description: "Awarded for unlocking 3 or more shop cosmetics.",
    requirement: "Buy 3 shop cosmetics",
    icon: "★",
    tone: "violet",
    unlockType: "achievement",
    price: 0,
    className: "profile-badge--violet",
  }),
]);

const SHOP_ITEMS = Object.freeze([...PROFILE_FRAMES, ...PROFILE_BADGES, ...OTHER_COSMETICS]);
const CATEGORY_IDS = new Set(COSMETIC_CATEGORIES.map(category => category.id));
const ITEM_BY_ID = new Map(SHOP_ITEMS.map(item => [item.id, item]));

function getEarnedAchievementBadges(user, purchasedIds) {
  const stats = user?.stats || {};
  const earned = [];
  if ((Number(stats.wins) || 0) >= 1) earned.push("badge-first-win");
  if ((Number(stats.games) || 0) >= 10) earned.push("badge-veteran");
  if ((Number(stats.rankedGames) || 0) >= 1 && (Number(stats.rating) || 0) >= 1100) {
    earned.push("badge-ranked-ace");
  }
  const purchasedShopCount = [...purchasedIds].filter(id => {
    const item = ITEM_BY_ID.get(id);
    return item && item.unlockType !== "achievement";
  }).length;
  if (purchasedShopCount >= 3) earned.push("badge-collector");
  return earned;
}

function getCosmeticItem(itemId) {
  return ITEM_BY_ID.get(itemId) || null;
}

function getProfileFrame(frameId) {
  const item = ITEM_BY_ID.get(frameId);
  return item && item.category === "frame" ? item : null;
}

function getProfileBadge(badgeId) {
  const item = ITEM_BY_ID.get(badgeId);
  return item && item.category === "badge" ? item : null;
}

function getCosmeticsState(user) {
  const rawPurchased = new Set([
    ...(Array.isArray(user?.ownedFrames) ? user.ownedFrames : []),
    ...(Array.isArray(user?.ownedCosmetics) ? user.ownedCosmetics : []),
  ]);
  const earnedAchievements = getEarnedAchievementBadges(user, rawPurchased);
  for (const badgeId of earnedAchievements) rawPurchased.add(badgeId);

  const owned = SHOP_ITEMS
    .map(item => item.id)
    .filter(itemId => rawPurchased.has(itemId));
  const ownedSet = new Set(owned);

  const equipped = {};
  for (const category of COSMETIC_CATEGORIES) {
    if (category.id === "badge") continue;
    const candidate = category.id === "frame"
      ? (user?.equippedCosmetics?.frame ?? user?.equippedFrame)
      : user?.equippedCosmetics?.[category.id];
    const item = ITEM_BY_ID.get(candidate);
    equipped[category.id] = item && item.category === category.id && ownedSet.has(item.id)
      ? item.id
      : null;
  }

  const rawEquippedBadges = Array.isArray(user?.equippedBadges) ? user.equippedBadges : [];
  const equippedBadges = [...new Set(rawEquippedBadges)]
    .filter(badgeId => Boolean(getProfileBadge(badgeId)) && ownedSet.has(badgeId))
    .slice(0, MAX_EQUIPPED_BADGES);

  return { owned, equipped, equippedBadges, earnedAchievements };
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
  if (item.unlockType === "achievement") return { status: "achievement-only" };

  const { owned } = getCosmeticsState(user);
  if (owned.includes(itemId)) return { status: "already-owned" };

  const balance = Number(user?.stats?.rubies);
  const rubies = Number.isSafeInteger(balance) && balance >= 0 ? balance : 0;
  if (rubies < item.price) return { status: "insufficient-rubies" };

  user.stats = { ...user.stats, rubies: rubies - item.price };
  const nextOwned = [...new Set([
    ...(Array.isArray(user.ownedCosmetics) ? user.ownedCosmetics : []),
    ...(Array.isArray(user.ownedFrames) ? user.ownedFrames : []),
    itemId,
  ])].filter(id => ITEM_BY_ID.has(id) && ITEM_BY_ID.get(id).unlockType !== "achievement");
  user.ownedCosmetics = nextOwned;
  user.ownedFrames = PROFILE_FRAMES
    .map(frame => frame.id)
    .filter(frameId => nextOwned.includes(frameId));
  return { status: "purchased", balance: user.stats.rubies, item };
}

function setEquippedBadges(user, badgeIds) {
  if (!Array.isArray(badgeIds)) return { status: "invalid-badges" };
  const unique = [...new Set(badgeIds)];
  if (unique.length > MAX_EQUIPPED_BADGES) return { status: "too-many-badges" };

  const { owned } = getCosmeticsState(user);
  const ownedSet = new Set(owned);
  for (const badgeId of unique) {
    if (!getProfileBadge(badgeId)) return { status: "unknown-item" };
    if (!ownedSet.has(badgeId)) return { status: "not-owned" };
  }

  user.equippedBadges = unique;
  return { status: "equipped", equippedBadges: unique };
}

function equipCosmetic(user, category, itemId) {
  if (!CATEGORY_IDS.has(category)) return { status: "unknown-category" };
  if (category === "badge") {
    if (itemId === null) return setEquippedBadges(user, []);
    const { equippedBadges } = getCosmeticsState(user);
    if (equippedBadges.includes(itemId)) {
      return setEquippedBadges(user, equippedBadges.filter(id => id !== itemId));
    }
    return setEquippedBadges(user, [...equippedBadges, itemId]);
  }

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
  MAX_EQUIPPED_BADGES,
  PROFILE_BADGES,
  PROFILE_FRAMES,
  SHOP_ITEMS,
  equipCosmetic,
  equipProfileFrame,
  getCosmeticItem,
  getCosmeticsState,
  getProfileBadge,
  getProfileFrame,
  getProfileFrameState,
  purchaseCosmetic,
  purchaseProfileFrame,
  setEquippedBadges,
};
