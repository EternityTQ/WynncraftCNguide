<template>
  <span class="mythic-rank-panel">
    <a
      v-for="entry in entries"
      :key="entry.key"
      class="mythic-rank-card"
      :href="entry.href"
      @pointerenter="handleEnter(entry.name, $event)"
      @pointerleave="handleLeave"
      @click="handleLeave"
    >
      <span class="rank-icon-wrap">
        <img
          v-if="entry.icon"
          :src="entry.icon"
          :alt="entry.name"
          class="rank-weapon-icon"
          loading="lazy"
        />
      </span>
      <span class="rank-weapon-name">{{ entry.name }}</span>
      <span class="rank-lamps">
        <span
          v-for="(lamp, idx) in LAMPS"
          :key="lamp.icon"
          class="rank-lamp"
          :class="{ 'is-on': entry.flags[idx] }"
          :title="`${lamp.label}：${entry.flags[idx] ? '适用' : '不适用'}`"
        >
          <VPIcon :icon="lamp.icon" />
        </span>
      </span>
    </a>

    <ClientOnly>
      <Teleport to="body">
        <Transition name="rank-tooltip-fade">
          <div
            v-if="hoveredName"
            ref="popupRef"
            class="mythic-rank-tooltip"
            :style="tooltipStyle"
          >
            <MythicItem :name="hoveredName" mode="preview" />
          </div>
        </Transition>
      </Teleport>
    </ClientOnly>
  </span>
</template>

<script setup>
import { computed, nextTick, ref, useSlots, watch } from 'vue';
import mythicIconsJson from './data/mythic-icons.json';
import MythicItem from './MythicItem.vue';

const props = defineProps({
  items: {
    type: String,
    default: '',
  },
});

const slots = useSlots();

const LAMPS = [
  { icon: 'skull', label: 'Raid' },
  { icon: 'wheelchair-move', label: 'Lootrun (LR)' },
  { icon: 'earth-americas', label: 'World Event (WE)' },
  { icon: 'sun', label: '其他日常' },
];

const iconMap = new Map(
  Object.entries(mythicIconsJson).map(([name, icon]) => [name.toLowerCase(), { name, icon }])
);

function extractVNodeText(vnodes) {
  if (!vnodes) return '';
  let text = '';
  for (const node of vnodes) {
    if (!node) continue;
    if (typeof node === 'string') {
      text += node;
    } else if (typeof node.children === 'string') {
      text += node.children;
    } else if (Array.isArray(node.children)) {
      text += extractVNodeText(node.children);
    }
  }
  return text;
}

function parseRankText(text) {
  const source = String(text || '').trim();
  if (!source) return [];

  const tokens = [];
  const quoteRegex = /["'“”‘’]([^"'“”‘’]+)["'“”‘’]/g;
  let match;
  while ((match = quoteRegex.exec(source)) !== null) {
    const token = match[1].trim();
    if (token) tokens.push(token);
  }

  if (tokens.length === 0) {
    for (const part of source.split(/[\s,]+/)) {
      const token = part.trim();
      if (token) tokens.push(token);
    }
  }

  return tokens
    .map((token, index) => {
      const parsed = token.match(/^(.*?)\s*([01]{4})$/);
      const rawName = (parsed ? parsed[1] : token).trim();
      const bits = parsed ? parsed[2] : '0000';
      if (!rawName) return null;

      const masterworkMatch = rawName.match(/^Masterwork\s+(.+)$/i);
      const baseLookupKey = (masterworkMatch ? masterworkMatch[1] : rawName).toLowerCase();
      const found = iconMap.get(baseLookupKey);
      const displayName = masterworkMatch
        ? `Masterwork ${found ? found.name : masterworkMatch[1]}`
        : found
          ? found.name
          : rawName;
      const icon = found ? found.icon : '';
      const href =
        '#' +
        displayName
          .toLowerCase()
          .replace(/[^a-z0-9\s-]/g, '')
          .replace(/\s+/g, '-');

      return {
        key: `${displayName}-${index}`,
        name: displayName,
        icon,
        flags: [bits[0] === '1', bits[1] === '1', bits[2] === '1', bits[3] === '1'],
        href,
      };
    })
    .filter(Boolean);
}

const rawText = computed(() => props.items || extractVNodeText(slots.default?.()));
const entries = computed(() => parseRankText(rawText.value));

const hoveredName = ref('');
const anchorEl = ref(null);
const popupRef = ref(null);
const tooltipStyle = ref({});
let hoverSeq = 0;

function placeTooltip() {
  if (!anchorEl.value || !popupRef.value) return;
  const rect = anchorEl.value.getBoundingClientRect();
  const popupRect = popupRef.value.getBoundingClientRect();
  const w = popupRect.width;
  const h = popupRect.height;
  const vw = document.documentElement.clientWidth;
  const vh = document.documentElement.clientHeight;
  const gutter = 8;
  const gap = 10;

  const maxLeft = Math.max(gutter, vw - w - gutter);
  const maxTop = Math.max(gutter, vh - h - gutter);
  const centeredLeft = Math.max(gutter, Math.min(maxLeft, rect.left + rect.width / 2 - w / 2));
  const centeredTop = Math.max(gutter, Math.min(maxTop, rect.top + rect.height / 2 - h / 2));

  let left = centeredLeft;
  let top = gutter;

  if (rect.top - h - gap >= gutter) {
    top = rect.top - h - gap;
  } else if (rect.bottom + gap + h <= vh - gutter) {
    top = rect.bottom + gap;
  } else if (rect.right + gap + w <= vw - gutter) {
    left = rect.right + gap;
    top = centeredTop;
  } else if (rect.left - gap - w >= gutter) {
    left = rect.left - gap - w;
    top = centeredTop;
  } else {
    top = gutter;
  }

  tooltipStyle.value = {
    left: `${left}px`,
    top: `${top}px`,
  };
}

function handleEnter(name, event) {
  if (event.pointerType === 'touch') return;
  const seq = ++hoverSeq;
  anchorEl.value = event.currentTarget;
  hoveredName.value = name;
  nextTick(() => {
    if (seq !== hoverSeq || hoveredName.value !== name) return;
    placeTooltip();
  });
}

function handleLeave() {
  hoverSeq++;
  hoveredName.value = '';
  anchorEl.value = null;
}

watch(hoveredName, (name, _, onCleanup) => {
  if (!name) return;
  window.addEventListener('scroll', handleLeave, true);
  window.addEventListener('resize', handleLeave);
  onCleanup(() => {
    window.removeEventListener('scroll', handleLeave, true);
    window.removeEventListener('resize', handleLeave);
  });
});
</script>

<style scoped>
.mythic-rank-panel {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(132px, 1fr));
  gap: 10px;
  padding: 12px;
  margin: 12px 0 16px;
  background-color: #1a1a1a;
  border: 2px solid #9400D3;
  font-family: minecraft, icons, mojangles, unifont, unifontEmoji, sans-serif;
  box-sizing: border-box;
}

.mythic-rank-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 10px 6px 8px;
  background-color: #222024;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 4px;
  text-decoration: none !important;
  box-sizing: border-box;
  transition: border-color 0.15s ease, background-color 0.15s ease, transform 0.15s ease;
}

.mythic-rank-card:hover,
.mythic-rank-card:focus-visible {
  background-color: #2a242e;
  border-color: rgba(164, 57, 192, 0.78);
  transform: translateY(-2px);
  outline: none;
}

.rank-icon-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
}

.rank-weapon-icon {
  width: 48px;
  height: 48px;
  object-fit: contain;
  display: block;
}

.rank-weapon-name {
  color: rgb(164, 57, 192);
  font-size: 14px;
  line-height: 1.25;
  text-align: center;
  max-width: 100%;
  overflow-wrap: anywhere;
}

.rank-lamps {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  margin-top: 2px;
}

.rank-lamp {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  line-height: 1;
  color: #f6f1e7;
  opacity: 0.16;
  transition: opacity 0.15s ease;
}

.rank-lamp.is-on {
  opacity: 1;
  filter: drop-shadow(0 0 3px rgba(246, 241, 231, 0.45));
}

.rank-lamp :deep(.vp-icon) {
  color: currentColor;
  font-size: inherit;
  vertical-align: middle;
}
</style>

<style>
.mythic-rank-tooltip {
  position: fixed;
  z-index: 999999;
  pointer-events: none;
  max-height: calc(100vh - 16px);
  overflow: hidden;
}

.rank-tooltip-fade-enter-active,
.rank-tooltip-fade-leave-active {
  transition: opacity 0.12s ease-out;
}

.rank-tooltip-fade-enter-from,
.rank-tooltip-fade-leave-to {
  opacity: 0;
}
</style>
