// node scripts/update-equipment-icons.mjs [--offline]
// 只补缺图。外观来自 https://wynn.tools/credits 和 Minecraft 皮肤服务。
import { mkdir, readFile, writeFile, rename } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const data = fileURLToPath(new URL('../src/.vuepress/components/data/', import.meta.url))
const dir = fileURLToPath(new URL('../src/.vuepress/public/assets/equipment/', import.meta.url))

function valid(file, bytes) {
  if (!bytes || bytes.length < 32) return false
  if (file.endsWith('.png')) {
    return bytes.toString('hex', 0, 8) === '89504e470d0a1a0a' &&
      bytes.readUInt32BE(16) === 64 && [32, 64].includes(bytes.readUInt32BE(20)) &&
      bytes.toString('ascii', bytes.length - 8, bytes.length - 4) === 'IEND'
  }
  return bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP' &&
    bytes.readUInt32LE(4) + 8 === bytes.length
}

async function install(path, bytes) {
  await writeFile(path + '.tmp', bytes)
  await rename(path + '.tmp', path)
}

export async function updateIcons({ offline = false } = {}) {
  const { items } = JSON.parse(await readFile(join(data, 'items.json'), 'utf8'))
  const requests = new Map()
  for (const { icon } of items) {
    if (icon?.format === 'attribute' && /^[a-z]+\.\w+$/.test(icon.value?.name)) {
      const file = icon.value.name + '.webp'
      requests.set(file, 'https://cdn.wynn.tools/nextgen/itemguide/3.3/' + file)
    } else if (icon?.format === 'skin' && /^[a-f0-9]{60,64}$/.test(icon.value)) {
      requests.set(icon.value + '.png', 'https://textures.minecraft.net/texture/' + icon.value)
    }
  }
  await mkdir(dir, { recursive: true })
  const queue = requests.entries()
  const available = [], missing = []
  async function worker() {
    for (const [file, url] of queue) {
      const path = join(dir, file)
      const cached = await readFile(path).catch(error => {
        if (error.code !== 'ENOENT') throw error
      })
      if (!valid(file, cached)) {
        if (offline) { missing.push(file); continue }
        try {
          const response = await fetch(url, { signal: AbortSignal.timeout(20000) })
          if (!response.ok) throw new Error('HTTP ' + response.status)
          const bytes = Buffer.from(await response.arrayBuffer())
          if (!valid(file, bytes)) throw new Error('图片格式错误')
          await install(path, bytes)
        } catch (error) {
          missing.push(file)
          if (error.message !== 'HTTP 404') console.warn(file, error.message)
          continue
        }
      }
      available.push(file)
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker))
  if (!available.length) throw new Error('没有可用的装备图标，保留原清单')
  await install(join(data, 'equipment-icons.json'), JSON.stringify(available.sort(), null, 2) + '\n')
  console.log('本地装备图标', available.length, '缺图', missing.sort().join('、') || '无')
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await updateIcons({ offline: process.argv.includes('--offline') })
}
