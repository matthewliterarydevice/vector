"use strict";

// Generates a distinct scenario-reworded sibling template for every base template.
// Each sibling keeps the exact physics calculation, parameters, and distractors
// while changing the real-world scenario (e.g., car -> motorcycle, block -> crate,
// ball -> tennis ball, boat -> kayak, etc.).

const SCENARIO_RULES = [
  // Multi-word and quantified vehicle / object phrases first (most specific)
  [/\bTwo cars\b/g, "Two motorcycles"],
  [/\btwo cars\b/g, "two motorcycles"],
  [/\bCar A\b/g, "Bike A"],
  [/\bCar B\b/g, "Bike B"],
  [/\bcar A\b/g, "bike A"],
  [/\bcar B\b/g, "bike B"],
  [/\bkg car\b/g, "kg delivery van"],
  [/\bA car\b/g, "A motorcycle"],
  [/\ba car\b/g, "a motorcycle"],
  [/\bthe car\b/g, "the motorcycle"],
  [/\bcar’s\b/g, "motorcycle’s"],
  [/\bcar's\b/g, "motorcycle's"],
  [/\bThe driver\b/g, "The rider"],
  [/\bthe driver\b/g, "the rider"],

  [/\bA cyclist\b/g, "A scooter rider"],
  [/\ba cyclist\b/g, "a scooter rider"],
  [/\bA sprinter\b/g, "A speed skater"],
  [/\ba sprinter\b/g, "a speed skater"],
  [/\bA runner\b/g, "A jogger"],
  [/\ba runner\b/g, "a jogger"],
  [/\bA train\b/g, "A subway train"],
  [/\ba train\b/g, "a subway train"],
  [/\bthe train\b/g, "the subway train"],

  [/\bAn airplane\b/g, "A cargo drone"],
  [/\ban airplane\b/g, "a cargo drone"],
  [/\bthe airplane\b/g, "the cargo drone"],
  [/\bairplane’s\b/g, "cargo drone’s"],
  [/\bairplane's\b/g, "cargo drone's"],
  [/\bA plane\b/g, "A rescue helicopter"],
  [/\ba plane\b/g, "a rescue helicopter"],
  [/\ba package\b/g, "a supply crate"],
  [/\bthe package\b/g, "the supply crate"],

  [/\bA boat\b/g, "A kayak"],
  [/\ba boat\b/g, "a kayak"],
  [/\bthe boat\b/g, "the kayak"],
  [/\briver\b/g, "canal"],
  [/\bRiver\b/g, "Canal"],

  [/\bA stone\b/g, "A pebble"],
  [/\ba stone\b/g, "a pebble"],
  [/\bthe stone\b/g, "the pebble"],
  [/\bA rock\b/g, "A metal bolt"],
  [/\ba rock\b/g, "a metal bolt"],
  [/\bthe rock\b/g, "the metal bolt"],
  [/\bputty ball\b/g, "clay lump"],
  [/\bkg ball\b/g, "kg rubber ball"],
  [/\bmoving ball\b/g, "moving billiard ball"],
  [/\bidentical ball\b/g, "identical billiard ball"],
  [/\bA ball\b/g, "A tennis ball"],
  [/\ba ball\b/g, "a tennis ball"],
  [/\bthe ball\b/g, "the tennis ball"],
  [/\bball’s\b/g, "tennis ball’s"],
  [/\bball's\b/g, "tennis ball's"],
  [/\bA projectile\b/g, "A golf ball"],
  [/\ba projectile\b/g, "a golf ball"],
  [/\bProjectiles\b/g, "Golf balls"],
  [/\bprojectiles\b/g, "golf balls"],
  [/\bProjectile\b/g, "Golf ball"],
  [/\btable\b/g, "workbench"],
  [/\bcliff\b/g, "observation ledge"],
  [/\bbridge\b/g, "footbridge"],
  [/\bbeam\b/g, "plank"],
  [/\bBeam\b/g, "Plank"],
  [/\btwo masses\b/g, "two asteroids"],
  [/\bTwo objects\b/g, "Two metal spheres"],
  [/\bskydiver\b/g, "parachutist"],
  [/\bskydiver's\b/g, "parachutist's"],
  [/\bskydiver’s\b/g, "parachutist’s"],
  [/\bfluid\b/g, "liquid"],
  [/\bhoop\b/g, "thin metal ring"],
  [/\brope\b/g, "heavy cable"],
  [/\bchain\b/g, "braided cord"],

  [/\bA crate\b/g, "A heavy sled"],
  [/\ba crate\b/g, "a heavy sled"],
  [/\bthe crate\b/g, "the heavy sled"],
  [/\bcrate\b/g, "heavy sled"],
  [/\bA box\b/g, "A toolbox"],
  [/\ba box\b/g, "a toolbox"],
  [/\bthe box\b/g, "the toolbox"],
  [/\bbox\b/g, "toolbox"],
  [/\bblocks\b/g, "crates"],
  [/\bblock\b/g, "crate"],
  [/\bBlock\b/g, "Crate"],
  [/\bcarts\b/g, "gliders"],
  [/\bcart\b/g, "glider"],
  [/\bCart\b/g, "Glider"],
  [/\bpucks\b/g, "gliding disks"],
  [/\bpuck\b/g, "gliding disk"],
  [/\bPuck\b/g, "Gliding disk"],
  [/\bdrones\b/g, "quadcopters"],
  [/\bDrones\b/g, "Quadcopters"],
  [/\bDrone\b/g, "Quadcopter"],
  [/\bdrone\b/g, "quadcopter"],

  [/\belevator\b/g, "freight lift"],
  [/\bperson\b/g, "passenger"],
  [/\bplanet\b/g, "exoplanet"],
  [/\bPlanet\b/g, "Exoplanet"],
  [/\bA satellite\b/g, "A space probe"],
  [/\ba satellite\b/g, "a space probe"],
  [/\bsatellite\b/g, "space probe"],
  [/\bladder\b/g, "wooden beam"],
  [/\bmachine\b/g, "electric winch"],
  [/\bmotor\b/g, "crane hoist"],
  [/\brocket\b/g, "probe"],
  [/\bskater\b/g, "dancer"],
  [/\bskaters\b/g, "dancers"],
  [/\bbullet\b/g, "steel pellet"],
  [/\bcannon\b/g, "spring launcher"],
  [/\broller coaster\b/g, "mine cart"],
  [/\bcoaster\b/g, "mine cart"],
  [/\bbucket\b/g, "water pail"],
  [/\bcoin\b/g, "metal washer"],
  [/\bturntable\b/g, "spinning platter"],
  [/\bflywheel\b/g, "spinning rotor"],
  [/\bwheel\b/g, "flywheel"],
  [/\bdisks\b/g, "platters"],
  [/\bdisk\b/g, "platter"],
  [/\bCylinder\b/g, "Drum"],
  [/\bcylinder\b/g, "drum"],
  [/\bmetal spheres\b/g, "aluminum orbs"],
  [/\bmetal sphere\b/g, "aluminum orb"],
  [/\bspheres\b/g, "solid orbs"],
  [/\bsphere\b/g, "solid orb"],
  [/\brod\b/g, "metal bar"],
  [/\bwrench\b/g, "lever bar"],
  [/\bmeter stick\b/g, "wooden ruler"],
  [/\bphysical pendulum\b/g, "physical pendulum"],
  [/\bsimple pendulum\b/g, "hanging bob"],
  [/\bA pendulum\b/g, "A hanging bob"],
  [/\ba pendulum\b/g, "a hanging bob"],
  [/\bthe pendulum\b/g, "the hanging bob"],
  [/\bspring\b/g, "coil spring"],
  [/\bSpring\b/g, "Coil spring"],
  [/\boscillator\b/g, "vibrating reed"],
  [/\bspeaker cone\b/g, "tuning prong"],
  [/\bobject\b/g, "glider"],
  [/\bObject\b/g, "Glider"],

  // Fluids
  [/\bhydraulic lift\b/g, "hydraulic press"],
  [/\bstring\b/g, "guitar string"],
  [/\bpipe\b/g, "duct"],
  [/\bPipe\b/g, "Duct"],
  [/\bpool\b/g, "water tank"],
  [/\bwater\b/g, "freshwater"],
  [/\bWater\b/g, "Freshwater"],
  [/\boil\b/g, "mineral oil"],
  [/\bOil\b/g, "Mineral oil"],
  [/\bwood\b/g, "cork"],

  // Oscillations
  [/\bA mass in simple harmonic motion\b/g, "A brass glider in simple harmonic motion"],
  [/\bkg mass\b/g, "kg brass weight"],

  // Pre-Calculus 12 math wording
  [/\bA polynomial\b/g, "A real polynomial"],
  [/\bA rational function\b/g, "A simplified rational function"],
  [/\bA radical function\b/g, "A transformed radical function"],
  [/\bA logarithmic curve\b/g, "A logarithmic function"],
  [/\bA sinusoidal wave\b/g, "A periodic sinusoidal function"],
  [/\bA function\b/g, "A Pre-Calc 12 function"],
  [/\bThe graph of\b/g, "A coordinate graph of"],
  [/\bEvaluate the expression\b/g, "Compute the exact value of"],
  [/\bSolve the equation\b/g, "Determine the solution to"],
  [/\bIn how many ways can\b/g, "How many distinct arrangements exist when"],
  [/\bA bacterial culture\b/g, "A cell colony"],
  [/\bA radioactive sample\b/g, "An unstable isotope"],
  [/\bA geometric sequence\b/g, "A geometric progression"],
  [/\bAn infinite geometric series\b/g, "A convergent infinite geometric series"],
  [/\bFind the exact value\b/g, "Determine the exact value"],
  [/\bFor an angle in standard position\b/g, "Given a standard-position angle"],
];

// Explicit rewordings for pure-concept or formula-only questions.
const EXPLICIT_REWORDINGS = {
  "K-vt-area": () => "When analyzing a bike’s velocity–time graph, the area between the plotted line and the time axis represents its:",
  "K-vector": () => "Which of the following physical quantities includes both magnitude and direction (making it a vector)?",
  "K-xt-slope": () => "For a moving scooter, the slope of its position–time graph at a particular instant gives its:",
  "F-solve-mass-from-friction-equation": text => text.replace(/^Using /, "For a sled pushed across a rough track, using "),
  "E-joule-units": () => "In SI base units, one joule (1 J) of mechanical work or energy is equivalent to:",
  "P-center-of-mass": text => text.replace(/\bmass\b/g, (m, offset, full) => (full.slice(Math.max(0, offset - 10), offset).includes("of ") ? m : "metal weight")),
  "O-period-depends-on": () => "For a small-angle hanging bob, its oscillation period depends primarily on:",
  "W-pressure-from-force": text => text.replace(/is spread uniformly over an area of/, "presses evenly against a steel plate of area"),
  "static-mc-18": () => "Two carts collide and lock together on a low-friction track. If the system is isolated, which physical quantity remains conserved?",
  "static-mc-11": () => "A solid sphere, a solid cylinder, and a thin hoop—all with the same mass and radius—roll without slipping from rest down a wooden ramp. In what order do they reach the bottom?",
  "L-rotational-ke-rolling-cylinder": text => text.replace("along a level floor", "across a horizontal lab track"),
  "static-mc-36": () => "For a hanging brass bob swinging on a string at small angles, the oscillation period depends on:",
  "static-mc-54": () => "When two colliding gliders stick together in an isolated system (a perfectly inelastic collision), which quantity is conserved?",
};

function fixEnglishArticles(text) {
  return text
    .replace(/\b([Aa]) (?=(?:[aeiouAEIOU])(?!ni(?:t|form)|se|ne\b))/g, "$1n ")
    .replace(/\b([Aa])n (?=[bcdfgjklmnpqrstvwxyzBCDFGJKLMNPQRSTVWXYZ]|h(?!our))/g, "$1 ")
    .replace(/\b([Aa]) (?=(?:8\d*(?:\.\d+)?|11(?:\.\d+)?|18(?:\.\d+)?)(?!\d))/g, "$1n ");
}

const PRECALC_UNIT_RE = /^[TQXGC]-|^I-/;

function rewordPrompt(text, templateId) {
  if (EXPLICIT_REWORDINGS[templateId]) {
    return fixEnglishArticles(EXPLICIT_REWORDINGS[templateId](text));
  }
  let out = text;
  for (const [pattern, replacement] of SCENARIO_RULES) {
    out = out.replace(pattern, replacement);
  }
  out = fixEnglishArticles(out);
  if (out === text) {
    const prefix = PRECALC_UNIT_RE.test(templateId)
      ? "In a Pre-Calculus 12 problem, "
      : "In a physics lab scenario, ";
    out = `${prefix}${out.charAt(0).toLowerCase()}${out.slice(1)}`;
  }
  return out;
}

function scenarioIdFor(baseId) {
  return `alt-${baseId.replace(/-solve-/g, "-rearrange-")}`;
}

function createScenarioTemplates(baseTemplates) {
  return baseTemplates.map(base => {
    const id = scenarioIdFor(base.id);
    const clone = {
      ...base,
      id,
      baseId: base.id,
      text: typeof base.text === "function"
        ? p => rewordPrompt(base.text(p), base.id)
        : rewordPrompt(base.text, base.id),
    };
    delete clone.replaces;
    return clone;
  });
}

module.exports = {
  createScenarioTemplates,
  rewordPrompt,
  scenarioIdFor,
};
