import { renderProfileBadges, setAvatarFrame } from "../cosmetics-fx.js";

export function createPlayerDirectory({
  $,
  api,
  getAccount,
  getReady,
  getQueued,
  challengeGhost,
}) {
  let playerOffset = 0;
  let playerRequestId = 0;
  let playerSearchTimer = null;
  let reportTargetUsername = null;

  async function togglePlayerBlock(username, currentlyBlocked) {
    return api("/api/blocks", {
      method: "POST",
      body: JSON.stringify({ username, blocked: !currentlyBlocked }),
    });
  }

  function openReportDialog(username) {
    reportTargetUsername = username;
    $("reportTargetLabel").textContent = `Reporting ${username}`;
    $("reportStatus").textContent = "";
    $("reportDetails").value = "";
    $("reportReason").value = "harassment";
    $("reportDialog").showModal();
  }

  async function submitPlayerReport(event) {
    event.preventDefault();
    if (!reportTargetUsername) return;
    const submitButton = $("submitReport");
    submitButton.disabled = true;
    $("reportStatus").textContent = "Submitting report…";
    try {
      await api("/api/reports", {
        method: "POST",
        body: JSON.stringify({
          username: reportTargetUsername,
          reason: $("reportReason").value,
          details: $("reportDetails").value,
        }),
      });
      $("reportStatus").textContent = "Thank you. Your report was sent to the moderation team.";
      $("playersMessage").textContent = "Report submitted.";
      window.setTimeout(() => $("reportDialog").close(), 900);
      reportTargetUsername = null;
    } catch (error) {
      $("reportStatus").textContent = error.message || "Could not submit your report.";
    } finally {
      submitButton.disabled = false;
    }
  }

  function renderDirectoryPlayer(player) {
    const account = getAccount();
    const ready = getReady();
    const queued = getQueued();
    const row = document.createElement("article");
    row.className = "directory-player";

    const identity = document.createElement("div");
    identity.className = "directory-identity";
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
    details.className = "directory-player-details";
    const link = document.createElement("a");
    link.className = "directory-player-name";
    link.href = `/profile/${encodeURIComponent(player.username)}`;
    link.textContent = player.username;
    const stats = document.createElement("span");
    stats.textContent = `${player.stats.games} games · ${player.stats.wins} win${player.stats.wins === 1 ? "" : "s"}` +
      (player.stats.rankedGames ? ` · ${player.stats.rating} Elo` : " · unranked");
    details.append(link, stats);
    if (Array.isArray(player.badges) && player.badges.length) {
      const badgesEl = document.createElement("div");
      badgesEl.className = "profile-badges directory-badges";
      renderProfileBadges(badgesEl, player.badges, { compact: true });
      details.append(badgesEl);
    }
    identity.append(avatar, details);

    const challenge = document.createElement("button");
    challenge.className = "btn ghost directory-challenge";
    challenge.type = "button";
    const canInteract = !player.blockedByMe && !player.blockedByThem && !player.isSelf;
    challenge.textContent = canInteract && player.canGhost ? "Play their ghost" :
      player.blockedByMe || player.blockedByThem ? "Blocked" : player.isSelf ? "Your profile" : "Ghost unavailable";
    challenge.disabled = !canInteract || !player.canGhost || !ready || !account || queued;
    challenge.onclick = () => challengeGhost(player.username);
    const actions = document.createElement("div");
    actions.className = "directory-actions";
    actions.append(challenge);

    const block = document.createElement("button");
    block.className = "btn ghost directory-safety-button";
    block.type = "button";
    block.hidden = player.isSelf;
    const updateBlockButton = () => {
      block.textContent = player.blockedByMe ? "Unblock" : "Block";
      block.disabled = !getAccount();
    };
    updateBlockButton();
    block.addEventListener("click", async () => {
      block.disabled = true;
      try {
        const result = await togglePlayerBlock(player.username, player.blockedByMe);
        player.blockedByMe = result.blocked;
        updateBlockButton();
        challenge.textContent = player.blockedByMe || player.blockedByThem
          ? "Blocked"
          : player.canGhost ? "Play their ghost" : "Ghost unavailable";
        challenge.disabled = player.blockedByMe || player.blockedByThem ||
          !player.canGhost || !getReady() || !getAccount() || getQueued();
        $("playersMessage").textContent = player.blockedByMe
          ? `${player.username} is blocked. They cannot match or chat with you.`
          : `${player.username} is unblocked.`;
        void loadBlockedPlayers();
      } catch (error) {
        $("playersMessage").textContent = error.message;
      } finally {
        updateBlockButton();
      }
    });

    const report = document.createElement("button");
    report.className = "btn ghost directory-safety-button";
    report.type = "button";
    report.textContent = "Report";
    report.disabled = !account || player.isSelf;
    report.onclick = () => openReportDialog(player.username);
    actions.append(block, report);
    row.append(identity, actions);
    return row;
  }

  async function loadPlayers(reset = true) {
    const requestId = ++playerRequestId;
    const search = $("playerSearch").value.trim();
    const offset = reset ? 0 : playerOffset;
    if (reset) {
      playerOffset = 0;
      $("playerList").replaceChildren();
      $("playersMessage").textContent = "Loading players…";
    }
    $("playerLoadMore").disabled = true;
    try {
      const result = await api(`/api/players?search=${encodeURIComponent(search)}&offset=${offset}`);
      if (requestId !== playerRequestId) return;
      result.players.forEach(player => $("playerList").append(renderDirectoryPlayer(player)));
      playerOffset = offset + result.players.length;
      $("playerLoadMore").hidden = !result.hasMore;
      $("playersMessage").textContent = playerOffset
        ? `${playerOffset} player${playerOffset === 1 ? "" : "s"} shown`
        : "No players found.";
    } catch (error) {
      if (requestId === playerRequestId) {
        $("playersMessage").textContent = error.message;
        $("playerLoadMore").hidden = true;
      }
    } finally {
      if (requestId === playerRequestId) $("playerLoadMore").disabled = false;
    }
  }

  async function loadBlockedPlayers() {
    const list = $("blockedPlayerList");
    list.replaceChildren();
    if (!getAccount()) {
      $("blockedPlayersMessage").textContent = "Create a player profile to manage blocked players.";
      return;
    }
    $("blockedPlayersMessage").textContent = "Loading blocked players…";
    try {
      const result = await api("/api/blocks");
      result.players.forEach(player => {
        const item = document.createElement("li");
        const name = document.createElement("span");
        name.textContent = player.username;
        const unblock = document.createElement("button");
        unblock.className = "btn ghost";
        unblock.type = "button";
        unblock.textContent = "Unblock";
        unblock.addEventListener("click", async () => {
          unblock.disabled = true;
          try {
            await togglePlayerBlock(player.username, true);
            await Promise.all([loadBlockedPlayers(), loadPlayers(true)]);
          } catch (error) {
            $("blockedPlayersMessage").textContent = error.message || "Could not unblock this player.";
            unblock.disabled = false;
          }
        });
        item.append(name, unblock);
        list.append(item);
      });
      $("blockedPlayersMessage").textContent = result.players.length
        ? `${result.players.length} blocked player${result.players.length === 1 ? "" : "s"}`
        : "You have not blocked any players.";
    } catch (error) {
      $("blockedPlayersMessage").textContent = error.message || "Could not load blocked players.";
    }
  }

  function bindDirectoryEvents() {
    $("playerSearch").oninput = () => {
      clearTimeout(playerSearchTimer);
      playerSearchTimer = setTimeout(() => { void loadPlayers(true); }, 200);
    };
    $("playerLoadMore").onclick = () => { void loadPlayers(false); };
    $("reportForm").addEventListener("submit", submitPlayerReport);
    $("cancelReport").onclick = () => $("reportDialog").close();
    $("reportDialog").addEventListener("close", () => { reportTargetUsername = null; });
  }

  return {
    openReportDialog,
    togglePlayerBlock,
    loadPlayers,
    loadBlockedPlayers,
    bindDirectoryEvents,
  };
}
