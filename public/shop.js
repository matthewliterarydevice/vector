import { createAuthClient } from "@neon/auth";
import { COSMETIC_CATEGORIES, SHOP_ITEMS } from "../shop-items.js";
import {
  applyThemeCosmetics,
  playCorrectAnswerSound,
  setAvatarFrame,
  triggerQuestionEffect,
  triggerWinAnimation,
} from "./cosmetics-fx.js";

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
    sound: account?.equippedCosmetics?.sound ?? null,
    questionEffect: account?.equippedCosmetics?.questionEffect ?? null,
    background: account?.equippedCosmetics?.background ?? null,
    card: account?.equippedCosmetics?.card ?? null,
    winAnimation: account?.equippedCosmetics?.winAnimation ?? null,
  };
}

function renderLoadout() {
  const balance = Number(account?.stats?.rubies) || 0;
  $("shopBalance").textContent = String(balance);

  const owned = getOwnedSet();
  const equipped = getEquippedMap();
  applyThemeCosmetics(equipped);

  const avatarEl = $("loadoutAvatar");
  setAvatarFrame(avatarEl, equipped.frame);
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
    const equippedItem = SHOP_ITEMS.find(item => item.id === equipped[cat.id]);
    dd.textContent = equippedItem ? equippedItem.name : "Default";
    dd.classList.toggle("is-active", Boolean(equippedItem));
    row.append(dt, dd);
    slots.append(row);
  }
}

function renderTabs() {
  const container = $("shopTabs");
  container.replaceChildren();
  const owned = getOwnedSet();

  const tabs = [
    { id: "all", label: "All Items", count: SHOP_ITEMS.length },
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
      activeCategory = tab.id;
      renderTabs();
      renderCatalog();
    };
    container.append(btn);
  }

  const activeCatMeta = COSMETIC_CATEGORIES.find(cat => cat.id === activeCategory);
  $("shopCategorySubtitle").textContent = activeCatMeta
    ? activeCatMeta.subtitle
    : "Browse every cosmetic across profile frames, sounds, effects, themes, and victory animations.";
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

  return stage;
}

function renderCatalog() {
  const grid = $("shopItems");
  grid.replaceChildren();

  const balance = Number(account?.stats?.rubies) || 0;
  const owned = getOwnedSet();
  const equipped = getEquippedMap();

  const visibleItems = activeCategory === "all"
    ? SHOP_ITEMS
    : SHOP_ITEMS.filter(item => item.category === activeCategory);

  for (const item of visibleItems) {
    const isOwned = owned.has(item.id);
    const isEquipped = equipped[item.category] === item.id;
    const affordable = Boolean(account) && balance >= item.price;
    const categoryMeta = COSMETIC_CATEGORIES.find(cat => cat.id === item.category);

    const card = document.createElement("article");
    card.className = "shop-item shop-catalog-card";
    if (isEquipped) card.classList.add("is-equipped");
    else if (isOwned) card.classList.add("is-owned");

    const topRow = document.createElement("div");
    topRow.className = "shop-card-top";

    const catTag = document.createElement("span");
    catTag.className = "shop-cat-tag";
    catTag.textContent = categoryMeta ? categoryMeta.label.replace(/s$/, "") : item.category;

    const badge = document.createElement("span");
    badge.className = "shop-badge";
    if (isEquipped) {
      badge.classList.add("is-equipped");
      badge.textContent = "Equipped";
    } else if (isOwned) {
      badge.classList.add("is-owned");
      badge.textContent = "Owned";
    } else {
      const gem = document.createElement("span");
      gem.className = "ruby-gem";
      gem.setAttribute("aria-hidden", "true");
      const priceText = document.createElement("span");
      priceText.textContent = `${item.price}`;
      badge.append(gem, priceText);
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
    if (isOwned) {
      meta.textContent = `Unlocked · ${item.price} Rubies`;
    } else if (!account) {
      meta.textContent = "Loading profile…";
    } else if (affordable) {
      meta.textContent = "Ready to unlock";
    } else {
      const shortfall = item.price - balance;
      meta.textContent = `Need ${shortfall} more ${shortfall === 1 ? "Ruby" : "Rubies"}`;
    }

    const button = document.createElement("button");
    button.className = "btn shop-item-action";
    button.type = "button";
    if (isEquipped) {
      button.classList.add("ghost");
      button.textContent = shopBusy ? "Please wait…" : "Unequip";
      button.disabled = shopBusy;
      button.onclick = () => void equipItem(item.category, null, `${item.name} unequipped.`);
    } else if (isOwned) {
      button.textContent = shopBusy ? "Please wait…" : "Equip";
      button.disabled = shopBusy;
      button.onclick = () => void equipItem(item.category, item.id, `${item.name} equipped.`);
    } else {
      button.textContent = shopBusy ? "Please wait…" : `Buy · ${item.price} Rubies`;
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
            `You don't have enough Rubies for ${item.name}. You need ${shortfall} more ${shortfall === 1 ? "Ruby" : "Rubies"}.`,
            "error",
          );
          return;
        }
        void purchaseItem(item);
      };
    }

    card.append(topRow, preview, name, description, meta, button);
    grid.append(card);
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
