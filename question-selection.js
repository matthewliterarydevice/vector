"use strict";

function questionKey(item) {
  return `${item.t}:${item.i}`;
}

function createQuestionSelector({ bank, modeLevels, mcVariants, frqVariants, shuffle }) {
  const variants = { m: mcVariants, f: frqVariants };

  function candidates(type, units, levels, used) {
    const questions = type === "m" ? bank.mc : bank.frq;
    return shuffle(questions
      .map((question, index) => ({ t: type, i: index, question }))
      .filter(item =>
        units.includes(item.question.unit) &&
        levels.includes(item.question.diff) &&
        !used.has(questionKey(item))));
  }

  function pick(units, mode) {
    const levels = modeLevels[mode];
    if (!levels) throw new Error(`Unknown game mode: ${mode}`);
    const used = new Set();
    const selectPair = type => {
      let pool = candidates(type, units, levels, used);
      const dynamicPool = pool.filter(item => variants[type][item.i]);
      if (dynamicPool.length >= 2) pool = dynamicPool;
      if (pool.length < 2) {
        const label = type === "m" ? "multiple-choice" : "free-response";
        throw new Error(`Not enough distinct ${label} questions for ${units} in ${mode} mode.`);
      }
      pool = pool.slice(0, 2);
      pool.forEach(item => used.add(questionKey(item)));
      return pool.map(({ i }) => i);
    };

    return [
      ...selectPair("m").map(i => ({ t: "m", i })),
      ...selectPair("f").map(i => ({ t: "f", i })),
    ];
  }

  function pickTiebreaker(units, mode, used) {
    const levels = modeLevels[mode];
    if (!levels) throw new Error(`Unknown game mode: ${mode}`);
    const pool = [
      ...candidates("m", units, levels, used),
      ...candidates("f", units, levels, used),
    ];
    const dynamicPool = pool.filter(item => variants[item.t][item.i]);
    const selected = (dynamicPool.length ? dynamicPool : pool)[0];
    return selected ? { t: selected.t, i: selected.i } : null;
  }

  return { pick, pickTiebreaker };
}

module.exports = { createQuestionSelector, questionKey };
