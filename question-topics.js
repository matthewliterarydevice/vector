"use strict";

const TOPICS_BY_UNIT = {
  K: [
    { id: "K-motion", label: "1D motion & graphs" },
    { id: "K-freefall", label: "Free fall & vertical motion" },
    { id: "K-projectile", label: "Projectile motion" },
    { id: "K-relative", label: "Relative motion & vectors" },
    { id: "K-turning", label: "Turning & vector components" },
  ],
  F: [
    { id: "F-forces", label: "Newton's laws" },
    { id: "F-friction-inclines", label: "Friction & inclines" },
    { id: "F-systems", label: "Connected systems" },
    { id: "F-gravity", label: "Gravity & circular motion" },
  ],
  E: [
    { id: "E-work", label: "Work & power" },
    { id: "E-energy", label: "Energy stores, transfers & conservation" },
  ],
  P: [
    { id: "P-impulse", label: "Impulse & force" },
    { id: "P-conservation", label: "Momentum conservation & recoil" },
    { id: "P-collisions", label: "Collisions" },
    { id: "P-center", label: "Center of mass" },
  ],
  R: [
    { id: "R-kinematics", label: "Angular kinematics" },
    { id: "R-dynamics", label: "Rotational dynamics & inertia" },
    { id: "R-torque", label: "Torque & rotational equilibrium" },
  ],
  L: [
    { id: "L-rolling", label: "Rolling motion" },
    { id: "L-energy", label: "Rotational work & energy" },
    { id: "L-conservation", label: "Angular momentum & conservation" },
  ],
  O: [
    { id: "O-period", label: "Period & frequency" },
    { id: "O-spring", label: "Spring oscillations" },
    { id: "O-kinematics", label: "SHM motion & energy" },
    { id: "O-pendulum", label: "Pendulums" },
  ],
  W: [
    { id: "W-static", label: "Fluid pressure, density & hydraulics" },
    { id: "W-buoyancy", label: "Buoyancy & floating" },
    { id: "W-flow", label: "Fluid flow & hydraulic systems" },
  ],
};

const TEMPLATE_TOPIC_RULES = [
  { unit: "K", topic: "K-motion", pattern: /^(?:vt-area|xt-slope|brake-accel|reversal-distance|cyclist|train-slow|constant-speed-time|accel-from-speeds|accel-from-distance|accelerate-then-brake|solve-acceleration-from-displacement|car-from-rest-distance|velocity-graph-displacement|car-accelerating-distance)$/ },
  { unit: "K", topic: "K-freefall", pattern: /^(?:free-fall-dist|up-time|throw-up-height|drop-time|impact-speed|thrown-down-speed|speed-at-height|freefall-height-descending-time|last-second-fall-height)$/ },
  { unit: "K", topic: "K-projectile", pattern: /^(?:table-height|top-speed|plane-package|kick-range|max-height-angle|horizontal-projectile-range|horizontal-projectile-frq-range|projectile-horizontal-component)$/ },
  { unit: "K", topic: "K-turning", pattern: /^(?:average-.*)$/ },
  { unit: "K", topic: "K-relative", pattern: /^(?:vector|catch-up|river-relative-speed|vector-displacement-magnitude|cars-meet|river-.*|plane-wind-.*)$/ },

  { unit: "F", topic: "F-systems", pattern: /^(?:common-acceleration-blocks|atwood-.*|connected-blocks-.*|contact-force|table-pulley.*|three-blocks|incline-pulley|two-blocks-with-friction|vertical-lift-two-blocks)$/ },
  { unit: "F", topic: "F-gravity", pattern: /^(?:planet-.*|grav-force-scaling|conical-pendulum-speed|orbit-speed-radius|curve-friction-force|hill-crest-normal|centripetal-force-factor|car-dip-normal-force|rotor-min-omega)$/ },
  { unit: "F", topic: "F-friction-inclines", pattern: /^(?:pull-accel|crate-accel|crate-acceleration-friction|kinetic-friction-force|box-acceleration-known-friction|incline-(?:constant-v|net-force|accel|hold-force)|wall-friction|static-friction-below-max|angled-pull-friction-accel|slide-stop-distance|pull-up-incline|solve-mass-from-friction-equation)$/ },
  { unit: "F", topic: "F-forces", pattern: /^(?:net-force.*|elevator-.*|bucket-tension|angled-pull-normal-force|hookes-law|spring-stretch-from-mass|mass-from-accel-graph|vector-two-forces-perp)$/ },

  { unit: "E", topic: "E-work", pattern: /^(?:gravity-work-object|lift-work|power$|joule-units|work-(?:area-graph-mc|at-angle|negative-lift)|push-work|power-from-work-time|net-work-graph-linear|graph-speed-from-fx|engine-power|lifting-power.*|angled-pull-power|car-power|trapezoid-fx-work|perpendicular-force-work|gravity-satellite-work)$/ },
  { unit: "E", topic: "E-energy", pattern: /^(?:kinetic-energy.*|equal-ke-ratio|speed-from-kinetic-energy|throw-energy|spring-(?:launch|speed|energy.*|slide-distance|compression-from-ke|vertical-launch)|gravitational-potential-increase|pendulum-.*|coaster-speed|loop-top-speed|dome-slide-speed|bungee-drop-extension|speed-at-midpoint-spring|hoist-kinetic-plus-potential|solve-mass-from-kinetic-energy|atwood-speed-energy|orbit-potential-change)$/ },
  { unit: "E", topic: "E-energy", pattern: /^(?:friction-.*|bounce-energy-loss|braking-.*|ramp-.*|work-speed-change|work-negative-ke-stop|spring-ramp-friction-distance|frictionless-ramp-bottom-speed)$/ },

  { unit: "P", topic: "P-impulse", pattern: /^(?:impulse-.*|wall-rebound-impulse.*|bat-force|floor-force|bullet-wall-force|ft-(?:graph-.*|trapezoid-speed)|reverse-direction-impulse|bounce-vs-stick-impulse|speed-after-impulse|solve-initial-velocity-from-impulse)$/ },
  { unit: "P", topic: "P-conservation", pattern: /^(?:car-momentum|compare-momentum|momentum-value|momentum-vs-ke-same-p|recoil|explosion.*|cannon-recoil.*|boat-person-shift|three-piece-explosion|momentum-to-speed|sticky-ke-loss)$/ },
  { unit: "P", topic: "P-collisions", pattern: /^(?:sticky-(?!ke-loss$).*|rebounding-ball-target-speed|elastic-.*|equal-mass-elastic-deflection-angle|stick-.*|two-dimensional-stick|glancing-elastic-.*|head-on-opposite-stick|ramp-plus-sticky-collision|dropped-brick-onto-cart|ballistic-pendulum-height)$/ },
  { unit: "P", topic: "P-center", pattern: /^(?:cm-.*|center-of-mass|three-mass-cm|skaters-separation|catch-up-stick|push-off-equal-mass)$/ },

  { unit: "R", topic: "R-kinematics", pattern: /^(?:rpm-to-rads|tangential-speed-rim|angular-displacement|angular-vel-graph-slope|angular-accel|final-angular-speed|average-angular-accel|tangential-accel|wheel-angle|wheel-revolutions-angle|wheel-friction-braking-time|omega-t-graph-area|angular-speed-from-angle|angular-kinematics-revs-stop|bike-wheel-tangential-alpha|wheel-decelerates-turns|rim-total-linear-accel|centripetal-and-tangential-accel)$/ },
  { unit: "R", topic: "R-dynamics", pattern: /^(?:torque-alpha|inertia-.*|parallel-axis-two-point-masses|two-masses-inertia|point-mass-inertia|disk-angular-accel|hoop-torque-to-accel|solve-inertia-from-torque|hanging-block-pulley|pulley-tension-massive|atwood-massive-pulley|spool-two-opposing-tensions|compound-rod-mass-inertia)$/ },
  { unit: "R", topic: "R-torque", pattern: /^(?:perpendicular-force-torque.*|force-rod-angular-accel.*|torque-angled-force|angled-torque-frq|torque-(?:from-alpha-graph|two-forces|disk-angle)|net-torque-.*|seesaw-.*|equilibrium-two-conditions|zero-torque-line-of-action|pivot-rod-gravity-torque|meter-stick-balance-mass|lever-arm-force-required|bridge-painter-support|hinge-rod-initial-alpha|two-tensions-rod-equilibrium|ladder-or-beam-wall-cable|hinged-plank-vertical-support)$/ },

  { unit: "L", topic: "L-rolling", pattern: /^(?:rolling-.*|no-slip-(?!incline-to-frictionless-ramp$).*|sliding-vs-rolling-incline|sphere-rolling-speed-formula|solid-disk-rolling-ke|solid-sphere-ramp-speed|cylinder-ramp-height-climbed|rolling-loop-min-height|rolling-hoop-ramp-speed)$/ },
  { unit: "L", topic: "L-energy", pattern: /^(?:rotational-ke.*|work-.*|work-by-constant-torque|work-torque-angle-mc|rotational-power-motor|brake-wheel-rotational-work|pivoted-rod-energy-swing|pivoted-rod-sticky-max-height|skater-energy-change|skater-work-done|solve-inertia-from-rotational-energy|no-slip-incline-to-frictionless-ramp)$/ },
  { unit: "L", topic: "L-conservation", pattern: /^(?:angular-momentum-.*|angular-impulse-.*|torque-graph-angular-impulse|torque-time-trapezoid|angled-particle-L|point-mass-rod-collision-bounce|disks-merge.*|skater-pulls-in|skater-new-speed|point-particle-.*|elliptical-.*|satellite-elliptical-.*|bug-walks-inward-turntable|clay-.*|rod-end-impact-angular-speed|rod-pivot-fall-angular-speed|pivoted-rod-sticky-hit-omega|child-walks-inward-carousel|falling-bucket-spinning-pulley|angular-speed-from-impulse|reverse-disk-collision)$/ },

  { unit: "O", topic: "O-period", pattern: /^(?:period-from-cycles|period-from-frequency|frequency-.*|cycles-in-interval|angular-frequency|omega-from-period|xt-graph-turn-count|mass-change-period|spring-period$|spring-period-mass-(?:mc|frq)|solve-spring-constant-from-period)$/ },
  { unit: "O", topic: "O-spring", pattern: /^(?:period-depends-on|spring-(?!period$|period-mass-(?:mc|frq)$).+|vertical-spring-.*|two-block-spring-series-k|two-springs-parallel-period|contact-amplitude-frq|top-block-slip-amplitude|vertical-max-spring-force|collision-into-spring-amp|collision-spring-period)$/ },
  { unit: "O", topic: "O-pendulum", pattern: /^(?:pendulum-.*)$/ },
  { unit: "O", topic: "O-kinematics", pattern: /^(?:max-.*|amplitude-.*|equilibrium-point-state|ke-at-half-amplitude|speed-.*|restoring-force-at-amp|total-energy|accel-at-displacement|potential-energy-at-x|shm-cosine-value|xt-graph-vmax)$/ },

  { unit: "W", topic: "W-static", pattern: /^(?:gauge-pressure|density$|density-from-mass-vol(?:-mc)?|density-cube-scale|mass-from-density|alloy-average-density|pressure-.*|force-from-pressure|absolute-pressure-kpa|pool-pressure|container-shape-pressure|hydraulic-.*|oil-on-water-pressure|mercury-rise|wood-oil-water-interface|u-tube-unknown-liquid|dam-avg-force|submarine-hatch-force)$/ },
  { unit: "W", topic: "W-buoyancy", pattern: /^(?:buoyant-.*|floating-.*|submerged-.*|ice-cube-melting-water-level|apparent-weight|displaced-water-mass|raft-max-cargo|hollow-sphere-density|barge-sink-draft|crown-unknown-density|oil-density-floating)$/ },
  { unit: "W", topic: "W-flow", pattern: /^(?:pipe-.*|flow-.*|venturi-.*|bernoulli-.*|continuity-.*|volume-flow-rate|torricelli-.*|solve-depth-from-efflux-speed|siphon-speed)$/ },
];

const { scenarioIdFor } = require("./templates/scenarios");
const TEMPLATE_TOPIC_BY_ID = new Map();
const TOPIC_BY_ID = new Map(Object.values(TOPICS_BY_UNIT).flat().map(topic => [topic.id, topic]));

function registerTemplateTopics(templates) {
  TEMPLATE_TOPIC_BY_ID.clear();
  const errors = [];
  for (const template of templates) {
    const suffix = template.id.slice(template.unit.length + 1);
    const matches = TEMPLATE_TOPIC_RULES.filter(rule => rule.unit === template.unit && rule.pattern.test(suffix));
    if (matches.length !== 1) {
      errors.push(`Template ${template.id}: expected exactly one subtopic rule, found ${matches.length}.`);
      continue;
    }

    const topic = matches[0].topic;
    if (!TOPIC_BY_ID.has(topic)) {
      errors.push(`Template ${template.id}: unknown subtopic "${topic}".`);
      continue;
    }
    const altId = scenarioIdFor(template.id);
    for (const id of [template.id, altId]) {
      if (TEMPLATE_TOPIC_BY_ID.has(id)) throw new Error(`Template ${id} has multiple subtopics.`);
      TEMPLATE_TOPIC_BY_ID.set(id, topic);
    }
  }
  if (errors.length) throw new Error(errors.join("\n"));
}

module.exports = { TOPICS_BY_UNIT, TOPIC_BY_ID, TEMPLATE_TOPIC_BY_ID, registerTemplateTopics };
