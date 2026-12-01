export const PHYSICS_NOTATION_KEY = "vector_physics_notation";
export const STANDARD_PHYSICS_NOTATION = "standard";
export const ALTERNATE_PHYSICS_NOTATION = "alternate";

export function formatPhysicsNotation(text, notation = STANDARD_PHYSICS_NOTATION) {
  if (typeof text !== "string" || notation !== ALTERNATE_PHYSICS_NOTATION) return text;
  return text
    .replace(/[vV]₀/g, symbol => `${symbol[0]}ᵢ`)
    .replace(/\b([vV])_0\b/g, "$1_i")
    .replace(/\bv(?=\s*=\s*vᵢ)/g, "v_f")
    .replace(/\bv(?=²\s*=\s*vᵢ²)/g, "v_f")
    .replace(/(\+\s*)v(?=\)t\b)/g, "$1v_f")
    .replace(/Δx/g, "d");
}
