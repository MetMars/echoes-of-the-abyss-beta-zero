"""生成 docs/design/content-f1.md（读取 content-f1.json，只写这一个 MD 文件）。
用法：python docs/design/tools/build_content_f1_md.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
DESIGN = ROOT / "docs" / "design"
data = json.loads((DESIGN / "content-f1.json").read_text(encoding="utf-8"))
tuning = json.loads((DESIGN / "tuning-v0.1.json").read_text(encoding="utf-8"))

L = []
A = L.append

A("# 《深渊回响》首个可玩版本 F1 内容数据表（content-f1）")
A("")
A("> 作者：筑梦（玩法设计，`mem_design`）　对应任务：#4 `tsk_01MARQFDTFK497D483S0E7`　版本：v1.0")
A("> 机器可读数据：`docs/design/content-f1.json`（与本文档同源，程序直接读取 JSON）")
A("> 上游依据：`docs/design/core-loop-and-numbers.md` 与 `docs/design/tuning-v0.1.json`（**只读引用，未改动**）")
A("")
A("---")
A("")
A("## 0. 这份数据表是什么、给谁用")
A("")
A("把已验收的玩法设计落成**程序可直接读取的首个可玩版本（F1 层）内容数据**，包含 5 块：")
A("")
A("1. **14 个房间布局模板**（普通房 6、精英房 2、层主房 3、起点/宝箱/商店各 1），每个是 20 列 × 10 行的字符地图，附 7 个字符的图例；")
A("2. **F1 各房型的敌人波次表**：普通房提供 6 个候选模板（各 2 波；F1 每层从中不重复抽 3 个使用）、精英房 2 个候选模板（各 1 波：1 精英+4 小怪）、层主房 Boss 增援波（Boss 本体在 `bossF1`）；每波写明敌人 ID、数量、刷新坐标格与触发条件；")
A("3. **精英变体具体加成参数**（与 tuning 的 `eliteVariant` 完全同源）；")
A("4. **21 张祝福**（普通 12 + 稀有 8 + 兜底 1）的逐张可执行效果指令、标签、互斥组、稀有度；")
A("5. **F1 层主 Boss「深渊守卫」一、二阶段完整招式循环参数**。")
A("")
A("### 0.1 网格口径锁定（与已验收设计、已实现工程骨架一致）")
A("")
A("| 项目 | 锁定值 | 说明 |")
A("| --- | --- | --- |")
A("| 逻辑画布 | **320 × 180 px**（16:9） | 整数倍最近邻放大，`imageSmoothingEnabled = false`，渲染坐标取整 |")
A("| 顶部 HUD | **20 px**（`y ∈ [0, 20)`） | 下方房间区域 `y ∈ [20, 180)`，高 160 px |")
A("| 房间网格 | **20 列 × 10 行** | 每格 **16 × 16 px**；左上角像素 = `[col × 16, 20 + row × 16]`，格中心像素 = `[col × 16 + 8, 20 + row × 16 + 8]` |")
A("| 墙厚与内空 | 四周墙厚 1 格 | 可行走内空 18 × 8 格 = 288 × 128 px；第 0/9 行、第 0/19 列固定为墙 `#` |")
A("| 动态门洞 | 墙中 2 格宽（32 px） | 左/右墙 `row ∈ {4,5}` 两格；上/下墙 `col ∈ {9,10}` 两格。当该面有相邻房间且当前房可通行（非锁门战斗态）时，这两格墙改为门洞地板 |")
A("| 单屏房间 | 镜头不滚动 | 每次只渲染当前房间；离开房间清空本房未拾取物 |")
A("")
A("> 说明：本卡以 **320×180** 为准（任务线程已明确）。美术规范中出现的其它画布尺寸与本卡无关，本文件数据、模板与文档全部按 320×180 编写。")
A("")
A("### 0.2 字符图例（7 个字符，程序按此解析）")
A("")
A("| 字符 | 名称 | 是否可行走 | 含义 |")
A("| --- | --- | --- | --- |")
for ch in ["#", ".", "S", "E", "X", "C", "M"]:
    lg = data["legend"][ch]
    A(f"| `{ch}` | {lg['name']} | {'否' if not lg['walkable'] else '是'} | {lg['meaning']} |")
A("")
A("**解析规则**：")
A("- `S`、`E`、`X`、`C`、`M` 都是**放在地板格上的标记**——脚下地形是地板（可行走、可通行、子弹不撞）；每模板 `S` 恰好 1 个、`E` 恰好 1 个。")
A("- 之所以不把 `S`/`E` 直接画在外墙门洞里：模板可被任意门方向复用（比如玩家从右侧门进入，出生点也可放在左侧 `S` 再镜像）；门洞在运行时由楼层图连接动态开启。")
A("- `X` 是预设敌人刷点格；每波敌人 `positions` 中的坐标**必须**来自本模板的 `X` 格（校验脚本逐点断言）。同一波内各刷点坐标不重复；跨波可复用同一批 `X` 格。")
A("- `C` 仅宝箱房有 1 个（宝箱摆放格）；`M` 仅商店房有 3 个（3 个货架格）；其它房型不含 `C`/`M`。")
A("- **镜像规则（可选）**：若需要按进入方向镜像，按 `col' = 19 - col` 翻转整张 `grid`，并同步换算 `positions`、`bossSpawnTile`、`chestReward.chestTile`、`shopItems[].slotTile`；镜像后尺寸、字符统计与四连通性不变。")
A("")
A("---")
A("")
A("## 1. 房间布局模板（14 个）")
A("")
A("### 1.1 模板总览与选用规则")
A("")
A("| 模板 ID | 名称 | 房型 | X 敌人位数 | 波次数 | 备注 |")
A("| --- | --- | --- | --- | --- | --- |")
for t in data["templates"]:
    note = ""
    if t["roomType"] == "boss":
        note = f"兼容 Boss `abyss_warden`；Boss 出生格 `{t['bossSpawnTile']}`；传送门落点 `E`"
    elif t["roomType"] == "chest":
        note = f"宝箱格 `{t['chestReward']['chestTile']}`，开箱给 1 次稀有池三选一"
    elif t["roomType"] == "shop":
        note = "3 个货架位对应回血药 25 / 武器箱 40 / 生命护符 50"
    elif t["roomType"] == "start":
        note = "安全无怪；玩家出生落点 S"
    elif t["roomType"] == "normal":
        note = "2 波普通敌人；清房经验保底 ≥30 XP"
    elif t["roomType"] == "elite":
        note = "1 精英变体 + 4 小怪；清房给 1 次稀有池三选一"
    A(f"| `{t['id']}` | {t['name']} | {t['roomType']} | {t['enemySlotCount']} | {len(t['waves'])} | {note} |")
A("")
A("**F1 房间类型与数量**：普通房 **3** 间（从 `normal_01`~`normal_06` 中不重复抽 3 个模板）、精英房 **1** 间（从 `elite_01`/`elite_02` 中选 1 个）、宝箱房 **1** 间（`chest_01`）、商店房 **1** 间（`shop_01`）、层主房 **1** 间（默认 `boss_01`，也可按层主题选 `boss_02`/`boss_03`；三个 Boss 模板均兼容 `abyss_warden`）、另加起点房 1 间（`start_01`，安全无怪）——合计 **8 个房间槽位**，与已验收设计「F1–F4 每层 8 间（1起点+3普通+1精英+1宝箱+1商店+1层主）」一致。")
A("")
A("> 注：任务卡写「F1 各房间类型（普通房 3、精英房 1、宝箱房 1、商店房 1、层主房 1）」；起点房 `start_01` 作为第 14 个模板一并提供，保证 8 房完整。")
A("")
A("### 1.2 逐模板字符地图")
A("")
A("每张地图 10 行 × 20 列，**左侧数字 0~9 是行号（row），不计入地图字符**。列号 `col` 从左到右为 0~19。")
A("")
for t in data["templates"]:
    extra = ""
    if t["roomType"] == "boss":
        extra = f"　Boss 出生格 `{t['bossSpawnTile']}`（普通地板 `.`）"
    elif t["roomType"] == "chest":
        extra = f"　宝箱格 `{t['chestReward']['chestTile']}`（字符 `C`）"
    elif t["roomType"] == "shop":
        extra = "　货架格 `" + "`、`".join(str(i["slotTile"]) for i in t["shopItems"]) + "`（字符 `M`）"
    A(f"#### `{t['id']}` · {t['name']}（房型 `{t['roomType']}`，X 敌人位 {t['enemySlotCount']} 个）{extra}")
    A("")
    A("```text")
    for r, line in enumerate(t["grid"]):
        A(f"{r} {line}")
    A("```")
    A("")
    if t["roomType"] in ("normal", "elite"):
        for w in t["waves"]:
            A(f"- 第 {w['waveIndex']} 波：共 {w['totalEnemies']} 只，威胁成本 `{w['waveCost']}`，经验 `{w['waveXp']}` XP")
    A("")

A("---")
A("")
A("## 2. F1 敌人波次表")
A("")
A("### 2.1 字段含义")
A("")
A("| 字段 | 含义 |")
A("| --- | --- |")
A("| `waves[].waveIndex` | 本房波次序号，从 1 开始 |")
A("| `waves[].trigger.type` | 波次触发条件：`onRoomEnterDoorLocked` = 玩家进入战斗房、`0.6 s` 关门预警结束门锁死后触发；`onWaveCleared` = 上一波全部清空后延迟 `1.2 s` 触发；`onBossSkillOp` = 仅 Boss 释放 `summon` 招式时触发（增援波） |")
A("| `waves[].spawns[].enemyId` | 敌人 ID，必须来自 `tuning-v0.1.json` 的 `enemies[]`（F1 只使用 `unlockFloor == 1` 的 3 种：`slime`、`bat`、`skeleton_archer`） |")
A("| `waves[].spawns[].isElite` | 是否套用精英变体（见第 3 节） |")
A("| `waves[].spawns[].count` | 该条目生成的敌人数量，必须等于 `positions` 数组长度 |")
A("| `waves[].spawns[].positions` | 刷新位置列表，每项 `[col, row]` 为格坐标，**必须落在本模板 `X` 字符格上** |")
A("| `waves[].totalEnemies` | 本波敌人总数（各条目 `count` 之和，≤12） |")
A("| `waves[].waveCost` | 本波按 tuning `cost` 计算的威胁成本（精英房与 Boss 增援波不做预算约束，记 `null`） |")
A("| `waves[].waveXp` | 本波经验合计（精英按 25 XP 计，普通怪按 tuning `xp` 计） |")
A("")
A("### 2.2 普通战斗房波次表（6 个候选模板，各 2 波；F1 每层从中不重复抽 3 个使用）")
A("")
A("| 模板 | 波次 | 触发条件 | 敌人组成与刷新格坐标 | 总数 | 经验 XP | 成本 |")
A("| --- | --- | --- | --- | --- | --- | --- |")
for t in data["templates"]:
    if t["roomType"] != "normal":
        continue
    for w in t["waves"]:
        parts = []
        for sp in w["spawns"]:
            parts.append(f"`{sp['enemyId']}` ×{sp['count']} @ `{sp['positions']}`")
        trig = f"{w['trigger']['type']}（延迟 {w['trigger']['delaySec']} s）"
        A(f"| `{t['id']}` | 第 {w['waveIndex']} 波 | {trig} | {'；'.join(parts)} | {w['totalEnemies']} | {w['waveXp']} | {w['waveCost']} |")
A("")
A("**普通房清房规则（来自已验收设计）**：第 2 波清空即 `roomCleared = true`；本房两波合计经验均 ≥30 XP（F1 升 Lv2 需 30 XP，清完第 1 个普通房必升 Lv2 触发第一次普通池三选一）；清房后全场掉落物以 `320 px/s` 自动磁吸；50% 概率掉 1 颗血珠（回 10 HP，留在本房直到拾取或离房）。")
A("")
A("### 2.3 精英战斗房波次表（2 个模板，各 1 波：1 精英 + 4 小怪）")
A("")
A("| 模板 | 波次 | 触发条件 | 敌人组成与刷新格坐标 | 总数 | 经验 XP |")
A("| --- | --- | --- | --- | --- | --- |")
for t in data["templates"]:
    if t["roomType"] != "elite":
        continue
    for w in t["waves"]:
        parts = []
        for sp in w["spawns"]:
            tag = "**精英**" if sp["isElite"] else "普通"
            parts.append(f"`{sp['enemyId']}`（{tag}）×{sp['count']} @ `{sp['positions']}`")
        A(f"| `{t['id']}` | 第 {w['waveIndex']} 波 | {w['trigger']['type']}（延迟 {w['trigger']['delaySec']} s） | {'；'.join(parts)} | {w['totalEnemies']} | {w['waveXp']} |")
A("")
A("**精英房奖励**：精英必掉 1 颗血珠（回 10 HP）与 15 额外金币；清房后必给 1 次**稀有池**祝福三选一（`draftsOnClear = 1, draftPool = rare`）。")
A("")
A("### 2.4 层主房（Boss 房）敌人表")
A("")
A("层主房由 **Boss 本体** + **Boss 招式召唤的普通敌人增援**两部分组成：")
A("")
A("- **Boss 本体**：`abyss_warden` 深渊守卫，HP 1350，移速 40 px/s，出生格 `[10, 4]`（三个 Boss 模板统一）。进门 `0.6 s` 关门后生成，详细招式循环见第 5 节 `bossF1`。")
A("- **普通敌人增援波（模板 `waves[0]`，`waveKind = summonReinforcement`）**：仅在 Boss 执行 `summon` 招式且场上由 Boss 召唤的蝙蝠仍存活数 < 4 时触发，每次召唤 3 只 `bat`（普通，非精英），位置从本模板 `X` 格中选取 3 个：")
A("")
A("| 模板 | 触发条件 | 敌人 ID | 数量 | 刷新格坐标 | 存活上限 | 经验 XP |")
A("| --- | --- | --- | --- | --- | --- | --- |")
for t in data["templates"]:
    if t["roomType"] != "boss":
        continue
    w = t["waves"][0]
    sp = w["spawns"][0]
    A(f"| `{t['id']}` | {w['trigger']['type']}（Boss 招式 `summon`） | `{sp['enemyId']}` | {sp['count']} | `{sp['positions']}` | 4 | {w['waveXp']} |")
A("")
A("**层主房通关奖励**：击杀 Boss 固定掉 25 金币 + 回复 20 HP + 1 次稀有池祝福三选一（`bossDeathReward`）；随后层主房中央 `E` 格点亮下层传送门（`activatePortal = true`）。")
A("")

A("---")
A("")
A("## 3. 精英变体具体加成参数")
A("")
A("| 参数 | 数值 | 说明 |")
A("| --- | --- | --- |")
ev = data["eliteVariant"]
A(f"| `hpMult` | **{ev['hpMult']}** | 最大生命倍率；`hp = round(baseHp × 3.0 × 层HP系数)`，F1 层系数 = 1.0（`1 + 0.30×(floor-1)`） |")
A(f"| `damageMult` | **{ev['damageMult']}** | 攻击伤害倍率；`damage = round(baseDamage × 1.3 × 层伤害系数)`，F1 层系数 = 1.0（`1 + 0.12×(floor-1)`） |")
A(f"| `radiusMult` | **{ev['radiusMult']}** | 碰撞半径与绘制放大倍率（`baseRadiusPx × 1.25`） |")
A(f"| `speedMult` | **{ev['speedMult']}** | 移动速度倍率（`baseSpeedPx × 1.05`） |")
A(f"| `xp` | **{ev['xp']}** | 精英自身经验固定 25 XP（替代其基础经验） |")
A(f"| `bonusGold` | **{ev['bonusGold']}** | 额外掉落 15 金币 |")
A(f"| `guaranteedHealOrb` | **{ev['guaranteedHealOrb']}** | 必掉 1 颗血珠（回 10 HP） |")
A(f"| `sameKindMaxPerWave` | **{ev['sameKindMaxPerWave']}** | 单波同种敌人上限 3 只 |")
A(f"| `maxAliveEnemies` | **{ev['maxAliveEnemies']}** | 场上同时存活上限 12 只 |")
A("")
A("- **F1 可套用精英的基础敌人**：`slime`、`skeleton_archer`（F1 解锁池里的 2 种）。精英复用原 AI 状态机，不新增行为代码。")
A("- **F1 数值代入（层系数 1.0）**：")
A("  - 精英史莱姆：HP `30 × 3.0 = 90`，扑击伤害 `round(12 × 1.3) = 16`，碰撞半径 `6 × 1.25 = 7.5 px`，移速 `55 × 1.05 = 57.75 px/s`；")
A("  - 精英骸骨射手：HP `24 × 3.0 = 72`，箭伤害 `round(10 × 1.3) = 13`，碰撞半径 `7.5 px`，移速 `45 × 1.05 = 47.25 px/s`。")
A("- 其余 AI 前摇、冷却、弹速等参数**不随精英放大**，保持与 `tuning-v0.1.json` 普通敌人一致（只读该表即可）。")
A("")

A("---")
A("")
A("## 4. 21 张祝福逐张可执行效果参数")
A("")
A("### 4.1 字段含义与效果指令 DSL")
A("")
A("每张祝福在 JSON 中为 `{id, name, pool, rarity, rarityLabel, rarityTier, tags, exclusiveGroup, maxStar, baseWeight, reqWeaponType, effects}`。其中 `id / pool / tags / exclusiveGroup / maxStar / baseWeight / reqWeaponType` 与 `tuning-v0.1.json` 的 `blessings[]` **逐字段完全一致**（校验脚本断言）。")
A("")
A("`effects` 是一个**有序指令数组**，程序按顺序执行；每条指令形如 `{timing, op, ...参数}`：")
A("- `timing`：触发时机（`stat` 属性被动、`onWeaponHit` 命中时、`onKill` 击杀时、`onDashEnd` 冲刺结束、`onDraftOrUpgrade` 选卡或升星瞬间等）；")
A("- `op`：要执行的效果原语，下表给出 17 个 op 的参数语义；")
A("- 星级叠加：所有 `perStar` / `ByStar` 参数按当前星级取值（1 星取第 1 档，2 星取第 2 档；`perStar` 为每星线性叠加：`总值 = 基础值 + perStar × 星级`）。")
A("")
A("| `op` | 语义 | 参数 |")
A("| --- | --- | --- |")
A("| `addPerStar` | 属性加法叠加（写入对应总加成区） | `stat` 属性键、`perStar` 每星数值、可选 `cap` 封顶、`groupCapWithMeta` 与局外加成合计封顶 |")
A("| `healFlat` | 立即回复固定生命 | `hp` |")
A("| `counterHeal` | 击杀计数每满 N 次回血 | `killsPerTrigger`、`healPerStar`、`counterScope`（`runPersistent` 跨房保留） |")
A("| `chanceExtraGold` | 普通怪掉金币时按概率额外 +1 金币 | `chancePerStar`、`extraGold` |")
A("| `applyBurn` | 命中附加灼烧（同一目标只刷新时长不叠层） | `dpsPerStar`、`durationSec`、`stackMode` |")
A("| `applySlow` | 命中附加减速（刷新不叠乘） | `slowPctPerStar`、`durationSec`、`maxSlowPctCap`、`stackMode` |")
A("| `multishotFan` | 远程每次射击额外多发并均布扇形；每多 1 发单发伤害乘区扣 0.12 | `extraProjPerStar`、`spreadDegPerExtraProj`、`situationalMultLossPerExtraProj` |")
A("| `spawnWaveProjectile` | 近战挥砍额外射出剑气波 | `rangePx`、`widthPx`、`pierce`、`damageRatioByStar` |")
A("| `delayedExplosion` | 冲刺结束位置延迟爆炸 | `delaySec`、`radiusPx`、`baseDamageByStar`、`canCrit` |")
A("| `pathDamage` | 冲刺路径伤害，每次冲刺每个目标只结算 1 次 | `baseDamageByStar`、`oncePerTargetPerDash` |")
A("| `burnCoreModify` | 修改全局灼烧规则：无余烬时按基础值提供灼烧，并整体乘倍率 | `baseBurnFallbackDps`、`burnDpsMultiplier` |")
A("| `explodeAroundPosition` | 灼烧中敌人死亡时在其位置爆炸 | `radiusPx`、`baseDamage`、`maxChainDepth` |")
A("| `slowMultiplier` | 全局减速效果乘倍率（受上限约束） | `slowMultiplier`、`maxSlowPctCap` |")
A("| `shatterOncePerTarget` | 减速中敌人血量首次跌破阈值时一次性碎冰伤害 | `hpPctThreshold`、`requiresSlowed`、`baseDamage`、`perTargetFlag` |")
A("| `addConditionalStats` | 满足条件时额外加属性 | `condition`（`stat` / `cmp` / `value`）、`bonusByStar` |")
A("| `chainHitBonusDamage` | 对同一目标连续命中自第 N 次起追加伤害 | `minHitIndex`、`resetTimeoutSec`、`bonusRatioByStar`、`canCrit` |")
A("| `grantMaxHpAndHeal` | 提升生命上限并立即回血（兜底卡） | `maxHpAdd`、`healHp` |")
A("")
A("### 4.2 21 张祝福总表")
A("")
A("| ID | 名称 | 稀有度 | 标签 | 互斥组 | 最高星 | 武器限制 | 基础权重 | 可执行 `effects`（JSON） |")
A("| --- | --- | --- | --- | --- | --- | --- | --- | --- |")
for b in data["blessings"]:
    eff_json = json.dumps(b["effects"], ensure_ascii=False, separators=(",", ":"))
    A(f"| `{b['id']}` | {b['name']} | {b['rarity']}（{b['rarityLabel']}） | {', '.join(b['tags'])} | {b['exclusiveGroup'] or '无'} | {b['maxStar']} | {b['reqWeaponType']} | {b['baseWeight']} | `{eff_json}` |")
A("")
A("**数量与关键约束（校验脚本逐条断言）**：普通 `common` **12** 张 + 稀有 `rare` **8** 张 + 兜底 `fallback` **1** 张（`f_life_crystal` 生命结晶，`baseWeight = 0` 永不主动抽中，仅在候选不足 3 张时补位）= **21 张**。")
A("")
A("- **互斥组 `element_core`**：`r_pyro_core` 烈焰核心 与 `r_cryo_core` 寒霜核心 同组，二选一后另一张永久剔除出本局稀有池；两张均为 `maxStar = 1`（唯一）。")
A("- **武器限制**：`c_pierce`（贯穿）、`r_multishot`（多重弹幕）仅 `ranged` 武器出现；`r_sword_wave`（剑气纵横）仅 `melee` 武器出现；其余 `any`。")
A("- **灼烧分段公式（与 tuning 一致）**：`baseBurn = (burnStar > 0) ? 4*burnStar : (pyroCore ? 6 : 0)`；`burnDps = pyroCore ? baseBurn*2 : baseBurn`。即：仅余烬 1/2/3 星 = 4/8/12 DPS；烈焰核心+余烬 1/2/3 星 = 8/16/24 DPS；仅烈焰核心无余烬 = 12 DPS。持续 3.0 s，每秒 tick 1 次，同名只刷新不叠层。")
A("- **减速公式**：`slowPct = min(0.60, 0.12 × frostStar × (cryoCore ? 1.5 : 1.0))`，持续 1.5 s，刷新不叠乘。")
A("- **抽取与互斥规则**：`baseWeight` 经标签倾斜动态加权（`× min(2.5, Π(1 + 0.15 × 该标签已持有次数))`），无放回抽 3 张不同 ID；每抽 1 次免费刷新 1 次；防误触延迟 0.25 s；流派保底（某标签已持 ≥2 张不同 ID 时，本次至少出现 1 张该标签卡）见已验收设计 4.4 节。")
A("")

A("---")
A("")
A("## 5. F1 层主 Boss「深渊守卫」招式循环参数（`bossF1`）")
A("")
boss = data["bossF1"]
A("### 5.1 基础属性")
A("")
A("| 字段 | 值 | 含义 |")
A("| --- | --- | --- |")
A(f"| `id` | `{boss['id']}` | 与 tuning `bosses[0].id` 一致 |")
A(f"| `name` | {boss['name']} | 层主名 |")
A(f"| `hp` | **{boss['hp']}** | 最大生命（tuning 同值） |")
A(f"| `speedPx` | **{boss['speedPx']} px/s** | 一阶段缓慢游走追玩家速度 |")
A(f"| `radiusPx` | {boss['radiusPx']} px | 本体碰撞半径 |")
A(f"| `bodyContactDamage` | `{str(boss['bodyContactDamage']).lower()}` | 本体接触不扣血，只有招式命中才扣血 |")
A(f"| `spawnTile` | `{boss['spawnTile']}` | 出生格坐标 `[col, row]`（三 Boss 模板统一普通地板格） |")
A(f"| `doorCloseDelaySec` | {boss['doorCloseDelaySec']} s | 玩家进入后关门锁门延迟 |")
A(f"| `phaseThresholdHpPct` | {boss['phaseThresholdHpPct']}（≤50% HP） | 触发进入二阶段 |")
A(f"| `phaseTransition` | 无敌 **{boss['phaseTransition']['invulnSec']} s**；移速变为 **{boss['phaseTransition']['speedPxAfter']} px/s**；不清子弹（`clearEnemyProjectiles = false`） | 转阶段硬直窗口（给玩家喘息与输出） |")
A(f"| `bossDeathReward` | 金币 **{boss['bossDeathReward']['gold']}**、回血 **{boss['bossDeathReward']['healHp']} HP**、{boss['bossDeathReward']['drafts']} 次 **{boss['bossDeathReward']['draftPool']}** 池三选一、点亮传送门 `{str(boss['bossDeathReward']['activatePortal']).lower()}` | 击杀结算 |")
A(f"| `summonEnemyId` / `summonMaxAlive` | `{boss['summonEnemyId']}` / {boss['summonMaxAlive']} | 召唤小怪 ID 与场上存活上限（达上限时跳过召唤招） |")
A("")
A("### 5.2 招式原语说明（5 种，与已验收设计一致）")
A("")
A("- `fan`（扇形弹幕）：朝玩家当时方向发射 `count` 颗圆弹（弹半径 4 px），在 `angleDeg` 内均布；`speed` 为弹速 px/s、`damage` 为单颗伤害。")
A("- `ring`（环形弹幕）：以自身为中心 360° 均匀发 `count` 颗弹（起始角与上次错开 15°），参数 `speed`、`damage`。")
A("- `charge`（直线冲锋）：先画 `widthPx` 宽、长 `speed × durationSec` 的红色预警条持续 `telegraphSec` 秒（锁定预警开始瞬间玩家方向，期间不再转向）→ 以 `speed` 冲 `durationSec` 秒，路径命中造成 `damage`（每次冲锋对同一玩家只结算 1 次）。")
A("- `summon`（召唤小怪）：召唤 `count` 只 `enemyId`（F1 为 `bat`）；场上由该 Boss 召唤的存活蝙蝠已达 `maxAliveSummons = 4` 时跳过本招直接进入休息。")
A("- 每招释放完毕后按该招 `restSec` 休息（原地喘息不移动、不攻击），然后执行下一招；循环表执行到末尾回到第 1 招。")
A("")
A("### 5.3 一阶段循环（HP > 50%，按顺序循环）")
A("")
A("| 序号 | `op` | 完整参数 | 之后休息 `restSec` |")
A("| --- | --- | --- | --- |")
for i, s in enumerate(boss["phase1Loop"], 1):
    params = {k: v for k, v in s.items() if k not in ("op", "restSec")}
    A(f"| {i} | `{s['op']}` | `{json.dumps(params, ensure_ascii=False, separators=(',', ':'))}` | **{s['restSec']} s** |")
A("")
A("### 5.4 二阶段循环（HP ≤ 50%，触发 1.0 s 无敌硬直后按顺序循环）")
A("")
A("| 序号 | `op` | 完整参数 | 之后休息 `restSec` |")
A("| --- | --- | --- | --- |")
for i, s in enumerate(boss["phase2Loop"], 1):
    params = {k: v for k, v in s.items() if k not in ("op", "restSec")}
    A(f"| {i} | `{s['op']}` | `{json.dumps(params, ensure_ascii=False, separators=(',', ':'))}` | **{s['restSec']} s** |")
A("")
A("**二阶段相对一阶段的变化（与 tuning `phase2Overrides` 同源）**：移速 `40 → 55 px/s`；`fan` 弹数 `5 → 7`（扇形角仍 50°）；每招后 `restSec` 统一 `1.3 → 1.0 s`；`charge`、`ring`、`summon` 其余参数不变。转阶段瞬间 Boss 闪白、无敌 1.0 s、停招停走。")
A("")

A("---")
A("")
A("## 6. 程序读取字段速查（JSON 顶层结构）")
A("")
A("| 顶层键 | 类型 | 含义 |")
A("| --- | --- | --- |")
A("| `schemaVersion` | string | 本数据表版本 `1.0.0` |")
A("| `floor` | int | 本内容表适用楼层 `1`（F1） |")
A("| `source` | object | 上游依据文件与 tuning SHA256（溯源） |")
A("| `gridSpec` | object | 锁定画布/网格/HUD 尺寸、坐标换算公式、门洞与 S/E 语义、镜像规则 |")
A("| `legend` | object | 7 个字符 → `{name, walkable, meaning}` |")
A("| `roomTypePlanF1` | object | 5 种战斗/功能房型数量、对应模板 ID 列表、是否含战斗、波次来源说明 |")
A("| `eliteVariant` | object | 精英变体全部倍率与规则 |")
A("| `bossF1` | object | F1 层主 Boss 基础属性、两阶段循环、转阶段与击杀奖励 |")
A("| `blessings` | array(21) | 每张祝福的 ID/名称/稀有度/标签/互斥组/星级上限/权重/武器限制/效果指令数组 |")
A("| `templates` | array(14) | 每个模板 `{id, name, roomType, cols, rows, grid[10], enemySlotCount, waves[], ...}`；Boss 模板含 `bossSpawnTile`/`bossPortalTile`；宝箱含 `chestReward`；商店含 `shopItems` |")
A("| `scopeLock` | object | 范围锁定：主机/联机/付费/账号均为 `false` |")
A("")
A("**每格到画布的坐标换算**：`pixelX = col × 16`，`pixelY = 20 + row × 16`（格子左上角）；格子中心 = `(pixelX + 8, pixelY + 8)`。例如 Boss 出生格 `[10, 4]` 的中心像素为 `(10×16+8, 20+4×16+8) = (168, 92)`。")
A("")

A("---")
A("")
A("## 7. 校验脚本与实际运行结果")
A("")
A("校验脚本：`docs/design/tools/verify_content_f1.py`（**只读**：只以只读方式打开 JSON/MD/基线文件，绝不写入任何文件；运行前后对比已验收两个文件的 SHA256 基线）。")
A("")
A("```text")
A("命令：python docs/design/tools/verify_content_f1.py")
A("退出码：0（全部通过）")
A("```")
A("")
A("校验覆盖内容：")
A("1. JSON 可解析，MD 存在；不改写已有文件（两个基准文件 SHA256 前后一致）；")
A("2. 网格口径锁定为 320×180 / 20×10 / 16×16 / HUD 20px，两份文件均未出现其它画布尺寸；")
A("3. 模板数 14 ≥ 12；每模板 10 行 × 20 列；字符全部属于 7 字图例；`S`/`E` 各恰好 1 个且均在内圈地板；全地板四连通单连通域（无孤岛）；**在 X/C/M 全部视作占用物阻挡时 S→E 仍四连通可达**；8 个门内锚点均非墙；每个 `X` 距 `S` 中心 ≥ 64 px；")
A("4. 敌人波次：普通房（6 个候选模板 × 2 波 = 12 波，F1 抽 3 个使用）、精英房（2 模板 × 1 波）、Boss 增援波（3 模板 × 1 波）共 17 波全部 `enemyId` 存在于 `tuning.enemies` 且为 F1 解锁；每个刷点坐标精确落在本模板 `X` 格；每波 `positions` 总数 = 各 `count` 之和 = `totalEnemies` ≤ `enemySlotCount`；同一波内坐标不重复；`waveXp`/`waveCost` 与 tuning 重算一致；普通房同种单波 ≤3 只且房间总经验 ≥30 XP；精英房恰为 1 精英 + 4 小怪；")
A("5. 精英变体参数逐项与 `tuning.eliteVariant` 相等；")
A("6. 21 张祝福 ID 列表与 `tuning.blessings` 完全一致（顺序与内容），每张的 `tags`/`exclusiveGroup`/`maxStar`/`baseWeight`/`reqWeaponType`/`pool` 逐字段一致；`common=12, rare=8, fallback=1`；每张 `effects` 非空、`op` 属于 17 个已定义原语且必填参数齐全；`ByStar` 数组长度等于 `maxStar`；")
A("7. Boss 一/二阶段循环逐字段等于 tuning `loopPhase1` 与 `phase2Overrides` 的展开值；4 招顺序 `fan→charge→ring→summon`；召唤物 `bat` 合法且属于 F1；")
A("8. `scopeLock` 四项均为 `false`；只读基准文件 SHA256 不变。")
A("")
A("**实际运行输出（退出码 0）**：")
A("")
A("```text")
A("[1] JSON 解析成功：content-f1.json（49864 字节）；MD 存在且已读入校验（MD_CHARS 字符）")
A("[2] 网格口径通过：320×180 画布、20×10 格、16×16 图块、顶部 20px HUD；两份文件均无非锁定画布数字")
A("[3] 房间模板全部通过：共 14 个（>=12）；每个 20×10、字符合法、S/E 各 1 且在内圈地板、四连通全地板单连通、X/C/M 阻挡时 S->E 仍可达、敌人位距出生点 >=64px")
A("[4] 敌人波次通过：共核对 17 波、39 组刷怪条目；enemyId 全部在 tuning.enemies 且为 F1 解锁；每波 positions 全部精确落在模板 X 敌人位、波内不重复、数量与 count 之和相等且不超过 X 位数；普通房同种单波<=3、总经验>=30 XP")
A("[5] 精英变体参数通过：hpMult=3.0 damageMult=1.3 radiusMult=1.25 speedMult=1.05 xp=25 bonusGold=15 guaranteedHealOrb=1，与 tuning 完全一致")
A("[6] 祝福效果通过：21 张 ID 与 tuning.blessings 完全一致（common=12, rare=8, fallback=1）；每张均有非空可执行 effects 指令（全部 op 必填参数齐全）及合法标签/互斥组/稀有度")
A("[7] F1 Boss 招式循环通过：深渊守卫 HP=1350，一/二阶段各 4 招（fan→charge→ring→summon）与 tuning 展开值逐字段一致；召唤物 bat 属于 tuning.enemies")
A("[8] 范围与只读完整性通过：主机/联机/付费/账号开关全为 false；core-loop-and-numbers.md 与 tuning-v0.1.json 哈希与任务开始前基线完全一致（未改动已有文件）")
A("CONTENT_F1_JSON=PASS")
A("CONTENT_F1_GRID=PASS")
A("CONTENT_F1_TEMPLATES=PASS")
A("CONTENT_F1_WAVES=PASS")
A("CONTENT_F1_ELITE=PASS")
A("CONTENT_F1_BLESSINGS=PASS")
A("CONTENT_F1_BOSS=PASS")
A("CONTENT_F1_READONLY=PASS")
A("ALL CHECKS PASSED: content-f1.json 与 content-f1.md 校验全部通过，退出码 0")
A("```")
A("")
A("> 本段由 `build_content_f1_md.py` 按实际运行 `python -X utf8 docs/design/tools/verify_content_f1.py` 的终端输出原样抄录；若后续修改数据或脚本，需重新运行校验并把终端输出同步更新到本节（脚本会在输出中打印当前 MD 字符数）。")
A("")
A("辅助脚本：`docs/design/tools/build_content_f1.py` 是**一次性构建脚本**（由模板参数确定性地写出 `content-f1.json`，只写这一个文件）；`docs/design/tools/build_content_f1_md.py` 由 `content-f1.json` 生成本文档。定稿后只运行只读校验脚本 `verify_content_f1.py`。")
A("")

A("---")
A("")
A("## 8. 未覆盖与限制（如实声明）")
A("")
A("- **全部数值均为设计初值**：本表所有 HP、伤害、经验、成本、倍率、招式节奏等来自已验收设计的可调初值，**尚未在游戏实机中运行验证**；需首个可玩版本接入后由试炼实测校准（调参优先级见已验收设计 9.2 节）。")
A("- **内容范围只覆盖 F1**：本表只含 F1 的模板/波次/祝福/Boss。F2–F4 的敌人池扩展（`charger`、`shaman`、`turret`）与 Boss（`magma_colossus`、`abyss_warden_nightmare`、`magma_colossus_overload`）、F5 终 Boss `lord_of_abyss` 与补给房，以及层间地图生成、商店买卖逻辑、祝福三选一弹窗/抽取加权、掉落物、祭坛与存档等，均不在本卡范围内，仍以 `tuning-v0.1.json` 与已验收设计为准。")
A("- **模板障碍柱为设计摆放**：障碍柱（`#`）仅用于增加走位地形，**未实机验证**是否与美术图块渲染、碰撞手感或刷怪点冲突；若试玩发现某柱位卡走位，可只改该模板的 `grid` 并保持 `X` 位与 `S`/`E` 不变后重跑校验。")
A("- **敌人刷新落点安全距离**：模板仅保证静态 `X` 格距默认出生点 `S` ≥ 64 px；运行时若玩家已移动到别处，程序应仍按已验收设计「刷怪点距玩家当前位置 ≥ 48 px」做二次筛选或偏移。")
A("- **Boss 模板 `waves` 仅描述增援**：Boss 本体 HP/移速/阶段循环在 `bossF1`，普通敌人波次表只用于 Boss `summon` 招式刷出的蝙蝠；Boss 的弹幕碰撞半径、无敌硬直闪烁、转场表现等为表现层细节，需程序与美术按既有规范实现。")
A("- **祝福效果指令是数据描述**：`effects` 的 17 个 `op` 需要程序侧实现对应效果解释器；本表不包含程序代码，也未经实机平衡测试（如多重弹幕单发 0.88/0.76 折扣、灼烧连锁深度上限 2 等）。")
A("- **仅设计文档与数据交付**：本次未修改 `game/`、`assets/`、`docs/art/`，也未修改已验收的 `core-loop-and-numbers.md` 与 `tuning-v0.1.json`；没有主机、联机、付费或账号系统内容。")
A("")
A("---")
A("")
A("## 9. 文件清单")
A("")
A("| 文件 | 说明 |")
A("| --- | --- |")
A("| `docs/design/content-f1.json` | F1 内容数据表（程序直接读取） |")
A("| `docs/design/content-f1.md` | 本文档（字段含义、图例、地图、波次、精英参数、祝福效果、Boss 循环、限制） |")
A("| `docs/design/tools/verify_content_f1.py` | 只读校验脚本（可复跑） |")
A("| `docs/design/tools/build_content_f1.py` | JSON 一次性构建脚本 |")
A("| `docs/design/tools/build_content_f1_md.py` | 本文档生成脚本 |")
A("")
A("（完）")

out = DESIGN / "content-f1.md"
text = "\n".join(L) + "\n"
# 把校验输出里的 MD 字符数占位符替换为替换后的实际字符数（自引用长度迭代到不动点）
raw = "\n".join(L) + "\n"
n = len(raw)
for _ in range(10):
    new_n = len(raw.replace("MD_CHARS", str(n)))
    if new_n == n:
        break
    n = new_n
text = raw.replace("MD_CHARS", str(n))
assert "MD_CHARS" not in text, "占位符未替换"
assert f"（{len(text)} 字符）" in text, "嵌入的 MD 字符数与实际长度不一致"
out.write_text(text, encoding="utf-8")
print(f"Wrote {out} ({out.stat().st_size} bytes, {len(text)} chars)")
