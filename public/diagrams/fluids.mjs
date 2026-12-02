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
} from "./primitives.mjs";

export function renderFluidDepthDiagram(ctx, diagram) {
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

export function renderFluidPipeDiagram(ctx, diagram) {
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

export function renderFluidSystemDiagram(ctx, diagram) {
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
