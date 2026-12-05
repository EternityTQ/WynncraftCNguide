import { parsePowders } from './powderCalculator.js';

// Fruma weapon skill values: https://wynncraft.wiki.gg/wiki/Powders
const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const skills = {
  e: ['earth', 'Quake', '地震', i => '使半径 ' + (4.5 + .5 * i) + ' 格内的敌人短暂眩晕，并造成 [earth]' + (240 + 40 * i) + '% 主攻击伤害。'],
  t: ['thunder', 'Chain Lightning', '链式闪电', i => '造成 [thunder]' + (200 + 25 * i) + '% 主攻击伤害，每次弹射可触及 14 格内的下一个敌人，最多弹射 ' + (5 + i) + ' 次。'],
  w: ['water', 'Curse', '诅咒', i => '诅咒 8 格内的敌人 4 秒，使其受到的伤害增加 [water]' + (10 + 2.5 * i) + '%。'],
  f: ['fire', 'Courage', '鼓舞', i => '对 5 格内的敌人造成 [fire]' + (110 + 15 * i) + '% 主攻击伤害。自身及附近友方伤害增加 [fire]' + (10 + 2.5 * i) + '%，持续 4 秒。'],
  a: ['air', 'Wind Prison', '风牢', i => '禁锢附近敌人最多 5 秒，使其下一次受到的伤害增加 [air]' + (100 + 25 * i) + '%。免控敌人仍会受到增伤。'],
};

export function weaponPowderSpecial(tokens) {
  const byElement = new Map();
  let selected;
  for (const [element, digit] of tokens) {
    const tier = Number(digit);
    if (tier < 4) continue;
    if (!byElement.has(element)) byElement.set(element, []);
    const tiers = byElement.get(element);
    tiers.push(tier);
    // User-confirmed Fruma result: e7t7t7e7 triggers Chain Lightning.
    if (!selected && tiers.length === 2) selected = element;
  }
  if (!selected) return null;
  // Use WynnBuilder's strongest-pair ranking within the selected element.
  // Live behavior with three or more qualifying powders is unconfirmed.
  const [first, second] = byElement.get(selected).sort((a, b) => b - a);
  const index = first + second - 8;
  const [color, name, title, describe] = skills[selected];
  return { color, tier: index + 1, name: name + ' ' + roman[index], title: title + ' ' + roman[index], description: describe(index) };
}

const minimumLevels = [1, 5, 15, 25, 40, 55, 70];

export function parseWeaponPowders(text, item) {
  const parsed = parsePowders(text, item.slots);
  if (!parsed.valid || !item.lvl) return parsed;
  const invalid = parsed.tokens.find(token => item.lvl < minimumLevels[Number(token[1]) - 1]);
  if (!invalid) return parsed;
  return { valid: false, message: '未应用：' + invalid + ' 需要物品等级 ' + minimumLevels[Number(invalid[1]) - 1] + '。' };
}
