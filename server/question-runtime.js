"use strict";

const {
  createQuestionSelector,
  InsufficientTopicQuestionsError,
} = require("../question-selection");
const { TOPICS_BY_UNIT } = require("../question-topics");
const { attachTemplates } = require("../template-engine");
const {
  createCollisionTimeVariant,
  createFreeFallComparisonVariant,
  createTopAccelerationVariant,
} = require("../kinematics-variants");
const { createProjectileRangeVariant } = require("../projectile-variant");

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randChoice(values) {
  return values[randInt(0, values.length - 1)];
}

function formatNumber(value) {
  return String(Number(value.toFixed(3)));
}

function parsePracticeTimer(raw) {
  if (raw === "none") return "none";
  if (raw === "standard" || raw === undefined || raw === null || raw === "") return "standard";
  const seconds = Number(raw);
  if (Number.isInteger(seconds) && seconds >= 10 && seconds <= 600) return seconds;
  return "standard";
}

function parseRequestedTopics(unit, rawTopics) {
  const requestedTopics = rawTopics === undefined || rawTopics === null ? [] : rawTopics;
  const availableTopicIds = new Set((TOPICS_BY_UNIT[unit] || []).map(topic => topic.id));
  if (!Array.isArray(requestedTopics) ||
      requestedTopics.length > availableTopicIds.size ||
      new Set(requestedTopics).size !== requestedTopics.length ||
      requestedTopics.some(topicId => typeof topicId !== "string" || !availableTopicIds.has(topicId))) {
    return { ok: false, topics: [] };
  }
  return { ok: true, topics: requestedTopics };
}

function createQuestionRuntime({ bank, modeLevels }) {
  function makeMC(index, text, answer, distractors, unit) {
    const suffix = unit ? ` ${unit}` : "";
    const correct = formatNumber(answer) + suffix;
    const choices = [...new Set([correct, ...distractors.map(value => formatNumber(value) + suffix)])];
    for (const factor of [0.5, 2, 1.5, 0.75, 3]) {
      if (choices.length === 4) break;
      const alternative = formatNumber(answer === 0 ? choices.length : answer * factor) + suffix;
      if (!choices.includes(alternative)) choices.push(alternative);
    }
    shuffle(choices);
    const original = bank.mc[index];
    return { ...original, q: text, choices, answer: choices.indexOf(correct) };
  }

  function makeChoiceMC(index, text, correct, distractors) {
    const choices = shuffle([correct, ...distractors]);
    return { ...bank.mc[index], q: text, choices, answer: choices.indexOf(correct) };
  }

  function makeFRQ(index, text, answer) {
    return { ...bank.frq[index], q: text, answer: Number(answer.toFixed(4)) };
  }

  const mcVariants = {
    0: () => {
      const distance = randInt(200, 800), time = randInt(25, 90), speed = distance / time;
      return {
        ...makeMC(0, `A runner completes one full lap around a ${distance} m circular track in ${time} s. What is her average velocity for the lap?`, 0, [speed, -speed, speed * 2], "m/s"),
        diagram: {
          type: "circular-motion",
          variant: "flat-curve",
          radiusLabel: `1 lap = ${distance} m`,
          speedLabel: `t = ${time} s`,
          centerLabel: "v_avg = ?",
          description: `A runner completing one full ${distance} m circular lap in ${time} seconds, returning to the start.`,
        },
      };
    },
    1: () => createCollisionTimeVariant(randChoice, makeMC),
    2: () => createTopAccelerationVariant(randInt, randChoice, (_idx, text, ans, dist, unit) => makeMC(2, text, ans, dist, unit)),
    4: () => createFreeFallComparisonVariant(randInt, randChoice, (_idx, text, correct, dist) => makeChoiceMC(4, text, correct, dist)),
    5: () => createProjectileRangeVariant(bank.mc[5], randChoice, shuffle),
  };

  const frqVariants = {};

  // Question templates (templates/*.js): adds randomized questions to the bank and makes every question eligible.
  attachTemplates({ bank, mcVariants, frqVariants });

  const questionSelector = createQuestionSelector({
    bank,
    modeLevels,
    mcVariants,
    frqVariants,
    shuffle,
  });

  function instantiateQuestion(it) {
    const source = it.t === "m" ? bank.mc[it.i] : bank.frq[it.i];
    let question;
    if (it.t === "m") {
      question = mcVariants[it.i]?.();
      if (!question) {
        const correct = source.choices[source.answer];
        const choices = shuffle([...source.choices]);
        question = { ...source, choices, answer: choices.indexOf(correct) };
      }
    } else {
      question = frqVariants[it.i]?.() || source;
    }
    return { ...it, question };
  }

  const entry = it => it.question || (it.t === "m" ? bank.mc[it.i] : bank.frq[it.i]);

  function parseMatchTopicScope(units, mode, rawTopics) {
    const requestedTopics = rawTopics === undefined || rawTopics === null ? [] : rawTopics;
    if (!Array.isArray(requestedTopics)) {
      return { ok: false, topicScope: null, message: "Choose valid subtopics for this subject." };
    }
    if (!requestedTopics.length) return { ok: true, topicScope: null };
    if (units.length !== 1) {
      return { ok: false, topicScope: null, message: "Choose one subject to limit a match to subtopics." };
    }
    const parsed = parseRequestedTopics(units, requestedTopics);
    if (!parsed.ok) {
      return { ok: false, topicScope: null, message: "Choose valid subtopics for this subject." };
    }
    try {
      questionSelector.pickWithinTopics(units, mode, parsed.topics);
    } catch (error) {
      if (error instanceof InsufficientTopicQuestionsError) {
        return { ok: false, topicScope: null, message: "Not enough questions in those subtopics. Choose more." };
      }
      throw error;
    }
    return { ok: true, topicScope: parsed.topics };
  }

  return {
    shuffle,
    randInt,
    randChoice,
    formatNumber,
    makeMC,
    makeChoiceMC,
    makeFRQ,
    questionSelector,
    instantiateQuestion,
    entry,
    parsePracticeTimer,
    parseRequestedTopics,
    parseMatchTopicScope,
  };
}

module.exports = { createQuestionRuntime, InsufficientTopicQuestionsError, TOPICS_BY_UNIT };
