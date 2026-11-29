"use strict";
// Collects every unit's templates. Adding a new unit file? Require it here
// and (if it is a brand-new unit) add its key to `units`.
module.exports = {
  units: { S: "Electrostatics" },       // units the engine adds to the bank if missing
  list: [
    ...require("./K"), ...require("./F"), ...require("./E"), ...require("./P"), ...require("./R"),
    ...require("./O"), ...require("./C"), ...require("./W"), ...require("./S"),
  ],
};
