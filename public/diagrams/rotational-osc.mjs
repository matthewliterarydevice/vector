import {
  svgNode,
  clamp,
  svgRichText,
  roundCoord,
  diagramNumber,
  positiveDiagramNumber,
  formatDiagramNumber,
  drawArrow,
  drawDimension,
  drawSurface,
  drawRightAngle,
  drawAngleArc,
  drawSpring,
} from "./primitives.mjs";

export function renderTorqueArmDiagram(ctx, diagram) {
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

export function renderOscillationDiagram(ctx, diagram) {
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

export function renderPendulumDiagram(ctx, diagram) {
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

export function renderRotationalSystemDiagram(ctx, diagram) {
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

