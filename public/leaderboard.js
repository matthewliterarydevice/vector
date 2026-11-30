import { PROFILE_FRAMES } from "../shop-items.js";
import { applyThemeCosmetics, renderProfileBadges } from "./cosmetics-fx.js";

const $ = id => document.getElementById(id);

function setAvatarFrame(element, frameId) {
  if (!element) return;
  element.classList.remove(...PROFILE_FRAMES.map(frame => frame.className));
  const frame = PROFILE_FRAMES.find(candidate => candidate.id === frameId);
  if (frame) element.classList.add(frame.className);
}

function renderPlayer(player, index) {
  const row = document.createElement("li");
  row.className = "leaderboard-player";

  const rank = document.createElement("span");
  rank.className = "leaderboard-rank";
  rank.textContent = String(index + 1);

  const identity = document.createElement("div");
  identity.className = "directory-identity leaderboard-identity";
  const avatar = document.createElement("div");
  avatar.className = "directory-avatar";
  setAvatarFrame(avatar, player.avatarFrame);
  if (player.avatar) {
    const image = document.createElement("img");
    image.src = player.avatar;
    image.alt = "";
    image.onerror = () => {
      image.remove();
      avatar.textContent = player.username.slice(0, 1).toUpperCase();
    };
    avatar.append(image);
  } else {
    avatar.textContent = player.username.slice(0, 1).toUpperCase();
  }

  const details = document.createElement("div");
  details.className = "leaderboard-player-details";
  const link = document.createElement("a");
  link.className = "directory-player-name";
  link.href = `/profile/${encodeURIComponent(player.username)}`;
  link.textContent = player.username;
  const record = document.createElement("span");
  record.textContent = `${player.stats.rankedWins} win${player.stats.rankedWins === 1 ? "" : "s"} · ${player.stats.rankedLosses} loss${player.stats.rankedLosses === 1 ? "" : "es"} · ${player.stats.rankedGames} match${player.stats.rankedGames === 1 ? "" : "es"}`;
  details.append(link, record);
  if (Array.isArray(player.badges) && player.badges.length) {
    const badgesEl = document.createElement("div");
    badgesEl.className = "profile-badges directory-badges";
    renderProfileBadges(badgesEl, player.badges, { compact: true });
    details.append(badgesEl);
  }
  identity.append(avatar, details);

  const rating = document.createElement("strong");
  rating.className = "leaderboard-rating";
  rating.textContent = `${player.stats.rating} Elo`;
  row.append(rank, identity, rating);
  return row;
}

async function loadLeaderboard() {
  try {
    const response = await fetch("/api/leaderboard");
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Could not load the leaderboard.");
    result.players.forEach((player, index) => $("leaderboardList").append(renderPlayer(player, index)));
    $("leaderboardMessage").textContent = result.players.length
      ? `${result.players.length} ranked player${result.players.length === 1 ? "" : "s"} · sorted by rating`
      : "No ranked matches recorded yet.";
  } catch (error) {
    $("leaderboardMessage").textContent = error.message || "Could not load the leaderboard.";
  }
}

loadLeaderboard();
fetch("/api/me")
  .then(response => (response.ok ? response.json() : null))
  .then(body => {
    if (body?.user?.equippedCosmetics) applyThemeCosmetics(body.user.equippedCosmetics);
  })
  .catch(() => {});
