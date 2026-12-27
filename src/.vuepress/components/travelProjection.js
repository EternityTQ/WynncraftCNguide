// 世界坐标和屏幕像素之间的等比投影，X 向右，Z 向下。
export const limit = (n, min, max) => Math.max(min, Math.min(max, n))
export const maxZoom = 32

export function bounds(stops) {
  const xs = stops.map(s => s.x), zs = stops.map(s => s.z)
  const left = Math.min(...xs), top = Math.min(...zs)
  const width = Math.max(...xs) - left, height = Math.max(...zs) - top
  return { x: left + width / 2, z: top + height / 2, width, height }
}

export function fitScale(size, box) {
  return Math.min(Math.max(1, size.width - 88) / (box.width || 1),
    Math.max(1, size.height - 100) / (box.height || 1))
}

export function project(size, camera, scale) {
  return {
    scale,
    x: x => size.width / 2 + (x - camera.x) * scale,
    y: z => size.height / 2 + (z - camera.z) * scale,
  }
}

// 避免相邻入口互相遮住。按屏幕距离聚合，放大后自然分开。
// 名字尽量放在点旁边。四周都放不下时保留点，悬停或聚焦时再显示名字。
export function placeStops(stops, frame, size) {
  const pins = []
  for (const stop of stops) {
    const x = frame.x(stop.x), y = frame.y(stop.z)
    if (x < 0 || y < 0 || x > size.width || y > size.height) continue
    const near = pins.find(p => Math.hypot(x - p.x, y - p.y) < 34)
    if (near) near.stops.push(stop)
    else pins.push({ x, y, stops: [stop] })
  }

  const boxes = pins.map(p => ({ x: p.x, y: p.y, w: p.stops.length > 1 ? 30 : 19, h: 25 }))
  // 右下角的底图署名始终可见，地名标签给它留出位置。
  boxes.push({ x: size.width - 60, y: size.height - 12, w: 120, h: 24 })
  for (const pin of pins) {
    const [first] = pin.stops
    const multi = pin.stops.length > 1
    const name = first.name.split(' ')[0]
    pin.label = multi && pin.stops.every(s => s.name.split(' ')[0] === name) ? name : first.name
    const w = Math.ceil([...pin.label].reduce((n, c) => n + (c.charCodeAt(0) > 127 ? 13 : 7.5), 14))
    const h = 23, gap = multi ? 17 : 12
    const dx = gap + w / 2, dy = gap + h / 2
    const above = first.side === 'below' ? dy : -dy
    const positions = [[0, above], [0, -above], [dx, 0], [-dx, 0], [dx, dy], [-dx, dy], [dx, -dy], [-dx, -dy]]
    for (const [offsetX, offsetY] of positions) {
      const x = limit(pin.x + offsetX, w / 2 + 3, size.width - w / 2 - 3)
      const y = limit(pin.y + offsetY, h / 2 + 3, size.height - h / 2 - 4)
      if (boxes.some(b => Math.abs(x - b.x) < (b.w + w) / 2 + 2 && Math.abs(y - b.y) < (b.h + h) / 2 + 1)) continue
      boxes.push({ x, y, w, h })
      pin.offset = { x: x - pin.x, y: y - pin.y }
      break
    }
    pin.style = {
      left: pin.x + 'px', top: pin.y + 'px',
      '--dx': (pin.offset?.x ?? 0) + 'px', '--dy': (pin.offset?.y ?? (pin.y < 45 ? dy : -dy)) + 'px',
    }
  }
  return pins
}
