// Integer multiplier ranges and tie rounding follow the Wynntils StatType model.
// Nori’s hosted simulator applies a proportional Corkian boost and quantizes
// back to a whole multiplier point. Amp 4–20 extends the boost for simulation.
function fromMultiplier(base, reversed, multiplier) {
  const signedBase = reversed ? -base : base;
  const rounded = Math.round(signedBase * multiplier / 100);
  const nonzero = rounded || Math.sign(signedBase);
  return reversed ? -nonzero : nonzero;
}

export function identificationRange(base, reversed, fixed) {
  const positive = (reversed ? -base : base) >= 0;
  if (fixed || base === 0) return { min: base, max: base, isPositive: positive, isFixed: true };
  const worst = positive ? 30 : 130;
  const best = positive ? 130 : 70;
  const min = fromMultiplier(base, reversed, worst);
  const max = fromMultiplier(base, reversed, best);
  return { min, max, isPositive: positive, isFixed: min === max };
}

export function rollIdentifications(ids, amp, random = Math.random) {
  const rolls = new Map();
  for (const id of ids) {
    if (id.isFixed || id.min === id.max) continue;
    const floor = id.isPositive ? 30 : 70;
    const sample = floor + Math.floor(random() * (131 - floor));
    // The game multiplier is sampled before any rounding of the displayed value.
    const multiplier = id.isPositive ? Math.round((sample * (20 - amp) + 130 * amp) / 20) : sample;
    const value = fromMultiplier(id.base, id.reversed, multiplier);
    const percent = 100 * (value - id.min) / (id.max - id.min);
    rolls.set(id.key, { value, percent, perfect: multiplier === (id.isPositive ? 130 : 70) });
  }
  if (!rolls.size) return null;
  const results = [...rolls.values()];
  return {
    rolls,
    percent: results.reduce((sum, roll) => sum + roll.percent, 0) / results.length,
    perfect: results.every(roll => roll.perfect),
  };
}

export function formatRollPercent(percent) {
  // Stabilize exact decimal boundaries after division/averaging.
  return (Math.floor(percent * 10 + 1e-9) / 10).toFixed(1) + '%';
}

const colorScale = [
  [0, [255, 85, 85]], [40, [255, 170, 0]], [70, [255, 255, 85]],
  [90, [85, 255, 85]], [100, [85, 255, 255]],
];

export function rollColor(percent) {
  const upperIndex = colorScale.findIndex(([position], index) => index > 0 && percent <= position);
  const [start, from] = colorScale[upperIndex - 1];
  const [end, to] = colorScale[upperIndex];
  const fraction = (percent - start) / (end - start);
  return 'rgb(' + from.map((value, i) => Math.trunc(value + (to[i] - value) * fraction)).join(', ') + ')';
}
