<template>
  <span ref="trigger" :class="{ 'tip-highlight': highlight, 'tip-interactive': highlight && hasContent }"
    :tabindex="hasContent ? 0 : undefined" :aria-describedby="visible ? tooltipId : undefined"
    @pointerenter="hover" @pointermove="hover" @pointerleave="leave"
    @click="toggle" @keydown.enter.prevent="toggle" @keydown.space.prevent="toggle">
    <span ref="slotContent"><slot /></span>
    <Teleport to="body" v-if="visible && hasContent">
      <span :id="tooltipId" ref="popup" role="tooltip" class="tooltip"
        :class="{ 'tooltip-floating': !fixed }" :style="position">
        <slot v-if="$slots.description" name="description" />
        <span v-else v-html="legacyDescription"></span>
      </span>
    </Teleport>
  </span>
</template>

<script setup>
import { computed, nextTick, onMounted, onUpdated, ref, useId, watch } from 'vue';
import tipData from './data/tip.json';

const props = defineProps({
  name: { type: String, default: '' },
  highlight: { type: Boolean, default: true },
  fallback: { type: Boolean, default: true },
});
const slots = defineSlots();
const trigger = ref(null);
const slotContent = ref(null);
const popup = ref(null);
const tooltipId = useId();
const autoName = ref('');
const visible = ref(false);
const fixed = ref(false);
const position = ref({});
const legacyDescription = computed(() => {
  const name = props.name || autoName.value;
  // This legacy branch renders only the site's bundled help entries, including images.
  return (Object.hasOwn(tipData, name) && tipData[name].description) || (props.fallback ? '无描述' : '');
});
const hasContent = computed(() => !!slots.description || !!legacyDescription.value);

function extractSlotText() {
  if (!props.name && !slots.description) autoName.value = slotContent.value?.textContent.trim() || '';
}
onMounted(extractSlotText);
onUpdated(extractSlotText);

function place(x, y, anchorTop = y) {
  if (!popup.value) return;
  const gutter = 8;
  const gap = 10;
  const { width, height } = popup.value.getBoundingClientRect();
  const maxX = document.documentElement.clientWidth - width - gutter;
  const maxY = document.documentElement.clientHeight - height - gutter;
  const left = x + gap <= maxX ? x + gap : x - width - gap;
  const top = y + gap <= maxY ? y + gap : anchorTop - height - gap;
  position.value = {
    left: Math.max(gutter, Math.min(maxX, left)) + 'px',
    top: Math.max(gutter, Math.min(maxY, top)) + 'px',
  };
}

function placeFixed() {
  if (!fixed.value || !trigger.value) return;
  const { left, bottom, top } = trigger.value.getBoundingClientRect();
  place(left, bottom, top);
}

let dismissed = false;
function hover(event) {
  if (event.pointerType === 'touch' || fixed.value || dismissed || !hasContent.value) return;
  const { clientX, clientY } = event;
  visible.value = true;
  if (popup.value) place(clientX, clientY);
  else nextTick(() => {
    if (visible.value && !fixed.value) place(clientX, clientY);
  });
}

function close() {
  visible.value = false;
  fixed.value = false;
}

function leave() {
  dismissed = false;
  if (!fixed.value) close();
}

function toggle() {
  if (!hasContent.value) return;
  if (fixed.value) {
    dismissed = true;
    close();
    return;
  }
  fixed.value = true;
  visible.value = true;
  nextTick(placeFixed);
}

function outside(event) {
  if (!trigger.value?.contains(event.target) && !popup.value?.contains(event.target)) close();
}

function escape(event) {
  if (event.key !== 'Escape') return;
  dismissed = true;
  close();
}

function viewportChanged() {
  if (fixed.value) placeFixed();
  else close();
}

// Attach listeners only while visible and remove them on close/unmount.
watch(visible, (open, _, cleanup) => {
  if (!open) return;
  document.addEventListener('pointerdown', outside, true);
  document.addEventListener('keydown', escape);
  window.addEventListener('scroll', viewportChanged, true);
  window.addEventListener('resize', viewportChanged);
  cleanup(() => {
    document.removeEventListener('pointerdown', outside, true);
    document.removeEventListener('keydown', escape);
    window.removeEventListener('scroll', viewportChanged, true);
    window.removeEventListener('resize', viewportChanged);
  });
});
watch(hasContent, value => { if (!value) close(); });
</script>

<style scoped>
.tooltip {
  position: fixed;
  display: block;
  box-sizing: border-box;
  background: #222;
  color: #BBBBBB;
  padding: 8px;
  border-radius: 5px;
  z-index: 1000;
  width: max-content;
  max-width: min(316px, calc(100vw - 16px));
  max-height: calc(100vh - 16px);
  overflow: auto;
  overflow-wrap: anywhere;
  box-shadow: 0 0 5px #0005;
  font-size: 14px;
  line-height: 1.45;
}
.tooltip-floating { pointer-events: none; }
.tip-interactive { cursor: pointer; }
.tip-highlight { text-decoration: underline; text-decoration-color: #3399ff; text-underline-offset: 2px; }
.tooltip :deep(img) { max-width: 100%; }
</style>
