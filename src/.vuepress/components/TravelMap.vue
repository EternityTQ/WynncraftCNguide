<template>
  <section class="travel" aria-label="快速旅行地图">
    <div class="toolbar">
      <label>选路线
        <select :value="routeIndex" @change="selectRoute">
          <optgroup v-for="group in networks" :key="group.label" :label="group.label">
            <option v-for="r in group.routes" :key="routes.indexOf(r)" :value="routes.indexOf(r)">
              {{ r.from.name }} {{ r.oneWay ? '→' : '↔' }} {{ r.to.name }} · {{ r.method }}
            </option>
          </optgroup>
        </select>
      </label>
      <div class="controls">
        <button type="button" aria-label="缩小" :disabled="camera.zoom <= 1" @click="zoomBy(.67)">−</button>
        <output aria-label="缩放倍数">{{ +camera.zoom.toFixed(1) }}×</output>
        <button type="button" aria-label="放大" :disabled="camera.zoom >= maxZoom" @click="zoomBy(1.5)">+</button>
        <button type="button" @click="fitRoute">定位路线</button>
        <button type="button" @click="reset">全图</button>
      </div>
    </div>
    <div ref="viewport" class="viewport" :class="{ moving }" tabindex="0" aria-label="交通地图，可用方向键平移，加减键缩放"
      @wheel="wheel" @keydown.self="keyMove" @pointerdown="start" @pointermove="move"
      @pointerup="end" @pointercancel="end" @lostpointercapture.self="end"
      @pointerleave="hover = null" @focusout="hover = null" @click.capture="ignoreDragClick">
      <div v-if="measured" class="terrain" aria-hidden="true">
        <img v-for="tile in tiles" :key="tile.file" :src="'/assets/travel/' + tile.file"
          alt="" loading="lazy" draggable="false" :style="tile.style">
      </div>
      <svg class="lines" width="100%" height="100%" aria-hidden="true">
        <line v-bind="line" stroke="#091a21" stroke-width="6" />
        <line v-bind="line" stroke="#ffda86" stroke-width="2.6"
          :stroke-dasharray="active.route.method.includes('中转') ? '7 5' : undefined" />
        <path v-if="arrow" :transform="arrow" d="M-5 -5 L2 0 L-5 5" fill="none"
          stroke="#ffda86" stroke-linecap="round" stroke-width="3" />
      </svg>
      <button v-for="pin in pins" :key="stops.indexOf(pin.stops[0])" type="button"
        class="pin" :class="{ cluster: pin.stops.length > 1, compact: !pin.offset,
          origin: pin.stops.includes(active.from), target: pin.stops.includes(active.to) }"
        :style="pin.style" :aria-label="pinTitle(pin)"
        :aria-pressed="pin.stops.includes(selection.from) || pin.stops.includes(selection.to)"
        @pointermove="preview(pin, $event)" @pointerleave="hover = null" @focus="preview(pin, $event)"
        @click="choose(pin)" @keydown.esc="hover = null">
        <span class="dot">{{ pin.stops.length > 1 ? pin.stops.length : '' }}</span>
        <span class="place">{{ pin.label }}</span>
      </button>
      <a class="credit" href="https://github.com/Wynntils/Static-Storage/blob/main/Reference/maps.json"
        target="_blank" rel="noopener noreferrer">底图 · Wynntils ↗</a>
    </div>
    <div class="details" aria-live="polite">
      <div class="journey">
        <strong>{{ active.from.name }} {{ active.route.oneWay ? '→' : '↔' }} {{ active.to.name }}</strong>
        <a :href="'#' + active.route.section">{{ active.route.method }} ↘</a>
      </div>
      <div class="row">
        <span class="key">解锁</span>
        <span v-if="!active.route.quests.length">无需前置任务，按航线买票</span>
        <a v-for="q in active.route.quests" :key="q.url" :href="q.url">{{ q.label }}</a>
      </div>
      <div v-if="active.from.coord || active.to.coord" class="row coords">
        <template v-for="stop in [active.from, active.to]" :key="stop.name">
          <span v-if="stop.coord">{{ stop.name }} <CopyCoord>{{ stop.coord }}</CopyCoord></span>
        </template>
      </div>
      <div class="hint">{{ active.route.note }}</div>
    </div>
    <div class="help">点数字展开附近站点，点地名固定路线。拖动平移，双指或 Ctrl + 滚轮缩放。</div>
  </section>
</template>

<script setup>
import { computed, onMounted, onBeforeUnmount, ref, shallowRef } from 'vue'
import CopyCoord from './CopyCoord.vue'
import { networks } from './travelRoutes.js'

import { bounds, fitScale, limit, maxZoom, placeStops, project } from './travelProjection.js'

const measured = ref(false)
const viewport = ref(null)
const size = ref({ width: 660, height: 400 })
let observer
onMounted(() => {
  observer = new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect
    if (width && height) {
      size.value = { width, height }
      measured.value = true
    }
  })
  observer.observe(viewport.value)
})
onBeforeUnmount(() => observer?.disconnect())

const routes = networks.flatMap(group => group.routes)
const stops = [...new Set(routes.flatMap(r => [r.from, r.to]))]
const world = bounds(stops)
const selection = shallowRef(direction(routes[0]))
const hover = shallowRef(null)
const active = computed(() => hover.value ?? selection.value)
const routeIndex = computed(() => routes.indexOf(selection.value.route))
const camera = shallowRef({ x: world.x, z: world.z, zoom: 1 })
const base = computed(() => fitScale(size.value, world))
const frame = computed(() => project(size.value, camera.value, base.value * camera.value.zoom))
// 选中的两个站点优先占位，聚合后连线依然指向正确的入口。
const orderedStops = computed(() => [...new Set([selection.value.from, selection.value.to, ...stops])])
const pins = computed(() => placeStops(orderedStops.value, frame.value, size.value))

function direction(route, origin = route.from) {
  const reverse = !route.oneWay && origin === route.to
  return { route, from: reverse ? route.to : route.from, to: reverse ? route.from : route.to }
}
function selectRoute(event) {
  selection.value = direction(routes[Number(event.target.value)])
  fitRoute()
}
function connection(stop) {
  const { from, to, route } = selection.value
  if (stop === from || stop === to) return direction(route, stop)
  const options = routes.filter(r => r.from === stop || r.to === stop)
  const direct = options.find(r => r.from === from || r.to === from)
  return direct ? direction(direct, from) : direction(options[0], stop)
}
function pinTitle(pin) {
  const names = pin.stops.map(s => s.name).join('、')
  return pin.stops.length === 1 ? names : '放大查看 ' + names
}
function preview(pin, event) {
  if (event.pointerType === 'touch' || pointers.size) return
  // 地图自动定位时也会触发 pointerenter，等鼠标实际移到站点再预览。
  const stop = pin.stops[0]
  if (pin.stops.length > 1) hover.value = null
  else if (hover.value?.from !== stop && hover.value?.to !== stop) hover.value = connection(stop)
}
function choose(pin) {
  if (pin.stops.length > 1) {
    const box = bounds(pin.stops)
    setView(box.x, box.z, fitScale(size.value, box) / base.value)
    return
  }
  hover.value = null
  selection.value = connection(pin.stops[0])
  // 另一端在屏幕外，或两端近到合并时，自动把整条路线放进视野。
  const { from, to } = selection.value
  const endpoints = pins.value.filter(p => p.stops.includes(from) || p.stops.includes(to))
  if (endpoints.length !== 2) fitRoute()
}

function setView(x, z, zoom) {
  hover.value = null
  camera.value = {
    x: limit(x, -2560, 2048), z: limit(z, -6144, 0), zoom: limit(zoom, 1, maxZoom),
  }
}
function reset() { setView(world.x, world.z, 1) }
function fitRoute() {
  const box = bounds([selection.value.from, selection.value.to])
  setView(box.x, box.z, fitScale(size.value, box) / base.value)
}

// 锚点在缩放前后对应同一世界坐标。双指中点位移同时用于平移。
function zoomBy(factor, dx = 0, dy = 0, panX = 0, panY = 0) {
  const { x, z, zoom } = camera.value
  const next = limit(zoom * factor, 1, maxZoom)
  const scale = frame.value.scale
  const ratio = zoom / next
  setView(x + (dx * (1 - ratio) - panX) / scale, z + (dy * (1 - ratio) - panY) / scale, next)
}
function wheel(event) {
  // 阅读攻略时正常滚动；按 Ctrl 或先点进地图再使用滚轮。
  if (!event.ctrlKey && !viewport.value.contains(document.activeElement)) return
  event.preventDefault()
  const rect = viewport.value.getBoundingClientRect()
  zoomBy(Math.exp(-limit(event.deltaY, -150, 150) * .003),
    event.clientX - rect.left - rect.width / 2, event.clientY - rect.top - rect.height / 2)
}
function keyMove(event) {
  const moves = { ArrowLeft: [55, 0], ArrowRight: [-55, 0], ArrowUp: [0, 55], ArrowDown: [0, -55] }
  if (Object.hasOwn(moves, event.key)) zoomBy(1, 0, 0, ...moves[event.key])
  else if (event.key === '+' || event.key === '=') zoomBy(1.5)
  else if (event.key === '-') zoomBy(.67)
  else if (event.key === 'Home') reset()
  else return
  event.preventDefault()
}

const pointers = new Map()
const moving = ref(false)
let dragged = false
function gesture() {
  const [a, b = a] = pointers.values()
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.hypot(a.x - b.x, a.y - b.y) }
}
function start(event) {
  if (!pointers.size) dragged = false
  if (event.button !== 0 || event.target.closest('a') || pointers.size >= 2) return
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
  // 捕获在原按钮上，轻点仍能触发 click。
  const target = event.target.closest('button') ?? viewport.value
  target.setPointerCapture(event.pointerId)
  if (pointers.size === 2) beginDrag()
}
function beginDrag() {
  // 拖动或双指缩放会移除屏幕外的按钮，改由始终存在的地图接收后续事件。
  for (const id of pointers.keys()) viewport.value.setPointerCapture(id)
  moving.value = dragged = true
}
function move(event) {
  if (!pointers.has(event.pointerId)) return
  const before = gesture()
  if (!moving.value && Math.hypot(event.clientX - before.x, event.clientY - before.y) < 5) return
  if (!moving.value) beginDrag()
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
  const after = gesture()
  const rect = viewport.value.getBoundingClientRect()
  zoomBy(before.distance ? after.distance / before.distance : 1,
    after.x - rect.left - rect.width / 2, after.y - rect.top - rect.height / 2,
    after.x - before.x, after.y - before.y)
}
function end(event) {
  pointers.delete(event.pointerId)
  if (!pointers.size) moving.value = false
}
function ignoreDragClick(event) {
  if (dragged && event.detail) {
    event.preventDefault()
    event.stopPropagation()
  }
}

// Wynntils Reference/maps.json 的 Main 1-1 至 6-3，边界采用左闭右开。
const tiles = computed(() => {
  const { x, y } = frame.value
  const edges = [-2560, -1024, 1024, 2048]
  const visible = []
  for (let row = 0; row < 6; row++) {
    const top = Math.round(y(-6144 + row * 1024))
    const bottom = Math.round(y(-6144 + (row + 1) * 1024))
    if (bottom <= 0 || top >= size.value.height) continue
    for (let col = 0; col < 3; col++) {
      const left = Math.round(x(edges[col])), right = Math.round(x(edges[col + 1]))
      if (right <= 0 || left >= size.value.width) continue
      visible.push({
        file: 'map-main-' + (row + 1) + '-' + (col + 1) + '.png',
        style: { left: left + 'px', top: top + 'px', width: right - left + 'px', height: bottom - top + 'px' },
      })
    }
  }
  return visible
})
const line = computed(() => {
  const position = stop => pins.value.find(pin => pin.stops.includes(stop))
    ?? { x: frame.value.x(stop.x), y: frame.value.y(stop.z) }
  const a = position(active.value.from), b = position(active.value.to)
  return { x1: a.x, y1: a.y, x2: b.x, y2: b.y }
})
const arrow = computed(() => {
  const { x1, y1, x2, y2 } = line.value
  const angle = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI
  if (Math.hypot(x2 - x1, y2 - y1) < 35) return ''
  return 'translate(' + (x1 + x2) / 2 + ' ' + (y1 + y2) / 2 + ') rotate(' + angle + ')'
})
</script>
<style scoped>
.travel {
  margin: 1.3rem 0;
  border: 1px solid var(--vp-c-border, #81939666);
  border-radius: 14px;
  font-size: 14px;
  line-height: 1.55;
  container-type: inline-size;
}
.travel button, .travel select { font: inherit; cursor: pointer; }
.travel button { border: 0; background: none; color: inherit; }
.toolbar, .controls, .toolbar label {
  display: flex;
  align-items: center;
  gap: 7px;
}
.toolbar { flex-wrap: wrap; padding: 10px 12px; gap: 10px; }
.toolbar label { flex: 1 1 280px; min-width: 0; white-space: nowrap; }
.toolbar select, .controls button {
  font: inherit;
  color: inherit;
  cursor: pointer;
  background: var(--vp-c-bg, transparent);
  border: 1px solid #81939688;
  border-radius: 7px;
  padding: 6px;
  min-height: 36px;
}
.toolbar select { min-width: 0; flex: 1; text-overflow: ellipsis; }
.controls { flex: 1 0 auto; justify-content: flex-end; }
.controls output { min-width: 3em; font-variant-numeric: tabular-nums; text-align: center; }
.controls button { min-width: 36px; padding: 4px 9px; }
.controls button[aria-label] { font-size: 20px; line-height: 1; }
.controls button:disabled { opacity: .4; cursor: default; }
.controls button:enabled:hover { background: #30a88b22; }
.viewport {
  position: relative;
  height: clamp(430px, 83cqw, 620px);
  overflow: clip;
  isolation: isolate;
  background: #10212a;
  user-select: none;
  touch-action: none;
  cursor: grab;
}
.viewport.moving, .viewport.moving .pin { cursor: grabbing; }
.terrain, .lines { position: absolute; inset: 0; pointer-events: none; }
.terrain { opacity: .64; }
.terrain img { position: absolute; max-width: none; margin: 0; border-radius: 0; }
.terrain::after {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse, transparent 40%, #07171f88);
}
.pin {
  --mark: #e5f8ff;
  position: absolute;
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  padding: 0;
  border: 0;
  background: none;
  transform: translate(-50%, -50%);
  font: inherit;
  cursor: pointer;
}
.pin.origin { --mark: #ffda86; }
.pin.target { --mark: #84f4de; }
.pin .dot {
  width: 12px;
  height: 12px;
  box-sizing: border-box;
  background: var(--mark);
  border: 2px solid #122934;
  border-radius: 50%;
  box-shadow: 0 0 0 1px #fff9;
}
.cluster .dot {
  display: grid;
  place-items: center;
  width: 25px;
  height: 25px;
  color: #10212a;
  box-shadow: 0 0 0 3px #b2edf75c;
  font-size: 13px;
  font-weight: 800;
}
.pin .place {
  position: absolute;
  top: calc(50% + var(--dy));
  left: calc(50% + var(--dx));
  transform: translate(-50%, -50%);
  white-space: nowrap;
  font-size: 12px;
  font-weight: 600;
  line-height: 19px;
  color: white;
  background: #0c1c27eb;
  border: 1px solid #d2efff8c;
  border-radius: 5px;
  padding: 0 5px;
}
.pin:is(.origin, .target) .place {
  color: #10212a;
  background: var(--mark);
  border-color: #10212a;
}
.pin:is(.origin, .target) .dot { box-shadow: 0 0 0 3px #ffffff66, 0 0 10px var(--mark); }
.pin.compact:not(:hover, :focus-visible) .place { display: none; }
.pin:hover, .pin:focus-visible { z-index: 2; }
.pin:focus-visible .place, .pin:hover .dot { outline: 2px solid white; outline-offset: 2px; }
.travel .credit {
  position: absolute;
  bottom: 0;
  right: 0;
  background: #0a1528bb;
  padding: 3px 8px;
  font-size: 11px;
  color: #ecf5fd;
}
.details { padding: 14px 16px 12px; }
.journey, .row { display: flex; align-items: center; flex-wrap: wrap; gap: 5px 12px; }
.journey { justify-content: space-between; }
.journey strong { font-size: 17px; }
.row { margin-top: 8px; }
.coords span { white-space: nowrap; }
.hint { margin-top: 7px; }
.key, .help, .hint { color: var(--vp-c-text-mute, inherit); }
.help { border-top: 1px solid #81939644; padding: 9px 16px; font-size: 13px; }
@container (max-width: 580px) {
  .controls { justify-content: space-between; gap: 2px; }
  .controls button { padding-inline: 6px; }
  .details, .help { padding: 10px 12px; }
  .pin .place { font-size: 11px; }
}
</style>
