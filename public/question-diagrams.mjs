import { formatPhysicsNotation, STANDARD_PHYSICS_NOTATION } from "./physics-notation.mjs";

const SVG_NS = "http://www.w3.org/2000/svg";
const VIEWBOX_WIDTH = 400;
const VIEWBOX_HEIGHT = 210;

export const SUPPORTED_DIAGRAM_TYPES = Object.freeze([
  "velocity-time",
  "horizontal-projectile",
  "vector-addition",
  "velocity-change",
  "force-diagram",
  "energy-transfer",
  "collision-track",
  "torque-arm",
  "oscillation",
  "fluid-depth",
  "incline-plane",
  "pulley-system",
  "connected-blocks",
  "circular-motion",
  "elevator",
  "xy-graph",
  "pendulum",
  "fluid-pipe",
  "linear-motion",
  "rotational-system",
  "fluid-system",
]);

const DIAGRAM_TITLES = Object.freeze({
  "velocity-time": "Velocity-time graph",
  "horizontal-projectile": "Projectile motion diagram",
  "vector-addition": "Vector addition diagram",
  "velocity-change": "Velocity change diagram",
  "force-diagram": "Free-body diagram",
  "energy-transfer": "Energy transfer diagram",
  "collision-track": "Collision diagram",
  "torque-arm": "Torque diagram",
  oscillation: "Oscillation diagram",
  "fluid-depth": "Fluid depth diagram",
  "incline-plane": "Incline plane diagram",
  "pulley-system": "Pulley system diagram",
  "connected-blocks": "Connected blocks diagram",
  "circular-motion": "Circular motion diagram",
  elevator: "Elevator tension diagram",
  "xy-graph": "Graph diagram",
  pendulum: "Pendulum diagram",
  "fluid-pipe": "Fluid flow diagram",
  "linear-motion": "Linear motion diagram",
  "rotational-system": "Rotational system diagram",
  "fluid-system": "Fluid system diagram",
});

let nextDiagramUid = 1;

function getDoc(svg, explicitDoc) {
  if (explicitDoc) return explicitDoc;
  if (svg?.ownerDocument) return svg.ownerDocument;
  if (typeof document !== "undefined") return document;
  throw new Error("No document available to render question diagram SVG.");
}

function svgNode(doc, name, attributes = {}, text) {
  const node = doc.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attributes)) {
    if (value !== undefined && value !== null) {
      node.setAttribute(key, String(value));
    }
  }
  if (text !== undefined) node.textContent = String(text);
  return node;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function clampTextX(x, anchor = "middle") {
  if (anchor === "start") return clamp(x, 12, VIEWBOX_WIDTH - 48);
  if (anchor === "end") return clamp(x, 48, VIEWBOX_WIDTH - 12);
  return clamp(x, 32, VIEWBOX_WIDTH - 32);
}

function clampTextY(y) {
  return clamp(y, 15, VIEWBOX_HEIGHT - 10);
}

function appendTextContent(doc, parent, content) {
  if (!content) return;
  if (typeof doc.createTextNode === "function") {
    parent.appendChild(doc.createTextNode(content));
  } else {
    parent.appendChild(svgNode(doc, "tspan", {}, content));
  }
}

function svgRichText(ctx, x, y, rawText, className, anchor = "middle", options = {}) {
  const { clampCoords = true, dy = null } = options;
  const formatted = formatPhysicsNotation(String(rawText), ctx.notation);
  const safeX = clampCoords ? clampTextX(x, anchor) : x;
  const safeY = clampCoords ? clampTextY(y) : y;
  const textEl = svgNode(ctx.doc, "text", {
    x: roundCoord(safeX),
    y: roundCoord(safeY),
    class: className,
    "text-anchor": anchor,
    ...(dy ? { dy } : {}),
  });

  // Render `_sub` patterns as proper baseline-shifted SVG tspans with no literal underscores.
  const subPattern = /([A-Za-z\u0391-\u03C9\u2206])_([A-Za-z0-9]+)/g;
  let lastIndex = 0;
  let needsReset = false;
  let match;
  while ((match = subPattern.exec(formatted)) !== null) {
    const lead = formatted.slice(lastIndex, match.index) + match[1];
    if (lead) {
      if (needsReset) {
        textEl.appendChild(svgNode(ctx.doc, "tspan", { dy: "-2.8" }, lead));
        needsReset = false;
      } else {
        appendTextContent(ctx.doc, textEl, lead);
      }
    }
    textEl.appendChild(svgNode(ctx.doc, "tspan", { dy: "2.8", class: "question-diagram-sub" }, match[2]));
    needsReset = true;
    lastIndex = match.index + match[0].length;
  }
  const tail = formatted.slice(lastIndex);
  if (tail) {
    if (needsReset) {
      textEl.appendChild(svgNode(ctx.doc, "tspan", { dy: "-2.8" }, tail));
    } else {
      appendTextContent(ctx.doc, textEl, tail);
    }
  }
  ctx.svg.appendChild(textEl);
  return textEl;
}

function roundCoord(value) {
  return Number(Number(value).toFixed(2));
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
  const cleaned = Math.abs(value) < 1e-9 ? 0 : value;
  return String(Number(cleaned.toFixed(2)));
}

function formatSignedValue(value, unit = "") {
  const rounded = Number((Math.abs(value) < 1e-9 ? 0 : value).toFixed(2));
  const suffix = unit ? ` ${unit}` : "";
  if (rounded === 0) return `0${suffix}`;
  return `${rounded > 0 ? "+" : "−"}${Math.abs(rounded)}${suffix}`;
}

const ARROW_VARIANT_CLASSES = {
  primary: "question-diagram-resultant",
  secondary: "question-diagram-component",
  danger: "question-diagram-change",
  success: "question-diagram-success",
  muted: "question-diagram-component",
  dimension: "question-diagram-dimension-line",
};

function drawArrow(ctx, x1, y1, x2, y2, variantOrClass = "primary", options = {}) {
  const baseClass = ARROW_VARIANT_CLASSES[variantOrClass] || variantOrClass;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = Math.hypot(dx, dy);
  if (length < 1e-3) return;
  const angle = Math.atan2(dy, dx);
  const headLen = Math.min(options.headLen ?? 8.5, Math.max(4, length * 0.45));
  const halfWidth = options.halfWidth ?? headLen * 0.44;
  // Shorten shaft slightly inside the arrowhead so round stroke-linecap never blunts the tip.
  const shaftEndOffset = Math.max(0, headLen - 1.8);
  const shaftX2 = x2 - Math.cos(angle) * shaftEndOffset;
  const shaftY2 = y2 - Math.sin(angle) * shaftEndOffset;

  const baseX = x2 - Math.cos(angle) * headLen;
  const baseY = y2 - Math.sin(angle) * headLen;
  const leftX = baseX - Math.sin(angle) * halfWidth;
  const leftY = baseY + Math.cos(angle) * halfWidth;
  const rightX = baseX + Math.sin(angle) * halfWidth;
  const rightY = baseY - Math.cos(angle) * halfWidth;

  ctx.svg.appendChild(svgNode(ctx.doc, "line", {
    x1: roundCoord(x1),
    y1: roundCoord(y1),
    x2: roundCoord(shaftX2),
    y2: roundCoord(shaftY2),
    class: baseClass,
  }));
  ctx.svg.appendChild(svgNode(ctx.doc, "polygon", {
    points: `${roundCoord(x2)},${roundCoord(y2)} ${roundCoord(leftX)},${roundCoord(leftY)} ${roundCoord(rightX)},${roundCoord(rightY)}`,
    class: `${baseClass}-head`,
  }));
}

function drawDoubleArrow(ctx, x1, y1, x2, y2, variantOrClass = "dimension") {
  const baseClass = ARROW_VARIANT_CLASSES[variantOrClass] || variantOrClass;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = Math.hypot(dx, dy);
  if (length < 1e-3) return;
  const angle = Math.atan2(dy, dx);
  const headLen = Math.min(6.5, length * 0.32);
  const halfWidth = 2.8;
  const trim = Math.max(0, headLen - 1.2);
  const sx1 = x1 + Math.cos(angle) * trim;
  const sy1 = y1 + Math.sin(angle) * trim;
  const sx2 = x2 - Math.cos(angle) * trim;
  const sy2 = y2 - Math.sin(angle) * trim;

  ctx.svg.appendChild(svgNode(ctx.doc, "line", {
    x1: roundCoord(sx1), y1: roundCoord(sy1),
    x2: roundCoord(sx2), y2: roundCoord(sy2),
    class: baseClass,
  }));

  for (const [tipX, tipY, dir] of [[x2, y2, 1], [x1, y1, -1]]) {
    const bx = tipX - Math.cos(angle) * headLen * dir;
    const by = tipY - Math.sin(angle) * headLen * dir;
    const lx = bx - Math.sin(angle) * halfWidth;
    const ly = by + Math.cos(angle) * halfWidth;
    const rx = bx + Math.sin(angle) * halfWidth;
    const ry = by - Math.cos(angle) * halfWidth;
    ctx.svg.appendChild(svgNode(ctx.doc, "polygon", {
      points: `${roundCoord(tipX)},${roundCoord(tipY)} ${roundCoord(lx)},${roundCoord(ly)} ${roundCoord(rx)},${roundCoord(ry)}`,
      class: `${baseClass}-head`,
    }));
  }
}

function drawDimension(ctx, x1, y1, x2, y2, label, options = {}) {
  const {
    labelOffset = 14,
    anchor = "middle",
    labelClass = "question-diagram-value",
    tickSize = 5,
    side = "auto",
    dx: manualDx = 0,
    dy: manualDy = 0,
  } = options;
  const vx = x2 - x1;
  const vy = y2 - y1;
  const len = Math.hypot(vx, vy);
  if (len < 1e-3) return;
  const nx = -vy / len;
  const ny = vx / len;

  // End ticks perpendicular to the dimension line
  ctx.svg.appendChild(svgNode(ctx.doc, "line", {
    x1: roundCoord(x1 - nx * tickSize), y1: roundCoord(y1 - ny * tickSize),
    x2: roundCoord(x1 + nx * tickSize), y2: roundCoord(y1 + ny * tickSize),
    class: "question-diagram-dimension",
  }));
  ctx.svg.appendChild(svgNode(ctx.doc, "line", {
    x1: roundCoord(x2 - nx * tickSize), y1: roundCoord(y2 - ny * tickSize),
    x2: roundCoord(x2 + nx * tickSize), y2: roundCoord(y2 + ny * tickSize),
    class: "question-diagram-dimension",
  }));
  drawDoubleArrow(ctx, x1, y1, x2, y2, "dimension");

  if (label) {
    const midX = (x1 + x2) / 2;
    const midY = (y1 + y2) / 2;
    let ox = manualDx;
    let oy = manualDy;
    if (!ox && !oy) {
      if (Math.abs(vx) >= Math.abs(vy)) {
        oy = side === "above" ? -labelOffset : labelOffset;
      } else {
        ox = side === "left" ? -labelOffset : labelOffset;
        oy = 4;
      }
    }
    svgRichText(ctx, midX + ox, midY + oy, label, labelClass, anchor);
  }
}

function drawSurface(ctx, x1, y1, x2, y2, side = "below", depth = 9) {
  let rx = x1, ry = y1, rw = x2 - x1, rh = depth;
  if (Math.abs(y2 - y1) <= 1e-3) {
    rx = Math.min(x1, x2);
    rw = Math.abs(x2 - x1);
    ry = side === "above" ? y1 - depth : y1;
    rh = depth;
  } else if (Math.abs(x2 - x1) <= 1e-3) {
    ry = Math.min(y1, y2);
    rh = Math.abs(y2 - y1);
    rx = side === "left" ? x1 - depth : x1;
    rw = depth;
  }
  ctx.svg.appendChild(svgNode(ctx.doc, "rect", {
    x: roundCoord(rx),
    y: roundCoord(ry),
    width: roundCoord(rw),
    height: roundCoord(rh),
    fill: `url(#${ctx.hatchId})`,
    class: "question-diagram-hatch",
  }));
  ctx.svg.appendChild(svgNode(ctx.doc, "line", {
    x1: roundCoord(x1), y1: roundCoord(y1),
    x2: roundCoord(x2), y2: roundCoord(y2),
    class: "question-diagram-surface",
  }));
}

function drawRightAngle(ctx, cx, cy, ux, uy, vx, vy, size = 9) {
  const p1x = cx + ux * size;
  const p1y = cy + uy * size;
  const p2x = p1x + vx * size;
  const p2y = p1y + vy * size;
  const p3x = cx + vx * size;
  const p3y = cy + vy * size;
  ctx.svg.appendChild(svgNode(ctx.doc, "path", {
    d: `M ${roundCoord(p1x)} ${roundCoord(p1y)} L ${roundCoord(p2x)} ${roundCoord(p2y)} L ${roundCoord(p3x)} ${roundCoord(p3y)}`,
    class: "question-diagram-right-angle",
  }));
}

function drawAngleArc(ctx, cx, cy, radius, startDeg, endDeg, label, labelRadiusOffset = 14) {
  const toRad = deg => deg * Math.PI / 180;
  const sRad = toRad(startDeg);
  const eRad = toRad(endDeg);
  const sx = cx + radius * Math.cos(sRad);
  const sy = cy - radius * Math.sin(sRad);
  const ex = cx + radius * Math.cos(eRad);
  const ey = cy - radius * Math.sin(eRad);
  let diff = endDeg - startDeg;
  while (diff < -180) diff += 360;
  while (diff > 180) diff -= 360;
  const sweep = diff >= 0 ? 0 : 1;
  const largeArc = Math.abs(diff) > 180 ? 1 : 0;
  ctx.svg.appendChild(svgNode(ctx.doc, "path", {
    d: `M ${roundCoord(sx)} ${roundCoord(sy)} A ${radius} ${radius} 0 ${largeArc} ${sweep} ${roundCoord(ex)} ${roundCoord(ey)}`,
    class: "question-diagram-arc",
  }));
  if (label) {
    const midRad = toRad(startDeg + diff / 2);
    const lx = cx + (radius + labelRadiusOffset) * Math.cos(midRad);
    const ly = cy - (radius + labelRadiusOffset) * Math.sin(midRad) + 4;
    svgRichText(ctx, lx, ly, label, "question-diagram-component-label", "middle");
  }
}

function drawSpring(ctx, x1, y1, x2, y2, coils = 6, amp = 7.5) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 12) return;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const lead = Math.min(10, len * 0.14);
  const bodyLen = len - 2 * lead;
  const segments = coils * 2;
  const step = bodyLen / segments;

  const pts = [
    `M ${roundCoord(x1)} ${roundCoord(y1)}`,
    `L ${roundCoord(x1 + ux * lead)} ${roundCoord(y1 + uy * lead)}`,
  ];
  for (let i = 0; i < segments; i++) {
    const dist = lead + (i + 0.5) * step;
    const sign = i % 2 === 0 ? 1 : -1;
    const px = x1 + ux * dist + nx * amp * sign;
    const py = y1 + uy * dist + ny * amp * sign;
    pts.push(`L ${roundCoord(px)} ${roundCoord(py)}`);
  }
  pts.push(`L ${roundCoord(x2 - ux * lead)} ${roundCoord(y2 - uy * lead)}`);
  pts.push(`L ${roundCoord(x2)} ${roundCoord(y2)}`);
  ctx.svg.appendChild(svgNode(ctx.doc, "path", {
    d: pts.join(" "),
    class: "question-diagram-spring",
  }));
}

function drawWheels(ctx, leftX, width, bottomY) {
  const r = 4.2;
  for (const cx of [leftX + width * 0.24, leftX + width * 0.76]) {
    ctx.svg.appendChild(svgNode(ctx.doc, "circle", {
      cx: roundCoord(cx), cy: roundCoord(bottomY - r), r,
      class: "question-diagram-wheel",
    }));
  }
}

function drawPulleyWheel(ctx, cx, cy, radius = 13) {
  ctx.svg.appendChild(svgNode(ctx.doc, "circle", {
    cx: roundCoord(cx), cy: roundCoord(cy), r: radius,
    class: "question-diagram-pulley",
  }));
  ctx.svg.appendChild(svgNode(ctx.doc, "circle", {
    cx: roundCoord(cx), cy: roundCoord(cy), r: Math.max(3, radius * 0.28),
    class: "question-diagram-point",
  }));
}

/* ============================================================================
 * 1. velocity-time
 * ========================================================================== */
function renderVelocityTimeDiagram(ctx, diagram) {
  const duration = positiveDiagramNumber(diagram.duration, "duration");
  const v0 = diagramNumber(diagram.initialVelocity, "initialVelocity");
  const v1 = diagramNumber(diagram.finalVelocity, "finalVelocity");
  const left = 66, right = 342, top = 26, bottom = 152;
  const low = Math.min(0, v0, v1);
  const high = Math.max(0, v0, v1);
  const span = Math.max(1, high - low);
  const padTop = span * 0.14;
  const padBot = low < 0 ? span * 0.14 : 0;
  const minV = low - padBot;
  const maxV = high + padTop;
  const yForV = v => bottom - ((v - minV) / (maxV - minV)) * (bottom - top);
  const zeroY = yForV(0);
  const y0 = yForV(v0);
  const y1 = yForV(v1);

  // Subtle horizontal gridlines
  for (const frac of [0.25, 0.5, 0.75, 1]) {
    const gy = bottom - frac * (bottom - top);
    ctx.svg.appendChild(svgNode(ctx.doc, "line", {
      x1: left, y1: roundCoord(gy), x2: right, y2: roundCoord(gy),
      class: "question-diagram-grid",
    }));
  }

  const addArea = (x1, va, x2, vb, cls) => {
    ctx.svg.appendChild(svgNode(ctx.doc, "path", {
      d: `M ${roundCoord(x1)} ${roundCoord(zeroY)} L ${roundCoord(x1)} ${roundCoord(yForV(va))} L ${roundCoord(x2)} ${roundCoord(yForV(vb))} L ${roundCoord(x2)} ${roundCoord(zeroY)} Z`,
      class: cls,
    }));
  };

  if (v0 * v1 < 0) {
    const crossingX = left + (right - left) * (-v0) / (v1 - v0);
    addArea(left, v0, crossingX, 0, "question-diagram-area-positive");
    addArea(crossingX, 0, right, v1, "question-diagram-area-negative");
  } else {
    addArea(left, v0, right, v1, (v0 + v1) < 0
      ? "question-diagram-area-negative"
      : "question-diagram-area-positive");
  }

  // Drop guide at t = duration
  ctx.svg.appendChild(svgNode(ctx.doc, "line", {
    x1: right, y1: roundCoord(Math.min(y1, bottom)), x2: right, y2: bottom + 4,
    class: "question-diagram-guide",
  }));

  // Arrowed axes
  drawArrow(ctx, left, bottom + 2, left, top - 12, "question-diagram-axis-arrow", { headLen: 7, halfWidth: 3 });
  drawArrow(ctx, left, zeroY, right + 16, zeroY, "question-diagram-axis-arrow", { headLen: 7, halfWidth: 3 });

  // Velocity line & endpoints
  ctx.svg.appendChild(svgNode(ctx.doc, "line", {
    x1: left, y1: roundCoord(y0), x2: right, y2: roundCoord(y1),
    class: "question-diagram-curve",
  }));
  ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx: left, cy: roundCoord(y0), r: 4, class: "question-diagram-point" }));
  ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx: right, cy: roundCoord(y1), r: 4, class: "question-diagram-point" }));

  // Axis & tick labels
  svgRichText(ctx, left - 6, 16, "v (m/s)", "question-diagram-axis-label", "start");
  svgRichText(ctx, left - 9, zeroY + 4, "0", "question-diagram-tick", "end");
  svgRichText(ctx, left, 173, "0 s", "question-diagram-tick", "middle");
  const tEndText = typeof diagram.durationLabel === "string" && diagram.durationLabel
    ? diagram.durationLabel
    : `${formatDiagramNumber(duration)} s`;
  svgRichText(ctx, right, 173, tEndText, "question-diagram-tick", "middle");
  svgRichText(ctx, (left + right) / 2, 193, "time t (s)", "question-diagram-axis-label", "middle");

  if (diagram.showValues) {
    const startText = typeof diagram.initialLabel === "string" && diagram.initialLabel
      ? diagram.initialLabel
      : formatSignedValue(v0, "m/s");
    const endText = typeof diagram.finalLabel === "string" && diagram.finalLabel
      ? diagram.finalLabel
      : formatSignedValue(v1, "m/s");

    const rising = y1 < y0;
    const initLabelY = rising
      ? (y0 + 16 <= bottom - 4 ? y0 + 16 : y0 - 10)
      : (y0 - 10 >= top + 6 ? y0 - 10 : y0 + 16);
    const finLabelY = rising
      ? (y1 - 10 >= top + 6 ? y1 - 10 : y1 + 17)
      : (y1 + 16 <= bottom - 4 ? y1 + 16 : y1 - 10);

    svgRichText(ctx, left + 10, initLabelY, startText, "question-diagram-value", "start");
    svgRichText(ctx, right - 10, finLabelY, endText, "question-diagram-value", "end");
  }
}

/* ============================================================================
 * 2. horizontal-projectile (also supports angled ground-to-ground launch)
 * ========================================================================== */
function renderProjectileDiagram(ctx, diagram) {
  const speed = positiveDiagramNumber(diagram.launchSpeed, "launchSpeed");

  // Optional angled projectile variant (ground-to-ground)
  if (typeof diagram.launchAngle === "number" && diagram.launchAngle > 0) {
    const deg = diagramNumber(diagram.launchAngle, "launchAngle");
    const groundY = 158;
    const launchX = 68;
    const landX = 330;
    const peakX = (launchX + landX) / 2;
    const peakY = 46;
    drawSurface(ctx, 26, groundY, 374, groundY, "below", 10);

    // Quadratic Bezier passing through (peakX, peakY) at t=0.5 requires control Y = 2*peakY - groundY
    const ctrlY = 2 * peakY - groundY;
    ctx.svg.appendChild(svgNode(ctx.doc, "path", {
      d: `M ${launchX} ${groundY} Q ${peakX} ${ctrlY} ${landX} ${groundY}`,
      class: "question-diagram-trajectory",
    }));
    ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx: launchX, cy: groundY, r: 4.5, class: "question-diagram-point" }));
    ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx: peakX, cy: peakY, r: 4, class: "question-diagram-point" }));
    ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx: landX, cy: groundY, r: 4.5, class: "question-diagram-point" }));

    const rad = clamp(deg, 18, 72) * Math.PI / 180;
    const vx2 = launchX + 66 * Math.cos(rad);
    const vy2 = groundY - 66 * Math.sin(rad);
    drawArrow(ctx, launchX, groundY, vx2, vy2, "primary");
    drawAngleArc(ctx, launchX, groundY, 26, 0, clamp(deg, 18, 72), `${formatDiagramNumber(deg)}°`, 16);

    const speedLabel = diagram.speedLabel || `v_0 = ${formatDiagramNumber(speed)} m/s`;
    svgRichText(ctx, vx2 + 6, vy2 - 8, speedLabel, "question-diagram-value", "start");

    if (diagram.topLabel) {
      drawArrow(ctx, peakX, peakY, peakX + 44, peakY, "secondary");
      svgRichText(ctx, peakX, peakY - 12, diagram.topLabel, "question-diagram-value", "middle");
    }
    if (diagram.knownHeight !== undefined && diagram.knownHeight !== null || diagram.heightLabel) {
      const hText = diagram.heightLabel || `H = ${formatDiagramNumber(positiveDiagramNumber(diagram.knownHeight, "knownHeight"))} m`;
      drawDimension(ctx, peakX, peakY + 4, peakX, groundY - 2, hText, { labelOffset: 10, anchor: "start" });
    }
    if (diagram.knownRange !== undefined || diagram.rangeLabel) {
      const rText = diagram.rangeLabel || (diagram.knownRange === null ? "R = ?" : `R = ${formatDiagramNumber(diagram.knownRange)} m`);
      drawDimension(ctx, launchX, groundY + 24, landX, groundY + 24, rText, { labelOffset: 15, side: "below" });
    }
    svgRichText(ctx, 374, 196, "schematic, not to scale", "question-diagram-note", "end");
    return;
  }

  if (diagram.knownHeight !== null) positiveDiagramNumber(diagram.knownHeight, "knownHeight");
  if (diagram.knownRange !== null) positiveDiagramNumber(diagram.knownRange, "knownRange");
  if (diagram.knownHeight === null && diagram.knownRange === null) {
    throw new TypeError("Question diagram needs a known height or range.");
  }

  const cliffEdgeX = 114;
  const launchY = 56;
  const groundY = 148;
  const landingX = 312;

  // Solid hatched cliff & ground
  ctx.svg.appendChild(svgNode(ctx.doc, "rect", {
    x: 42, y: launchY, width: cliffEdgeX - 42, height: groundY - launchY,
    fill: `url(#${ctx.hatchId})`,
    class: "question-diagram-hatch",
  }));
  drawSurface(ctx, 42, groundY, 356, groundY, "below", 10);
  ctx.svg.appendChild(svgNode(ctx.doc, "polyline", {
    points: `42,${launchY} ${cliffEdgeX},${launchY} ${cliffEdgeX},${groundY}`,
    class: "question-diagram-surface",
    fill: "none",
  }));

  // Horizontal launch parabolic arc
  ctx.svg.appendChild(svgNode(ctx.doc, "path", {
    d: `M ${cliffEdgeX} ${launchY} Q ${(cliffEdgeX + landingX) * 0.52} ${launchY} ${landingX} ${groundY}`,
    class: "question-diagram-trajectory",
  }));
  ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx: cliffEdgeX, cy: launchY, r: 4.5, class: "question-diagram-point" }));
  ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx: landingX, cy: groundY, r: 4.5, class: "question-diagram-point" }));

  drawArrow(ctx, cliffEdgeX + 6, launchY - 4, cliffEdgeX + 64, launchY - 4, "primary");
  svgRichText(ctx, cliffEdgeX + 36, launchY - 15, `v_x = ${formatDiagramNumber(speed)} m/s`, "question-diagram-value", "middle");

  // Clean left-side cliff height dimension (zero trajectory collision)
  const heightLabel = diagram.knownHeight === null ? "h = ?" : `h = ${formatDiagramNumber(diagram.knownHeight)} m`;
  drawDimension(ctx, 28, launchY, 28, groundY, heightLabel, { labelOffset: 6, anchor: "start", tickSize: 4 });
  ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: 28, y1: launchY, x2: 42, y2: launchY, class: "question-diagram-guide" }));

  // Clean below-ground range dimension
  const rangeLabel = diagram.knownRange === null ? "R = ?" : `R = ${formatDiagramNumber(diagram.knownRange)} m`;
  drawDimension(ctx, cliffEdgeX, groundY + 23, landingX, groundY + 23, rangeLabel, { labelOffset: 15, side: "below" });
  svgRichText(ctx, 376, 198, "schematic, not to scale", "question-diagram-note", "end");
}

/* ============================================================================
 * 3. vector-addition
 * ========================================================================== */
function renderVectorAdditionDiagram(ctx, diagram) {
  const x = positiveDiagramNumber(diagram.x, "x component");
  const y = positiveDiagramNumber(diagram.y, "y component");

  const maxW = 196;
  const maxH = 104;
  const scale = Math.min(maxW / x, maxH / y);
  const dx = Math.max(46, x * scale);
  const dy = Math.max(38, y * scale);

  const originX = Math.round(184 - dx / 2);
  const originY = Math.round(102 + dy / 2);
  const endX = originX + dx;
  const endY = originY - dy;

  // Component legs + right-angle square at (endX, originY)
  drawArrow(ctx, originX, originY, endX, originY, "secondary");
  drawArrow(ctx, endX, originY, endX, endY, "secondary");
  drawRightAngle(ctx, endX, originY, -1, 0, 0, -1, 9);

  // Resultant vector
  drawArrow(ctx, originX, originY, endX, endY, "primary");
  ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx: originX, cy: originY, r: 3.5, class: "question-diagram-point" }));

  if (diagram.angleLabel) {
    const deg = Math.atan2(dy, dx) * 180 / Math.PI;
    drawAngleArc(ctx, originX, originY, Math.min(28, dx * 0.45), 0, deg, diagram.angleLabel, 13);
  }

  // Labels placed cleanly outside the triangle
  svgRichText(ctx, (originX + endX) / 2, originY + 20, diagram.xLabel, "question-diagram-component-label", "middle");
  svgRichText(ctx, endX + 12, (originY + endY) / 2 + 4, diagram.yLabel, "question-diagram-component-label", "start");

  // Offset resultant label perpendicular-up-left from hypotenuse midpoint
  const hyp = Math.hypot(dx, dy);
  const nx = -dy / hyp;
  const ny = -dx / hyp;
  const midX = (originX + endX) / 2 + nx * 16;
  const midY = (originY + endY) / 2 + ny * 14;
  const resAnchor = dx > dy * 1.4 ? "middle" : "end";
  svgRichText(ctx, midX, midY, diagram.resultLabel, "question-diagram-value", resAnchor);

  if (diagram.originLabel) {
    svgRichText(ctx, originX - 6, originY + 18, diagram.originLabel, "question-diagram-note", "end");
  }
}

/* ============================================================================
 * 4. velocity-change
 * ========================================================================== */
function renderVelocityChangeDiagram(ctx, diagram) {
  const initialSpeed = positiveDiagramNumber(diagram.initialSpeed, "initialSpeed");
  const finalSpeed = positiveDiagramNumber(diagram.finalSpeed, "finalSpeed");
  const angleDegrees = diagramNumber(diagram.angleDegrees, "angleDegrees");
  if (angleDegrees < 0 || angleDegrees > 180) {
    throw new RangeError("Question diagram angleDegrees must be between 0 and 180.");
  }

  const angle = angleDegrees * Math.PI / 180;
  const uIx = initialSpeed;
  const uFx = finalSpeed * Math.cos(angle);
  const uFy = -finalSpeed * Math.sin(angle);
  const minUX = Math.min(0, uIx, uFx);
  const maxUX = Math.max(0, uIx, uFx);
  const spanX = Math.max(1e-3, maxUX - minUX);
  const spanY = Math.max(1e-3, Math.abs(uFy));
  const scale = Math.min(200 / spanX, 96 / spanY);

  const widthPx = spanX * scale;
  const heightPx = spanY * scale;
  const originX = 200 - widthPx / 2 - minUX * scale;
  const originY = 104 + heightPx / 2;

  const initialX = originX + uIx * scale;
  const finalX = originX + uFx * scale;
  const finalY = originY + uFy * scale;

  drawArrow(ctx, originX, originY, initialX, originY, "secondary");
  drawArrow(ctx, originX, originY, finalX, finalY, "primary");
  drawArrow(ctx, initialX, originY, finalX, finalY, "danger");
  ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx: originX, cy: originY, r: 3.5, class: "question-diagram-point" }));

  if (angleDegrees > 0 && angleDegrees < 180) {
    const arcLabel = diagram.angleLabel || `${formatDiagramNumber(angleDegrees)}°`;
    drawAngleArc(ctx, originX, originY, 22, 0, angleDegrees, arcLabel, 13);
  }

  const initialLabel = diagram.initialLabel || `v_i = ${formatDiagramNumber(initialSpeed)} m/s`;
  const finalLabel = diagram.finalLabel || `v_f = ${formatDiagramNumber(finalSpeed)} m/s`;
  const diffLabel = diagram.diffLabel || "Δv";

  svgRichText(ctx, (originX + initialX) / 2, originY + 21, initialLabel, "question-diagram-component-label", "middle");
  const vfAnchor = finalX >= originX ? "start" : "end";
  svgRichText(ctx, finalX + (finalX >= originX ? 8 : -8), finalY - 6, finalLabel, "question-diagram-value", vfAnchor);

  // Offset Δv label outward perpendicular to (initial -> final)
  const dvx = finalX - initialX;
  const dvy = finalY - originY;
  const dvLen = Math.max(1, Math.hypot(dvx, dvy));
  // Outward right/up normal
  const nx = -dvy / dvLen;
  const ny = dvx / dvLen;
  const outSign = (nx * ((initialX + finalX) / 2 - originX) + ny * ((originY + finalY) / 2 - originY)) >= 0 ? 1 : -1;
  svgRichText(
    ctx,
    (initialX + finalX) / 2 + nx * outSign * 16,
    (originY + finalY) / 2 + ny * outSign * 14,
    diffLabel,
    "question-diagram-change-label",
    "middle",
  );
}

/* ============================================================================
 * 5. force-diagram (Free-Body Diagram)
 * ========================================================================== */
function renderForceDiagram(ctx, diagram) {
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
  const magnitudes = forces.map(f => Math.hypot(f.x, f.y));
  const maxMag = Math.max(...magnitudes);
  if (maxMag === 0) throw new RangeError("Question diagram forces cannot all be zero.");
  const minNonZero = Math.min(...magnitudes.filter(m => m > 0));

  const surface = diagram.surface || "floor";
  const blockW = 46, blockH = 38;
  const cx = surface === "wall" ? 196 : 200;
  const cy = 104;

  // Draw supporting surface flush against the block
  if (surface === "floor") {
    drawSurface(ctx, 88, cy + blockH / 2, 312, cy + blockH / 2, "below", 10);
  } else if (surface === "wall") {
    drawSurface(ctx, cx + blockW / 2, 42, cx + blockW / 2, 168, "right", 10);
  } else if (surface === "ceiling") {
    drawSurface(ctx, 110, cy - blockH / 2, 290, cy - blockH / 2, "above", 10);
  }

  // Block + center dot
  ctx.svg.appendChild(svgNode(ctx.doc, "rect", {
    x: cx - blockW / 2, y: cy - blockH / 2, width: blockW, height: blockH, rx: 5,
    class: "question-diagram-block",
  }));
  ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx, cy, r: 3.2, class: "question-diagram-point" }));

  if (diagram.massLabel) {
    svgRichText(ctx, cx, cy + 4, diagram.massLabel, "question-diagram-block-label", "middle");
  }

  // Optional surface friction / displacement / acceleration indicators
  if (diagram.muLabel) {
    svgRichText(ctx, 112, cy + blockH / 2 + 23, diagram.muLabel, "question-diagram-note", "start");
  }
  if (diagram.displacementLabel) {
    drawDimension(ctx, cx - blockW / 2, cy + blockH / 2 + 26, cx + 100, cy + blockH / 2 + 26, diagram.displacementLabel, { labelOffset: 15, side: "below" });
  }
  if (diagram.accelLabel) {
    const dir = diagram.accelDir || "right";
    if (dir === "right" || dir === "left") {
      const sign = dir === "left" ? -1 : 1;
      const ax1 = 278 - sign * 22;
      const ax2 = 278 + sign * 22;
      drawArrow(ctx, ax1, 34, ax2, 34, "success", { headLen: 7 });
      svgRichText(ctx, 278, 22, diagram.accelLabel, "question-diagram-success-label", "middle");
    } else {
      const sign = dir === "up" ? -1 : 1;
      drawArrow(ctx, 304, 104 - sign * 20, 304, 104 + sign * 20, "success", { headLen: 7 });
      svgRichText(ctx, 314, 108, diagram.accelLabel, "question-diagram-success-label", "start");
    }
  }

  // Monotonic arrow length mapping [38, 66] from block boundary so small forces stay clearly legible
  const mapLen = mag => {
    if (mag === 0) return 0;
    if (Math.abs(maxMag - minNonZero) < 1e-9) return 54;
    return 38 + 28 * ((mag - minNonZero) / (maxMag - minNonZero));
  };

  const roleToVariant = role => {
    if (role === "friction" || role === "danger") return "danger";
    if (role === "normal" || role === "gravity" || role === "secondary") return "secondary";
    if (role === "net" || role === "success") return "success";
    return "primary";
  };

  forces.forEach(force => {
    const mag = Math.hypot(force.x, force.y);
    if (mag === 0) return;
    const ux = force.x / mag;
    const uy = -force.y / mag; // SVG y is downward

    // Start cleanly from the block perimeter along (ux, uy)
    const tx = Math.abs(ux) > 1e-6 ? (blockW / 2) / Math.abs(ux) : Infinity;
    const ty = Math.abs(uy) > 1e-6 ? (blockH / 2) / Math.abs(uy) : Infinity;
    const edgeT = Math.min(tx, ty);
    const sx = cx + ux * edgeT;
    const sy = cy + uy * edgeT;

    const arrowLen = mapLen(mag);
    const ex = sx + ux * arrowLen;
    const ey = sy + uy * arrowLen;

    const variant = force.role ? roleToVariant(force.role) : "primary";
    drawArrow(ctx, sx, sy, ex, ey, variant);

    // Optional dashed horizontal & angle arc for angled forces
    if (force.angleLabel && Math.abs(force.x) > 1e-6 && Math.abs(force.y) > 1e-6) {
      const hSign = force.x >= 0 ? 1 : -1;
      ctx.svg.appendChild(svgNode(ctx.doc, "line", {
        x1: roundCoord(sx), y1: roundCoord(sy),
        x2: roundCoord(sx + hSign * 42), y2: roundCoord(sy),
        class: "question-diagram-guide",
      }));
      const deg = Math.atan2(force.y, force.x) * 180 / Math.PI;
      drawAngleArc(ctx, sx, sy, 22, force.x >= 0 ? 0 : 180, deg, force.angleLabel, 13);
    }

    // Smart label placement based on dominant direction
    const absX = Math.abs(ux);
    const absY = Math.abs(uy);
    let lx = ex, ly = ey, anchor = "middle";
    if (absX >= absY * 1.4) {
      lx = ex + (ux > 0 ? 10 : -10);
      ly = ey + 4;
      anchor = ux > 0 ? "start" : "end";
    } else if (absY >= absX * 1.4) {
      lx = ex;
      ly = uy < 0 ? ey - 10 : ey + 16;
      anchor = "middle";
    } else {
      lx = ex + (ux >= 0 ? 9 : -9);
      ly = ey + (uy <= 0 ? -8 : 15);
      anchor = ux >= 0 ? "start" : "end";
    }
    const labelCls = variant === "danger" ? "question-diagram-change-label"
      : variant === "secondary" ? "question-diagram-component-label"
      : variant === "success" ? "question-diagram-success-label"
      : "question-diagram-value";
    svgRichText(ctx, lx, ly, force.label, labelCls, anchor);
  });
}

/* ============================================================================
 * 6. energy-transfer
 * ========================================================================== */
function renderEnergyTransferDiagram(ctx, diagram) {
  for (const key of ["fromLabel", "toLabel", "note"]) {
    if (typeof diagram[key] !== "string" || !diagram[key]) {
      throw new TypeError(`Question diagram ${key} must be a non-empty string.`);
    }
  }
  svgRichText(ctx, 90, 34, "INITIAL STATE", "question-diagram-kicker", "middle");
  svgRichText(ctx, 310, 34, "FINAL STATE", "question-diagram-kicker", "middle");

  ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: 24, y: 46, width: 132, height: 80, rx: 12, class: "question-diagram-block" }));
  ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: 244, y: 46, width: 132, height: 80, rx: 12, class: "question-diagram-block" }));

  // Subtle decorative energy bar meters inside each state card
  ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: 40, y: 100, width: 100, height: 8, rx: 4, class: "question-diagram-meter-bg" }));
  ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: 40, y: 100, width: 82, height: 8, rx: 4, class: "question-diagram-meter-primary" }));
  ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: 260, y: 100, width: 100, height: 8, rx: 4, class: "question-diagram-meter-bg" }));
  ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: 260, y: 100, width: 82, height: 8, rx: 4, class: "question-diagram-meter-success" }));

  svgRichText(ctx, 90, 82, diagram.fromLabel, "question-diagram-value", "middle");
  svgRichText(ctx, 310, 82, diagram.toLabel, "question-diagram-success-label", "middle");

  drawArrow(ctx, 168, 86, 232, 86, "primary");
  svgRichText(ctx, 200, 74, diagram.transferLabel || "conserved", "question-diagram-note", "middle");

  ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: 64, y: 146, width: 272, height: 32, rx: 16, class: "question-diagram-pill" }));
  svgRichText(ctx, 200, 166, diagram.note, "question-diagram-component-label", "middle");
}

/* ============================================================================
 * 7. collision-track (Clean side-by-side Before / After panels)
 * ========================================================================== */
function renderCollisionDiagram(ctx, diagram) {
  const m1 = positiveDiagramNumber(diagram.m1, "m1");
  const m2 = positiveDiagramNumber(diagram.m2, "m2");
  const outcome = diagram.outcome || "stick";
  const speed = outcome === "explosion"
    ? diagramNumber(diagram.speed ?? 0, "speed")
    : positiveDiagramNumber(diagram.speed, "speed");

  // Subtle vertical divider between Before & After
  ctx.svg.appendChild(svgNode(ctx.doc, "line", {
    x1: 200, y1: 20, x2: 200, y2: 184, class: "question-diagram-guide",
  }));

  // --- BEFORE PANEL (left: x 18..188) ---
  svgRichText(ctx, 103, 26, "BEFORE", "question-diagram-kicker", "middle");
  const trackY = 128;
  drawSurface(ctx, 18, trackY, 188, trackY, "below", 8);

  const c1x = 32, c1w = 46, cH = 30;
  const c2x = 126, c2w = 46;
  const m1Text = diagram.m1Label || `${formatDiagramNumber(m1)} kg`;
  const m2Text = diagram.m2Label || `${formatDiagramNumber(m2)} kg`;

  if (outcome === "explosion") {
    const bw = 72, bx = 67;
    ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: bx, y: trackY - cH - 5, width: bw, height: cH, rx: 5, class: "question-diagram-cart" }));
    ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: bx + bw / 2, y1: trackY - cH - 5, x2: bx + bw / 2, y2: trackY - 5, class: "question-diagram-dimension" }));
    drawWheels(ctx, bx, bw, trackY);
    svgRichText(ctx, bx + bw / 2, trackY - 16, diagram.beforeLabel || `${formatDiagramNumber(m1 + m2)} kg`, "question-diagram-block-label", "middle");
    svgRichText(ctx, bx + bw / 2, trackY - cH - 16, "at rest (v = 0)", "question-diagram-note", "middle");
  } else {
    ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: c1x, y: trackY - cH - 5, width: c1w, height: cH, rx: 5, class: "question-diagram-cart" }));
    drawWheels(ctx, c1x, c1w, trackY);
    svgRichText(ctx, c1x + c1w / 2, trackY - 16, m1Text, "question-diagram-block-label", "middle");

    ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: c2x, y: trackY - cH - 5, width: c2w, height: cH, rx: 5, class: "question-diagram-cart" }));
    drawWheels(ctx, c2x, c2w, trackY);
    svgRichText(ctx, c2x + c2w / 2, trackY - 16, m2Text, "question-diagram-block-label", "middle");

    drawArrow(ctx, c1x + 8, trackY - cH - 16, c1x + 48, trackY - cH - 16, "primary");
    svgRichText(ctx, c1x + 28, trackY - cH - 27, `${formatDiagramNumber(speed)} m/s`, "question-diagram-value", "middle");

    if (typeof diagram.v2 === "number" && diagram.v2 !== 0) {
      const v2 = diagram.v2;
      const sign = v2 > 0 ? 1 : -1;
      drawArrow(ctx, c2x + c2w / 2 - sign * 18, trackY - cH - 16, c2x + c2w / 2 + sign * 18, trackY - cH - 16, "secondary");
      svgRichText(ctx, c2x + c2w / 2, trackY - cH - 27, `${formatDiagramNumber(Math.abs(v2))} m/s`, "question-diagram-component-label", "middle");
    } else {
      svgRichText(ctx, c2x + c2w / 2, trackY - cH - 14, "v = 0", "question-diagram-note", "middle");
    }
  }

  // --- AFTER PANEL (right: x 212..382) ---
  svgRichText(ctx, 297, 26, "AFTER", "question-diagram-kicker", "middle");
  drawSurface(ctx, 212, trackY, 382, trackY, "below", 8);

  if (outcome === "stick" || (outcome === "opposite" && !diagram.separateAfter)) {
    const cw = 82, cx = 256;
    ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: cx, y: trackY - cH - 5, width: cw, height: cH, rx: 5, class: "question-diagram-cart" }));
    ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: cx + cw / 2, y1: trackY - cH - 5, x2: cx + cw / 2, y2: trackY - 5, class: "question-diagram-dimension" }));
    drawWheels(ctx, cx, cw, trackY);
    svgRichText(ctx, cx + cw * 0.25, trackY - 16, m1Text.replace(" kg", ""), "question-diagram-block-label", "middle");
    svgRichText(ctx, cx + cw * 0.75, trackY - 16, m2Text, "question-diagram-block-label", "middle");

    drawArrow(ctx, cx + 18, trackY - cH - 16, cx + cw - 8, trackY - cH - 16, "primary");
    svgRichText(ctx, cx + cw / 2, trackY - cH - 27, diagram.afterLabel || "v = ?", "question-diagram-value", "middle");
    svgRichText(ctx, 297, 162, diagram.afterNote || "carts stick together", "question-diagram-note", "middle");
  } else if (outcome === "explosion") {
    const a1x = 224, a2x = 324, w = 46;
    ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: a1x, y: trackY - cH - 5, width: w, height: cH, rx: 5, class: "question-diagram-cart" }));
    drawWheels(ctx, a1x, w, trackY);
    svgRichText(ctx, a1x + w / 2, trackY - 16, m1Text, "question-diagram-block-label", "middle");

    ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: a2x, y: trackY - cH - 5, width: w, height: cH, rx: 5, class: "question-diagram-cart" }));
    drawWheels(ctx, a2x, w, trackY);
    svgRichText(ctx, a2x + w / 2, trackY - 16, m2Text, "question-diagram-block-label", "middle");

    drawArrow(ctx, a1x + w - 6, trackY - cH - 16, a1x - 4, trackY - cH - 16, "danger");
    svgRichText(ctx, a1x + w / 2, trackY - cH - 27, diagram.afterLeftLabel || "v_1 = ?", "question-diagram-change-label", "middle");

    drawArrow(ctx, a2x + 6, trackY - cH - 16, a2x + w + 4, trackY - cH - 16, "primary");
    svgRichText(ctx, a2x + w / 2, trackY - cH - 27, diagram.afterRightLabel || "v_2 = ?", "question-diagram-value", "middle");
  } else {
    const a1x = 226, a2x = 318, w = 44;
    ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: a1x, y: trackY - cH - 5, width: w, height: cH, rx: 5, class: "question-diagram-cart" }));
    drawWheels(ctx, a1x, w, trackY);
    svgRichText(ctx, a1x + w / 2, trackY - 16, m1Text, "question-diagram-block-label", "middle");

    ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: a2x, y: trackY - cH - 5, width: w, height: cH, rx: 5, class: "question-diagram-cart" }));
    drawWheels(ctx, a2x, w, trackY);
    svgRichText(ctx, a2x + w / 2, trackY - 16, m2Text, "question-diagram-block-label", "middle");

    if (outcome === "rebound") {
      drawArrow(ctx, a1x + w - 6, trackY - cH - 16, a1x + 4, trackY - cH - 16, "danger");
      svgRichText(ctx, a1x + w / 2, trackY - cH - 27, diagram.afterLeftLabel || "rebounds", "question-diagram-change-label", "middle");
    } else {
      drawArrow(ctx, a1x + 6, trackY - cH - 16, a1x + w - 4, trackY - cH - 16, "secondary");
      svgRichText(ctx, a1x + w / 2, trackY - cH - 27, diagram.afterLeftLabel || "v_1'", "question-diagram-component-label", "middle");
    }
    drawArrow(ctx, a2x + 6, trackY - cH - 16, a2x + w - 2, trackY - cH - 16, "primary");
    svgRichText(ctx, a2x + w / 2, trackY - cH - 27, diagram.afterRightLabel || "v_2 = ?", "question-diagram-value", "middle");
  }
}

/* ============================================================================
 * 8. torque-arm
 * ========================================================================== */
function renderTorqueArmDiagram(ctx, diagram) {
  const distance = positiveDiagramNumber(diagram.distance, "distance");
  const angleDegrees = diagramNumber(diagram.angleDegrees, "angleDegrees");
  if (angleDegrees < 0 || angleDegrees > 180) {
    throw new RangeError("Question diagram angleDegrees must be between 0 and 180.");
  }

  const pivotX = 76;
  const pivotY = 128;
  const endX = 272;
  const angle = angleDegrees * Math.PI / 180;

  // Pivot support triangle + hatched base
  drawSurface(ctx, pivotX - 24, pivotY + 20, pivotX + 24, pivotY + 20, "below", 8);
  ctx.svg.appendChild(svgNode(ctx.doc, "polygon", {
    points: `${pivotX},${pivotY} ${pivotX - 15},${pivotY + 20} ${pivotX + 15},${pivotY + 20}`,
    class: "question-diagram-support",
  }));

  // Solid lever beam
  ctx.svg.appendChild(svgNode(ctx.doc, "rect", {
    x: pivotX - 8, y: pivotY - 5, width: endX - pivotX + 16, height: 10, rx: 5,
    class: "question-diagram-beam",
  }));
  ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx: pivotX, cy: pivotY, r: 5, class: "question-diagram-point" }));
  ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx: endX, cy: pivotY, r: 3.5, class: "question-diagram-point" }));

  // Dashed beam extension for clear angle reference
  ctx.svg.appendChild(svgNode(ctx.doc, "line", {
    x1: endX + 8, y1: pivotY, x2: endX + 52, y2: pivotY,
    class: "question-diagram-guide",
  }));

  // Force arrow rotated from beam line
  const forceLen = 68;
  const fx = endX + Math.cos(angle) * forceLen;
  const fy = pivotY - Math.sin(angle) * forceLen;
  drawArrow(ctx, endX, pivotY, fx, fy, "primary");

  if (angleDegrees > 0 && angleDegrees < 180) {
    if (angleDegrees === 90) {
      drawRightAngle(ctx, endX, pivotY, 1, 0, 0, -1, 10);
      svgRichText(ctx, endX + 16, pivotY - 12, "90°", "question-diagram-component-label", "start");
    } else if (angleDegrees < 90) {
      drawAngleArc(ctx, endX, pivotY, 24, 0, angleDegrees, `${formatDiagramNumber(angleDegrees)}°`, 13);
    } else {
      drawAngleArc(ctx, endX, pivotY, 24, angleDegrees, 180, `${formatDiagramNumber(180 - angleDegrees)}°`, 13);
    }
  }

  const fText = diagram.forceLabel || `F (${formatDiagramNumber(angleDegrees)}°)`;
  const fAnchor = Math.cos(angle) >= -0.15 ? "start" : "end";
  svgRichText(ctx, fx + (fAnchor === "start" ? 8 : -8), fy - 8, fText, "question-diagram-value", fAnchor);

  // Lever arm dimension cleanly separated below beam
  drawDimension(ctx, pivotX, pivotY + 34, endX, pivotY + 34, `r = ${formatDiagramNumber(distance)} m`, { labelOffset: 15, side: "below" });
  svgRichText(ctx, pivotX, pivotY + 34, "pivot", "question-diagram-note", "middle");
}

/* ============================================================================
 * 9. oscillation (Horizontal or Vertical Spring-Mass)
 * ========================================================================== */
function renderOscillationDiagram(ctx, diagram) {
  const amplitude = positiveDiagramNumber(diagram.amplitude, "amplitude");
  const orientation = diagram.orientation || "horizontal";

  if (orientation === "vertical") {
    const cx = 192;
    const ceilY = 26;
    drawSurface(ctx, 130, ceilY, 254, ceilY, "above", 9);
    const natY = 82;
    const stretchY = 138;
    ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: 112, y1: natY, x2: 246, y2: natY, class: "question-diagram-guide" }));
    svgRichText(ctx, 108, natY + 4, "unstretched", "question-diagram-note", "end");
    drawSpring(ctx, cx, ceilY, cx, stretchY - 18, 6, 8);
    ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: cx - 22, y: stretchY - 18, width: 44, height: 36, rx: 6, class: "question-diagram-block" }));
    if (diagram.massLabel) svgRichText(ctx, cx, stretchY + 4, diagram.massLabel, "question-diagram-block-label", "middle");
    if (diagram.kLabel) svgRichText(ctx, cx + 18, (ceilY + natY) / 2 + 4, diagram.kLabel, "question-diagram-component-label", "start");
    const dimLabel = diagram.dimLabel || `x = ${formatDiagramNumber(amplitude)} m`;
    drawDimension(ctx, cx + 56, natY, cx + 56, stretchY, dimLabel, { labelOffset: 10, anchor: "start" });
    return;
  }

  const wallX = 54;
  const trackY = 108;
  const leftX = 132;
  const eqX = 222;
  const rightX = 312;

  drawSurface(ctx, wallX, 52, wallX, trackY, "left", 10);
  drawSurface(ctx, wallX, trackY, 356, trackY, "below", 10);

  // Dashed equilibrium line & faint ghost outline at equilibrium
  ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: eqX, y1: 40, x2: eqX, y2: trackY + 34, class: "question-diagram-guide" }));
  ctx.svg.appendChild(svgNode(ctx.doc, "rect", {
    x: eqX - 18, y: trackY - 34, width: 36, height: 34, rx: 5,
    class: "question-diagram-ghost",
  }));

  // Right turning point tick
  ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: rightX, y1: trackY - 40, x2: rightX, y2: trackY - 6, class: "question-diagram-guide" }));

  // Coiled spring + active block at -A (or stretched +A if diagram.stretched)
  const blockX = diagram.stretched ? rightX : leftX;
  drawSpring(ctx, wallX, trackY - 17, blockX - 18, trackY - 17, 6, 7.5);
  ctx.svg.appendChild(svgNode(ctx.doc, "rect", {
    x: blockX - 18, y: trackY - 34, width: 36, height: 34, rx: 5,
    class: "question-diagram-block",
  }));
  if (diagram.massLabel) svgRichText(ctx, blockX, trackY - 13, diagram.massLabel, "question-diagram-block-label", "middle");
  if (diagram.kLabel) svgRichText(ctx, (wallX + blockX - 18) / 2, trackY - 34, diagram.kLabel, "question-diagram-component-label", "middle");

  svgRichText(ctx, eqX, 28, "equilibrium (x = 0)", "question-diagram-note", "middle");
  svgRichText(ctx, leftX, 62, diagram.stretched ? "−A" : "−A (turn)", "question-diagram-axis-label", "middle");
  svgRichText(ctx, rightX, 62, "+A", "question-diagram-axis-label", "middle");

  const dimText = diagram.dimLabel || `A = ${formatDiagramNumber(amplitude)} m`;
  drawDimension(ctx, Math.min(blockX, eqX), trackY + 30, Math.max(blockX, eqX), trackY + 30, dimText, { labelOffset: 16, side: "below" });
}

/* ============================================================================
 * 10. fluid-depth (Supports depth, two-layer oil/water, & floating/submerged block)
 * ========================================================================== */
function renderFluidDepthDiagram(ctx, diagram) {
  const depth = positiveDiagramNumber(diagram.depth, "depth");
  const left = 126, right = 264;
  const tankTop = 28, surfaceY = 48, bottomY = 166;

  // Fluid fill
  ctx.svg.appendChild(svgNode(ctx.doc, "rect", {
    x: left + 2, y: surfaceY, width: right - left - 4, height: bottomY - surfaceY,
    fill: `url(#${ctx.fluidId})`,
  }));

  if (diagram.topLayer) {
    const interfaceY = 92;
    ctx.svg.appendChild(svgNode(ctx.doc, "rect", {
      x: left + 2, y: surfaceY, width: right - left - 4, height: interfaceY - surfaceY,
      class: "question-diagram-oil",
    }));
    ctx.svg.appendChild(svgNode(ctx.doc, "line", {
      x1: left + 2, y1: interfaceY, x2: right - 2, y2: interfaceY,
      class: "question-diagram-meniscus",
    }));
    svgRichText(ctx, (left + right) / 2, (surfaceY + interfaceY) / 2 + 4, diagram.topLayer.label || "oil", "question-diagram-note", "middle");
    if (diagram.topLayer.depthLabel) {
      drawDimension(ctx, left - 26, surfaceY, left - 26, interfaceY, diagram.topLayer.depthLabel, { labelOffset: 8, anchor: "end", tickSize: 4 });
    }
    if (diagram.bottomDepthLabel) {
      drawDimension(ctx, left - 26, interfaceY, left - 26, bottomY, diagram.bottomDepthLabel, { labelOffset: 8, anchor: "end", tickSize: 4 });
    }
  }

  // Wavy water meniscus strictly inside tank walls
  const midX = (left + right) / 2;
  ctx.svg.appendChild(svgNode(ctx.doc, "path", {
    d: `M ${left + 2} ${surfaceY} Q ${left + 36} ${surfaceY - 4} ${midX} ${surfaceY} T ${right - 2} ${surfaceY}`,
    class: "question-diagram-meniscus",
  }));

  // Floating or submerged block if requested
  if (diagram.block) {
    const frac = clamp(diagramNumber(diagram.block.submergedFraction ?? 0.75, "submergedFraction"), 0.15, 1);
    const bw = 64, bh = 48;
    const bx = midX - bw / 2;
    const by = frac >= 1 ? 88 : surfaceY - bh * (1 - frac);
    ctx.svg.appendChild(svgNode(ctx.doc, "rect", {
      x: bx, y: roundCoord(by), width: bw, height: bh, rx: 5,
      class: "question-diagram-block",
    }));
    if (diagram.block.label) {
      svgRichText(ctx, midX, by + bh / 2 + 4, diagram.block.label, "question-diagram-block-label", "middle");
    }
    if (diagram.block.showForces) {
      drawArrow(ctx, midX - 10, by + 6, midX - 10, by - 24, "primary", { headLen: 7 });
      svgRichText(ctx, midX - 16, by - 12, "F_B", "question-diagram-value", "end");
      drawArrow(ctx, midX + 10, by + bh - 6, midX + 10, by + bh + 24, "secondary", { headLen: 7 });
      svgRichText(ctx, midX + 16, by + bh + 18, "mg", "question-diagram-component-label", "start");
    }
  } else {
    // Sensor point near bottom
    ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx: midX, cy: bottomY - 4, r: 4.5, class: "question-diagram-point" }));
    drawDimension(ctx, right + 28, surfaceY, right + 28, bottomY, diagram.depthLabel || `h = ${formatDiagramNumber(depth)} m`, { labelOffset: 8, anchor: "start", tickSize: 4 });
    ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: right, y1: surfaceY, x2: right + 28, y2: surfaceY, class: "question-diagram-guide" }));
    ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: right, y1: bottomY, x2: right + 28, y2: bottomY, class: "question-diagram-guide" }));
  }

  // Open tank walls extending cleanly ABOVE the liquid surface
  ctx.svg.appendChild(svgNode(ctx.doc, "polyline", {
    points: `${left},${tankTop} ${left},${bottomY} ${right},${bottomY} ${right},${tankTop}`,
    class: "question-diagram-fluid-container",
  }));

  svgRichText(ctx, midX, 188, diagram.fluidLabel || "water (ρ = 1000 kg/m³)", "question-diagram-note", "middle");
}

/* ============================================================================
 * 11. incline-plane
 * ========================================================================== */
function renderInclinePlaneDiagram(ctx, diagram) {
  const deg = diagramNumber(diagram.angleDegrees ?? 30, "angleDegrees");
  const visualDeg = clamp(deg, 22, 42);
  const rad = visualDeg * Math.PI / 180;
  const groundY = 166;
  const baseLeft = 64;
  const baseRight = 324;
  const height = Math.min(112, (baseRight - baseLeft) * Math.tan(rad));
  const topY = groundY - height;

  // Shaded ramp triangle + hatched ground
  ctx.svg.appendChild(svgNode(ctx.doc, "polygon", {
    points: `${baseLeft},${groundY} ${baseRight},${groundY} ${baseRight},${roundCoord(topY)}`,
    fill: `url(#${ctx.hatchId})`,
    class: "question-diagram-ramp",
  }));
  drawSurface(ctx, 36, groundY, 364, groundY, "below", 9);

  // Angle arc at baseLeft
  drawAngleArc(ctx, baseLeft, groundY, 34, 0, visualDeg, `${formatDiagramNumber(deg)}°`, 16);

  // Object centered midway up the slope
  const slopeLen = Math.hypot(baseRight - baseLeft, height);
  const ux = (baseRight - baseLeft) / slopeLen; // up-right along ramp
  const uy = (topY - groundY) / slopeLen;
  const nx = uy; // normal pointing up-left perpendicular to ramp (since uy < 0, nx < 0? Wait: clockwise rotation of (ux, uy) pointing upward: (uy, -ux) -> (negative, negative) = up-left!)
  const ny = -ux;

  const midFrac = 0.52;
  const contactX = baseLeft + (baseRight - baseLeft) * midFrac;
  const contactY = groundY + (topY - groundY) * midFrac;
  const shape = diagram.shape || "block";

  if (shape === "sphere" || shape === "disk" || shape === "hoop") {
    const r = 16;
    const ocx = contactX + nx * r;
    const ocy = contactY + ny * r;
    ctx.svg.appendChild(svgNode(ctx.doc, "circle", {
      cx: roundCoord(ocx), cy: roundCoord(ocy), r,
      class: shape === "hoop" ? "question-diagram-hoop" : "question-diagram-block",
    }));
    if (diagram.massLabel) svgRichText(ctx, ocx, ocy + 4, diagram.massLabel, "question-diagram-block-label", "middle");
    if (diagram.velocityLabel) {
      const sign = diagram.motionDir === "up" ? 1 : -1;
      drawArrow(ctx, ocx + nx * 24, ocy + ny * 24, ocx + nx * 24 + ux * sign * 42, ocy + ny * 24 + uy * sign * 42, "primary");
      svgRichText(ctx, ocx + nx * 36, ocy + ny * 34 - 4, diagram.velocityLabel, "question-diagram-value", "end");
    }
  } else {
    const bw = 40, bh = 28;
    const ocx = contactX + nx * (bh / 2);
    const ocy = contactY + ny * (bh / 2);
    const rotDeg = -visualDeg;
    const g = svgNode(ctx.doc, "g", {
      transform: `translate(${roundCoord(ocx)}, ${roundCoord(ocy)}) rotate(${roundCoord(rotDeg)})`,
    });
    g.appendChild(svgNode(ctx.doc, "rect", {
      x: -bw / 2, y: -bh / 2, width: bw, height: bh, rx: 4,
      class: "question-diagram-block",
    }));
    ctx.svg.appendChild(g);
    if (diagram.massLabel) svgRichText(ctx, ocx, ocy + 4, diagram.massLabel, "question-diagram-block-label", "middle");

    if (diagram.forceUpLabel) {
      const sx = ocx + ux * (bw / 2);
      const sy = ocy + uy * (bw / 2);
      const ex = sx + ux * 46;
      const ey = sy + uy * 46;
      drawArrow(ctx, sx, sy, ex, ey, "primary");
      svgRichText(ctx, ex + 4, ey - 8, diagram.forceUpLabel, "question-diagram-value", "start");
    }
    if (diagram.forceDownLabel) {
      const sx = ocx - ux * (bw / 2);
      const sy = ocy - uy * (bw / 2);
      const ex = sx - ux * 42;
      const ey = sy - uy * 42;
      drawArrow(ctx, sx, sy, ex, ey, "secondary");
      svgRichText(ctx, ex - 6, ey - 4, diagram.forceDownLabel, "question-diagram-component-label", "end");
    }
  }

  if (diagram.heightLabel) {
    drawDimension(ctx, baseRight + 20, roundCoord(topY), baseRight + 20, groundY, diagram.heightLabel, { labelOffset: 8, anchor: "start", tickSize: 4 });
  }
  if (diagram.muLabel) {
    svgRichText(ctx, (baseLeft + baseRight) / 2 + 24, groundY - 12, diagram.muLabel, "question-diagram-note", "middle");
  }
}

/* ============================================================================
 * 12. pulley-system (Atwood, Table+Pulley, Incline+Pulley)
 * ========================================================================== */
function renderPulleySystemDiagram(ctx, diagram) {
  const variant = diagram.variant || "atwood";

  if (variant === "atwood") {
    const px = 200, py = 52, r = 18;
    drawSurface(ctx, 130, 20, 270, 20, "above", 8);
    ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: px, y1: 20, x2: px, y2: py, class: "question-diagram-surface" }));
    const lx = px - r, rx = px + r;
    const ly = 132, ry = 148;
    ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: lx, y1: py, x2: lx, y2: ly - 16, class: "question-diagram-string" }));
    ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: rx, y1: py, x2: rx, y2: ry - 18, class: "question-diagram-string" }));
    drawPulleyWheel(ctx, px, py, r);

    ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: lx - 20, y: ly - 16, width: 40, height: 32, rx: 5, class: "question-diagram-block" }));
    svgRichText(ctx, lx, ly + 4, diagram.m1Label || "m_1", "question-diagram-block-label", "middle");

    ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: rx - 22, y: ry - 18, width: 44, height: 36, rx: 5, class: "question-diagram-block" }));
    svgRichText(ctx, rx, ry + 4, diagram.m2Label || "m_2", "question-diagram-block-label", "middle");

    if (diagram.pulleyLabel) {
      svgRichText(ctx, px + 28, py + 4, diagram.pulleyLabel, "question-diagram-note", "start");
    }
    if (diagram.tensionLabel) {
      svgRichText(ctx, lx - 12, (py + ly) / 2 - 4, diagram.tensionLabel, "question-diagram-value", "end");
    }
    if (diagram.accelLabel) {
      drawArrow(ctx, rx + 36, ry - 16, rx + 36, ry + 20, "success", { headLen: 7 });
      svgRichText(ctx, rx + 46, ry + 4, diagram.accelLabel, "question-diagram-success-label", "start");
    }
    return;
  }

  if (variant === "table") {
    const tableY = 92, tableRight = 262;
    drawSurface(ctx, 48, tableY, tableRight, tableY, "below", 10);
    drawSurface(ctx, tableRight, tableY, tableRight, 186, "left", 10);

    const px = tableRight + 12, py = tableY - 12, r = 12;
    ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: tableRight, y1: tableY, x2: px, y2: py, class: "question-diagram-surface" }));
    const m1x = 128;
    ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: m1x + 22, y1: py - r, x2: px, y2: py - r, class: "question-diagram-string" }));
    const hangY = 148;
    ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: px + r, y1: py, x2: px + r, y2: hangY - 16, class: "question-diagram-string" }));
    drawPulleyWheel(ctx, px, py, r);

    ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: m1x - 24, y: tableY - 36, width: 48, height: 36, rx: 5, class: "question-diagram-block" }));
    svgRichText(ctx, m1x, tableY - 14, diagram.m1Label || "m_1", "question-diagram-block-label", "middle");

    const m2cx = px + r;
    ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: m2cx - 19, y: hangY - 16, width: 38, height: 34, rx: 5, class: "question-diagram-block" }));
    svgRichText(ctx, m2cx, hangY + 5, diagram.m2Label || "m_2", "question-diagram-block-label", "middle");

    if (diagram.muLabel) svgRichText(ctx, m1x, tableY + 24, diagram.muLabel, "question-diagram-note", "middle");
    if (diagram.tensionLabel) svgRichText(ctx, (m1x + 22 + px) / 2, py - r - 10, diagram.tensionLabel, "question-diagram-value", "middle");
    if (diagram.pulleyLabel) svgRichText(ctx, px + 18, py - 18, diagram.pulleyLabel, "question-diagram-note", "start");
    if (diagram.heightLabel) drawDimension(ctx, m2cx + 34, hangY + 18, m2cx + 34, 188, diagram.heightLabel, { labelOffset: 8, anchor: "start", tickSize: 4 });
    return;
  }

  // "incline"
  const groundY = 166, leftX = 68, peakX = 256, topY = 58;
  ctx.svg.appendChild(svgNode(ctx.doc, "polygon", {
    points: `${leftX},${groundY} ${peakX},${groundY} ${peakX},${topY}`,
    fill: `url(#${ctx.hatchId})`,
    class: "question-diagram-ramp",
  }));
  drawSurface(ctx, 42, groundY, 344, groundY, "below", 9);

  const deg = diagram.angleDegrees ?? 30;
  drawAngleArc(ctx, leftX, groundY, 30, 0, 30, `${formatDiagramNumber(deg)}°`, 14);

  const px = peakX + 10, py = topY - 10, r = 11;
  ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: peakX, y1: topY, x2: px, y2: py, class: "question-diagram-surface" }));

  const slopeLen = Math.hypot(peakX - leftX, groundY - topY);
  const ux = (peakX - leftX) / slopeLen, uy = (topY - groundY) / slopeLen;
  const nx = uy, ny = -ux;
  const cx = leftX + (peakX - leftX) * 0.48 + nx * 14;
  const cy = groundY + (topY - groundY) * 0.48 + ny * 14;

  // String from block along ramp to pulley top
  ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: roundCoord(cx + ux * 18), y1: roundCoord(cy + uy * 18), x2: px - 5, y2: py - 9, class: "question-diagram-string" }));
  const hangY = 122;
  ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: px + r, y1: py, x2: px + r, y2: hangY - 14, class: "question-diagram-string" }));
  drawPulleyWheel(ctx, px, py, r);

  const rotDeg = -Math.atan2(groundY - topY, peakX - leftX) * 180 / Math.PI;
  const g = svgNode(ctx.doc, "g", { transform: `translate(${roundCoord(cx)}, ${roundCoord(cy)}) rotate(${roundCoord(rotDeg)})` });
  g.appendChild(svgNode(ctx.doc, "rect", { x: -20, y: -14, width: 40, height: 28, rx: 4, class: "question-diagram-block" }));
  ctx.svg.appendChild(g);
  svgRichText(ctx, cx, cy + 4, diagram.m1Label || "m_1", "question-diagram-block-label", "middle");

  ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: px + r - 18, y: hangY - 14, width: 36, height: 32, rx: 5, class: "question-diagram-block" }));
  svgRichText(ctx, px + r, hangY + 6, diagram.m2Label || "m_2", "question-diagram-block-label", "middle");
}

/* ============================================================================
 * 13. connected-blocks (push, string, stacked, hanging)
 * ========================================================================== */
function renderConnectedBlocksDiagram(ctx, diagram) {
  const variant = diagram.variant || "push";
  const masses = Array.isArray(diagram.masses) ? diagram.masses : ["m_1", "m_2"];

  if (variant === "hanging") {
    const cx = 200, ceilY = 26;
    drawSurface(ctx, 130, ceilY, 270, ceilY, "above", 8);
    ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: cx, y1: ceilY, x2: cx, y2: 58, class: "question-diagram-string" }));
    ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: cx - 28, y: 58, width: 56, height: 34, rx: 5, class: "question-diagram-block" }));
    svgRichText(ctx, cx, 79, masses[0] || "m_1", "question-diagram-block-label", "middle");

    ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: cx, y1: 92, x2: cx, y2: 122, class: "question-diagram-string" }));
    ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: cx - 32, y: 122, width: 64, height: 38, rx: 5, class: "question-diagram-block" }));
    svgRichText(ctx, cx, 145, masses[1] || "m_2", "question-diagram-block-label", "middle");

    svgRichText(ctx, cx + 12, 46, diagram.upperLabel || "T_upper = ?", "question-diagram-value", "start");
    return;
  }

  const floorY = 142;
  drawSurface(ctx, 36, floorY, 364, floorY, "below", 10);

  if (variant === "stacked") {
    const bw = 112, bh = 38;
    const tw = 66, th = 30;
    const bx = 200 - bw / 2;
    const tx = 200 - tw / 2;
    ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: bx, y: floorY - bh, width: bw, height: bh, rx: 5, class: "question-diagram-block" }));
    ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: tx, y: floorY - bh - th, width: tw, height: th, rx: 5, class: "question-diagram-block" }));
    svgRichText(ctx, 200, floorY - bh / 2 + 4, masses[1] || "m_b", "question-diagram-block-label", "middle");
    svgRichText(ctx, 200, floorY - bh - th / 2 + 4, masses[0] || "m_t", "question-diagram-block-label", "middle");
    if (diagram.forceLabel) {
      drawArrow(ctx, bx + bw, floorY - bh / 2, bx + bw + 56, floorY - bh / 2, "primary");
      svgRichText(ctx, bx + bw + 28, floorY - bh / 2 - 12, diagram.forceLabel, "question-diagram-value", "middle");
    }
    if (diagram.muLabel) svgRichText(ctx, 200, floorY - bh - th - 14, diagram.muLabel, "question-diagram-note", "middle");
    return;
  }

  if (variant === "string") {
    const w = 52, h = 38;
    const b1x = 104, b2x = 204;
    ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: b1x, y: floorY - h, width: w, height: h, rx: 5, class: "question-diagram-block" }));
    ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: b2x, y: floorY - h, width: w, height: h, rx: 5, class: "question-diagram-block" }));
    ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: b1x + w, y1: floorY - h / 2, x2: b2x, y2: floorY - h / 2, class: "question-diagram-string" }));
    svgRichText(ctx, b1x + w / 2, floorY - h / 2 + 4, masses[1] || "m_2", "question-diagram-block-label", "middle");
    svgRichText(ctx, b2x + w / 2, floorY - h / 2 + 4, masses[0] || "m_1", "question-diagram-block-label", "middle");
    if (diagram.tensionLabel) {
      svgRichText(ctx, (b1x + w + b2x) / 2, floorY - h / 2 - 11, diagram.tensionLabel, "question-diagram-component-label", "middle");
    }
    if (diagram.forceLabel) {
      drawArrow(ctx, b2x + w, floorY - h / 2, b2x + w + 56, floorY - h / 2, "primary");
      svgRichText(ctx, b2x + w + 28, floorY - h / 2 - 12, diagram.forceLabel, "question-diagram-value", "middle");
    }
    svgRichText(ctx, 200, floorY + 28, diagram.surfaceNote || "frictionless", "question-diagram-note", "middle");
    return;
  }

  // "push" (2 or 3 touching blocks)
  const count = Math.min(3, Math.max(2, masses.length));
  const bw = count === 3 ? 46 : 56;
  const bh = 38;
  const totalW = count * bw;
  const startX = 216 - totalW / 2;
  for (let i = 0; i < count; i++) {
    const bx = startX + i * bw;
    ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: bx, y: floorY - bh, width: bw, height: bh, rx: 4, class: "question-diagram-block" }));
    svgRichText(ctx, bx + bw / 2, floorY - bh / 2 + 4, masses[i], "question-diagram-block-label", "middle");
  }
  if (diagram.forceLabel) {
    drawArrow(ctx, startX - 58, floorY - bh / 2, startX, floorY - bh / 2, "primary");
    svgRichText(ctx, startX - 30, floorY - bh / 2 - 12, diagram.forceLabel, "question-diagram-value", "middle");
  }
  if (diagram.contactLabel) {
    const contactIdx = clamp(diagram.contactIndex ?? 1, 1, count - 1);
    const contactX = startX + contactIdx * bw;
    ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: contactX, y1: floorY - bh - 12, x2: contactX, y2: floorY + 2, class: "question-diagram-change" }));
    svgRichText(ctx, contactX, floorY - bh - 18, diagram.contactLabel, "question-diagram-change-label", "middle");
  }
  svgRichText(ctx, 200, floorY + 28, diagram.surfaceNote || "frictionless", "question-diagram-note", "middle");
}

/* ============================================================================
 * 14. circular-motion (conical, hill, dip, flat-curve, semicircular-turn, orbit, rotor)
 * ========================================================================== */
function renderCircularMotionDiagram(ctx, diagram) {
  const variant = diagram.variant || "flat-curve";

  if (variant === "semicircular-turn") {
    const cx = 200, cy = 112, r = 70;
    const startX = cx - r, endX = cx + r;
    ctx.svg.appendChild(svgNode(ctx.doc, "path", {
      d: `M ${startX} ${cy} A ${r} ${r} 0 0 1 ${endX} ${cy}`,
      class: "question-diagram-trajectory",
      fill: "none",
    }));
    ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx, cy, r: 3.5, class: "question-diagram-point" }));
    drawDoubleArrow(ctx, cx, cy, cx, cy - r, "dimension");
    if (diagram.radiusLabel) svgRichText(ctx, cx + 15, cy - r / 2, diagram.radiusLabel, "question-diagram-component-label", "start");
    return;
  }

  if (variant === "conical") {
    const topX = 200, topY = 28;
    const deg = diagramNumber(diagram.angleDegrees ?? 37, "angleDegrees");
    const len = 108;
    const rad = clamp(deg, 24, 48) * Math.PI / 180;
    const bobX = topX + len * Math.sin(rad);
    const bobY = topY + len * Math.cos(rad);
    const orbitY = bobY;
    const rx = bobX - topX;

    drawSurface(ctx, 130, topY, 270, topY, "above", 8);
    ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: topX, y1: topY, x2: topX, y2: orbitY, class: "question-diagram-guide" }));
    ctx.svg.appendChild(svgNode(ctx.doc, "ellipse", { cx: topX, cy: roundCoord(orbitY), rx: roundCoord(rx), ry: 18, class: "question-diagram-trajectory" }));
    ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: topX, y1: topY, x2: roundCoord(bobX), y2: roundCoord(bobY), class: "question-diagram-string" }));
    ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx: roundCoord(bobX), cy: roundCoord(bobY), r: 8, class: "question-diagram-point" }));

    drawAngleArc(ctx, topX, topY, 28, 270, 270 + clamp(deg, 24, 48), `${formatDiagramNumber(deg)}°`, 14);
    if (diagram.lengthLabel) svgRichText(ctx, (topX + bobX) / 2 + 12, (topY + bobY) / 2 - 4, diagram.lengthLabel, "question-diagram-value", "start");
    if (diagram.massLabel) svgRichText(ctx, bobX + 14, bobY + 4, diagram.massLabel, "question-diagram-block-label", "start");
    svgRichText(ctx, topX, orbitY + 34, "horizontal circular path", "question-diagram-note", "middle");
    return;
  }

  if (variant === "hill" || variant === "dip") {
    const cx = 200;
    const isHill = variant === "hill";
    const roadY = isHill ? 66 : 148;
    const endY = isHill ? 132 : 82;
    ctx.svg.appendChild(svgNode(ctx.doc, "path", {
      d: `M 72 ${endY} Q ${cx} ${isHill ? 22 : 192} 328 ${endY}`,
      class: "question-diagram-surface",
      fill: "none",
    }));
    const apexY = isHill ? 44 : 170;
    const carY = isHill ? apexY - 12 : apexY - 12;
    ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: cx - 22, y: carY - 12, width: 44, height: 22, rx: 6, class: "question-diagram-cart" }));
    if (diagram.massLabel) svgRichText(ctx, cx, carY + 3, diagram.massLabel, "question-diagram-block-label", "middle");

    drawArrow(ctx, cx + 26, carY, cx + 82, carY, "primary");
    if (diagram.speedLabel) svgRichText(ctx, cx + 56, carY - 10, diagram.speedLabel, "question-diagram-value", "middle");

    if (diagram.radiusLabel) {
      const centerMarkY = isHill ? 168 : 42;
      ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx, cy: centerMarkY, r: 3, class: "question-diagram-point" }));
      ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: cx, y1: isHill ? carY + 12 : centerMarkY, x2: cx, y2: isHill ? centerMarkY : carY - 12, class: "question-diagram-guide" }));
      svgRichText(ctx, cx + 10, (centerMarkY + carY) / 2 + 4, diagram.radiusLabel, "question-diagram-component-label", "start");
    }
    svgRichText(ctx, 118, isHill ? 186 : 28, isHill ? "crest of hill" : "bottom of dip", "question-diagram-note", "end");
    return;
  }

  if (variant === "rotor") {
    const cx = 190, w = 136, topY = 44, botY = 166;
    ctx.svg.appendChild(svgNode(ctx.doc, "ellipse", { cx, cy: topY, rx: w / 2, ry: 12, class: "question-diagram-axis" }));
    ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: cx - w / 2, y1: topY, x2: cx - w / 2, y2: botY, class: "question-diagram-surface" }));
    ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: cx + w / 2, y1: topY, x2: cx + w / 2, y2: botY, class: "question-diagram-surface" }));
    ctx.svg.appendChild(svgNode(ctx.doc, "ellipse", { cx, cy: botY, rx: w / 2, ry: 12, class: "question-diagram-axis" }));
    ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: cx, y1: 24, x2: cx, y2: 184, class: "question-diagram-guide" }));

    // Person/block pinned against right inner wall
    const bx = cx + w / 2 - 22, by = 92;
    ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: bx, y: by, width: 20, height: 34, rx: 4, class: "question-diagram-block" }));
    drawArrow(ctx, cx + w / 2 - 22, by + 17, cx + w / 2 - 58, by + 17, "primary", { headLen: 7 });
    svgRichText(ctx, cx + w / 2 - 42, by + 7, "N", "question-diagram-value", "middle");
    if (diagram.radiusLabel) drawDimension(ctx, cx, botY - 12, cx + w / 2, botY - 12, diagram.radiusLabel, { labelOffset: 14, side: "above" });
    if (diagram.muLabel) svgRichText(ctx, cx + w / 2 + 12, by + 20, diagram.muLabel, "question-diagram-note", "start");
    svgRichText(ctx, cx, 20, "ω = ?", "question-diagram-value", "middle");
    return;
  }

  // "flat-curve" or "orbit" (top-down circle)
  const cx = 186, cy = 108, r = 64;
  ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx, cy, r, class: "question-diagram-trajectory" }));
  ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx, cy, r: variant === "orbit" ? 11 : 3.5, class: "question-diagram-point" }));
  ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: cx, y1: cy, x2: cx + r, y2: cy, class: "question-diagram-guide" }));

  const ox = cx + r, oy = cy;
  ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx: ox, cy: oy, r: 6.5, class: "question-diagram-block" }));
  drawArrow(ctx, ox, oy, ox, oy - 52, "primary");
  if (diagram.inwardLabel) {
    drawArrow(ctx, ox - 8, oy, ox - 44, oy, "danger", { headLen: 7 });
    svgRichText(ctx, ox - 26, oy - 12, diagram.inwardLabel, "question-diagram-change-label", "middle");
  }

  if (diagram.speedLabel) svgRichText(ctx, ox + 12, oy - 36, diagram.speedLabel, "question-diagram-value", "start");
  if (diagram.radiusLabel) svgRichText(ctx, cx + r / 2 - 4, cy + 16, diagram.radiusLabel, "question-diagram-component-label", "middle");
  if (diagram.centerLabel) svgRichText(ctx, cx - 16, cy + 4, diagram.centerLabel, "question-diagram-note", "end");
}

/* ============================================================================
 * 15. elevator (Cab or Bucket on Cable)
 * ========================================================================== */
function renderElevatorDiagram(ctx, diagram) {
  const cx = 180;
  const cabTop = 58, cabW = 86, cabH = 88;
  ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: cx, y1: 18, x2: cx, y2: cabTop, class: "question-diagram-string" }));

  if (diagram.style === "bucket") {
    ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: cx - 32, y: cabTop + 18, width: 64, height: 56, rx: 6, class: "question-diagram-block" }));
    if (diagram.massLabel) svgRichText(ctx, cx, cabTop + 50, diagram.massLabel, "question-diagram-block-label", "middle");
    if (diagram.cableLabel) svgRichText(ctx, cx - 10, 42, diagram.cableLabel, "question-diagram-value", "end");
  } else {
    ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: cx - cabW / 2, y: cabTop, width: cabW, height: cabH, rx: 8, class: "question-diagram-cab" }));
    // Inner scale & passenger block
    ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: cx - 26, y: cabTop + cabH - 12, width: 52, height: 10, rx: 2, class: "question-diagram-scale" }));
    ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: cx - 18, y: cabTop + 26, width: 36, height: 48, rx: 5, class: "question-diagram-block" }));
    if (diagram.massLabel) svgRichText(ctx, cx, cabTop + 54, diagram.massLabel, "question-diagram-block-label", "middle");
    if (diagram.scaleLabel) svgRichText(ctx, cx, cabTop + cabH + 18, diagram.scaleLabel, "question-diagram-value", "middle");
    if (diagram.cableLabel) svgRichText(ctx, cx - 12, 40, diagram.cableLabel, "question-diagram-value", "end");
  }

  if (diagram.motionLabel) {
    const dir = diagram.motionDir || "up";
    const ax = 264;
    if (dir === "up") {
      drawArrow(ctx, ax, 130, ax, 70, "success");
    } else if (dir === "down") {
      drawArrow(ctx, ax, 70, ax, 130, "danger");
    } else {
      drawArrow(ctx, ax, 130, ax, 70, "secondary");
    }
    svgRichText(ctx, ax + 14, 104, diagram.motionLabel, dir === "down" ? "question-diagram-change-label" : "question-diagram-success-label", "start");
  }
}

/* ============================================================================
 * 16. xy-graph (General Piecewise Linear Graph: F-x, F-t, ω-t, τ-t, v-t)
 * ========================================================================== */
function renderXyGraphDiagram(ctx, diagram) {
  if (!Array.isArray(diagram.points) || diagram.points.length < 2) {
    throw new TypeError("xy-graph diagram needs at least two points.");
  }
  const pts = diagram.points.map((pt, i) => ({
    x: diagramNumber(pt.x, `point ${i} x`),
    y: diagramNumber(pt.y, `point ${i} y`),
    label: pt.label || null,
  }));

  const left = 68, right = 342, top = 28, bottom = 152;
  const minX = Math.min(0, ...pts.map(p => p.x));
  const maxX = Math.max(...pts.map(p => p.x));
  const minY = Math.min(0, ...pts.map(p => p.y));
  const maxY = Math.max(...pts.map(p => p.y));
  const spanX = Math.max(1e-3, maxX - minX);
  const spanY = Math.max(1e-3, maxY - minY);
  const padMaxY = maxY + spanY * 0.14;

  const px = x => left + ((x - minX) / spanX) * (right - left);
  const py = y => bottom - ((y - minY) / (padMaxY - minY)) * (bottom - top);
  const zeroY = py(0);

  for (const frac of [0.25, 0.5, 0.75, 1]) {
    const gy = bottom - frac * (bottom - top);
    ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: left, y1: roundCoord(gy), x2: right, y2: roundCoord(gy), class: "question-diagram-grid" }));
  }

  if (diagram.shadeArea !== false) {
    const areaPts = [
      `M ${roundCoord(px(pts[0].x))} ${roundCoord(zeroY)}`,
      ...pts.map(p => `L ${roundCoord(px(p.x))} ${roundCoord(py(p.y))}`),
      `L ${roundCoord(px(pts[pts.length - 1].x))} ${roundCoord(zeroY)} Z`,
    ];
    ctx.svg.appendChild(svgNode(ctx.doc, "path", { d: areaPts.join(" "), class: "question-diagram-area-positive" }));
  }

  drawArrow(ctx, left, bottom + 2, left, top - 14, "question-diagram-axis-arrow", { headLen: 7, halfWidth: 3 });
  drawArrow(ctx, left, zeroY, right + 16, zeroY, "question-diagram-axis-arrow", { headLen: 7, halfWidth: 3 });

  const polyPts = pts.map(p => `${roundCoord(px(p.x))},${roundCoord(py(p.y))}`).join(" ");
  ctx.svg.appendChild(svgNode(ctx.doc, "polyline", { points: polyPts, class: "question-diagram-curve", fill: "none" }));

  pts.forEach((p, idx) => {
    const sx = px(p.x), sy = py(p.y);
    ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx: roundCoord(sx), cy: roundCoord(sy), r: 3.8, class: "question-diagram-point" }));
    if (p.label) {
      const anchor = idx === 0 ? "start" : idx === pts.length - 1 ? "end" : "middle";
      const ly = sy <= top + 16 ? sy + 16 : sy - 9;
      svgRichText(ctx, sx + (anchor === "start" ? 6 : anchor === "end" ? -4 : 0), ly, p.label, "question-diagram-value", anchor);
    }
  });

  if (diagram.areaLabel) {
    svgRichText(ctx, (left + right) / 2, (top + bottom) / 2 + 16, diagram.areaLabel, "question-diagram-value", "middle");
  }

  // Axis ticks
  if (Array.isArray(diagram.xTicks)) {
    diagram.xTicks.forEach(tick => {
      const tx = px(diagramNumber(tick.value, "xTick"));
      ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: roundCoord(tx), y1: zeroY - 3, x2: roundCoord(tx), y2: bottom + 3, class: "question-diagram-guide" }));
      svgRichText(ctx, tx, 173, tick.label, "question-diagram-tick", "middle");
    });
  }
  if (Array.isArray(diagram.yTicks)) {
    diagram.yTicks.forEach(tick => {
      const ty = py(diagramNumber(tick.value, "yTick"));
      svgRichText(ctx, left - 8, ty + 4, tick.label, "question-diagram-tick", "end");
    });
  }

  if (diagram.yLabel) svgRichText(ctx, left - 6, 16, diagram.yLabel, "question-diagram-axis-label", "start");
  if (diagram.xLabel) svgRichText(ctx, (left + right) / 2, 194, diagram.xLabel, "question-diagram-axis-label", "middle");
}

/* ============================================================================
 * 17. pendulum
 * ========================================================================== */
function renderPendulumDiagram(ctx, diagram) {
  const deg = diagramNumber(diagram.angleDegrees ?? 37, "angleDegrees");
  const visualDeg = clamp(deg, 25, 72);
  const rad = visualDeg * Math.PI / 180;
  const px = 190, py = 26, L = 126;

  drawSurface(ctx, 118, py, 262, py, "above", 8);
  const eqY = py + L;
  const bobX = px + L * Math.sin(rad);
  const bobY = py + L * Math.cos(rad);

  // Vertical reference & arc
  ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: px, y1: py, x2: px, y2: eqY, class: "question-diagram-guide" }));
  ctx.svg.appendChild(svgNode(ctx.doc, "path", {
    d: `M ${px} ${eqY} A ${L} ${L} 0 0 0 ${roundCoord(bobX)} ${roundCoord(bobY)}`,
    class: "question-diagram-trajectory",
  }));

  // Taut string & bob at release angle + ghost bob at bottom
  ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: px, y1: py, x2: roundCoord(bobX), y2: roundCoord(bobY), class: "question-diagram-string" }));
  ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx: px, cy: eqY, r: 9, class: "question-diagram-ghost" }));
  ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx: roundCoord(bobX), cy: roundCoord(bobY), r: 10, class: "question-diagram-point" }));

  drawAngleArc(ctx, px, py, 30, 270, 270 + visualDeg, `${formatDiagramNumber(deg)}°`, 14);
  if (diagram.lengthLabel) {
    svgRichText(ctx, (px + bobX) / 2 + 12, (py + bobY) / 2 - 4, diagram.lengthLabel, "question-diagram-component-label", "start");
  }
  if (diagram.massLabel) {
    svgRichText(ctx, bobX + 16, bobY + 4, diagram.massLabel, "question-diagram-block-label", "start");
  }
  if (diagram.heightLabel) {
    ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: roundCoord(bobX), y1: roundCoord(bobY), x2: 120, y2: roundCoord(bobY), class: "question-diagram-guide" }));
    drawDimension(ctx, 118, roundCoord(bobY), 118, eqY, diagram.heightLabel, { labelOffset: 8, anchor: "end", tickSize: 4 });
  }
  if (diagram.bottomLabel) {
    svgRichText(ctx, px, eqY + 24, diagram.bottomLabel, "question-diagram-value", "middle");
  }
}

/* ============================================================================
 * 18. fluid-pipe (Continuity / Venturi Pipe & Hydraulic Lift)
 * ========================================================================== */
function renderFluidPipeDiagram(ctx, diagram) {
  const variant = diagram.variant || "pipe";

  if (variant === "hydraulic") {
    const baseY = 166;
    const lCx = 112, lHalf = 22, lPistonY = 82;
    const rCx = 276, rHalf = 54, rPistonY = 92;

    // U-tube fluid fill
    const pathD = [
      `M ${lCx - lHalf} ${lPistonY}`,
      `L ${lCx - lHalf} ${baseY}`,
      `L ${rCx + rHalf} ${baseY}`,
      `L ${rCx + rHalf} ${rPistonY}`,
      `L ${rCx - rHalf} ${rPistonY}`,
      `L ${rCx - rHalf} ${baseY - 26}`,
      `L ${lCx + lHalf} ${baseY - 26}`,
      `L ${lCx + lHalf} ${lPistonY} Z`,
    ].join(" ");
    ctx.svg.appendChild(svgNode(ctx.doc, "path", { d: pathD, fill: `url(#${ctx.fluidId})` }));

    // Outer & inner walls
    ctx.svg.appendChild(svgNode(ctx.doc, "polyline", {
      points: `${lCx - lHalf},54 ${lCx - lHalf},${baseY} ${rCx + rHalf},${baseY} ${rCx + rHalf},54`,
      class: "question-diagram-fluid-container",
    }));
    ctx.svg.appendChild(svgNode(ctx.doc, "polyline", {
      points: `${lCx + lHalf},54 ${lCx + lHalf},${baseY - 26} ${rCx - rHalf},${baseY - 26} ${rCx - rHalf},54`,
      class: "question-diagram-fluid-container",
    }));

    // Pistons
    ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: lCx - lHalf + 2, y: lPistonY - 8, width: lHalf * 2 - 4, height: 10, rx: 2, class: "question-diagram-block" }));
    ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: rCx - rHalf + 2, y: rPistonY - 8, width: rHalf * 2 - 4, height: 10, rx: 2, class: "question-diagram-block" }));

    drawArrow(ctx, lCx, 28, lCx, lPistonY - 12, "primary");
    if (diagram.leftLabel) svgRichText(ctx, lCx, 19, diagram.leftLabel, "question-diagram-value", "middle");
    if (diagram.leftAreaLabel) svgRichText(ctx, lCx, 188, diagram.leftAreaLabel, "question-diagram-component-label", "middle");

    drawArrow(ctx, rCx, rPistonY - 12, rCx, 36, "success");
    if (diagram.rightLabel) svgRichText(ctx, rCx, 24, diagram.rightLabel, "question-diagram-success-label", "middle");
    if (diagram.rightAreaLabel) svgRichText(ctx, rCx, 188, diagram.rightAreaLabel, "question-diagram-component-label", "middle");
    return;
  }

  // Smooth tapering pipe
  const cy = 104;
  const xL = 52, xMid1 = 152, xMid2 = 224, xR = 348;
  const h1 = 44, h2 = 22;
  const pipeFill = `M ${xL} ${cy - h1} L ${xMid1} ${cy - h1} C 184 ${cy - h1}, 192 ${cy - h2}, ${xMid2} ${cy - h2} L ${xR} ${cy - h2} L ${xR} ${cy + h2} L ${xMid2} ${cy + h2} C 192 ${cy + h2}, 184 ${cy + h1}, ${xMid1} ${cy + h1} L ${xL} ${cy + h1} Z`;
  ctx.svg.appendChild(svgNode(ctx.doc, "path", { d: pipeFill, fill: `url(#${ctx.fluidId})` }));
  ctx.svg.appendChild(svgNode(ctx.doc, "path", {
    d: `M ${xL} ${cy - h1} L ${xMid1} ${cy - h1} C 184 ${cy - h1}, 192 ${cy - h2}, ${xMid2} ${cy - h2} L ${xR} ${cy - h2}`,
    class: "question-diagram-fluid-container",
  }));
  ctx.svg.appendChild(svgNode(ctx.doc, "path", {
    d: `M ${xL} ${cy + h1} L ${xMid1} ${cy + h1} C 184 ${cy + h1}, 192 ${cy + h2}, ${xMid2} ${cy + h2} L ${xR} ${cy + h2}`,
    class: "question-diagram-fluid-container",
  }));

  drawArrow(ctx, 76, cy, 134, cy, "primary");
  drawArrow(ctx, 250, cy, 326, cy, "primary");

  if (diagram.leftLabel) svgRichText(ctx, 102, 42, diagram.leftLabel, "question-diagram-value", "middle");
  if (diagram.rightLabel) svgRichText(ctx, 288, 64, diagram.rightLabel, "question-diagram-value", "middle");
  if (diagram.leftSubLabel) svgRichText(ctx, 102, 174, diagram.leftSubLabel, "question-diagram-component-label", "middle");
  if (diagram.rightSubLabel) svgRichText(ctx, 288, 174, diagram.rightSubLabel, "question-diagram-component-label", "middle");
}

/* ============================================================================
 * 19. linear-motion (Horizontal tracks, vertical free-fall/toss/bounce, wall rebound)
 * ========================================================================== */
function renderLinearMotionDiagram(ctx, diagram) {
  const variant = diagram.variant || "horizontal";

  if (variant === "same-origin") {
    if (!Array.isArray(diagram.objects) || diagram.objects.length !== 2) {
      throw new TypeError("A same-origin motion diagram needs exactly two objects.");
    }
    const cx = 200;
    const objectRows = [54, 126];
    ctx.svg.appendChild(svgNode(ctx.doc, "line", {
      x1: cx, y1: objectRows[0] + 28, x2: cx, y2: objectRows[1] + 28,
      class: "question-diagram-guide",
    }));

    diagram.objects.forEach((obj, idx) => {
      const topY = objectRows[idx];
      const trackY = topY + 28;
      ctx.svg.appendChild(svgNode(ctx.doc, "line", {
        x1: 56, y1: trackY, x2: 344, y2: trackY,
        class: "question-diagram-axis",
      }));
      ctx.svg.appendChild(svgNode(ctx.doc, "rect", {
        x: cx - 28, y: topY, width: 56, height: 28, rx: 5,
        class: "question-diagram-block",
      }));
      if (obj.label) svgRichText(ctx, cx, topY + 18, obj.label, "question-diagram-block-label", "middle");
      if (obj.speedLabel && obj.dir !== "none") {
        const sign = obj.dir === "left" ? -1 : 1;
        drawArrow(ctx, cx - sign * 18, topY - 16, cx + sign * 24, topY - 16, idx === 0 ? "primary" : "secondary");
        svgRichText(ctx, cx, topY - 28, obj.speedLabel, idx === 0 ? "question-diagram-value" : "question-diagram-component-label", "middle");
      } else if (obj.speedLabel) {
        svgRichText(ctx, cx, topY - 10, obj.speedLabel, "question-diagram-note", "middle");
      }
    });
    return;
  }

  if (variant === "wall-rebound") {
    const surface = diagram.surface || "wall";
    if (surface === "floor") {
      const floorY = 148;
      drawSurface(ctx, 62, floorY, 338, floorY, "below", 10);
      ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx: 148, cy: floorY - 12, r: 10, class: "question-diagram-block" }));
      drawArrow(ctx, 148, 52, 148, floorY - 26, "primary");
      if (diagram.inLabel) svgRichText(ctx, 134, 90, diagram.inLabel, "question-diagram-value", "end");

      ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx: 252, cy: floorY - 12, r: 10, class: "question-diagram-block" }));
      drawArrow(ctx, 252, floorY - 26, 252, 62, "danger");
      if (diagram.outLabel) svgRichText(ctx, 266, 94, diagram.outLabel, "question-diagram-change-label", "start");
      if (diagram.noteLabel) svgRichText(ctx, 200, 182, diagram.noteLabel, "question-diagram-note", "middle");
      return;
    }

    const wallX = 304;
    drawSurface(ctx, wallX, 38, wallX, 166, "right", 10);
    const by = 84;
    ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx: 274, cy: by, r: 11, class: "question-diagram-block" }));
    drawArrow(ctx, 114, by, 256, by, "primary");
    if (diagram.inLabel) svgRichText(ctx, 184, by - 12, diagram.inLabel, "question-diagram-value", "middle");

    if (diagram.outLabel) {
      const oy = 128;
      drawArrow(ctx, 268, oy, 126, oy, "danger");
      svgRichText(ctx, 196, oy + 20, diagram.outLabel, "question-diagram-change-label", "middle");
    }
    if (diagram.noteLabel) svgRichText(ctx, 200, 186, diagram.noteLabel, "question-diagram-note", "middle");
    return;
  }

  if (variant === "vertical") {
    const dir = diagram.dir || "up";
    const groundY = 166;
    drawSurface(ctx, 56, groundY, 344, groundY, "below", 10);

    if (dir === "collide") {
      const cx = 190, topY = 44;
      ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx, cy: topY, r: 9, class: "question-diagram-block" }));
      drawArrow(ctx, cx, topY + 13, cx, 92, "secondary");
      svgRichText(ctx, cx + 16, topY + 20, diagram.massLabel || "Ball A (dropped)", "question-diagram-component-label", "start");

      ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx, cy: groundY - 9, r: 9, class: "question-diagram-point" }));
      drawArrow(ctx, cx, groundY - 22, cx, 108, "primary");
      if (diagram.initialLabel) svgRichText(ctx, cx + 16, groundY - 22, diagram.initialLabel, "question-diagram-value", "start");
      if (diagram.heightLabel) drawDimension(ctx, 124, topY, 124, groundY, diagram.heightLabel, { labelOffset: 10, anchor: "end", tickSize: 4 });
      if (diagram.finalLabel) svgRichText(ctx, cx - 16, 102, diagram.finalLabel, "question-diagram-value", "end");
      return;
    }

    if (dir === "compare") {
      const ax = 134, bx = 266;
      const ay = 46, by = 64;
      ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx: ax, cy: ay, r: 10, class: "question-diagram-block" }));
      drawArrow(ctx, ax, ay + 14, ax, groundY - 8, "primary");
      svgRichText(ctx, ax, ay - 14, diagram.massLabel || "A", "question-diagram-block-label", "middle");
      if (diagram.heightLabel) svgRichText(ctx, ax - 14, (ay + groundY) / 2, diagram.heightLabel, "question-diagram-component-label", "end");

      ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx: bx, cy: by, r: 12, class: "question-diagram-block" }));
      drawArrow(ctx, bx, by + 16, bx, groundY - 8, "secondary");
      svgRichText(ctx, bx, by - 16, diagram.secondMassLabel || "B", "question-diagram-block-label", "middle");
      if (diagram.reboundLabel) svgRichText(ctx, bx + 16, (by + groundY) / 2, diagram.reboundLabel, "question-diagram-component-label", "start");
      svgRichText(ctx, 200, 192, diagram.finalLabel || "no air resistance", "question-diagram-note", "middle");
      return;
    }

    if (dir === "bounce") {
      const x1 = 148, x2 = 252, y1 = 44, y2 = 82;
      ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx: x1, cy: y1, r: 9, class: "question-diagram-block" }));
      drawArrow(ctx, x1, y1 + 12, x1, groundY - 6, "secondary");
      if (diagram.heightLabel) svgRichText(ctx, x1 - 14, (y1 + groundY) / 2, diagram.heightLabel, "question-diagram-component-label", "end");

      ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx: x2, cy: y2, r: 9, class: "question-diagram-point" }));
      drawArrow(ctx, x2, groundY - 8, x2, y2 + 12, "primary");
      if (diagram.reboundLabel) svgRichText(ctx, x2 + 14, (y2 + groundY) / 2, diagram.reboundLabel, "question-diagram-value", "start");
      if (diagram.massLabel) svgRichText(ctx, 200, 26, diagram.massLabel, "question-diagram-note", "middle");
      return;
    }

    // "up" or "down"
    const cx = 190, topY = 46;
    if (dir === "down") {
      ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx, cy: topY, r: 10, class: "question-diagram-block" }));
      ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx, cy: groundY - 9, r: 8, class: "question-diagram-ghost" }));
      drawArrow(ctx, cx, topY + 14, cx, groundY - 22, "primary");
      if (diagram.massLabel) svgRichText(ctx, cx - 18, topY + 4, diagram.massLabel, "question-diagram-block-label", "end");
      if (diagram.initialLabel) svgRichText(ctx, cx + 16, topY + 24, diagram.initialLabel, "question-diagram-value", "start");
      if (diagram.finalLabel) svgRichText(ctx, cx + 16, groundY - 16, diagram.finalLabel, "question-diagram-value", "start");
    } else {
      ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx, cy: groundY - 10, r: 10, class: "question-diagram-block" }));
      ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx, cy: topY, r: 8, class: "question-diagram-ghost" }));
      drawArrow(ctx, cx, groundY - 24, cx, topY + 14, "primary");
      if (diagram.massLabel) svgRichText(ctx, cx - 18, groundY - 12, diagram.massLabel, "question-diagram-block-label", "end");
      if (diagram.initialLabel) svgRichText(ctx, cx + 16, groundY - 24, diagram.initialLabel, "question-diagram-value", "start");
      if (diagram.finalLabel) svgRichText(ctx, cx + 16, topY + 4, diagram.finalLabel, "question-diagram-value", "start");
    }
    if (diagram.heightLabel) {
      drawDimension(ctx, 118, topY, 118, groundY, diagram.heightLabel, { labelOffset: 10, anchor: "end", tickSize: 4 });
    }
    return;
  }

  // "horizontal"
  const trackY = 128;
  drawSurface(ctx, 36, trackY, 364, trackY, "below", 10);

  if (Array.isArray(diagram.objects) && diagram.objects.length) {
    const count = diagram.objects.length;
    const xs = diagram.objects.map((obj, idx) => {
      if (typeof obj.xFrac === "number") return 56 + clamp(obj.xFrac, 0.08, 0.92) * 288;
      if (count === 1) return 180;
      return 86 + (idx / (count - 1)) * 228;
    });
    diagram.objects.forEach((obj, idx) => {
      const cx = xs[idx];
      ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: roundCoord(cx - 22), y: trackY - 30, width: 44, height: 30, rx: 5, class: "question-diagram-block" }));
      if (obj.label) svgRichText(ctx, cx, trackY - 11, obj.label, "question-diagram-block-label", "middle");
      if (obj.subLabel) svgRichText(ctx, cx, trackY + 23, obj.subLabel, "question-diagram-tick", "middle");
      if (obj.speedLabel && obj.dir !== "none") {
        const sign = obj.dir === "left" ? -1 : 1;
        drawArrow(ctx, cx - sign * 18, trackY - 46, cx + sign * 24, trackY - 46, idx === 0 ? "primary" : "secondary");
        svgRichText(ctx, cx, trackY - 58, obj.speedLabel, idx === 0 ? "question-diagram-value" : "question-diagram-component-label", "middle");
      } else if (obj.speedLabel) {
        svgRichText(ctx, cx, trackY - 42, obj.speedLabel, "question-diagram-note", "middle");
      }
    });
    if (diagram.distanceLabel && xs.length >= 2) {
      drawDimension(ctx, xs[0], trackY + 34, xs[xs.length - 1], trackY + 34, diagram.distanceLabel, { labelOffset: 16, side: "below" });
    }
    return;
  }

  // Single-object horizontal motion
  const xStart = 104, xEnd = 296;
  ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: xStart - 22, y: trackY - 32, width: 44, height: 32, rx: 5, class: "question-diagram-block" }));
  ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: xEnd - 22, y: trackY - 32, width: 44, height: 32, rx: 5, class: "question-diagram-ghost" }));
  drawArrow(ctx, xStart + 28, trackY - 16, xEnd - 28, trackY - 16, "primary");

  if (diagram.massLabel) svgRichText(ctx, xStart, trackY - 12, diagram.massLabel, "question-diagram-block-label", "middle");
  if (diagram.initialLabel) svgRichText(ctx, xStart, trackY - 44, diagram.initialLabel, "question-diagram-value", "middle");
  if (diagram.finalLabel) svgRichText(ctx, xEnd, trackY - 44, diagram.finalLabel, "question-diagram-value", "middle");
  if (diagram.forceLabel) svgRichText(ctx, (xStart + xEnd) / 2, trackY - 28, diagram.forceLabel, "question-diagram-component-label", "middle");
  if (diagram.distanceLabel) {
    drawDimension(ctx, xStart, trackY + 26, xEnd, trackY + 26, diagram.distanceLabel, { labelOffset: 16, side: "below" });
  }
}

/* ============================================================================
 * 20. rotational-system (wheel, beam, coaxial, rod-collision, rolling-flat, elliptical-orbit)
 * ========================================================================== */
function renderRotationalSystemDiagram(ctx, diagram) {
  const variant = diagram.variant || "wheel";

  if (variant === "rolling-flat") {
    const floorY = 152, cx = 186, r = 34;
    const shape = diagram.shape || "disk";
    drawSurface(ctx, 46, floorY, 354, floorY, "below", 10);
    const cy = floorY - r;
    ctx.svg.appendChild(svgNode(ctx.doc, "circle", {
      cx, cy, r,
      class: shape === "hoop" ? "question-diagram-hoop" : "question-diagram-block",
    }));
    ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx, cy, r: 3.5, class: "question-diagram-point" }));
    drawArrow(ctx, cx, cy, cx + 82, cy, "primary");
    if (diagram.speedLabel) svgRichText(ctx, cx + 62, cy - 12, diagram.speedLabel, "question-diagram-value", "start");

    // Clockwise rotation arc near top
    ctx.svg.appendChild(svgNode(ctx.doc, "path", {
      d: `M ${cx - 24} ${cy - r - 12} A 34 34 0 0 1 ${cx + 24} ${cy - r - 12}`,
      class: "question-diagram-arc",
    }));
    drawArrow(ctx, cx + 18, cy - r - 15, cx + 27, cy - r - 10, "secondary", { headLen: 6, halfWidth: 2.6 });
    if (diagram.omegaLabel) svgRichText(ctx, cx, cy - r - 28, diagram.omegaLabel, "question-diagram-component-label", "middle");
    if (diagram.inertiaLabel) svgRichText(ctx, cx, floorY + 28, diagram.inertiaLabel, "question-diagram-note", "middle");
    return;
  }

  if (variant === "elliptical-orbit") {
    const cx = 200, cy = 104, rx = 128, ry = 60;
    ctx.svg.appendChild(svgNode(ctx.doc, "ellipse", { cx, cy, rx, ry, class: "question-diagram-trajectory" }));
    const fx = cx - 58;
    ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx: fx, cy, r: 10, class: "question-diagram-point" }));
    if (diagram.focusLabel) svgRichText(ctx, fx, cy + 22, diagram.focusLabel, "question-diagram-note", "middle");

    const px = cx - rx, ax = cx + rx;
    ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: px, y1: cy, x2: fx, y2: cy, class: "question-diagram-guide" }));
    ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: fx, y1: cy, x2: ax, y2: cy, class: "question-diagram-guide" }));
    ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx: px, cy, r: 5.5, class: "question-diagram-block" }));
    ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx: ax, cy, r: 5.5, class: "question-diagram-block" }));

    drawArrow(ctx, px, cy - 8, px, cy - 48, "primary");
    drawArrow(ctx, ax, cy + 8, ax, cy + 40, "secondary");
    if (diagram.r1Label) svgRichText(ctx, (px + fx) / 2, cy + 16, diagram.r1Label, "question-diagram-component-label", "middle");
    if (diagram.r2Label) svgRichText(ctx, (fx + ax) / 2, cy - 10, diagram.r2Label, "question-diagram-component-label", "middle");
    if (diagram.v1Label) svgRichText(ctx, px - 10, cy - 30, diagram.v1Label, "question-diagram-value", "end");
    if (diagram.v2Label) svgRichText(ctx, ax + 10, cy + 30, diagram.v2Label, "question-diagram-component-label", "start");
    return;
  }

  if (variant === "beam") {
    const leftX = 76, rightX = 324, beamY = 104, beamW = rightX - leftX;
    const pivotFrac = clamp(diagram.pivotFraction ?? 0.5, 0, 1);
    const pivotX = leftX + pivotFrac * beamW;

    if (pivotFrac === 0) {
      drawSurface(ctx, leftX, 36, leftX, 172, "left", 10);
    } else if (!diagram.twoSupports) {
      ctx.svg.appendChild(svgNode(ctx.doc, "polygon", {
        points: `${roundCoord(pivotX)},${beamY + 5} ${roundCoord(pivotX - 13)},${beamY + 26} ${roundCoord(pivotX + 13)},${beamY + 26}`,
        class: "question-diagram-support",
      }));
      drawSurface(ctx, pivotX - 24, beamY + 26, pivotX + 24, beamY + 26, "below", 8);
    }

    ctx.svg.appendChild(svgNode(ctx.doc, "rect", {
      x: leftX, y: beamY - 5, width: beamW, height: 10, rx: 4,
      class: "question-diagram-beam",
    }));
    ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx: roundCoord(pivotX), cy: beamY, r: 4.2, class: "question-diagram-point" }));

    if (diagram.cableLabel) {
      const topWallY = 44;
      ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: rightX, y1: beamY - 5, x2: leftX, y2: topWallY, class: "question-diagram-string" }));
      svgRichText(ctx, (leftX + rightX) / 2 + 12, (beamY + topWallY) / 2 - 8, diagram.cableLabel, "question-diagram-value", "start");
    }

    if (Array.isArray(diagram.loads)) {
      diagram.loads.slice(0, 4).forEach(load => {
        const lx = leftX + clamp(load.pos, 0, 1) * beamW;
        if (load.dir === "up") {
          drawArrow(ctx, lx, beamY + 42, lx, beamY + 7, "success", { headLen: 7 });
          svgRichText(ctx, lx, beamY + 56, load.label, "question-diagram-success-label", "middle");
        } else {
          drawArrow(ctx, lx, beamY - 42, lx, beamY - 7, "primary", { headLen: 7 });
          svgRichText(ctx, lx, beamY - 52, load.label, "question-diagram-value", "middle");
        }
      });
    }
    if (diagram.lengthLabel) {
      drawDimension(ctx, leftX, 172, rightX, 172, diagram.lengthLabel, { labelOffset: 15, side: "below" });
    }
    return;
  }

  if (variant === "coaxial") {
    const cx = 200;
    ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: cx, y1: 24, x2: cx, y2: 186, class: "question-diagram-guide" }));
    ctx.svg.appendChild(svgNode(ctx.doc, "ellipse", { cx, cy: 62, rx: 62, ry: 16, class: "question-diagram-block" }));
    drawArrow(ctx, cx - 28, 38, cx + 28, 38, "primary", { headLen: 6.5 });
    if (diagram.topLabel) svgRichText(ctx, cx + 74, 62, diagram.topLabel, "question-diagram-value", "start");
    if (diagram.topSubLabel) svgRichText(ctx, cx - 74, 62, diagram.topSubLabel, "question-diagram-component-label", "end");

    drawArrow(ctx, cx, 82, cx, 114, "secondary", { headLen: 6.5 });
    ctx.svg.appendChild(svgNode(ctx.doc, "ellipse", { cx, cy: 138, rx: 74, ry: 18, class: "question-diagram-block" }));
    if (diagram.bottomLabel) svgRichText(ctx, cx + 82, 142, diagram.bottomLabel, "question-diagram-value", "start");
    if (diagram.bottomSubLabel) svgRichText(ctx, cx - 82, 142, diagram.bottomSubLabel, "question-diagram-component-label", "end");
    if (diagram.noteLabel) svgRichText(ctx, cx, 184, diagram.noteLabel, "question-diagram-note", "middle");
    return;
  }

  if (variant === "rod-collision") {
    const px = 216, py = 30, len = 122;
    drawSurface(ctx, px - 48, py, px + 48, py, "above", 8);
    ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: px - 5, y: py, width: 10, height: len, rx: 4, class: "question-diagram-beam" }));
    ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx: px, cy: py, r: 4.5, class: "question-diagram-point" }));

    const hitY = py + len - 6;
    ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx: 112, cy: hitY, r: 9, class: "question-diagram-point" }));
    drawArrow(ctx, 125, hitY, px - 10, hitY, "primary");
    if (diagram.ballLabel) svgRichText(ctx, 152, hitY - 12, diagram.ballLabel, "question-diagram-value", "middle");
    if (diagram.rodLabel) svgRichText(ctx, px + 14, (py + hitY) / 2, diagram.rodLabel, "question-diagram-component-label", "start");
    if (diagram.omegaLabel) svgRichText(ctx, px + 14, hitY + 4, diagram.omegaLabel, "question-diagram-value", "start");
    if (diagram.lengthLabel) drawDimension(ctx, px + 68, py, px + 68, py + len, diagram.lengthLabel, { labelOffset: 8, anchor: "start", tickSize: 4 });
    return;
  }

  // "wheel" (front-on disk / hoop / rotor)
  const cx = 192, cy = 104, r = 52;
  const shape = diagram.shape || "disk";
  ctx.svg.appendChild(svgNode(ctx.doc, "circle", {
    cx, cy, r,
    class: shape === "hoop" ? "question-diagram-hoop" : "question-diagram-block",
  }));
  ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx, cy, r: 4, class: "question-diagram-point" }));
  ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: cx, y1: cy, x2: cx + r, y2: cy, class: "question-diagram-guide" }));
  if (diagram.radiusLabel) svgRichText(ctx, cx + r / 2, cy + 14, diagram.radiusLabel, "question-diagram-component-label", "middle");

  ctx.svg.appendChild(svgNode(ctx.doc, "path", {
    d: `M ${cx - 32} ${cy - r - 12} A 54 54 0 0 1 ${cx + 32} ${cy - r - 12}`,
    class: "question-diagram-arc",
  }));
  drawArrow(ctx, cx + 22, cy - r - 16, cx + 34, cy - r - 10, "primary", { headLen: 6.5, halfWidth: 2.8 });
  if (diagram.omegaLabel) svgRichText(ctx, cx, cy - r - 24, diagram.omegaLabel, "question-diagram-value", "middle");
  if (diagram.rimLabel) {
    drawArrow(ctx, cx + r, cy, cx + r, cy - 52, "danger");
    svgRichText(ctx, cx + r + 12, cy - 30, diagram.rimLabel, "question-diagram-change-label", "start");
  }
  if (diagram.inwardLabel) {
    drawArrow(ctx, cx + r - 4, cy, cx + r - 38, cy, "secondary", { headLen: 6.5 });
    svgRichText(ctx, cx + r + 12, cy + 6, diagram.inwardLabel, "question-diagram-component-label", "start");
  }
  if (diagram.inertiaLabel) svgRichText(ctx, cx, cy + r + 24, diagram.inertiaLabel, "question-diagram-note", "middle");
}

/* ============================================================================
 * 21. fluid-system (efflux/Torricelli, u-tube manometer, pressure-surface / dam)
 * ========================================================================== */
function renderFluidSystemDiagram(ctx, diagram) {
  const variant = diagram.variant || "efflux";

  if (variant === "u-tube") {
    const lX = 148, rX = 252, botY = 166, topY = 34, ifaceY = 122;
    const armHalf = 14;
    // Left arm & bottom mercury/base
    ctx.svg.appendChild(svgNode(ctx.doc, "rect", {
      x: lX - armHalf, y: ifaceY - 26, width: armHalf * 2, height: botY - (ifaceY - 26),
      fill: `url(#${ctx.fluidId})`,
    }));
    ctx.svg.appendChild(svgNode(ctx.doc, "rect", {
      x: lX - armHalf, y: botY - 24, width: (rX - lX) + armHalf * 2, height: 24,
      fill: `url(#${ctx.fluidId})`,
    }));
    // Right arm oil/water column
    ctx.svg.appendChild(svgNode(ctx.doc, "rect", {
      x: rX - armHalf, y: ifaceY, width: armHalf * 2, height: botY - ifaceY,
      fill: `url(#${ctx.fluidId})`,
    }));
    ctx.svg.appendChild(svgNode(ctx.doc, "rect", {
      x: rX - armHalf, y: 66, width: armHalf * 2, height: ifaceY - 66,
      class: "question-diagram-oil",
    }));

    // Outer & inner U-tube walls
    ctx.svg.appendChild(svgNode(ctx.doc, "polyline", {
      points: `${lX - armHalf},${topY} ${lX - armHalf},${botY} ${rX + armHalf},${botY} ${rX + armHalf},${topY}`,
      class: "question-diagram-fluid-container",
    }));
    ctx.svg.appendChild(svgNode(ctx.doc, "polyline", {
      points: `${lX + armHalf},${topY} ${lX + armHalf},${botY - 24} ${rX - armHalf},${botY - 24} ${rX - armHalf},${topY}`,
      class: "question-diagram-fluid-container",
    }));
    ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: lX - 30, y1: ifaceY, x2: rX + 30, y2: ifaceY, class: "question-diagram-guide" }));

    if (diagram.leftColLabel) svgRichText(ctx, lX - 24, 96, diagram.leftColLabel, "question-diagram-value", "end");
    if (diagram.rightColLabel) svgRichText(ctx, rX + 24, 92, diagram.rightColLabel, "question-diagram-value", "start");
    if (diagram.bottomLabel) svgRichText(ctx, 200, 188, diagram.bottomLabel, "question-diagram-note", "middle");
    return;
  }

  if (variant === "pressure-surface") {
    if (diagram.dam) {
      const wallX = 248, baseY = 166, waterTop = 58;
      ctx.svg.appendChild(svgNode(ctx.doc, "rect", { x: 84, y: waterTop, width: wallX - 84, height: baseY - waterTop, fill: `url(#${ctx.fluidId})` }));
      drawSurface(ctx, wallX, 42, wallX, baseY, "right", 12);
      drawSurface(ctx, 72, baseY, 326, baseY, "below", 9);
      drawArrow(ctx, 178, 90, wallX - 4, 90, "primary", { headLen: 7 });
      drawArrow(ctx, 162, 118, wallX - 4, 118, "primary", { headLen: 7 });
      drawArrow(ctx, 146, 146, wallX - 4, 146, "primary", { headLen: 7 });
      if (diagram.depthLabel) drawDimension(ctx, 70, waterTop, 70, baseY, diagram.depthLabel, { labelOffset: 8, anchor: "end", tickSize: 4 });
      if (diagram.pressureLabel) svgRichText(ctx, 304, 108, diagram.pressureLabel, "question-diagram-value", "start");
      if (diagram.areaLabel) svgRichText(ctx, 200, 190, diagram.areaLabel, "question-diagram-note", "middle");
      return;
    }
    // Flat plate / hatch with uniform perpendicular force arrows
    const plateY = 132;
    drawSurface(ctx, 96, plateY, 304, plateY, "below", 10);
    for (const ax of [130, 176, 224, 270]) {
      drawArrow(ctx, ax, 62, ax, plateY - 4, "primary", { headLen: 7 });
    }
    if (diagram.forceLabel) svgRichText(ctx, 200, 44, diagram.forceLabel, "question-diagram-value", "middle");
    if (diagram.areaLabel) svgRichText(ctx, 200, 166, diagram.areaLabel, "question-diagram-component-label", "middle");
    if (diagram.pressureLabel) svgRichText(ctx, 200, 188, diagram.pressureLabel, "question-diagram-note", "middle");
    return;
  }

  // "efflux" (Torricelli tank & water jet)
  const left = 84, right = 188, tankTop = 32, surfaceY = 50, bottomY = 156, holeY = 112;
  ctx.svg.appendChild(svgNode(ctx.doc, "rect", {
    x: left + 2, y: surfaceY, width: right - left - 4, height: bottomY - surfaceY,
    fill: `url(#${ctx.fluidId})`,
  }));
  drawSurface(ctx, 56, bottomY, 344, bottomY, "below", 9);
  ctx.svg.appendChild(svgNode(ctx.doc, "polyline", {
    points: `${left},${tankTop} ${left},${bottomY} ${right},${bottomY} ${right},${holeY + 5}`,
    class: "question-diagram-fluid-container",
  }));
  ctx.svg.appendChild(svgNode(ctx.doc, "line", { x1: right, y1: tankTop, x2: right, y2: holeY - 5, class: "question-diagram-fluid-container" }));
  ctx.svg.appendChild(svgNode(ctx.doc, "path", {
    d: `M ${right} ${holeY} Q 252 ${holeY} 302 ${bottomY}`,
    class: "question-diagram-trajectory",
  }));
  drawArrow(ctx, right + 4, holeY, right + 44, holeY, "primary", { headLen: 7 });
  if (diagram.speedLabel) svgRichText(ctx, right + 28, holeY - 12, diagram.speedLabel, "question-diagram-value", "start");
  if (diagram.depthLabel) drawDimension(ctx, 64, surfaceY, 64, holeY, diagram.depthLabel, { labelOffset: 6, anchor: "end", tickSize: 4 });
  if (diagram.totalHeightLabel) svgRichText(ctx, (left + right) / 2, 102, diagram.totalHeightLabel, "question-diagram-component-label", "middle");
  if (diagram.rangeLabel) drawDimension(ctx, right, bottomY + 22, 302, bottomY + 22, diagram.rangeLabel, { labelOffset: 14, side: "below" });
}

const RENDERERS = {
  "velocity-time": renderVelocityTimeDiagram,
  "horizontal-projectile": renderProjectileDiagram,
  "vector-addition": renderVectorAdditionDiagram,
  "velocity-change": renderVelocityChangeDiagram,
  "force-diagram": renderForceDiagram,
  "energy-transfer": renderEnergyTransferDiagram,
  "collision-track": renderCollisionDiagram,
  "torque-arm": renderTorqueArmDiagram,
  oscillation: renderOscillationDiagram,
  "fluid-depth": renderFluidDepthDiagram,
  "incline-plane": renderInclinePlaneDiagram,
  "pulley-system": renderPulleySystemDiagram,
  "connected-blocks": renderConnectedBlocksDiagram,
  "circular-motion": renderCircularMotionDiagram,
  elevator: renderElevatorDiagram,
  "xy-graph": renderXyGraphDiagram,
  pendulum: renderPendulumDiagram,
  "fluid-pipe": renderFluidPipeDiagram,
  "linear-motion": renderLinearMotionDiagram,
  "rotational-system": renderRotationalSystemDiagram,
  "fluid-system": renderFluidSystemDiagram,
};

function appendSharedDefs(doc, svg, uid) {
  const hatchId = `qd-${uid}-hatch`;
  const fluidId = `qd-${uid}-fluid`;
  const defs = svgNode(doc, "defs");

  const pattern = svgNode(doc, "pattern", {
    id: hatchId,
    width: 8,
    height: 8,
    patternUnits: "userSpaceOnUse",
    patternTransform: "rotate(45)",
  });
  pattern.appendChild(svgNode(doc, "line", {
    x1: 0, y1: 0, x2: 0, y2: 8,
    class: "question-diagram-hatch-line",
  }));
  defs.appendChild(pattern);

  const grad = svgNode(doc, "linearGradient", { id: fluidId, x1: "0%", y1: "0%", x2: "0%", y2: "100%" });
  grad.appendChild(svgNode(doc, "stop", { offset: "0%", class: "question-diagram-fluid-stop-top" }));
  grad.appendChild(svgNode(doc, "stop", { offset: "100%", class: "question-diagram-fluid-stop-bottom" }));
  defs.appendChild(grad);

  svg.appendChild(defs);
  return { hatchId, fluidId };
}

export function createQuestionDiagramSvg(diagram, notation = STANDARD_PHYSICS_NOTATION, explicitDoc = null) {
  if (!diagram || typeof diagram !== "object" || Array.isArray(diagram) || typeof diagram.description !== "string") {
    throw new TypeError("Question diagram must be a described object.");
  }
  const title = DIAGRAM_TITLES[diagram.type];
  const renderer = RENDERERS[diagram.type];
  if (!title || !renderer) {
    throw new TypeError(`Unsupported question diagram type: ${diagram.type}`);
  }

  const doc = getDoc(null, explicitDoc);
  const formattedDesc = formatPhysicsNotation(diagram.description, notation);
  const svg = svgNode(doc, "svg", {
    class: "question-diagram-svg",
    viewBox: `0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`,
    role: "img",
    "aria-label": formattedDesc,
  });
  svg.appendChild(svgNode(doc, "title", {}, title));
  svg.appendChild(svgNode(doc, "desc", {}, formattedDesc));

  const uid = nextDiagramUid++;
  const { hatchId, fluidId } = appendSharedDefs(doc, svg, uid);
  const ctx = { doc, svg, notation, hatchId, fluidId };

  renderer(ctx, diagram);
  return svg;
}

export function renderQuestionDiagram(container, diagram, notation = STANDARD_PHYSICS_NOTATION) {
  container.replaceChildren();
  container.hidden = true;
  if (diagram === undefined || diagram === null) return;
  const svg = createQuestionDiagramSvg(diagram, notation, container.ownerDocument);
  container.replaceChildren(svg);
  container.hidden = false;
}
