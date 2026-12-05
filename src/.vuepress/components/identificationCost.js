// Prices in emeralds. The first-price coefficients are the guide's Wiki-checked estimates.
const coefficients = {
  unique: [30n, 5n],
  rare: [80n, 12n],
  legendary: [120n, 42n],
  fabled: [160n, 80n],
  mythic: [900n, 180n],
};

const units = [[262144n, 'STX'], [4096n, 'LE'], [64n, 'EB'], [1n, 'E']];
const displayLimit = 1000000000n * units[0][0];
const amountFormatter = new Intl.NumberFormat('en-US');

export function firstIdentificationCost(tier, level) {
  const key = typeof tier === 'string' ? tier.toLowerCase() : '';
  if (!Object.hasOwn(coefficients, key) || !Number.isSafeInteger(level) || level < 1) return null;
  const [constant, perLevel] = coefficients[key];
  return (constant + perLevel * BigInt(level) + 9n) / 10n;
}

export function identificationCosts(firstPrice, rollCount) {
  const multiplier = 5n ** BigInt(rollCount);
  return { next: firstPrice * multiplier, total: firstPrice * (multiplier - 1n) / 4n };
}

export function formatEmeralds(amount, initial = false) {
  if (amount >= displayLimit) return { text: 'TOO EXPENSIVE！', expensive: true };
  if (initial || amount === 0n) return { text: amountFormatter.format(amount) + 'E', expensive: false };
  const parts = [];
  let remaining = amount;
  for (const [size, unit] of units) {
    const count = remaining / size;
    if (count > 0n) parts.push(amountFormatter.format(count) + unit);
    remaining %= size;
  }
  return { text: parts.join(' '), expensive: false };
}
