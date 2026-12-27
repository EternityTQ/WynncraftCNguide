---
title: 物品界面介绍
icon: dice-d20
---

拿到一件装备时，通常按穿戴需求、面板属性、词条鉴定度的顺序查看即可。

<span id="box"></span>

## 未鉴定物品

标有 `Unidentified` 的装备为未鉴定状态，只能先看到部位和等级段。自用时交给城里的 [Item Identifier](/guide/basesystem/identify.html#如何鉴定)，放入盒子、确认费用并点勾完成鉴定。

![鉴定界面](/assets/img/id3.png)

盒子掉落时内部对应的装备就已经固定，在任何城镇鉴定结果都是同一件，鉴定的随机性只体现在下方词条数值上。

如果打算出售且不想承担鉴定波动的风险，可前往交易市场使用 [Reveal](/guide/commonfunction/trademarket.html#reveal) 揭露名称，保留未鉴定状态直接上架。

## 装备词条

<span id="req"></span>

### 穿戴要求检查

:::warning 要求全绿但装备未生效
先检查装备词条中是否有类似 `-4 Agility` 的扣点属性。**2.2 起，如果一件装备扣除的属性点会导致其他已穿戴装备失效，优先失效的是扣点的这件装备。** 即使它自身没有敏捷要求，也可能因此无法生效。
:::

例如 15 级时头盔栏为空，穿着 <MythicItem mode="inline" name="Omnitread Boots" />（要求 `Agility Min: 10`），当前可计入穿戴需求的敏捷为 12 点。此时戴上带 `-4 Agility` 的 <MythicItem mode="inline" name="Bovine Killer" /> 后，若头盔生效则敏捷只剩 `12 - 4 = 8` 点，不足以穿鞋，因此系统会让**鞋子继续生效、头盔失效**。打开指南针面板看到的敏捷仍为 12 点，容易造成“点数够了”的错觉。

只需在指南针中再加 2 点敏捷，使戴头盔前达到 14 点、扣除后仍剩 10 点，两件装备即可同时生效；没有多余点数时，也可换掉扣点装备或降低鞋子要求。

> 注意区分扣点与百分比词条：`-4 Agility` 扣敏捷点数，`-4% Walk Speed` 只减移速，不影响穿戴需求。

<span id="eye" style="display: block; scroll-margin-top: 8rem"></span>

### 红斜杠眼睛图标（不计入穿戴需求）

词条前的 <SkillPointEye /> 表示**该属性点仍有战斗效果，但不计入装备的穿戴需求**，常见于武器和套装效果。

沿用上面的鞋子例子：如果自身只有 8 点敏捷，手持武器提供了 <SkillPointEye /> `+2 Agility`，战斗时按 10 点计算，但穿鞋判定时只认 8 点，需要再给自身分配 2 点敏捷才能穿戴。换一把加得更多但同样带此图标的武器依然无法满足要求。

### 穿戴要求说明

要求栏出现红字时，对照下表排查即可，无需直接洗点：

| 要求项 | 说明 |
| --- | --- |
| Class Req | 职业限制，例如法师无法使用战士的长矛 |
| Combat Lv. Min | 战斗等级限制，采集或制作副职等级不计入 |
| Quest Req | 任务限制，拿到任务奖励并不一定代表已满足穿戴条件 |
| Strength / Dexterity / Intelligence / Defence / Agility Min | 五维属性最低需求，见[属性点分配与洗点](/guide/basesystem/powder.html#加点与洗点) |

例如开局获得的 `First Steps`，需要完成 Cook Assistant 且战斗等级达到 5 级才能穿戴，差等级时先留包里即可。

更换旧装备后若出现原武器或防具失效，也要检查是否因脱下旧装备少了它提供的属性点（例如旧裤子加了 5 点力量，换掉后武器力量不够）。

下方为本站模拟面板，点击 `Roll` 可模拟鉴定，点击「重置」可恢复查看词条范围；任务要求和套装奖励请以正文和游戏内为准。

<span id="weapon"></span>

### 武器面板

以战士 7 级武器 `Maltic's Old Spear` 为例：

<MythicItem name="Maltic's Old Spear" />

- `Normal Attack Speed` 表示普攻速度，与下方的蓝色品质无关。
- `Neutral Damage` 为中性伤害范围；部分武器还会额外列出地、电、水、火、气属性伤害。
- `Average DPS` 综合了单下伤害和攻速，比较不同攻速的武器时可先用它做粗略参考。
- 这把长矛的力量和灵巧前带有[红斜杠眼睛](#eye)，这 7 点力量与灵巧不计入防具穿戴需求。下方的 `XP Bonus` 适合前期刷怪练级。

例如一把武器每秒 1 次、每次 100 伤害，另一把每秒 2 次、每次 60 伤害，后者基础 DPS 更高（120）。实际对比技能伤害时，还需结合技能倍率、词条加成和怪物防御计算。

### 防具面板

以 12 级头盔 `Bovine Killer` 为例：

<MythicItem name="Bovine Killer" />

防具优先查看顶部的 `Health` 和元素防御。该头盔加地防、扣气防，负的气防意味着受到的气属性伤害会更高，与自身气属性输出无关。

下方的 `-4 Agility` 就是前文[导致头盔自身失效的扣点词条](#req)，与气防是两回事。

<span id="roll"></span>

### 词条百分比与鉴定度

安装 [Wynntils](/guide/mod.html#鉴定度) 后，装备面板会显示多个百分比数字。可以用词条较多的 `Aftershock` 多点几次模拟鉴定观察变化：

<MythicItem name="Aftershock" />

- **`+20% Earth Damage`**：装备实际提供的地属性伤害加成。
- **词条旁的 `[70%]`**：该词条在可鉴定范围内的相对位置（鉴定度），不会额外再增加 70% 地伤。
- **名称旁的百分比**：整件装备的总体鉴定度。判断某件装备是否好用，仍需单独看核心词条。
- **品质旁的 `[3]`**：重鉴定次数计数，影响后续重鉴费用，见[重鉴定费用](/guide/basesystem/identify.html#进行重鉴定)。

同样带负号，`-18% Spell Damage` 会降低技能伤害，而 `-18% Spell Cost` 则是减少技能法力消耗，属于正面效果。查看时需结合后面的词条名称判断。

例如挑经验裤时，总体鉴定度 60% 但 `XP Bonus` 满值的那条，通常比总体 90% 但 `XP Bonus` 最低值的更实用。各词条具体含义见[词条功能介绍](/guide/basesystem/identification.html)，配装方法见[配装思路](/guide/advancesystem/build.html)。

## 装备品质

| 英文 | 常见叫法 |
| --- | --- |
| Normal | 白装 |
| Unique | 独特、黄装 |
| Rare | 稀有、粉装 |
| Legendary | 传奇、蓝装 |
| Fabled | 虚幻、红装 |
| Mythic | 神话、紫装 |

装备品质不直接决定强度。前期换装优先对比武器 DPS、防具血量以及穿戴需求，高等级的黄装通常比几十级前的蓝装更强。

部分装备带有 `Major ID`，会直接改变或强化技能机制，值得留意。获取[神话装备](/guide/advancesystem/mythic.html)后建议先锁定并查价，再决定自用或出售。

## 套装属性

2.2 以后，**套装也拥有各自的品质**。以下方的黄戒指与粉鞋为例，两者均属于 Morph 套装：

<MythicItem name="Morph-Topaz" />

<MythicItem name="Morph-Gold" />

12 级先戴上戒指即可吃到单件属性；25 级五项属性达标后穿上鞋子，两件同时生效时会额外获得 **5% XP Bonus 和 5% Loot Bonus**，不必等满级凑齐全套。

若身上只有这两件 Morph，换掉鞋子后两件套加成也会一并消失，换散件时需将损失的套装属性一并权衡。其他套装的件数与效果可在游戏内查看。

套装奖励中的属性点同样需要留意图标位置：带 <SkillPointEye /> 的点数不能用来满足穿戴要求，判断时需区分单件装备自身加点与套装奖励加点。

## 粉末槽

`Powder Slots` 表示装备可打入粉末的数量。在背包内将光标悬停在装备上，按副手键（默认 `F`）可切换到粉末页面；手持粉末右键装备即可打粉。

武器和防具打粉的效果不同。前期换装频率高，通常没必要把昂贵的粉末打在很快会淘汰的装备上，具体见[粉末系统与粉末技能](/guide/basesystem/powder.html#粉末系统)。

<span id="keep"></span>

## 装备处理建议

- 正在使用的武器手持输入 <Copy>/itemlock</Copy> 锁定；差几级能穿上的装备先[存银行](/guide/commonfunction/storage.html#bank)。
- 实用的经验装、带特殊效果的装备或高鉴定热门装备，先去[交易市场查价](/guide/commonfunction/trademarket.html#value)。标有 `Untradable` 的装备无法交易给玩家。
- 自用不到且市场无人需求的普通装备，回城卖给[铁匠](/guide/npcs.html#blacksmith)。目前版本已不需要靠拆白装积攒修理废料。

## 装备获取途径

- **同等级过渡装**：通过任务书中的 [Cave](/guide/basesystem/cave.html#洞穴) 就近开箱获取，缺某个部位也可直接在市场搜索。
- **固定奖励装备**：可查阅[任务奖励](/quests/valued/valued_quest.html)或前往[地牢](/guide/dungeon.html)门口商店查看。
- **专属掉落装备**：部分市场搜不到的装备需要通过[世界事件](/guide/advancesystem/worldevent.html)或[Boss祭坛](/guide/advancesystem/bossaltar.html)自行刷取。
- **后期常见饰品**：见[传说岛代币与兑换流程](/guide/advancesystem/li.html#奖励)，计算成本时需计入前置几阶饰品的开销。
- **非防具栏强化**：[Aspect](/guide/advancesystem/aspects.html) 与 [Tome](/guide/advancesystem/tome.html) 可强化已有技能或补充额外属性。
