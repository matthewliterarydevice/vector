import { formatPhysicsNotation, STANDARD_PHYSICS_NOTATION } from "./physics-notation.mjs";
import {
  VIEWBOX_WIDTH,
  VIEWBOX_HEIGHT,
  getDoc,
  svgNode,
  appendSharedDefs,
} from "./diagrams/primitives.mjs";
import {
  renderVelocityTimeDiagram,
  renderProjectileDiagram,
  renderVectorAdditionDiagram,
  renderVelocityChangeDiagram,
  renderXyGraphDiagram,
  renderLinearMotionDiagram,
} from "./diagrams/kinematics.mjs";
import {
  renderForceDiagram,
  renderEnergyTransferDiagram,
  renderCollisionDiagram,
  renderInclinePlaneDiagram,
  renderPulleySystemDiagram,
  renderConnectedBlocksDiagram,
  renderCircularMotionDiagram,
  renderElevatorDiagram,
} from "./diagrams/mechanics.mjs";
import {
  renderTorqueArmDiagram,
  renderOscillationDiagram,
  renderPendulumDiagram,
  renderRotationalSystemDiagram,
} from "./diagrams/rotational-osc.mjs";
import {
  renderFluidDepthDiagram,
  renderFluidPipeDiagram,
  renderFluidSystemDiagram,
} from "./diagrams/fluids.mjs";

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

let nextDiagramUid = 1;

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
