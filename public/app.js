import { createAuthClient } from "@neon/auth";
import { createClipboardDecoyText } from "../clipboard-decoys.js";
import { SHOP_ITEMS } from "../shop-items.js";
import { selectWeakestTopics } from "../topic-performance.js";
import { describeQuestionProcess, getFormulasForQuestion } from "./question-process.js";
import { createReviewSplitBar } from "./review-splits.js";
import {
  applyThemeCosmetics,
  getEmoteConfig,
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
import {
  getQuestionTickIntervalMs,
} from "../question-tick-schedule.js";

const $ = id => document.getElementById(id);
const SVG_NS = "http://www.w3.org/2000/svg";

function svgNode(name, attributes = {}, text) {
  const node = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attributes)) {
    if (value !== undefined && value !== null) node.setAttribute(key, String(value));
  }
  if (text !== undefined) node.textContent = String(text);
  return node;
}

function svgText(svg, x, y, text, className, anchor = "middle") {
  svg.appendChild(svgNode("text", { x, y, class: className, "text-anchor": anchor }, text));
}

function diagramNumber(value, name) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new TypeError(`Question diagram ${name} must be a finite number.`);
  }
  return value;
}

function positiveDiagramNumber(value, name) {
  const number = diagramNumber(value, name);
  if (number <= 0) throw new RangeError(`Question diagram ${name} must be positive.`);
  return number;
}

function formatDiagramNumber(value) {
  return String(Number(value.toFixed(2)));
}

function drawDiagramArrow(svg, x1, y1, x2, y2, className) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const size = 8, halfWidth = 4;
  const baseX = x2 - Math.cos(angle) * size;
  const baseY = y2 - Math.sin(angle) * size;
  const leftX = baseX - Math.sin(angle) * halfWidth;
  const leftY = baseY + Math.cos(angle) * halfWidth;
  const rightX = baseX + Math.sin(angle) * halfWidth;
  const rightY = baseY - Math.cos(angle) * halfWidth;
  svg.appendChild(svgNode("line", { x1, y1, x2, y2, class: className }));
  svg.appendChild(svgNode("polygon", {
    points: `${x2},${y2} ${leftX},${leftY} ${rightX},${rightY}`,
    class: `${className}-head`,
  }));
}

function renderVelocityTimeDiagram(svg, diagram) {
  const duration = positiveDiagramNumber(diagram.duration, "duration");
  const initialVelocity = diagramNumber(diagram.initialVelocity, "initialVelocity");
  const finalVelocity = diagramNumber(diagram.finalVelocity, "finalVelocity");
  const left = 52, right = 326, top = 20, bottom = 128;
  const low = Math.min(0, initialVelocity, finalVelocity);
  const high = Math.max(0, initialVelocity, finalVelocity);
  const padding = Math.max(1, (high - low) * 0.12);
  const minVelocity = low - padding, maxVelocity = high + padding;
  const yForVelocity = velocity => bottom - (velocity - minVelocity) / (maxVelocity - minVelocity) * (bottom - top);
  const zeroY = yForVelocity(0), initialY = yForVelocity(initialVelocity), finalY = yForVelocity(finalVelocity);
  const addArea = (x1, v1, x2, v2, className) => {
    svg.appendChild(svgNode("path", {
      d: `M ${x1} ${zeroY} L ${x1} ${yForVelocity(v1)} L ${x2} ${yForVelocity(v2)} L ${x2} ${zeroY} Z`,
      class: className,
    }));
  };

  if (initialVelocity * finalVelocity < 0) {
    const crossingX = left + (right - left) * -initialVelocity / (finalVelocity - initialVelocity);
    addArea(left, initialVelocity, crossingX, 0, "question-diagram-area-positive");
    addArea(crossingX, 0, right, finalVelocity, "question-diagram-area-negative");
  } else {
    addArea(left, initialVelocity, right, finalVelocity, initialVelocity + finalVelocity < 0
      ? "question-diagram-area-negative"
      : "question-diagram-area-positive");
  }

  svg.appendChild(svgNode("line", { x1: left, y1: top, x2: left, y2: bottom, class: "question-diagram-axis" }));
  svg.appendChild(svgNode("line", { x1: left, y1: zeroY, x2: right, y2: zeroY, class: "question-diagram-axis" }));
  svg.appendChild(svgNode("line", { x1: left, y1: initialY, x2: right, y2: finalY, class: "question-diagram-curve" }));
  svg.appendChild(svgNode("circle", { cx: left, cy: initialY, r: 4, class: "question-diagram-point" }));
  svg.appendChild(svgNode("circle", { cx: right, cy: finalY, r: 4, class: "question-diagram-point" }));
  svgText(svg, left, 14, "v (m/s)", "question-diagram-axis-label", "start");
  svgText(svg, left, 151, "0 s", "question-diagram-tick", "start");
  svgText(svg, right, 151, `${formatDiagramNumber(duration)} s`, "question-diagram-tick", "end");
  svgText(svg, right, 168, "t (s)", "question-diagram-axis-label", "end");
  if (diagram.showValues) {
    const initialLabel = `${initialVelocity > 0 ? "+" : "−"}${formatDiagramNumber(Math.abs(initialVelocity))} m/s`;
    const finalLabel = `${finalVelocity > 0 ? "+" : "−"}${formatDiagramNumber(Math.abs(finalVelocity))} m/s`;
    svgText(svg, left + 8, initialY < (top + bottom) / 2 ? initialY + 16 : initialY - 8, initialLabel, "question-diagram-value", "start");
    svgText(svg, right - 8, finalY < (top + bottom) / 2 ? finalY + 16 : finalY - 8, finalLabel, "question-diagram-value", "end");
  }
}

function renderProjectileDiagram(svg, diagram) {
  const speed = positiveDiagramNumber(diagram.launchSpeed, "launchSpeed");
  if (diagram.knownHeight !== null) positiveDiagramNumber(diagram.knownHeight, "knownHeight");
  if (diagram.knownRange !== null) positiveDiagramNumber(diagram.knownRange, "knownRange");
  if (diagram.knownHeight === null && diagram.knownRange === null) {
    throw new TypeError("Question diagram needs a known height or range.");
  }

  const launchX = 82, launchY = 54, groundY = 130, landingX = 292;
  svg.appendChild(svgNode("line", { x1: 20, y1: launchY, x2: launchX, y2: launchY, class: "question-diagram-surface" }));
  svg.appendChild(svgNode("line", { x1: launchX, y1: launchY, x2: launchX, y2: groundY, class: "question-diagram-surface" }));
  svg.appendChild(svgNode("line", { x1: launchX, y1: groundY, x2: 336, y2: groundY, class: "question-diagram-surface" }));
  svg.appendChild(svgNode("path", { d: `M ${launchX} ${launchY} Q 184 ${launchY} ${landingX} ${groundY}`, class: "question-diagram-trajectory" }));
  svg.appendChild(svgNode("circle", { cx: launchX, cy: launchY, r: 4, class: "question-diagram-point" }));
  svg.appendChild(svgNode("circle", { cx: landingX, cy: groundY, r: 4, class: "question-diagram-point" }));
  drawDiagramArrow(svg, launchX + 6, launchY - 2, launchX + 48, launchY - 2, "question-diagram-resultant");
  svgText(svg, launchX + 28, launchY - 12, `vₓ = ${formatDiagramNumber(speed)} m/s`, "question-diagram-value");

  svg.appendChild(svgNode("line", { x1: 322, y1: launchY, x2: 322, y2: groundY, class: "question-diagram-dimension" }));
  svg.appendChild(svgNode("line", { x1: 316, y1: launchY, x2: 328, y2: launchY, class: "question-diagram-dimension" }));
  svg.appendChild(svgNode("line", { x1: 316, y1: groundY, x2: 328, y2: groundY, class: "question-diagram-dimension" }));
  const heightLabel = diagram.knownHeight === null ? "h = ?" : `h = ${formatDiagramNumber(diagram.knownHeight)} m`;
  svgText(svg, 352, (launchY + groundY) / 2 + 4, heightLabel, "question-diagram-value", "end");

  svg.appendChild(svgNode("line", { x1: launchX, y1: 151, x2: landingX, y2: 151, class: "question-diagram-dimension" }));
  svg.appendChild(svgNode("line", { x1: launchX, y1: 145, x2: launchX, y2: 157, class: "question-diagram-dimension" }));
  svg.appendChild(svgNode("line", { x1: landingX, y1: 145, x2: landingX, y2: 157, class: "question-diagram-dimension" }));
  const rangeLabel = diagram.knownRange === null ? "R = ?" : `R = ${formatDiagramNumber(diagram.knownRange)} m`;
  svgText(svg, (launchX + landingX) / 2, 168, rangeLabel, "question-diagram-value");
  svgText(svg, 336, 179, "schematic, not to scale", "question-diagram-note", "end");
}

function renderVectorAdditionDiagram(svg, diagram) {
  const x = positiveDiagramNumber(diagram.x, "x component");
  const y = positiveDiagramNumber(diagram.y, "y component");
  const originX = 48, originY = 132;
  const scale = Math.min(215 / x, 88 / y);
  const endX = originX + x * scale, endY = originY - y * scale;
  drawDiagramArrow(svg, originX, originY, endX, endY, "question-diagram-resultant");
  drawDiagramArrow(svg, originX, originY, endX, originY, "question-diagram-component");
  drawDiagramArrow(svg, endX, originY, endX, endY, "question-diagram-component");
  svg.appendChild(svgNode("circle", { cx: originX, cy: originY, r: 3, class: "question-diagram-point" }));
  svgText(svg, originX + (endX - originX) / 2, originY + 21, diagram.xLabel, "question-diagram-component-label");
  svgText(svg, endX + 9, originY - (originY - endY) / 2, diagram.yLabel, "question-diagram-component-label", "start");
  svgText(svg, originX + (endX - originX) / 2, endY - 10, diagram.resultLabel, "question-diagram-value");
  svgText(svg, originX, originY + 39, "start", "question-diagram-note", "start");
}

function renderVelocityChangeDiagram(svg, diagram) {
  const initialSpeed = positiveDiagramNumber(diagram.initialSpeed, "initialSpeed");
  const finalSpeed = positiveDiagramNumber(diagram.finalSpeed, "finalSpeed");
  const angleDegrees = diagramNumber(diagram.angleDegrees, "angleDegrees");
  if (angleDegrees < 0 || angleDegrees > 180) {
    throw new RangeError("Question diagram angleDegrees must be between 0 and 180.");
  }
  const originX = 180, originY = 132;
  const scale = 76 / Math.max(initialSpeed, finalSpeed);
  const angle = angleDegrees * Math.PI / 180;
  const initialX = originX + initialSpeed * scale;
  const finalX = originX + finalSpeed * Math.cos(angle) * scale;
  const finalY = originY - finalSpeed * Math.sin(angle) * scale;

  drawDiagramArrow(svg, originX, originY, initialX, originY, "question-diagram-component");
  drawDiagramArrow(svg, originX, originY, finalX, finalY, "question-diagram-resultant");
  drawDiagramArrow(svg, initialX, originY, finalX, finalY, "question-diagram-change");
  svg.appendChild(svgNode("circle", { cx: originX, cy: originY, r: 3, class: "question-diagram-point" }));
  svgText(svg, (originX + initialX) / 2, originY + 21, `vᵢ = ${formatDiagramNumber(initialSpeed)} m/s`, "question-diagram-component-label");
  svgText(svg, finalX + (finalX >= originX ? 8 : -8), finalY - 10, `v_f = ${formatDiagramNumber(finalSpeed)} m/s`, "question-diagram-value", finalX >= originX ? "start" : "end");
  svgText(svg, (initialX + finalX) / 2, (originY + finalY) / 2 - 9, "Δv", "question-diagram-value");
  svgText(svg, originX, originY + 42, `${formatDiagramNumber(angleDegrees)}° turn`, "question-diagram-note", "start");
}

function renderForceDiagram(svg, diagram) {
  if (!Array.isArray(diagram.forces) || diagram.forces.length < 2) {
    throw new TypeError("A force diagram needs at least two forces.");
  }
  const forces = diagram.forces.map((force, index) => {
    if (!force || typeof force.label !== "string" || !force.label) {
      throw new TypeError(`Question diagram force ${index + 1} needs a label.`);
    }
    return {
      ...force,
      x: diagramNumber(force.x, `force ${index + 1} x component`),
      y: diagramNumber(force.y, `force ${index + 1} y component`),
    };
  });
  const maxMagnitude = Math.max(...forces.map(force => Math.hypot(force.x, force.y)));
  if (maxMagnitude === 0) throw new RangeError("Question diagram forces cannot all be zero.");

  const centerX = 180, centerY = 94, scale = 72 / maxMagnitude;
  svg.appendChild(svgNode("line", { x1: 94, y1: 124, x2: 266, y2: 124, class: "question-diagram-surface" }));
  svg.appendChild(svgNode("rect", { x: 164, y: 78, width: 32, height: 32, rx: 4, class: "question-diagram-block" }));
  forces.forEach(force => {
    const endX = centerX + force.x * scale;
    const endY = centerY - force.y * scale;
    drawDiagramArrow(svg, centerX, centerY, endX, endY, "question-diagram-resultant");
    svgText(
      svg,
      endX + (force.x >= 0 ? 8 : -8),
      endY + (force.y >= 0 ? -8 : 16),
      force.label,
      "question-diagram-value",
      force.x >= 0 ? "start" : "end",
    );
  });
}

function renderEnergyTransferDiagram(svg, diagram) {
  for (const key of ["fromLabel", "toLabel", "note"]) {
    if (typeof diagram[key] !== "string" || !diagram[key]) {
      throw new TypeError(`Question diagram ${key} must be a non-empty string.`);
    }
  }
  svg.appendChild(svgNode("rect", { x: 24, y: 51, width: 124, height: 58, rx: 12, class: "question-diagram-block" }));
  svg.appendChild(svgNode("rect", { x: 212, y: 51, width: 124, height: 58, rx: 12, class: "question-diagram-block" }));
  svgText(svg, 86, 84, diagram.fromLabel, "question-diagram-value");
  svgText(svg, 274, 84, diagram.toLabel, "question-diagram-value");
  drawDiagramArrow(svg, 158, 80, 202, 80, "question-diagram-resultant");
  svgText(svg, 180, 143, diagram.note, "question-diagram-note");
}

function renderCollisionDiagram(svg, diagram) {
  const m1 = positiveDiagramNumber(diagram.m1, "m1");
  const m2 = positiveDiagramNumber(diagram.m2, "m2");
  const speed = positiveDiagramNumber(diagram.speed, "speed");
  svgText(svg, 180, 20, "Before collision", "question-diagram-axis-label");
  svg.appendChild(svgNode("line", { x1: 26, y1: 77, x2: 334, y2: 77, class: "question-diagram-surface" }));
  svg.appendChild(svgNode("rect", { x: 56, y: 47, width: 48, height: 28, rx: 4, class: "question-diagram-cart" }));
  svg.appendChild(svgNode("rect", { x: 258, y: 47, width: 48, height: 28, rx: 4, class: "question-diagram-cart" }));
  svgText(svg, 80, 42, `${formatDiagramNumber(m1)} kg`, "question-diagram-value");
  svgText(svg, 282, 42, `${formatDiagramNumber(m2)} kg`, "question-diagram-value");
  drawDiagramArrow(svg, 112, 61, 190, 61, "question-diagram-resultant");
  svgText(svg, 151, 51, `${formatDiagramNumber(speed)} m/s`, "question-diagram-value");
  svgText(svg, 282, 92, "initially at rest", "question-diagram-note");
  drawDiagramArrow(svg, 168, 100, 192, 113, "question-diagram-component");

  svgText(svg, 180, 127, "After collision: carts stick", "question-diagram-axis-label");
  svg.appendChild(svgNode("line", { x1: 26, y1: 174, x2: 334, y2: 174, class: "question-diagram-surface" }));
  svg.appendChild(svgNode("rect", { x: 145, y: 145, width: 70, height: 27, rx: 4, class: "question-diagram-cart" }));
  svgText(svg, 180, 141, "v = ?", "question-diagram-value");
  drawDiagramArrow(svg, 220, 159, 300, 159, "question-diagram-resultant");
}

function renderTorqueArmDiagram(svg, diagram) {
  const distance = positiveDiagramNumber(diagram.distance, "distance");
  const angleDegrees = diagramNumber(diagram.angleDegrees, "angleDegrees");
  if (angleDegrees < 0 || angleDegrees > 180) {
    throw new RangeError("Question diagram angleDegrees must be between 0 and 180.");
  }
  const pivotX = 66, pivotY = 132, endX = 270, endY = pivotY;
  const angle = angleDegrees * Math.PI / 180;
  svg.appendChild(svgNode("line", { x1: 42, y1: 151, x2: 90, y2: 151, class: "question-diagram-surface" }));
  svg.appendChild(svgNode("circle", { cx: pivotX, cy: pivotY, r: 7, class: "question-diagram-point" }));
  svg.appendChild(svgNode("line", { x1: pivotX, y1: pivotY, x2: endX, y2: endY, class: "question-diagram-axis" }));
  svg.appendChild(svgNode("line", { x1: pivotX, y1: 152, x2: endX, y2: 152, class: "question-diagram-dimension" }));
  svgText(svg, (pivotX + endX) / 2, 170, `r = ${formatDiagramNumber(distance)} m`, "question-diagram-value");
  drawDiagramArrow(
    svg,
    endX,
    endY,
    endX + Math.cos(angle) * 54,
    endY - Math.sin(angle) * 54,
    "question-diagram-resultant",
  );
  svgText(svg, endX + 14, endY - 58, `F at ${formatDiagramNumber(angleDegrees)}°`, "question-diagram-value", "start");
  svgText(svg, pivotX, pivotY + 22, "pivot", "question-diagram-note");
}

function renderOscillationDiagram(svg, diagram) {
  const amplitude = positiveDiagramNumber(diagram.amplitude, "amplitude");
  const left = 96, equilibrium = 180, right = 264, trackY = 100;
  svg.appendChild(svgNode("line", { x1: 42, y1: trackY, x2: 318, y2: trackY, class: "question-diagram-axis" }));
  svg.appendChild(svgNode("line", { x1: equilibrium, y1: 42, x2: equilibrium, y2: 146, class: "question-diagram-dimension" }));
  svg.appendChild(svgNode("line", { x1: 56, y1: 67, x2: 56, y2: 133, class: "question-diagram-surface" }));
  svg.appendChild(svgNode("path", {
    d: `M 56 ${trackY} L 66 ${trackY - 10} L 76 ${trackY + 10} L 86 ${trackY - 10} L ${left} ${trackY}`,
    class: "question-diagram-curve",
  }));
  svg.appendChild(svgNode("rect", { x: left - 15, y: trackY - 14, width: 30, height: 28, rx: 5, class: "question-diagram-block" }));
  svg.appendChild(svgNode("line", { x1: left, y1: 139, x2: equilibrium, y2: 139, class: "question-diagram-dimension" }));
  svgText(svg, (left + equilibrium) / 2, 158, `A = ${formatDiagramNumber(amplitude)} m`, "question-diagram-value");
  svgText(svg, equilibrium, 35, "equilibrium", "question-diagram-note");
  svgText(svg, left, 79, "−A", "question-diagram-axis-label");
  svgText(svg, right, 79, "+A", "question-diagram-axis-label");
}

function renderFluidDepthDiagram(svg, diagram) {
  const depth = positiveDiagramNumber(diagram.depth, "depth");
  const left = 118, right = 242, surfaceY = 42, bottomY = 151;
  svg.appendChild(svgNode("path", {
    d: `M ${left} ${surfaceY} L ${left} ${bottomY} L ${right} ${bottomY} L ${right} ${surfaceY}`,
    class: "question-diagram-fluid-container",
  }));
  svg.appendChild(svgNode("rect", {
    x: left + 2, y: surfaceY + 2, width: right - left - 4, height: bottomY - surfaceY - 3,
    class: "question-diagram-fluid",
  }));
  svg.appendChild(svgNode("line", { x1: left - 18, y1: surfaceY, x2: right + 18, y2: surfaceY, class: "question-diagram-surface" }));
  svg.appendChild(svgNode("circle", { cx: 180, cy: bottomY - 2, r: 4, class: "question-diagram-point" }));
  drawDiagramArrow(svg, right + 34, surfaceY + 8, right + 34, bottomY - 6, "question-diagram-component");
  svgText(svg, right + 40, (surfaceY + bottomY) / 2, `h = ${formatDiagramNumber(depth)} m`, "question-diagram-value", "start");
  svgText(svg, 180, 173, "water", "question-diagram-note");
}

function renderQuestionDiagram(container, diagram) {
  container.replaceChildren();
  container.hidden = true;
  if (diagram === undefined || diagram === null) return;
  if (!diagram || typeof diagram !== "object" || Array.isArray(diagram) || typeof diagram.description !== "string") {
    throw new TypeError("Question diagram must be a described object.");
  }

  const titles = {
    "velocity-time": "Velocity-time graph",
    "horizontal-projectile": "Horizontal projectile motion",
    "vector-addition": "Vector addition diagram",
    "velocity-change": "Velocity change diagram",
    "force-diagram": "Free-body diagram",
    "energy-transfer": "Energy transfer diagram",
    "collision-track": "Collision diagram",
    "torque-arm": "Torque diagram",
    oscillation: "Oscillation diagram",
    "fluid-depth": "Fluid depth diagram",
  };
  if (!titles[diagram.type]) throw new TypeError(`Unsupported question diagram type: ${diagram.type}`);
  const svg = svgNode("svg", {
    class: "question-diagram-svg",
    viewBox: "0 0 360 186",
    role: "img",
    "aria-label": diagram.description,
  });
  svg.appendChild(svgNode("title", {}, titles[diagram.type]));
  svg.appendChild(svgNode("desc", {}, diagram.description));

  if (diagram.type === "velocity-time") renderVelocityTimeDiagram(svg, diagram);
  else if (diagram.type === "horizontal-projectile") renderProjectileDiagram(svg, diagram);
  else if (diagram.type === "vector-addition") renderVectorAdditionDiagram(svg, diagram);
  else if (diagram.type === "velocity-change") renderVelocityChangeDiagram(svg, diagram);
  else if (diagram.type === "force-diagram") renderForceDiagram(svg, diagram);
  else if (diagram.type === "energy-transfer") renderEnergyTransferDiagram(svg, diagram);
  else if (diagram.type === "collision-track") renderCollisionDiagram(svg, diagram);
  else if (diagram.type === "torque-arm") renderTorqueArmDiagram(svg, diagram);
  else if (diagram.type === "oscillation") renderOscillationDiagram(svg, diagram);
  else renderFluidDepthDiagram(svg, diagram);

  container.replaceChildren(svg);
  container.hidden = false;
}

const PRACTICE_TIMER_PRESETS = Object.freeze([
  Object.freeze({ value: "standard", label: "Standard (30s / 60s / 120s)" }),
  Object.freeze({ value: "none", label: "No timer" }),
  Object.freeze({ value: "30", label: "30 seconds per question" }),
  Object.freeze({ value: "60", label: "60 seconds per question" }),
  Object.freeze({ value: "90", label: "90 seconds per question" }),
  Object.freeze({ value: "120", label: "2 minutes per question" }),
  Object.freeze({ value: "180", label: "3 minutes per question" }),
]);
let ws, role = null, names = {}, units = {}, topics = {}, modes = {}, mine = null, questionIndex = null, deadlineAt = null, graceEndsAt = null, timer = null, ready = false;
let account = null, authMode = "login", queued = false, countdownTimer = null;
let reportTargetUsername = null, endOpponentUsername = null, endOpponentBlocked = false;
let onlineTopicPickerUnit = null;
const onlineTopicSelections = new Map();
let authEnabled = false, authClient = null, authSessionActive = false, profileSetupRequired = false, audioContext = null;
let audioMasterGain = null, effectsAudioGain = null, tickAudioGain = null;
let reviewQuestions = [], currentReviewQuestion = null, matchAvatars = {}, matchAvatarFrames = {}, matchPlayerCosmetics = {}, opponentFinished = false, lastAnswerMessage = "";
let suddenDeathInterval = null, suddenDeathActive = false, ownMatchFinished = false, practiceMode = false;
let laughReactionTimer = null, roundTransitionTimer = null;
let questionTickTimer = null, questionTickAt = null;
let questionWarningPlayed = false;
let questionStartingScores = { host: 0, guest: 0 };
let matchTotal = 5, roundPips = { host: [], guest: [] };
let questionDurationMs = null, graceDurationMs = null, wrongShakeTimer = null;
let roundTransitionQuestionIndex = null, pendingRubyRewards = new Map();
let activeDiagramTrigger = null;
let lastRunId = null;
let pendingChallengeRunId = new URLSearchParams(location.search).get("run");
let pendingDrillParams = (() => {
  const params = new URLSearchParams(location.search);
  const mode = params.get("drill");
  if (mode !== "practice" && mode !== "bot") return null;
  const unit = params.get("unit") || "";
  const topicIds = String(params.get("topics") || "").split(",").map(s => s.trim()).filter(Boolean);
  return { mode, unit, topicIds };
})();
let soundEnabled = true;
let effectsVolume = readVolumePreference("vector_effects_volume", 0.8);
let tickVolume = readVolumePreference("vector_tick_volume", 0.55);
let playerOffset = 0, playerRequestId = 0, playerSearchTimer = null;
let queueActivityTimer = null;
try { soundEnabled = localStorage.getItem("vector_sound") !== "off"; } catch {}

function readVolumePreference(key, fallback) {
  try {
    const stored = localStorage.getItem(key);
    if (stored === null) return fallback;
    const value = Number(stored);
    return Number.isFinite(value) ? Math.max(0, Math.min(100, value)) / 100 : fallback;
  } catch {
    return fallback;
  }
}

async function getAuthToken() {
  const { data, error } = await authClient.getSession();
  if (error) throw new Error(error.message || "Could not retrieve the sign-in session.");
  return data?.session?.token ?? null;
}

function updateSoundToggle() {
  const label = soundEnabled ? "Mute sound" : "Unmute sound";
  $("soundToggle").setAttribute("aria-label", label);
  $("soundToggle").title = label;
  $("soundToggle").setAttribute("aria-pressed", String(soundEnabled));
}

function applyAudioVolumes() {
  if (!audioContext || !audioMasterGain) return;
  const now = audioContext.currentTime;
  audioMasterGain.gain.setTargetAtTime(soundEnabled ? 1 : 0, now, 0.02);
  effectsAudioGain.gain.setTargetAtTime(effectsVolume, now, 0.02);
  tickAudioGain.gain.setTargetAtTime(tickVolume, now, 0.02);
}

function ensureAudioContext() {
  const AudioContextType = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextType) return false;
  audioContext ||= new AudioContextType();
  if (!audioMasterGain) {
    audioMasterGain = audioContext.createGain();
    effectsAudioGain = audioContext.createGain();
    tickAudioGain = audioContext.createGain();
    effectsAudioGain.connect(audioMasterGain);
    tickAudioGain.connect(audioMasterGain);
    audioMasterGain.connect(audioContext.destination);
  }
  applyAudioVolumes();
  if (audioContext.state === "suspended") audioContext.resume();
  return true;
}

function clearQuestionTicks() {
  clearTimeout(questionTickTimer);
  questionTickTimer = null;
  questionTickAt = null;
}

function scheduleQuestionTick() {
  clearTimeout(questionTickTimer);
  questionTickTimer = null;
  if (mine !== null || deadlineAt === null || document.visibilityState !== "visible") return;

  const now = performance.now();
  const deadline = graceEndsAt ?? deadlineAt;
  const remaining = deadline - now;
  if (remaining <= 0) {
    clearQuestionTicks();
    return;
  }

  if (questionTickAt === null) {
    questionTickAt = now + getQuestionTickIntervalMs(remaining);
  }
  const scheduledAt = questionTickAt;
  questionTickTimer = setTimeout(() => {
    questionTickTimer = null;
    const tickNow = performance.now();
    const currentDeadline = graceEndsAt ?? deadlineAt;
    const tickRemaining = currentDeadline === null ? 0 : currentDeadline - tickNow;
    if (mine !== null || tickRemaining <= 0 || document.visibilityState !== "visible") {
      clearQuestionTicks();
      return;
    }

    playSound("tick");
    const nextInterval = getQuestionTickIntervalMs(tickRemaining);
    const nextAt = scheduledAt + nextInterval;
    questionTickAt = nextAt > tickNow ? nextAt : tickNow + nextInterval;
    scheduleQuestionTick();
  }, Math.max(0, scheduledAt - now));
}

function restartQuestionTickSchedule() {
  clearQuestionTicks();
  scheduleQuestionTick();
}

function playSound(kind) {
  if (!soundEnabled || !audioContext) return;
  const now = audioContext.currentTime;
  const output = kind === "tick"
    ? tickAudioGain || audioContext.destination
    : effectsAudioGain || audioContext.destination;
  if (kind === "tick") {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = 1046.5;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.035, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    oscillator.connect(gain);
    gain.connect(output);
    oscillator.start(now);
    oscillator.stop(now + 0.05);
    return;
  }
  if (kind === "vs") {
    const duration = 0.65;
    const buffer = audioContext.createBuffer(1, audioContext.sampleRate * duration, audioContext.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let index = 0; index < samples.length; index++) samples[index] = Math.random() * 2 - 1;

    const source = audioContext.createBufferSource();
    const filter = audioContext.createBiquadFilter();
    const gain = audioContext.createGain();
    source.buffer = buffer;
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(500, now);
    filter.frequency.exponentialRampToValueAtTime(3200, now + 0.2);
    filter.frequency.exponentialRampToValueAtTime(650, now + duration);
    filter.Q.value = 0.8;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.12, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(output);
    source.start(now);
    source.stop(now + duration);
    return;
  }

  const tones = {
    countdown: [880],
    question: [520],
    answerSubmit: [784],
    answerCorrect: [740, 988],
    answerIncorrect: [330, 247],
    opponentCorrect: [587, 784],
    opponentIncorrect: [294, 220],
    warning: [659, 440],
    timeout: [392, 311, 247],
    roundTransition: [523, 659, 784],
    win: [523, 659, 784, 1047, 1318],
    loss: [392, 349, 311, 262],
  }[kind] || [];
  tones.forEach((frequency, index) => {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const onset = now + index * (kind === "win" || kind === "loss" ? 0.14 : 0.1);
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, onset);
    gain.gain.exponentialRampToValueAtTime(kind.startsWith("opponent") ? 0.07 : 0.12, onset + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, onset + (kind === "win" || kind === "loss" ? 0.28 : 0.16));
    oscillator.connect(gain);
    gain.connect(output);
    oscillator.start(onset);
    oscillator.stop(onset + 0.21);
  });
}

document.addEventListener("pointerdown", () => {
  if (!soundEnabled) return;
  ensureAudioContext();
});

document.addEventListener("keydown", () => {
  if (!soundEnabled) return;
  ensureAudioContext();
});

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") scheduleQuestionTick();
  else clearQuestionTicks();
});

document.addEventListener("copy", event => {
  if (practiceMode) return;
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || !event.clipboardData) return;
  const range = selection.getRangeAt(0);
  const questionText = $("q");
  const choices = $("chs");
  const isQuizText = node => questionText.contains(node) || choices.contains(node);
  if (!isQuizText(range.startContainer) || !isQuizText(range.endContainer)) return;

  const displayedTexts = [
    questionText.textContent,
    ...Array.from(choices.querySelectorAll(".ch"), button => button.textContent),
  ];
  const copiedText = createClipboardDecoyText(selection.toString(), displayedTexts);
  if (copiedText === selection.toString()) return;
  event.clipboardData.setData("text/plain", copiedText);
  event.preventDefault();
});

function show(id) {
  document.body.dataset.s = id;
  for (const s of ["lobby", "wait", "matchup", "game", "end"]) $(s).hidden = s !== id;
  if (id !== "end") closeDiagramPopup();
  window.scrollTo(0, 0);
}
function setLobbySection(section) {
  const sections = {
    online: ["onlineTab", "onlineSection"],
    bot: ["botTab", "botSection"],
    players: ["playersTab", "playersSection"],
    practice: ["practiceTab", "practiceSection"],
  };
  for (const [name, [tabId, sectionId]] of Object.entries(sections)) {
    const selected = name === section;
    $(tabId).classList.toggle("active", selected);
    $(tabId).setAttribute("aria-selected", String(selected));
    $(sectionId).hidden = !selected;
  }
  $("matchUnitControls").hidden = section === "bot" || section === "practice";
  $("matchUnitControls").open = section === "online";
  if (section === "players") {
    void loadPlayers(true);
    void loadBlockedPlayers();
  }
}
function msg(t) { $("msg").textContent = t || ""; }
function send(o) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); }
function fmt(ms) { const s = ms / 1000; return Math.floor(s / 60) + ":" + (s % 60).toFixed(1).padStart(4, "0"); }
function opp() { return role === "host" ? "guest" : "host"; }
function playerName() { return account.username; }

function setMatchupAvatar(side, src, name) {
  const image = $(`match${side}Avatar`);
  const fallback = $(`match${side}Fallback`);
  setAvatarFrame(image.parentElement, matchAvatarFrames[side.toLowerCase()]);
  fallback.textContent = name.slice(0, 1).toUpperCase();
  image.onerror = () => {
    image.hidden = true;
    fallback.hidden = false;
  };
  image.hidden = !src;
  fallback.hidden = Boolean(src);
  if (src) image.src = src;
  else image.removeAttribute("src");
}

function setGameAvatar(position, src, name, frameId) {
  const image = $(`gameAvatar${position}`);
  const fallback = $(`gameFallback${position}`);
  setAvatarFrame(image.parentElement, frameId);
  fallback.textContent = name.slice(0, 1).toUpperCase();
  image.onerror = () => {
    image.hidden = true;
    fallback.hidden = false;
  };
  image.hidden = !src;
  fallback.hidden = Boolean(src);
  if (src) image.src = src;
  else image.removeAttribute("src");
}

function clearSuddenDeath() {
  clearInterval(suddenDeathInterval);
  suddenDeathInterval = null;
  suddenDeathActive = false;
  $("suddenDeathCard").hidden = true;
  $("clock").hidden = ownMatchFinished;
}

function hideRoundTransition() {
  clearInterval(roundTransitionTimer);
  roundTransitionTimer = null;
  $("roundTransition").hidden = true;
  roundTransitionQuestionIndex = null;
}

function playRubyGemTick(stepIndex = 0, isFinal = false) {
  if (!soundEnabled || !audioContext) return;
  if (audioContext.state === "suspended") void audioContext.resume().catch(() => {});
  const now = audioContext.currentTime;
  const scale = [1046.5, 1174.66, 1318.51, 1567.98, 1760.0, 1975.53, 2093.0, 2349.32];
  const baseFreq = scale[Math.min(stepIndex, scale.length - 1)];

  const osc = audioContext.createOscillator();
  const overtone = audioContext.createOscillator();
  const gain = audioContext.createGain();
  osc.type = "triangle";
  osc.frequency.value = baseFreq;
  overtone.type = "sine";
  overtone.frequency.value = baseFreq * 2;

  const peak = isFinal ? 0.036 : 0.024;
  const dur = isFinal ? 0.22 : 0.12;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peak, now + 0.009);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  const overtoneGain = audioContext.createGain();
  overtoneGain.gain.value = 0.35;
  osc.connect(gain);
  overtone.connect(overtoneGain);
  overtoneGain.connect(gain);
  gain.connect(effectsAudioGain || audioContext.destination);
  osc.start(now);
  overtone.start(now);
  osc.stop(now + dur + 0.02);
  overtone.stop(now + dur + 0.02);
}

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

function applyRubyBalance(balance, { amount = 0, playChime = true, showDelta = true } = {}) {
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

function updateRubyWallet() {
  const balance = Number($("statRubies").textContent) || 0;
  $("rubyWallet").setAttribute("aria-label", `Open the Ruby shop. Balance: ${balance} Rubies`);
}

function animateRubyReward(reward, sourceAvatar) {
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

function tryAnimateRubyReward(questionIndex) {
  const reward = pendingRubyRewards.get(questionIndex);
  if (!reward || $("roundTransition").hidden || roundTransitionQuestionIndex !== questionIndex) return false;
  pendingRubyRewards.delete(questionIndex);
  const position = role === "host" ? "Break1" : "Break2";
  animateRubyReward(reward, $(`gameAvatar${position}`).parentElement);
  return true;
}

function receiveRubyReward(reward) {
  if (!account || !Number.isSafeInteger(reward.balance)) return;
  if (!Number.isSafeInteger(reward.questionIndex)) {
    const source = !$("game").hidden
      ? $(`gameAvatar${role === "host" ? 1 : 2}`).parentElement
      : $("accountBtn");
    animateRubyReward(reward, source);
    return;
  }
  pendingRubyRewards.set(reward.questionIndex, reward);
  if (tryAnimateRubyReward(reward.questionIndex)) return;
  if (!$("game").hidden && questionIndex === reward.questionIndex) return;

  pendingRubyRewards.delete(reward.questionIndex);
  const source = !$("game").hidden
    ? $(`gameAvatar${role === "host" ? 1 : 2}`).parentElement
    : $("accountBtn");
  animateRubyReward(reward, source);
}

function flushPendingRubyRewards() {
  const source = !$("game").hidden
    ? $(`gameAvatar${role === "host" ? 1 : 2}`).parentElement
    : $("accountBtn");
  for (const [questionIndex, reward] of pendingRubyRewards) {
    pendingRubyRewards.delete(questionIndex);
    animateRubyReward(reward, source);
  }
}

function animateRoundScore(element, from, to, total) {
  const start = Number.isFinite(from) ? from : to;
  const formatScore = score => `${score}/${total}`;
  element.textContent = formatScore(start);
  if (start === to || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    element.textContent = formatScore(to);
    return;
  }
  const startedAt = performance.now();
  const duration = 600;
  const update = now => {
    const progress = Math.min(1, (now - startedAt) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    element.textContent = formatScore(Math.round(start + (to - start) * eased));
    if (progress < 1) requestAnimationFrame(update);
  };
  requestAnimationFrame(update);
}

function renderRoundPips() {
  if (!role || !$("pips1") || !$("pips2")) return;
  const sideRoles = [[$("pips1"), role], [$("pips2"), opp()]];
  for (const [container, sideRole] of sideRoles) {
    container.replaceChildren();
    const entries = roundPips[sideRole] || [];
    for (let i = 0; i < matchTotal; i++) {
      const pip = document.createElement("span");
      const status = entries[i];
      pip.className = "round-pip";
      if (status === "correct") pip.classList.add("is-correct");
      else if (status === "wrong") pip.classList.add("is-wrong");
      else if (status === "timeout") pip.classList.add("is-timeout");
      else if (i === questionIndex) pip.classList.add("is-active");
      container.append(pip);
    }
  }
}

function showRoundTransition(nextQuestion, total, scores, previousScores, correctAnswers, durationMs, tiebreaker = false, timedOutAnswers = null, final = false) {
  clearInterval(roundTransitionTimer);
  $("roundTransitionKicker").textContent = final ? "FINAL SCORE" : "SCORE UPDATE";
  $("roundNextLabel").textContent = final ? "MATCH COMPLETE" : "UP NEXT";
  setGameAvatar("Break1", matchAvatars[role], names[role], matchAvatarFrames[role]);
  setGameAvatar("Break2", matchAvatars[opp()], names[opp()], matchAvatarFrames[opp()]);
  setPlayerBanner($("gameAvatarBreak1").closest(".round-transition-player"), matchPlayerCosmetics[role]?.banner || null);
  setPlayerBanner($("gameAvatarBreak2").closest(".round-transition-player"), matchPlayerCosmetics[opp()]?.banner || null);
  $("roundPlayer1").textContent = names[role];
  $("roundPlayer2").textContent = names[opp()];
  for (const [index, playerRole] of [[1, role], [2, opp()]]) {
    const player = $(`roundScore${index}`).parentElement;
    const correct = correctAnswers[playerRole];
    const timedOut = Boolean(timedOutAnswers?.[playerRole]);
    const result = $(`roundResult${index}`);
    player.classList.toggle("scored", correct);
    result.className = `round-player-result ${correct ? "correct" : "incorrect"}`;
    result.textContent = correct ? "CORRECT" : timedOut ? "RAN OUT OF TIME" : "INCORRECT";
    animateRoundScore(
      $(`roundScore${index}`),
      previousScores[playerRole],
      scores[playerRole],
      total,
    );
  }
  $("roundNextQuestion").textContent = final
    ? "FINAL RESULTS"
    : tiebreaker
      ? `TIEBREAKER · QUESTION ${nextQuestion} / ${total}`
      : `QUESTION ${nextQuestion} / ${total}`;
  $("roundTransition").hidden = false;
  requestAnimationFrame(() => tryAnimateRubyReward(roundTransitionQuestionIndex));
  const nextAt = performance.now() + durationMs;
  const updateCountdown = () => {
    const remaining = Math.max(0, nextAt - performance.now());
    const count = Math.ceil(remaining / 1_000);
    $("roundTransitionCountdown").textContent = count > 0 ? String(Math.min(3, count)) : "";
    if (!remaining) {
      clearInterval(roundTransitionTimer);
      roundTransitionTimer = null;
    }
  };
  updateCountdown();
  roundTransitionTimer = setInterval(updateCountdown, 50);
}

function startSuddenDeathCountdown(durationMs, remainingRole) {
  clearSuddenDeath();
  suddenDeathActive = true;
  $("clock").hidden = true;
  $("suddenDeathMessage").textContent = role === remainingRole
    ? "Finish your remaining questions before time runs out."
    : `${names[remainingRole]} has until this timer expires to finish.`;
  $("suddenDeathCard").hidden = false;
  const deadline = performance.now() + durationMs;
  const update = () => {
    const seconds = Math.ceil(Math.max(0, deadline - performance.now()) / 1000);
    $("suddenDeathClock").textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  };
  update();
  suddenDeathInterval = setInterval(update, 100);
}

function showLaughReaction(name, emoteId = null) {
  clearTimeout(laughReactionTimer);
  const emote = getEmoteConfig(emoteId);
  $("gameReaction").textContent = `${name} ${emote.reactionText}`;
  $("gameReaction").hidden = false;
  triggerEmoteBurst(emoteId, document.body);
  laughReactionTimer = setTimeout(() => {
    $("gameReaction").hidden = true;
  }, 2500);
}

function updateGameProgress(progress, scores, total) {
  const otherRole = opp();
  const ownProgress = progress[role];
  const otherProgress = progress[otherRole];
  $("s1").textContent = `${scores[role]}/${total}`;
  $("s2").textContent = `${scores[otherRole]}/${total}`;
  opponentFinished = !practiceMode && otherProgress >= total;
  ownMatchFinished = ownProgress >= total;
  $("waitingReviewToggle").hidden = !ownMatchFinished || reviewQuestions.length === 0;
  $("questionCard").hidden = ownMatchFinished;
  $("waitingCard").hidden = !ownMatchFinished;
  $("clock").hidden = ownMatchFinished || suddenDeathActive;
  if (ownMatchFinished) {
    clearInterval(timer);
    clearQuestionTicks();
    $("waitingTitle").textContent = practiceMode ? "Practice complete" : "All questions answered";
    $("waitingMessage").textContent = practiceMode
      ? `Final score: ${scores[role]}/${total}`
      : `Waiting for ${names[otherRole]} to finish.`;
    lastAnswerMessage = "";
  } else if (!practiceMode && opponentFinished) {
    $("note").textContent = `${names[otherRole]} answered all questions; keep going.`;
  }
}

function updateMatchControls() {
  const canPlay = ready && Boolean(account);
  $("create").disabled = !canPlay || queued;
  $("join").disabled = !canPlay || queued;
  $("queueBtn").disabled = !canPlay;
  $("botMatchBtn").disabled = !canPlay || queued;
  $("practiceBtn").disabled = !canPlay || queued;
  document.querySelectorAll("#units input, #onlineTopics input")
    .forEach(input => { input.disabled = queued; });
  if ($("acceptChallengeBtn")) {
    $("acceptChallengeBtn").disabled = !canPlay || queued || !pendingChallengeRunId;
  }
  document.querySelectorAll("[data-ghost-username]").forEach(button => {
    button.disabled = !canPlay || queued || button.dataset.canGhost !== "true";
  });
  $("queueBtn").textContent = queued ? "Cancel quick-match search" : "Find a quick match";
  $("conn").hidden = ready && canPlay && !account.isGuest;
  $("conn").textContent = !ready ? "Connecting…" : !canPlay ? "Creating your guest profile…" :
    account.isGuest ? "Guest mode · Sign in to unlock Ranked." : "";
}

function resetRematch() {
  $("rematchBtn").hidden = true;
  $("rematchBtn").disabled = false;
  $("rematchBtn").textContent = "Rematch";
  $("rematchStatus").textContent = "";
}

function updateSelectedModeInfo() {
  const selectedMode = document.querySelector("#modes input:checked")?.value;
  const ratingInfo = $("rankedRatingInfo");
  ratingInfo.hidden = selectedMode !== "ranked";
  if (selectedMode === "ranked") {
    ratingInfo.textContent = account?.isGuest
      ? "Sign in to unlock Ranked matches."
      : account
      ? `Your Ranked rating: ${account.stats.rating} Elo`
      : "Sign in to see your Ranked rating.";
  }
  updateOnlineTopicPicker();
}

function renderDirectoryPlayer(player) {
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
    block.disabled = !account;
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
        !player.canGhost || !ready || !account || queued;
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

async function togglePlayerBlock(username, currentlyBlocked) {
  return api("/api/blocks", {
    method: "POST",
    body: JSON.stringify({ username, blocked: !currentlyBlocked }),
  });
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
  if (!account) {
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

function challengeGhost(username) {
  if (!ready || !account) return msg("Connecting…");
  const units = [...document.querySelectorAll("#units input:checked")]
    .map(input => input.value).join("");
  if (!units) return msg("Pick at least one subject before challenging a ghost.");
  msg();
  send({ type: "ghost", username, units });
}

async function api(path, options = {}) {
  const headers = new Headers({ "Content-Type": "application/json", ...(options.headers || {}) });
  if (authEnabled && authClient && authSessionActive) {
    const token = await getAuthToken();
    if (!token) {
      authSessionActive = false;
      throw new Error("Neon Auth did not provide a session token. Please sign in again.");
    }
    headers.set("Authorization", `Bearer ${token}`);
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

async function completeAccountDeletion(token) {
  const response = await fetch("/api/account/deletion/complete", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token }),
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || "Could not complete account deletion.");
}

function showAccount(user) {
  account = user;
  const signedIn = Boolean(user);
  const rubies = user ? Number(user.stats?.rubies) || 0 : 0;
  $("statRubies").textContent = String(rubies);
  if (user && user.stats) user.stats.rubies = rubies;
  updateRubyWallet();
  setAvatarFrame($("accountBtn"), user?.equippedFrame || null);
  setAvatarFrame($("profileAvatar").parentElement, user?.equippedFrame || null);
  renderProfileBadges($("profileMenuBadges"), user?.equippedBadges || [], { compact: true });
  applyThemeCosmetics(user?.equippedCosmetics);
  $("laughButton").textContent = getEmoteConfig(user?.equippedCosmetics?.emote).buttonLabel;
  $("signedOutView").hidden = signedIn;
  $("signedInView").hidden = !signedIn;
  $("guestAuthNotice").hidden = true;
  if (signedIn) {
    $("profileName").textContent = user.username;
    $("profileCaption").textContent = user.isGuest ? "Guest profile · saved in this browser" : "Player profile";
    $("profileLink").href = `/profile/${encodeURIComponent(user.username)}`;
    $("profileFallback").textContent = user.username.slice(0, 1).toUpperCase();
    $("avatarFallback").textContent = user.username.slice(0, 1).toUpperCase();
    $("statGames").textContent = user.stats.games;
    $("statWins").textContent = user.stats.wins;
    $("statLosses").textContent = user.stats.losses;
    $("statDraws").textContent = user.stats.draws;
    const streak = Number(user.stats.winStreak) || 0;
    const bestStreak = Number(user.stats.bestWinStreak) || 0;
    $("accountStreakBanner").hidden = streak < 1 && bestStreak < 1;
    $("statWinStreak").textContent = String(streak);
    $("statBestStreak").textContent = bestStreak > streak ? `Best: ${bestStreak}` : "";
    $("lobbyStreakPill").hidden = streak < 1;
    $("lobbyWinStreak").textContent = String(streak);
    $("statRubies").textContent = String(rubies);
    $("statRating").textContent = user.stats.rating;
    $("rankedRecord").textContent = `${user.stats.rankedWins} wins \u00b7 ${user.stats.rankedLosses} losses`;
    $("guestNote").hidden = !user.isGuest;
    $("guestLinkAccount").hidden = !user.isGuest;
    $("editAvatar").hidden = Boolean(user.isGuest);
    $("rankedSummary").hidden = Boolean(user.isGuest);
    $("deleteAccount").hidden = false;
    $("deleteAccount").textContent = user.isGuest ? "Delete guest data" : "Delete account";
    $("logout").hidden = Boolean(user.isGuest);
    for (const imgId of ["avatarImage", "profileAvatar"]) {
      const img = $(imgId);
      img.hidden = !user.avatar;
      if (user.avatar) img.src = user.avatar;
    }
    $("profileFallback").hidden = Boolean(user.avatar);
    $("avatarFallback").hidden = Boolean(user.avatar);
  } else {
    $("guestNote").hidden = true;
    $("guestLinkAccount").hidden = true;
    $("avatarImage").hidden = true;
    $("avatarFallback").hidden = false;
    $("avatarFallback").textContent = "?";
  }
  updateSelectedModeInfo();
  updateMatchControls();
}

async function refreshAccount() {
  try {
    if (authEnabled) {
      authSessionActive = false;
      const { data, error } = await authClient.getSession();
      if (error) throw new Error(error.message || "Could not restore your sign-in session.");
      authSessionActive = Boolean(data?.user);
      if (!data?.user) {
        profileSetupRequired = false;
        return showAccount((await api("/api/me")).user);
      }
      try {
        showAccount((await api("/api/me")).user);
      } catch (profileError) {
        if (profileError.status !== 404) throw profileError;
        const username = String(data.user.name || "").trim();
        try {
          if (!/^[A-Za-z0-9_-]{3,16}$/.test(username)) {
            throw new Error("Choose a player username to finish setting up your profile.");
          }
          showAccount((await api("/api/profile/claim", {
            method: "POST",
            body: JSON.stringify({ username }),
          })).user);
          profileSetupRequired = false;
        } catch (claimError) {
          if (claimError.status !== 403 && claimError.status !== 409 && !/Choose a player username/.test(claimError.message)) {
            throw claimError;
          }
          profileSetupRequired = true;
          showAccount(null);
          setAuthMode("register");
          $("authMsg").textContent = claimError.message;
        }
      }
      return;
    }
    showAccount((await api("/api/me")).user);
  } catch (error) {
    if (!authEnabled) authSessionActive = false;
    showAccount(null);
    if (authEnabled && error.message !== "Not signed in.") $("authMsg").textContent = error.message;
  }
}

async function submitAuth() {
  const username = $("username").value.trim();
  const email = $("email").value.trim();
  const password = $("password").value;
  $("authMsg").textContent = "";
  try {
    if (authEnabled) {
      if (profileSetupRequired) {
        if (!/^[A-Za-z0-9_-]{3,16}$/.test(username)) {
          throw new Error("Username must be 3-16 letters, numbers, _ or -.");
        }
        const profile = await api("/api/profile/claim", {
          method: "POST",
          body: JSON.stringify({ username }),
        });
        profileSetupRequired = false;
        showAccount(profile.user);
        setAuthMode("login");
        if (ws) ws.close();
        await reconnectAfterAuth();
        return;
      }
      if (!email) throw new Error("Enter your email address.");
      if (authMode === "register" && !/^[A-Za-z0-9_-]{3,16}$/.test(username)) {
        throw new Error("Username must be 3-16 letters, numbers, _ or -.");
      }
      if (authMode === "register" && password.length < 8) throw new Error("Password must be at least 8 characters.");
      const result = authMode === "register"
        ? await authClient.signUp.email({ email, password, name: username })
        : await authClient.signIn.email({ email, password });
      if (result.error) throw new Error(result.error.message || "Authentication failed.");
      authSessionActive = true;
      let profile;
      try {
        profile = await api("/api/profile/claim", {
          method: "POST",
          body: JSON.stringify({
            username: authMode === "register" ? username : result.data?.user?.name,
          }),
        });
      } catch (claimError) {
        if (claimError.status !== 403 && claimError.status !== 409) throw claimError;
        profileSetupRequired = true;
        setAuthMode("register");
        $("authMsg").textContent = claimError.message;
        return;
      }
      profileSetupRequired = false;
      showAccount(profile.user);
      $("password").value = "";
      setAuthMode("login");
      if (ws) ws.close();
      await reconnectAfterAuth();
      return;
    }
    const body = await api(authMode === "register" ? "/api/register" : "/api/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    });
    showAccount(body.user);
    $("password").value = "";
    if (ws) ws.close();
    reconnectAfterAuth();
  } catch (error) { $("authMsg").textContent = error.message; }
}

async function connect() {
  const url = (location.protocol === "https:" ? "wss://" : "ws://") + location.host;
  let protocols;
  if (authEnabled && authClient && authSessionActive) {
    const token = await getAuthToken();
    if (!token) {
      authSessionActive = false;
      throw new Error("Neon Auth did not provide a session token. Please sign in again.");
    }
    protocols = ["vector", `auth.${token}`];
  }
  ws = new WebSocket(url, protocols);
  ws.onmessage = e => handle(JSON.parse(e.data));
  ws.onclose = () => {
    ready = false; queued = false; clearInterval(timer); clearQuestionTicks();
    clearInterval(countdownTimer);
    hideRoundTransition();
    $("queueStatus").textContent = "";
    $("conn").textContent = "Disconnected. Reload the page to reconnect.";
    updateMatchControls();
    if (document.body.dataset.s !== "end") { show("lobby"); msg("Connection lost."); }
  };
}

function buildChips() {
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
  $("modes").innerHTML = Object.entries(modes).map(([k, n]) => {
    const disabled = account?.isGuest && k === "ranked";
    return `<label><input type="radio" name="mode" value="${k}"${k === "casual" ? " checked" : ""}${disabled ? " disabled" : ""}>${n}${disabled ? " · sign in to unlock" : ""}</label>`;
  }).join("");
  renderTopicPicker("practice");
  renderTopicPicker("bot");
  applyPendingDrill();
  updateSubjectSummary();
  updateSelectedModeInfo();
}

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
  for (const topic of topics[unit] || []) {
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
  const selectedMode = document.querySelector("#modes input:checked")?.value;
  if (selectedMode === "ranked") {
    picker.hidden = true;
    hint.hidden = selectedUnits.length === 0;
    hint.textContent = "Topic filters are available in Casual matches only.";
    return;
  }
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
  if (document.querySelector("#modes input:checked")?.value !== "casual" ||
      selectedUnits.length !== 1 ||
      selectedUnits[0].value !== onlineTopicPickerUnit) return [];
  return [...$("onlineTopics").querySelectorAll("input:checked")].map(input => input.value);
}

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
  const selectedIds = presetTopicIds instanceof Set
    ? presetTopicIds
    : new Set([...container.querySelectorAll("input:checked")].map(input => input.value));
  const availableTopics = topics[subjectSelect.value] || [];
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
  if (!cfg || !units[unitKey]) return false;
  $(cfg.subjectId).value = unitKey;
  renderTopicPicker(kind, new Set(topicIds));
  if ($(cfg.pickerId)) $(cfg.pickerId).open = true;
  return true;
}

function targetWeakestForMode(kind) {
  if (!ready || !account) return msg("Connecting…");
  msg();
  const cfg = TOPIC_PICKER_CONFIG[kind];
  const unit = cfg ? $(cfg.subjectId)?.value : null;
  if (!unit || !units[unit]) return msg("Pick a subject first.");
  const pick = selectWeakestTopics(account.topicPerformance || [], {
    unit,
  });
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
  if (!pendingDrillParams || !ready) return;
  const { mode, unit, topicIds } = pendingDrillParams;
  pendingDrillParams = null;
  if (!units[unit]) return;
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

function renderQuestionReview(panel = $("reviewPanel")) {
  panel.replaceChildren();
  reviewQuestions.forEach((question, index) => {
    const item = document.createElement("article");
    item.className = "review-item";
    const heading = document.createElement("h2");
    heading.textContent = `Question ${index + 1}`;
    item.appendChild(heading);

    const prompt = document.createElement("p");
    prompt.className = "review-question";
    prompt.textContent = question.prompt;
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
        option.textContent = choice;
        if (choiceIndex === question.correctAnswer) option.className = "correct";
        choices.appendChild(option);
      });
      item.appendChild(choices);
    }

    const formatAnswer = value => {
      if (question.t === "m") return question.choices[value] ?? "Answer unavailable";
      return `${value}${question.unit ? ` ${question.unit}` : ""}`;
    };
    const splitBar = createReviewSplitBar(question, {
      opponentName: names[opp()] || "Opponent",
    });
    if (splitBar) item.appendChild(splitBar);

    const playerAnswer = document.createElement("p");
    playerAnswer.className = "review-answer";
    playerAnswer.textContent = `Your answer: ${question.playerAnswer == null ? "No answer submitted" : formatAnswer(question.playerAnswer)}`;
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
    correctAnswer.textContent = `Correct answer: ${question.correctAnswer == null ? "Unavailable" : formatAnswer(question.correctAnswer)}`;
    item.appendChild(correctAnswer);

    if (question.correctAnswer != null) {
      const process = describeQuestionProcess(question);
      const details = document.createElement("details");
      details.className = "review-process";
      const summary = document.createElement("summary");
      summary.textContent = "View step-by-step process";
      const formula = document.createElement("code");
      formula.className = "review-process-formula";
      formula.textContent = process.formula;
      const steps = document.createElement("ol");
      steps.className = "review-process-steps";
      for (const step of process.steps) {
        const item = document.createElement("li");
        item.textContent = step;
        steps.appendChild(item);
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

function handle(m) {
  switch (m.type) {
    case "hello":
      units = m.units; topics = m.topics || {}; modes = m.modes; ready = true; buildChips();
      $("onlineCount").textContent = m.online || 0;
      showAccount(m.account);
      break;
    case "presence":
      $("onlineCount").textContent = m.online;
      break;
    case "queue_activity":
      $("queueActivity").textContent = `Another player just started searching for a ${modes[m.mode] || "quick match"} quick match.`;
      $("queueActivity").hidden = false;
      clearTimeout(queueActivityTimer);
      queueActivityTimer = setTimeout(() => {
        $("queueActivity").hidden = true;
        $("queueActivity").textContent = "";
      }, 6000);
      break;
    case "player_renamed":
      names[m.role] = m.username;
      $("matchHost").textContent = names.host || "";
      $("matchGuest").textContent = names.guest || "";
      if (m.role === role) {
        $("n1").textContent = `${m.username} (you)`;
        setGameAvatar(1, matchAvatars[m.role], m.username, matchAvatarFrames[m.role]);
      } else if (role && m.role === opp()) {
        $("n2").textContent = m.username;
        setGameAvatar(2, matchAvatars[m.role], m.username, matchAvatarFrames[m.role]);
      }
      $("roundPlayer1").textContent = names[role] || "";
      $("roundPlayer2").textContent = names[opp()] || "";
      break;
    case "player_frame_updated":
      matchAvatarFrames[m.role] = m.avatarFrame || null;
      setAvatarFrame($("matchHostAvatar").parentElement, matchAvatarFrames.host);
      setAvatarFrame($("matchGuestAvatar").parentElement, matchAvatarFrames.guest);
      if (m.role === role) {
        setAvatarFrame($("gameAvatar1").parentElement, matchAvatarFrames[role]);
        setAvatarFrame($("gameAvatarBreak1").parentElement, matchAvatarFrames[role]);
      } else if (role && m.role === opp()) {
        setAvatarFrame($("gameAvatar2").parentElement, matchAvatarFrames[opp()]);
        setAvatarFrame($("gameAvatarBreak2").parentElement, matchAvatarFrames[opp()]);
      }
      break;
    case "player_banner_updated":
      matchPlayerCosmetics[m.role] = { ...(matchPlayerCosmetics[m.role] || {}), banner: m.bannerId || null };
      setPlayerBanner($("matchHost").closest(".matchup-player"), matchPlayerCosmetics.host?.banner || null);
      setPlayerBanner($("matchGuest").closest(".matchup-player"), matchPlayerCosmetics.guest?.banner || null);
      if (m.role === role) {
        setPlayerBanner($("gameAvatar1").closest(".game-player"), matchPlayerCosmetics[role]?.banner || null);
        setPlayerBanner($("gameAvatarBreak1").closest(".round-transition-player"), matchPlayerCosmetics[role]?.banner || null);
      } else if (role && m.role === opp()) {
        setPlayerBanner($("gameAvatar2").closest(".game-player"), matchPlayerCosmetics[opp()]?.banner || null);
        setPlayerBanner($("gameAvatarBreak2").closest(".round-transition-player"), matchPlayerCosmetics[opp()]?.banner || null);
      }
      break;
    case "queued": {
      queued = true;
      const selectedTopicCount = (m.topics || []).length;
      const queueScope = m.units
        ? `${units[m.units]}${selectedTopicCount ? ` · ${selectedTopicCount} topics` : ""}`
        : "your selected subjects";
      $("queueStatus").textContent = `Searching for a ${modes[m.mode]} opponent · ${queueScope}…`;
      updateMatchControls();
      break;
    }
    case "queue_cancelled":
      queued = false;
      $("queueStatus").textContent = "";
      updateMatchControls();
      break;
    case "error": msg(m.message); break;
    case "ruby_error":
      if (!$("game").hidden) {
        $("gameReaction").textContent = m.message;
        $("gameReaction").hidden = false;
      } else if (!$("end").hidden) {
        $("res").textContent += ` · ${m.message}`;
      } else {
        msg(m.message);
      }
      break;
    case "created": {
      role = "host"; show("wait"); $("wcode").textContent = m.code;
      $("wset").textContent = units[m.units] + " \u00b7 " + modes[m.mode] +
        ` · ${m.total} questions (${m.multipleChoice} multiple choice, ${m.freeResponse} free response)`;
      const focusTopics = m.focusTopics || [];
      $("wtopics").textContent = focusTopics.length
        ? `Quiz focus: ${focusTopics.map(topic => topic.label).join(", ")}`
        : "";
      $("wtopics").hidden = focusTopics.length === 0;
      break;
    }
    case "matchup": {
      resetRematch();
      playSound("vs");
      reviewQuestions = [];
      currentReviewQuestion = null;
      $("reviewPanel").replaceChildren();
      $("reviewPanel").hidden = true;
      $("reviewToggle").hidden = true;
      $("reviewToggle").textContent = "Review questions";
      $("reviewToggle").setAttribute("aria-expanded", "false");
      $("waitingReviewToggle").hidden = true;
      $("waitingReviewToggle").textContent = "Review questions";
      $("waitingReviewToggle").setAttribute("aria-expanded", "false");
      $("waitingReviewPanel").replaceChildren();
      $("waitingReviewPanel").hidden = true;
      role = m.role;
      names = m.names;
      matchAvatars = m.avatars || {};
      matchAvatarFrames = m.avatarFrames || {};
      matchPlayerCosmetics = m.playerCosmetics || {};
      opponentFinished = false;
      $("matchMode").textContent = m.ghost ? "GHOST MATCH" : `${modes[m.mode].toUpperCase()} MATCH`;
      const focusTopics = m.focusTopics || [];
      $("matchFocusTopics").textContent = focusTopics.length
        ? focusTopics.map(topic => topic.label).join("  ·  ")
        : "";
      $("matchFocusTopics").hidden = focusTopics.length === 0;
      $("matchHost").textContent = names.host;
      $("matchGuest").textContent = m.bot ? "study1v1 Bot" : names.guest;
      setMatchupAvatar("Host", m.avatars?.host, names.host);
      setMatchupAvatar("Guest", m.avatars?.guest, names.guest);
      renderProfileBadges($("matchHostBadges"), m.avatarBadges?.host || [], { compact: true });
      renderProfileBadges($("matchGuestBadges"), m.avatarBadges?.guest || [], { compact: true });
      const cardClasses = SHOP_ITEMS.filter(item => item.category === "card").map(item => item.className);
      for (const [side, sideKey] of [["Host", "host"], ["Guest", "guest"]]) {
        const playerCard = $(`match${side}`).closest(".matchup-player");
        const equipped = m.playerCosmetics?.[sideKey] || {};
        if (playerCard) {
          playerCard.classList.remove(...cardClasses);
          const cardItem = SHOP_ITEMS.find(item => item.category === "card" && item.id === equipped.card);
          if (cardItem) playerCard.classList.add(cardItem.className);
          setPlayerBanner(playerCard, equipped.banner || null);
        }
      }
      const ranked = m.mode === "ranked" && !m.bot;
      $("matchHostRatingLabel").textContent = ranked ? "Ranked Elo" : "";
      $("matchGuestRatingLabel").textContent = m.bot ? `${m.bot.label} bot` : m.ghost ? "Ghost replay" : ranked ? "Ranked Elo" : "";
      $("matchHostRatingLabel").hidden = !ranked;
      $("matchGuestRatingLabel").hidden = !ranked && !m.bot && !m.ghost;
      $("matchHostElo").hidden = !ranked;
      $("matchGuestElo").hidden = !ranked;
      $("matchHostElo").textContent = ranked ? m.ratings.host : "";
      $("matchGuestElo").textContent = ranked ? m.ratings.guest : "";
      show("matchup");
      clearInterval(countdownTimer);
      let previousCountdown = null;
      const countdownDeadline = performance.now() + m.remainingMs;
      const updateCountdown = () => {
        const remaining = Math.max(0, Math.ceil((countdownDeadline - performance.now()) / 1000));
        $("matchCountdown").textContent = remaining || "";
        if (remaining && remaining !== previousCountdown) {
          playSound("countdown");
          previousCountdown = remaining;
        }
        if (!remaining) clearInterval(countdownTimer);
      };
      updateCountdown();
      countdownTimer = setInterval(updateCountdown, 100);
      break;
    }
    case "start":
      clearInterval(countdownTimer);
      clearQuestionTicks();
      hideRoundTransition();
      role = m.role || role || "guest";
      practiceMode = Boolean(m.practice);
      queued = false;
      $("queueStatus").textContent = "";
      updateMatchControls();
      names = m.names; matchAvatars = m.avatars || matchAvatars; matchAvatarFrames = m.avatarFrames || matchAvatarFrames; matchPlayerCosmetics = m.playerCosmetics || matchPlayerCosmetics; show("game");
      $("n1").textContent = practiceMode ? `${names[role]} · Practice` : names[role] + " (you)";
      $("n2").textContent = names[opp()];
      $("gameAvatar2").closest(".game-player").hidden = practiceMode;
      setGameAvatar(1, matchAvatars[role], names[role], matchAvatarFrames[role]);
      setGameAvatar(2, matchAvatars[opp()], names[opp()], matchAvatarFrames[opp()]);
      setPlayerBanner($("gameAvatar1").closest(".game-player"), matchPlayerCosmetics[role]?.banner || null);
      setPlayerBanner($("gameAvatar2").closest(".game-player"), practiceMode ? null : matchPlayerCosmetics[opp()]?.banner || null);
      $("s1").textContent = `0/${m.total}`; $("s2").textContent = `0/${m.total}`;
      matchTotal = m.total || 5;
      roundPips = { host: [], guest: [] };
      renderRoundPips();
      questionStartingScores = { host: 0, guest: 0 };
      ownMatchFinished = false;
      reviewQuestions = [];
      $("questionCard").hidden = false; $("waitingCard").hidden = true; $("clock").hidden = false;
      $("formulaDrawer").hidden = true;
      $("formulaToggle").setAttribute("aria-expanded", "false");
      $("diagramToggle").hidden = true;
      closeDiagramPopup();
      resetMatchChat();
      $("chatToggle").hidden = practiceMode;
      $("endChatToggle").hidden = true;
      clearSuddenDeath();
      clearTimeout(laughReactionTimer);
      $("gameReaction").hidden = true;
      $("laughButton").hidden = practiceMode;
      $("laughButton").disabled = practiceMode;
      $("note").textContent = ""; questionIndex = null; mine = null; lastAnswerMessage = "";
      deadlineAt = null; graceEndsAt = null;
      break;
    case "progress":
      updateGameProgress(m.progress, m.scores, m.total);
      break;
    case "round_break":
      clearInterval(timer);
      clearQuestionTicks();
      $("questionCard").hidden = true;
      $("waitingCard").hidden = true;
      $("clock").hidden = true;
      $("laughButton").disabled = true;
      roundTransitionQuestionIndex = questionIndex;
      if (questionIndex !== null) {
        if (m.correctAnswers) {
          roundPips.host[questionIndex] = m.correctAnswers.host ? "correct" : m.timedOutAnswers?.host ? "timeout" : "wrong";
          roundPips.guest[questionIndex] = m.correctAnswers.guest ? "correct" : m.timedOutAnswers?.guest ? "timeout" : "wrong";
        }
        matchTotal = Math.max(matchTotal, m.total || 5);
        renderRoundPips();
      }
      if (m.practice) {
        flushPendingRubyRewards();
        break;
      }
      playSound("roundTransition");
      showRoundTransition(
        m.nextQuestion,
        m.total,
        m.scores,
        questionStartingScores,
        m.correctAnswers,
        m.durationMs,
        m.tiebreaker,
        m.timedOutAnswers,
        Boolean(m.final),
      );
      break;
    case "sudden_death":
      startSuddenDeathCountdown(m.durationMs, m.remainingRole);
      break;
    case "laugh":
      showLaughReaction(m.name, m.emoteId || null);
      break;
    case "laugh_result":
      break;
    case "chat":
      $("chatStatus").textContent = "";
      chatMessages.push({ senderRole: m.senderRole, name: m.name, text: m.text });
      if (chatMessages.length > 60) chatMessages.shift();
      renderChatMessages();
      if ($("chatDrawer")?.hidden && m.senderRole !== role) {
        unreadChatCount++;
        updateChatUnread();
      }
      break;
    case "chat_error":
      $("chatStatus").textContent = m.message;
      break;
    case "question": {
      hideRoundTransition();
      clearQuestionTicks();
      questionStartingScores = {
        [role]: Number.parseInt($("s1").textContent, 10) || 0,
        [opp()]: Number.parseInt($("s2").textContent, 10) || 0,
      };
      $("questionCard").hidden = false;
      $("waitingCard").hidden = true;
      $("laughButton").disabled = false;
      playSound("question");
      triggerQuestionEffect($("questionCard"), account?.equippedCosmetics?.questionEffect, "question");
      mine = null;
      deadlineAt = m.untimed || m.remainingMs == null ? null : performance.now() + m.remainingMs;
      graceEndsAt = null;
      questionDurationMs = m.untimed ? null : (m.durationMs || m.remainingMs || null);
      graceDurationMs = null;
      $("clock").hidden = false;
      $("questionCard").classList.remove("is-grace", "is-wrong-shake");
      if ($("tensionTrack")) {
        $("tensionTrack").hidden = Boolean(m.untimed || !questionDurationMs);
        $("tensionTrack").classList.remove("is-grace", "is-urgent");
        $("tensionFill").style.width = "100%";
      }
      $("note").textContent = "";
      lastAnswerMessage = "";
      questionWarningPlayed = false;
      questionIndex = m.round;
      matchTotal = Math.max(matchTotal, m.total || 5);
      renderRoundPips();
      currentReviewQuestion = {
        prompt: m.text,
        t: m.t,
        choices: Array.isArray(m.choices) ? m.choices.slice() : [],
        diagram: m.diagram,
        unit: m.unit || "",
        playerAnswer: null,
        correctAnswer: null,
      };
      reviewQuestions.push(currentReviewQuestion);
      $("rd").textContent = m.tiebreaker ? "TIEBREAKER" : "Q " + (m.round + 1) + "/" + m.total;
      const questionType = m.t === "m" ? "MC" : "FRQ";
      $("qt").textContent = [m.subject, questionType, m.difficulty].filter(Boolean).join(" - ");
      renderFormulaPopup(m.topic, m.unitKey);
      $("q").textContent = m.text;
      closeDiagramPopup();
      $("diagramToggle").hidden = !m.diagram;
      renderQuestionDiagram($("questionDiagramInline"), m.diagram);
      renderQuestionDiagram($("diagramContent"), m.diagram);
      $("clock").classList.remove("opponent-answered");
      const box = $("chs"); box.textContent = ""; box.hidden = m.t !== "m"; $("frq").hidden = m.t === "m";
      $("fv").classList.remove("ok", "no");
      if (m.t === "m") m.choices.forEach((t, i) => {
        const b = document.createElement("button");
        b.className = "ch"; b.textContent = t; b.onclick = () => answer(i); box.appendChild(b);
      });
      else { $("fv").value = ""; $("fv").disabled = false; $("fsub").disabled = false; $("fu").textContent = m.unit; $("fv").focus(); }
      clearInterval(timer);
      if (m.untimed || deadlineAt === null) {
        $("clock").textContent = "Untimed";
      } else {
        const updateQuestionClock = () => {
          const deadline = graceEndsAt ?? deadlineAt;
          const remaining = Math.max(0, deadline - performance.now());
          $("clock").textContent = fmt(remaining);
          if ($("tensionTrack") && !$("tensionTrack").hidden) {
            const windowMs = graceEndsAt !== null ? (graceDurationMs || 10_000) : (questionDurationMs || 1);
            const pct = Math.max(0, Math.min(100, (remaining / windowMs) * 100));
            $("tensionFill").style.width = `${pct.toFixed(1)}%`;
            $("tensionTrack").classList.toggle("is-urgent", graceEndsAt !== null || remaining <= 8_000);
          }
          if (remaining > 0 && mine === null && document.visibilityState === "visible") {
            if (remaining <= 5_000 && !questionWarningPlayed) {
              playSound("warning");
              questionWarningPlayed = true;
            }
          }
        };
        updateQuestionClock();
        scheduleQuestionTick();
        timer = setInterval(updateQuestionClock, 100);
      }
      break;
    }
    case "round_state": {
      graceEndsAt = m.graceRemainingMs === null
        ? null
        : performance.now() + m.graceRemainingMs;
      restartQuestionTickSchedule();
      if (m.graceRemainingMs !== null && graceDurationMs === null) {
        graceDurationMs = Math.max(1, m.graceRemainingMs);
        $("tensionTrack")?.classList.add("is-grace", "is-urgent");
        $("questionCard")?.classList.add("is-grace");
      }
      const opponentAnswer = m.answers[opp()];
      if (m.answers[role] === "locked") {
        if (!lastAnswerMessage) {
          $("note").textContent = opponentAnswer === "correct"
            ? `${names[opp()]} got it right; advancing soon.`
            : `Waiting for ${names[opp()]}…`;
        }
      } else if (opponentAnswer === "correct") {
        $("note").textContent = `${names[opp()]} got it right. Your time is limited.`;
      } else if (opponentAnswer === "locked") {
        $("note").textContent = m.timedOut?.[opp()]
          ? `${names[opp()]} ran out of time.`
          : `${names[opp()]} is incorrect.`;
      }
      break;
    }
    case "answer_result": {
      if (currentReviewQuestion && m.questionIndex === questionIndex) {
        currentReviewQuestion.correctAnswer = m.answer;
        currentReviewQuestion.tolerance = m.tolerance;
      }
      if (!m.timedOut && !m.cheatViolation && currentReviewQuestion?.t === "m" && typeof mine === "number") {
        $("chs").children[mine]?.classList.add(m.correct ? "ok" : "no");
      } else if (!m.timedOut && !m.cheatViolation && currentReviewQuestion?.t === "f") {
        $("fv").classList.add(m.correct ? "ok" : "no");
      }
      if (typeof m.questionIndex === "number") {
        roundPips[role][m.questionIndex] = m.correct ? "correct" : m.timedOut ? "timeout" : "wrong";
        renderRoundPips();
      }
      if (!m.timedOut) {
        if (m.correct) {
          if (soundEnabled && audioContext) {
            playCorrectAnswerSound(
              audioContext,
              m.soundId || account?.equippedCosmetics?.sound || null,
              false,
              effectsAudioGain,
            );
          }
          triggerQuestionEffect($("questionCard"), account?.equippedCosmetics?.questionEffect, "correct");
        } else {
          playSound("answerIncorrect");
          clearTimeout(wrongShakeTimer);
          $("questionCard").classList.remove("is-wrong-shake");
          void $("questionCard").offsetWidth;
          $("questionCard").classList.add("is-wrong-shake");
          wrongShakeTimer = setTimeout(() => $("questionCard").classList.remove("is-wrong-shake"), 450);
        }
      }
      if (m.timedOut || m.cheatViolation) {
        if (m.timedOut) playSound("timeout");
        mine = m.cheatViolation ? "cheating" : "timed-out";
        $("chs").querySelectorAll("button").forEach(button => { button.disabled = true; });
        $("fv").disabled = true; $("fsub").disabled = true;
      }
      lastAnswerMessage = m.correct
        ? (practiceMode ? "Correct! Next question coming up…" : "Correct — waiting for the other player.")
        : m.cheatViolation
          ? `Cheating detected — wrong answer. ${names[opp()]} laughed at you 😂`
        : m.timedOut
          ? "Time's up."
          : "Incorrect.";
      $("note").textContent = lastAnswerMessage;
      if (m.timedOut) lastAnswerMessage = "";
      break;
    }
    case "ruby_balance":
      receiveRubyReward(m);
      break;
    case "rematch_requested":
      $("rematchBtn").hidden = false;
      $("rematchBtn").disabled = false;
      $("rematchBtn").textContent = "Accept rematch";
      $("rematchStatus").textContent = `${names[opp()]} wants to play again.`;
      break;
    case "rematch_waiting":
      $("rematchBtn").hidden = false;
      $("rematchBtn").disabled = true;
      $("rematchBtn").textContent = "Waiting for opponent";
      $("rematchStatus").textContent = "Waiting for your opponent to accept the rematch…";
      break;
    case "rematch_cancelled":
      $("rematchBtn").hidden = false;
      $("rematchBtn").disabled = true;
      $("rematchBtn").textContent = "Rematch unavailable";
      $("rematchStatus").textContent = "The rematch request was canceled.";
      break;
    case "rematch_unavailable":
      $("rematchBtn").hidden = false;
      $("rematchBtn").disabled = true;
      $("rematchBtn").textContent = "Rematch unavailable";
      $("rematchStatus").textContent = "Your opponent is no longer available for a rematch.";
      break;
    case "opponent_answer":
      $("clock").classList.add("opponent-answered");
      if (questionIndex !== null) {
        roundPips[opp()][questionIndex] = m.correct ? "correct" : "wrong";
        renderRoundPips();
      }
      if (m.correct) {
        if (soundEnabled && audioContext) {
          const beatMeToIt = m.answeredFirst !== false && mine === null;
          playCorrectAnswerSound(
            audioContext,
            beatMeToIt ? (m.soundId || null) : null,
            true,
            effectsAudioGain,
          );
        }
        if (m.opponentEffectId) triggerOpponentEffect(m.opponentEffectId, names[opp()], document.body);
      } else {
        playSound("opponentIncorrect");
      }
      break;
    case "end": {
      playSound(m.winner ? (m.winner === role ? "win" : "loss") : "question");
      clearInterval(timer);
      clearQuestionTicks();
      flushPendingRubyRewards();
      hideRoundTransition();
      clearSuddenDeath();
      clearTimeout(laughReactionTimer);
      $("laughButton").disabled = true;
      $("formulaDrawer").hidden = true;
      $("formulaToggle").setAttribute("aria-expanded", "false");
      closeDiagramPopup();
      $("diagramToggle").hidden = true;
      $("fv").disabled = true; $("fsub").disabled = true;
      show("end");
      if (m.winner === role) {
        const winAnim = m.winnerWinAnimation || account?.equippedCosmetics?.winAnimation;
        if (winAnim) triggerWinAnimation($("end"), winAnim);
      } else if (m.winner) {
        if (m.winnerDefeatTaunt) {
          triggerDefeatTaunt(m.winnerDefeatTaunt, names[opp()], $("end"));
        } else if (m.winnerWinAnimation) {
          triggerWinAnimation($("end"), m.winnerWinAnimation);
        }
      }
      if (Array.isArray(m.questions)) reviewQuestions = m.questions;
      lastRunId = m.runId || null;
      if ($("shareRunBtn")) {
        $("shareRunBtn").hidden = !lastRunId;
        $("shareRunBtn").textContent = "Challenge a friend · Beat my run";
      }
      if ($("shareRunStatus")) {
        $("shareRunStatus").hidden = true;
        $("shareRunStatus").textContent = "";
      }
      renderQuestionReview();
      $("reviewToggle").hidden = reviewQuestions.length === 0;
      $("reviewPanel").hidden = true;
      $("reviewToggle").textContent = "Review questions";
      $("reviewToggle").setAttribute("aria-expanded", "false");
      const my = m.scores[role], op = m.scores[opp()];
      const endedPractice = Boolean(m.practice || practiceMode);
      practiceMode = false;
      $("res").textContent = endedPractice
        ? `Practice complete · ${my}/${m.total}`
        : m.winner === role ? "Victory" : m.winner ? "Defeat" : "Draw";
      if ($("endFlavor")) {
        let flavor = "";
        if (endedPractice) {
          flavor = my === m.total ? `Clean sweep — ${my} for ${m.total}.` : "";
        } else if (m.winner === role) {
          if (my === m.total) flavor = "Clean sweep — not a single miss.";
          else if (m.total > 5) flavor = "Photo finish — clutch in sudden death.";
          else if (my - op >= 2) flavor = "Out-calculated.";
          else flavor = "Beat the clock.";
        } else if (m.winner) {
          flavor = m.total > 5 ? "Down to the wire — run it back." : "Check the solutions and run it back.";
        } else {
          flavor = "Dead even — neck and neck.";
        }
        $("endFlavor").textContent = flavor;
        $("endFlavor").hidden = !flavor;
      }
      const endStreak = Number(m.winStreak) || 0;
      $("endStreakPill").hidden = endedPractice || endStreak < 1;
      $("endStreakPill").textContent = endStreak >= 1 ? `🔥 ${endStreak} win streak` : "";
      $("endOpponentCard").hidden = endedPractice;
      $("endChatToggle").hidden = endedPractice;
      endOpponentUsername = m.opponentUsername || null;
      endOpponentBlocked = Boolean(m.opponentBlockedByMe);
      $("endSafetyActions").hidden = endedPractice || !endOpponentUsername || !account;
      $("blockOpponentBtn").textContent = endOpponentBlocked ? "Unblock player" : "Block player";
      if (endedPractice) setChatOpen(false);
      $("rematchBtn").hidden = !m.rematchAllowed;
      $("rematchBtn").disabled = false;
      $("rematchBtn").textContent = endedPractice ? "Practice again" : "Rematch";
      $("rematchStatus").textContent = "";
      if (!endedPractice && lastAnswerMessage.includes("laughed at you")) $("res").textContent += ` · ${lastAnswerMessage}`;
      $("en1").textContent = endedPractice ? `${names[role]} · Score` : names[role] + " (you)"; $("es1").textContent = `${my}/${m.total}`;
      $("en2").textContent = names[opp()]; $("es2").textContent = `${op}/${m.total}`;
      if (m.historySaved === false) $("res").textContent += " · history could not be saved";
      refreshAccount();
      break;
    }
    case "left":
      clearInterval(timer); clearQuestionTicks(); clearInterval(countdownTimer); hideRoundTransition(); clearSuddenDeath(); clearTimeout(laughReactionTimer); $("laughButton").disabled = true; resetMatchChat(); role = null; matchAvatarFrames = {}; matchPlayerCosmetics = {}; show("lobby"); msg("Your opponent left the match.");
      break;
  }
}

function answer(v) {
  if (mine != null || questionIndex == null) return;
  mine = v;
  clearQuestionTicks();
  playSound("answerSubmit");
  if (currentReviewQuestion) currentReviewQuestion.playerAnswer = v;
  [...$("chs").children].forEach((b, i) => { b.disabled = true; if (i === v) b.classList.add("sel"); });
  $("fv").disabled = true; $("fsub").disabled = true;
  $("note").textContent = "";
  send({ type: "answer", questionIndex, value: v });
}

function reportCheatViolation(reason) {
  if (practiceMode || mine != null || questionIndex == null || $("game").hidden || $("questionCard").hidden) return;
  mine = "cheating";
  if (currentReviewQuestion) currentReviewQuestion.playerAnswer = null;
  $("chs").querySelectorAll("button").forEach(button => { button.disabled = true; });
  $("fv").disabled = true; $("fsub").disabled = true;
  $("note").textContent = reason === "paste"
    ? "Pasting into an answer field counts as a wrong answer."
    : "Leaving the game tab counts as a wrong answer.";
  send({ type: "cheat_violation", questionIndex, reason });
}

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") reportCheatViolation("window_hidden");
});
$("fv").addEventListener("paste", event => {
  if (practiceMode || mine != null || questionIndex == null) return;
  event.preventDefault();
  reportCheatViolation("paste");
});

$("create").onclick = () => {
  if (!ready) return msg("Not connected yet.");
  msg();
  const u = [...document.querySelectorAll("#units input:checked")].map(x => x.value).join("");
  if (!u) return msg("Pick at least one unit.");
  send({
    type: "create",
    name: playerName(),
    units: u,
    mode: document.querySelector("#modes input:checked").value,
    topics: getOnlineTopicScope(),
  });
};
$("modes").onchange = updateSelectedModeInfo;
$("units").addEventListener("change", updateSubjectSummary);
$("onlineTab").onclick = () => setLobbySection("online");
$("botTab").onclick = () => setLobbySection("bot");
$("playersTab").onclick = () => setLobbySection("players");
$("practiceTab").onclick = () => setLobbySection("practice");
$("botSubject").addEventListener("change", () => renderTopicPicker("bot"));
$("practiceSubject").addEventListener("change", () => renderTopicPicker("practice"));
$("botWeakestBtn").onclick = () => targetWeakestForMode("bot");
$("practiceWeakestBtn").onclick = () => targetWeakestForMode("practice");
$("practiceTimer").addEventListener("input", () => {
  const preset = PRACTICE_TIMER_PRESETS[Number($("practiceTimer").value)];
  if (!preset) throw new RangeError("Invalid practice timer slider value.");
  $("practiceTimerValue").textContent = preset.label;
  $("practiceTimer").setAttribute("aria-valuetext", preset.label);
});
$("practiceTimer").dispatchEvent(new Event("input"));
$("practiceBtn").onclick = () => {
  if (!ready || !account) return;
  msg();
  const u = $("practiceSubject").value;
  if (!u) return msg("Pick a subject.");
  const timer = PRACTICE_TIMER_PRESETS[Number($("practiceTimer").value)];
  if (!timer) return msg("Choose a valid practice timer.");
  const selectedTopics = [...$("practiceTopics").querySelectorAll("input:checked")]
    .map(input => input.value);
  send({ type: "practice", units: u, timer: timer.value, topics: selectedTopics });
};
function renderFormulaPopup(topic, unitKey) {
  const sheet = getFormulasForQuestion(topic, unitKey);
  $("formulaTitle").textContent = sheet.label;
  $("formulaConstants").textContent = sheet.constants || "";
  $("formulaConstants").hidden = !sheet.constants;
  const list = $("formulaList");
  list.replaceChildren();
  for (const formula of sheet.formulas) {
    const code = document.createElement("code");
    code.textContent = formula;
    list.append(code);
  }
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
  renderQuestionDiagram($("diagramContent"), diagram);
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

$("formulaToggle").onclick = () => {
  setFormulaPopupOpen($("formulaDrawer").hidden);
};
$("formulaClose").onclick = () => setFormulaPopupOpen(false);
$("diagramToggle").onclick = () => {
  if (!currentReviewQuestion?.diagram) return;
  if ($("diagramDrawer").hidden) {
    openDiagramPopup(currentReviewQuestion.diagram, "Question diagram", $("diagramToggle"));
  } else {
    closeDiagramPopup();
  }
};
$("diagramClose").onclick = closeDiagramPopup;

function makePopupDraggable(handle, popup, closeSelector) {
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

makePopupDraggable($("formulaDragHandle"), $("formulaDrawer"), "#formulaClose");
makePopupDraggable($("diagramDragHandle"), $("diagramDrawer"), "#diagramClose");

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

function resetMatchChat() {
  chatMessages = [];
  unreadChatCount = 0;
  $("chatStatus").textContent = "";
  updateChatUnread();
  renderChatMessages();
  setChatOpen(false);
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

function sendChatMessage(rawText) {
  const text = String(rawText ?? "").replace(/\s+/g, " ").trim().slice(0, 160);
  if (!text) return;
  $("chatStatus").textContent = "";
  send({ type: "chat", text });
  if ($("chatInput")) $("chatInput").value = "";
}

(() => {
  const popup = $("chatDrawer");
  const handle = $("chatDragHandle");
  if (!popup || !handle) return;

  $("chatToggle").onclick = () => setChatOpen(popup.hidden);
  $("endChatToggle").onclick = () => setChatOpen(popup.hidden);
  $("chatClose").onclick = () => setChatOpen(false);
  $("chatForm").onsubmit = event => {
    event.preventDefault();
    sendChatMessage($("chatInput").value);
  };
  document.querySelectorAll(".chat-quick-btn").forEach(button => {
    button.onclick = () => sendChatMessage(button.dataset.chat);
  });

  let dragging = false, offsetX = 0, offsetY = 0;
  handle.addEventListener("pointerdown", event => {
    if (event.target.closest("#chatClose")) return;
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
    popup.style.left = `${Math.min(maxLeft, Math.max(8, event.clientX - offsetX))}px`;
    popup.style.top = `${Math.min(maxTop, Math.max(70, event.clientY - offsetY))}px`;
  });
  const endDrag = event => {
    if (!dragging) return;
    dragging = false;
    handle.classList.remove("is-dragging");
    if (handle.hasPointerCapture(event.pointerId)) handle.releasePointerCapture(event.pointerId);
  };
  handle.addEventListener("pointerup", endDrag);
  handle.addEventListener("pointercancel", endDrag);
})();
$("playerSearch").oninput = () => {
  clearTimeout(playerSearchTimer);
  playerSearchTimer = setTimeout(() => { void loadPlayers(true); }, 200);
};
$("playerLoadMore").onclick = () => { void loadPlayers(false); };
$("queueBtn").onclick = () => {
  if (!ready || !account) return;
  msg();
  if (queued) {
    send({ type: "unqueue" });
    return;
  }
  const u = [...document.querySelectorAll("#units input:checked")].map(x => x.value).join("");
  if (!u) return msg("Pick at least one unit.");
  send({
    type: "queue",
    units: u,
    mode: document.querySelector("#modes input:checked").value,
    topics: getOnlineTopicScope(),
  });
};
$("botMatchBtn").onclick = () => {
  if (!ready || !account) return;
  msg();
  const u = $("botSubject").value;
  if (!u) return msg("Pick a subject.");
  const selectedTopics = [...$("botTopics").querySelectorAll("input:checked")]
    .map(input => input.value);
  send({ type: "bot", units: u, difficulty: $("botDifficulty").value, topics: selectedTopics });
};
$("join").onclick = () => {
  if (!ready) return msg("Not connected yet.");
  msg();
  const c = $("joinCode").value.trim().toUpperCase();
  if (c.length !== 4) return msg("Enter the 4-letter code.");
  send({ type: "join", name: playerName(), code: c });
};
$("fsub").onclick = () => {
  const v = parseFloat($("fv").value);
  if (!isFinite(v)) { $("note").textContent = "Enter a number."; return; }
  answer(v);
};
$("laughButton").onclick = () => {
  if ($("laughButton").disabled) return;
  send({ type: "laugh" });
  $("laughButton").disabled = true;
  setTimeout(() => {
    if (!$("game").hidden && $("roundTransition").hidden && !ownMatchFinished) {
      $("laughButton").disabled = false;
    }
  }, 2000);
};
$("rematchBtn").onclick = () => {
  if ($("rematchBtn").disabled) return;
  $("rematchBtn").disabled = true;
  $("rematchBtn").textContent = "Waiting for opponent";
  $("rematchStatus").textContent = "Waiting for your opponent to accept the rematch…";
  send({ type: "rematch" });
};
$("fv").onkeydown = e => { if (e.key === "Enter") $("fsub").click(); };
$("reviewToggle").onclick = () => {
  toggleQuestionReview($("reviewToggle"), $("reviewPanel"));
};
$("shareRunBtn").onclick = async () => {
  if (!lastRunId) return;
  const runUrl = `${location.origin}/?run=${encodeURIComponent(lastRunId)}`;
  try {
    if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(runUrl);
    $("shareRunBtn").textContent = "Challenge link copied!";
    $("shareRunStatus").textContent = `Share this link: ${runUrl}`;
  } catch {
    $("shareRunStatus").textContent = `Copy this link: ${runUrl}`;
  }
  $("shareRunStatus").hidden = false;
  setTimeout(() => {
    if ($("shareRunBtn")) $("shareRunBtn").textContent = "Challenge a friend · Beat my run";
  }, 2400);
};
$("acceptChallengeBtn").onclick = () => {
  if (!ready || !account || !pendingChallengeRunId) return;
  msg();
  send({ type: "challenge_run", runId: pendingChallengeRunId });
};
$("dismissChallengeBtn").onclick = () => {
  pendingChallengeRunId = null;
  $("challengeRunBanner").hidden = true;
  const url = new URL(location.href);
  url.searchParams.delete("run");
  history.replaceState(null, "", url.pathname + url.search + url.hash);
  updateMatchControls();
};
$("waitingReviewToggle").onclick = () => {
  toggleQuestionReview($("waitingReviewToggle"), $("waitingReviewPanel"));
};
$("again").onclick = () => {
  if (!$("rematchBtn").hidden) send({ type: "cancel_rematch" });
  resetRematch();
  resetMatchChat();
  role = null; names = {}; matchAvatarFrames = {}; matchPlayerCosmetics = {}; show("lobby");
};

async function reconnectAfterAuth() {
  await new Promise(resolve => setTimeout(resolve, 50));
  connect();
}

function setAuthMode(mode) {
  authMode = mode;
  $("loginTab").classList.toggle("active", mode === "login");
  $("registerTab").classList.toggle("active", mode === "register");
  $("authTabs").hidden = profileSetupRequired;
  $("authSubmit").textContent = profileSetupRequired ? "Finish profile" : mode === "login" ? "Sign in" : "Create account";
  $("password").autocomplete = authMode === "login" ? "current-password" : "new-password";
  $("usernameLabel").hidden = authEnabled && mode === "login" && !profileSetupRequired;
  $("emailLabel").hidden = !authEnabled || profileSetupRequired;
  $("passwordLabel").hidden = profileSetupRequired;
  $("googleAuthDivider").hidden = !authEnabled || profileSetupRequired;
  $("googleSignIn").hidden = !authEnabled || profileSetupRequired;
  $("username").required = !authEnabled || mode === "register" || profileSetupRequired;
  $("email").required = authEnabled && !profileSetupRequired;
  $("password").minLength = authEnabled ? 8 : 6;
  $("authMsg").textContent = "";
  $("authMsg").classList.remove("success");
}
$("loginTab").onclick = () => setAuthMode("login");
$("registerTab").onclick = () => setAuthMode("register");
$("authSubmit").onclick = submitAuth;
$("googleSignIn").onclick = async () => {
  const button = $("googleSignIn");
  button.disabled = true;
  $("authMsg").textContent = "";
  try {
    if (!authEnabled || !authClient) throw new Error("Google sign-in is unavailable.");
    const result = await authClient.signIn.social({
      provider: "google",
      callbackURL: location.origin,
    });
    if (result?.error) throw new Error(result.error.message || "Google sign-in failed.");
  } catch (error) {
    $("authMsg").textContent = error.message || "Google sign-in failed.";
  } finally {
    button.disabled = false;
  }
};
$("guestLinkAccount").onclick = () => {
  $("signedInView").hidden = true;
  $("signedOutView").hidden = false;
  $("guestAuthNotice").hidden = false;
  setAuthMode("login");
};
$("guestBack").onclick = () => showAccount(account);
$("logout").onclick = async () => {
  try {
    if (authEnabled) {
      const { error } = await authClient.signOut();
      if (error) throw new Error(error.message || "Sign out failed.");
      authSessionActive = false;
      profileSetupRequired = false;
      setAuthMode("login");
    }
    await api("/api/logout", { method: "POST", body: "{}" });
    showAccount((await api("/api/me")).user);
    if (ws) ws.close();
    await reconnectAfterAuth();
  } catch (error) { $("authMsg").textContent = error.message; }
};
$("deleteAccount").onclick = async () => {
  const deletingGuest = Boolean(account?.isGuest);
  if (!window.confirm(deletingGuest
    ? "Permanently delete this guest profile and its saved progress from this browser? This cannot be undone."
    : "Permanently delete your account, profile, and match history? This cannot be undone.")) return;
  const button = $("deleteAccount");
  button.disabled = true;
  $("accountActionMsg").textContent = "";
  $("accountActionMsg").classList.remove("success");
  try {
    if (authEnabled && !deletingGuest) {
      if (!await getAuthToken()) throw new Error("Please sign in again before deleting your account.");
      const { token: deletionToken } = await api("/api/account/deletion", {
        method: "POST",
        body: "{}",
      });
      const callbackURL = new URL("/", location.origin);
      callbackURL.searchParams.set("accountDeletion", deletionToken);
      const { data, error } = await authClient.deleteUser({ callbackURL: callbackURL.toString() });
      if (error) throw new Error(error.message || "Could not delete the Neon Auth account.");
      if (data?.message === "Verification email sent") {
        $("accountActionMsg").textContent = "Check your email to confirm deletion. Your profile and history will be removed afterward.";
        $("accountActionMsg").classList.add("success");
        return;
      }
      if (!data?.success || data.message !== "User deleted") {
        throw new Error("Neon Auth did not confirm account deletion.");
      }

      history.replaceState(null, "", callbackURL.toString());
      await completeAccountDeletion(deletionToken);
    } else {
      await api("/api/account", { method: "DELETE", body: "{}" });
    }

    authSessionActive = false;
    profileSetupRequired = false;
    setAuthMode("login");
    showAccount(null);
    if (ws) ws.close();
    await reconnectAfterAuth();
    $("accountDropdown").hidden = false;
    $("accountBtn").setAttribute("aria-expanded", "true");
    $("accountActionMsg").textContent = deletingGuest
      ? "Your guest profile and saved progress were deleted."
      : "Your account, profile, and match history were deleted.";
    $("accountActionMsg").classList.add("success");
  } catch (error) {
    $("accountActionMsg").textContent = error.message;
  } finally {
    button.disabled = false;
  }
};
$("reportForm").addEventListener("submit", submitPlayerReport);
$("cancelReport").onclick = () => $("reportDialog").close();
$("reportDialog").addEventListener("close", () => { reportTargetUsername = null; });
$("reportOpponentBtn").onclick = () => {
  if (endOpponentUsername) openReportDialog(endOpponentUsername);
};
$("blockOpponentBtn").onclick = async () => {
  if (!endOpponentUsername) return;
  const button = $("blockOpponentBtn");
  button.disabled = true;
  try {
    const result = await togglePlayerBlock(endOpponentUsername, endOpponentBlocked);
    endOpponentBlocked = result.blocked;
    button.textContent = endOpponentBlocked ? "Unblock player" : "Block player";
    $("rematchStatus").textContent = endOpponentBlocked
      ? `${endOpponentUsername} is blocked. They cannot match or chat with you.`
      : `${endOpponentUsername} is unblocked.`;
  } catch (error) {
    $("rematchStatus").textContent = error.message;
  } finally {
    button.disabled = false;
  }
};
$("accountBtn").onclick = () => {
  const open = $("accountDropdown").hidden;
  $("accountDropdown").hidden = !open;
  $("accountBtn").setAttribute("aria-expanded", String(open));
};
document.addEventListener("click", event => {
  if (!event.target.closest(".account-menu")) {
    $("accountDropdown").hidden = true;
    $("accountBtn").setAttribute("aria-expanded", "false");
  }
});
$("editAvatar").onclick = () => $("avatarFile").click();
$("editUsername").onclick = () => {
  $("usernameEditInput").value = account.username;
  $("usernameEditMessage").textContent = "";
  $("editUsername").hidden = true;
  $("usernameEditor").hidden = false;
  $("usernameEditInput").focus();
};
$("cancelUsername").onclick = () => {
  $("usernameEditor").hidden = true;
  $("editUsername").hidden = false;
};
$("saveUsername").onclick = async () => {
  const button = $("saveUsername");
  button.disabled = true;
  $("usernameEditMessage").textContent = "";
  try {
    const result = await api("/api/profile/username", {
      method: "PUT",
      body: JSON.stringify({ username: $("usernameEditInput").value.trim() }),
    });
    showAccount(result.user);
    $("usernameEditor").hidden = true;
    $("editUsername").hidden = false;
  } catch (error) {
    $("usernameEditMessage").textContent = error.message;
  } finally {
    button.disabled = false;
  }
};
$("usernameEditInput").onkeydown = event => {
  if (event.key === "Enter") $("saveUsername").click();
};
$("avatarFile").onchange = () => {
  const file = $("avatarFile").files[0];
  if (!file) return;
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    alert("Choose a PNG, JPEG, or WebP image.");
    return;
  }
  if (file.size > 1.5 * 1024 * 1024) {
    alert("Choose an image smaller than 1.5 MB.");
    return;
  }
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      showAccount((await api("/api/profile/avatar", { method: "PUT", body: JSON.stringify({ avatar: reader.result }) })).user);
    } catch (error) { alert(error.message); }
  };
  reader.readAsDataURL(file);
};

async function loadChallengeRunBanner() {
  if (!pendingChallengeRunId) return;
  try {
    const { run } = await api(`/api/runs/${encodeURIComponent(pendingChallengeRunId)}`);
    const avatar = $("challengeRunAvatar");
    avatar.replaceChildren();
    setAvatarFrame(avatar, run.avatarFrame || null);
    if (run.avatar) {
      const image = document.createElement("img");
      image.src = run.avatar;
      image.alt = "";
      image.onerror = () => {
        image.remove();
        avatar.textContent = run.username.slice(0, 1).toUpperCase();
      };
      avatar.append(image);
    } else {
      avatar.textContent = run.username.slice(0, 1).toUpperCase();
    }
    $("challengeRunTitle").textContent = `Beat ${run.username}'s run`;
    const totalSec = (Number(run.totalTimeMs || 0) / 1000).toFixed(1);
    $("challengeRunMeta").textContent = `${run.subject} · ${run.score}/${run.total} correct · ${totalSec}s total`;
    $("challengeRunBanner").hidden = false;
    updateMatchControls();
  } catch (error) {
    pendingChallengeRunId = null;
    $("challengeRunBanner").hidden = true;
    const url = new URL(location.href);
    url.searchParams.delete("run");
    history.replaceState(null, "", url.pathname + url.search + url.hash);
    msg(error.message);
  }
}

async function initialize() {
  try {
    const config = await api("/api/config");
    authEnabled = config.authEnabled;
    if (authEnabled) {
      if (!config.authUrl) throw new Error("Neon Auth is enabled but its URL is missing.");
      authClient = createAuthClient(config.authUrl);
    }
    setAuthMode(authMode);
    updateSoundToggle();
    const deletionToken = new URLSearchParams(location.search).get("accountDeletion");
    let deletionMessage = "";
    if (deletionToken) {
      try {
        await completeAccountDeletion(deletionToken);
        history.replaceState(null, "", location.pathname + location.hash);
        deletionMessage = "Your account, profile, and match history were deleted.";
      } catch (error) {
        deletionMessage = error.message;
      }
    }
    await Promise.all([refreshAccount(), loadChallengeRunBanner()]);
    if (deletionMessage) {
      $("accountDropdown").hidden = false;
      $("accountBtn").setAttribute("aria-expanded", "true");
      $("authMsg").textContent = deletionMessage;
      $("authMsg").classList.toggle("success", deletionMessage.startsWith("Your account,"));
    }
    await connect();
  } catch (error) {
    $("conn").textContent = "Could not initialize the app.";
    $("msg").textContent = error.message;
  }
}

$("soundToggle").onclick = () => {
  soundEnabled = !soundEnabled;
  try { localStorage.setItem("vector_sound", soundEnabled ? "on" : "off"); } catch {}
  updateSoundToggle();
  if (soundEnabled) ensureAudioContext();
  applyAudioVolumes();
};

window.addEventListener("storage", event => {
  if (event.key === "vector_sound") soundEnabled = event.newValue !== "off";
  if (event.key === "vector_effects_volume") {
    effectsVolume = readVolumePreference("vector_effects_volume", 0.8);
  }
  if (event.key === "vector_tick_volume") {
    tickVolume = readVolumePreference("vector_tick_volume", 0.55);
  }
  if (event.key === null || [
    "vector_sound",
    "vector_effects_volume",
    "vector_tick_volume",
  ].includes(event.key)) {
    updateSoundToggle();
    applyAudioVolumes();
  }
});

setLobbySection("online");
const ghostUsername = new URLSearchParams(location.search).get("ghost");
if (ghostUsername) {
  $("playerSearch").value = ghostUsername.slice(0, 32);
  setLobbySection("players");
}
initialize();
