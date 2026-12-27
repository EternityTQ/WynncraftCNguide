// 地图的 X/Z、城镇标签及码头来自 Wynntils/Static-Storage 的 Reference/{maps,places,services}.json。
// 三维坐标是攻略中的入口，可复制。只有 X/Z 的点只标城镇或区域，不生成导航指令。
function stop(name, coords, side = 'above', quest = null) {
  const [x, y, z] = coords
  return { name, x, z: z ?? y, coord: z == null ? '' : coords.join(' '), side, quest }
}

function quest(level, name) {
  const end = Math.ceil(level / 10) * 10
  const file = ('level ' + level + ' - ' + name.toLowerCase()).replaceAll(' ', '%20')
  return { label: name + '（' + level + '级）', url: '/quests/lvl' + (end - 9) + '-' + end + '/' + file + '.html' }
}

// 同一交通网内各站互通。只在地图中绘制玩家选中的路线。
function network(label, method, note, stops, prerequisite, section) {
  const routes = []
  stops.forEach((from, i) => {
    for (const to of stops.slice(i + 1)) {
      const quests = [...new Set([prerequisite, from.quest, to.quest].filter(Boolean))]
      routes.push({ from, to, method, note, quests, section })
    }
  })
  return { label, routes }
}

function pair(from, to, method, note, prerequisite, section) {
  return { from, to, method, note, quests: [prerequisite], section }
}

const cinfras = stop('Cinfras 酒馆', [-475, 47, -4905])
const underground = quest(109, 'Off the Rails')

export const networks = [
  {
    label: 'Wynn 近路',
    routes: [
      pair(stop('Ragni', [-734, 67, -1596]), stop('Detlas 西门', [385, 67, -1563], 'below'),
        '隧道', '第一次先去 Detlas 接任务，回 Ragni 交完就能走这条隧道。', quest(6, 'Tunnel Trouble'), 'wynn'),
      pair(stop('Alekin', [-127, 68, -1638]), stop('Detlas 马车', [377, 71, -1631]),
        '马车', '马车位于 Detlas 西北边，与西门隧道不在同一位置。', quest(16, 'Supply and Delivery'), 'wynn'),
      pair(stop('Nemract 水晶', [99, 43, -2161]), stop('Tempo Town', [-280, 54, -1174], 'below'),
        '水晶', '找 Mysterious Obelisk，点水晶就能来回传送。', quest(25, 'Tempo Town Trouble'), 'obelisk'),
      pair(stop('猪人峡谷', [-819, 94, -1165]), stop('Troms', [-819, 94, -1045], 'below'),
        '密道', '第一次还得自己进 Troms，在城里接任务，做完才能抄近道。', quest(57, 'The Passage'), 'passage'),
    ],
  },
  network('海船', 'Seaskipper', '这里只画三大港之间的航线。右键船中央的告示牌选目的地，去小岛也在这里买票。', [
    stop('Nemract 港', [188, 36, -2272], 'below'), stop('Selchar 港', [97, 36, -3062]),
    stop('Llevigar 港', [-1942, 36, -4219]),
  ], null, 'boat'),
  network('Nexus', '经 The Nexus 中转', '从入口进入 The Nexus，再选另一座城的出口。虚线表示中转关系。', [
    stop('Nemract Nexus', [160, 36, -2214], 'below'), stop('Selchar Nexus', [72, 36, -3110]),
    stop('Llevigar Nexus', [-1930, 77, -4475]), stop('Mage Island', [890, 36, -2790], 'below'),
    stop('Pirate Cove', [-675, 35, -3140], 'below'),
  ], quest(59, 'The Order of the Grook'), 'nexus'),
  network('飞艇', '飞艇', '两边都找 Calo。Detlas 要上机场顶层，Cinfras 这头在城外的 Letvus Airbase。', [
    stop('Detlas 机场', [415, 82, -1515], 'below'), stop('Cinfras 机场', [-205, 105, -4921]),
  ], quest(75, 'Flight in Distress'), 'airship'),
  {
    label: '东 Gavel',
    routes: [
      stop('Aldorei', [-479, -4546], 'below', quest(78, "Aldorei's Secret Part II")),
      stop('Thesead', [770, -5043], 'below', quest(88, 'The Hidden City')),
      stop('Rodoroc', [1101, -5136], 'above', quest(91, 'Dwarves and Doguns Part I')),
      stop('Ahmsord', [1010, -4554], 'below', quest(96, 'Recipe for Disaster')),
    ].map(to => ({
      ...pair(cinfras, to, 'Juggler', '在 Cinfras 找 Juggler 传送，为单向路线。落点按城镇示意。', to.quest, 'juggler'),
      oneWay: true,
    })),
  },
  network('Fruma 地铁', 'Fruma Underground', '先做 Off the Rails，再看两端车站的主线进度。图上标的是城镇和营地范围。', [
    stop('Timasca', [-1719, 29, -567], 'below', underground),
    stop('Fort Torann', [-1917, -1638], 'above', quest(104, 'A Journey Home')),
    stop('Espren', [-2029, -988], 'above', quest(105, 'A New Beginning')),
    stop('西部营地', [-2021, -775], 'below', underground),
    stop('Hyloch', [-1366, -1266], 'above', quest(116, 'Overture to Despair')),
    stop('Aelumia Citadel', [-1640, -774], 'above', quest(118, 'Ensemble of Hope')),
  ], underground, 'fruma'),
]
