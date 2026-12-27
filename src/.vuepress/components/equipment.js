import database from './data/items.json'
import files from './data/equipment-icons.json'

const available = new Set(files)
const byId = new Map(database.items.map(item => [item.id, item]))
const byName = new Map()
for (const item of database.items) {
  const target = byId.get(item.remapID) ?? item
  for (const name of [item.name, item.displayName]) {
    if (name && !byName.has(name.toLowerCase())) byName.set(name.toLowerCase(), target)
  }
}

export function findItem(name) {
  return byName.get(name.trim().toLowerCase())
}

// 源数据偶尔把匕首标成弓或长矛。只纠正显示用的部位，保留元素和款式。
export function equipmentIcon(item) {
  const { icon, type } = item
  if (icon?.format === 'skin') {
    const file = icon.value + '.png'
    if (available.has(file)) return '/assets/equipment/' + file
  }
  const style = icon?.value?.name?.split('.')[1]
  const fallback = {
    helmet: 'pale_leather', chestplate: 'pale_leather', leggings: 'pale_leather', boots: 'pale_leather',
    necklace: 'basicIron', bracelet: 'basicIron', ring: 'basicIron',
  }
  for (const variant of [style, fallback[type] ?? 'basicWood']) {
    const file = type + '.' + variant + '.webp'
    if (available.has(file)) return '/assets/equipment/' + file
  }
  return null
}
