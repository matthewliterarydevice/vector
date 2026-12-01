import assert from "node:assert/strict";
import test from "node:test";
import {
  ALTERNATE_PHYSICS_NOTATION,
  formatPhysicsNotation,
} from "../public/physics-notation.mjs";

test("alternate notation changes initial velocity and horizontal displacement symbols", () => {
  assert.equal(
    formatPhysicsNotation("v₀x = v₀ cos θ; Δx = v₀t + ½at²", ALTERNATE_PHYSICS_NOTATION),
    "vᵢx = vᵢ cos θ; d = vᵢt + ½at²",
  );
  assert.equal(formatPhysicsNotation("v_0 = 5 m/s, Δx = 10 m", ALTERNATE_PHYSICS_NOTATION), "v_i = 5 m/s, d = 10 m");
  assert.equal(formatPhysicsNotation("V₀ = 4 m/s", ALTERNATE_PHYSICS_NOTATION), "Vᵢ = 4 m/s");
});

test("simplified notation distinguishes final velocity in kinematics equations", () => {
  assert.equal(
    formatPhysicsNotation(
      "v = v₀ + at; v² = v₀² + 2aΔx; Δx = ½(v₀ + v)t",
      ALTERNATE_PHYSICS_NOTATION,
    ),
    "v_f = vᵢ + at; v_f² = vᵢ² + 2ad; d = ½(vᵢ + v_f)t",
  );
  assert.equal(
    formatPhysicsNotation("v = √(v_x² + v_y²)", ALTERNATE_PHYSICS_NOTATION),
    "v = √(v_x² + v_y²)",
  );
});

test("standard notation leaves strings unchanged", () => {
  const prompt = "Given v₀ = 4 m/s and Δx = 12 m.";
  assert.equal(formatPhysicsNotation(prompt), prompt);
  assert.equal(formatPhysicsNotation(prompt, "unknown"), prompt);
});
