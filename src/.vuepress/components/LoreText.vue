<template>
  <template v-for="(part, index) in parts" :key="index">
    <span v-if="part.color" :style="{ color: part.color }">{{ part.text }}</span>
    <template v-else>{{ part.text }}</template>
  </template>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({ text: String });
const elements = {
  neutral: ['✤', '#FFAA00'], earth: ['❋', '#00AA00'], thunder: ['✦', '#FFFF00'],
  water: ['❉', '#00FFFF'], fire: ['✹', '#FF5555'], air: ['❋', '#FFFFFF'],
};
const parts = computed(() => {
  const text = props.text || '';
  const result = [];
  let end = 0;
  for (const match of text.matchAll(/\[(neutral|earth|thunder|water|fire|air)\]([+-]?\d+(?:\.\d+)?%?)?/gi)) {
    const [symbol, color] = elements[match[1].toLowerCase()];
    result.push({ text: text.slice(end, match.index) }, { text: symbol + (match[2] || ''), color });
    end = match.index + match[0].length;
  }
  result.push({ text: text.slice(end) });
  return result;
});
</script>
