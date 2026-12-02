import { makePopupDraggable } from "./popups.js";

export function createMatchChat({ $, getRole, send, playSound }) {
  let chatMessages = [];
  let unreadChatCount = 0;

  function updateChatUnread() {
    const label = unreadChatCount > 9 ? "9+" : String(unreadChatCount);
    for (const id of ["chatUnread", "endChatUnread"]) {
      const badge = $(id);
      if (!badge) continue;
      badge.hidden = unreadChatCount < 1;
      badge.textContent = label;
    }
  }

  function renderChatMessages() {
    const list = $("chatMessages");
    if (!list) return;
    list.replaceChildren();
    if (!chatMessages.length) {
      const empty = document.createElement("p");
      empty.className = "chat-empty";
      empty.textContent = "Send a message…";
      list.append(empty);
      return;
    }
    const role = getRole();
    for (const item of chatMessages) {
      const row = document.createElement("div");
      const isSelf = item.senderRole === role;
      row.className = `chat-msg ${isSelf ? "is-self" : "is-opp"}`;
      const sender = document.createElement("span");
      sender.className = "chat-msg-sender";
      sender.textContent = isSelf ? "You" : (item.name || "Opponent");
      const body = document.createElement("p");
      body.className = "chat-msg-text";
      body.textContent = item.text;
      row.append(sender, body);
      list.append(row);
    }
    list.scrollTop = list.scrollHeight;
  }

  function positionChatDefault() {
    const popup = $("chatDrawer");
    if (!popup || popup.dataset.positioned === "true") return;
    const width = Math.min(332, window.innerWidth - 24);
    const left = Math.max(12, Math.min(window.innerWidth - width - 12, 20));
    const top = Math.max(76, Math.min(window.innerHeight - 320, 120));
    popup.style.left = `${left}px`;
    popup.style.top = `${top}px`;
    popup.dataset.positioned = "true";
  }

  function setChatOpen(open) {
    const popup = $("chatDrawer");
    if (!popup) return;
    popup.hidden = !open;
    $("chatToggle")?.setAttribute("aria-expanded", String(open));
    $("endChatToggle")?.setAttribute("aria-expanded", String(open));
    if (open) {
      unreadChatCount = 0;
      updateChatUnread();
      positionChatDefault();
      renderChatMessages();
      if (window.innerWidth > 640) $("chatInput")?.focus();
    }
  }

  function resetMatchChat() {
    chatMessages = [];
    unreadChatCount = 0;
    $("chatStatus").textContent = "";
    updateChatUnread();
    renderChatMessages();
    setChatOpen(false);
  }

  function sendChatMessage(rawText) {
    const text = String(rawText ?? "").replace(/\s+/g, " ").trim().slice(0, 160);
    if (!text) return;
    $("chatStatus").textContent = "";
    send({ type: "chat", text });
    if ($("chatInput")) $("chatInput").value = "";
  }

  function appendChatMessage(message) {
    const role = getRole();
    $("chatStatus").textContent = "";
    playSound(message.senderRole === role ? "chatSend" : "chatReceive");
    chatMessages.push({ senderRole: message.senderRole, name: message.name, text: message.text });
    if (chatMessages.length > 60) chatMessages.shift();
    renderChatMessages();
    if ($("chatDrawer")?.hidden && message.senderRole !== role) {
      unreadChatCount++;
      updateChatUnread();
    }
  }

  function bindChatEvents() {
    const popup = $("chatDrawer");
    const handle = $("chatDragHandle");
    if (!popup || !handle) return;

    $("chatToggle").onclick = () => { playSound("uiClick"); setChatOpen(popup.hidden); };
    $("endChatToggle").onclick = () => { playSound("uiClick"); setChatOpen(popup.hidden); };
    $("chatClose").onclick = () => { playSound("uiClick"); setChatOpen(false); };
    $("chatForm").onsubmit = event => {
      event.preventDefault();
      sendChatMessage($("chatInput").value);
    };
    document.querySelectorAll(".chat-quick-btn").forEach(button => {
      button.onclick = () => sendChatMessage(button.dataset.chat);
    });
    makePopupDraggable(handle, popup, "#chatClose");
  }

  return {
    resetMatchChat,
    setChatOpen,
    appendChatMessage,
    bindChatEvents,
  };
}
