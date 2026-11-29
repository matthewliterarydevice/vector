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
  "K-motion": "K-vt-area K-xt-slope K-brake-accel K-reversal-distance K-cyclist K-train-slow K-constant-speed-time K-accel-from-speeds K-accel-from-distance K-accelerate-then-brake K-solve-acceleration-from-displacement",
  "K-freefall": "K-free-fall-dist K-up-time K-throw-up-height K-drop-time K-impact-speed K-thrown-down-speed K-speed-at-height",
  "K-projectile": "K-table-height K-top-speed K-plane-package K-kick-range K-max-height-angle",
  "K-relative": "K-vector K-catch-up K-cars-meet K-river-direct-drift K-river-direct-track-angle K-river-straight-crossing-angle K-river-compensated-cross-time K-river-angled-drift K-plane-wind-crosswind-track K-plane-wind-crosswind-speed K-plane-wind-corrected-heading K-plane-wind-head-crosswind-track K-plane-wind-oblique-resultant",
  "F-newton": "F-pull-accel F-elevator-constant F-elevator-down F-net-force F-crate-accel F-elevator-up",
  "F-friction": "F-incline-constant-v F-wall-friction F-incline-accel F-kinetic-friction-force F-hookes-law F-slide-stop-distance F-incline-hold-force F-pull-up-incline F-solve-mass-from-friction-equation",
  "F-systems": "F-atwood-tension F-contact-force F-atwood-tension-frq F-table-pulley F-bucket-tension F-three-blocks F-incline-pulley",
  "F-gravity": "F-planet-radius F-planet-g",
  "E-work": "E-lift-work E-power E-joule-units E-work-at-angle E-lifting-power E-push-work E-engine-power",
  "E-kinetic": "E-kinetic-energy E-equal-ke-ratio E-work-speed-change E-solve-mass-from-kinetic-energy",
  "E-potential": "E-spring-launch E-spring-speed E-spring-energy E-pendulum-release E-pendulum-lowest-speed E-loop-top-speed E-coaster-speed",
  "E-conservation": "E-friction-work E-throw-energy E-braking-force E-ramp-friction-loss E-spring-slide-distance E-ramp-then-rough-floor E-car-power",
  "P-impulse": "P-impulse-speed P-bat-force P-impulse-final-speed P-wall-rebound-impulse P-floor-force P-bullet-wall-force P-impulse-force-time P-speed-after-impulse P-solve-initial-velocity-from-impulse",
  "P-conservation": "P-car-momentum P-compare-momentum P-momentum-value P-recoil P-explosion P-explosion-speed P-cannon-recoil",
  "P-collisions": "P-sticky-ke-loss P-elastic-equal-masses P-elastic-target-speed P-stick-speed P-stick-then-slide P-two-dimensional-stick",
  "P-center": "P-center-of-mass P-catch-up-stick P-skaters-separation",
  "R-circular": "R-flat-curve-force R-vertical-circle-bottom R-bucket-min-speed R-coin-turntable R-stone-tension R-loop-min-speed R-centripetal-accel R-track-speed R-curve-max-speed R-solve-radius-from-centripetal-acceleration",
  "R-angular": "R-rpm-to-rads R-torque-alpha R-torque-angled-force R-angular-displacement R-angular-accel R-wheel-angle R-final-angular-speed R-disk-angular-accel R-solve-inertia-from-torque",
  "R-inertia": "R-skater-pulls-in R-two-masses-inertia R-rotational-ke R-disks-merge",
  "R-rolling": "R-skater-new-speed R-top-of-circle-tension R-hanging-block-pulley",
  "O-period": "O-period-from-cycles O-period-depends-on O-spring-period O-pendulum-length O-pendulum-frequency O-spring-period-frq O-pendulum-period O-period-from-frequency",
  "O-spring": "O-vertical-spring-period O-spring-constant-from-hang O-solve-spring-constant-from-period O-mass-change-period O-vertical-max-spring-force",
  "O-kinematics": "O-max-displacement O-amplitude-vmax O-ke-at-half-amplitude O-max-speed O-max-acceleration O-angular-frequency O-total-energy O-speed-at-position O-max-accel-from-speed",
  "O-pendulum": "O-pendulum-other-planet O-pendulum-shortened",
  "C-ohms": "C-ohms-law C-ohms-law-frq C-resistance-from-v-and-i C-bulb-resistance",
  "C-networks": "C-series-sum C-parallel-bulb-removed C-parallel-equivalent C-series-divider C-mixed-current C-three-parallel C-series-voltage C-mixed-current-frq C-series-current C-parallel-total-current C-branch-total-current C-ladder-equivalent C-series-branch-power",
  "C-power": "C-power-vs-voltage C-resistor-power C-energy-kwh C-series-resistor-power C-three-parallel-power C-solve-resistance-from-power",
  "C-capacitors": "C-terminal-voltage",
  "W-wave": "W-wave-speed W-sound-fastest W-transverse W-wave-speed-frq W-wavelength W-frequency-from-wavelength",
  "W-standing": "W-string-harmonic W-open-pipe W-beat-frequency W-string-harmonic-frq W-closed-pipe-fundamental W-open-pipe-third-harmonic W-solve-string-length-from-frequency",
  "W-static": "W-gauge-pressure W-buoyant-force W-pool-pressure W-hydraulic-lift W-pressure-from-force W-density W-floating-percent W-apparent-weight W-oil-on-water-pressure W-hydraulic-distance",
  "W-flow": "W-bernoulli W-pipe-narrowing-speed",
  "S-coulomb": "S-like-charges S-coulomb-distance S-coulomb-force S-coulomb-distance-frq S-force-vs-distance",
  "S-field": "S-field-point-charge S-field-frq S-distance-for-field S-solve-charge-from-field S-midpoint-field",
  "S-charge": "S-touch-neutral-sphere S-charge-sharing S-share-then-force",
  "S-superposition": "S-force-on-charge S-field-null-point S-force-frq S-null-point-frq S-ball-acceleration S-net-force-between-charges S-hovering-ball-field S-corner-charge-force S-field-from-force",
};

const TEMPLATE_TOPIC_BY_ID = new Map();
for (const [topic, ids] of Object.entries(TEMPLATE_TOPIC_GROUPS)) {
  for (const id of ids.split(" ")) {
    if (TEMPLATE_TOPIC_BY_ID.has(id)) throw new Error(`Template ${id} has multiple subtopics.`);
    TEMPLATE_TOPIC_BY_ID.set(id, topic);
  }
}

const TOPIC_BY_ID = new Map(Object.values(TOPICS_BY_UNIT).flat().map(topic => [topic.id, topic]));

module.exports = { TOPICS_BY_UNIT, TOPIC_BY_ID, TEMPLATE_TOPIC_BY_ID };
