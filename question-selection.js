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
    const selectQuestions = (type, count) => {
      const pool = candidates(type, units, levels, used);
      const dynamicPool = pool.filter(item => variants[type][item.i]);
      if (pool.length < count) {
        const label = type === "m" ? "multiple-choice" : "free-response";
        throw new Error(`Not enough distinct ${label} questions for ${units} in ${mode} mode.`);
      }
      const selected = [];
      while (selected.length < count) {
        const selectedKeys = new Set(selected.map(questionKey));
        const next = dynamicPool.find(item => !selectedKeys.has(questionKey(item))) ||
          pool.find(item => !selectedKeys.has(questionKey(item)));
        selected.push(next);
      }
      selected.forEach(item => used.add(questionKey(item)));
      return selected.map(({ i }) => i);
    };

    return [
      ...selectQuestions("m", 3).map(i => ({ t: "m", i })),
      ...selectQuestions("f", 2).map(i => ({ t: "f", i })),
    ];
  }

  return { pick };
}

module.exports = { createQuestionSelector, questionKey };
