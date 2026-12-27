// 在任意目录运行 node update-wynnbuilder.mjs（Node.js 18.17+）。
import { readFile, writeFile, rename, mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { updateIcons } from './scripts/update-equipment-icons.mjs'

const dir = fileURLToPath(new URL('./src/.vuepress/components/data/', import.meta.url))
const base = 'https://wynnbuilder.github.io/'
const files = ['majid.json', 'items.json', 'atree.json']

async function download(path) {
  const url = base + path
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(45000), cache: 'no-store' })
    if (!response.ok) throw new Error('HTTP ' + response.status)
    return Buffer.from(await response.arrayBuffer())
  } catch (error) {
    throw new Error(url + ' 下载失败：' + (error.cause?.code ?? error.message))
  }
}

async function latestVersion() {
  // 上游经常跳号，例如 2.2.0.7 之后直接发布了 2.2.0.12。
  const source = (await download('js/load_item.js')).toString()
  const list = source.match(/\bwynn_version_names\s*=\s*\[([^\]]*)\]/)?.[1]
  const versions = [...(list ?? '').matchAll(/['"](\d+\.\d+\.\d+\.\d+)['"]/g)]
    .map(match => match[1].split('.').map(Number))
  if (!versions.length) throw new Error('无法解析 WynnBuilder 版本列表，请检查 js/load_item.js')
  versions.sort((a, b) => a[0]-b[0] || a[1]-b[1] || a[2]-b[2] || a[3]-b[3])
  return versions.at(-1).join('.')
}

function validate(file, bytes) {
  const data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
  const nonempty = value => Array.isArray(value) && value.length > 0
  const valid = {
    'items.json': () => nonempty(data.items) && typeof data.items[0].name === 'string',
    'majid.json': () => !Array.isArray(data) && Object.keys(data).length > 0 &&
      Object.values(data).every(entry => typeof entry?.displayName === 'string'),
    'atree.json': () => ['Archer', 'Warrior', 'Mage', 'Assassin', 'Shaman']
      .every(job => nonempty(data[job]) && typeof data[job][0].display_name === 'string'),
  }
  if (!valid[file]()) throw new Error(file + ' 数据结构异常')
}

async function update() {
  const version = await latestVersion()
  console.log('WynnBuilder 最新版本：' + version)
  const temp = await mkdtemp(join(dir, '.wynn-update-'))
  const changes = []
  const installed = []
  let keepBackup = false
  try {
    for (const file of files) {
      const bytes = await download('data/' + version + '/' + file)
      validate(file, bytes)
      const old = await readFile(join(dir, file)).catch(error => {
        if (error.code !== 'ENOENT') throw error
        return null
      })
      if (old?.equals(bytes)) continue
      if (old) await writeFile(join(temp, file + '.bak'), old)
      await writeFile(join(temp, file), bytes)
      changes.push({ file, existed: old !== null })
    }
    // 三份数据都校验通过后才替换，避免跨版本引用错位。
    for (const change of changes) {
      await rename(join(temp, change.file), join(dir, change.file))
      installed.push(change)
    }
    console.log(changes.length ? '已更新：' + changes.map(c => c.file).join('、') : '三个文件均已是最新版')
  } catch (error) {
    for (const { file, existed } of installed.reverse()) {
      try {
        if (existed) await rename(join(temp, file + '.bak'), join(dir, file))
        else await rm(join(dir, file))
      } catch {
        keepBackup = true
        console.error(file + ' 回滚失败，备份保留在 ' + temp)
      }
    }
    throw error
  } finally {
    if (!keepBackup) await rm(temp, { recursive: true, force: true })
  }
}

update().then(() => updateIcons().catch(error => {
  console.warn('装备数据已更新，图标同步失败，可单独运行 node scripts/update-equipment-icons.mjs', error.message)
})).catch(error => {
  console.error('更新失败：' + error.message)
  process.exitCode = 1
})
