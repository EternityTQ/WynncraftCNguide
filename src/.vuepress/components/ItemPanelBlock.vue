<template>
  <div class="item-window" :class="{ 'interactive-panel': interactive }">
    <RollControl v-if="canRoll" v-model="amp" :can-reset="!!rollResult" @roll="roll" @reset="resetRoll">
      <button type="button" class="share-button" aria-label="Copy Wynntils Item" :disabled="!rollResult"
        title="Copy Wynntils Item · 模拟装备，分享时请注明" @click="copyWynntilsItem">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true">
          <rect x="6" y="5" width="8" height="9" rx="1" />
          <path d="M10 3V2H2v9h2" />
        </svg>
      </button>
    </RollControl>
    <div v-if="rollResult && shareMessage" class="share-feedback">
      <div role="status">{{ shareMessage }}</div>
      <textarea v-if="shareFallback" rows="2" readonly :value="shareFallback"
        aria-label="Wynntils 分享字符串，选中后可手动复制" @focus="$event.target.select()" />
    </div>
    <span v-if="icon && item.icon?.format === 'skin' && icon.endsWith('.png')"
      class="item-icon skin-head" role="img" :aria-label="item.name">
      <img :src="icon" alt="" loading="lazy">
      <img :src="icon" alt="" loading="lazy">
    </span>
    <img v-else-if="icon" :src="icon" :alt="item.name" class="item-icon" loading="lazy">
    
    <div class="item-details">
      <p class="item-header">
        <span class="name" :class="item.tier?.toLowerCase()">{{ item.displayName || item.name }}</span> <component
          :is="rollResult.perfect ? RainbowText : 'span'" v-if="rollResult" class="overall-roll"
          :style="rollResult.perfect ? undefined : { color: rollColor(rollResult.percent) }"
        >[{{ formatRollPercent(rollResult.percent) }}]</component><br>
        <span v-if="item.atkSpd" class="item-attribute">{{ formatEnum(item.atkSpd) }} Attack Speed</span>
      </p>

      <p class="damage">
        <span v-if="item.hp" class="health">❤ Health: {{ item.hp > 0 ? '+' : '' }}{{ item.hp }}</span><br v-if="item.hp">
        
        <span v-if="isNonZeroDamage(displayItem.nDam)" class="neutral-damage">✤ Neutral Damage: {{ displayItem.nDam }}<br></span>
        <span v-if="isNonZeroDamage(displayItem.eDam)"><span><span class="earth">❋ Earth</span> <span class="gray">Damage: {{ displayItem.eDam }}</span></span><br></span>
        <span v-if="isNonZeroDamage(displayItem.tDam)"><span><span class="thunder">✦ Thunder</span> <span class="gray">Damage: {{ displayItem.tDam }}</span></span><br></span>
        <span v-if="isNonZeroDamage(displayItem.wDam)"><span><span class="water">❉ Water</span> <span class="gray">Damage: {{ displayItem.wDam }}</span></span><br></span>
        <span v-if="isNonZeroDamage(displayItem.fDam)"><span><span class="fire">✹ Fire</span> <span class="gray">Damage: {{ displayItem.fDam }}</span></span><br></span>
        <span v-if="isNonZeroDamage(displayItem.aDam)"><span><span class="air">❋ Air</span> <span class="gray">Damage: {{ displayItem.aDam }}</span></span><br></span>
        
        <span v-if="displayItem.averageDps">
          <span style="visibility: hidden;">✤ </span><span class="average-dps">Average DPS:</span> <span class="gray">{{ displayItem.averageDps }}</span><br>
        </span>
        
        <span v-if="item.eDef"><span><span class="earth">❋ Earth</span> <span class="gray">Defence: {{ item.eDef }}</span></span><br></span>
        <span v-if="item.tDef"><span><span class="thunder">✦ Thunder</span> <span class="gray">Defence: {{ item.tDef }}</span></span><br></span>
        <span v-if="item.wDef"><span><span class="water">❉ Water</span> <span class="gray">Defence: {{ item.wDef }}</span></span><br></span>
        <span v-if="item.fDef"><span><span class="fire">✹ Fire</span> <span class="gray">Defence: {{ item.fDef }}</span></span><br></span>
        <span v-if="item.aDef"><span><span class="air">❋ Air</span> <span class="gray">Defence: {{ item.aDef }}</span></span><br></span>
      </p>

      <p class="requirements" v-if="item.classReq || item.lvl || item.strReq || item.dexReq || item.intReq || item.defReq || item.agiReq">
        <template v-if="item.classReq">Class Req: {{ capitalize(item.classReq) }}<br></template>
        <template v-if="item.lvl">Combat Lv. Min: {{ item.lvl }}<br></template>
        <template v-if="item.strReq">Strength Min: {{ item.strReq }}<br></template>
        <template v-if="item.dexReq">Dexterity Min: {{ item.dexReq }}<br></template>
        <template v-if="item.intReq">Intelligence Min: {{ item.intReq }}<br></template>
        <template v-if="item.defReq">Defence Min: {{ item.defReq }}<br></template>
        <template v-if="item.agiReq">Agility Min: {{ item.agiReq }}<br></template>
      </p>

      <p class="attribute-bonus" v-if="item.str || item.dex || item.int || item.def || item.agi">
        <template v-for="(label, key) in pointNames" :key="key">
          <template v-if="item[key]">
            <SkillPointEye v-if="item.category === 'weapon'" />
            <span :class="item[key] > 0 ? 'bonus-positive' : 'bonus-negative'">{{ signed(item[key]) }}</span> {{ label }}<br>
          </template>
        </template>
      </p>

      <p class="bonuses" v-if="identifications.length > 0 || majorIds.length > 0">
        <template v-if="interactive">
          <span v-for="id in displayIds" :key="id.key" class="identification-row">
            <component :is="id.tip ? Tip : 'span'" :name="id.tip" :highlight="false" :fallback="false">
              <span :class="id.isPositive ? 'bonus-positive' : 'bonus-negative'">
                <template v-if="id.rolled">{{ signed(id.rolled.value) }}</template>
                <template v-else>
                  {{ signed(id.min) }}<template v-if="!id.isFixed">
                    <span :class="id.isPositive ? 'bonus-to' : 'bonus-to-negative'"> to </span>{{ signed(id.max) }}
                  </template>
                </template>{{ id.suffix }}
              </span> {{ id.name }}
            </component>
            <component :is="id.rolled.perfect ? RainbowText : 'span'" v-if="id.rolled" class="roll-percent"
              :style="id.rolled.perfect ? undefined : { color: rollColor(id.rolled.percent) }"
            >[{{ formatRollPercent(id.rolled.percent) }}]</component>
          </span>
        </template>
        <template v-else v-for="(id, index) in identifications" :key="index">
          <span v-if="id.isFixed" :class="id.isPositive ? 'bonus-positive' : 'bonus-negative'">
            {{ id.min > 0 ? '+' : '' }}{{ id.min }}{{ id.suffix }}
          </span>
          <span v-else :class="id.isPositive ? 'bonus-positive' : 'bonus-negative'">
            {{ id.min > 0 ? '+' : '' }}{{ id.min }} <span :class="id.isPositive ? 'bonus-to' : 'bonus-to-negative'">to</span> {{ id.max > 0 ? '+' : '' }}{{ id.max }}{{ id.suffix }}
          </span>
          {{ id.name }}<br>
        </template>

        <template v-if="interactive">
          <template v-for="mid in translatedMajors" :key="mid.key">
            <component :is="mid.translation ? Tip : 'span'" :highlight="false">
              <span class="major-id-name">+{{ mid.name }}: </span>
              <span class="major-id-desc"><LoreText :text="mid.description" /></span>
              <template v-if="mid.translation" #description>
                <span class="major-id-name">+{{ mid.name }}: </span>
                <span class="major-id-desc translated-lore"><LoreText :text="mid.translation" /></span>
              </template>
            </component><br>
          </template>
        </template>
        <template v-else v-for="(mid, index) in majorIds" :key="'major-'+index">
          <span class="major-id-name">+{{ mid.name }}: </span> 
          <span class="major-id-desc" v-html="formatMajorIdDesc(mid.description)"></span><br>
        </template>
      </p>

      <p class="powder-rarity">
        <template v-if="item.slots">[<PowderInput v-if="powderEnabled" :key="item.id ?? item.name" v-model="powderText" :slots="item.slots" :error="powderError" /><template v-else>{{ item.slots }}</template>] Powder slots<br></template>
        <template v-if="powderSpecial">
          <Tip :highlight="false" :key="powderSpecial.name">
            <span :class="powderSpecial.color">{{ powderSpecial.name }}</span>
            <template #description>
              <span class="powder-special-title" :class="powderSpecial.color">{{ powderSpecial.title }}</span><br>
              <LoreText :text="powderSpecial.description" />
            </template>
          </Tip><br>
        </template>
        <span class="rarity" :class="item.tier?.toLowerCase()">{{ item.tier }} Item<template v-if="rollCount"> [{{ rollCount }}]</template></span>
        <template v-if="pricing">
          <br>Identification Cost: <span :class="pricing.next.expensive ? 'bonus-negative' : 'bonus-positive'">{{ pricing.next.text }}</span>
          <template v-if="pricing.total">
            <br>Total Spent: <span :class="pricing.total.expensive ? 'bonus-negative' : 'bonus-positive'">{{ pricing.total.text }}</span>
          </template>
        </template>
      </p>

      <div v-if="item.restrict === 'untradable' || item.dropInfo" class="item-footer-extra">
        <div v-if="item.restrict === 'untradable'" class="untradable-text">
          Untradable Item / 不可交易物品
        </div>
        <div v-if="item.dropInfo" class="drop-info-text">
          {{ item.dropInfo.type }}: {{ item.dropInfo.name }} 
          <template v-if="item.dropInfo.coordinates && item.dropInfo.coordinates.length">
            ({{ item.dropInfo.coordinates.join(',') }})
          </template>
        </div>
      </div>
      
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import PowderInput from './PowderInput.vue';
import { canPowder, parsePowders, calculatePowders } from './powderCalculator.js';
import RollControl from './RollControl.vue';
import Tip from './Tip.vue';
import LoreText from './LoreText.vue';
import RainbowText from './rb.vue';
import tipData from './data/tip.json';
import majorTranslations from './majorIdTranslations.js';
import { identificationRange, rollIdentifications, formatRollPercent, rollColor } from './identificationCalculator.js';
import { firstIdentificationCost, identificationCosts, formatEmeralds } from './identificationCost.js';
import { parseWeaponPowders, weaponPowderSpecial } from './powderSpecial.js';
import { encodeWynntilsGear } from './wynntilsEncoder.js';

const props = defineProps({
  item: Object,
  icon: String,
  identifications: Array,
  majorIds: Array,
  interactive: Boolean,
  interactivePowders: { type: Boolean, default: false }
});

const amp = ref(0);
const rollResult = ref(null);
const rollCount = ref(0);
const identificationTips = { healPct: '治疗效率', atkTier: '攻击速度' };
const displayIds = computed(() => props.interactive ? props.identifications.map(id => ({
  ...id,
  ...identificationRange(id.base, id.reversed, id.isFixed),
  tip: identificationTips[id.key],
  rolled: rollResult.value?.rolls.get(id.key),
})) : []);
const canRoll = computed(() => displayIds.value.some(id => !id.isFixed));
const pricing = computed(() => {
  if (!canRoll.value) return null;
  const first = firstIdentificationCost(props.item.tier, props.item.lvl);
  if (first === null) return null;
  const { next, total } = identificationCosts(first, rollCount.value);
  return {
    next: formatEmeralds(next, rollCount.value === 0),
    total: rollCount.value ? formatEmeralds(total) : null,
  };
});
const pointNames = { str: 'Strength', dex: 'Dexterity', int: 'Intelligence', def: 'Defence', agi: 'Agility' };
const signed = value => (value > 0 ? '+' : '') + value;
const translatedMajors = computed(() => props.majorIds.map(mid => ({
  ...mid,
  translation: tipData[mid.key]?.description || majorTranslations[mid.key],
})));

function roll() {
  const result = rollIdentifications(displayIds.value, amp.value);
  if (!result) return;
  rollResult.value = result;
  rollCount.value++;
}

function resetRoll() {
  rollResult.value = null;
  rollCount.value = 0;
}

watch(() => props.item, () => {
  amp.value = 0;
  resetRoll();
}, { flush: 'sync' });

const powderText = ref('');
const applied = ref([]);
const powderError = ref('');
const powderEnabled = computed(() => props.interactivePowders && canPowder(props.item));
watch([() => props.item, powderEnabled], () => {
  powderText.value = ''; applied.value = []; powderError.value = '';
}, { flush: 'sync' });
watch(powderText, value => {
  const result = props.interactive
    ? parseWeaponPowders(value, props.item)
    : parsePowders(value, props.item.slots);
  powderError.value = result.message;
  if (result.valid) applied.value = result.tokens;
}, { flush: 'sync' });
const powderSpecial = computed(() => props.interactive && powderEnabled.value ? weaponPowderSpecial(applied.value) : null);
const shareMessage = ref('');
const shareFallback = ref('');
let shareAttempt = 0;

watch([rollResult, applied, () => props.interactive], clearShareFeedback, { flush: 'sync' });

function clearShareFeedback() {
  shareMessage.value = '';
  shareFallback.value = '';
  return ++shareAttempt;
}

async function copyWynntilsItem() {
  if (!props.interactive || !rollResult.value) return;
  const attempt = clearShareFeedback();
  const powders = powderEnabled.value ? [...applied.value] : [];
  const powderNote = powders.length
    ? ` · 粉末 ${powders.join(' ')}。在 Wynntils 聊天中点击装备名，翻到第 2 页查看。`
    : powderEnabled.value ? ' · 当前未应用粉末。' : '';
  let chat;
  try {
    chat = encodeWynntilsGear({
      item: props.item,
      identifications: displayIds.value.map((stat, index) => ({
        ...stat,
        // Preserve pre-ID status before display logic collapses any roll range.
        isFixed: props.identifications[index].isFixed,
      })),
      rolls: rollResult.value.rolls,
      rollCount: rollCount.value,
      powders,
      powderSpecial: powderSpecial.value,
    });
  } catch (error) {
    shareMessage.value = error.message;
    return;
  }
  try {
    await navigator.clipboard.writeText(chat);
    if (attempt === shareAttempt) shareMessage.value = 'Copied · 模拟装备，分享时请注明。' + powderNote;
  } catch {
    if (attempt !== shareAttempt) return;
    shareMessage.value = '剪贴板不可用，请手动复制下方字符串。分享时请注明是模拟装备。' + powderNote;
    shareFallback.value = chat;
  }
}

const displayItem = computed(() => {
  if (!powderEnabled.value || !applied.value.length) return props.item;
  const result = calculatePowders(props.item, applied.value);
  // 显示值四舍五入为整数，计算过程保留原始精度。
  return { ...props.item, ...result.display, averageDps: Math.round(result.dps) };
});

// 首字母大写函数
const capitalize = (str) => {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
};

const formatEnum = (str) => {
  if (!str) return '';
  return str.split('_').map(capitalize).join(' ');
};

// 判断是否为有效的、非 0-0 伤害
const isNonZeroDamage = (damStr) => {
  if (!damStr) return false;
  return damStr !== "0-0" && damStr !== "0";
};

// 解析 Major ID 描述内的特殊元素标签 [element]
const elementMapping = {
  neutral: { symbol: '✤', className: 'neutral-damage' },
  earth: { symbol: '❋', className: 'earth' },
  thunder: { symbol: '✦', className: 'thunder' },
  water: { symbol: '❉', className: 'water' },
  fire: { symbol: '✹', className: 'fire' },
  air: { symbol: '❋', className: 'air' }
};

const formatMajorIdDesc = (desc) => {
  if (!desc) return '';
  return desc.replace(/\[(neutral|earth|thunder|water|fire|air)\]([+\-0-9%]*)/gi, (match, elem, val) => {
    const el = elementMapping[elem.toLowerCase()];
    if (!el) return match;
    return `<span class="${el.className}">${el.symbol}${val}</span>`;
  });
};
</script>

<style scoped>
.share-button {
  display: inline-grid;
  place-items: center;
  width: 28px;
  min-height: 28px;
  padding: 0;
  color: #ddd;
  background: #242124;
  border: 1px solid #6d456f;
  cursor: pointer;
}
.share-button:disabled { opacity: .5; cursor: default; }
.share-button:not(:disabled):hover, .share-button:focus-visible { color: #fff; border-color: #c495c8; }
.share-feedback { margin-top: 5px; font-size: 12px; color: #ddd; text-align: right; overflow-wrap: anywhere; }
.share-feedback textarea {
  box-sizing: border-box;
  width: 100%;
  margin-top: 4px;
  color: #fff;
  background: #242124;
  border: 1px solid #6d456f;
  font-size: 16px;
}
/* 基础边框样式 */
.item-window {
  border: 2px solid #9400D3;
  background-color: #1a1a1a;
  color: #fff;
  padding: 12px;
  width: 350px;
  font-family: minecraft, icons, mojangles, unifont, unifontEmoji, sans-serif;
  text-align: left; /* 保证全局居左 */
}
.interactive-panel { box-sizing: border-box; width: 378px; max-width: 100%; }
.identification-row { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
.identification-row > :first-child { min-width: 0; overflow-wrap: anywhere; }
.roll-percent { flex-shrink: 0; white-space: nowrap; text-align: right; }
.powder-special-title.earth { color: #00AA00; }
.powder-special-title.thunder { color: #FFFF00; }
.powder-special-title.water { color: #00FFFF; }
.powder-special-title.fire { color: #FF5555; }
.powder-special-title.air { color: #FFFFFF; }
.translated-lore { white-space: pre-line; }
/* 64×32 和 64×64 皮肤的正脸与帽层分别从 (8,8)、(40,8) 开始 */
.skin-head { position: relative; overflow: hidden; }
.skin-head img {
  position: absolute;
  width: 800%;
  max-width: none;
  height: auto;
  top: -100%;
  left: -100%;
  image-rendering: pixelated;
}
.skin-head img + img { left: -500%; }
.item-icon {
  object-fit: contain;
  image-rendering: pixelated;
  width: 80px;
  height: 80px;
  display: block;
  margin: 0 auto;
}
.item-header { text-align: center; }
.overall-roll { white-space: nowrap; }
.name, .overall-roll { font-size: 20px; }
.item-attribute { font-size: 16px; margin-top: 5px; color: rgb(170, 170, 170); }
.damage, .health { font-size: 14px; }
.gray { color: rgb(170, 170, 170); }
.average-dps { color: rgb(85, 85, 85); }
.requirements, .attribute-bonus, .bonuses, .powder-rarity { font-size: 14px; color: rgb(170, 170, 170); }
.requirements, .bonuses, .powder-rarity { margin-top: 10px; }

.bonus-positive { color: rgb(85, 255, 85); }
.bonus-negative { color: rgb(255, 85, 85); }
.bonus-to { color: rgb(0, 170, 0); }
.bonus-to-negative { color: rgb(170, 0, 0); }

/* 品质类颜色 */
.mythic { color: rgb(164, 57, 192); }
.fabled { color: #FF5555; }
.legendary { color: #55FFFF; }
.set { color: #55FF55; }
.rare { color: #FF55FF; }
.unique { color: #FFFF55; }

/* 元素色彩控制穿透 */
:deep(.health) { color: rgb(170, 0, 0); }
:deep(.neutral-damage) { color: rgb(255, 170, 0); }
:deep(.fire) { color: rgb(255, 85, 85); }
:deep(.water) { color: #00FFFF; }
:deep(.air) { color: #FFFFFF; }
:deep(.thunder) { color: #FFFF00; }
:deep(.earth) { color: rgb(0, 170, 0); }

.major-id-name { color: #55FFFF; }
.major-id-desc { color: #00AAAA; }

/* 【新增】底部附加信息区域样式 */
.item-footer-extra {
  margin-top: 10px;
  font-size: 14px;
}

.untradable-text {
  color: #FF5555;
  margin-bottom: 2px;
}

.drop-info-text {
  color: #FFFFFF;
  font-style: italic;
}
</style>