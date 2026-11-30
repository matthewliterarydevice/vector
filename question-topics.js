"use strict";

const TOPICS_BY_UNIT = {
  K: [
    { id: "K-motion", label: "1D motion & graphs" },
    { id: "K-freefall", label: "Free fall & vertical motion" },
    { id: "K-projectile", label: "Projectile motion" },
    { id: "K-relative", label: "Relative motion & vectors" },
  ],
  F: [
    { id: "F-newton", label: "Newton's laws & forces" },
    { id: "F-friction", label: "Friction & inclines" },
    { id: "F-systems", label: "Connected systems" },
    { id: "F-gravity", label: "Gravity & circular motion" },
  ],
  E: [
    { id: "E-work", label: "Work & power" },
    { id: "E-kinetic", label: "Kinetic energy" },
    { id: "E-potential", label: "Potential & spring energy" },
    { id: "E-conservation", label: "Energy conservation & losses" },
  ],
  P: [
    { id: "P-impulse", label: "Impulse & force" },
    { id: "P-conservation", label: "Conservation & recoil" },
    { id: "P-collisions", label: "Collisions" },
    { id: "P-center", label: "Center of mass" },
  ],
  R: [
    { id: "R-circular", label: "Circular motion" },
    { id: "R-angular", label: "Angular motion & torque" },
    { id: "R-inertia", label: "Moment of inertia" },
    { id: "R-rolling", label: "Rolling & rotational energy" },
  ],
  O: [
    { id: "O-period", label: "Period & frequency" },
    { id: "O-spring", label: "Spring oscillations" },
    { id: "O-kinematics", label: "SHM motion & energy" },
    { id: "O-pendulum", label: "Pendulums" },
  ],
  C: [
    { id: "C-ohms", label: "Ohm's law & resistance" },
    { id: "C-networks", label: "Series & parallel networks" },
    { id: "C-power", label: "Electrical power & energy" },
    { id: "C-capacitors", label: "Batteries & capacitors" },
  ],
  W: [
    { id: "W-wave", label: "Wave properties & sound" },
    { id: "W-standing", label: "Standing waves" },
    { id: "W-static", label: "Fluid pressure & buoyancy" },
    { id: "W-flow", label: "Fluid flow" },
  ],
  S: [
    { id: "S-coulomb", label: "Charge interactions & Coulomb's law" },
    { id: "S-field", label: "Electric fields" },
    { id: "S-charge", label: "Conductors & charge sharing" },
    { id: "S-superposition", label: "Electric-force superposition" },
  ],
};

const TEMPLATE_TOPIC_GROUPS = {
  "K-motion": "K-vt-area K-xt-slope K-brake-accel K-reversal-distance K-cyclist K-train-slow K-constant-speed-time K-accel-from-speeds K-accel-from-distance K-accelerate-then-brake K-solve-acceleration-from-displacement K-car-from-rest-distance K-velocity-graph-displacement K-car-accelerating-distance",
  "K-freefall": "K-free-fall-dist K-up-time K-throw-up-height K-drop-time K-impact-speed K-thrown-down-speed K-speed-at-height K-freefall-height-descending-time",
  "K-projectile": "K-table-height K-top-speed K-plane-package K-kick-range K-max-height-angle K-horizontal-projectile-range K-horizontal-projectile-frq-range",
  "K-relative": "K-vector K-average-velocity-turn K-average-acceleration-turn K-average-velocity-right-angle-turn K-average-acceleration-changing-speed-turn K-average-velocity-u-turn K-average-velocity-right-angle-direction K-average-acceleration-east-component-turn K-average-acceleration-turn-direction K-catch-up K-cars-meet K-river-direct-drift K-river-direct-track-angle K-river-straight-crossing-angle K-river-compensated-cross-time K-river-angled-drift K-plane-wind-crosswind-track K-plane-wind-crosswind-speed K-plane-wind-corrected-heading K-plane-wind-head-crosswind-track K-plane-wind-oblique-resultant",
  "F-newton": "F-pull-accel F-elevator-constant F-elevator-down F-net-force F-crate-accel F-elevator-up F-net-force-acceleration F-elevator-up-normal-force",
  "F-friction": "F-incline-constant-v F-wall-friction F-incline-accel F-kinetic-friction-force F-hookes-law F-slide-stop-distance F-incline-hold-force F-pull-up-incline F-solve-mass-from-friction-equation F-incline-net-force F-horizontal-force-to-hold-incline F-frictionless-wedge-acceleration F-crate-acceleration-friction F-box-acceleration-known-friction",
  "F-systems": "F-atwood-tension F-contact-force F-atwood-tension-frq F-table-pulley F-bucket-tension F-three-blocks F-incline-pulley F-double-atwood-acceleration F-atwood-acceleration-mc F-two-blocks-with-friction F-connected-blocks-tension",
  "F-gravity": "F-planet-radius F-planet-g F-conical-pendulum-speed",
  "E-work": "E-lift-work E-power E-joule-units E-work-at-angle E-lifting-power E-push-work E-engine-power E-lifting-power-load E-gravitational-potential-increase",
  "E-kinetic": "E-kinetic-energy E-equal-ke-ratio E-work-speed-change E-solve-mass-from-kinetic-energy E-kinetic-energy-ball",
  "E-potential": "E-spring-launch E-spring-speed E-spring-energy E-pendulum-release E-pendulum-lowest-speed E-loop-top-speed E-coaster-speed E-spring-energy-compression E-hoop-spring-bead-speed E-spring-ramp-friction-distance",
  "E-conservation": "E-friction-work E-throw-energy E-braking-force E-ramp-friction-loss E-spring-slide-distance E-ramp-then-rough-floor E-car-power E-gravity-work-object E-friction-force-from-stop E-frictionless-ramp-bottom-speed E-bounce-energy-loss",
  "P-impulse": "P-impulse-speed P-bat-force P-impulse-final-speed P-wall-rebound-impulse P-floor-force P-bullet-wall-force P-impulse-force-time P-speed-after-impulse P-solve-initial-velocity-from-impulse P-wall-rebound-impulse-magnitude P-cannon-recoil-angle",
  "P-conservation": "P-car-momentum P-compare-momentum P-momentum-value P-recoil P-explosion P-explosion-speed P-cannon-recoil P-ballistic-pendulum-height P-elastic-head-on-second-speed",
  "P-collisions": "P-sticky-ke-loss P-elastic-equal-masses P-elastic-target-speed P-stick-speed P-stick-then-slide P-two-dimensional-stick P-equal-mass-elastic-deflection-angle P-sticky-cart-final-speed P-glancing-elastic-second-puck-speed P-sticky-cart-pair-speed P-sticky-cart-speed-variant",
  "P-center": "P-center-of-mass P-catch-up-stick P-skaters-separation P-rebounding-ball-target-speed",
  "R-circular": "R-flat-curve-force R-vertical-circle-bottom R-bucket-min-speed R-coin-turntable R-stone-tension R-loop-min-speed R-centripetal-accel R-track-speed R-curve-max-speed R-solve-radius-from-centripetal-acceleration R-car-flat-curve-friction-force",
  "R-angular": "R-rpm-to-rads R-torque-alpha R-torque-angled-force R-angular-displacement R-angular-accel R-wheel-angle R-final-angular-speed R-disk-angular-accel R-solve-inertia-from-torque R-perpendicular-force-torque R-rod-pivot-fall-angular-speed R-force-rod-angular-acceleration R-perpendicular-force-torque-frq",
  "R-inertia": "R-skater-pulls-in R-two-masses-inertia R-rotational-ke R-disks-merge R-rod-end-impact-angular-speed",
  "R-rolling": "R-skater-new-speed R-top-of-circle-tension R-hanging-block-pulley R-backspin-sphere-final-speed R-rolling-cylinder-static-friction",
  "O-period": "O-period-from-cycles O-period-depends-on O-spring-period O-pendulum-length O-pendulum-frequency O-spring-period-frq O-pendulum-period O-period-from-frequency O-u-tube-period O-spring-period-mass-frq O-spring-period-basic-frq",
  "O-spring": "O-vertical-spring-period O-spring-constant-from-hang O-solve-spring-constant-from-period O-mass-change-period O-vertical-max-spring-force",
  "O-kinematics": "O-max-displacement O-amplitude-vmax O-ke-at-half-amplitude O-max-speed O-max-acceleration O-angular-frequency O-total-energy O-speed-at-position O-max-accel-from-speed O-contact-amplitude-frq O-max-speed-from-amplitude",
  "O-pendulum": "O-pendulum-other-planet O-pendulum-shortened O-meter-stick-physical-pendulum-period",
  "C-ohms": "C-ohms-law C-ohms-law-frq C-resistance-from-v-and-i C-bulb-resistance C-wire-stretch-resistance C-terminal-voltage-given C-parallel-batteries-current C-series-current-from-givens C-current-from-voltage-resistance",
  "C-networks": "C-series-sum C-parallel-bulb-removed C-parallel-equivalent C-series-divider C-mixed-current C-three-parallel C-series-voltage C-mixed-current-frq C-series-current C-parallel-total-current C-branch-total-current C-ladder-equivalent C-series-branch-power C-parallel-resistance-given C-series-voltage-given C-three-parallel-current-given C-bridge-circuit-total-current",
  "C-power": "C-power-vs-voltage C-resistor-power C-energy-kwh C-series-resistor-power C-three-parallel-power C-solve-resistance-from-power C-resistor-power-given",
  "C-capacitors": "C-terminal-voltage C-capacitor-discharge-energy C-capacitor-charge-after-time",
  "W-wave": "W-wave-speed W-sound-fastest W-transverse W-wave-speed-frq W-wavelength W-frequency-from-wavelength W-wave-speed-from-frequency-wavelength",
  "W-standing": "W-string-harmonic W-open-pipe W-beat-frequency W-string-harmonic-frq W-closed-pipe-fundamental W-open-pipe-third-harmonic W-solve-string-length-from-frequency W-string-third-harmonic-from-tension W-string-second-harmonic-speed W-string-fundamental-frequency",
  "W-static": "W-gauge-pressure W-buoyant-force W-pool-pressure W-hydraulic-lift W-pressure-from-force W-density W-floating-percent W-apparent-weight W-oil-on-water-pressure W-hydraulic-distance W-oil-density-floating W-mercury-rise",
  "W-flow": "W-bernoulli W-pipe-narrowing-speed W-venturi-main-speed W-pipe-continuity-speed",
  "S-coulomb": "S-like-charges S-coulomb-distance S-coulomb-force S-coulomb-distance-frq S-force-vs-distance",
  "S-field": "S-field-point-charge S-field-frq S-distance-for-field S-solve-charge-from-field S-midpoint-field",
  "S-charge": "S-touch-neutral-sphere S-charge-sharing S-share-then-force",
  "S-superposition": "S-force-on-charge S-field-null-point S-force-frq S-null-point-frq S-ball-acceleration S-net-force-between-charges S-hovering-ball-field S-corner-charge-force S-field-from-force",
};

const { scenarioIdFor } = require("./templates/scenarios");

const TEMPLATE_TOPIC_BY_ID = new Map();
for (const [topic, ids] of Object.entries(TEMPLATE_TOPIC_GROUPS)) {
  for (const id of ids.split(" ")) {
    if (TEMPLATE_TOPIC_BY_ID.has(id)) throw new Error(`Template ${id} has multiple subtopics.`);
    TEMPLATE_TOPIC_BY_ID.set(id, topic);
    const altId = scenarioIdFor(id);
    if (TEMPLATE_TOPIC_BY_ID.has(altId)) throw new Error(`Template ${altId} has multiple subtopics.`);
    TEMPLATE_TOPIC_BY_ID.set(altId, topic);
  }
}

const TOPIC_BY_ID = new Map(Object.values(TOPICS_BY_UNIT).flat().map(topic => [topic.id, topic]));

module.exports = { TOPICS_BY_UNIT, TOPIC_BY_ID, TEMPLATE_TOPIC_BY_ID };
