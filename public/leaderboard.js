import { createAuthClient } from "@neon/auth";
import { PROFILE_FRAMES } from "../shop-items.js";
import { applyThemeCosmetics, renderProfileBadges } from "./cosmetics-fx.js";

const $ = id => document.getElementById(id);

async function getAuthHeaders() {
  const configResponse = await fetch("/api/config");
  const config = await configResponse.json();
  if (!configResponse.ok) throw new Error(config.error || "Could not load leaderboard settings.");
  if (!config.authEnabled) return {};

  const authClient = createAuthClient(config.authUrl);
  const { data, error } = await authClient.getSession();
  if (error) throw new Error(error.message || "Could not retrieve the sign-in session.");
  const token = data?.session?.token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function setAvatarFrame(element, frameId) {
  if (!element) return;
  element.classList.remove(...PROFILE_FRAMES.map(frame => frame.className));
  const frame = PROFILE_FRAMES.find(candidate => candidate.id === frameId);
  if (frame) element.classList.add(frame.className);
}

function renderPlayer(player, index, isAdmin) {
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

  if (isAdmin) {
    row.classList.add("leaderboard-player--admin");
    const adminActions = document.createElement("div");
    adminActions.className = "leaderboard-admin-actions";

    if (!player.isAdminPlayer) {
      const moderationButton = document.createElement("button");
      moderationButton.className = "btn ghost leaderboard-ban-button";
      moderationButton.type = "button";
      const updateButton = () => {
        moderationButton.textContent = player.banned ? "Unban" : "Ban";
        moderationButton.setAttribute(
          "aria-label",
          `${player.banned ? "Unban" : "Ban"} ${player.username}`,
        );
        row.classList.toggle("leaderboard-player-banned", player.banned);
      };
      updateButton();
      moderationButton.addEventListener("click", async () => {
        const banned = !player.banned;
        if (banned && !window.confirm(
          `Ban ${player.username}? They will be disconnected and cannot play until an admin unbans them.`,
        )) return;

        moderationButton.disabled = true;
        try {
          const response = await fetch("/api/admin/leaderboard-ban", {
            method: "POST",
            headers: { "Content-Type": "application/json", ...await getAuthHeaders() },
            body: JSON.stringify({ username: player.username, banned }),
          });
          const result = await response.json();
          if (!response.ok) throw new Error(result.error || "Could not update this player's ban.");
          player.banned = result.banned;
          updateButton();
          $("leaderboardMessage").textContent = player.banned
            ? `${player.username} has been banned and disconnected.`
            : `${player.username} has been unbanned.`;
        } catch (error) {
          $("leaderboardMessage").textContent = error.message || "Could not update this player's ban.";
        } finally {
          moderationButton.disabled = false;
        }
      });
      adminActions.append(moderationButton);
    }

    for (const [operation, label] of [["add", "Add"], ["remove", "Remove"]]) {
      const gemsButton = document.createElement("button");
      gemsButton.className = "btn ghost leaderboard-gems-button";
      gemsButton.type = "button";
      gemsButton.textContent = label;
      gemsButton.title = `${label} Rubies`;
      gemsButton.setAttribute("aria-label", `${label} Rubies for ${player.username}`);
      gemsButton.addEventListener("click", async () => {
        const amountText = window.prompt(
          `How many Rubies should be ${operation === "add" ? "added to" : "removed from"} ${player.username}?`,
          "50",
        );
        if (amountText === null) return;
        const amount = Number(amountText);
        if (!Number.isSafeInteger(amount) || amount < 1) {
          $("leaderboardMessage").textContent = "Enter a positive whole number of Rubies.";
          return;
        }

        gemsButton.disabled = true;
        try {
          const response = await fetch("/api/admin/leaderboard-rubies", {
            method: "POST",
            headers: { "Content-Type": "application/json", ...await getAuthHeaders() },
            body: JSON.stringify({ username: player.username, operation, amount }),
          });
          const result = await response.json();
          if (!response.ok) throw new Error(result.error || "Could not adjust this player's Rubies.");
          $("leaderboardMessage").textContent =
            `${operation === "add" ? "Added" : "Removed"} ${result.amount} Rubies ${operation === "add" ? "to" : "from"} ${player.username}. New balance: ${result.balance}.`;
        } catch (error) {
          $("leaderboardMessage").textContent = error.message || "Could not adjust this player's Rubies.";
        } finally {
          gemsButton.disabled = false;
        }
      });
      adminActions.append(gemsButton);
    }

    row.append(adminActions);
  }

  return row;
}

function renderReport(report) {
  const row = document.createElement("li");
  row.className = "admin-report";
  const heading = document.createElement("div");
  heading.className = "admin-report-heading";
  const target = document.createElement(report.targetDeleted ? "span" : "a");
  if (!report.targetDeleted) target.href = `/profile/${encodeURIComponent(report.targetUsername)}`;
  target.textContent = report.targetUsername;
  const status = document.createElement("span");
  status.className = `admin-report-status admin-report-status-${report.status}`;
  status.textContent = report.status;
  heading.append(target, status);

  const summary = document.createElement("p");
  const reporter = report.reporterDeleted ? "Deleted player" : report.reporterUsername || "Deleted player";
  const reason = {
    harassment: "Harassment or bullying",
    "inappropriate-content": "Inappropriate content",
    cheating: "Cheating or abuse",
    other: "Something else",
  }[report.reason] || "Other";
  summary.textContent = `${reporter} reported ${report.targetUsername} · ${reason}`;

  const details = document.createElement("p");
  details.className = "admin-report-details";
  details.textContent = report.details || "No additional details.";
  const date = document.createElement("time");
  date.dateTime = report.createdAt;
  date.textContent = new Date(report.createdAt).toLocaleString();
  row.append(heading, summary, details, date);

  if (report.status === "open") {
    const actions = document.createElement("div");
    actions.className = "admin-report-actions";
    if (!report.targetDeleted) {
      const banButton = document.createElement("button");
      banButton.className = "btn ghost admin-report-ban";
      banButton.type = "button";
      banButton.textContent = "Ban player";
      banButton.addEventListener("click", async () => {
        if (!window.confirm(
          `Ban ${report.targetUsername}? They will be disconnected and cannot play until an admin unbans them.`,
        )) return;
        banButton.disabled = true;
        try {
          const response = await fetch("/api/admin/leaderboard-ban", {
            method: "POST",
            headers: { "Content-Type": "application/json", ...await getAuthHeaders() },
            body: JSON.stringify({ username: report.targetUsername, banned: true }),
          });
          const result = await response.json();
          if (!response.ok) throw new Error(result.error || "Could not ban this player.");
          banButton.textContent = result.changed ? "Player banned" : "Already banned";
          $("adminReportMessage").textContent = `${report.targetUsername} is banned.`;
        } catch (error) {
          $("adminReportMessage").textContent = error.message || "Could not ban this player.";
          banButton.disabled = false;
        }
      });
      actions.append(banButton);
    }
    for (const [nextStatus, label] of [["resolved", "Resolve"], ["dismissed", "Dismiss"]]) {
      const button = document.createElement("button");
      button.className = "btn ghost";
      button.type = "button";
      button.textContent = label;
      button.addEventListener("click", async () => {
        button.disabled = true;
        try {
          const response = await fetch(`/api/admin/reports/${encodeURIComponent(report.id)}`, {
            method: "POST",
            headers: { "Content-Type": "application/json", ...await getAuthHeaders() },
            body: JSON.stringify({ status: nextStatus }),
          });
          const result = await response.json();
          if (!response.ok) throw new Error(result.error || "Could not update this report.");
          await loadReports();
        } catch (error) {
          $("adminReportMessage").textContent = error.message || "Could not update this report.";
        } finally {
          button.disabled = false;
        }
      });
      actions.append(button);
    }
    row.append(actions);
  }
  return row;
}

async function loadReports() {
  $("adminReportList").replaceChildren();
  $("adminReportMessage").textContent = "Loading reports…";
  try {
    const response = await fetch("/api/admin/reports", { headers: await getAuthHeaders() });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Could not load reports.");
    result.reports.forEach(report => $("adminReportList").append(renderReport(report)));
    const openCount = result.reports.filter(report => report.status === "open").length;
    $("adminReportMessage").textContent = result.reports.length
      ? `${openCount} open · ${result.reports.length - openCount} recently closed`
      : "No reports.";
  } catch (error) {
    $("adminReportMessage").textContent = error.message || "Could not load reports.";
  }
}

async function loadLeaderboard() {
  try {
    const response = await fetch("/api/leaderboard", { headers: await getAuthHeaders() });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Could not load the leaderboard.");
    $("leaderboardSubtitle").textContent = result.isAdmin
      ? "All ranked players · admin tools"
      : "Top players by rating";
    result.players.forEach((player, index) => {
      $("leaderboardList").append(renderPlayer(player, index, result.isAdmin));
    });
    $("leaderboardMessage").textContent = result.players.length
      ? `${result.isAdmin ? "Showing all " : ""}${result.players.length} ranked player${result.players.length === 1 ? "" : "s"} · sorted by rating`
      : "No ranked matches recorded yet.";
    $("adminReports").hidden = !result.isAdmin;
    if (result.isAdmin) await loadReports();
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
