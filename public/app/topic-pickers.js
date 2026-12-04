import { selectWeakestTopics } from "../../topic-performance.js";

const TOPIC_PICKER_CONFIG = {
  practice: {
    subjectId: "practiceSubject",
    pickerId: "practiceTopicPicker",
    containerId: "practiceTopics",
    summaryId: "practiceTopicSummary",
  },
  bot: {
    subjectId: "botSubject",
    pickerId: "botTopicPicker",
    containerId: "botTopics",
    summaryId: "botTopicSummary",
  },
};

const SUBJECT_PICKER_CONFIG = {
  practice: {
    subjectId: "practiceSubject",
    pickerId: "practiceSubjectPicker",
    summaryId: "practiceSubjectSummary",
    optionsId: "practiceSubjectOptions",
  },
  bot: {
    subjectId: "botSubject",
    pickerId: "botSubjectPicker",
    summaryId: "botSubjectSummary",
    optionsId: "botSubjectOptions",
  },
};

export function createTopicPickers({
  $,
  getUnits,
  getAllUnits,
  getTopics,
  getModes,
  getAccount,
  getReady,
  msg,
  updateSelectedModeInfo,
  setLobbySection,
  switchCourseForUnit,
  consumePendingDrillParams,
}) {
  let onlineTopicPickerUnit = null;
  const onlineTopicSelections = new Map();

  function updateOnlineTopicSummary() {
    const container = $("onlineTopics");
    const summary = $("onlineTopicSummary");
    const selectedIds = [...container.querySelectorAll("input:checked")].map(input => input.value);
    const availableCount = container.querySelectorAll("input").length;
    summary.textContent = !selectedIds.length
      ? "All topics"
      : selectedIds.length === availableCount
        ? `All ${availableCount}`
        : `${selectedIds.length} selected`;
    if (onlineTopicPickerUnit) onlineTopicSelections.set(onlineTopicPickerUnit, selectedIds);
  }

  function renderOnlineTopicPicker(unit) {
    const container = $("onlineTopics");
    const selectedIds = new Set(onlineTopicSelections.get(unit) || []);
    onlineTopicPickerUnit = unit;
    container.replaceChildren();
    for (const topic of getTopics()[unit] || []) {
      const label = document.createElement("label");
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.value = topic.id;
      checkbox.checked = selectedIds.has(topic.id);
      checkbox.addEventListener("change", updateOnlineTopicSummary);
      label.append(checkbox, document.createTextNode(topic.label));
      container.append(label);
    }
    updateOnlineTopicSummary();
  }

  function updateOnlineTopicPicker() {
    const selectedUnits = [...$("units").querySelectorAll("input:checked")].map(input => input.value);
    const picker = $("onlineTopicPicker");
    const hint = $("onlineTopicHint");
    if (onlineTopicPickerUnit) updateOnlineTopicSummary();
    if (selectedUnits.length !== 1) {
      picker.hidden = true;
      hint.hidden = selectedUnits.length <= 1;
      hint.textContent = "Choose one subject to limit a match to topics you’ve covered.";
      return;
    }
    hint.hidden = true;
    picker.hidden = false;
    if (selectedUnits[0] !== onlineTopicPickerUnit) renderOnlineTopicPicker(selectedUnits[0]);
  }

  function getOnlineTopicScope() {
    const selectedUnits = [...$("units").querySelectorAll("input:checked")];
    if (selectedUnits.length !== 1 ||
        selectedUnits[0].value !== onlineTopicPickerUnit) return [];
    return [...$("onlineTopics").querySelectorAll("input:checked")].map(input => input.value);
  }

  function updateSubjectPicker(kind) {
    const cfg = SUBJECT_PICKER_CONFIG[kind];
    const select = $(cfg?.subjectId);
    const summary = $(cfg?.summaryId);
    const options = $(cfg?.optionsId);
    if (!select || !summary || !options) return;
    summary.textContent = select.selectedOptions[0]?.textContent || "Choose a subject";
    for (const input of options.querySelectorAll("input")) {
      input.checked = input.value === select.value;
    }
  }

  function renderSubjectPicker(kind) {
    const cfg = SUBJECT_PICKER_CONFIG[kind];
    const select = $(cfg?.subjectId);
    const picker = $(cfg?.pickerId);
    const summary = $(cfg?.summaryId);
    const options = $(cfg?.optionsId);
    if (!select || !picker || !summary || !options) return;
    options.replaceChildren();
    for (const option of select.options) {
      const label = document.createElement("label");
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = `${kind}SubjectChoice`;
      radio.value = option.value;
      radio.addEventListener("change", () => {
        select.value = radio.value;
        select.dispatchEvent(new Event("change", { bubbles: true }));
        picker.open = false;
        picker.querySelector("summary").focus({ preventScroll: true });
      });
      label.append(radio, document.createTextNode(option.textContent));
      options.append(label);
    }
    updateSubjectPicker(kind);
  }

  function updateTopicPickerSummary(kind) {
    const cfg = TOPIC_PICKER_CONFIG[kind];
    const container = $(cfg?.containerId);
    const summary = $(cfg?.summaryId);
    if (!container || !summary) return;
    const checkboxes = [...container.querySelectorAll("input:checked")];
    const availableCount = container.querySelectorAll("input").length;
    summary.textContent = !checkboxes.length
      ? "Balanced mix"
      : checkboxes.length === availableCount
        ? `All ${availableCount}`
        : `${checkboxes.length} selected`;
  }

  function renderTopicPicker(kind, presetTopicIds = null) {
    const cfg = TOPIC_PICKER_CONFIG[kind];
    if (!cfg) return;
    const picker = $(cfg.pickerId);
    const container = $(cfg.containerId);
    const subjectSelect = $(cfg.subjectId);
    if (!picker || !container || !subjectSelect) return;
    updateSubjectPicker(kind);
    const selectedIds = presetTopicIds instanceof Set
      ? presetTopicIds
      : new Set([...container.querySelectorAll("input:checked")].map(input => input.value));
    const availableTopics = getTopics()[subjectSelect.value] || [];
    container.replaceChildren();
    picker.hidden = availableTopics.length === 0;
    for (const topic of availableTopics) {
      const label = document.createElement("label");
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.value = topic.id;
      checkbox.checked = selectedIds.has(topic.id);
      checkbox.addEventListener("change", () => updateTopicPickerSummary(kind));
      label.append(checkbox, document.createTextNode(topic.label));
      container.append(label);
    }
    updateTopicPickerSummary(kind);
  }

  function applyTopicSelection(kind, unitKey, topicIds) {
    const cfg = TOPIC_PICKER_CONFIG[kind];
    if (!cfg || !getUnits()[unitKey]) return false;
    $(cfg.subjectId).value = unitKey;
    renderTopicPicker(kind, new Set(topicIds));
    if ($(cfg.pickerId)) $(cfg.pickerId).open = true;
    return true;
  }

  function targetWeakestForMode(kind) {
    const account = getAccount();
    const units = getUnits();
    if (!getReady() || !account) return msg("Connecting…");
    msg();
    const cfg = TOPIC_PICKER_CONFIG[kind];
    const unit = cfg ? $(cfg.subjectId)?.value : null;
    if (!unit || !units[unit]) return msg("Pick a subject first.");
    const pick = selectWeakestTopics(account.topicPerformance || [], { unit });
    if (!pick) {
      return msg("Finish a match first so we can identify your weakest sub-units.");
    }
    applyTopicSelection(kind, pick.unit, pick.topics.map(topic => topic.id));
    const summary = pick.topics
      .map(topic => topic.attempted
        ? `${topic.label} (${Math.round(topic.accuracy * 100)}%)`
        : `${topic.label} (untried)`)
      .join(", ");
    msg(`Targeting ${units[pick.unit]}: ${summary}.`);
  }

  function applyPendingDrill() {
    if (!getReady()) return;
    const drill = consumePendingDrillParams();
    if (!drill) return;
    const { mode, unit, topicIds } = drill;
    const allUnits = getAllUnits ? getAllUnits() : getUnits();
    if (!allUnits[unit]) return;
    if (switchCourseForUnit) switchCourseForUnit(unit);
    setLobbySection(mode);
    applyTopicSelection(mode, unit, topicIds);
    const url = new URL(location.href);
    url.searchParams.delete("drill");
    url.searchParams.delete("unit");
    url.searchParams.delete("topics");
    history.replaceState(null, "", url.pathname + url.search + url.hash);
  }

  function updateSubjectSummary() {
    const selected = [...$("units").querySelectorAll("input:checked")]
      .map(input => input.closest("label").textContent.trim());
    $("selectedSubjectSummary").textContent = selected.length ? selected.join(" · ") : "None selected";
    updateOnlineTopicPicker();
  }

  function buildChips() {
    const units = getUnits();
    const account = getAccount();
    if (onlineTopicPickerUnit && !units[onlineTopicPickerUnit]) {
      onlineTopicPickerUnit = null;
    }
    $("units").innerHTML = Object.entries(units).map(([k, n]) =>
      `<label><input type="checkbox" value="${k}">${n}</label>`).join("");
    const optionHtml = Object.entries(units).map(([k, n]) =>
      `<option value="${k}">${n}</option>`).join("");
    for (const selectId of ["botSubject", "practiceSubject"]) {
      const select = $(selectId);
      if (!select) continue;
      const prev = select.value;
      select.innerHTML = optionHtml;
      if (prev && units[prev]) select.value = prev;
    }
    renderSubjectPicker("bot");
    renderSubjectPicker("practice");
    $("modes").innerHTML = Object.entries(getModes()).map(([k, n]) => {
      const disabled = account?.isGuest && k === "ranked";
      return `<label><input type="radio" name="mode" value="${k}"${k === "casual" ? " checked" : ""}${disabled ? " disabled" : ""}>${n}${disabled ? " · sign in to unlock" : ""}</label>`;
    }).join("");
    renderTopicPicker("practice");
    renderTopicPicker("bot");
    applyPendingDrill();
    updateSubjectSummary();
    updateSelectedModeInfo();
  }

  return {
    buildChips,
    updateOnlineTopicPicker,
    getOnlineTopicScope,
    renderTopicPicker,
    targetWeakestForMode,
    updateSubjectSummary,
  };
}
