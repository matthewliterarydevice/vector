"use strict";

function createCollisionTimeVariant(randChoice, makeMC) {
  const speed = randChoice([12, 15, 18, 20]);
  const time = randChoice([0.5, 1, 1.5, 2]);
  const height = speed * time;
  const gravity = 10;

  return makeMC(
    1,
    `Ball A is dropped from rest from a height of ${height} m as Ball B is thrown upward from the ground at ${speed} m/s. They collide in midair. How long after launch do they collide? (g = ${gravity} m/s²)`,
    height / speed,
    [height / (2 * speed), 2 * height / speed, Math.sqrt(2 * height / gravity)],
    "s",
  );
}

function createTopAccelerationVariant(randInt, randChoice, makeMC) {
  const initialSpeed = randInt(8, 20);
  const gravity = randChoice([9.8, 10]);

  return makeMC(
    25,
    `A ball is thrown straight up at ${initialSpeed} m/s. At the top of its path, what is its acceleration? Take upward as positive and use g = ${gravity} m/s².`,
    -gravity,
    [0, gravity, -gravity / 2],
    "m/s²",
  );
}

function createFreeFallComparisonVariant(randInt, randChoice, makeChoiceMC) {
  const massA = randInt(1, 10);
  const drawnMassB = randInt(1, 10);
  const massB = drawnMassB === massA ? (massA === 10 ? 9 : massA + 1) : drawnMassB;
  const heightA = randChoice([10, 20, 30, 40, 50]);
  const heightB = randChoice([10, 20, 30, 40, 50]);
  const outcomes = [
    "Object A lands first",
    "Object B lands first",
    "They land at the same time",
    "Mass determines which lands first",
  ];
  const correct = heightA === heightB
    ? outcomes[2]
    : heightA < heightB
      ? outcomes[0]
      : outcomes[1];

  return makeChoiceMC(
    46,
    `Object A (${massA} kg) is dropped from rest from ${heightA} m, while Object B (${massB} kg) is dropped from rest from ${heightB} m. Ignoring air resistance, which reaches the ground first?`,
    correct,
    outcomes.filter(outcome => outcome !== correct),
  );
}

module.exports = {
  createCollisionTimeVariant,
  createTopAccelerationVariant,
  createFreeFallComparisonVariant,
};
