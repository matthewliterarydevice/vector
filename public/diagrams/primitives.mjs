import { formatPhysicsNotation } from "../physics-notation.mjs";

export const SVG_NS = "http://www.w3.org/2000/svg";
export const VIEWBOX_WIDTH = 400;
export const VIEWBOX_HEIGHT = 210;

export function getDoc(svg, explicitDoc) {
  if (explicitDoc) return explicitDoc;
  if (svg?.ownerDocument) return svg.ownerDocument;
  if (typeof document !== "undefined") return document;
  throw new Error("No document available to render question diagram SVG.");
}

export function svgNode(doc, name, attributes = {}, text) {
  const node = doc.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attributes)) {
    if (value !== undefined && value !== null) {
      node.setAttribute(key, String(value));
    }
  }
  if (text !== undefined) node.textContent = String(text);
  return node;
}

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function clampTextX(x, anchor = "middle") {
  if (anchor === "start") return clamp(x, 12, VIEWBOX_WIDTH - 48);
  if (anchor === "end") return clamp(x, 48, VIEWBOX_WIDTH - 12);
  return clamp(x, 32, VIEWBOX_WIDTH - 32);
}

export function clampTextY(y) {
  return clamp(y, 15, VIEWBOX_HEIGHT - 10);
}

export function appendTextContent(doc, parent, content) {
  if (!content) return;
  if (typeof doc.createTextNode === "function") {
    parent.appendChild(doc.createTextNode(content));
  } else {
    parent.appendChild(svgNode(doc, "tspan", {}, content));
  }
}

export function svgRichText(ctx, x, y, rawText, className, anchor = "middle", options = {}) {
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

export function roundCoord(value) {
  return Number(Number(value).toFixed(2));
}

export function diagramNumber(value, name) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new TypeError(`Question diagram ${name} must be a finite number.`);
  }
  return value;
}

export function positiveDiagramNumber(value, name) {
  const number = diagramNumber(value, name);
  if (number <= 0) throw new RangeError(`Question diagram ${name} must be positive.`);
  return number;
}

export function formatDiagramNumber(value) {
  const cleaned = Math.abs(value) < 1e-9 ? 0 : value;
  return String(Number(cleaned.toFixed(2)));
}

export function formatSignedValue(value, unit = "") {
  const rounded = Number((Math.abs(value) < 1e-9 ? 0 : value).toFixed(2));
  const suffix = unit ? ` ${unit}` : "";
  if (rounded === 0) return `0${suffix}`;
  return `${rounded > 0 ? "+" : "−"}${Math.abs(rounded)}${suffix}`;
}

export const ARROW_VARIANT_CLASSES = {
  primary: "question-diagram-resultant",
  secondary: "question-diagram-component",
  danger: "question-diagram-change",
  success: "question-diagram-success",
  muted: "question-diagram-component",
  dimension: "question-diagram-dimension-line",
};

export function drawArrow(ctx, x1, y1, x2, y2, variantOrClass = "primary", options = {}) {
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

export function drawDoubleArrow(ctx, x1, y1, x2, y2, variantOrClass = "dimension") {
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

export function drawDimension(ctx, x1, y1, x2, y2, label, options = {}) {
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

export function drawSurface(ctx, x1, y1, x2, y2, side = "below", depth = 9) {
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

export function drawRightAngle(ctx, cx, cy, ux, uy, vx, vy, size = 9) {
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

export function drawAngleArc(ctx, cx, cy, radius, startDeg, endDeg, label, labelRadiusOffset = 14) {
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

export function drawSpring(ctx, x1, y1, x2, y2, coils = 6, amp = 7.5) {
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

export function drawWheels(ctx, leftX, width, bottomY) {
  const r = 4.2;
  for (const cx of [leftX + width * 0.24, leftX + width * 0.76]) {
    ctx.svg.appendChild(svgNode(ctx.doc, "circle", {
      cx: roundCoord(cx), cy: roundCoord(bottomY - r), r,
      class: "question-diagram-wheel",
    }));
  }
}

export function drawPulleyWheel(ctx, cx, cy, radius = 13) {
  ctx.svg.appendChild(svgNode(ctx.doc, "circle", {
    cx: roundCoord(cx), cy: roundCoord(cy), r: radius,
    class: "question-diagram-pulley",
  }));
  ctx.svg.appendChild(svgNode(ctx.doc, "circle", {
    cx: roundCoord(cx), cy: roundCoord(cy), r: Math.max(3, radius * 0.28),
    class: "question-diagram-point",
  }));
}

export function appendSharedDefs(doc, svg, uid) {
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
