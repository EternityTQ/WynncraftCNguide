<template>
  <span class="roll-control">
    <button type="button" class="roll-button" :aria-label="label" :title="label"
      @pointerdown="start" @pointermove="move" @pointerup="finish" @pointercancel="cancel"
      @lostpointercapture="cancel" @click="click" @keydown="adjust">
      Roll <small>Amp {{ modelValue }}</small>
    </button>
    <button type="button" aria-label="重置鉴定" title="重置鉴定" :disabled="!canReset"
      @click="$emit('reset')">重置</button>
    <slot />
    <span v-if="dragging" class="amp-wheel" aria-hidden="true">
      <span v-for="offset in offsets" :key="offset" :class="{ selected: offset === 0 }">
        {{ 'Amp ' + wrapAmp(candidate + offset) }}
      </span>
    </span>
  </span>
</template>

<script setup>
import { computed, ref } from 'vue';

const props = defineProps({ modelValue: Number, canReset: Boolean });
const emit = defineEmits(['update:modelValue', 'roll', 'reset']);
const dragging = ref(false);
const candidate = ref(0);
const offsets = [-2, -1, 0, 1, 2];
const label = computed(() => 'Roll · Amp ' + props.modelValue
  + '。上下拖动或按方向键循环选档，点击或按 Enter 鉴定。Amp 4–20 为模拟扩展。');
let gesture;
let suppressClick = false;

const maxAmp = 20;
const ampCount = maxAmp + 1;
const wrapAmp = value => ((value % ampCount) + ampCount) % ampCount;

function start(event) {
  if (event.button !== 0 || gesture) return;
  suppressClick = false;
  gesture = { pointerId: event.pointerId, y: event.clientY, amp: props.modelValue };
  event.currentTarget.setPointerCapture(event.pointerId);
}

function move(event) {
  if (gesture?.pointerId !== event.pointerId) return;
  const distance = event.clientY - gesture.y;
  if (Math.abs(distance) < 5 && !dragging.value) return;
  dragging.value = true;
  // One grade per 16px, with discrete snapping.
  const steps = Math.sign(distance) * Math.round(Math.abs(distance) / 16);
  candidate.value = wrapAmp(gesture.amp + steps);
}

function finish(event) {
  if (gesture?.pointerId !== event.pointerId) return;
  move(event);
  suppressClick = dragging.value;
  if (dragging.value) emit('update:modelValue', candidate.value);
  gesture = undefined;
  dragging.value = false;
}

function cancel(event) {
  if (gesture?.pointerId !== event.pointerId) return;
  gesture = undefined;
  dragging.value = false;
  suppressClick = true;
}

function click(event) {
  if (event.detail === 0 || !suppressClick) emit('roll');
  suppressClick = false;
}

function adjust(event) {
  const grades = {
    ArrowUp: wrapAmp(props.modelValue - 1),
    ArrowDown: wrapAmp(props.modelValue + 1),
    Home: 0,
    End: maxAmp,
  };
  if (!Object.hasOwn(grades, event.key)) return;
  event.preventDefault();
  emit('update:modelValue', grades[event.key]);
}
</script>

<style scoped>
.roll-control { position: relative; display: flex; justify-content: flex-end; gap: 5px; }
button { font: inherit; font-size: 12px; color: #ddd; background: #242124; border: 1px solid #6d456f; padding: 2px 6px; cursor: pointer; }
button:disabled { opacity: .5; cursor: default; }
.roll-button { touch-action: none; user-select: none; }
small { font-size: inherit; color: #aaa; }
.amp-wheel {
  position: absolute; z-index: 2; inset-block-start: 100%; inset-inline-end: 0;
  display: grid; min-width: 7em; padding: 4px; background: #262127;
  color: #aaa; text-align: center; font-size: 13px; line-height: 16px;
  mask-image: linear-gradient(transparent, black 37%, black 63%, transparent);
  pointer-events: none;
}
.selected { color: #fff; background: #49364d; }
</style>
