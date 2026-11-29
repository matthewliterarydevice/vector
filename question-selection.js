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
    const orderedCandidates = (type, difficultyLevels) => {
      if (!difficultyLevels.length) return [];
      const pool = candidates(type, units, difficultyLevels, new Set());
      const dynamicPool = pool.filter(item => variants[type][item.i]);
      const staticPool = pool.filter(item => !variants[type][item.i]);
      return [
        ...weightedCandidates(dynamicPool, difficultyLevels),
        ...weightedCandidates(staticPool, difficultyLevels),
      ];
    };

    const easyLevels = levels.filter(level => level === "e");
    const hardLevels = levels.filter(level => level === "h");
    const easyMc = orderedCandidates("m", easyLevels);
    const easyFrq = orderedCandidates("f", easyLevels);
    const challengeMc = orderedCandidates("m", hardLevels);
    const challengeFrq = orderedCandidates("f", hardLevels);
    for (const easyMcCount of shuffle([0, 1, 2])) {
      const easyFrqCount = 2 - easyMcCount;
      const challengeMcCount = 3 - easyMcCount;
      const challengeFrqCount = 2 - easyFrqCount;
      if (easyMc.length < easyMcCount || easyFrq.length < easyFrqCount ||
          challengeMc.length < challengeMcCount || challengeFrq.length < challengeFrqCount) continue;

      return [
        ...easyMc.slice(0, easyMcCount),
        ...challengeMc.slice(0, challengeMcCount),
        ...easyFrq.slice(0, easyFrqCount),
        ...challengeFrq.slice(0, challengeFrqCount),
      ].map(({ t, i }) => ({ t, i }));
    }

    throw new Error(`Not enough distinct questions for a 2 Easy, 3 Hard quiz in ${units} (${mode} mode).`);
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
