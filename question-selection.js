"use strict";

function questionKey(item) {
  return `${item.t}:${item.i}`;
}

function createQuestionSelector({ bank, modeLevels, mcVariants, frqVariants, shuffle }) {
  const variants = { m: mcVariants, f: frqVariants };

  function candidates(type, units, levels, used) {
    const questions = type === "m" ? bank.mc : bank.frq;
    return questions
      .map((question, index) => ({ t: type, i: index, question }))
      .filter(item =>
        units.includes(item.question.unit) &&
        levels.includes(item.question.diff) &&
        !used.has(questionKey(item)));
  }

  function weightedCandidates(items, levels) {
    const preferred = [];
    const other = [];
    for (const item of shuffle(items)) {
      (item.question.diff === levels[0] ? preferred : other).push(item);
    }

    const weighted = [];
    while (preferred.length || other.length) {
      weighted.push(...preferred.splice(0, 3));
      if (other.length) weighted.push(other.shift());
    }
    return weighted;
  }

  function pick(units, mode) {
    const levels = modeLevels[mode];
    if (!levels) throw new Error(`Unknown game mode: ${mode}`);
    const used = new Set();
    const selectQuestions = (type, count) => {
      const pool = candidates(type, units, levels, used);
      const dynamicPool = pool.filter(item => variants[type][item.i]);
      const staticPool = pool.filter(item => !variants[type][item.i]);
      if (pool.length < count) {
        const label = type === "m" ? "multiple-choice" : "free-response";
        throw new Error(`Not enough distinct ${label} questions for ${units} in ${mode} mode.`);
      }
      const selected = [];
      const selectedKeys = new Set();
      for (const item of [
        ...weightedCandidates(dynamicPool, levels),
        ...weightedCandidates(staticPool, levels),
      ]) {
        const key = questionKey(item);
        if (selectedKeys.has(key)) continue;
        selected.push(item);
        selectedKeys.add(key);
        if (selected.length === count) break;
      }
      selected.forEach(item => used.add(questionKey(item)));
      return selected.map(({ i }) => i);
    };

    return [
      ...selectQuestions("m", 3).map(i => ({ t: "m", i })),
      ...selectQuestions("f", 2).map(i => ({ t: "f", i })),
    ];
  }

  function pickTiebreaker(units, mode, selected) {
    const levels = modeLevels[mode];
    if (!levels) throw new Error(`Unknown game mode: ${mode}`);
    const used = new Set(selected.map(questionKey));
    const pool = [
      ...candidates("m", units, levels, used),
      ...candidates("f", units, levels, used),
    ];
    const dynamicPool = pool.filter(item => variants[item.t][item.i]);
    const staticPool = pool.filter(item => !variants[item.t][item.i]);
    return [
      ...weightedCandidates(dynamicPool, levels),
      ...weightedCandidates(staticPool, levels),
    ]
      .filter(item => !used.has(questionKey(item)))
      .map(({ t, i }) => ({ t, i }))[0] || null;
  }

  return { pick, pickTiebreaker };
}

module.exports = { createQuestionSelector, questionKey };
