import { describeQuestionProcess } from "../question-process.js";
import { createReviewSplitBar } from "../review-splits.js";
import { formatPhysicsNotation } from "../physics-notation.mjs";

export function createQuestionReview({
  $,
  getPhysicsNotation,
  getReviewQuestions,
  getCurrentReviewQuestion,
  getPracticeMode,
  getOpponentName,
  openDiagramPopup,
}) {
  function formatQuestionAnswer(question, value) {
    if (question.t === "m") {
      return formatPhysicsNotation(question.choices[value] ?? "Answer unavailable", getPhysicsNotation());
    }
    return `${value}${question.unit ? ` ${question.unit}` : ""}`;
  }

  function renderPracticeFeedback(result) {
    const currentReviewQuestion = getCurrentReviewQuestion();
    if (!getPracticeMode() || !currentReviewQuestion) return;
    const notation = getPhysicsNotation();
    const outcome = $("practiceOutcome");
    outcome.textContent = result.correct ? "Correct!" : result.timedOut ? "Time's up" : "Not quite";
    outcome.className = `practice-feedback-outcome ${result.correct ? "is-correct" : "is-incorrect"}`;
    $("practiceCorrectAnswer").textContent = formatQuestionAnswer(currentReviewQuestion, currentReviewQuestion.correctAnswer);

    const process = describeQuestionProcess(currentReviewQuestion);
    $("practiceProcessFormula").textContent = formatPhysicsNotation(process.formula, notation);
    const steps = $("practiceProcessSteps");
    steps.replaceChildren();
    for (const step of process.steps) {
      const item = document.createElement("li");
      item.textContent = formatPhysicsNotation(step, notation);
      steps.append(item);
    }

    $("practiceFeedback").hidden = false;
    $("practiceContinue").disabled = false;
    $("clock").hidden = true;
    $("note").textContent = "";
    $("practiceContinue").focus();
  }

  function renderQuestionReview(panel = $("reviewPanel")) {
    const notation = getPhysicsNotation();
    const reviewQuestions = getReviewQuestions();
    panel.replaceChildren();
    reviewQuestions.forEach((question, index) => {
      const item = document.createElement("article");
      item.className = "review-item";
      const heading = document.createElement("h2");
      heading.textContent = `Question ${index + 1}`;
      item.appendChild(heading);

      const prompt = document.createElement("p");
      prompt.className = "review-question";
      prompt.textContent = formatPhysicsNotation(question.prompt, notation);
      item.appendChild(prompt);
      if (question.diagram) {
        const diagramButton = document.createElement("button");
        diagramButton.type = "button";
        diagramButton.className = "btn ghost review-diagram-toggle";
        diagramButton.textContent = "View diagram";
        diagramButton.setAttribute("aria-expanded", "false");
        diagramButton.setAttribute("aria-controls", "diagramDrawer");
        diagramButton.addEventListener("click", () => openDiagramPopup(
          question.diagram,
          `Question ${index + 1} diagram`,
          diagramButton,
        ));
        item.appendChild(diagramButton);
      }

      if (question.t === "m") {
        const choices = document.createElement("ol");
        choices.className = "review-choices";
        question.choices.forEach((choice, choiceIndex) => {
          const option = document.createElement("li");
          option.textContent = formatPhysicsNotation(choice, notation);
          if (choiceIndex === question.correctAnswer) option.className = "correct";
          choices.appendChild(option);
        });
        item.appendChild(choices);
      }

      const splitBar = createReviewSplitBar(question, {
        opponentName: getOpponentName() || "Opponent",
      });
      if (splitBar) item.appendChild(splitBar);

      const playerAnswer = document.createElement("p");
      playerAnswer.className = "review-answer";
      playerAnswer.textContent = `Your answer: ${question.playerAnswer == null ? "No answer submitted" : formatQuestionAnswer(question, question.playerAnswer)}`;
      if (question.playerAnswer != null && question.correctAnswer != null) {
        const correct = question.t === "m"
          ? question.playerAnswer === question.correctAnswer
          : Math.abs(question.playerAnswer - question.correctAnswer) <=
            (question.tolerance || 0) * Math.abs(question.correctAnswer);
        playerAnswer.classList.add(correct ? "correct" : "incorrect");
      }
      item.appendChild(playerAnswer);

      const correctAnswer = document.createElement("p");
      correctAnswer.className = "review-answer correct";
      correctAnswer.textContent = `Correct answer: ${question.correctAnswer == null ? "Unavailable" : formatQuestionAnswer(question, question.correctAnswer)}`;
      item.appendChild(correctAnswer);

      if (question.correctAnswer != null) {
        const process = describeQuestionProcess(question);
        const details = document.createElement("details");
        details.className = "review-process";
        const summary = document.createElement("summary");
        summary.textContent = "View step-by-step process";
        const formula = document.createElement("code");
        formula.className = "review-process-formula";
        formula.textContent = formatPhysicsNotation(process.formula, notation);
        const steps = document.createElement("ol");
        steps.className = "review-process-steps";
        for (const step of process.steps) {
          const stepItem = document.createElement("li");
          stepItem.textContent = formatPhysicsNotation(step, notation);
          steps.append(stepItem);
        }
        details.append(summary, formula, steps);
        item.appendChild(details);
      }
      panel.appendChild(item);
    });
  }

  function toggleQuestionReview(button, panel) {
    if (panel.hidden) renderQuestionReview(panel);
    panel.hidden = !panel.hidden;
    const expanded = !panel.hidden;
    button.setAttribute("aria-expanded", String(expanded));
    button.textContent = expanded ? "Hide question review" : "Review questions";
    if (expanded) panel.scrollIntoView({ block: "start" });
  }

  return {
    renderPracticeFeedback,
    renderQuestionReview,
    toggleQuestionReview,
  };
}
