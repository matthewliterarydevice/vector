import { getFormulasForQuestion } from "../question-process.js";
import { formatPhysicsNotation } from "../physics-notation.mjs";
import { renderQuestionDiagram } from "../question-diagrams.mjs";

const DIAGRAM_SIDE_PREFERENCE_KEY = "vector_diagram_side";

export function readDiagramSidePreference() {
  try {
    return localStorage.getItem(DIAGRAM_SIDE_PREFERENCE_KEY) === "side";
  } catch (error) {
    console.warn("Could not read the saved diagram placement preference; diagrams will appear below questions.", error);
    return false;
  }
}

export function makePopupDraggable(handle, popup, closeSelector) {
  let dragging = false, offsetX = 0, offsetY = 0;
  handle.addEventListener("pointerdown", event => {
    if (event.target.closest(closeSelector)) return;
    dragging = true;
    const rect = popup.getBoundingClientRect();
    offsetX = event.clientX - rect.left;
    offsetY = event.clientY - rect.top;
    popup.dataset.positioned = "true";
    handle.classList.add("is-dragging");
    handle.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  handle.addEventListener("pointermove", event => {
    if (!dragging) return;
    const maxLeft = Math.max(8, window.innerWidth - popup.offsetWidth - 8);
    const maxTop = Math.max(70, window.innerHeight - popup.offsetHeight - 8);
    const nextLeft = Math.min(maxLeft, Math.max(8, event.clientX - offsetX));
    const nextTop = Math.min(maxTop, Math.max(70, event.clientY - offsetY));
    popup.style.left = `${nextLeft}px`;
    popup.style.top = `${nextTop}px`;
  });
  const endDrag = event => {
    if (!dragging) return;
    dragging = false;
    handle.classList.remove("is-dragging");
    if (handle.hasPointerCapture(event.pointerId)) handle.releasePointerCapture(event.pointerId);
  };
  handle.addEventListener("pointerup", endDrag);
  handle.addEventListener("pointercancel", endDrag);
}

export function createMatchPopups({
  $,
  getCurrentReviewQuestion,
  getPhysicsNotation,
  renderQuestionReview,
  playSound,
}) {
  let diagramSidePreference = readDiagramSidePreference();
  let activeDiagramTrigger = null;

  function renderFormulaPopup(topic, unitKey) {
    const notation = getPhysicsNotation();
    const sheet = getFormulasForQuestion(topic, unitKey);
    $("formulaTitle").textContent = sheet.label;
    $("formulaConstants").textContent = formatPhysicsNotation(sheet.constants || "", notation);
    $("formulaConstants").hidden = !sheet.constants;
    const list = $("formulaList");
    list.replaceChildren();
    for (const formula of sheet.formulas) {
      const code = document.createElement("code");
      code.textContent = formatPhysicsNotation(formula, notation);
      list.append(code);
    }
  }

  function updateCurrentQuestionNotation() {
    const currentReviewQuestion = getCurrentReviewQuestion();
    if (!currentReviewQuestion) return;
    const notation = getPhysicsNotation();
    $("q").textContent = formatPhysicsNotation(currentReviewQuestion.prompt, notation);
    [...$("chs").querySelectorAll(".ch")].forEach((button, index) => {
      button.textContent = formatPhysicsNotation(currentReviewQuestion.choices[index], notation);
    });
    renderQuestionDiagram($("questionDiagramInline"), currentReviewQuestion.diagram, notation);
    renderQuestionDiagram($("diagramContent"), currentReviewQuestion.diagram, notation);
    renderFormulaPopup(currentReviewQuestion.topic, currentReviewQuestion.unitKey);
    if (!$("reviewPanel").hidden) renderQuestionReview();
  }

  function positionPopupDefault(popup, alignRight = true) {
    if (popup.dataset.positioned === "true") return;
    const width = popup.getBoundingClientRect().width || 320;
    const left = alignRight
      ? Math.max(12, window.innerWidth - width - 20)
      : 12;
    const maxTop = Math.max(76, window.innerHeight - popup.offsetHeight - 8);
    const top = Math.min(120, maxTop);
    popup.style.left = `${left}px`;
    popup.style.top = `${top}px`;
    popup.dataset.positioned = "true";
  }

  function setPopupOpen(popupId, toggleId, open, alignRight = true) {
    const popup = $(popupId);
    popup.hidden = !open;
    $(toggleId).setAttribute("aria-expanded", String(open));
    if (open) positionPopupDefault(popup, alignRight);
  }

  function setFormulaPopupOpen(open) {
    setPopupOpen("formulaDrawer", "formulaToggle", open);
  }

  function openDiagramPopup(diagram, title, trigger) {
    if (activeDiagramTrigger && activeDiagramTrigger !== trigger) {
      activeDiagramTrigger.setAttribute("aria-expanded", "false");
    }
    renderQuestionDiagram($("diagramContent"), diagram, getPhysicsNotation());
    $("diagramTitle").textContent = title;
    $("diagramDrawer").hidden = false;
    trigger.setAttribute("aria-expanded", "true");
    activeDiagramTrigger = trigger;
    positionPopupDefault($("diagramDrawer"), false);
  }

  function closeDiagramPopup() {
    $("diagramDrawer").hidden = true;
    if (activeDiagramTrigger) activeDiagramTrigger.setAttribute("aria-expanded", "false");
    activeDiagramTrigger = null;
  }

  function applyQuestionDiagramPlacement() {
    const beside = diagramSidePreference && Boolean(getCurrentReviewQuestion()?.diagram);
    $("questionCard").classList.toggle("question-diagram-side", beside);
    $("diagramToggle").textContent = diagramSidePreference ? "Show below question" : "Show beside question";
    $("diagramToggle").setAttribute("aria-pressed", String(diagramSidePreference));
  }

  function bindPopupEvents() {
    $("formulaToggle").onclick = () => {
      playSound("uiClick");
      setFormulaPopupOpen($("formulaDrawer").hidden);
    };
    $("formulaClose").onclick = () => {
      playSound("uiClick");
      setFormulaPopupOpen(false);
    };
    $("diagramToggle").onclick = () => {
      if (!getCurrentReviewQuestion()?.diagram) return;
      playSound("uiClick");
      diagramSidePreference = !diagramSidePreference;
      try {
        localStorage.setItem(DIAGRAM_SIDE_PREFERENCE_KEY, diagramSidePreference ? "side" : "below");
      } catch (error) {
        console.warn("Could not save the diagram placement preference; it will apply only until the page is reloaded.", error);
      }
      applyQuestionDiagramPlacement();
    };
    $("diagramClose").onclick = closeDiagramPopup;
    makePopupDraggable($("formulaDragHandle"), $("formulaDrawer"), "#formulaClose");
    makePopupDraggable($("diagramDragHandle"), $("diagramDrawer"), "#diagramClose");
  }

  return {
    renderFormulaPopup,
    updateCurrentQuestionNotation,
    openDiagramPopup,
    closeDiagramPopup,
    applyQuestionDiagramPlacement,
    bindPopupEvents,
  };
}
