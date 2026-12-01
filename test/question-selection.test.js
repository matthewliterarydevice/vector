"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const bank = require("../questions.json");
const { createQuestionSelector, InsufficientTopicQuestionsError, questionKey } = require("../question-selection");
const { TOPICS_BY_UNIT, TOPIC_BY_ID } = require("../question-topics");
const { attachTemplates } = require("../template-engine");

const modeLevels = { casual: ["e", "m", "h"], ranked: ["e", "m", "h"] };
const twoTierModeLevels = { casual: ["e", "h"], ranked: ["e", "h"] };
const identityShuffle = items => items;

function selectorFor(questionBank, mcVariants = {}, frqVariants = {}, levels = modeLevels) {
  return createQuestionSelector({
    bank: questionBank,
    modeLevels: levels,
    mcVariants,
    frqVariants,
    shuffle: identityShuffle,
  });
}

test("each subject and mode starts with five distinct questions", () => {
  const questionBank = structuredClone(bank);
  const mcVariants = {};
  const frqVariants = {};
  attachTemplates({ bank: questionBank, mcVariants, frqVariants });
  const selector = selectorFor(questionBank, mcVariants, frqVariants);
  for (const unit of Object.keys(questionBank.units)) {
    for (const mode of Object.keys(modeLevels)) {
      const { questions, topics } = selector.pickWithTopics(unit, mode);
      assert.equal(questions.length, 5);
      assert.equal(topics.length, Math.min(3, TOPICS_BY_UNIT[unit].length));
      assert.equal(new Set(questions.map(questionKey)).size, 5);
      assert.equal(questions.filter(question => question.t === "m").length, 3);
      assert.equal(questions.filter(question => question.t === "f").length, 2);
      const selectedQuestions = questions.map(({ t, i }) => (t === "m" ? questionBank.mc : questionBank.frq)[i]);
      assert.equal(selectedQuestions.filter(question => question.diff === "e").length, 1);
      assert.equal(selectedQuestions.filter(question => question.diff === "m").length, 2);
      assert.equal(selectedQuestions.filter(question => question.diff === "h").length, 2);
      assert.ok(selectedQuestions.every(question => ["e", "m", "h"].includes(question.diff)));
      assert.equal(new Set(selectedQuestions.map(question => question.topic)).size, Math.min(3, TOPICS_BY_UNIT[unit].length));
      assert.deepEqual(
        new Set(selectedQuestions.map(question => question.topic)),
        new Set(topics.map(topic => topic.id)),
      );
    }
  }
});

test("Kinematics subtopics are equally likely in automatic topic groups", () => {
  const questionBank = structuredClone(bank);
  const mcVariants = {};
  const frqVariants = {};
  attachTemplates({ bank: questionBank, mcVariants, frqVariants });
  const kinematicsTopics = TOPICS_BY_UNIT.K;
  const topicGroups = [];
  for (let first = 0; first < kinematicsTopics.length - 2; first++) {
    for (let second = first + 1; second < kinematicsTopics.length - 1; second++) {
      for (let third = second + 1; third < kinematicsTopics.length; third++) {
        topicGroups.push([kinematicsTopics[first], kinematicsTopics[second], kinematicsTopics[third]]);
      }
    }
  }

  assert.equal(topicGroups.length, 10);
  for (const topic of kinematicsTopics) {
    assert.equal(topicGroups.filter(group => group.includes(topic)).length, 6);
  }

  for (const group of topicGroups) {
    const targetIds = group.map(topic => topic.id);
    const shuffle = items => {
      if (items.length === topicGroups.length && Array.isArray(items[0]) && items[0][0]?.id) {
        const index = items.findIndex(candidate => candidate.map(topic => topic.id).join() === targetIds.join());
        return [items[index], ...items.slice(0, index), ...items.slice(index + 1)];
      }
      return items;
    };
    const selector = createQuestionSelector({
      bank: questionBank,
      modeLevels,
      mcVariants,
      frqVariants,
      shuffle,
    });
    const { topics } = selector.pickWithTopics("K", "casual");
    assert.deepEqual(topics.map(topic => topic.id), targetIds);
  }
});

test("each subject and mode has a distinct tiebreaker question", () => {
  const questionBank = structuredClone(bank);
  const mcVariants = {};
  const frqVariants = {};
  attachTemplates({ bank: questionBank, mcVariants, frqVariants });
  const selector = selectorFor(questionBank, mcVariants, frqVariants);
  for (const unit of Object.keys(questionBank.units)) {
    for (const mode of Object.keys(modeLevels)) {
      const questions = selector.pick(unit, mode);
      const tiebreaker = selector.pickTiebreaker(unit, mode, questions);

      assert.ok(tiebreaker, `${unit} in ${mode} mode should have a tiebreaker`);
      assert.equal(tiebreaker.t, "f", `${unit} in ${mode} mode should use a free-response tiebreaker`);
      assert.equal(new Set([...questions, tiebreaker].map(questionKey)).size, 6);
      assert.ok(questions.some(question => question.topic === tiebreaker.topic));
    }
  }
});

test("selected subtopics are prioritized while preserving quiz balance", () => {
  const questionBank = structuredClone(bank);
  const mcVariants = {};
  const frqVariants = {};
  attachTemplates({ bank: questionBank, mcVariants, frqVariants });
  const selector = selectorFor(questionBank, mcVariants, frqVariants);
  const selectedTopicIds = ["K-freefall"];
  const { questions, topics } = selector.pickWithTopics("K", "casual", selectedTopicIds);
  const selectedQuestions = questions.map(({ t, i }) => (t === "m" ? questionBank.mc : questionBank.frq)[i]);

  assert.equal(questions.length, 5);
  assert.equal(questions.filter(question => question.t === "m").length, 3);
  assert.equal(questions.filter(question => question.t === "f").length, 2);
  assert.ok(selectedQuestions.some(question => question.topic === selectedTopicIds[0]));
  assert.deepEqual(topics.map(topic => topic.id), selectedTopicIds);
});

test("scoped quizzes exclude unselected subtopics", () => {
  const questionBank = structuredClone(bank);
  const mcVariants = {};
  const frqVariants = {};
  attachTemplates({ bank: questionBank, mcVariants, frqVariants });
  const selector = selectorFor(questionBank, mcVariants, frqVariants);
  const selectedTopicIds = ["F-forces", "F-systems"];
  const { questions, topics } = selector.pickWithinTopics("F", "casual", selectedTopicIds);

  assert.equal(questions.length, 5);
  assert.ok(questions.every(question => selectedTopicIds.includes(question.topic)));
  assert.deepEqual(topics.map(topic => topic.id), selectedTopicIds);
});

test("scoped quizzes reject topic pools that cannot fill a full match", () => {
  const selector = selectorFor({
    mc: [{ unit: "K", diff: "e", topic: "K-motion" }],
    frq: [{ unit: "K", diff: "h", topic: "K-motion" }],
  });

  assert.throws(
    () => selector.pickWithinTopics("K", "casual", ["K-motion"]),
    InsufficientTopicQuestionsError,
  );
});

test("selected subtopics must belong to the requested subject and be unique", () => {
  const selector = selectorFor(bank);
  assert.throws(() => selector.pickWithTopics("K", "casual", ["F-friction"]), /Unknown subtopic/);
  assert.throws(() => selector.pickWithTopics("K", "casual", ["K-motion", "K-motion"]), /unique/);
});

test("every subject and subtopic combination produces a unique focused quiz", () => {
  const questionBank = structuredClone(bank);
  const mcVariants = {};
  const frqVariants = {};
  attachTemplates({ bank: questionBank, mcVariants, frqVariants });
  const selector = selectorFor(questionBank, mcVariants, frqVariants);

  for (const [unit, subtopics] of Object.entries(TOPICS_BY_UNIT)) {
    for (let mask = 1; mask < 1 << subtopics.length; mask++) {
      const selectedTopicIds = subtopics
        .filter((_, index) => mask & (1 << index))
        .map(topic => topic.id);
      const { questions } = selector.pickWithTopics(unit, "casual", selectedTopicIds);
      assert.equal(questions.length, 5);
      assert.equal(new Set(questions.map(questionKey)).size, 5);
      assert.equal(questions.filter(question => question.t === "m").length, 3);
      assert.equal(questions.filter(question => question.t === "f").length, 2);
      assert.ok(selectedTopicIds.every(topicId => questions.some(question => question.topic === topicId)));
    }
  }
});

test("one dynamic template cannot collapse selected questions into duplicates", () => {
  const syntheticBank = {
    mc: [
      { unit: "K", diff: "e", topic: "K-motion" },
      { unit: "K", diff: "h", topic: "K-motion" },
      { unit: "K", diff: "e", topic: "K-freefall" },
      { unit: "K", diff: "h", topic: "K-relative" },
    ],
    frq: [
      { unit: "K", diff: "e", topic: "K-freefall" },
      { unit: "K", diff: "h", topic: "K-relative" },
      { unit: "K", diff: "h", topic: "K-relative" },
    ],
  };
  const selector = selectorFor(syntheticBank, { 0: true }, { 0: true }, twoTierModeLevels);

  const questions = selector.pick("K", "casual");

  assert.equal(new Set(questions.map(questionKey)).size, 5);
  assert.deepEqual(
    questions.map(questionKey).sort(),
    ["m:0", "m:1", "m:3", "f:0", "f:1"].sort(),
  );
});

test("selection includes static questions when randomized templates are available", () => {
  const syntheticBank = {
    mc: [
      { unit: "K", diff: "e", topic: "K-motion" },
      { unit: "K", diff: "e", topic: "K-freefall" },
      { unit: "K", diff: "h", topic: "K-projectile" },
      { unit: "K", diff: "h", topic: "K-projectile" },
    ],
    frq: [
      { unit: "K", diff: "e", topic: "K-freefall" },
      { unit: "K", diff: "e", topic: "K-motion" },
      { unit: "K", diff: "h", topic: "K-projectile" },
      { unit: "K", diff: "h", topic: "K-relative" },
    ],
  };
  const selector = selectorFor(syntheticBank, { 2: true, 3: true }, { 2: true, 3: true }, twoTierModeLevels);

  const questions = selector.pick("K", "casual");

  assert.deepEqual(questions.map(questionKey).sort(), ["m:2", "m:3", "m:0", "f:2", "f:0"].sort());
});

test("selection ignores legacy AP entries and fills the Hard quota", () => {
  const syntheticBank = {
    mc: [
      { unit: "K", diff: "e", topic: "K-motion" },
      { unit: "K", diff: "e", topic: "K-freefall" },
      { unit: "K", diff: "h", topic: "K-projectile" },
      { unit: "K", diff: "h", topic: "K-relative" },
      { unit: "K", diff: "a", topic: "K-projectile" },
    ],
    frq: [
      { unit: "K", diff: "e", topic: "K-motion" },
      { unit: "K", diff: "h", topic: "K-projectile" },
      { unit: "K", diff: "h", topic: "K-relative" },
      { unit: "K", diff: "a", topic: "K-relative" },
    ],
  };
  const selector = selectorFor(syntheticBank, {}, {}, twoTierModeLevels);

  const questions = selector.pick("K", "ranked");
  const selectedQuestions = questions.map(({ t, i }) => (t === "m" ? syntheticBank.mc : syntheticBank.frq)[i]);
  assert.equal(selectedQuestions.filter(question => question.diff === "e").length, 2);
  assert.equal(selectedQuestions.filter(question => question.diff === "h").length, 3);
  assert.equal(selectedQuestions.some(question => question.diff === "a"), false);
});

test("the active question bank contains only Easy, Medium, and Hard questions", () => {
  const questionBank = structuredClone(bank);
  const mcVariants = {};
  const frqVariants = {};
  attachTemplates({ bank: questionBank, mcVariants, frqVariants });
  assert.equal("a" in questionBank.difficulties, false);
  assert.deepEqual(Object.keys(questionBank.difficulties).sort(), ["e", "h", "m"]);
  for (const question of [...questionBank.mc, ...questionBank.frq]) {
    assert.ok(["e", "m", "h"].includes(question.diff), question.q);
    assert.ok(TOPIC_BY_ID.has(question.topic), `${question.q}: topic is missing or invalid`);
    assert.ok(question.topic.startsWith(`${question.unit}-`), `${question.q}: topic has wrong subject`);
  }
});

test("a larger dynamic Kinematics pool preserves topic and difficulty balance", () => {
  let multipleChoiceShuffle = 0;
  const shuffle = items => {
    if (items[0]?.t !== "m") return items;
    const offset = (multipleChoiceShuffle++ * 2) % items.length;
    return [...items.slice(offset), ...items.slice(0, offset)];
  };
  const mcVariants = { 0: true, 1: true, 2: true, 3: true, 4: true, 5: true };
  const selector = createQuestionSelector({
    bank,
    modeLevels,
    mcVariants,
    frqVariants: {},
    shuffle,
  });

  const questions = selector.pick("K", "casual");
  const selectedQuestions = questions.map(({ t, i }) => (t === "m" ? bank.mc : bank.frq)[i]);

  assert.equal(questions.length, 5);
  assert.equal(new Set(selectedQuestions.map(question => question.topic)).size, 3);
  assert.equal(selectedQuestions.filter(question => question.diff === "e").length, 1);
  assert.equal(selectedQuestions.filter(question => question.diff === "m").length, 2);
  assert.equal(selectedQuestions.filter(question => question.diff === "h").length, 2);
  assert.ok(questions.some(question => question.t === "m" && mcVariants[question.i]));
});
