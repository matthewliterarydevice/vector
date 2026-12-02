import { createAuthClient } from "@neon/auth";
import { COSMETIC_CATEGORIES, MAX_EQUIPPED_BADGES, SHOP_ITEMS } from "../shop-items.js";
import {
  applyThemeCosmetics,
  playCorrectAnswerSound,
  renderProfileBadges,
  setAvatarFrame,
  setPlayerBanner,
  triggerDefeatTaunt,
  triggerEmoteBurst,
  triggerOpponentEffect,
  triggerQuestionEffect,
  triggerWinAnimation,
} from "./cosmetics-fx.js";
import { playSfx } from "./sfx.js";

const $ = id => document.getElementById(id);

let account = null;
let authEnabled = false;
let authClient = null;
let authSessionActive = false;
let activeCategory = "all";
let shopBusy = false;
let audioContext = null;

function ensureAudioContext() {
  const AudioContextType = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextType) return null;
  audioContext ||= new AudioContextType();
  if (audioContext.state === "suspended") {
    void audioContext.resume().catch(() => {});
  }
  return audioContext;
}

function playShopSfx(kind) {
  try {
    if (localStorage.getItem("vector_sound") === "off") return;
  } catch {}
  const ctx = ensureAudioContext();
  if (ctx) playSfx(ctx, kind);
}

async function api(path, options = {}) {
  const headers = new Headers({ "Content-Type": "application/json", ...(options.headers || {}) });
  if (authEnabled && authClient && authSessionActive) {
    const { data, error } = await authClient.getSession();
    if (error) throw new Error(error.message || "Could not retrieve the sign-in session.");
    const token = data?.session?.token;
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }
  const response = await fetch(path, { ...options, headers });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(body.error || "Request failed.");
    error.status = response.status;
    throw error;
  }
  return body;
}

function setShopMessage(text = "", kind = "error") {
  const el = $("shopMessage");
  el.textContent = text;
  el.classList.toggle("success", Boolean(text) && kind === "success");
}

function getOwnedSet() {
  return new Set([
    ...(account?.ownedCosmetics || []),
    ...(account?.ownedFrames || []),
  ]);
}

function getEquippedMap() {
  return {
    frame: account?.equippedCosmetics?.frame ?? account?.equippedFrame ?? null,
    banner: account?.equippedCosmetics?.banner ?? null,
    sound: account?.equippedCosmetics?.sound ?? null,
    questionEffect: account?.equippedCosmetics?.questionEffect ?? null,
    opponentEffect: account?.equippedCosmetics?.opponentEffect ?? null,
    background: account?.equippedCosmetics?.background ?? null,
    card: account?.equippedCosmetics?.card ?? null,
    winAnimation: account?.equippedCosmetics?.winAnimation ?? null,
    defeatTaunt: account?.equippedCosmetics?.defeatTaunt ?? null,
    emote: account?.equippedCosmetics?.emote ?? null,
  };
}

function getEquippedBadges() {
  return Array.isArray(account?.equippedBadges) ? account.equippedBadges : [];
}

function renderLoadout() {
  const balance = Number(account?.stats?.rubies) || 0;
  $("shopBalance").textContent = String(balance);

  const owned = getOwnedSet();
  const equipped = getEquippedMap();
  const equippedBadges = getEquippedBadges();
  applyThemeCosmetics(equipped);

  const avatarEl = $("loadoutAvatar");
  setAvatarFrame(avatarEl, equipped.frame);
  setPlayerBanner($("shopLoadout"), equipped.banner);
  const initial = account?.username?.slice(0, 1).toUpperCase() || "?";
  avatarEl.replaceChildren();
  if (account?.avatar) {
    const img = document.createElement("img");
    img.src = account.avatar;
    img.alt = "";
    img.onerror = () => {
      img.remove();
      avatarEl.textContent = initial;
    };
    avatarEl.append(img);
  } else {
    avatarEl.textContent = initial;
  }

  renderProfileBadges($("loadoutBadges"), equippedBadges, { compact: true });

  $("loadoutName").textContent = account ? account.username : "Guest";
  $("loadoutMeta").textContent = `${owned.size} of ${SHOP_ITEMS.length} unlocked`;

  const slots = $("loadoutSlots");
  slots.replaceChildren();
  for (const cat of COSMETIC_CATEGORIES) {
    const row = document.createElement("div");
    row.className = "shop-loadout-slot";
    const dt = document.createElement("dt");
    dt.textContent = cat.label.replace(/s$/, "");
    const dd = document.createElement("dd");
    if (cat.id === "badge") {
      dd.textContent = equippedBadges.length
        ? `${equippedBadges.length} / ${MAX_EQUIPPED_BADGES} shown`
        : "None";
      dd.classList.toggle("is-active", equippedBadges.length > 0);
    } else {
      const equippedItem = SHOP_ITEMS.find(item => item.id === equipped[cat.id]);
      dd.textContent = equippedItem ? equippedItem.name : "Default";
      dd.classList.toggle("is-active", Boolean(equippedItem));
    }
    row.append(dt, dd);
    slots.append(row);
  }
}

function renderTabs() {
  const container = $("shopTabs");
  container.replaceChildren();
  const owned = getOwnedSet();

  const tabs = [
    { id: "all", label: "All Rows", count: SHOP_ITEMS.length },
    ...COSMETIC_CATEGORIES.map(cat => {
      const items = SHOP_ITEMS.filter(item => item.category === cat.id);
      const ownedCount = items.filter(item => owned.has(item.id)).length;
      return {
        id: cat.id,
        label: cat.label,
        count: ownedCount > 0 ? `${ownedCount}/${items.length}` : String(items.length),
      };
    }),
  ];

  for (const tab of tabs) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.role = "tab";
    btn.className = "shop-tab";
    const selected = activeCategory === tab.id;
    btn.classList.toggle("active", selected);
    btn.setAttribute("aria-selected", String(selected));
    btn.textContent = tab.label;
    const count = document.createElement("span");
    count.className = "shop-tab-count";
    count.textContent = String(tab.count);
    btn.append(count);
    btn.onclick = () => {
      playShopSfx("uiClick");
      activeCategory = tab.id;
      renderTabs();
      renderCatalog();
    };
    container.append(btn);
  }
}

function buildItemPreview(item) {
  const stage = document.createElement("div");
  stage.className = `shop-preview shop-preview--${item.category}`;

  if (item.category === "frame") {
    const avatar = document.createElement("div");
    avatar.className = `shop-avatar ${item.className}`;
    const initial = account?.username?.slice(0, 1).toUpperCase() || "?";
    if (account?.avatar) {
      const img = document.createElement("img");
      img.src = account.avatar;
      img.alt = "";
      img.onerror = () => {
        img.remove();
        avatar.textContent = initial;
      };
      avatar.append(img);
    } else {
      avatar.textContent = initial;
    }
    stage.append(avatar);
    return stage;
  }

  if (item.category === "badge") {
    const avatar = document.createElement("div");
    avatar.className = "shop-avatar shop-badge-preview-avatar";
    setAvatarFrame(avatar, getEquippedMap().frame);
    const initial = account?.username?.slice(0, 1).toUpperCase() || "?";
    if (account?.avatar) {
      const img = document.createElement("img");
      img.src = account.avatar;
      img.alt = "";
      img.onerror = () => {
        img.remove();
        avatar.textContent = initial;
      };
      avatar.append(img);
    } else {
      avatar.textContent = initial;
    }
    const badgeRow = document.createElement("div");
    badgeRow.className = "profile-badges";
    renderProfileBadges(badgeRow, [item.id]);
    stage.append(avatar, badgeRow);
    return stage;
  }

  if (item.category === "banner") {
    const card = document.createElement("div");
    card.className = `shop-banner-swatch player-banner ${item.className}`;
    const avatar = document.createElement("div");
    avatar.className = "game-avatar";
    setAvatarFrame(avatar, getEquippedMap().frame);
    const initial = account?.username?.slice(0, 1).toUpperCase() || "?";
    if (account?.avatar) {
      const img = document.createElement("img");
      img.src = account.avatar;
      img.alt = "";
      img.onerror = () => {
        img.remove();
        avatar.textContent = initial;
      };
      avatar.append(img);
    } else {
      avatar.textContent = initial;
    }
    const info = document.createElement("div");
    info.className = "game-player-info";
    const nameSpan = document.createElement("span");
    nameSpan.textContent = account?.username || "Player";
    const scoreSmall = document.createElement("small");
    scoreSmall.innerHTML = "Correct <b>3</b>";
    info.append(nameSpan, scoreSmall);
    card.append(avatar, info);
    stage.append(card);
    return stage;
  }

  if (item.category === "sound") {
    const wave = document.createElement("div");
    wave.className = `shop-sound-wave ${item.className}`;
    wave.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 7; i++) {
      const bar = document.createElement("span");
      bar.style.setProperty("--bar-i", String(i));
      wave.append(bar);
    }
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "shop-preview-btn";
    btn.textContent = "Play preview";
    btn.onclick = () => {
      const ctx = ensureAudioContext();
      playCorrectAnswerSound(ctx, item.id, false);
      wave.classList.remove("is-playing");
      void wave.offsetWidth;
      wave.classList.add("is-playing");
      setTimeout(() => wave.classList.remove("is-playing"), 650);
    };
    stage.append(wave, btn);
    return stage;
  }

  if (item.category === "questionEffect") {
    const miniCard = document.createElement("div");
    miniCard.className = `shop-mini-question ${item.className}`;
    miniCard.innerHTML = `<span>KINEMATICS · MC</span><strong>v = v₀ + at</strong>`;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "shop-preview-btn";
    btn.textContent = "Preview effect";
    btn.onclick = () => triggerQuestionEffect(miniCard, item.id, "preview");
    stage.append(miniCard, btn);
    return stage;
  }

  if (item.category === "opponentEffect") {
    const screen = document.createElement("div");
    screen.className = "shop-opp-swatch";
    screen.innerHTML = `<span>OPPONENT SCREEN</span><strong>Q 3 / 5</strong>`;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "shop-preview-btn";
    btn.textContent = "Preview hit";
    btn.onclick = () => triggerOpponentEffect(item.id, "", screen);
    stage.append(screen, btn);
    return stage;
  }

  if (item.category === "background") {
    const swatch = document.createElement("div");
    swatch.className = `shop-bg-swatch ${item.className}`;
    swatch.innerHTML = `<div class="shop-bg-swatch-card"><span></span><span></span></div>`;
    stage.append(swatch);
    return stage;
  }

  if (item.category === "card") {
    const sample = document.createElement("div");
    sample.className = `shop-card-swatch ${item.className}`;
    sample.innerHTML = `<div class="shop-card-swatch-inner"><span>CARD SURFACE</span><strong>ΣF = ma</strong></div>`;
    stage.append(sample);
    return stage;
  }

  if (item.category === "winAnimation") {
    const banner = document.createElement("div");
    banner.className = "shop-win-swatch";
    banner.innerHTML = `<strong>Victory</strong>`;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "shop-preview-btn";
    btn.textContent = "Preview win";
    btn.onclick = () => triggerWinAnimation(banner, item.id);
    stage.append(banner, btn);
    return stage;
  }

  if (item.category === "defeatTaunt") {
    const banner = document.createElement("div");
    banner.className = "shop-defeat-swatch";
    banner.innerHTML = `<strong>Defeat</strong>`;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "shop-preview-btn";
    btn.textContent = "Preview taunt";
    btn.onclick = () => triggerDefeatTaunt(item.id, "", banner);
    stage.append(banner, btn);
    return stage;
  }

  if (item.category === "emote") {
    const box = document.createElement("div");
    box.className = "shop-emote-swatch";
    box.innerHTML = `<span class="shop-emote-pill">${item.buttonLabel}</span>`;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "shop-preview-btn";
    btn.textContent = "Preview emote";
    btn.onclick = () => triggerEmoteBurst(item.id, box);
    stage.append(box, btn);
    return stage;
  }

  return stage;
}

/** Create a formatted numeric span so every Ruby count uses the shared monospace style. */
function createRubyNum(value) {
  const span = document.createElement("span");
  span.className = "ruby-num";
  span.textContent = Number(value).toLocaleString("en-US");
  return span;
}

function buildItemCard(item, { balance, owned, equipped, equippedBadges }) {
  const isBadge = item.category === "badge";
  const isAchievement = item.unlockType === "achievement";
  const isOwned = owned.has(item.id);
  const isEquipped = isBadge
    ? equippedBadges.includes(item.id)
    : equipped[item.category] === item.id;
  const affordable = Boolean(account) && !isAchievement && balance >= item.price;

  const card = document.createElement("article");
  card.className = "shop-item shop-catalog-card shop-shelf-card";
  if (isEquipped) card.classList.add("is-equipped");
  else if (isOwned) card.classList.add("is-owned");

  const topRow = document.createElement("div");
  topRow.className = "shop-card-top";

  const catTag = document.createElement("span");
  catTag.className = "shop-cat-tag";
  catTag.textContent = isAchievement ? "Achievement" : isBadge ? "Ruby Badge" : "Cosmetic";

  const badge = document.createElement("span");
  badge.className = "shop-badge";
  if (isEquipped) {
    badge.classList.add("is-equipped");
    badge.textContent = isBadge ? "Shown" : "Equipped";
  } else if (isOwned) {
    badge.classList.add("is-owned");
    badge.textContent = isAchievement ? "Earned" : "Owned";
  } else if (isAchievement) {
    badge.classList.add("is-achievement");
    badge.textContent = "Locked";
  } else {
    const gem = document.createElement("span");
    gem.className = "ruby-gem";
    gem.setAttribute("aria-hidden", "true");
    badge.append(gem, createRubyNum(item.price));
  }
  topRow.append(catTag, badge);

  const preview = buildItemPreview(item);

  const name = document.createElement("h3");
  name.textContent = item.name;

  const description = document.createElement("p");
  description.className = "shop-item-desc";
  description.textContent = item.description;

  const meta = document.createElement("p");
  meta.className = "shop-item-meta";
  if (isAchievement) {
    meta.textContent = isOwned
      ? `Unlocked · ${item.requirement}`
      : `Requirement: ${item.requirement}`;
  } else if (isOwned) {
    meta.append("Unlocked · ", createRubyNum(item.price), " Rubies");
  } else if (!account) {
    meta.textContent = "Loading profile…";
  } else if (affordable) {
    meta.textContent = "Ready to unlock";
  } else {
    const shortfall = item.price - balance;
    meta.append("Need ", createRubyNum(shortfall), ` more ${shortfall === 1 ? "Ruby" : "Rubies"}`);
  }

  const button = document.createElement("button");
  button.className = "btn shop-item-action";
  button.type = "button";
  if (isEquipped) {
    button.classList.add("ghost");
    button.textContent = shopBusy ? "Please wait…" : isBadge ? "Remove" : "Unequip";
    button.disabled = shopBusy;
    button.onclick = () => {
      if (isBadge) {
        void updateBadges(
          equippedBadges.filter(id => id !== item.id),
          `${item.name} removed from your profile.`,
        );
      } else {
        void equipItem(item.category, null, `${item.name} unequipped.`);
      }
    };
  } else if (isOwned) {
    button.textContent = shopBusy ? "Please wait…" : isBadge ? "Show under avatar" : "Equip";
    button.disabled = shopBusy;
    button.onclick = () => {
      if (isBadge) {
        if (equippedBadges.length >= MAX_EQUIPPED_BADGES) {
          setShopMessage(`You can show up to ${MAX_EQUIPPED_BADGES} badges at once. Remove one first.`, "error");
          return;
        }
        void updateBadges(
          [...equippedBadges, item.id],
          `${item.name} is now shown under your profile picture.`,
        );
      } else {
        void equipItem(item.category, item.id, `${item.name} equipped.`);
      }
    };
  } else if (isAchievement) {
    button.classList.add("is-unaffordable");
    button.textContent = `Locked · ${item.requirement}`;
    button.disabled = shopBusy;
    button.onclick = () => {
      setShopMessage(`Unlock ${item.name} by completing: ${item.requirement}.`, "error");
    };
  } else {
    if (shopBusy) {
      button.textContent = "Please wait…";
    } else {
      button.append("Buy · ", createRubyNum(item.price), " Rubies");
    }
    button.disabled = shopBusy;
    if (!affordable) button.classList.add("is-unaffordable");
    button.onclick = () => {
      if (!account) {
        setShopMessage("Create or load your profile before shopping.", "error");
        return;
      }
      if (balance < item.price) {
        const shortfall = item.price - balance;
        setShopMessage(
          `You don't have enough Rubies for ${item.name}. You need ${shortfall.toLocaleString("en-US")} more ${shortfall === 1 ? "Ruby" : "Rubies"}.`,
          "error",
        );
        return;
      }
      void purchaseItem(item);
    };
  }

  card.append(topRow, preview, name, description, meta, button);
  return card;
}

function renderCatalog() {
  const container = $("shopItems");
  const savedScroll = new Map();
  container.querySelectorAll(".shop-shelf-track[data-category]").forEach(track => {
    savedScroll.set(track.dataset.category, track.scrollLeft);
  });
  container.replaceChildren();

  const state = {
    balance: Number(account?.stats?.rubies) || 0,
    owned: getOwnedSet(),
    equipped: getEquippedMap(),
    equippedBadges: getEquippedBadges(),
  };

  const categories = activeCategory === "all"
    ? COSMETIC_CATEGORIES
    : COSMETIC_CATEGORIES.filter(cat => cat.id === activeCategory);

  for (const cat of categories) {
    const items = SHOP_ITEMS.filter(item => item.category === cat.id);
    if (!items.length) continue;

    const ownedCount = items.filter(item => state.owned.has(item.id)).length;
    const shelf = document.createElement("section");
    shelf.className = "shop-shelf";
    shelf.setAttribute("aria-label", cat.label);

    const head = document.createElement("div");
    head.className = "shop-shelf-head";

    const titleWrap = document.createElement("div");
    titleWrap.className = "shop-shelf-title-wrap";
    const titleRow = document.createElement("div");
    titleRow.className = "shop-shelf-title-row";
    const h2 = document.createElement("h2");
    h2.textContent = cat.label;
    const countPill = document.createElement("span");
    countPill.className = "shop-shelf-count";
    countPill.textContent = `${ownedCount}/${items.length} unlocked`;
    titleRow.append(h2, countPill);
    const subtitle = document.createElement("p");
    subtitle.className = "shop-shelf-sub";
    subtitle.textContent = cat.subtitle;
    titleWrap.append(titleRow, subtitle);

    const nav = document.createElement("div");
    nav.className = "shop-shelf-nav";
    const prevBtn = document.createElement("button");
    prevBtn.type = "button";
    prevBtn.className = "shop-shelf-arrow";
    prevBtn.setAttribute("aria-label", `Scroll ${cat.label} left`);
    prevBtn.innerHTML = `<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M9.5 4.25 5.75 8l3.75 3.75" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    const nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = "shop-shelf-arrow";
    nextBtn.setAttribute("aria-label", `Scroll ${cat.label} right`);
    nextBtn.innerHTML = `<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M6.5 4.25 10.25 8l-3.75 3.75" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    nav.append(prevBtn, nextBtn);

    head.append(titleWrap, nav);

    const track = document.createElement("div");
    track.className = "shop-shelf-track";
    track.dataset.category = cat.id;

    for (const item of items) {
      track.append(buildItemCard(item, state));
    }

    prevBtn.onclick = () => track.scrollBy({ left: -300, behavior: "smooth" });
    nextBtn.onclick = () => track.scrollBy({ left: 300, behavior: "smooth" });

    shelf.append(head, track);
    container.append(shelf);

    if (savedScroll.has(cat.id)) {
      track.scrollLeft = savedScroll.get(cat.id);
    }
  }
}

async function updateBadges(badges, successText) {
  if (shopBusy || !account) return;
  shopBusy = true;
  setShopMessage("");
  renderCatalog();
  try {
    const result = await api("/api/profile/badges", {
      method: "PUT",
      body: JSON.stringify({ badges }),
    });
    account = result.user;
    setShopMessage(successText, "success");
  } catch (error) {
    setShopMessage(error.message || "Could not update your profile badges.", "error");
  } finally {
    shopBusy = false;
    renderLoadout();
    renderTabs();
    renderCatalog();
  }
}

async function purchaseItem(item) {
  if (shopBusy || !account) return;
  shopBusy = true;
  setShopMessage("");
  renderCatalog();
  try {
    const result = await api("/api/shop/purchase", {
      method: "POST",
      body: JSON.stringify({ itemId: item.id }),
    });
    account = result.user;
    setShopMessage(`${item.name} purchased! Click Equip to activate it.`, "success");
    playShopSfx("shopPurchase");
  } catch (error) {
    setShopMessage(error.message || "Could not complete your purchase.", "error");
  } finally {
    shopBusy = false;
    renderLoadout();
    renderTabs();
    renderCatalog();
  }
}

async function equipItem(category, itemId, successText) {
  if (shopBusy || !account) return;
  shopBusy = true;
  setShopMessage("");
  renderCatalog();
  try {
    const result = await api("/api/profile/cosmetic", {
      method: "PUT",
      body: JSON.stringify({ category, itemId }),
    });
    account = result.user;
    setShopMessage(successText, "success");
    if (category === "sound" && itemId) {
      playCorrectAnswerSound(ensureAudioContext(), itemId, false);
    } else {
      playShopSfx("shopEquip");
    }
  } catch (error) {
    setShopMessage(error.message || "Could not update your cosmetic.", "error");
  } finally {
    shopBusy = false;
    renderLoadout();
    renderTabs();
    renderCatalog();
  }
}

async function initializeShop() {
  try {
    const config = await api("/api/config");
    authEnabled = Boolean(config.authEnabled);
    if (authEnabled && config.authUrl) {
      authClient = createAuthClient(config.authUrl);
      const { data } = await authClient.getSession();
      authSessionActive = Boolean(data?.user);
    }
    const me = await api("/api/me");
    account = me.user;
    renderLoadout();
    renderTabs();
    renderCatalog();
  } catch (error) {
    setShopMessage(error.message || "Could not load the shop.", "error");
    renderTabs();
    renderCatalog();
  }
}

initializeShop();
