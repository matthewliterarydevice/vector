"use strict";
const { createScenarioTemplates } = require("./scenarios");

const BASE_LIST = [
  ...require("./K"), ...require("./F"), ...require("./E"), ...require("./P"),
  ...require("./R"), ...require("./L"), ...require("./O"), ...require("./W"),
  ...require("./T"), ...require("./Q"), ...require("./X"), ...require("./G"),
  ...require("./I"), ...require("./C"),
];

require("../question-topics").registerTemplateTopics(BASE_LIST);

// Collects all AP Physics 1 & Pre-Calc 12 unit templates plus one scenario-reworded sibling per base question.
module.exports = {
  units: {},
  baseList: BASE_LIST,
  list: [
    ...BASE_LIST,
    ...createScenarioTemplates(BASE_LIST),
  ],
};
