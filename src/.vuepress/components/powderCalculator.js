// Independent implementation of weapon powder rules, checked against WynnBuilder
// js/powders.js (2026-12-05). No upstream implementation copied.
export const damageKeys = ['nDam', 'eDam', 'tDam', 'wDam', 'fDam', 'aDam'];
export const attackSpeedMultipliers = { SUPER_SLOW: .51, VERY_SLOW: .83, SLOW: 1.5, NORMAL: 2.05, FAST: 2.5, VERY_FAST: 3.1, SUPER_FAST: 4.3 };
const stats = [
 [[4,5,17],[6,7,21],[7,9,25],[8,9,31],[9,11,38],[11,12,46],[12,14,52]],
 [[1,8,9],[1,12,11],[2,14,13],[2,15,17],[3,17,22],[4,19,28],[5,21,32]],
 [[3,4,13],[5,6,15],[6,8,17],[7,8,21],[8,10,26],[10,13,32],[11,15,38]],
 [[2,5,14],[4,7,16],[5,9,19],[6,9,24],[7,11,30],[9,14,37],[10,16,44]],
 [[2,6,11],[3,9,14],[4,11,17],[5,11,22],[7,12,28],[8,15,35],[9,17,42]],
];
export function parsePowders(text, slots) {
 const normalized = text.toLowerCase();
 if (!/^(?:[etwfa][1-7])*$/.test(normalized)) return { valid: false, message: '未应用：请输入完整的 etwfa + 1–7（例如 e7t7）。' };
 const tokens = normalized.match(/../g) || [];
 if (tokens.length > slots) return { valid: false, message: `未应用：最多 ${slots} 个粉末槽，当前 ${tokens.length} 个。` };
 return { valid: true, tokens, message: '' };
}
export function canPowder(item) {
 return item?.category === 'weapon' && item.tier !== 'Crafted' && Number.isInteger(item.slots) && item.slots > 0 && item.atkSpd in attackSpeedMultipliers;
}
export function calculatePowders(item, tokens) {
 const parsed = parsePowders(tokens.join(''), item.slots);
 if (!canPowder(item) || !parsed.valid) throw new Error('Unsupported weapon or invalid powders');
 const damages = damageKeys.map(k => (item[k] || '0-0').split('-').map(Number));
 const groups = new Map();
 for (const token of parsed.tokens) {
   const element = 'etwfa'.indexOf(token[0]);
   const [min,max,conversion] = stats[element][Number(token[1])-1];
   const group = groups.get(element) || [0,0,0];
   group[0] += min; group[1] += max; group[2] += conversion / 100;
   groups.set(element, group);
 }
 for (const [element, [min,max,ratio]] of groups) {
   for (let end=0; end<2; end++) {
     const converted = Math.min(damages[0][end], damages[0][end]*ratio);
     damages[0][end] -= converted;
     damages[element+1][end] += converted;
     damages[element+1][end] += end ? max : min;
   }
 }
 const dps = damages.reduce((sum, [min,max]) => sum+(min+max)/2, 0)*attackSpeedMultipliers[item.atkSpd];
 return { damages, dps, display: Object.fromEntries(damageKeys.map((key,i) => [key, damages[i].map(Math.round).join('-')])) };
}
