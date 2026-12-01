"use strict";

const { TOPICS_BY_UNIT } = require("./question-topics");

class InsufficientTopicQuestionsError extends Error {
  constructor(unit) {
    super(`Not enough questions in the selected subtopics for ${unit}.`);
    this.name = "InsufficientTopicQuestionsError";
  }
}

function questionKey(item) {
  return `${item.t}:${item.i}`;
}

function questionFamily(item) {
  if (item.question?.family) return item.question.family;
  const templateId = item.question?.template;
  if (!templateId) return questionKey(item);
  return templateId.replace(/^alt-/, "").replace(/-rearrange-/g, "-solve-");
}

function createQuestionSelector({ bank, modeLevels, mcVariants, frqVariants, shuffle }) {
  const variants = { m: mcVariants, f: frqVariants };

  function candidates(type, unit, levels, used, topics) {
    const questions = type === "m" ? bank.mc : bank.frq;
    return questions
      .map((question, index) => ({ t: type, i: index, question }))
      .filter(item =>
        item.question.unit === unit &&
        levels.includes(item.question.diff) &&
        topics.includes(item.question.topic) &&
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

  function orderedCandidates(type, unit, level, topics, focusTopics, used = new Set()) {
    const pool = candidates(type, unit, [level], used, topics);
    const focusedPool = pool.filter(item => focusTopics.includes(item.question.topic));
    const otherPool = pool.filter(item => !focusTopics.includes(item.question.topic));
    const dynamicFocusedPool = focusedPool.filter(item => variants[type][item.i]);
    const staticFocusedPool = focusedPool.filter(item => !variants[type][item.i]);
    const dynamicOtherPool = otherPool.filter(item => variants[type][item.i]);
    const staticOtherPool = otherPool.filter(item => !variants[type][item.i]);
    return [
      ...weightedCandidates(dynamicFocusedPool, [level]),
      ...weightedCandidates(staticFocusedPool, [level]),
      ...weightedCandidates(dynamicOtherPool, [level]),
      ...weightedCandidates(staticOtherPool, [level]),
    ];
  }

  function topicGroups(unit) {
    const topics = TOPICS_BY_UNIT[unit];
    if (!topics) throw new Error(`Unknown subject: ${unit}`);
    if (topics.length <= 3) return [shuffle([...topics])];
    const triples = [];
    for (let first = 0; first < topics.length - 2; first++) {
      for (let second = first + 1; second < topics.length - 1; second++) {
        for (let third = second + 1; third < topics.length; third++) {
          triples.push([topics[first], topics[second], topics[third]]);
        }
      }
    }
    return shuffle(triples);
  }

  function selectQuestions(unit, levels, topicIds, focusTopicIds = topicIds) {
    const hasEasy = levels.includes("e");
    const hasMedium = levels.includes("m");
    const hasHard = levels.includes("h");
    if (!hasEasy || !hasHard) {
      throw new Error(`Quiz requires Easy and Hard questions in ${unit}.`);
    }

    const mcSplits = hasMedium
      ? shuffle([[1, 2, 0], [1, 1, 1], [1, 0, 2], [0, 2, 1], [0, 1, 2]])
      : shuffle([0, 1, 2]).map(easyMc => [easyMc, 0, 3 - easyMc]);

    for (const [easyMc, medMc, hardMc] of mcSplits) {
      const counts = hasMedium
        ? [
          ["m", "e", easyMc],
          ["m", "m", medMc],
          ["m", "h", hardMc],
          ["f", "e", 1 - easyMc],
          ["f", "m", 2 - medMc],
          ["f", "h", 2 - hardMc],
        ]
        : [
          ["m", "e", easyMc],
          ["m", "h", hardMc],
          ["f", "e", 2 - easyMc],
          ["f", "h", easyMc],
        ];
      const slots = [];
      for (const [type, level, count] of counts) {
        if (count <= 0) continue;
        const pool = orderedCandidates(type, unit, level, topicIds, focusTopicIds);
        for (let index = 0; index < count; index++) slots.push(pool);
      }
      if (slots.some(pool => !pool.length)) continue;
      slots.sort((left, right) => left.length - right.length);

      const selected = [];
      const used = new Set();
      const usedFamilies = new Set();
      const selectedTopics = new Set();
      function chooseNext(index) {
        if (focusTopicIds.length - focusTopicIds.filter(topic => selectedTopics.has(topic)).length > slots.length - index) return false;
        if (index === slots.length) return focusTopicIds.every(topic => selectedTopics.has(topic));
        const remainingTopics = new Set(slots.slice(index).flatMap(pool => pool.map(item => item.question.topic)));
        if (focusTopicIds.some(topic => !selectedTopics.has(topic) && !remainingTopics.has(topic))) return false;

        for (const item of slots[index]) {
          const key = questionKey(item);
          const family = questionFamily(item);
          if (used.has(key) || usedFamilies.has(family)) continue;
          used.add(key);
          usedFamilies.add(family);
          selected.push(item);
          selectedTopics.add(item.question.topic);
          if (chooseNext(index + 1)) return true;
          selected.pop();
          used.delete(key);
          usedFamilies.delete(family);
          selectedTopics.clear();
          for (const prior of selected) selectedTopics.add(prior.question.topic);
        }
        return false;
      }

      if (chooseNext(0)) return shuffle(selected);
    }
    return null;
  }

  function resolveRequestedTopics(unit, requestedTopicIds) {
    const availableTopics = TOPICS_BY_UNIT[unit];
    if (!availableTopics) throw new Error(`Unknown subject: ${unit}`);
    if (!Array.isArray(requestedTopicIds) || requestedTopicIds.length === 0) {
      throw new TypeError("Choose at least one subtopic when specifying a subtopic filter.");
    }
    if (new Set(requestedTopicIds).size !== requestedTopicIds.length) {
      throw new TypeError("Subtopic selections must be unique.");
    }
    const topicsById = new Map(availableTopics.map(topic => [topic.id, topic]));
    const selectedTopics = requestedTopicIds.map(topicId => topicsById.get(topicId));
    if (selectedTopics.some(topic => !topic)) {
      throw new RangeError(`Unknown subtopic selected for ${unit}.`);
    }
    return selectedTopics;
  }

  function pickWithTopics(units, mode, requestedTopicIds = null) {
    const levels = modeLevels[mode];
    if (!levels) throw new Error(`Unknown game mode: ${mode}`);
    const unitKeys = [...new Set(String(units))];
    if (unitKeys.length !== 1) throw new Error("Quiz selection requires exactly one subject.");
    const unit = unitKeys[0];
    const availableTopics = TOPICS_BY_UNIT[unit];
    if (!availableTopics) throw new Error(`Unknown subject: ${unit}`);

    if (requestedTopicIds !== null) {
      const focusTopics = resolveRequestedTopics(unit, requestedTopicIds);
      const allTopicIds = availableTopics.map(topic => topic.id);
      const questions = selectQuestions(unit, levels, allTopicIds, requestedTopicIds);
      if (!questions) throw new InsufficientTopicQuestionsError(unit);
      return {
        questions: questions.map(({ t, i, question }) => ({ t, i, topic: question.topic })),
        topics: focusTopics,
      };
    }

    for (const focusTopics of topicGroups(unit)) {
      const topicIds = focusTopics.map(topic => topic.id);
      const questions = selectQuestions(unit, levels, topicIds);
      if (questions) {
        return {
          questions: questions.map(({ t, i, question }) => ({ t, i, topic: question.topic })),
          topics: focusTopics,
        };
      }
    }
    const topicCount = Math.min(3, availableTopics.length);
    throw new Error(`Not enough questions across ${topicCount} subtopics for a 2 Easy, 3 Hard quiz in ${unit} (${mode} mode).`);
  }

  function pickWithinTopics(units, mode, topicIds) {
    const levels = modeLevels[mode];
    if (!levels) throw new Error(`Unknown game mode: ${mode}`);
    const unitKeys = [...new Set(String(units))];
    if (unitKeys.length !== 1) throw new Error("Quiz selection requires exactly one subject.");
    const unit = unitKeys[0];
    const selectedTopics = resolveRequestedTopics(unit, topicIds);
    const questions = selectQuestions(unit, levels, topicIds, []);
    if (!questions) throw new InsufficientTopicQuestionsError(unit);
    return {
      questions: questions.map(({ t, i, question }) => ({ t, i, topic: question.topic })),
      topics: selectedTopics,
    };
  }

  function pick(units, mode) {
    return pickWithTopics(units, mode).questions;
  }

  function pickTiebreaker(units, mode, selected, focusTopics) {
    const levels = modeLevels[mode];
    if (!levels) throw new Error(`Unknown game mode: ${mode}`);
    const unitKeys = [...new Set(String(units))];
    if (unitKeys.length !== 1) throw new Error("Tiebreaker selection requires exactly one subject.");
    const unit = unitKeys[0];
    const topicIds = focusTopics?.length
      ? focusTopics.map(topic => typeof topic === "string" ? topic : topic.id)
      : [...new Set(selected.map(item => item.topic).filter(Boolean))];
    const used = new Set(selected.map(questionKey));
    const pool = candidates("f", unit, levels, used, topicIds);
    const dynamicPool = pool.filter(item => variants[item.t][item.i]);
    const staticPool = pool.filter(item => !variants[item.t][item.i]);
    return [
      ...weightedCandidates(dynamicPool, levels),
      ...weightedCandidates(staticPool, levels),
    ]
      .filter(item => !used.has(questionKey(item)))
      .map(({ t, i, question }) => ({ t, i, topic: question.topic }))[0] || null;
  }

  return { pick, pickWithTopics, pickWithinTopics, pickTiebreaker };
}

module.exports = { createQuestionSelector, InsufficientTopicQuestionsError, questionKey };
