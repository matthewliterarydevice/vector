function createProjectileRangeVariant(source, randChoice, shuffle) {
  const outcome = randChoice(["A", "B", "equal"]);
  let angleA;
  let angleB;
  let speedA;
  let speedB;

  if (outcome === "equal") {
    angleA = randChoice([20, 30, 40, 50, 60, 70]);
    angleB = 90 - angleA;
    speedA = speedB = randChoice([10, 12, 14, 16, 18]);
  } else {
    angleA = randChoice([20, 30, 40, 50, 60, 70]);
    angleB = randChoice([20, 30, 40, 50, 60, 70]);
    const faster = randChoice([18, 20, 22]);
    const slower = randChoice([10, 12, 14]);
    [speedA, speedB] = outcome === "A" ? [faster, slower] : [slower, faster];
  }

  const range = (speed, angle) => speed ** 2 * Math.sin(2 * angle * Math.PI / 180) / 10;
  const rangeA = range(speedA, angleA);
  const rangeB = range(speedB, angleB);
  const equalRanges = Math.abs(rangeA - rangeB) < 1e-9;
  const answer = equalRanges
    ? "They have equal ranges"
    : rangeA > rangeB
      ? "Projectile A has a longer range"
      : "Projectile B has a longer range";
  const choices = shuffle([
    "Projectile A has a longer range",
    "Projectile B has a longer range",
    "They have equal ranges",
    "There is not enough information to compare",
  ]);

  return {
    ...source,
    q: `Projectile A is launched at ${speedA} m/s at ${angleA}°, while Projectile B is launched at ${speedB} m/s at ${angleB}°. Both launch and land at the same height, and air resistance is negligible (g = 10 m/s²). Which statement about their ranges is correct?`,
    choices,
    answer: choices.indexOf(answer),
    diagram: {
      type: "horizontal-projectile",
      launchSpeed: speedA,
      launchAngle: angleA,
      speedLabel: `A: ${speedA} m/s @ ${angleA}°`,
      topLabel: `B: ${speedB} m/s @ ${angleB}°`,
      rangeLabel: "compare ranges",
      description: `Comparing projectile ranges for Projectile A (${speedA} m/s at ${angleA}°) and Projectile B (${speedB} m/s at ${angleB}°).`,
    },
  };
}

module.exports = { createProjectileRangeVariant };
