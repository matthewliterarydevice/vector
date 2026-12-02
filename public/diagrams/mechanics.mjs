import {
  svgNode,
  clamp,
  svgRichText,
  roundCoord,
  diagramNumber,
  positiveDiagramNumber,
  formatDiagramNumber,
  drawArrow,
  drawDoubleArrow,
  drawDimension,
  drawSurface,
  drawAngleArc,
  drawWheels,
  drawPulleyWheel,
} from "./primitives.mjs";

export function renderForceDiagram(ctx, diagram) {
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

export function renderEnergyTransferDiagram(ctx, diagram) {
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

export function renderCollisionDiagram(ctx, diagram) {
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

export function renderInclinePlaneDiagram(ctx, diagram) {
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

export function renderPulleySystemDiagram(ctx, diagram) {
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

export function renderConnectedBlocksDiagram(ctx, diagram) {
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

export function renderCircularMotionDiagram(ctx, diagram) {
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

export function renderElevatorDiagram(ctx, diagram) {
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

