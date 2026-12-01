"use strict";
const { createScenarioTemplates } = require("./scenarios");

const BASE_LIST = [
  ...require("./K"), ...require("./F"), ...require("./E"), ...require("./P"),
  ...require("./R"), ...require("./L"), ...require("./O"), ...require("./W"),
];

require("../question-topics").registerTemplateTopics(BASE_LIST);

// Collects all 8 AP Physics 1 unit templates plus one scenario-reworded sibling per base question.
module.exports = {
  units: {},
  baseList: BASE_LIST,
  list: [
    ...BASE_LIST,
    ...createScenarioTemplates(BASE_LIST),
  ],
};
