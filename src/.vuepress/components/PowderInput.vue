<template>
  <span class="powder-editor">
    <span class="powder-field">
      <span class="powder-mirror" aria-hidden="true"><template v-if="modelValue"><span v-for="(part,i) in parts" :key="i" :style="{color: colors[part[0]] || 'inherit'}">{{ part }}</span></template><template v-else>{{ slots }}</template></span>
      <input :value="modelValue" :placeholder="String(slots)" type="text" autocomplete="off" autocapitalize="none" :spellcheck="false"
        :aria-label="`武器粉末，最多 ${slots} 槽，例如 e7t7；清空恢复原始伤害`" :aria-invalid="!!error" :aria-describedby="error ? errorId : undefined"
        @input="update" @compositionstart="composing = true" @compositionend="finishComposition">
    </span>
    <span v-if="error" :id="errorId" class="powder-error" role="status">{{ error }} 保留上一合法配置。</span>
  </span>
</template>
<script setup>
import { computed, ref, useId } from 'vue';
const props = defineProps({ modelValue: { type: String, default: '' }, slots: Number, error: String });
const emit = defineEmits(['update:modelValue']);
const errorId = useId();
const composing = ref(false);
const colors = { e:'#00AA00', t:'#FFFF00', w:'#00FFFF', f:'#FF5555', a:'#FFFFFF' };
const parts = computed(() => props.modelValue.match(/[etwfa][1-7]|[\s\S]/g) || []);
function update(event) {
 if (composing.value) return;
 const el = event.target, start = el.selectionStart, end = el.selectionEnd;
 const value = el.value.toLowerCase();
 el.value = value;
 el.setSelectionRange(start, end);
 emit('update:modelValue', value);
}
function finishComposition(event) { composing.value = false; update(event); }
</script>
<style scoped>
.powder-field { position: relative; display: inline-grid; min-width: 1ch; max-width: 100%; vertical-align: baseline; border-bottom: 1px solid currentColor; }
.powder-mirror { grid-area: 1 / 1; white-space: pre; pointer-events: none; padding: 0 1px; }
.powder-field input { position: absolute; inset: 0; box-sizing: border-box; width: 100%; min-width: 0; height: 100%; margin: 0; padding: 0 1px; border: 0; border-radius: 0; background: transparent; box-shadow: none; font: inherit; line-height: inherit; letter-spacing: inherit; color: transparent; -webkit-text-fill-color: transparent; caret-color: #fff; outline: none; }
.powder-field:focus-within { outline: 1px dashed #aaa; outline-offset: 2px; }
.powder-field input::placeholder { color: transparent; }
.powder-field input::selection { background: #5588aa88; }
.powder-error { display: block; color: #FF5555; font-size: 12px; white-space: normal; }
</style>
