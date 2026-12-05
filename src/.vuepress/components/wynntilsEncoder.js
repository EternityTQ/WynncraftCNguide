import gearNames from './data/wynntilsGearNames.json' with { type: 'json' };

// Independent implementation of Wynntils Encoding Standard v4.
// Wire IDs: https://github.com/Wynntils/Static-Storage/blob/main/Reference/id_keys.json
// The local name index matches items.json identities against Reference/gear.json.
// Keys on the left are from the site's WynnBuilder-format item data.
const statIds = new Map(Object.entries({
  spPct1: 0, spPct2: 1, spPct3: 2, spPct4: 3,
  spRaw1: 37, spRaw2: 38, spRaw3: 39, spRaw4: 40,
  hpBonus: 56, hprRaw: 25, hprPct: 24, mr: 34, ms: 35, ls: 30,
  mdRaw: 58, mdPct: 33, sdRaw: 61, sdPct: 72, poison: 36,
  expd: 17, spd: 81, sprint: 73, sprintReg: 74, jh: 26,
  xpb: 121, // combatExperience
  lb: 31, thorns: 76, ref: 69, healPct: 23, eSteal: 75,
  critDamPct: 119, kb: 27, weakenEnemy: 85, slowEnemy: 70,
  maxMana: 117, // rawMaxMana
  atkTier: 45, mainAttackRange: 118, damPct: 102, defPct: 103,
  eDamPct: 9,  tDamPct: 77, wDamPct: 82, fDamPct: 18,  aDamPct: 4,  rDamPct: 13,
  eDefPct: 10, tDefPct: 78, wDefPct: 83, fDefPct: 19,  aDefPct: 5,  rDefPct: 14, // elementalDefence
  eSdRaw: 49,  tSdRaw: 65,  wSdRaw: 68,  fSdRaw: 55,   aSdRaw: 44,  rSdRaw: 52,
  eSdPct: 12,  tSdPct: 80,  wSdPct: 84,  fSdPct: 20,   aSdPct: 7,   rSdPct: 16,
  eMdRaw: 88,  tMdRaw: 64,  wMdRaw: 67,  fMdRaw: 54,   aMdRaw: 43,  rMdRaw: 51,
  eMdPct: 11,  tMdPct: 79,  wMdPct: 123, fMdPct: 106,  aMdPct: 6,
  eDamRaw: 48, tDamRaw: 63, wDamRaw: 66, fDamRaw: 53,  aDamRaw: 42, rDamRaw: 50,
}));

// These fields exist in items.json but the simulator has no result for them.
const unmodeledStats = ['nDamPct', 'nDamRaw', 'nSdPct', 'nSdRaw', 'nMdPct', 'nMdRaw', 'rMdPct', 'damRaw'];
const gearCategories = new Set(['weapon', 'armor', 'accessory']);
const powderElements = 'etwfa';
const weaponSpecialIds = new Map([
  ['earth', 1], ['thunder', 3], ['water', 5], ['fire', 7], ['air', 9],
]);

function getGearName(item) {
  if (!gearCategories.has(item.category) || !item.tier || item.tier === 'Crafted') {
    throw new Error('Wynntils 分享暂不支持这种物品。');
  }
  const entry = Object.hasOwn(gearNames, item.name) && gearNames[item.name];
  if (!entry || item.lvl !== entry[1] || item.type !== entry[2]) {
    throw new Error('无法在 Wynntils 装备数据中确认物品名称：' + item.name);
  }
  const [name] = entry;
  if (!/^[a-zA-Z0-9'.,!? -]{1,50}$/.test(name) || name.trim() !== name || name.includes('  ')) {
    throw new Error('Wynntils 无法识别此装备名称：' + name);
  }
  return name;
}

export function encodeSignedVarInt(value) {
  if (!Number.isInteger(value) || value < -0x80000000 || value > 0x7fffffff) {
    throw new Error('鉴定数值超出 Wynntils 的 32 位整数范围。');
  }
  let zigzag = value < 0 ? -2 * value - 1 : 2 * value;
  const bytes = [];
  while (zigzag >= 128) {
    bytes.push((zigzag % 128) + 128);
    zigzag = Math.floor(zigzag / 128);
  }
  bytes.push(zigzag);
  return bytes;
}

export function bytesToWynntilsChat(bytes) {
  let chat = '';
  for (let i = 0; i < bytes.length; i += 2) {
    const high = bytes[i];
    if (i + 1 === bytes.length) {
      chat += String.fromCodePoint(0x1000ee + high * 256);
      break;
    }
    const pair = high * 256 + bytes[i + 1];
    chat += String.fromCodePoint(pair >= 0xfffe ? 0x100000 + pair - 0xfffe : 0xf0000 + pair);
  }
  if (chat.length > 256) throw new Error('分享字符串超过 Minecraft 聊天的 256 字符单元上限。');
  return chat;
}

function packPowders(powders) {
  const bytes = [];
  let pending = 0;
  let bits = 0;
  for (const token of powders) {
    if (!/^[etwfa][1-7]$/.test(token)) throw new Error('粉末编码无效：' + token);
    const powder = powderElements.indexOf(token[0]) * 7 + Number(token[1]);
    pending = (pending << 6) | powder;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push(pending >> bits);
      pending &= (1 << bits) - 1;
    }
  }
  if (bits) bytes.push(pending << (8 - bits));
  return bytes;
}

export function encodeWynntilsGear({ item, identifications, rolls, rollCount, powders, powderSpecial }) {
  const name = getGearName(item);
  if (!Number.isInteger(rollCount) || rollCount < 1 || rollCount > 255) {
    throw new Error('Wynntils 分享只能记录第 1–255 次鉴定。');
  }

  for (const key of unmodeledStats) {
    const stat = item[key];
    const base = typeof stat === 'object' ? stat?.raw : stat;
    if (base && !(stat?.static ?? item.fixID)) {
      throw new Error('此装备有模拟器尚未支持的随机词条：' + key);
    }
  }

  const bytes = [0x00, 0x03, 0x01, 0x00, 0x02, ...Array.from(name, c => c.charCodeAt(0)), 0x00];
  const entries = [];
  const seen = new Set();
  for (const stat of identifications) {
    const id = statIds.get(stat.key);
    if (id === undefined) throw new Error('Wynntils 未知词条：' + stat.key);
    if (stat.isFixed || stat.base === 0) continue;
    if (seen.has(id)) throw new Error('Wynntils 词条重复：' + stat.key);
    seen.add(id);

    const roll = rolls.get(stat.key);
    if (!roll && stat.min !== stat.max) throw new Error('缺少鉴定结果：' + stat.key);
    // A rounded-to-one-value random stat has no sampled internal roll in the simulator.
    const value = roll?.value ?? stat.min;
    const spellCost = id <= 3 || (id >= 37 && id <= 40);
    entries.push(id, ...encodeSignedVarInt(spellCost ? -value : value), 0xff, roll?.perfect === true ? 1 : 0);
  }
  if (seen.size > 255) throw new Error('鉴定词条数量超过 Wynntils 上限。');
  if (seen.size) bytes.push(0x03, seen.size, 0x00, ...entries);

  const slots = item.slots ?? 0;
  if (!Number.isInteger(slots) || slots < 0 || slots > 255 || powders.length > slots) {
    throw new Error('粉末槽数量无效。');
  }
  if (slots) {
    bytes.push(0x04, slots, powders.length, ...packPowders(powders));
    if (powderSpecial) {
      const id = weaponSpecialIds.get(powderSpecial.color);
      const { tier } = powderSpecial;
      if (!id || item.category !== 'weapon' || !Number.isInteger(tier) || tier < 1 || tier > 7) {
        throw new Error('Wynntils 无法编码当前粉末技能。');
      }
      bytes.push(id, tier);
    } else {
      bytes.push(0);
    }
  }

  // Wynntils uses the displayed banner number as-is and hides it below 2.
  if (rollCount > 1) bytes.push(0x05, rollCount);
  bytes.push(0xff);
  return bytesToWynntilsChat(bytes);
}
