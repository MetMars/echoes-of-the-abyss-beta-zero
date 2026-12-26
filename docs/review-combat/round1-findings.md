# #19 独立只读复核（战斗与数值侧）· round1 偏差清单

- 任务：`tsk_01MARWNBEP84X4A7CKQ37B`（#19「独立只读复核（战斗与数值侧）：武器、祝福、存档、祭坛与数值同源核对」）
- 复核人：织码3（agent-12，`mem_01MARWJT2N6899GK3WK5NK`）
- 复核快照时间：2026-12-26 18:06:37（Asia/Shanghai），文件 lastWriteTime 见 §1
- 复核对象：`game/src/game/{scene,renderer,assets,persistence,tuning,content,blessings,flowSpec,flowUi}.ts`、`game/src/main.ts`、`game/src/core/input.ts`、`game/src/ui/touchControls.ts`（仅看接口引用）、`game/scripts/{verify,content6}.mjs`、`game/README.md`，对照已验收规格 `docs/design/flow-ui-f1.json`、`content-f1.json`、`core-loop-and-numbers.md`、`tuning-v0.1.json`、`tuning-v0.1-addendum.json`、`tuning-v0.1-addendum-2.json`。
- 写范围：只新增本文件（`docs/review-combat/round1-findings.md`）。复核期间未写 `game/`、`assets/`、`docs/design`、`docs/art`、`docs/qa`、`docs/review` 任何文件，未运行会写盘的 `npm run build` / `npm run verify`（只跑 `npx tsc --noEmit` 与把单个模块用 esbuild 打包到 `%TEMP%` 的只读检查）。
- **披露（按主理人 2026-12-26 18:04 在 #19 Thread 的裁定保留）**：本人在 17:59 收到 #10 成员织码的 Thread 分工，于 **18:02:01 写入 `game/src/ui/touchControls.ts`（22,322 字节）**；#19 的分派 18:00 到达，属时序交叉。该文件已在 18:02 交回织码；**自该时刻起 #19 期间未再写 `game/` 任何文件**。主理人裁定独立性可接受，理由：touchControls.ts 属界面/触控模块，落在 #18（织码2）复核范围，与本卡复核的战斗、数值、存档模块没有代码依赖交集。**本卡复核范围不含 touchControls.ts。**（如试炼验收时认为独立性不足，请按主理人裁定退回改派。）
- 状态：**快照 18:06:37 的已确认偏差 10 条（阻断 2／一般 4／建议 4）＋待确认 3 条；已修复 0 条**。本文件是 round1 快照；若后续工作树修复，以追加「复核更新」小节的方式标明时间与证据，不改写上面的快照结论。

## 0. 结论速览

| 编号 | 严重度 | 一句话 | 位置（按引文定位） |
| --- | --- | --- | --- |
| F-01 | 阻断 | 祭坛等级上限与价格用的是占位值 30 起翻倍、最高 5 级；`tuning-v0.1.json` 其实有 `deathAndRestart.metaUpgrades`（最高 3 级，价格 20/40/60、25/50/75、20/40/60），注释「均没有祭坛价格字段、无设计依据」不成立 | `persistence.ts` 的 `PLACEHOLDER_ALTAR_BASE_COST` / `PLACEHOLDER_ALTAR_MAX_RANK` / `altarUpgradeCost` / `sanitizeSave` |
| F-02 | 阻断 | `PATTERN_PARAMS` 12 项仍是代码里的第二份数值表（11 项与 addendum 同值但未读取；`swordWaveSpeedPx=360` 与 addendum-2 的 330 冲突且 360 违反「单步位移 < 6 px」上界） | `tuning.ts` 的 `PATTERN_PARAMS`；`scene.ts` 的 `spawnSwordWave` |
| F-03 | 一般 | `r_pyro_core`「灼烧中敌人死亡→爆炸」永不触发：`killEnemy` 先把 `e.burning=false`，随后才判断 `if (bs.pyroCore && e.burning)` | `scene.ts` 的 `killEnemy` |
| F-04 | 一般 | `r_multishot` 的「每多 1 发单发伤害扣 0.12」没有实现（1 星应 0.88/发、2 星 0.76/发），`extraProjPerStar` 也没读、直接用了 `bs.multishotStar` | `scene.ts` 的 `startRangedAttack` |
| F-05 | 一般 | `r_dash_blast` / `r_dash_slash` 的 `scaleWithDamagePct` 只乘 `1 + bs.damagePct`，漏了 `metaDamagePct`（设计定义 `damagePctTotal` 含永久利刃锤炼） | `scene.ts` 的 `scheduleDashBlast` / `applyDashSlash` |
| F-06 | 一般 | 流派保底换卡是「取权重最高的带标签卡」，规格是「从过滤后可用池中按权重随机取 1 张」 | `blessings.ts` 的 `drawDraftChoices` |
| F-07 | 建议 | `c_crit` 的 `cap: 0.8` 没被应用（`cap` 只对 `dashCdReductionPct` 生效）；F1 当前可达最大 0.05+0.18=0.23 够不到上限，属潜在偏差 | `blessings.ts` 的 `computeBlessingStats` |
| F-08 | 建议 | 上限数字仍是字面量：冲刺合计封顶 `0.4`（`META_RULES.dashCap` 已解析却没用 / `c_dash_cd.groupCapWithMeta` 也没读）；攻速乘区 `2.0`（`tuning.formulas.attackInterval` 文本有）；`computeBlessingStats` 读 `ef.cap` 而 `c_dash_cd` 只有 `groupCapWithMeta` | `scene.ts` 的 `updatePlayer` / `startMeleeSwing` / `startRangedAttack`；`blessings.ts` |
| F-09 | 建议 | 其它小残留：`settleRun` 的 `floor = 1`（`content.ts` 有 `FLOOR`）；`queueDraft('common','level_up')` 的池名（`DRAFT_RULES.triggerSources` 有）；`?? 7` hardCap 兜底；`bossSummon` 用 `BOSS.summonMaxAlive` 而非 `op.maxAliveSummons`；boss 待机帧 0.45 s 字面量；`drawSlashes` 永远用长剑 `rangePx`（双刃 38 也画 46） | `scene.ts`、`renderer.ts` |
| F-10 | 建议 | 异常存档处理不严：`sanitizeSave` 的 `lastUsedWeapon` 只判「非空字符串」不校验 4 把初始武器（`bogus` 原样通过）；`bestClearTimeSec` 接受负数；`metaRanks` 被钳到占位的 5 而非设计的 3 | `persistence.ts` 的 `sanitizeSave` |
| Q-01 | 待确认 | 快照时 `main.ts` 仍是 #6 旧版（17:09:36）：`flowState` 从未被置为 `playing`，`tickDying` / `tickDraftAge` / `loadSave` / `writeSave` / `altarUpgradeCost` / `canInteractNow` / `setAimVector` 在 main.ts 里 0 处调用 → 「标题→选武器→playing」「dying→death 慢动作 0.8 s」「存档读写入账」「祭坛购买」「4 武器选择入口」全部无法在运行态验证 | `main.ts` |
| Q-02 | 待确认 | 真实应用的 `eota_save_v1` 读写落盘时机（死了才写？通关写？购买后写？）与防重复入账（`settlementCommitted` 声明并重置但无任何写入点）在 main.ts 未接线前无法判定 | `scene.ts` 的 `settlementCommitted`/`lastSettlement`；`persistence.ts` 的 `loadSave`/`writeSave` |
| Q-03 | 待确认 | `lastUsedWeapon` 若被非法存档值污染后，main.ts 会不会把它直接交给 `getWeaponTuning()` 而抛错（高风险路径，但 main 未接线，无法证实） | `persistence.ts` 的 `sanitizeSave`；`tuning.ts` 的 `getWeaponTuning` |

**未发现偏差并通过的重点项**（见 §5 逐项）：4 武器数值读取与武器类型分流；21 张祝福↔21 个图标一一对应无错位；`xp_gem` 掉落值/升级阈值/满级经验折金币；精英与 Boss 的数值同源（含 radiusMult 1.25 与精灵 16→20 放大）；`dying 0.8 s / timeScale 0.25`、印记公式 5/3/10/20、`antimisclick 0.25`、放弃 +10、刷新 1 次、存档键 `eota_save_v1` 均由规格文本解析。

## 1. 复核快照（mtime 为本地时间，Asia/Shanghai；末尾括号是字节数）

| 文件 | lastWriteTime | bytes |
| --- | --- | --- |
| `game/src/game/scene.ts` | 18:03:09 | 87517 |
| `game/src/game/renderer.ts` | 18:03:09 | 22301 |
| `game/src/game/flowUi.ts` | 18:00:03 | 21477 |
| `game/src/game/flowSpec.ts` | 17:54:15 | 7516 |
| `game/src/game/assets.ts` | 17:45:06 | 8180 |
| `game/src/game/tuning.ts` | 17:45:05 | 6364 |
| `game/src/game/persistence.ts` | 17:45:05 | 4269 |
| `game/src/game/content.ts` | 16:56:31 | 11475 |
| `game/src/game/blessings.ts` | 16:56:50 | 11470 |
| `game/src/core/input.ts` | 18:00:04 | 6378 |
| `game/src/main.ts` | 17:09:36 | 14786 |
| `game/src/ui/touchControls.ts` | 18:02:01 | 22322 |
| `game/scripts/verify.mjs` | 17:16:19 | 45282 |
| `game/scripts/content6.mjs` | 17:25:52 | 57860 |
| `game/README.md` | 17:29:32 | 36404 |
| `game/index.html` / `game/src/style.css` | 18:03:09 | 1975 / 5504 |
| `docs/design/flow-ui-f1.json` | 16:45:13 | 40803 |
| `docs/design/content-f1.json` | 16:35:53 | 49864 |
| `docs/design/tuning-v0.1.json` | 16:27:24 | 19186 |
| `docs/design/tuning-v0.1-addendum.json` | 17:03:23 | 20419 |
| `docs/design/tuning-v0.1-addendum-2.json` | 17:48:59 | 13809 |
| `docs/design/core-loop-and-numbers.md` | 16:27:15 | 83598 |

> 复核期间（18:03–18:07）上述 #10 在途文件没有再变；快照后若变化，见文末「复核更新」。

## 2. 已确认偏差 — 阻断（2 条）

### F-01［阻断］祭坛价格/等级上限硬编码占位，且与 `tuning-v0.1.json` 的已验收数据直接冲突

- **涉及文件与代码引文**（`game/src/game/persistence.ts`）：
  - 注释：`tuning-v0.1.json 与 content-f1.json 均没有祭坛价格字段；每级基础 30 印记、每级翻倍、最高 5 级，全部显式集中在此处并在 README 登记。`
  - `export const PLACEHOLDER_ALTAR_BASE_COST = 30;` `export const PLACEHOLDER_ALTAR_MAX_RANK = 5;`
  - `export function altarUpgradeCost(currentRank: number): number { if (currentRank >= PLACEHOLDER_ALTAR_MAX_RANK) return 0; return PLACEHOLDER_ALTAR_BASE_COST * Math.pow(2, Math.max(0, currentRank)); }`
  - `sanitizeSave` 用 `Math.min(PLACEHOLDER_ALTAR_MAX_RANK, nonNegInt(meta.hp, 0))` 等钳制三线等级。
  - 调用方：`flowUi.ts` 的 `drawAltarModal` 里 `const cost = altarUpgradeCost(cur);`（该 UI 本身还在途）。
- **规格依据**（原文引文）：
  - `docs/design/tuning-v0.1.json` → `deathAndRestart.metaUpgrades[0]`：`{"id":"meta_hp","name":"生命锤炼","maxRank":3,"bonusPerRank":"+6 最大生命（满级+18）","rankCosts":[20,40,60]}`；`[1]`：`meta_dmg` `maxRank:3` `rankCosts:[25,50,75]`；`[2]`：`meta_dash` `maxRank:3` `rankCosts:[20,40,60]`；同级 `deathAndRestart.metaFullUpgradeTotalCost`：`390`。
  - `docs/design/core-loop-and-numbers.md` §5.2「深渊祭坛永久强化等级」：`共 3 条线、每条最多 3 级（rank ∈ 0..3）… 生命锤炼 … 价格 20 / 40 / 60 印记；利刃锤炼 … 25 / 50 / 75；疾风步 … 20 / 40 / 60 … 满级总花费 = 120 + 150 + 120 = 390 印记`。
- **可复现的检查方法**：
  ```
  node -e "const t=JSON.parse(require('fs').readFileSync('docs/design/tuning-v0.1.json','utf8').replace(/^\uFEFF/,'')); console.log(t.deathAndRestart.metaUpgrades.map(u=>u.id+': maxRank='+u.maxRank+' costs='+u.rankCosts.join('/')).join('\n'))"
  ```
  实测（esbuild 打包 `persistence.ts` 到 `%TEMP%` 后）：`altarUpgradeCost(0..5)` = `30,60,120,240,480,0`；`sanitizeSave({metaRanks:{hp:99,dmg:-3,dash:2.9}})` → `{"hp":5,"dmg":0,"dash":2}`。
- **建议修法**：删掉 `PLACEHOLDER_ALTAR_BASE_COST/MAX_RANK`，改从 `TUNING.deathAndRestart.metaUpgrades` 读：`altarUpgradeCost(lineId, currentRank) = upgrades.find(u=>u.id===lineId).rankCosts[currentRank]`（达 `maxRank` 返回 0/满级）；`sanitizeSave` 的钳制上限改为各线 `maxRank`（3）；`flowUi.drawAltarModal` 传线 id 并显示正确价格。README 去掉「无设计依据的占位」表述，改为「同源于 tuning deathAndRestart.metaUpgrades」。
- **复核状态**：已确认（18:06:37 快照 / 文件 mtime 17:45:05 与 18:00:03）。

### F-02［阻断］`PATTERN_PARAMS` 仍是第二份数值表；11 项未同源读取，`swordWaveSpeedPx=360` 与已验收 addendum-2 的 330 冲突

- **涉及文件与代码引文**（`game/src/game/tuning.ts`）：
  - 只 `import rawTuning from '../../../docs/design/tuning-v0.1.json';`，没有 import 任何 addendum。
  - `export const PATTERN_PARAMS = { slimeLungeTriggerPx: 48, batSineAmplitudePx: 12, batSineFreqHz: 3, meleeWindupSec: 0, meleeSlashEffectSec: 0.12, knockbackDurationSec: 0.12, meleeComboResetSec: 1.0, projectileRadiusPx: 3, swordWaveSpeedPx: 360, heroIdleFrameSec: 0.5, heroWalkFrameSec: 0.12, enemyFrameSec: 0.3 } as const;`
  - `scene.ts` 的 `spawnSwordWave`：`const speed = PATTERN_PARAMS.swordWaveSpeedPx;`（存活期 `maxLife: range / speed`）。
- **规格依据**：
  - `docs/design/tuning-v0.1-addendum.json` → `params[].key/programKey`：11 项键名与 `PATTERN_PARAMS` 除 `swordWaveSpeedPx` 外的 11 项一一对应（例：`slimeLungeTriggerPx` `amount: 48` `programKey: "PATTERN_PARAMS.slimeLungeTriggerPx"`；`projectileRadiusPx` `provisional: true`）。
  - `docs/design/tuning-v0.1-addendum-2.json` → `addendum2Entries[0]`：`entryKey: "swordWaveSpeedPx"`、`entryValue: 330`、`entryLegacyProgramValue: 360`、`entrySuggestedBounds: {entryMinInclusive: 262, entryMaxExclusive: 360}`，`entryDerivation`：「程序现值 360 px/s 的单步位移正好 6.0 px，不满足『小于 6 px』，所以 360 不能作为设计定值」。
  - `docs/design/core-loop-and-numbers.md` 约束：最快移动体单步位移 `< 6 px`、`dt = 1/60 s`。
- **可复现的检查方法**：esbuild 打包 `tuning.ts` 到 `%TEMP%` 后打印并与两份 addendum 逐键比对。实测输出：
  ```
  slimeLungeTriggerPx: program=48 addendum=48 SAME
  …（其余 10 项全部 SAME）
  swordWaveSpeedPx: program=360 addendum2=330 DIFF
  ```
- **建议修法**：在 `tuning.ts` 直接 import `tuning-v0.1-addendum.json` 与 `tuning-v0.1-addendum-2.json`，由 `params[].key/amount` 与 `addendum2Entries[0].entryValue` 生成 `PATTERN_PARAMS`（键缺失即抛错，不给兜底数字）；把 `swordWaveSpeedPx` 改为 330（或按 #13 定值读）；README 的缺口/占位登记同步改口径。此项属 #12「数值同源收口」的明确范围（#12 未完成前，当前树仍是硬编码残留）。
- **复核状态**：已确认（18:06:37 快照 / 文件 mtime 17:45:05）。

## 3. 已确认偏差 — 一般（4 条）

### F-03［一般］`r_pyro_core` 的「灼烧中敌人死亡→位置爆炸」永不触发（先清 `burning` 后判断）

- **涉及文件与代码引文**（`game/src/game/scene.ts` → `private killEnemy(e: EnemyEntity)`）：
  ```
  e.alive = false;
  e.hp = 0;
  e.burning = false;
  ...
  if (bs.pyroCore && e.burning) {
    const maxDepth = effNum(EFF.pyroExplode.maxChainDepth, 'r_pyro_core.maxChainDepth');
    if (this.explosionDepth < maxDepth) this.flameExplosion(e.x, e.y, this.explosionDepth + 1);
  }
  ```
  `e.burning = false` 在同一函数里先执行，后面的 `e.burning` 必为 `false`（`bs.pyroCore` 为 true 也无济于事）；`flameExplosion` 唯一调用点就在这个 if 内。快照时 grep：`e.burning = false` 在 `if (bs.pyroCore && e.burning)` 之前。
- **规格依据**：`docs/design/content-f1.json` → `blessings[id=r_pyro_core].effects[1]`：`{"timing":"onBurningEnemyKilled","op":"explodeAroundPosition","radiusPx":36,"baseDamage":16,"maxChainDepth":2,"scaleWithDamagePct":false}`；`content-f1.md` §4.1：`explodeAroundPosition | 灼烧中敌人死亡时在其位置爆炸`。
- **可复现的检查方法**：`grep -n "e\.burning = false\|bs\.pyroCore && e\.burning" game/src/game/scene.ts` → 15xx 行的 `e.burning = false` 先于 15xx 行的判断（快照行号 1495 与 1547；因文件在途，按引文定位）。或在无头环境里给玩家 `grantBlessing('c_burn')` + `grantBlessing('r_pyro_core')`，让一只被点燃的敌人被击杀，观察 `recentDamageEvents` 中没有 `source:'pyro_explosion'`。
- **建议修法**：在 `killEnemy` 开头保存 `const wasBurning = e.burning;`，判断改为 `if (bs.pyroCore && wasBurning)`；别把 `e.burning=false` 移到判断后（`burn` tick 循环也依赖它）。
- **复核状态**：已确认（18:06:37 快照 / scene.ts mtime 18:03:09）。

### F-04［一般］`r_multishot` 没实现单发伤害折扣（0.88 / 0.76），也没读 `extraProjPerStar`

- **涉及文件与代码引文**（`game/src/game/scene.ts` → `startRangedAttack`）：
  - `const extraCount = bs.multishotStar > 0 ? bs.multishotStar : 0;`（把 `extraProjPerStar` 默认当成 1，没有读 JSON 的 `extraProjPerStar`）。
  - 构造 `angles` 后：`for (const a of angles) { ... this.projectiles.push({ ..., damage: w.damage.value, ... }); }` —— 每发都是满额武器伤害，没有 `situationalMult` 折扣。`multishotFan` 的 `situationalMultLossPerExtraProj` 字段在整个 `src/` 中未被读取。
- **规格依据**：
  - `docs/design/content-f1.md` §4.1 表格：`multishotFan | 远程每次射击额外多发并均布扇形；每多 1 发单发伤害乘区扣 0.12 | extraProjPerStar、spreadDegPerExtraProj、situationalMultLossPerExtraProj`。
  - `docs/design/core-loop-and-numbers.md` 第 226 行：`每有 1 颗额外弹，单发 situationalMult 乘 0.88，即 1 星单发 0.88、2 星单发 0.76，总输出 1.76/2.28 倍`；第 204 行：`situationalMult：条件乘区乘积（多重弹幕单发折扣 1 - 0.12*额外弹数…）`。
- **可复现的检查方法**：`grep -n "situationalMultLossPerExtraProj\|extraProjPerStar" game/src -r` → 0 处命中（只有 content JSON/文档有）；读 `startRangedAttack` 中 `damage: w.damage.value`。无头：给 `r_multishot` 1 星后短弓一次射击应生成 2 发，各发命中同血量敌人时扣血应约为 16×0.88=14.08（1 星）。
- **建议修法**：从 `r_multishot` 的 `multishotFan` 效果读 `extraProjPerStar`、`situationalMultLossPerExtraProj`：`extra = star * extraProjPerStar`、`n = Math.min(hardCap, 1 + extra)`；每发 `damage = w.damage.value * (1 - loss * (n - 1))`（n-1 为本发对应的额外弹数）。同时移除 `?? 7` 兜底，缺失即抛错。
- **复核状态**：已确认（18:06:37 快照 / scene.ts mtime 18:03:09）。

### F-05［一般］`r_dash_blast` / `r_dash_slash` 的 `scaleWithDamagePct` 漏乘 `metaDamagePct`（`damagePctTotal` 含永久利刃锤炼）

- **涉及文件与代码引文**（`game/src/game/scene.ts`）：
  - `scheduleDashBlast`：`const scale = EFF.dashBlast.scaleWithDamagePct === true ? 1 + bs.damagePct : 1;`
  - `applyDashSlash`：`const scale = EFF.dashSlash.scaleWithDamagePct === true ? 1 + bs.damagePct : 1;`
  - 对照同一文件的普攻/远程/回响/剑气波都写了 `(1 + bs.damagePct + this.metaDamagePct)`（如 `const baseDmg = w.damage.value * comboMult * (1 + bs.damagePct + this.metaDamagePct);`）。`detonateBlast` 的暴击也只乘 `critMult`（无问题）。
- **规格依据**：`docs/design/core-loop-and-numbers.md` 第 203 行：`damagePctTotal：所有固定伤害百分比加成加法求和（如利刃 2 星 = +0.24，永久利刃锤炼满级 = +0.12）`；第 228 行 `r_dash_blast … 受 damagePctTotal 加成、可暴击`；`content-f1.json` 两条效果的 `scaleWithDamagePct: true`。
- **可复现的检查方法**：`grep -n "scaleWithDamagePct === true" game/src/game/scene.ts` → 两处都是 `1 + bs.damagePct`，无 `metaDamagePct`。无头：`scene.metaRanks.dmg = 1`（+4%）、赐 `r_dash_blast`，比较爆炸伤害数字是否含 4%。
- **建议修法**：两处改为 `1 + bs.damagePct + this.metaDamagePct`（与普攻伤害管道同口径；若 `scaleWithDamagePct` 只意图含局内符，请在 README 写明例外并同步规格——当前原文没有这个例外）。
- **复核状态**：已确认（18:06:37 快照 / scene.ts mtime 18:03:09）。

### F-06［一般］流派保底换卡是「取权重最高」而非「按权重随机取」

- **涉及文件与代码引文**（`game/src/game/blessings.ts` → `drawDraftChoices`）：
  ```
  const repl = remaining.filter((b) => b.tags.includes(tag)).sort((a, b) => weightOf(b) - weightOf(a))[0];
  ```
  即固定选可用池里权重最高的一张带标签卡。
- **规格依据**：`docs/design/flow-ui-f1.json` → `blessingDraft.archetypeGuarantee.rule`：`若抽出的 3 张中无任何一张带保底标签 t，则从过滤后可用池中按权重随机取 1 张带 t 且不在当前 3 张内的卡，替换当前 3 张中权重最低的非 t 卡`；同节 `tieBreak`: `多个标签满足时取 ownedDistinctTagCards 最多的；并列取标签字典序第一个`（这一半代码是对的）。
- **可复现的检查方法**：读 `drawDraftChoices` 保底分支；`grep -n "sort((a, b) => weightOf(b) - weightOf(a))\[0\]" game/src/game/blessings.ts`。分布层面：构造「3 张都不带保底标签」的多次抽样，修复前永远替换成同一张最高权重卡。
- **建议修法**：在 `remaining.filter(带 tag)` 候选中按 `weightOf` 加权、用 `rng()` 抽 1 张（若候选只有 1 张则取它）；再用同样权重最低规则挑要被替换的非 t 卡。
- **复核状态**：已确认（18:06:37 快照 / blessings.ts mtime 16:56:50）。

## 4. 已确认偏差 — 建议（4 条）

### F-07［建议］`c_crit` 的 `cap: 0.8` 没被应用
- 引文（`blessings.ts` → `computeBlessingStats`）：`else if (stat === 'critChance') critChanceAdd += per * star;` —— 同段的 `dashCdReductionPct` 才用了 `Math.min(cap, ...)`。`content-f1.json` → `blessings[id=c_crit].effects[0]`：`{"timing":"stat","op":"addPerStar","stat":"critChance","perStar":0.06,"cap":0.8}`；`content-f1.md` §4.1：`addPerStar … 可选 cap 封顶`。
- 当前 F1 最大可叠加 3×0.06=0.18，加基础 `TUNING.player.critChance`（0.05）= 0.23 < 0.8，**目前触发不到**，故列建议。
- 检查：读 `computeBlessingStats` 的 addPerStar 分支；把 `critChance` 分支改为 `critChanceAdd = Math.min(cap, critChanceAdd + per * star)`（并为带 `groupCapWithMeta` 的属性读该字段）。
- 复核：已确认（18:06:37 快照）。

### F-08［建议］上限常量仍是字面量（`0.4` / `2.0`）
- 引文：`scene.ts` → `updatePlayer`：`const totalDashRed = Math.min(0.4, bs.dashCdReductionPct + metaDashCdReduction(this.metaRanks));`；`startMeleeSwing` / `startRangedAttack`：`p.attackCooldown = w.intervalSec.value / Math.min(2.0, 1 + bs.attackSpeedPct);`；`blessings.ts`：`const cap = typeof ef.cap === 'number' ? ef.cap : Infinity;`（`c_dash_cd` 的字段名是 `groupCapWithMeta: 0.4`，不是 `cap`）。
- 规格：`flowSpec.ts` 已把 `flow.runStart.metaModifiersAppliedAtRunStart[2]` 解析成 `META_RULES.dashCap = 0.4`（实测输出 `META_RULES {... "dashCap":0.4}`）；`content-f1.json` → `c_dash_cd.effects[0].groupCapWithMeta: 0.4`；`tuning-v0.1.json` → `formulas.attackInterval: "baseInterval / min(2.0, 1 + attackSpeedPctTotal)"`。
- 修法：`scene.ts` 的 `0.4` 改用 `META_RULES.dashCap`（或读 `groupCapWithMeta`）；`2.0` 从 `formulas.attackInterval` 解析（或请设计给独立字段）；`computeBlessingStats` 对 `groupCapWithMeta` 属性的上限改读该字段（并保留与 meta 合计后的总封顶）。
- 复核：已确认（18:06:37 快照）。

### F-09［建议］其它小残留（不影响当前流程，但属「第二份数字/字符串」）
- `scene.ts` → `settleRun`：`const floor = 1;`（`content.ts` 已有 `export const FLOOR = content.floor`，当前同为 1）。
- `scene.ts` → `checkLevelUp`：`this.queueDraft('common', 'level_up');` —— 池名 `common` 字面量；`flow.blessingDraft.triggerSources[id=level_up].pool` 是 `common`，建议从 `DRAFT_RULES.triggerSources` 取。
- `scene.ts` → `startRangedAttack`：`const hardCap = eff ? reqNum(...) : 7;` —— 效果缺失时静默用 7；应按「缺失即抛错」。
- `scene.ts` → `bossSummon`：上限用 `BOSS.summonMaxAlive`（4）而不是当前 op 的 `maxAliveSummons`（两个 phase 里也是 4，数值暂一致）；`summonEnemyId` 也取了模板波次而不是 `op.enemyId`。
- `renderer.ts` → `drawBoss`：`const frame = Math.floor(scene.runTime / 0.45) % 2;`（0.45 s 无来源；`PATTERN_PARAMS.enemyFrameSec=0.3` 只用于普通敌）。
- `renderer.ts` → `drawSlashes`：`const range = reqNum(MELEE_WEAPON.rangePx, 'longsword.rangePx');` —— 双刃 `rangePx=38` 也按长剑 46 画刀光（`s.arcDeg` 用的是武器自己的，半径没有）。
- 复核：已确认（18:06:37 快照）。

### F-10［建议］异常存档的清洗不完整
- 引文（`persistence.ts` → `sanitizeSave`）：`lastUsedWeapon: typeof r.lastUsedWeapon === 'string' && r.lastUsedWeapon ? r.lastUsedWeapon : def.lastUsedWeapon,`（不校验是否 4 把初始武器之一）；`bestClearTimeSec: typeof rec.bestClearTimeSec === 'number' && Number.isFinite(rec.bestClearTimeSec) ? rec.bestClearTimeSec : null`（负数也通过）。
- 实测（esbuild 打包 `persistence.ts` 后调用）：`sanitizeSave({lastUsedWeapon:"bogus"}).lastUsedWeapon` → `bogus`；`sanitizeSave({records:{bestClearTimeSec:-5}}).records.bestClearTimeSec` → `-5`。
- 规格：`flow.runStart.initialWeaponHighlight`：`lastUsedWeapon，缺省 longsword`，可选武器 `tuning.weapons` 中 unlock=initial 的 4 把（实测 `INITIAL_WEAPONS: longsword,shortbow,staff,dualblades`）。
- 修法：`sanitizeSave` 校验 `lastUsedWeapon ∈ INITIAL_WEAPONS`（非法回退 `longsword`）；`bestClearTimeSec` 只接受 `>= 0` 的有限数；`metaRanks` 钳制改用 tuning 各线 `maxRank`（见 F-01）。
- 复核：已确认（18:06:37 快照）。

## 5. 待确认项（快照时无法判定，缺 main.ts 接线）

### Q-01［待确认］`main.ts` 仍是 #6 旧版，全部流程接线未落地 → 无法在运行态验证
- 证据（18:06:37 实测）：`Select-String -Path game/src/main.ts -Pattern <符号>` 对 `flowState`、`tickDying`、`tickDraftAge`、`loadSave`、`writeSave`、`altarUpgradeCost`、`META_RULES`、`DRAFT_RULES`、`beginDying`、`abandonRun`、`canInteractNow`、`setAimVector` 均为 **0 处**命中。`main.ts` 的 lastWriteTime 17:09:36（#10 在途未写到这里）。
- 具体无法判定的项：
  1. 状态机入口：`scene.flowState` 初始为 `'title'`，`update()` 在 `flowState !== 'playing' || overlay !== null` 时直接 return；旧 main.ts 不调用 `restart()`/不设 `flowState` → 目前从标题到 playing 没有调用路径。
  2. `dying`：`beginDying` 把 `flowState='dying'` 并把 `dyingWallTimer = DYING_SEC(0.8)`；只有 `tickDying(realDt)` 会递减并在 0 时 `flowState='death'; settleRun(false, …)`。旧 main 不调用 `tickDying` → 0.8 s 慢动作→死亡结算链路未接。
  3. 三选一防误触：`tickDraftAge(realDt)` 只有 main 的渲染时墙钟会调用；旧 main 不调用 → `ageSec` 不增长 → `canChooseDraft` 永远 false。
  4. 4 武器选择入口与「默认高亮上一局武器」：`restart(weaponId?)` 可设武器，但 title/weapon_select 的界面点击与按钮→`restart` 的接线都在旧 main 里不存在。
  5. 存档：`loadSave` / `writeSave` 未被任何 src 文件在 main 之外调用；真实应用根本没有在读写 `eota_save_v1`；`shards` 入账与 `records`（runs/clears/bestFloor/bestClearTimeSec）更新没有写入点。
  6. 祭坛：`flowUi.ts` 画了 `altarOpen` 的模态与 `ALTAR_BUTTONS`，但 main 未接 `altarOpen` / `altarUpgradeCost` 购买调用。
- 需要什么才能判定：织码把 main.ts 的 title/weapon_select/playing/dying 循环、存档读写、祭坛与 UI 点击接线落盘后，用真实浏览器（或 verify）实测。缺这一项无法给出「存档与重开链路有结论」以外的最终结论。

### Q-02［待确认］`eota_save_v1` 的入账时机与防重复发放
- `scene.ts` 的 `settleRun` 只用 `if (this.lastSettlement) return;` 做进程内防重复，并把结果放进 `lastSettlement`；`settlementCommitted` 声明、在 `restart()` 重置，但快照时整个 src 中**没有任何写入点**。`docs/design/flow-ui-f1.json` → `flow.restart.steps[0]`：`本局印记已在进入 death/victory 时结算并累加，重开不重复发放`；`death.retained`：`["shards","metaRanks","records","settings"]`。需要 main 的接线代码才能验证「一次性入账」「重开不清零」「刷新页面不重复」。
- 复核：快照 18:06:37。

### Q-03［待确认］被污染的 `lastUsedWeapon` 是否会被直接交给 `getWeaponTuning()` 抛错
- `sanitizeSave` 允许 `bogus`（见 F-10）；`getWeaponTuning(id)` 对未知 id 是 `throw new Error(...)`。旧 main 未使用 `lastUsedWeapon`，无法确认读取方是否先做 `INITIAL_WEAPONS` 校验。修复 F-10 后此风险一并消除。
- 复核：快照 18:06:37。

## 6. 重点核对项逐项结论

| # | 核对项 | 结论 | 依据 |
| --- | --- | --- | --- |
| 1 | 4 把武器的切换与远程弹道是否按规格接线 | **数值层通过；入口待确认（Q-01）** | `tuning.ts` 的 `INITIAL_WEAPONS` 实测 = `longsword,shortbow,staff,dualblades`（`unlock==='initial'` 过滤）。`scene.startRangedAttack` 从 `getWeaponTuning(this.weaponId)` 读 `projectileSpeedPx`/`maxRangePx`/`pierceBase`/`intervalSec`/`damage`，`life=maxRange/speed`；`startMeleeSwing` 读 `comboMults`/`arcDeg`/`rangePx`/`knockbackPx`/`intervalSec`/`damage`；`performMeleeHit` 用 `rangePx`+`arcDeg` 扇形。短弓 320 px/s·260 px·无穿透；法杖 240·240·溅射 28×0.7（`updateProjectiles` 的 `weapon_staff` 分支读 `splashRadiusPx`/`splashRatio`）；长剑 22/0.42 s/46 px/100°/[1,1,1.3]/击退 80；双刃 16/0.26 s/38 px/80°/[1,1,1.3]/击退 55——均读 JSON 原字段，无第二份武器表。title→weapon_select→选武器→startNewRun 的入口在 main 未接线（Q-01）。另见 F-04（多重弹幕折扣缺失）、F-09（刀光半径用长剑）。 |
| 2 | 祝福效果与 21 个图标映射 | **映射通过；3 处效果偏差（F-03/F-04/F-05/F-06）** | 脚本比对：`content-f1.json` 的 `blessings` 21 张（common 12 / rare 8 / fallback 1）↔ `assets/pixel/manifest.json` 的 `kind==='icon'` 21 条，`blessing_<id>` 与 `id` 双向差集为空；全部 `16×16`、`display_scale 2`。`assets.iconUrl(id)` 按 `role===blessing_<id>` 或 path 结尾查 manifest 并 `spriteUrl()` 去掉 `assets/pixel/` 前缀；`flowUi.iconImage` 用它并把 16×16 画进 32×32 的 `cardContent.icon.rectInCard`（按 2 倍）。21 张全部有图，无错位。效果解释见 `blessings.computeBlessingStats`（stat/crit/maxHp/dashCd/磁吸/穿透/extraGold/灼烧/减速/回响/背水/核心开关）与 `scene` 的 `applyWeaponOnHit`/`spawnSwordWave`/`scheduleDashBlast`/`applyDashSlash`/`flameExplosion`/`afterEnemyDamaged`。灼烧 DPS 公式与 `content-f1.md` 的「仅余烬 4/8/12；核心+余烬 8/16/24；仅核心 12 DPS，3.0 s，每秒 tick」一致；减速 `min(0.6, 0.12×星×1.5)`、1.5 s 一致。 |
| 3 | `xp_gem` 拾取与经验结算 | **通过（阈值实测一致）** | `assets.ts` 有 `xp_gem` 键（manifest `kind=pickup item=xp_gem` 16×16 命中）；`renderer.drawPickups` 的 else 分支用 `sprites.get('xp_gem')` 居中 16×16（x-8,y-8）；`scene.killEnemy` 掉落 `kind:'xp_gem', value:e.xp`（`createEnemy` 中 `isElite ? ELITE.xp : t.xp`，精英 25，普通 4/3/5）；`updatePickups` 对 `xp_gem`：`this.xp += it.value; this.stats.xpCollected += it.value; this.checkLevelUp();`，磁吸半径 `pickupMagnetRadiusPx + magnetRadiusFlat`，清房时 `roomClear && roomMagnet` 全部磁吸并加速 `roomClearMagnetFlySpeedPx`。实测 `xpNeededToAdvance(1..10)` = `30,48,66,84,102,120,138,156,174,0`，与 `tuning.formulas.xpToNextLevel: 30 + 18*(currentLevel-1)` 及 `levelXpCumulativeFromLv1:[0,30,78,...]` 一致；`checkLevelUp` 的 while 循环在 `level<maxLevel(10)` 时逐级扣减并 `queueDraft('common','level_up')`；满级后 `excessXpAtMaxLevelGoldRate` 1:1 折金币已实现。 |
| 4 | 精英与 Boss 数值同源（含 radiusMult 与 display_scale） | **通过** | `content.eliteVariant`：`hpMult 3 / damageMult 1.3 / radiusMult 1.25 / speedMult 1.05 / xp 25 / sameKindMaxPerWave 3 / maxAliveEnemies 12`。`scene.createEnemy`：`radius = t.radiusPx * ELITE.radiusMult`（6×1.25=7.5）；`hp = isElite ? Math.round(t.hp * ELITE.hpMult) : t.hp`（30×3=90、24×3=72）；`attackDamage = isElite ? Math.round(atk.damage * ELITE.damageMult) : atk.damage`（round(12×1.3)=16、round(10×1.3)=13）；`speedPx = t.speedPx * ELITE.speedMult`（55×1.05=57.75、45×1.05=47.25）；`xp = ELITE.xp`。`spawnWave` 按 `ELITE.maxAliveEnemies` 与 `ELITE.sameKindMaxPerWave` 封顶。`renderer.drawEnemies`：`eliteScale = e.isElite ? ELITE.radiusMult : 1`、`drawW=Math.round(16*eliteScale)=20`（同样 20×20 的 drawImage 最近邻，关闭 imageSmoothing），精英键 `slime_elite_0/1`、`skeleton_elite_0/1` 来自 manifest。Boss：`createBoss` 用 `BOSS.hp` 1350 / `BOSS.speedPx` 40 / `BOSS.radiusPx` 14 / `BOSS.spawnTile [10,4]` / `BOSS.name`；`afterEnemyDamaged` 用 `BOSS.phaseTransition.trigger.value 0.5`、`invulnSec`、`speedPxAfter`；`updateBoss` 的 fan/ring/charge/summon 全部 `effNum(op.*)` 读 `BOSS.phase1Loop/phase2Loop`；`onBossDeath` 用 `BOSS_FLOW.bossDeathReward`（gold 25/healHp 20/drafts 1/rare/portal 1.0 s）✓。`drawBoss` 用 `boss_idle_0/1` 32×32（锚点 16,16）；`abyss_warden_cast_0.png` 未引用（按 #9 延后项跳过）✓。 |
| 5 | `dying→death` 印记结算→祭坛→重开链路 | **scene 的公式/时序通过；接线待确认（Q-01/Q-02）** | `flowSpec` 实测 `DYING_SEC 0.8`、`DYING_TIME_SCALE 0.25`、`SHARD_RULES {floorCoef:5, eliteCoef:3, bossCoef:10, victoryCoef:20}`、`META_RULES {hpBase:100, hpPerRank:6, dmgPerRank:0.04, dashPerRank:0.04, dashCap:0.4}`、`SAVE_STORAGE_KEY eota_save_v1`。`scene.damagePlayer`：扣到 0→`p.alive=false; beginDying('hp_zero')`；`beginDying`: `flowState='dying'; phase='dead'; dyingWallTimer=DYING_SEC;` 清 overlay/draft/pendingDrafts、清敌弹；`tickDying(realDt)`：`simDt=realDt*0.25; updateEffects; updateProjectiles(simDt,false); dyingWallTimer-=realDt;`→0 时 `flowState='death'; settleRun(false, lastDeathCause)`。`settleRun`: `floor*5 + elitesKilled*3 + bossKills*10 + (victory?20:0)`，`Math.floor`；`lastSettlement` 一次性（`if (this.lastSettlement) return`）。`abandonRun`：直接 `flowState='death'; phase='dead'; settleRun(false,'abandoned')`（无 +20）✓（`flow.death.causeAbandoned` 原文）。胜利：楼梯 active + 距离 ≤ `STAIRS.interactionRadiusPx`(32) + interact → `phase='victory'; flowState='victory'; stats.victory=true; settleRun(true,'boss_kill')` → 公式 F1 = 5 + elites×3 + 10 + 20 ✓（`victory.shardsForF1Victory` 35+elite×3）。`restart(weaponId?)`：清本局全部状态（level/xp/gold/blessings/pendingDrafts/rooms/openedChests/lastSettlement/...），按 `metaRanks` 重算 `maxHp = 100 + 6×hp` 与 `metaDamagePct = 0.04×dmg`，不动 `metaRanks`；`bonusMaxHpFlat=0`、`weaponId` 可传。仍缺 main 调用 `tickDying`/接 altar/把 `shards` 写入 save（Q-01、Q-02）。 |
| 6 | 祭坛参数与价格来源 | **不通过：F-01（见 §2）**。`META_RULES` 的每级加成已同源（+6 / +4% / +4%，合计封顶 0.4 来自 flow 文本），但价格与等级上限硬编码且与 tuning 冲突；`flowUi.ALTAR_BUTTONS` 的按钮 rect 也是程序绘制 modal（规格的 9 屏 66 元素不含祭坛 UI，属程序自定面板）——风险提示：它不在 66 元素约束里，但其文案/价格需按 F-01 修。 |
| 7 | 存档键 `eota_save_v1` 的读写与异常存档处理 | **函数层通过；应用接线待确认（Q-01）**。实测：`loadSave(mem)` 空存储→默认值（shards 0、metaRanks 0/0/0、records 0、settings 全 true、lastUsedWeapon longsword）；`writeSave` 实测写入的 key 为 `eota_save_v1`，回读 shards 42；坏 JSON `{not json` 的 `getItem` → 返回默认值（shards 0、lastUsedWeapon longsword），不抛错；`sanitizeSave(null)` → 默认值；`metaRanks {hp:99,dmg:-3,dash:2.9}` → `{hp:5,dmg:0,dash:2}`（被占位上限 5 钳制，应为 3，见 F-01）；`sanitizeSave({shards:'abc'}).shards` → 0。`writeSave`/`loadSave` 的 localStorage 异常均 try/catch 降级（不崩）。异常处理不足见 F-10、Q-03。 |
| 8 | 数值来源三类标注（同源／程序占位／硬编码残留） | 见 §7 表：**同源**（直接读 JSON 或由规格文本解析）为主；**程序占位**目前仅 `projectileRadiusPx=3`（addendum 标记 `provisional:true`，仍写死在 `PATTERN_PARAMS`）；**硬编码残留** 11 项 addendum 同值常量 + swordWaveSpeedPx=360、祭坛 30/翻倍/5 级、0.4、2.0、floor=1、'common'、??7、0.45 等（F-01/F-02/F-08/F-09）。 |

## 7. 数值来源分类（#19 要求：每个被检查的数值都归入三类之一）

### 7.1 同源（程序读 JSON 字段或由规格文本解析，有实测/引文）
- 玩家：`maxHp` / `moveSpeedPx` / `radiusPx` / `hurtInvulnSec` / `dashSpeedPx` / `dashDurationSec` / `dashInvulnSec` / `dashCooldownSec` / `critChance` / `critMult` / `pickupMagnetRadiusPx` / `pickupFlySpeedPx` / `roomClearMagnetFlySpeedPx` —— `TUNING.player.*.value`（`scene.updatePlayer` / `damagePlayer` / `updatePickups` 等）。
- 武器 4 把的全部战斗字段：`tuning.weapons[id]`（`damage`/`intervalSec`/`rangePx`/`arcDeg`/`comboMults`/`knockbackPx`/`projectileSpeedPx`/`maxRangePx`/`pierceBase`/`splashRadiusPx`/`splashRatio`）—— `scene.startMeleeSwing`/`performMeleeHit`/`startRangedAttack`/`updateProjectiles`。
- 敌人：`tuning.enemies[id].{hp,radiusPx,speedPx,attack.*,xp,gold,preferredDistPx}` —— `createEnemy`/`updateEnemies`。F1 池 `F1_ENEMIES` 从 `unlockFloor===1` 过滤 = slime,bat,skeleton_archer。
- 精英：`content-f1.json eliteVariant.*`（hpMult 3 / damageMult 1.3 / radiusMult 1.25 / speedMult 1.05 / xp 25 / sameKindMaxPerWave 3 / maxAliveEnemies 12）—— `scene.createEnemy`/`spawnWave`；精灵 `display_scale` 经 manifest（`ELITE.radiusMult` 用于 drawW=round(16×1.25)=20）。
- Boss：`content-f1.json bossF1.{hp,speedPx,radiusPx,spawnTile,name,doorCloseDelaySec,phaseThresholdHpPct,phaseTransition.*,phase1Loop,phase2Loop,summonMaxAlive}`、`flow.boss.bossDeathReward.*`、`flow.stairs.{rectPx,centerPx,interactionRadiusPx,activationDelaySec,blocking}` —— `createBoss`/`updateBoss`/`onBossDeath`/`updateRoomFlow`。
- 房间与清房：`content.templates.*.waves[].trigger.delaySec`、`spawns[].positions`、`clearReward`、`flow.roomClear.*`、`flow.roomEnterAndDoors.doorInnerTiles`、`entryAnchorByRoom` —— `updateRoomFlow`/`beginCombat`/`clearRoom`/`spawnWave`/`entryAnchor`。
- 祝福效果数值：所有 `content.blessings[].effects` 的 perStar / ByStar / rangePx / widthPx / pierce / delaySec / radiusPx / baseDamage / hpPctThreshold / minHitIndex / resetTimeoutSec / bonusRatioByStar / slowMultiplier / maxSlowPctCap / hp / maxHpAdd / healHp / killsPerTrigger / healPerStar / chancePerStar / extraGold / spreadDeg / maxProjectilesHardCap（后者目前带 `?? 7` 兜底，见 F-09）—— `blessings.computeBlessingStats`/`instantEffects` 与 `scene` 的 `EFF.*`。
- 成长/流程文本：`DYING_SEC 0.8`、`DYING_TIME_SCALE 0.25`、`SHARD_RULES {5,3,10,20}`、`META_RULES {100,6,0.04,0.04,0.4}`、`SAVE_STORAGE_KEY 'eota_save_v1'`、`DRAFT_ANTI_MISCLICK_SEC 0.25`、`DRAFT_DECLINE_GOLD 10`、`DRAFT_FREE_REROLLS 1`、`DRAFT_RULES.*`（choicesPerDraft 3、tagWeightStepPerOwned 0.15、tagWeightMultCap 2.5、archetypeGuarantee.minOwnedDistinctTagCards 2、fallbackCardId f_life_crystal、weight 公式）—— 实测输出见 §8。
- 经验：`tuning.formulas.levelXpCumulativeFromLv1` 差分得 `xpNeededToAdvance`（实测 30,48,…,174,0），`maxLevel=10`、`excessXpAtMaxLevelGoldRate` 1:1 折金币 —— `checkLevelUp`。
- 掉落：`tuning.lootAndShop.{bloodOrbDropFromMobChance,bloodOrbHealHp,bloodOrbDropFromChance…}`、`tuning.player.pickupMagnetRadiusPx` —— `killEnemy`/`clearRoom`/`updatePickups`。
- 素材：21 个 `blessing_<id>` 图标、`xp_gem`、4 个投射物、Boss 2 帧、精英 4 帧、6 个触摸素材、`ui_btn_interact`、`btn_pause` 等经 `assets/pixel/manifest.json` 的 `path/role/item/kind` 匹配（不手写文件名）。

### 7.2 程序占位（设计无字段或标 provisional，且已/应登记）
| 值 | 现值 | 分类说明 / 应同源字段 |
| --- | --- | --- |
| `projectileRadiusPx` | 3 px | addendum-1 `params[key=projectileRadiusPx]` `provisional: true`（无设计依据） → 目前写死在 `PATTERN_PARAMS`；#12 改读 addendum 后仍是「占位」性质（数值本身经 #11 登记）。 |
| `SAFE_INSET_CSS_PX`（触控） | 4 CSS px | `flow-ui-f1.json touchLayout.clampRule` 只说 `safeInset` 未给数值；属 `touchControls.ts`（不在本卡范围，仅列出避免混淆）。 |
| 祭坛价格/等级 | 30 起翻倍 / 最高 5 级 | **不是占位**——tuning 有字段（F-01），属硬编码残留，应在三类中定为「硬编码残留」。 |
| 其它（`PATTERN_PARAMS` 中非 provisional 的 10 项） | 与 addendum 同值 | 设计有依据（addendum `provisional:false`），但程序没读文件 → 归「硬编码残留」而不是占位（见 7.3）。 |

### 7.3 硬编码残留（应改为读规格/JSON）
| 值 | 代码位置（引文） | 应同源字段 |
| --- | --- | --- |
| `PATTERN_PARAMS` 11 项（48/12/3/0/0.12/0.12/1.0/3/0.5/0.12/0.3） | `tuning.ts` → `PATTERN_PARAMS` | `tuning-v0.1-addendum.json` → `params[].amount`（`programKey` 已逐一对应） |
| `swordWaveSpeedPx = 360` | `tuning.ts` → `PATTERN_PARAMS.swordWaveSpeedPx`；`scene.spawnSwordWave` 读取 | `tuning-v0.1-addendum-2.json` → `addendum2Entries[0].entryValue = 330`（360 越界） |
| 祭坛 `30` / `×2^rank` / 最高 `5` 级 | `persistence.ts` → `PLACEHOLDER_ALTAR_BASE_COST`/`PLACEHOLDER_ALTAR_MAX_RANK`/`altarUpgradeCost`/`sanitizeSave` | `tuning.deathAndRestart.metaUpgrades[].{maxRank,rankCosts}` |
| 冲刺冷却合计封顶 `0.4` | `scene.updatePlayer` 的 `Math.min(0.4, …)` | `META_RULES.dashCap`（`flowSpec` 已解析）或 `content.blessings[id=c_dash_cd].effects[0].groupCapWithMeta` |
| 攻速上限 `2.0` | `scene.startMeleeSwing` / `startRangedAttack` 的 `Math.min(2.0, 1 + bs.attackSpeedPct)` | `tuning.formulas.attackInterval` 文本（现无独立字段，可解析或请设计增补） |
| `floor = 1` | `scene.settleRun` 的 `const floor = 1;` | `content.FLOOR` |
| 升级池 `'common'` | `scene.checkLevelUp` 的 `this.queueDraft('common', 'level_up')` | `flow.blessingDraft.triggerSources[id=level_up].pool` |
| hardCap 兜底 `7` | `scene.startRangedAttack` 的 `: 7` | `r_multishot.effects[0].maxProjectilesHardCap`（缺失应抛错） |
| boss 待机帧 `0.45` | `renderer.drawBoss` 的 `scene.runTime / 0.45` | 无对应字段（`PATTERN_PARAMS.enemyFrameSec=0.3` 未覆盖 Boss）→ 需设计补或改读 |
| `drawSlashes` 的 `longsword.rangePx` | `renderer.drawSlashes` 的 `reqNum(MELEE_WEAPON.rangePx, …)` | 当前武器 `weapon.rangePx`（双刃 38） |
| boss 召唤上限读 `BOSS.summonMaxAlive` / 未读 `op.maxAliveSummons` 与 `op.enemyId` | `scene.bossSummon` | `content.bossF1.phase1Loop/phase2Loop` 的 `maxAliveSummons`/`enemyId`（当前数值同为 4/bat） |
| `critChance` 的 `cap 0.8` 未应用 | `blessings.computeBlessingStats` 的 critChance 分支 | `content.blessings[id=c_crit].effects[0].cap` |

> 注：`tuning.formulas.levelXpCumulativeFromLv1`/`player.*` 等全部 `TUNING` 字段本身是同源的；上表只列「数值在代码里另写了一份」的残留。`game/scripts/verify.mjs` 顶部还有一份 `GAP_PARAMS` 字面量（当前 48/12/3/0/0.12/…/360），它是测试侧期望值，也应随 #12 改为读 addendum（否则 addendum 一改门禁就与实现一起漂）；`content6.mjs` 同理，未逐行核对其全部字面量。

## 8. 复核命令与实测输出（均只读；esbuild 只写 `%TEMP%\zm3_touch\`）

1. `cd game && npx tsc --noEmit`（18:03 前执行）：只剩 `src/ui/touchControls.ts` 已由我修复为 0 错；随后 18:06 再跑（未保存输出）以工作树为准。
2. 用 `game/node_modules/esbuild` 的 build API 把 `src/game/flowSpec.ts`、`src/game/persistence.ts`、`src/game/tuning.ts` 分别 bundle 到 `%TEMP%\zm3_touch\`，`node` 调用纯导出：
   ```
   DYING_SEC 0.8 DYING_TIME_SCALE 0.25
   SHARD_RULES {"floorCoef":5,"eliteCoef":3,"bossCoef":10,"victoryCoef":20}
   META_RULES {"hpBase":100,"hpPerRank":6,"dmgPerRank":0.04,"dashPerRank":0.04,"dashCap":0.4}
   SAVE_STORAGE_KEY eota_save_v1
   DRAFT_ANTI_MISCLICK_SEC 0.25 DRAFT_DECLINE_GOLD 10 DRAFT_FREE_REROLLS 1
   UI element total 66 screens 9
   altar costs rank0..5: 30,60,120,240,480,0
   sanitize lastUsedWeapon='bogus' => bogus
   sanitize meta 99 => {"hp":5,"dmg":0,"dash":2}
   sanitize shards 'abc' => 0
   sanitize bestClearTimeSec=-5 => {"runs":0,"clears":0,"bestFloor":0,"bestClearTimeSec":-5}
   PATTERN_PARAMS keys: 12
   slimeLungeTriggerPx: program=48 addendum=48 SAME  …（10 项同 SAME）
   swordWaveSpeedPx: program=360 addendum2=330 DIFF
   INITIAL_WEAPONS: longsword,shortbow,staff,dualblades
   xpNeeded 1..10: 30,48,66,84,102,120,138,156,174,0
   F1_ENEMIES: slime,bat,skeleton_archer
   ```
3. `persistence` 假存储实测：空 load → 默认 save；写后 key=`eota_save_v1`，value 含 `shards:42, metaRanks.hp:1`；reload shards=42；坏 JSON → shards 0、lastUsedWeapon longsword。
4. 图标映射脚本（直接读 JSON）：`blessings: 21 icons: 21` / `blessings without icon: []` / `icons without blessing: []` / 全部 16×16 display_scale 2 / fallback `f_life_crystal`。
5. 代码顺序核对：`Select-String -Path game/src/game/scene.ts -Pattern 'e\.burning = false|bs\.pyroCore && e\.burning'` → 1495 `e.burning = false;` 在 1547 `if (bs.pyroCore && e.burning)` 之前；`grep -rn "situationalMultLossPerExtraProj\|extraProjPerStar" game/src` → 0 命中。
6. `main.ts` 接线核对：`Select-String -Path game/src/main.ts -Pattern flowState,tickDying,tickDraftAge,loadSave,writeSave,altarUpgradeCost,META_RULES,DRAFT_RULES,beginDying,abandonRun,canInteractNow,setAimVector` → 每个符号 0 命中。
7. 未跑 `npm run build` / `npm run verify`：它们会写 `game/dist`、`game/artifacts`（只读约束），且快照时 `main.ts` 未接线、`tsc` 仍在途，运行结果不具参考性。

## 9. 未覆盖与限制
- `main.ts` 未接线（Q-01）→ 本卡无法在真实浏览器里验证状态机、死亡链路、存档入账、祭坛购买、武器选择入口；只能对 scene/persistence/blessings 的纯逻辑与引文做静态核对。
- #10 仍在写：快照后文件可能继续变；提交前已按卡面要求重读最新工作树核对（见文末「复核更新」）。
- 未逐行检查 `verify.mjs`（45 KB，旧 #6 版）与 `content6.mjs`（57 KB）的全部期望值字面量；只指出其顶部 `GAP_PARAMS` 是第二份数值表。
- 未运行真实战斗平衡实测（伤害数字与手感需 #15 实机）；本报告只是「规格↔代码」一致性核对。
- 触控 `touchControls.ts` 不在本卡范围（见披露）。
- 某些设计意图可能有歧义（例如 `scaleWithDamagePct` 是否包含局外 meta）：本报告以 `core-loop-and-numbers.md` 第 203 行「damagePctTotal 含永久利刃锤炼」的原文为准，已按已确认偏差列 F-05；如设计另有口径需设计成员裁定。

## 10. 复核更新（提交前重读最新工作树；追加，不改写 §1–§9 快照）

### 更新 1 — 2026-12-26 18:08:05（Asia/Shanghai）
- 工作树变化：`game/src/game/scene.ts` 在 18:07:40 由 87,517 字节变为 88,039 字节（+522，lastWriteTime 18:07:40）；`main.ts` 仍为 17:09:36 / 14,786 字节旧版；`flowUi.ts` 18:00:03、`renderer.ts` 18:03:09、`tuning.ts`/`persistence.ts` 17:45:05 未变。
- 对最新 `scene.ts` 重跑 §8 第 5 项的 grep：`e.burning = false` 仍在 `if (bs.pyroCore && e.burning)` 之前（新行号 1508 与 1560）；`damage: w.damage.value`（新行号 1273）仍在，`situationalMultLossPerExtraProj`/`extraProjPerStar` 仍 0 命中，`scaleWithDamagePct === true ? 1 + bs.damagePct : 1` 两处仍在（1397、1414）；`Math.min(0.4, …)`（1154）、`Math.min(2.0, …)`（1217/1241）、`const hardCap … : 7`（1255）、`const floor = 1;`（2119）、`queueDraft('common', 'level_up')`（2178）仍在。
- 结论：**F-01～F-10 与 Q-01～Q-03 全部仍成立（行号按引文顺延；引文与状态未变）**；已修复 0 条。快照 §1 的 `scene.ts` mtime/字节数以本条为准；其余文件同 §1。
- 复核命令：`cd game && Select-String -Path src\game\scene.ts -Pattern 'e\.burning = false|bs\.pyroCore && e\.burning|situationalMultLoss|extraProjPerStar|scaleWithDamagePct === true|const floor = |queueDraft\(.common|Math\.min\(0\.4|Math\.min\(2\.0|const hardCap'`。
