export function createRubyFx({
  $,
  getAccount,
  getRole,
  getQuestionIndex,
  getRoundTransitionQuestionIndex,
  playRubyGemTick,
}) {
  const pendingRubyRewards = new Map();

  function showRubyDeltaPill(amount, rect) {
    if (!amount || !rect?.width) return;
    const pill = document.createElement("div");
    pill.className = "ruby-gain-callout";
    pill.setAttribute("aria-hidden", "true");
    pill.innerHTML = `<span class="ruby-gem"></span><strong>+${amount}</strong><span>Rubies</span>`;
    pill.style.left = `${rect.left + rect.width / 2}px`;
    pill.style.top = `${Math.max(54, rect.top - 8)}px`;
    document.body.append(pill);
    setTimeout(() => pill.remove(), 1450);
  }

  function showWalletDeltaBadge(gain) {
    if (!gain || gain <= 0) return;
    const wallet = $("rubyWallet");
    const walletRect = wallet.getBoundingClientRect();
    const badge = document.createElement("span");
    badge.className = "ruby-wallet-delta";
    badge.setAttribute("aria-hidden", "true");
    badge.textContent = `+${gain}`;
    badge.style.left = `${walletRect.left + walletRect.width / 2}px`;
    badge.style.top = `${walletRect.bottom + 6}px`;
    document.body.append(badge);
    setTimeout(() => badge.remove(), 1250);
  }

  function pulseRubyWallet() {
    const wallet = $("rubyWallet");
    wallet.classList.remove("ruby-arrived");
    void wallet.offsetWidth;
    wallet.classList.add("ruby-arrived");
  }

  function updateRubyWallet() {
    const balance = Number($("statRubies").textContent) || 0;
    $("rubyWallet").setAttribute("aria-label", `Open the Ruby shop. Balance: ${balance} Rubies`);
  }

  function applyRubyBalance(balance, { amount = 0, playChime = true, showDelta = true } = {}) {
    const account = getAccount();
    const prevBalance = Number($("statRubies").textContent) || 0;
    const displayedBalance = Math.max(prevBalance, balance);
    $("statRubies").textContent = String(displayedBalance);
    if (account) account.stats.rubies = Math.max(Number(account.stats.rubies) || 0, displayedBalance);
    updateRubyWallet();
    pulseRubyWallet();
    if (playChime) playRubyGemTick(6, true);
    if (showDelta) {
      const gain = amount > 0 ? amount : Math.max(0, displayedBalance - prevBalance);
      showWalletDeltaBadge(gain);
    }
  }

  function animateRubyReward(reward, sourceAvatar) {
    const account = getAccount();
    const target = $("rubyCounterIcon");
    const sourceRect = sourceAvatar?.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const amount = Number(reward.amount) || 0;

    if (sourceRect?.width && amount > 0) {
      showRubyDeltaPill(amount, sourceRect);
    }

    if (!sourceRect?.width || !targetRect.width ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
        typeof Element.prototype.animate !== "function") {
      applyRubyBalance(reward.balance, { amount });
      return;
    }

    const startX = sourceRect.left + sourceRect.width / 2;
    const startY = sourceRect.top + sourceRect.height / 2;
    const endX = targetRect.left + targetRect.width / 2;
    const endY = targetRect.top + targetRect.height / 2;
    const gemCount = 7;
    const startBalance = Number($("statRubies").textContent) || 0;
    const finalBalance = Math.max(startBalance, reward.balance);
    const totalDelta = Math.max(0, finalBalance - startBalance);
    let landed = 0;

    for (let i = 0; i < gemCount; i++) {
      const ruby = document.createElement("span");
      ruby.className = "ruby-gem ruby-flight";
      ruby.setAttribute("aria-hidden", "true");
      ruby.style.left = `${startX - 9}px`;
      ruby.style.top = `${startY - 9}px`;
      document.body.append(ruby);

      const spreadAngle = (Math.PI * 2 * i) / gemCount + (Math.random() - 0.5) * 0.35;
      const burstX = Math.cos(spreadAngle) * (28 + Math.random() * 24);
      const burstY = Math.sin(spreadAngle) * (22 + Math.random() * 18) - 12;
      const dx = endX - startX;
      const dy = endY - startY;

      const flight = ruby.animate([
        { transform: "translate(0, 0) scale(.55) rotate(0deg)", opacity: 0 },
        { transform: `translate(${burstX}px, ${burstY}px) scale(1.3) rotate(18deg)`, opacity: 1, offset: 0.22 },
        { transform: `translate(${dx * 0.56 + burstX * 0.45}px, ${dy * 0.56 + burstY * 0.45 - 26}px) scale(1.1) rotate(-12deg)`, opacity: 1, offset: 0.62 },
        { transform: `translate(${dx}px, ${dy}px) scale(.6) rotate(0deg)`, opacity: 0.95 },
      ], {
        duration: 840,
        delay: i * 85,
        easing: "cubic-bezier(.22,.68,.36,1)",
        fill: "forwards",
      });

      const finish = () => {
        ruby.remove();
        landed++;
        const isFinal = landed === gemCount;
        const stepBalance = isFinal
          ? finalBalance
          : startBalance + Math.round((totalDelta * landed) / gemCount);
        const currentDisplayed = Number($("statRubies").textContent) || 0;
        const nextDisplayed = Math.max(currentDisplayed, stepBalance);
        $("statRubies").textContent = String(nextDisplayed);
        if (account) account.stats.rubies = Math.max(Number(account.stats.rubies) || 0, nextDisplayed);
        updateRubyWallet();
        pulseRubyWallet();
        playRubyGemTick(landed - 1, isFinal);
        if (landed === 1 && amount > 0) showWalletDeltaBadge(amount);
      };
      flight.addEventListener("finish", finish, { once: true });
      flight.addEventListener("cancel", finish, { once: true });
    }
  }

  function tryAnimateRubyReward(qIndex) {
    const reward = pendingRubyRewards.get(qIndex);
    if (!reward || $("roundTransition").hidden || getRoundTransitionQuestionIndex() !== qIndex) return false;
    pendingRubyRewards.delete(qIndex);
    const position = getRole() === "host" ? "Break1" : "Break2";
    animateRubyReward(reward, $(`gameAvatar${position}`).parentElement);
    return true;
  }

  function receiveRubyReward(reward) {
    if (!getAccount() || !Number.isSafeInteger(reward.balance)) return;
    if (!Number.isSafeInteger(reward.questionIndex)) {
      const source = !$("game").hidden
        ? $(`gameAvatar${getRole() === "host" ? 1 : 2}`).parentElement
        : $("accountBtn");
      animateRubyReward(reward, source);
      return;
    }
    pendingRubyRewards.set(reward.questionIndex, reward);
    if (tryAnimateRubyReward(reward.questionIndex)) return;
    if (!$("game").hidden && getQuestionIndex() === reward.questionIndex) return;

    pendingRubyRewards.delete(reward.questionIndex);
    const source = !$("game").hidden
      ? $(`gameAvatar${getRole() === "host" ? 1 : 2}`).parentElement
      : $("accountBtn");
    animateRubyReward(reward, source);
  }

  function flushPendingRubyRewards() {
    const source = !$("game").hidden
      ? $(`gameAvatar${getRole() === "host" ? 1 : 2}`).parentElement
      : $("accountBtn");
    for (const [qIndex, reward] of pendingRubyRewards) {
      pendingRubyRewards.delete(qIndex);
      animateRubyReward(reward, source);
    }
  }

  return {
    updateRubyWallet,
    tryAnimateRubyReward,
    receiveRubyReward,
    flushPendingRubyRewards,
  };
}
