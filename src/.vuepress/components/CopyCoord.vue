<template>
  <button type="button"
    class="copy-coord"
    @click="copyText"
    :data-feedback="currentLabel !== label || undefined"
    :data-current-label="currentLabel"
    title="点击复制 Wynntils 导航指令"
  >
    <slot />
  </button>
</template>

<script setup>
import { onBeforeUnmount, ref } from "vue";

const label = "点击复制 Wynntils 导航指令";
const currentLabel = ref(label);
let timer;

function feedback(message) {
  currentLabel.value = message;
  clearTimeout(timer);
  timer = setTimeout(() => { currentLabel.value = label; }, 2200);
}

onBeforeUnmount(() => clearTimeout(timer));

async function copyText(event) {
  const text = event.currentTarget.textContent.trim();
  // 兼容旧攻略的方括号和逗号，缺少高度或混入文字时禁止生成指令。
  const coords = text.replace(/^\[(.*)\]$/, "$1").trim().replace(/\s*[,，]\s*|\s+/g, " ");
  if (!/^-?\d+ -?\d+ -?\d+$/.test(coords)) {
    feedback("坐标格式有误，无法导航");
    return;
  }

  const command = "/compass at " + coords;
  try {
    await navigator.clipboard.writeText(command);
  } catch {
    const input = document.createElement("textarea");
    input.value = command;
    input.style.position = "fixed";
    input.style.opacity = "0";
    document.body.appendChild(input);
    try {
      input.select();
      if (!document.execCommand("copy")) throw new Error();
    } catch {
      feedback("复制失败，请手动输入导航指令");
      return;
    } finally {
      input.remove();
    }
  }
  feedback("已复制，粘贴到游戏聊天框发送");
}
</script>

<style scoped>
.copy-coord {
  font: inherit;
  cursor: copy;
  position: relative;
  display: inline-block;
  padding: 2px 4px;
  border-radius: 4px;
  font-size: 0.85em;
  transition: all 0.2s ease;
  background-color: var(--vp-c-bg-alt, #f3f4f6);
  color: inherit;
  border: 2px solid var(--vp-c-border, #e5e7eb);

  /* 动态气泡样式 */
  &::after {
    content: attr(data-current-label);
    position: absolute;
    bottom: 120%;
    left: 50%;
    transform: translateX(-50%);
    background: rgba(0,0,0,0.9);
    color: white;
    padding: 4px 8px;
    border-radius: 4px;
    font-size: 0.75em;
    white-space: nowrap;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.2s;
    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  }

  &:hover::after, &:focus-visible::after, &[data-feedback]::after {
    opacity: 1;
  }

  /* 深色模式适配 */
  [data-theme="dark"] &::after {
    background: rgba(255,255,255,0.9);
    color: #1a1a1a;
  }

  /* 点击动画 */
  &:active {
    transform: scale(0.95);
  }
}
</style>