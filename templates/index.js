"use strict";
const { createScenarioTemplates } = require("./scenarios");

const BASE_LIST = [
  ...require("./K"), ...require("./F"), ...require("./E"), ...require("./P"), ...require("./R"),
  ...require("./O"), ...require("./C"), ...require("./W"), ...require("./S"),
];

// Collects every unit's templates plus one scenario-reworded sibling per base question.
module.exports = {
  units: { S: "Electrostatics" },       // units the engine adds to the bank if missing
  baseList: BASE_LIST,
  list: [
    ...BASE_LIST,
    ...createScenarioTemplates(BASE_LIST),
  ],
};
