import {
  svgNode,
  clamp,
  svgRichText,
  roundCoord,
  diagramNumber,
  positiveDiagramNumber,
  formatDiagramNumber,
  formatSignedValue,
  drawArrow,
  drawDimension,
  drawSurface,
  drawRightAngle,
  drawAngleArc,
} from "./primitives.mjs";

export function renderVelocityTimeDiagram(ctx, diagram) {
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

export function renderProjectileDiagram(ctx, diagram) {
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

export function renderVectorAdditionDiagram(ctx, diagram) {
  if (diagram.variant === "two-vectors") {
    if (!Array.isArray(diagram.vectors) || diagram.vectors.length !== 2) {
      throw new TypeError("A two-vectors diagram needs exactly two vectors.");
    }
    const vectors = diagram.vectors.map((vec, i) => {
      if (!vec || typeof vec.label !== "string" || !vec.label) {
        throw new TypeError(`Two-vectors entry ${i + 1} needs a non-empty label.`);
      }
      return {
        title: String(vec.title || (i === 0 ? "OBJECT A" : "OBJECT B")),
        x: diagramNumber(vec.x, `vector ${i + 1} x`),
        y: diagramNumber(vec.y, `vector ${i + 1} y`),
        label: vec.label,
      };
    });
    const maxMag = Math.max(...vectors.map(v => Math.hypot(v.x, v.y)));
    if (maxMag === 0) throw new RangeError("Two-vectors diagram vectors cannot both be zero.");

    ctx.svg.appendChild(svgNode(ctx.doc, "line", {
      x1: 200, y1: 22, x2: 200, y2: 172, class: "question-diagram-guide",
    }));

    const centers = [108, 292];
    const cy = 92;
    const radius = 44;

    vectors.forEach((v, i) => {
      const cx = centers[i];
      svgRichText(ctx, cx, 24, v.title, "question-diagram-kicker", "middle");
      ctx.svg.appendChild(svgNode(ctx.doc, "line", {
        x1: cx - radius - 6, y1: cy, x2: cx + radius + 6, y2: cy,
        class: "question-diagram-guide",
      }));
      ctx.svg.appendChild(svgNode(ctx.doc, "line", {
        x1: cx, y1: cy - radius - 6, x2: cx, y2: cy + radius + 6,
        class: "question-diagram-guide",
      }));
      svgRichText(ctx, cx + 6, cy - radius - 2, "N", "question-diagram-tick", "start");
      svgRichText(ctx, cx + radius + 9, cy + 4, "E", "question-diagram-tick", "start");
      ctx.svg.appendChild(svgNode(ctx.doc, "circle", { cx, cy, r: 3.2, class: "question-diagram-point" }));

      const mag = Math.hypot(v.x, v.y);
      if (mag > 0) {
        const len = 18 + 26 * (mag / maxMag);
        const tx = cx + (v.x / mag) * len;
        const ty = cy - (v.y / mag) * len;
        drawArrow(ctx, cx, cy, tx, ty, i === 0 ? "primary" : "secondary");
      }

      svgRichText(
        ctx,
        cx,
        162,
        v.label,
        i === 0 ? "question-diagram-value" : "question-diagram-component-label",
        "middle",
      );
    });

    if (diagram.noteLabel) {
      svgRichText(ctx, 200, 192, diagram.noteLabel, "question-diagram-note", "middle");
    }
    return;
  }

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

export function renderVelocityChangeDiagram(ctx, diagram) {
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
  if (!diagram.hideDiffArrow) {
    drawArrow(ctx, initialX, originY, finalX, finalY, "danger");
  }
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

  if (!diagram.hideDiffArrow) {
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
  } else if (diagram.noteLabel || diagram.diffLabel) {
    svgRichText(ctx, 200, 194, diagram.noteLabel || diagram.diffLabel, "question-diagram-note", "middle");
  }
}

export function renderXyGraphDiagram(ctx, diagram) {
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

export function renderLinearMotionDiagram(ctx, diagram) {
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

