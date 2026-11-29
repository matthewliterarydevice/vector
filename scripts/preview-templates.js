"use strict";
// Print sample questions from templates so you can eyeball the numbers.
//   node scripts/preview-templates.js                 -> 1 sample of every template
//   node scripts/preview-templates.js K               -> every Kinematics template
//   node scripts/preview-templates.js K-catch-up 5    -> 5 samples of one template
//   SEED=7 node scripts/preview-templates.js ...      -> repeatable output
const { createRng, seededRandom, instantiate } = require("../template-engine");
const { list } = require("../templates");

const [, , filter, countArg] = process.argv;
const count = Number(countArg) || (filter && list.some(t => t.id === filter) ? 3 : 1);
const chosen = list.filter(t => !filter || t.id === filter || t.unit === filter || t.id.startsWith(filter));
if (!chosen.length) {
  console.error(`No template matches "${filter}". Try a unit letter (K F E P R O C W S) or an id like K-catch-up.`);
  process.exit(1);
}
const rng = createRng(process.env.SEED ? seededRandom(Number(process.env.SEED)) : Math.random);

for (const t of chosen) {
  console.log(`\n[${t.id}]  unit ${t.unit}, level ${t.diff}, ${t.type === "mc" ? "multiple choice" : "free response"}`);
  for (let i = 0; i < count; i++) {
    const g = instantiate(t, rng);
    console.log(`  ${g.q}`);
    if (t.type === "mc") g.choices.forEach((c, j) => console.log(`    ${j === g.answer ? "✔" : " "} ${"ABCD"[j]}. ${c}`));
    else console.log(`    → ${g.answer} ${t.label}  (accepts ±${((t.tol ?? 0.02) * 100).toFixed(0)}%)`);
    if (count > 1) console.log("");
  }
}
