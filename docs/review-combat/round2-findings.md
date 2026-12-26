# 第二轮独立只读复核：#10 提交版本的 F-01～F-10 修复验证与 main.ts 接线核对

> 状态：**完成**（#27，取代 #21）。
> 作者：织码3（agent-12，只读复核）。本轮对仓库的唯一写入是本文件；其余产物都在 `%TEMP%\zm3_r2\`。
> 复核对象：#10 提交时的工作树（2026-12-26 18:55:31 submit）。判定一律以 18:57:02 起点快照和 19:02–19:12 的临时副本实跑为准，**不采信 #10 自述或提交前 artifacts**。
> 关联：#10 Thread headSeq=28；#27 Thread headSeq=3（我的进度在 seq=1、数值同源结论在 seq=3；主理人补充在 seq=2）；#21 Thread headSeq=8（已作废，仅留档）。

## 0. 提交版本与复核快照

| 项 | 值 |
|---|---|
| 复核开始 | 2026-12-26 18:57:02 +08:00。起点快照文件：`%TEMP%\zm3-round2-snapshot-start.json`（148 条：`p/s/m/h` = 相对路径、字节数、mtime、SHA256）。 |
| #10 提交事件 | `submit` 2026-12-26 18:55:31，状态 `pending_acceptance`、revision 3。19:10 再查：`done`、revision 4（已被验收）。本报告只针对提交版。 |
| 提交时工作树 | 18:57 快照 148 文件 = `assets` 71、`docs` 23、`game` 52、`project-001` 2。18:58–19:10 多次 `Get-FileHash` 关键文件全部与快照相同、mtime 未动；我在复核期没有写 `game/`、`docs/design`、`assets`。 |
| 提交后变化（**他人**，不属于 #10 提交内容） | 19:12:08 起 #12 开始修改 `game/`：`tuning.ts` 19:12:08→11686 B `a28e00f3…`；`blessings.ts` 19:12:19→12201 B `c3f57e38…`；`content.ts` 19:12:19→12336 B `ba916e49…`；`scene.ts` 19:12:54→89521 B `aed3dc1d…`。19:13 对照起点快照 `changed_since_snapshot=4`，恰为这 4 个文件且全部在 19:12 后；属 #12 写范围，**不是**我或 #10 的改动。本报告未采用 19:12 后的任何源码；引文均为快照版。 |
| 规格基线（8 份，与 `round2-checklist.md` §0.1 全等） | 见下方基线表：18:57 快照哈希与清单一致，复核期内未变。 |
| Thread | #10 headSeq=28（提交事件 18:55:31）；#27 headSeq=3；#21 headSeq=8（superseded）。 |
| 复核命令与退出码 | 见 §9：副本 `tsc` 0、`build` 0、`verify` 0（93 PASS / 0 FAIL）、`self-verify` 0（6/6 PASS）；纯函数 unit 退出 0（`ALL_OK=true`）；负向 verify 退出 1（92 PASS / 1 FAIL，`VERIFY=FAIL`）；负向 self-verify 退出 1（5/6 PASS）。 |

**规格基线（8 份，sha256；与 checklist §0.1 逐字节相同）**

```text
docs/design/tuning-v0.1.json                9afa735b385ab7affe2db6d19697b4fa1c681c465d349ed8457603edf339229d
docs/design/tuning-v0.1-addendum.json       afe1537a4ebf8ae5142ac8a2731ab93f3f97de698030c28f1648541a1583ede3
docs/design/tuning-v0.1-addendum-2.json     6b76dd1a0d591d93984051fcf6add8adde71d96d4f8bd10c92f3c15bb1571eec
docs/design/content-f1.json                 9cb3152d50a9091516fb4d64ee23984f8307ac5f21538b54dd5924d1753d01ec
docs/design/flow-ui-f1.json                 a4149722cb3bcecabffffab2a4c05ca612b68f556e37b0032058990d06426daa
docs/design/core-loop-and-numbers.md        85e6b6c6061524767e70acb61ef21d9591faba36db1d4f642b3826faabbd402e
assets/pixel/manifest.json                  53168cd48b2da3a91bc4493e1b37714b5d90711432cf4fc46e0514bd3ecb12a0
docs/review-combat/round1-findings.md      8b2ef06a2f36701b7f1b4fe1103d24d5c1c890d0faa2662c09562d151d732114
```

**#10 提交版关键文件（18:57 快照，sha256 全值；19:10 复算一致）**

| 文件 | 字节 | mtime | sha256 |
|---|---:|---|---|
| game/src/main.ts | 32092 | 18:35:34 | 8c0dda0e37de19305f5407bfc66c4021b3c5c23429f9378b94f82d208c275466 |
| game/src/game/scene.ts | 88754 | 18:18:45 | 76ac559b7b0a0b089f10bdb943125e75f73b7d087515da6f91a09e68caf6e40d |
| game/src/game/renderer.ts | 25089 | 18:35:34 | 607b79ffc37309728be41891a121735f398e5264585546f4e1e3480c5b042686 |
| game/src/game/persistence.ts | 5026 | 18:11:46 | 05bccd385d33a9c841a2eae8bdc9ae109528cf3fb0ae8fec77372d7e35c519a0 |
| game/src/game/tuning.ts | 6524 | 18:11:46 | d515ae47b87578619f1154d7c5d6e2940b081a18cf2bd403ef63900d4b6889d2 |
| game/src/game/blessings.ts | 11940 | 18:11:46 | ba9c4b8a821a57b66367d5288dafc2674ed9c520ed271d5423aa01266790729d |
| game/src/game/flowSpec.ts | 7966 | 18:11:46 | be0df70be608735896990d5f072534aa86c7082a60044e804659ecdf95136f62 |
| game/src/game/flowUi.ts | 22065 | 18:11:46 | 9422cdf43ab3f3290bfdf9fc83c85ced2d24448458984e8382c570758b80f472 |
| game/src/game/assets.ts | 8180 | 17:45:06 | a2522f6aeefdd1edf37eb2dfcc9cae536579e71cd23df799b339b4a7f105c947 |
| game/src/game/content.ts | 11475 | 16:56:31 | 3d19cab551ba9d16d80e7a8347744dda038af62818cda1bcc6a3ab7e760cdf19 |
| game/src/game/world.ts | 6693 | 16:56:40 | 17b9dce8e178af33bea8f894be14ef005afcd18645769de1c095df5601791acb |
| game/src/ui/touchControls.ts | 23554 | 18:33:48 | 2f9ca6ff751571003567620636a6d3a112b7800803d063cba79e04b903ab3fe4 |
| game/src/core/input.ts | 6378 | 18:00:04 | 373c38f6ef206f13cd38bd05c58a059b562cdd9ed2860eb4aa7c4afb9874c111 |
| game/index.html | 1975 | 18:03:09 | ba8f411193e588fae0e0f0cf0f6e1bf726008a3c0fb0a2def558a0de325760bb |
| game/src/style.css | 5504 | 18:03:09 | 9e9a028b3ed1edb5e4e2eb5326e95e18802fe768ef4a6de4380ec84bc7b4770f |
| game/scripts/verify.mjs | 46457 | 18:33:24 | 6c8f6ed8dd6563e89d81f393bf71acf25998a11303eb4ec6b09f24634f5cfc2d |
| game/scripts/content6.mjs | 58442 | 18:33:24 | 5f76566446439ad4457872d6089e443edc54e2386f9be0bce0c4225aa3a14041 |
| game/scripts/flow10.mjs | 49226 | 18:35:34 | aae6320fb1d72cc2c6b7badc91fd911f26234651ae03aed250c815835b785387 |
| game/scripts/self-verify-fixes.mjs | 14332 | 18:40:55 | e87bcd9d668bb3d924a6de580f07873ac5191a899f49368e55ad0715d62b239a |
| game/README.md | 41685 | 18:36:55 | d8b3452d06d169ddc73647c7ce689a8424be6000fccf720c7174123a56e7b64b |
| game/package.json | 539 | 16:17:26 | 92b0bf45c51ffcf500b779a3c7fc0e442622cbdad08f1d783daa02c88bcd1c1b |

> artifacts 说明：我 18:57 快照时 `game/artifacts/verify-report.json` 的 mtime 为 18:56:32、sha256 前缀 `77a903d24155…`，与 #10 提交证据摘要里的 `f391dc…` 不同；`self-verify-fixes.json` mtime 18:56:36。这些是 18:56 的复跑产物，**不是**我的判定来源；我另在 `%TEMP%` 副本重跑。`final-verify.log`、`final-build.log`、`final-selfverify.log`、`submit-gate-report.md` 与提交证据的 sha256 一致（未改）。`git status` 报 `not a git repository`，所以只读证明用快照哈希、mtime 与 `Get-ChildItem`。

## 1. F-01～F-10 逐条修复状态

**统计：已修复 6 条（F-01、F-03、F-05、F-06、F-07、F-10）；部分修复 2 条（F-04、F-09）；未修复 2 条（F-02、F-08）；修复引入新问题 0 条。**
其中按主理人裁定归 #12 的：F-02、F-08 未修；F-09 部分残留；F-04 的 `extraProjPerStar` 未读；F-07 已顺手修复（与 #10 交账「不改」不一致，见下）。无一项需列 #14 必修（3 个历史 FAIL 的收口见 §3.1）。

| 编号 | 首轮严重度 | 修复状态 | 复核时间 |
|---|---|---|---|
| F-01 | 阻断 | 已修复 | 18:58–19:06 |
| F-02 | 阻断 | 未修复（本轮不修，归 #12；无新错误断言） | 18:58–19:06 |
| F-03 | 一般 | 已修复 | 18:58–19:06 |
| F-04 | 一般 | 部分修复（核心生效；归 #12 补 `extraProjPerStar`） | 18:58–19:06 |
| F-05 | 一般 | 已修复 | 18:58–19:06 |
| F-06 | 一般 | 已修复 | 18:58–19:06 |
| F-07 | 建议 | 已修复（顺带修；交账口径不一致，归 #12 记账） | 18:58–19:06 |
| F-08 | 建议 | 未修复（归 #12） | 18:58–19:06 |
| F-09 | 建议 | 部分修复（3 项已改，3 项残留，归 #12） | 18:58–19:06 |
| F-10 | 建议 | 已修复 | 18:58–19:06 |

> 复核时间说明：以上时间覆盖静态引文、纯函数单测（19:01）和副本实跑（19:02 起）。行号一律为定位辅助，断言以引文为准。

### F-01 祭坛数值 —— 已修复

- **修复状态**：已修复。
- **代码引文**（#10 提交版 `game/src/game/persistence.ts`，下同）：
  - `/** 祭坛价格与等级上限唯一来源：tuning-v0.1.json deathAndRestart.metaUpgrades（maxRank=3，rankCosts 按级读） */` 下方：`const list = TUNING.deathAndRestart.metaUpgrades; const find = (id: string) => { const m = list.find((x) => x.id === id); if (!m || !Array.isArray(m.rankCosts) || m.rankCosts.length !== m.maxRank) { throw new Error(\`tuning deathAndRestart.metaUpgrades 缺少或 rankCosts 长度不符: ${id}\`); } return m; }; return { hp: find('meta_hp'), dmg: find('meta_dmg'), dash: find('meta_dash') } as const;`。
  - `export function altarMaxRank(key: MetaKey): number { return META_UPGRADES[key].maxRank; }`；`export function altarUpgradeCost(key: MetaKey, currentRank: number): number { const def = META_UPGRADES[key]; if (currentRank < 0 || currentRank >= def.maxRank) return 0; const cost = def.rankCosts[currentRank]; if (typeof cost !== 'number' || !Number.isFinite(cost) || cost < 0) { throw new Error(\`tuning metaUpgrades rankCosts[${currentRank}] 非法 (${key})\`); } return cost; }`。
  - `sanitizeSave`：`hp: Math.min(altarMaxRank('hp'), nonNegInt(meta.hp, 0))`，dmg、dash 同式（旧占位上限 5 被替换）。
  - 调用方：`main.ts` `buyMetaRank`：`const rank = save.metaRanks[key]; if (rank >= altarMaxRank(key)) return false; const cost = altarUpgradeCost(key, rank); if (cost <= ZERO || save.shards < cost) return false; save.shards -= cost; save.metaRanks[key] = rank + ONE; persistMeta(); return true;`。`flowUi.ts` `drawAltarModal`：`const maxRank = altarMaxRank(b.key as MetaKey); const cost = altarUpgradeCost(b.key as MetaKey, cur);`。
  - 旧符号消失：`PLACEHOLDER_ALTAR_BASE_COST` / `PLACEHOLDER_ALTAR_MAX_RANK` / `30 * Math.pow(2, rank)` / `PLACEHOLDER_ALTAR_MAX_RANK` 均 0 命中（unit 行 `F01_NO_PLACEHOLDER: PLACEHOLDER_ALTAR / Math.pow(2 occurrences=0`）。
- **规格依据（文件＋字段路径＋原文引文）**：
  - `docs/design/tuning-v0.1.json → deathAndRestart.metaUpgrades[0]`：`{"id":"meta_hp","name":"生命锤炼","maxRank":3,"bonusPerRank":"+6 最大生命（满级+18）","rankCosts":[20,40,60]}`；`[1]` `meta_dmg` `maxRank:3` `rankCosts:[25,50,75]`；`[2]` `meta_dash` `maxRank:3` `rankCosts:[20,40,60]`；`deathAndRestart.metaFullUpgradeTotalCost: 390`。
  - `docs/design/core-loop-and-numbers.md` §5.2：`共 3 条线、每条最多 3 级（rank ∈ 0..3）… 生命锤炼 … 价格 20 / 40 / 60 印记；利刃锤炼 … 25 / 50 / 75；疾风步 … 20 / 40 / 60 … 满级总花费 = 120 + 150 + 120 = 390 印记`。
- **可复现检查方法**（均只写 `%TEMP%`）：
  1. esbuild 打包 `game/src/game/persistence.ts` 为 Node CJS，调用 `altarMaxRank` / `altarUpgradeCost` / `sanitizeSave`。
     输出（`%TEMP%\zm3_r2\evidence\unit-r2.log`）：`PASS F01_COST_hp: altarUpgradeCost(hp,0..3)=[20,40,60,0] spec=[20,40,60,0] maxRank=3`；dmg `[25,50,75,0]`；dash `[20,40,60,0]`；`PASS F01_TOTAL: sum of three rankCosts=390 spec.metaFullUpgradeTotalCost=390`；`PASS F01_SANITIZE_META: sanitizeSave metaRanks hp99,dmg-3,dash2.9 -> {"hp":3,"dmg":0,"dash":2}`。
  2. 副本跑 `node scripts/self-verify-fixes.mjs`（提交版新门禁）：`PASS F01_ALTAR_META_SAME_SOURCE: hp 实付[20,40,60,0] (规格[20,40,60,0]) rank=3；dmg 实付[25,50,75,0] …；dash …；sanitize 后 metaRanks={"hp":3,"dmg":3,"dash":0} lastUsedWeapon=longsword`（`copy-selfverify.log` 第 1 行）。
  3. 副本 `npm run verify`：`PASS FLOW10_ALTAR_COST_MAXRANK_SAME_SOURCE`（实测三线扣费、3 级后拒购、余额不足拒购、存档键），总 93 PASS / 0 FAIL（`copy-verify.log`）。
  4. `Get-Content game/README.md`：§8.2 `祭坛价格与上限已同源…`、`旧说法『tuning 没有祭坛价格字段、30×2^rank、上限 5 级』已作废`。
- **建议修法**：已收口，不需再改。两个非阻断备注：① `deathAndRestart.metaFullUpgradeTotalCost`（390）只在 `tuning.ts` 的类型声明里出现，运行时没有直接读它；390 由三组 `rankCosts` 求和得到（已与规格值相等）。可在 #12 顺带加“求和 === metaFullUpgradeTotalCost”的启动断言。② `FLOW10_README_GAPS_AND_PLACEHOLDER_NOTES` 只检查 README 含有 `metaUpgrades` / `flowUi.ts` / 无缺失延后键，不检查旧措辞是否被删除；“旧口径作废”是靠读 §8.2 文本判定的。

### F-02 数值同源 —— 未修复（按裁定本轮不修，归 #12）

- **修复状态**：未修复（本轮不修），归 #12。**未发现新断言把 `swordWaveSpeedPx` 写成 360，也未发现文档/注释声称 12 项已同源。**
- **代码引文**：`game/src/game/tuning.ts` 仍只 `import rawTuning from '../../../docs/design/tuning-v0.1.json';`（不 import 任何 addendum）；`export const PATTERN_PARAMS: Readonly<PatternParams> = Object.freeze({ ... swordWaveSpeedPx: 360, ... })` 共 12 键。实测 bundle 输出：`PATTERN_PARAMS | {"slimeLungeTriggerPx":48,"batSineAmplitudePx":12,"batSineFreqHz":3,"meleeWindupSec":0,"meleeSlashEffectSec":0.12,"knockbackDurationSec":0.12,"meleeComboResetSec":1,"projectileRadiusPx":3,"swordWaveSpeedPx":360,"heroIdleFrameSec":0.5,"heroWalkFrameSec":0.12,"enemyFrameSec":0.3}`；`PASS F02_12KEYS: keys=12 swordWaveSpeedPx=360`。
- **规格依据**：
  - `docs/design/tuning-v0.1-addendum.json → params[]`：11 项与 `PATTERN_PARAMS`（除 `swordWaveSpeedPx` 外）一一对应（例 `key:"slimeLungeTriggerPx", amount:48, programKey:"PATTERN_PARAMS.slimeLungeTriggerPx"`；`projectileRadiusPx` 带 `provisional: true`）。
  - `docs/design/tuning-v0.1-addendum-2.json → addendum2Entries[0]`：`entryKey:"swordWaveSpeedPx"`、`entryValue:330`、`entryLegacyProgramValue:360`、`entrySuggestedBounds:{entryMinInclusive:262, entryMaxExclusive:360}`；`entryDerivation`：「程序现值 360 px/s 的单步位移正好 6.0 px，不满足『小于 6 px』，所以 360 不能作为设计定值」。
- **可复现检查方法**：
  1. `node` 调用 bundle 的 `PATTERN_PARAMS` 与两份 addendum JSON 逐键比对（`evidence/f02-compare.log`）：11 项 `SAME`（含 `projectileRadiusPx` provisional），`swordWaveSpeedPx: program=360 addendum2=330 DIFF`。
  2. `Select-String -Path game\scripts\flow10.mjs,game\scripts\self-verify-fixes.mjs -Pattern 'swordWaveSpeedPx'` → **0 命中**（#10 两个新门禁都没把 360 写进断言）。`Select-String -Path game\scripts\content6.mjs,game\scripts\flow10.mjs -Pattern '360'` 只在 `content6.mjs` 的 `for (; stepsToDoor < 360; stepsToDoor++)` 循环上限命中，不是速度断言；`src` 中 360 只在 `tuning.ts` 的 `PATTERN_PARAMS`。
  3. 旧 `game/scripts/verify.mjs` 顶部仍有 `GAP_PARAMS`，其中 `swordWaveSpeedPx: 360`（测试侧字面量，旧计划遗留，**归 #12**，不是 #10 新增断言）。
  4. 通读 README §8.2：`…在 #10 当前提交版本里，src/game/tuning.ts 的 PATTERN_PARAMS 仍保留这 12 项常量（尚未改为运行时从两份 addendum JSON 读取），其中 swordWaveSpeedPx 程序内仍为 360 px/s…登记为已知偏差，统一由 #12…改为从两份 addendum 读取…；#10 的新门禁不断言 360。` 表内 `swordWaveSpeedPx 360 / 330` 标「已知偏差（360 vs 330），由 #12 收口」；`projectileRadiusPx 3` 标「程序占位值入册」。README 没有“12 项已同源”的说法（`tuning.ts` 也没有此类注释）。
- **建议修法**（归 #12，不是我本轮改动）：`tuning.ts` 改为 import 两份 addendum，`PATTERN_PARAMS` 由 `params[].key/amount` 与 `addendum2Entries[0].entryValue` 生成（缺键抛错，不兜底）；`swordWaveSpeedPx` 取 330；同步删 `verify.mjs` 的 `GAP_PARAMS` 字面量，改读同一来源，并把 `content6.mjs` 的测试侧字面量一并收口。

### F-03 灼烧死亡爆炸可触发 —— 已修复

- **修复状态**：已修复。
- **代码引文**（`game/src/game/scene.ts`）：`private killEnemy(e: EnemyEntity): void { if (!e.alive) return; const wasBurning = e.burning; e.alive = false; e.hp = 0; e.burning = false;` 之后 `if (bs.pyroCore && wasBurning) { const maxDepth = effNum(EFF.pyroExplode.maxChainDepth, 'r_pyro_core.maxChainDepth'); if (this.explosionDepth < maxDepth) this.flameExplosion(e.x, e.y, this.explosionDepth + 1); }`。`flameExplosion`：`radius = effNum(EFF.pyroExplode.radiusPx, ...); dmg = effNum(EFF.pyroExplode.baseDamage, ...); ... if (Math.hypot(t.x - x, t.y - y) > radius + t.radiusPx) continue; this.stats.explosionDamage += dmg; this.damageEnemy(t, dmg, { source: 'pyro_explosion', comboMult: 1, isCrit: false });`（`explosionDepth` 守卫递归）。
- **规格依据**：`docs/design/content-f1.json → blessings[id=r_pyro_core].effects[1]`：`{"timing":"onBurningEnemyKilled","op":"explodeAroundPosition","radiusPx":36,"baseDamage":16,"maxChainDepth":2,"scaleWithDamagePct":false}`；`docs/design/content-f1.md` §4.1：`explodeAroundPosition | 灼烧中敌人死亡时在其位置爆炸`。
- **可复现检查方法**：副本 `node scripts/self-verify-fixes.mjs` → `PASS F03_PYRO_CORE_ON_BURNING_KILL: 源码含 'const wasBurning = e.burning;' 且条件用 wasBurning=true；目标点燃且存活=true、补刀后目标已死=true；旁观怪 HP 38 → 22（掉血 16），explosionDamage 增量=16（r_pyro_core baseDamage=16）`（`copy-selfverify.log` 第 2 行）。这是运行态：先点燃、击杀、再读邻近怪 HP；不是只看源码。
- **建议修法**：已收口；无需改动。

### F-04 每多一发 ×0.88 —— 部分修复（归 #12 补齐同源字段）

- **修复状态**：部分修复。核心数值已生效（`0.88`/`0.76`、spread、硬上限都从规格读），但「每星额外弹数」仍写死 1。
- **代码引文**（`scene.ts` `startRangedAttack`）：
  - `const extraCount = bs.multishotStar > 0 ? bs.multishotStar : 0;` —— **没有乘 `extraProjPerStar`**；`blessings.ts`：`} else if (timing === 'projectilePattern' && op === 'multishotFan') { s.multishotStar = star; }`。全 `src` grep `extraProjPerStar` → 0 命中。
  - 同段：`const eff = BLESSING_BY_ID.r_multishot.effects.find(e => e.op === 'multishotFan');`；`const spreadDeg = reqNum(eff.spreadDegPerExtraProj ...);`、`lossPerExtra = reqNum(eff.situationalMultLossPerExtraProj ...)`、`const n = Math.min(hardCapFromSpec.maxCap, 1 + extraCount);`；角度 `baseAngle + (i - (n - 1) / 2) * spreadDeg * Math.PI / 180`；`shotDamageMult = 1 - (n - 1) * lossPerExtra;`；每发 `damage: round4(w.damage.value * shotDamageMult)`、`radiusPx: PATTERN_PARAMS.projectileRadiusPx`。
  - `maxProjectilesHardCap` 改为 `reqNum(eff.maxProjectilesHardCap, ...)`（缺字段抛错，旧 `?? 7` 不在）。
- **规格依据**：
  - `docs/design/content-f1.md` §4.1：`multishotFan | 远程每次射击额外多发并均布扇形；每多 1 发单发伤害乘区扣 0.12 | extraProjPerStar、spreadDegPerExtraProj、situationalMultLossPerExtraProj`。
  - `docs/design/core-loop-and-numbers.md` 第 226 行：`每有 1 颗额外弹，单发 situationalMult 乘 0.88，即 1 星单发 0.88、2 星单发 0.76，总输出 1.76/2.28 倍`；第 204 行：`situationalMult：条件乘区乘积（多重弹幕单发折扣 1 - 0.12*额外弹数…）`。
  - `docs/design/content-f1.json → blessings[id=r_multishot].effects[0]`：`extraProjPerStar: 1`、`spreadDegPerExtraProj: 24`、`situationalMultLossPerExtraProj: 0.12`、`maxProjectilesHardCap: 7`、`reqWeaponType: 'ranged'`。
- **可复现检查方法**：副本 `self-verify` → `PASS F04_MULTISHOT_PER_PROJECTILE_DISCOUNT: shortbow 基础伤害=16；1星多重射击 2 发单发伤害=[14.08,14.08]（期望 14.08=16×(1-0.12)）；2星 3 发=[12.16,12.16,12.16]（期望 12.16=16×(1-0.24)）`（`copy-selfverify.log` 第 3 行）。Grep 见上：`extraProjPerStar` 在 `src` 0 命中；spread、hardCap 已读并生效（代码引文）。
- **建议修法**（归 #12）：`const eff = ...; const extraPerStar = reqNum(eff.extraProjPerStar, 'r_multishot.extraProjPerStar'); const extraCount = bs.multishotStar * extraPerStar;`，其余 `n`/折扣公式保持基于实际额外弹数。当前 `extraProjPerStar=1`，数值等价；改为读字段后本卡收口。

### F-05 dash 含 metaDamagePct —— 已修复

- **修复状态**：已修复。
- **代码引文**（`scene.ts`）：dash 斩击 `const scale = EFF.dashSlash.scaleWithDamagePct === true ? 1 + bs.damagePct + this.metaDamagePct : 1;`；dash 爆炸 `const scale = EFF.dashBlast.scaleWithDamagePct === true ? 1 + bs.damagePct + this.metaDamagePct : 1;`。`metaDamagePct` 来源：`restart()` 内 `this.metaDamagePct = metaDamagePctBonus(this.metaRanks);`（`persistence.ts` 读 `META_RULES.dmgPerRank`，满级 0.12）。
- **规格依据**：`docs/design/core-loop-and-numbers.md` 第 203 行：`damagePctTotal：所有固定伤害百分比加成加法求和（如利刃 2 星 = +0.24，永久利刃锤炼满级 = +0.12）`；第 228 行：`r_dash_blast … 受 damagePctTotal 加成、可暴击`；`content-f1.json → blessings[id=r_dash_blast/r_dash_slash].effects[...]`：`scaleWithDamagePct: true`。
- **可复现检查方法**：副本 `self-verify` → `PASS F05_DASH_BLAST_SCALES_WITH_META_DAMAGE: 源码 1+bs.damagePct+this.metaDamagePct 出现处数=2（dashSlash/dashBlast 两处）；meta dmg rank 0 冲刺爆炸伤害=30 → rank 3 伤害=33.6（比值=1.1200，期望 1+3×0.04=1.12）`（`copy-selfverify.log` 第 4 行）。`grep` 检查两处都是加号拼进同一乘区，没有重复乘 `metaDamagePct`。
- **建议修法**：已收口；无需改动。

### F-06 保底换卡按权重随机 —— 已修复

- **修复状态**：已修复。
- **代码引文**（`blessings.ts` `drawDraftChoices` 保底分支）：`const cands = remaining.filter((b) => b.tags.includes(tag));` → `let cTotal = 0; for (const b of cands) cTotal += weightOf(b); let cRoll = rng() * cTotal; repl = cands[cands.length - 1]; for (let i = 0; i < cands.length; i++) { cRoll -= weightOf(cands[i]); if (cRoll < 0) { repl = cands[i]; break; } }`。被替换目标仍是权重最低的非 t 卡：`if (lowest < 0 || weightOf(b) < weightOf(BY_ID[picks[lowest]])) lowest = i;`。`weightOf`：`let mult = 1; for (const t of b.tags) mult *= 1 + DRAFT_RULES.tagWeightStepPerOwned * (counts[t] ?? 0); return b.baseWeight * Math.min(DRAFT_RULES.tagWeightMultCap, mult);`。
- **规格依据**：`docs/design/flow-ui-f1.json → blessingDraft.archetypeGuarantee.rule`：`若抽出的 3 张中无任何一张带保底标签 t，则从过滤后可用池中按权重随机取 1 张带 t 且不在当前 3 张内的卡，替换当前 3 张中权重最低的非 t 卡`；同节 `tieBreak`：`多个标签满足时取 ownedDistinctTagCards 最多的；并列取标签字典序第一个`。
- **可复现检查方法**：
  1. 单测注入固定 rng（`evidence/unit-r2.log`）：相同前置、仅最后一位 rng 不同 → `F06 rng[0,0,0,0] -> ["r_berserk","r_dash_blast","r_dash_slash"]`；`F06 rng[0,0,0,0.999] -> ["r_echo_strike","r_dash_blast","r_dash_slash"]`；`PASS F06_WEIGHTED_TWO_OUTCOMES: … r_berserk vs r_echo_strike (weights r_berserk=90*1.3=117, r_echo_strike=100*1.3=130)`。
  2. 5000 次抽样：`F06 5000 seeded draws, guarantee-slot … {"r_echo_strike":2145,"r_berserk":1901} no-攻击 picks: 0`；`PASS F06_DIST_BOTH: both candidates appear; ratio=0.886`。
  3. 副本 `self-verify` → `PASS F06_GUARANTEE_WEIGHTED_RANDOM_SOURCE: …含 'cRoll -= weightOf(cands[i])'=true，无固定排序取 [0] 写法=true；运行态 30 次 rare 草稿候选组合共 28 种不同组合`。
- **建议修法**：已收口；无需改动。

### F-07 c_crit 上限 —— 已修复（顺带；与 #10 交账口径不一致）

- **修复状态**：已修复（`cap` 已实际应用）。#10 交账说 F-07「本轮不改」；提交版却已改，属**口径不一致（已确认偏差）**，功能上不是问题，归 #12 记账。
- **代码引文**（`blessings.ts`）：`const cap = typeof ef.cap === 'number' ? ef.cap : Infinity;`；`else if (stat === 'critChance') critChanceAdd = Math.min(cap, critChanceAdd + per * star);`（round1 时是 `+=`）。
- **规格依据**：`docs/design/content-f1.json → blessings[id=c_crit].effects[0]`：`{"timing":"stat","op":"addPerStar","stat":"critChance","perStar":0.06,"cap":0.8}`；`content-f1.md` §4.1：`addPerStar … 可选 cap 封顶`。
- **可复现检查方法**：单测 `F07 c_crit x3 critChanceAdd= 0.18`、`PASS F07_CAP_APPLIED: critChance branch uses Math.min(cap, ...)`（`unit-r2.log` 第 31–32 行），并读源码引文。**边界说明**：F1 的 `critChance` 最大 0.05 + 3×0.06 = 0.23 < 0.8，当前玩法到不了 cap；本项只验证了分支确实应用 `Math.min(cap, …)`（静态+单测），未做运行态触顶测试。
- **建议修法**：代码无需改。请 #12 把「F-07 已顺手修复」记进同源收口账，并更正「F-07 不改」的口径。

### F-08 硬编码上限（0.4 / 2.0）—— 未修复（归 #12）

- **修复状态**：未修复，归 #12。
- **代码引文**（`scene.ts`）：`const totalDashRed = Math.min(0.4, bs.dashCdReductionPct + metaDashCdReduction(this.metaRanks));`；两处 `p.attackCooldown = w.intervalSec.value / Math.min(2.0, 1 + bs.attackSpeedPct);`；`blessings.ts` 的 `const cap = typeof ef.cap === 'number' ? ef.cap : Infinity;` 对 `c_dash_cd` 得到 Infinity（它只有 `groupCapWithMeta: 0.4`，不是 `cap`）。
- **规格依据**：`docs/design/core-loop-and-numbers.md` / `tuning-v0.1.json → formulas.attackInterval`：`baseInterval / min(2.0, 1 + attackSpeedPctTotal)`；`docs/design/content-f1.json → blessings[id=c_dash_cd].effects[0]`：`{"timing":"stat","op":"addPerStar","stat":"dashCdReductionPct","perStar":0.08,"groupCapWithMeta":0.4}`；`flow.runStart.metaModifiersAppliedAtRunStart[2]`（`flowSpec.ts` 已解析为 `META_RULES.dashCap = 0.4`）。
- **可复现检查方法**：`Select-String -Path game\src\game\*.ts -Pattern 'groupCapWithMeta'` → 只在 `flowSpec.ts`（未被 scene 使用）；`Select-String -Path game\src\game\scene.ts -Pattern 'Math\.min\(0\.4|Math\.min\(2\.0'` → 上面三处；`dashCap` 在 `scene.ts` 无命中。静态确认，无运行态门禁。
- **建议修法**（归 #12）：`0.4` 改 `Math.min(META_RULES.dashCap, …)`（或令 `computeBlessingStats` 对 `groupCapWithMeta` 先组内封顶、再与 meta 合计封顶 0.4）；`2.0` 从 `formulas.attackInterval` 文本解析或请设计给独立字段。

### F-09 其他硬编码 / 读取错位 —— 部分修复（3 项已改、3 项残留；归 #12）

- **修复状态**：部分修复。已改：`floor`、`??7` 兜底、`drawSlashes` 的范围。仍在：`'common'` 升级池、Boss 召唤上限/敌人来源、Boss 待机帧 0.45。
- **代码引文（已改，`scene.ts`）**：`const floor = FLOOR;`（`content.ts` 有 `export const FLOOR = content.floor`，当前值 1）；`maxProjectilesHardCap` 现由 `reqNum(eff.maxProjectilesHardCap, ...)` 读（缺则抛错）；`startRangedAttack` 用 `const range = reqNum(w.rangePx, 'weapons.longsword.rangePx');` 并写进投射物 `rangePx`，`renderer.drawSlashes` 改用 `s.rangePx`（不再读 `MELEE_WEAPON.rangePx`）。
- **代码引文（残留）**：
  - `scene.ts → checkLevelUp`：`this.queueDraft('common', 'level_up');`（`flow.blessingDraft.triggerSources[id=level_up].pool` 未读）。
  - `scene.ts → bossSummon`：`if (aliveSummons >= BOSS.summonMaxAlive) return; let budget = BOSS.summonMaxAlive - aliveSummons;`，并用 `tpl.waves.find(w => w.trigger.type === 'onBossSkillOp')` 的 `wave.spawns`；未读 `op.maxAliveSummons` / `op.enemyId`。
  - `renderer.ts → drawBoss`：`const frame = Math.floor(scene.runTime / 0.45) % 2;`（0.45 无字段来源）。
- **规格依据**：`docs/design/content-f1.json → floor`（=1，`content.ts` 的 `FLOOR`）；`docs/design/flow-ui-f1.json → blessingDraft.triggerSources[id=level_up].pool`（=`common`）；`content-f1.json → bossF1.phase1Loop/phase2Loop` 的 `summon…maxAliveSummons:4`、`enemyId:"bat"`；`content-f1.json → blessings[id=r_multishot].effects[0].maxProjectilesHardCap:7`；`tuning-v0.1.json → weapons` 的 `rangePx`（dualblades=38、longsword=46）；Boss 待机 0.45 在设计中**没有对应字段**（`PATTERN_PARAMS.enemyFrameSec=0.3` 只覆盖普通敌人）。
- **可复现检查方法**：`Select-String -Path game\src\game\scene.ts,game\src\game\renderer.ts -Pattern "queueDraft\('common'|summonMaxAlive|maxAliveSummons|enemyId|runTime / 0\.45|const floor|reqNum\(w\.rangePx|s\.rangePx"` 得上述命中；读 `renderer.drawSlashes` 已用 `s.rangePx`。均为静态确认（这些残留本条不设门禁）。
- **建议修法**（归 #12）：升级池改 `DRAFT_RULES.triggerSources.level_up.pool`（按已解析结构取）；`bossSummon` 读当前 phase 循环 op 的 `maxAliveSummons`/`enemyId`；0.45 请设计补字段（例如 bossIdleFrameSec）或改读已经同源的字段——不能自行把它写成设计值。

### F-10 sanitizeSave 拒绝非法值 —— 已修复

- **修复状态**：已修复。
- **代码引文**（`persistence.ts`）：
  - `lastUsedWeapon: typeof r.lastUsedWeapon === 'string' && TUNING.weapons.some((w) => w.id === r.lastUsedWeapon) ? r.lastUsedWeapon : def.lastUsedWeapon,`
  - `bestClearTimeSec: typeof rec.bestClearTimeSec === 'number' && Number.isFinite(rec.bestClearTimeSec) && rec.bestClearTimeSec >= 0 ? rec.bestClearTimeSec : null,`
  - meta 上限同 F-01；`records` 的 runs/clears/bestFloor 走 `nonNegInt`。
- **规格依据**：`docs/design/flow-ui-f1.json → runStart.initialWeaponHighlight`（`lastUsedWeapon，缺省 longsword`）；可选武器是 `tuning.weapons` 中 `unlock=initial` 的 4 把。实测 `TUNING.weapons` 就 4 条：`longsword,shortbow,staff,dualblades`（`unit-r2.log` `PASS Q03_WEAPONS_ONLY_4`）；`flow.restart` / 存档字段要求 `bestClearTimeSec` 为非负有限数或 null。
- **可复现检查方法（含拒绝 `bogus` 与 `-5`）**：bundle `persistence.ts` 调 `sanitizeSave`（`unit-r2.log`）：
  - `PASS F10_WEAPON_REJECT_BOGUS: sanitizeSave lastUsedWeapon=bogus -> longsword`
  - `PASS F10_WEAPON_REJECT_NONEMPTY: lastUsedWeapon='excalibur' -> longsword`
  - 四把初始武器逐一 `ACCEPT`；`PASS F10_TIME_-5: records.bestClearTimeSec=-5 -> null expected null`；`0 -> 0`、`12.34 -> 12.34`、`NaN -> null`、`Infinity -> null`、字符串 `'5' -> null`。
  - `sanitizeSave({})` 默认值正常；`metaRanks:"bad"` 不抛错，归一为 0/0/0。
  - 副本 verify：`PASS FLOW10_SAVE_CORRUPT_RECOVERY_AND_SANITIZE - 坏 JSON 回退 status=corrupted_recovered；脏字段清洗后 meta={"hp":3,"dmg":0,"dash":2} lastWeapon=longsword bestClear=null bestFloor=0`。
- **建议修法**：已收口；无需改动。`TUNING.weapons` 当前等于 4 把初始武器，所以用 `TUNING.weapons.some` 做白名单没有放过非初始武器；将来若新增非初始武器需把白名单收紧到 `unlock=initial`。

## 2. 裁定核对专项

| 核对项 | 结论 | 证据（文件＋字段路径＋原文引文 / 实测） |
|---|---|---|
| F-01：读 `tuning-v0.1.json → deathAndRestart.metaUpgrades`（maxRank 3、三组 rankCosts、total 390） | **通过** | `persistence.ts` `const list = TUNING.deathAndRestart.metaUpgrades;` → `find('meta_hp'/'meta_dmg'/'meta_dash')`；`altarUpgradeCost` 返回 `def.rankCosts[currentRank]`；unit：hp `[20,40,60,0]`、dmg `[25,50,75,0]`、dash `[20,40,60,0]`、maxRank 均 3；`F01_TOTAL: …=390 spec.metaFullUpgradeTotalCost=390`。**390 是求和推导；`metaFullUpgradeTotalCost` 本身只在 tuning.ts 类型声明出现，运行时未读**（非阻断，建议 #12 加一致性断言）。 |
| F-01：`sanitizeSave` 上限 3 | **通过** | `hp: Math.min(altarMaxRank('hp'), nonNegInt(meta.hp, 0))`（dmg/dash 同）；实测 `sanitizeSave({metaRanks:{hp:99,dmg:-3,dash:2.9}})` → `{"hp":3,"dmg":0,"dash":2}`（unit 第 8 行）。 |
| F-01：README 旧口径作废并有门禁 | **通过（门禁强度有限，已注明）** | README §8.2（`game/README.md` 第 163 行前后，按引文）：`祭坛价格与上限已同源（不再是占位）…全部读取 docs/design/tuning-v0.1.json → deathAndRestart.metaUpgrades：maxRank = 3…旧说法『…30×2^rank、上限 5 级』已作废。` 门禁：`F01_ALTAR_META_SAME_SOURCE`（`self-verify-fixes.mjs`，实测 6/6 含 PASS）+ `FLOW10_ALTAR_COST_MAXRANK_SAME_SOURCE`（verify 实测 PASS）。README 门禁 `FLOW10_README_GAPS_AND_PLACEHOLDER_NOTES` 只查 `metaUpgrades`/`flowUi.ts`/缺失延后键，**不检查旧措辞是否消失**；旧口径作废按文本判定。 |
| F-02：没有新断言把 `swordWaveSpeedPx` 写成 360 | **通过** | `flow10.mjs`、`self-verify-fixes.mjs` 搜 `swordWaveSpeedPx` 0 命中。旧 `verify.mjs` 的 `GAP_PARAMS` 仍有 `swordWaveSpeedPx: 360`——属旧测试侧字面量，归 #12，不是新断言。`content6.mjs` 里 `360` 是 `stepsToDoor < 360` 的循环上限，不是速度断言。 |
| F-02：没有任何文档或注释声称 12 项已同源（归 #12） | **通过** | README §8.2：`…PATTERN_PARAMS 仍保留这 12 项常量（尚未改为运行时从两份 addendum JSON 读取）…swordWaveSpeedPx 程序内仍为 360 px/s…`，表内标「已知偏差（360 vs 330），由 #12 收口」、`projectileRadiusPx 3` 标「程序占位值入册」；§9.3 重复同一口径。`tuning.ts` 也无“已同源”注释。旧测试 `GAP_PARAMS` 字面量归 #12（见上）。 |
| F-03：爆炸可触发 | **通过** | `const wasBurning = e.burning;` 先保存后清 `e.burning = false`；`if (bs.pyroCore && wasBurning)` → `flameExplosion`。运行态：`PASS F03_PYRO_CORE_ON_BURNING_KILL … 旁观怪 HP 38 → 22（掉血 16），explosionDamage 增量=16`。 |
| F-04：每多一发 ×0.88 | **通过（按当前内容）；同源差 `extraProjPerStar`** | `shotDamageMult = 1 - (n - 1) * lossPerExtra`；运行态 1 星 2 发各 `14.08`（16×0.88）、2 星 3 发各 `12.16`（16×0.76），`copy-selfverify.log` 第 3 行；`spreadDegPerExtraProj`/`situationalMultLossPerExtraProj`/`maxProjectilesHardCap` 已读。`extraCount` 仍为 `bs.multishotStar`，`extraProjPerStar` 全 src 0 命中（归 #12）。 |
| F-05：dash 含 `metaDamagePct` | **通过** | 两处 `1 + bs.damagePct + this.metaDamagePct`（dashSlash/dashBlast）；运行态 rank0 30 → rank3 33.6，比值 1.1200。 |
| F-06：保底换卡按权重随机 | **通过** | `cRoll = rng() * cTotal` 累减 `weightOf`；固定 rng 两种结果不同；5000 次 `{r_echo_strike:2145, r_berserk:1901}`、`no-攻击 picks:0`。 |
| F-07～F-10：逐条结论 | **F-07 已修复（顺带；交账说不改，归 #12 记账）；F-08 未修复（归 #12）；F-09 部分修复（归 #12）；F-10 已修复** | 见 §1 对应条目。 |
| sanitizeSave 拒绝 `bogus` 与 `-5` | **通过** | `bogus`→`longsword`（还测 `excalibur`→`longsword`）；`-5`→`null`；另 `0/12.34/NaN/Infinity/'5'` 均符合。 |

## 3. main.ts 接线核对

| 核对项 | 结论 | 证据 / 说明 |
|---|---|---|
| `settlementCommitted` 有实际写入点 | **通过** | `main.ts` `const commitSettlementIfReady = (): void => { const st = scene.lastSettlement; if (!st || scene.settlementCommitted) return; scene.settlementCommitted = true; save.shards += st.shardsGained; save.records.runs += 1; … writeSave(save); };` 调用点：`stepRealTime(dt)` 末尾 `commitSettlementIfReady();`；`stepDebugFrame` 末尾同调；`pause_restart_btn` → `scene.abandonRun(); commitSettlementIfReady();`。`scene.restart` 重置 `this.lastSettlement = null; this.settlementCommitted = false;`（`scene.ts` 内已读）。副本 verify：`FLOW10_DYING_DEATH_SETTLEMENT_IDEMPOTENT`（dying 实测 48 帧≈0.800s、入账 5、额外步进重复增量 0）、`FLOW10_PAUSE_RESTART_ABANDONED_SETTLE`（暂停重开→death/abandoned、入账 5）、`FLOW10_BOSS_HUD_KILL_STAIRS_VICTORY`（按 E→victory、`shardsGained:35`、幂等重复增量 0）均 PASS。 |
| `weapon_select` 可达 | **通过** | `title_start_btn` → `openWeaponSelect()`（置 `scene.flowState='weapon_select'; scene.overlay=null; scene.draftSession=null`）；`keydown` 在 title 按 Enter → `title_start_btn`；`weapon_card_1..4` → `startRunWithWeapon(ids[n-1])`；`weapon_select` 按 Digit1–4 → `startRunWithWeapon(ids[n-1])`；死亡按 R 也 `openWeaponSelect()`。副本 verify `FLOW10_KEYBOARD_TITLE_TO_SELECT_TO_PLAY` PASS、`FLOW10_4_WEAPONS_SWITCH_AND_ATTACK` PASS。 |
| `pause` 可达 | **通过** | `togglePause`：`if (scene.flowState !== 'playing') return; if (scene.overlay === null) scene.overlay = 'pause'; …`；入口：`keydown` playing 且非草稿/设置态按 Esc/P；`hud_pause_icon` → `togglePause()`；触控的暂停回调也传 `() => togglePause()`。副本 verify `FLOW10_PAUSE_SETTINGS_MOUSE_KEYBOARD_FREEZE_PERSIST` PASS（鼠标+键盘冻结/恢复/持久化）。 |
| Q-01 收口 | **已收口**（提交版 main.ts 已全量接线；自动化证据 93 门禁 PASS） | 现 `main.ts`：`let save = loadSave(); let saveLoadStatus = detectSaveStatus(); uiViewState.save = save; scene.metaRanks = {...save.metaRanks};`；`stepRealTime`：`overlay==='blessing_draft'` → `scene.tickDraftAge(dt)`、`flowState==='dying'` → `scene.tickDying(dt)`、`playing && overlay===null` → `scene.update(dt, frame)`；`triggerActionById` 覆盖 title/weapon_select/altar/blessing_draft/pause/death/victory；`keydown` 同；触控 `new TouchControls(input, …, ()=>togglePause(), (x,y)=>input.setAimVector(x,y))` 接入。副本 verify 里 `FLOW10_KEYBOARD_TITLE_TO_SELECT_TO_PLAY`、`FLOW10_LEVEL_UP_DRAFT_POOL_ANTI_MISCLICK_REROLL`、`FLOW10_4_WEAPONS_SWITCH_AND_ATTACK`、`FLOW10_PAUSE_SETTINGS_MOUSE_KEYBOARD_FREEZE_PERSIST`、`FLOW10_DEATH_ALTAR_RESTART_AND_RUN_START_RESET` 等全 PASS。限制：没有真人长时间试玩；触控按钮的完整流程只按既有 verify 结果（375×667 等）计。 |
| Q-02 收口 | **已收口** | `commitSettlementIfReady` 是唯一入账点（见上）：death/victory/abandon 三种都先由 scene `settleRun` 生成 `lastSettlement`，再由它一次写 `save.shards`/`records` → `writeSave(save)`（键 `eota_save_v1`）；`settlementCommitted` 阻止重复，`restart` 把它复位。`pause_restart_btn` 在 `scene.overlay==='pause'` 时走 `abandonRun()` 后立即 commit，重置回 weapon_select；`returnToTitle`（`discardToTitle`）没有结算，符合 D-02。副本 `FLOW10_DYING…`、`FLOW10_PAUSE_RESTART…`、`FLOW10_BOSS…` 三条均 PASS。 |
| Q-03 收口 | **已收口** | `persistence.ts` 的 `lastUsedWeapon` 白名单 `TUNING.weapons.some((w) => w.id === r.lastUsedWeapon)`；实测 `TUNING.weapons` 仅 `longsword,shortbow,staff,dualblades` 4 条（`PASS Q03_WEAPONS_ONLY_4`）；`bogus`→`longsword`。`main.ts` 用 `const ids = weaponCardIds(); const lastIdx = ids.indexOf(save.lastUsedWeapon);` 选初始高亮（选中该项）。 |

### 3.1 新增核对项（来自 #10 18:34 结果，巡检要求写进骨架）

#### `FLOW10_DEATH_ALTAR_RESTART_AND_RUN_START_RESET`：**已修**

- 判定：**已修**（有复位改动；副本 verify 实跑 PASS）。
- 复位位置（提交版 `main.ts`）：`openWeaponSelect`：`uiViewState.altarOpen = false; uiViewState.settingsFromTitle = false; … scene.flowState = 'weapon_select';`；`startRunWithWeapon`、`returnToTitle` 也先置 `uiViewState.altarOpen = false`；`keydown` 的 `if (uiViewState.altarOpen) { if (code === 'Escape' || code === 'KeyA') { uiViewState.altarOpen = false; e.preventDefault(); } return; }`（关祭坛后不再挡住后续 R）；`triggerActionById` 的 `altar_close` 也清 false。提交版无原缺口。
- 复现步骤（门禁实际走法）：死亡状态 → 按 A 开祭坛（`altarOpen=true`）→ 按 Esc 关（`uiViewState.altarOpen=false`）→ 按 R → 应到 `weapon_select` → 选武器 → 应回到 playing 且本局状态重置。实测输出：`PASS FLOW10_DEATH_ALTAR_RESTART_AND_RUN_START_RESET - 死亡按 A 开祭坛=true、Esc 关=true、R→weapon_select=true、选武器后 R0 (152.0,92.0) 祝福=0 Lv=1 金币=0 保留印记=5`。
- 是否带进 #14 必修：**否**（提交版已收口，不再是 #14 缺陷）。

#### `FLOW10_ELITE_1_25_NEAREST_PIXEL_MAPPING`：**检查脚本取测对象有误的判定部分成立；提交版 renderer 满足规格；门禁改后仍非端到端**

- 「检查脚本取测对象有误」的判定是否成立：**成立（按现有证据的范围内）**。改后的门禁不再只复算 `floor(d*16/20)`：它调用 `window.__GAME__.debug.nearestScaleProbe()` —— 内部调用 renderer 导出的 `nearestScaleRgba(srcData, 16, 16, 20, 20)`，同时检查 `renderer.ts` 包含 `outImg.data.set(nearestScaleRgba(srcData, sw, sh, dstW, dstH))`。但 **它没有读 `getNearestScaled()` 写出的缓存 canvas 或真实绘制后的屏幕像素**；它测的是 `getNearestScaled` 内部调用的同一纯函数 + 源码拼接。我没有 #10 之前的 `flow10.mjs` 原件做逐字 diff（无法直接比较旧断言），只能确认 18:57 快照里 `flow10.mjs` 的测试体与本条的现测对象；且按主理人 #10 Thread seq=23 的分类，它归「检查脚本取测对象有误」。
- renderer 实际产物是否满足规格：**满足**。manifest 的 4 个精英素材 `display_scale: 1.25`（manifest 四条：slime_elite_0/slime_elite_1/skeleton_elite_0/skeleton_elite_1），`content-f1.json → eliteVariant.radiusMult: 1.25`；`renderer.drawEnemies`：`const eliteScale = e.isElite ? ELITE.radiusMult : 1; const drawW = Math.round(16 * eliteScale);` → 20，精英走 `this.getNearestScaled(drawObj, drawW, drawH, \`${key}:${isFlash?'m':'s'}:${drawW}x${drawH}\`)`；`getNearestScaled` 用 `outImg.data.set(nearestScaleRgba(srcData, sw, sh, dstW, dstH)); octx.putImageData(outImg, 0, 0);` 再 `this.drawSpriteFlipped(pre, …)` 用该 canvas 绘制。源列/行映射实测 `[0,0,1,2,3,4,4,5,6,7,8,8,9,10,11,12,12,13,14,15]`，与 `floor(d*16/20)` 全等（d=0..19；最大 15<16）。
- 改后的检查脚本是否真的测 renderer 产物：**部分**——调用 renderer 导出的实际像素函数 `nearestScaleRgba`（不是另写一份公式），并有 `getNearestScaled` 使用该函数的源码子串；**不是端到端**（不读缓存 canvas、不读画布屏幕像素）。结论按「代码+纯函数验证通过」计，不夸大成端到端。
- 断言目标值有没有被放宽：**未见放宽**。门禁 PASS 文本：`manifest display_scale=1.25；renderer.getNearestScaled 实际像素函数(16→20) 源列映射=[0,0,1,2,3,4,4,5,6,7,8,8,9,10,11,12,12,13,14,15] 源行映射=[…] vs floor(d*16/20)`；目标仍是 `floor(d*16/20)`，未见 round/容差/只测 drawW 20。**无法对旧版逐字 diff**（旧脚本未留档）。
- #14：否；证据强度限制进 §8。

#### `FLOW10_PROJECTILE_ROTATION_DIRECTION`：**「用质心算角度有误」的判定成立（非对称贴图质心不等干尖端方向）；实现满足；改后门禁读的是离屏 canvas 像素，非端到端**

- 「用质心算角度有误」的判定是否成立：**成立**。非对称 16×16 箭头的像素质心并不在尖端方向轴上；用凸包/最长轴或箭头尖端才算方向。原门禁若用质心算角度会有误。改后门禁改为造一张 16×16 箭头离屏 canvas，按 `translate(32,32); rotate(ang); drawImage(c,-8,-8,16,16)` 在 `angles [0, π/6, π/2, π, -π/2, 2.4]` 旋转后统计 alpha>0 的质心方向，角误差 >0.05 rad 计失败。
- renderer 实际产物是否满足 `atan2(vy,vx)`＋补偿角：**满足**。`renderer.drawProjectiles`：`const ang = Math.atan2(pr.vy, pr.vx); ctx.save(); ctx.translate(ix, iy); ctx.rotate(ang); ctx.drawImage(img, -8, -8, 16, 16); ctx.restore();` —— 锚点中心 `(ix,iy)`，素材朝右 0°，补偿角为 0；PASS 文本：`renderer.ts 按 atan2(vy,vx) 绕锚点(-8,-8)旋转=true；离屏像素质心方向角度误差>0.05rad 的数量=0`。`scripts/verify.mjs` 源码子串检查也命中 `const ang = Math.atan2(pr.vy, pr.vx)`、`ctx.translate(ix, iy)`、`ctx.rotate(ang)`、`ctx.drawImage(img, -8, -8`。
- 改后的检查脚本是否真的测 renderer 产物：**部分**——读的是按同样变换绘制的离屏 canvas 像素，且对照 renderer 源码片段；**不是**从游戏主 canvas 截图读，也不是用真实投射物素材（是自造 16×16 箭头几何）。结论按「实现+离屏像素验证通过」计。
- 断言目标值有没有被放宽：**未见放宽**：角误差阈值 0.05 rad 在 PASS 文本中如实打印，目标仍是 `atan2(vy,vx)`（屏幕坐标 y 向下）；无法对旧版逐字 diff。证据强度限制进 §8；#14 否。

> 历史 4 项 FAIL 的分类核对（#10 Thread seq=23）：2 项「检查脚本取测对象有误」= ELITE_1_25、PROJECTILE_ROTATION；1 项真实功能缺陷 = DEATH_ALTAR_RESTART…（提交版已修，副本 PASS，故不必进 #14）；1 项 README 待补（`FLOW10_README_GAPS_AND_PLACEHOLDER_NOTES`，提交版实测 PASS，仍见其余旧文 §6 偏差）。四项在副本 `copy-verify.log` 均 PASS。

### 3.2 标题「设置」入口的行为口径（D-04）

口径：从标题点「设置」应打开 `pause_settings` 覆盖层且 `returnTo='title'`；返回按钮按 returnTo 显示「返回标题」或「返回暂停」，不得跳到不存在的暂停状态。规格注记：`flow-ui-f1.json` 的 `title_settings_btn.action` 字面量是 `open_settings`，而状态机 `overlays` 枚举里没有它。

- ① **提交版已按口径实现（语义等价，实现是独立布尔 `settingsFromTitle` 而不是 overlay='pause_settings'/returnTo 字段）**：
  - `main.ts`：`if (id === 'title_settings_btn') { uiViewState.settingsFromTitle = true; return true; }`。
  - `flowUi.ts` `activeScreens`：`if (scene.flowState === 'title') return uiViewState.settingsFromTitle ? ['pauseSettings'] : ['title'];`（标题态显示 pauseSettings 屏，`scene.flowState` 仍 `title`，`scene.overlay` 未变）。
  - 返回文案：`flowUi.ts`：`if (el.id === 'settings_back_btn' && uiViewState.settingsFromTitle) label = '返回标题';`（不是写死「返回暂停」）。
  - 返回：`main.ts` `closeSettingsOverlay`：`if (uiViewState.settingsFromTitle) { uiViewState.settingsFromTitle = false; scene.flowState = 'title'; scene.overlay = null; } else if (scene.overlay === 'pause_settings') { scene.overlay = 'pause'; }`；`settings_back_btn` → `closeSettingsOverlay()`；`keydown` 标题打开设置时 Esc/Enter → `closeSettingsOverlay()`。
  - 复位：`openWeaponSelect`、`startRunWithWeapon`、`returnToTitle` 都置 `uiViewState.settingsFromTitle = false`。
- ② 「若把 action 字符串直接映射到 pause_settings，返回按钮是否写死『返回暂停』」：**未发生**。实现没有把 `open_settings` 直接丢给 `openOverlay`，也没有写死返回文案；它用 `settingsFromTitle` 决定 `activeScreens` 与按钮 label，返回回到 `title`。不落「不存在的暂停」。
- 结论：**符合 D-04，不是 #14 必修**；偏差备注：实现机制 ≠ 裁定字面（用布尔替代 returnTo 字段/overlay 枚举）。**没有自动化门禁覆盖标题设置入口**（flow10 里仅命中 `FLOW10_PAUSE_SETTINGS_...`，不涉及 title settings）——这条是静态判定，未实机点按。

### 3.3 已裁定口径参考（提交版核对）

- D-02 暂停「返回标题」不结算印记是有意设计：**符合**。`returnToTitle` → `scene.discardToTitle()`（`discardToTitle(){ this.restart(); }` 注释见 `scene.ts`：不结算），只重置本局、保留 `metaRanks`/`save`；`settlementCommitted` 不写。`scene.discardToTitle` 没有调用 `settleRun`。
- D-03 设置项首版为 4 个开关：**符合**。`main.ts`：`if (id === 'settings_music_btn' || id === 'settings_sfx_btn' || id === 'settings_shake_btn' || id === 'settings_aim_btn') {` → 映射 `settings_music_btn: 'music'`、`settings_sfx_btn: 'sfx'`、`settings_shake_btn: 'shake'`、`settings_aim_btn: 'aim'`，按 `save.settings` 切布尔并 `writeSave`；`settings_back_btn` 走 `closeSettingsOverlay`。四个按钮 id 与 `flow-ui-f1.json` 的 4 条一致，未新增第 5 项。
- D-06 精英只用 content-f1 两个模板：**符合**。`ELITE` 的 `applicableBaseEnemiesF1` 为 `['slime','skeleton_archer']`；门禁 `ELITE_ROOM_SPAWN` PASS；`F1_ENEMIES` = slime,bat,skeleton_archer，`eliteVariant` 只对两支模板生效。

## 4. 数值三分类标注（同源／程序占位／硬编码残留）

> 规则：设计有字段且程序读＝同源；设计无字段/标 provisional＝程序占位；设计有定值而程序另写一份＝硬编码残留。round1 §7.1 的同源项（玩家/武器/敌人/Boss/房间清房/祝福大多数/成长/掉落/素材）仍然同源，抽核未变；未变化的不重抄。**以下覆盖 round1 §7 的变化项与全量残留；无「未标注」项。**

| 数值 / 项 | 分类 | 来源（文件＋字段路径） | 证据 |
|---|---|---|---|
| 祭坛 maxRank(3) / 三组 rankCosts `[20,40,60]/[25,50,75]/[20,40,60]` | 同源 | `tuning-v0.1.json → deathAndRestart.metaUpgrades[].{maxRank,rankCosts}` → `persistence.META_UPGRADES` / `altarMaxRank` / `altarUpgradeCost` | 引文与 unit `F01_COST_*`、`F01_TOTAL`、`F01_ALTAR_META_SAME_SOURCE` |
| 祭坛满级合计 390（`metaFullUpgradeTotalCost`） | 同源（由三组 rankCosts 求和推导；字段本身未被运行时读取） | 同上；`tuning.ts` 类型声明有 `metaFullUpgradeTotalCost`，程序未消费 | `F01_TOTAL: sum of three rankCosts=390 spec.metaFullUpgradeTotalCost=390` |
| `c_crit.cap 0.8` 应用于 critChance | 同源 | `content-f1.json → blessings[id=c_crit].effects[0].cap` → `blessings.computeBlessingStats`（`Math.min(cap, critChanceAdd + per*star)`） | `F07_CAP_APPLIED` PASS；c_crit×3=0.18 |
| `r_multishot` 的 `spreadDegPerExtraProj 24`、`situationalMultLossPerExtraProj 0.12`、`maxProjectilesHardCap 7` | 同源 | `content-f1.json → blessings[id=r_multishot].effects[0].*` → `scene.startRangedAttack` | 引文；实测 14.08/12.16；PASS `F04_MULTISHOT…` |
| dash 伤害的 `metaDamagePct`（永久利刃锤炼每级 0.04，满级 0.12） | 同源 | `META_RULES.dmgPerRank`（`flowSpec` 解析 `flow.runStart.metaModifiers…` / `tuning deathAndRestart.metaUpgrades`）→ `persistence.metaDamagePctBonus` → `scene.metaDamagePct` | 引文；30→33.6 比值 1.12 |
| 保底权重（baseWeight、tagWeightStepPerOwned 0.15、tagWeightMultCap 2.5） | 同源 | `flow-ui-f1.json → blessingDraft.*` → `DRAFT_RULES`；`content-f1.json → blessings[].baseWeight/tags` → `blessings.weightOf` | 引文；固定 rng 两结果、5000 抽样 |
| `floor`（现在 = 1） | 同源（已改） | `content-f1.json → content.floor` → `content.ts FLOOR` → `scene.settleRun const floor = FLOOR` | 引文 `const floor = FLOOR;` |
| `drawSlashes` 的刀光半径 | 同源（已改） | `tuning.weapons[id].rangePx`（`scene` 用 `w.rangePx` 写 `s.rangePx`；`renderer.drawSlashes` 用 `s.rangePx`） | 引文；round1 的 `longsword.rangePx` 常量已不在 |
| `maxProjectilesHardCap` 缺失不再兜底 | 同源（已改） | `content-f1.json → r_multishot.effects[0].maxProjectilesHardCap` → `scene reqNum(...)` | 引文；`?? 7` 不在 |
| 存档键 `eota_save_v1`；`lastUsedWeapon` 白名单 / `bestClearTimeSec` 非负 | 同源（已改） | `flow-ui-f1.json` / `flowSpec.ts SAVE_STORAGE_KEY`；`tuning.weapons[].id` | `F10_*` 单测；`FLOW10_SAVE_CORRUPT…` PASS |
| `projectileRadiusPx = 3` | 程序占位 | `tuning.ts PATTERN_PARAMS.projectileRadiusPx`；`tuning-v0.1-addendum.json → params[key=projectileRadiusPx].provisional: true`（无设计值） | README §8.2「程序占位值入册」；`scene` 投射物 `radiusPx: PATTERN_PARAMS.projectileRadiusPx` |
| `flowUi.ts ALTAR_BUTTONS` 仅程序绘制的祭坛/按钮 rect；标题框 `[72,30,176,12]` | 程序占位 | `flowUi.ts`（规格 9 屏 66 元素不含祭坛面板；标题框 rect 未给） | 上轮已登记；`FLOW10_66_ELEMENTS_RECT_MATCH_SPEC` PASS 不覆盖自定面板 |
| `flowSpec.ts` 中文说明句数值解析的 `: 1` 兜底；`touchControls.ts SAFE_INSET_CSS_PX = 4` | 程序占位 | `flowSpec.ts`（正常路径全取规格原值）；`touchControls.ts`（`clampRule` 未给 safeInset 数值） | 逐条确认在代码里且 README 已标（README §9.3） |
| `PATTERN_PARAMS` 的 10 个非 provisional 常量：`slimeLungeTriggerPx 48 / batSineAmplitudePx 12 / batSineFreqHz 3 / meleeWindupSec 0 / meleeSlashEffectSec 0.12 / knockbackDurationSec 0.12 / meleeComboResetSec 1.0 / heroIdleFrameSec 0.5 / heroWalkFrameSec 0.12 / enemyFrameSec 0.3` | 硬编码残留 | 值在 `tuning.ts PATTERN_PARAMS`；应与 `tuning-v0.1-addendum.json → params[]` 同源；README §8.2 已签「尚未改为读」 | unit 12 键输出；`f02-compare.log` 11 项 SAME（含下列占位） |
| `PATTERN_PARAMS.swordWaveSpeedPx = 360` | 硬编码残留（同时是设计冲突） | 设计 `tuning-v0.1-addendum-2.json → addendum2Entries[0].entryValue = 330`；程序 `tuning.ts` 360 | unit `F02_12KEYS`；`f02-compare.log` `DIFF`；README §8.2 标已知偏差，归 #12 |
| `verify.mjs GAP_PARAMS` 内的 `swordWaveSpeedPx: 360` 等旧测试字面量 | 硬编码残留（测试侧） | `game/scripts/verify.mjs` 顶部 `GAP_PARAMS`（旧单源缺口登记）；不是 #10 新断言 | grep 命中；归 #12 |
| 冲刺冷却合计封顶 `0.4`；`groupCapWithMeta: 0.4` 未读；`META_RULES.dashCap` 未用 | 硬编码残留 | `scene.ts Math.min(0.4, bs.dashCdReductionPct + metaDashCdReduction(...))`；设计 `content-f1.json c_dash_cd.effects[0].groupCapWithMeta: 0.4` / `flow.runStart.metaModifiersAppliedAtRunStart[2]` | F-08；grep 引文 |
| 攻击间隔倍率上限 `2.0` | 硬编码残留 | `scene.ts Math.min(2.0, 1 + bs.attackSpeedPct)` 两处；设计在 `tuning-v0.1.json → formulas.attackInterval` 文本 `min(2.0, 1 + attackSpeedPctTotal)` | F-08 引文 |
| `extraCount` 不读 `extraProjPerStar`（现写 `bs.multishotStar`） | 硬编码残留（未读字段；当前值 1 数值等价） | 设计 `content-f1.json r_multishot.effects[0].extraProjPerStar:1`；`scene.startRangedAttack` `const extraCount = bs.multishotStar > 0 ? bs.multishotStar : 0;` | `extraProjPerStar` 在 src 0 命中 |
| 升级池字面量 `'common'` | 硬编码残留 | `scene.checkLevelUp` `this.queueDraft('common', 'level_up');`；设计 `flow.blessingDraft.triggerSources[id=level_up].pool` | F-09 引文 |
| Boss 召唤上限读 `BOSS.summonMaxAlive` 而非当前 op 的 `maxAliveSummons`/`enemyId` | 硬编码残留（读错来源，值暂同 4/bat） | `scene.bossSummon`；设计 `content-f1.json bossF1.phase1Loop/phase2Loop: maxAliveSummons 4, enemyId 'bat'` | F-09 引文 |
| Boss 待机帧 `0.45` | 硬编码残留（设计无字段） | `renderer.drawBoss const frame = Math.floor(scene.runTime / 0.45) % 2;` | F-09 引文；待设计补字段 |

> 其它核对：boss 召唤上限、`'common'` 等属残留但都是 #12 范围内，不影响本卡提交版的流程与已生效行为；`pattern` 12 项中 `projectileRadiusPx` 归占位、`swordWaveSpeedPx` 归残留、另 10 项残留——**12 项已全部归类**。`metaFullUpgradeTotalCost` 归「同源（推导）」，非未标注。

## 5. 负向测试记录（只在 `%TEMP%` 副本；#10 新增门禁）

**A. 首选（verify 层新门禁，完整证据）**

| 项 | 值 |
|---|---|
| 被测门禁名 | `FLOW10_ALTAR_COST_MAXRANK_SAME_SOURCE`（`game/scripts/flow10.mjs`，#10 新门禁） |
| 临时副本位置 | `%TEMP%\zm3_r2\vneg`（game + docs/design + assets，`node_modules` 用 junction 指向原目录；原工作树只读） |
| 改坏方式（仅副本） | 副本 `game/src/game/persistence.ts`：`const cost = def.rankCosts[currentRank];` → `const cost = def.rankCosts[currentRank] + 1;`（只改副本；`Select-String` 留痕） |
| 门禁预期 / 实测结果与退出码 | 预期 FAIL。实测 `NEG_VERIFY_EXIT=1`；`92 PASS / 1 FAIL`；`FAIL FLOW10_ALTAR_COST_MAXRANK_SAME_SOURCE - 三项实测扣费序列：hp=[21,41,61]/3级后拒购=true；dmg=[26,51,76]/3级后拒购=true；dash=[21,41,61]/3级后拒购=true；余额不足拒购=true；存档键=eota_save_v1`；尾行 `VERIFY=FAIL`。日志 `%TEMP%\zm3_r2\evidence\negative-verify.log`（17202 B，sha256 `9fc9cf857eae119da4fba48d3e44ad088d2e470f6dcecc0c4dc34fb9f3415f1d`）。 |
| 对照（未改坏时的基线） | 另一份 `%TEMP%\zm3_r2\copy`（原样）`npm run verify` 退出 0：93 PASS / 0 FAIL，`VERIFY=PASS`（`copy-verify.log`，16694 B）。 |
| 副本清理 | `Remove-Item -Recurse -Force %TEMP%\zm3_r2\vneg`（先 `Resolve-Path` 核对等在 `%TEMP%\zm3_r2\vneg`；`deleted=True`） |
| 原文件 sha256（改坏前后） | `game/src/game/persistence.ts`：before `05bccd385d33a9c841a2eae8bdc9ae109528cf3fb0ae8fec77372d7e35c519a0`；during（改坏期间）同 before；after 同。日志 `ORIG_PERSISTENCE_DURING_NEG=… same=True`、`ORIG_PERSISTENCE_AFTER=…` 与 `NEG_AFTER` 哈希一致。 |
| 结论 | **负向测试通过**：改坏副本的同一门禁确实从 PASS 变 FAIL、verify 退出码 1；副本已删，原文件哈希不变。 |

**B. 另做的 self-verify 层负向（同一处改坏，另一条 #10 新门禁）**

- 被测：`F01_ALTAR_META_SAME_SOURCE`（`game/scripts/self-verify-fixes.mjs`）。
- 副本 `%TEMP%\zm3_r2\copy` 同样改 `def.rankCosts[currentRank] + 1`；`NEG_BUILD_EXIT=0`、`NEG_SELFVERIFY_EXIT=1`、`negative-selfverify.log` 6 行：`PASS F01_ALTAR_META_SAME_SOURCE: hp 实付[21,41,61,0] (规格[20,40,60,0]) rank=3；dmg 实付[26,51,76,0] (规格[25,50,75,0]) rank=3；dash 实付[21,41,61,0] (规格[20,40,60,0]) rank=3；…` → `SELF_VERIFY=FAIL (5/6 PASS)`。记录 `%TEMP%\zm3_r2\evidence\negative-test.log`、`negative-selfverify.log`。随后该 copy 整份删除；原哈希前后一致（below）。
- 说明：#27 Thread seq=3 的进度消息写到「verify 从 93 PASS 变 92 PASS / 1 FAIL」，当时证据未落盘；本报告以 A 的实测日志（刚补跑，同一改动、同一断言）为准；口头进度一律以本节为准。

## 6. 已确认偏差

1. **F-07 交账口径与提交版不一致**：交账说「F-07 本轮不改」，但 `blessings.ts` 的 critChance 分支已用 `Math.min(cap, …)`，实测 `c_crit ×3` 为 0.18；功能正确，记入 #12 同源收口账并改口径。非阻断。
2. **F-09 部分修复**（已改 floor / hardCap 兜底 / drawSlashes；仍残留 'common'、boss 召唤来源、0.45）。F-08 未修；F-02 未修；F-04 的 `extraProjPerStar` 未读——均归 #12，不是新缺陷。
3. **游戏 README 旧文**（试炼在 #10 验收已提）：README §7 第 116 行仍写「角色与敌人当前为纯代码绘制的像素占位图形，尚未接入 `assets/pixel` PNG 素材」、§8.4 第 176 行还写「2026-12-26 最近一次运行（任务 #6 完成后）…**67 项全部 PASS、0 项 FAIL**」——与当前 93 项/已接入精灵不符；属文档陈旧，非阻断，建议 #14 或 #12 一起改。
4. **`metaFullUpgradeTotalCost` 未被运行时读取**：390 由三组 rankCosts 求和得到（数值相等）；`tuning.ts` 只有类型声明。建议 #12 加一致性断言，不算缺陷。
5. **`TUNING.weapons` 白名单当前就是 4 把初始武器**；若将来加入非初始武器，`persistence.sanitizeSave` 的白名单需收紧到 `unlock=initial`（当前实测无过放）。非阻断。
6. **D-04 实现机制与字面口径的差异**：用 `settingsFromTitle` 布尔做标题设置返回态，而不是 `overlay='pause_settings'`/`returnTo` 字段；行为等价、无自动门禁覆盖。非阻断。
7. **提交后工作树漂移（非 #10）**：19:12:08 起 #12 改了 `tuning.ts`/`blessings.ts`/`content.ts`/`scene.ts` 四个文件（19:13 对照快照 `changed_since_snapshot=4`）。本报告的版本基线是 18:57 快照；QA 若在 19:12 后重跑原树，看到的是 #12 在途内容，不是 #10 提交版。建议 QA 用我快照记录或重新取 #10 提交物复验。
8. **`game/artifacts/verify-report.json` 是 18:56 的复跑产物（sha256 `77a903d2…`，非提交摘要的 `f391dc…`）**；`self-verify-fixes.json` 18:56:36。它们在我 18:57 快照时已如此，非我写入；我的判定来自 `%TEMP%` 副本独立实跑。不是缺陷，属证据归属说明。

## 7. 待确认项（写明缺什么信息才能判定）

- **无阻断性待确认项**。三处边界按「已确认 + 限制」写，不伪装成通过：
  1. **ELITE_1_25 / PROJECTILE_ROTATION 的端到端**：只有「renderer 导出的纯像素函数 / 按同参数绘制的离屏 canvas」证据，没有读缓存 canvas 或游戏主 canvas 的屏幕像素，也没有用真实投射物贴图做图；要端到端确定性，需要再加一个「真实 drawImage 后读 canvas `getImageData`」的门禁，或真人截图核对。**缺的是门禁深度，不是结论不确定**（实现满足规格已由引文+纯函数/离屏像素支持）。
  2. **旧 `flow10.mjs` 18:34 版未留档**：无法逐字 diff 旧断言是否「取错对象」；只能确认 18:57 提交版的门禁体与主理人 seq=23 分类。要严格验证「改前如何错」，需 #10 之前的脚本备份（我没有拿到）。
  3. **真人试玩**：未做真实人机长时试玩；触控/键鼠流程只按 verify 的自动化门禁与静态接线判定。F-07 cap 在 F1 最大 0.23，运行时到不了 0.8，所以只有分支静态/单测；要边界实测需临时加 crit 卡或改 rng 脚本（超出只读范围，未做）。
  4. **未验证新角色/其他楼层**：本轮只核 F1 提交版；不存在的数据/设计不在范围。

## 8. 未覆盖项与限制

- 只在 `%TEMP%` 副本运行（copy 原样、vneg/copy 负向）；没有在原工作树跑 `build`/`verify`；没有写 `game/`、`docs/design`、`assets`。`%TEMP%` 产物在 `%TEMP%\zm3_r2\`（bundle、evidence、scripts）；已删除临时副本目录（`copy`、`vneg`）。
- 自动化门禁 **93 PASS 不等同于真人全流程验收**：`FLOW10_*` 的键盘/鼠标/重开/暂停等是脚本驱动；触控仅有 375×667、320×568、844×390 的既有验证结果（其中 844×390 只有 layout/smoothing，不含全部玩法）。没有做完整手机真机触控试玩。
- 素材/视觉：21 祝福图标、xp_gem、4 投射物、Boss/精英帧都核过载入（manifest/门禁）但不审美术质量；Boss 仍用 idle 两帧作视觉（不阻断，设计未要求）。
- `flow10.mjs` 与 `self-verify-fixes.mjs` 的覆盖有限：D-04 title settings 无门禁；F-02 未修（归 #12）；F-08/F-09 的残留无门禁（静态判定）。ELITE/PROJECTILE 门禁的端到端深度限制见 §7.1。
- `verify-report.json` 等 artifacts 18:56 被验收方复跑覆盖、19:12 后工作树又被 #12 改：本报告对 #10 提交版负责，不对 19:12 后的树负责。对 #12 之后的同源修复，不在本卡验收范围。
- 没有可用的 git：`git status` → `not a git repository`（无 `.git`）；只读证明用起点快照哈希、mtime、我在 `%TEMP%` 的写入日志和 `Get-ChildItem docs/review-combat`。
- `%TEMP%` 的日志可能在会话/机器清理后消失；关键输出已摘录在本报告；QA 需要复核时用本报告 §9 的命令在副本重跑（`node scripts/verify.mjs` 会写副本自己的 `dist/artifacts`，不动原树）。

## 9. 复核命令与输出（摘录）

所有命令在 `C:\Users\29221\works`（只读）或 `%TEMP%\zm3_r2\...`（副本）执行；退出码为实际 `$LASTEXITCODE`。

1. **快照**（18:57）  
   `Get-ChildItem game,assets,docs,project-001 -Recurse -File | …` → `%TEMP%\zm3-round2-snapshot-start.json`（148 条：`p/s/m/h`）；`19:13` 对照：`changed_since_snapshot=4`（4 个 #12 在途文件）。
2. **关键哈希**（19:10 / 19:12）  
   `Get-FileHash … -Algorithm SHA256` → 见 §0 表；`main.ts` `8c0dda0e…5466`、`scene.ts` `76ac559b…e40d`、`persistence.ts` `05bccd38…19a0`、`tuning.ts` `d515ae47…89d2`、`flow10.mjs` `aae6320f…5387` 等；均与 18:57 快照一致。
3. **纯函数单测**（19:01）  
   `node %TEMP%\zm3_r2\scripts\unit-r2.cjs` → 退出 0，`ALL_OK=true`（日志 `evidence/unit-r2.log`）：`PASS F01_COST_hp … [20,40,60,0]`；`F01_SANITIZE_META … {"hp":3,"dmg":0,"dash":2}`；`F10_WEAPON_REJECT_BOGUS … longsword`；`F10_TIME_-5 … null`；`PASS F02_12KEYS: keys=12 swordWaveSpeedPx=360`；`PASS F06_WEIGHTED_TWO_OUTCOMES … r_berserk vs r_echo_strike`；`F06 5000 … {"r_echo_strike":2145,"r_berserk":1901}`；`PASS F07_CAP_APPLIED`；`PASS Q03_WEAPONS_ONLY_4: TUNING.weapons ids=longsword,shortbow,staff,dualblades`。
4. **副本原样实跑**（19:02–19:03；副本 `%TEMP%\zm3_r2\copy`，node_modules junction 原目录）  
   `npx tsc --noEmit` → 退出 0（`copy-tsc.log` 空）；`npm run build` → 退出 0（`copy-build.log`）；`npm run verify` → 退出 0；`copy-verify.log` 共 95 行、93 行 `PASS` / 0 行 `FAIL`、尾行 `VERIFY=PASS`；`node scripts/self-verify-fixes.mjs` → 退出 0，`copy-selfverify.log` 6 PASS、尾行 `SELF_VERIFY=PASS (6/6 PASS)`。
   - 关键新门禁 PASS：`FLOW10_DEATH_ALTAR_RESTART_AND_RUN_START_RESET`（A 开祭坛=true、Esc 关=true、R→weapon_select=true、选武器后 R0 (152.0,92.0) 祝福=0 Lv=1 金币=0 保留印记=5）；`FLOW10_ELITE_1_25_NEAREST_PIXEL_MAPPING`；`FLOW10_PROJECTILE_ROTATION_DIRECTION`；`FLOW10_ALTAR_COST_MAXRANK_SAME_SOURCE`；`FLOW10_DYING_DEATH_SETTLEMENT_IDEMPOTENT`（dying 实测帧数=48≈0.800s、入账增量=5、重复增量=0）；`FLOW10_PAUSE_RESTART_ABANDONED_SETTLE`；`FLOW10_BOSS_HUD_KILL_STAIRS_VICTORY`；`FLOW10_SAVE_CORRUPT_RECOVERY_AND_SANITIZE`。
   - 93 个 PASS 名称（顺序同日志，略「- 」后的细节）：TUNING_SINGLE_SOURCE; PIXEL_CANVAS; TUNING_RUNTIME; FIXED_TIMESTEP; PLAYER_MOVE_SPEED; WALL_COLLISION; MELEE_RANGE_ARC; MELEE_ATTACK_ANIM_DURATION; MELEE_COMBO_TIMING; MELEE_COMBO_RESET; DASH_ACTION; ENEMY_SLIME_LUNGE; ENEMY_BAT_SINE_BITE; ARCHER_APPROACH; ARCHER_RETREAT; ARCHER_STRAFE_SHOOT; PLAYER_HURT_INVULN; PLAYER_DEATH; DEAD_IGNORES_INPUT; RESTART_KEYBOARD; KILL_DROP_PICKUP; CONTENT_SOURCE_IMPORTS; CONTENT_DATA_COUNTS; CONTENT_TEMPLATE_SANITY; CONTENT_ROOM_GRAPH_SANITY; CONTENT_RUNTIME_USES_DATA; ROOM_WARNING_NOT_TRIGGERED; ROOM_WARNING_TIMER; ROOM_WARNING_CANCEL; ROOM_WAVE1_SPAWN_LOCK; ROOM_CLOSED_DOOR_BLOCKS; ROOM_WAVE2_DELAY; ROOM_CLEAR_REOPEN; ROOM_CLEAR_XP_LEVEL_DRAFT; ROOM_TRANSITION_ANCHOR; ROOM_TRANSITION_TRIGGERS_WARNING; ELITE_ROOM_SPAWN; ELITE_ROOM_CLEAR_REWARD; BOSS_ROOM_WARNING; BOSS_SPAWN_AND_PHASE1_FAN; BOSS_PHASE2_TRIGGER; BOSS_PHASE2_FAN_7; BOSS_DEATH_REWARD_PORTAL; STAIRS_APPEARING_NOT_INTERACTABLE; BLESSING_STATS_21_CARDS; BLESSING_EXCLUSIVE_MAXSTAR; BLESSING_INSTANT_EFFECTS; BLESSING_BERSERK_CONDITIONAL; BLESSING_SWORD_WAVE_BEHAVIOUR; BLESSING_BURN_BEHAVIOUR; KEYBOARD_FULL_ROOM_CLEAR; TOUCH_ROOM_FLOW_375x667; FLOW10_UI_SOURCE_SAME_SPEC; FLOW10_DRAFT_QUEUE_CALLS_SOURCE; FLOW10_DEFERRED_PNGS_NOT_FAKED; FLOW10_TOUCH_SOURCE_Q02_NO_THROW; FLOW10_STATES_6_AND_OVERLAYS_3_SAME_SOURCE; FLOW10_66_ELEMENTS_RECT_MATCH_SPEC; FLOW10_FORMAL_SPRITES_ALL_LOADED; FLOW10_KEYBOARD_TITLE_TO_SELECT_TO_PLAY; FLOW10_4_WEAPONS_SWITCH_AND_ATTACK; FLOW10_LEVEL_UP_DRAFT_POOL_ANTI_MISCLICK_REROLL; FLOW10_RARE_POOL_ELEMENT_CORE_MUTEX_DECLINE; FLOW10_ELITE_CLEAR_DRAFT_SOURCE_REACHABLE; FLOW10_CHEST_OPEN_RARE_ONCE_INTERACT; FLOW10_SHOP_FLOOR_NO_PURCHASE_UI; FLOW10_PAUSE_SETTINGS_MOUSE_KEYBOARD_FREEZE_PERSIST; FLOW10_TOUCH_VIEWPORT_GRID_NO_THROW_AND_REF_GAP; FLOW10_ELITE_1_25_NEAREST_PIXEL_MAPPING; FLOW10_PROJECTILE_ROTATION_DIRECTION; FLOW10_DYING_DEATH_SETTLEMENT_IDEMPOTENT; FLOW10_DEATH_ALTAR_RESTART_AND_RUN_START_RESET; FLOW10_PAUSE_RESTART_ABANDONED_SETTLE; FLOW10_BOSS_HUD_KILL_STAIRS_VICTORY; FLOW10_ALTAR_COST_MAXRANK_SAME_SOURCE; FLOW10_SAVE_CORRUPT_RECOVERY_AND_SANITIZE; FLOW10_README_GAPS_AND_PLACEHOLDER_NOTES; FLOW10_NO_PAGE_OR_CONSOLE_ERRORS; DESKTOP_NO_RUNTIME_ERRORS; TOUCH_LAYOUT_375x667; TOUCH_JOYSTICK_375x667; TOUCH_MULTITOUCH_ATTACK_375x667; TOUCH_DASH_375x667; TOUCH_RESTART_375x667; MOBILE_SMOOTHING_OFF_375x667; TOUCH_LAYOUT_320x568; TOUCH_JOYSTICK_320x568; TOUCH_MULTITOUCH_ATTACK_320x568; TOUCH_DASH_320x568; TOUCH_RESTART_320x568; MOBILE_SMOOTHING_OFF_320x568; TOUCH_LAYOUT_844x390; MOBILE_SMOOTHING_OFF_844x390。
5. **负向 verify**（19:11–19:12，副本 `%TEMP%\zm3_r2\vneg`）  
   改副本 `persistence.ts` `def.rankCosts[currentRank]` → `def.rankCosts[currentRank] + 1`；`npm run verify` 退出 **1**；`NEG_PASS=92 NEG_FAIL=1`；`FAIL FLOW10_ALTAR_COST_MAXRANK_SAME_SOURCE - 三项实测扣费序列：hp=[21,41,61]/3级后拒购=true；dmg=[26,51,76]/3级后拒购=true；dash=[21,41,61]/3级后拒购=true；余额不足拒购=true；存档键=eota_save_v1`；尾行 `VERIFY=FAIL`；`negative-verify.log` sha256 `9fc9cf85…15f1d`（17202 B）。随后 `Remove-Item` 删副本；`ORIG_AFTER=05bccd38…19a0`（与快照相同）。
6. **负向 self-verify**（副本 `%TEMP%\zm3_r2\copy`，同改法）  
   `NEG_BUILD_EXIT=0`、`NEG_SELFVERIFY_EXIT=1`；`negative-selfverify.log` → `SELF_VERIFY=FAIL (5/6 PASS)`；`ORIG_PERSISTENCE_BEFORE/DURING_NEG/AFTER` 均 `05bccd38…19a0 same=True`（`negative-test.log`）；随后 copy 删除，原哈希不变。
7. **静态 grep 摘录**  
   `Select-String -Path game\scripts\flow10.mjs,game\scripts\self-verify-fixes.mjs -Pattern 'swordWaveSpeedPx'` → 0；`Select-String -Path game\src\game\*.ts -Pattern 'extraProjPerStar'` → 源码 0（仅设计 JSON 有）；`Select-String -Path game\src\game\scene.ts,renderer.ts -Pattern 'Math\.min\(0\.4|Math\.min\(2\.0|queueDraft\(''common''|summonMaxAlive|runTime / 0\.45'` → F-08/F-09 残留命中；`Get-Content game\README.md` → §8.2/§9.3 引文见 §1。
8. **只读声明与交付文件**  
   本回合我写过的仓库文件只有 `docs/review-combat/round2-findings.md`；`docs/review-combat/round2-checklist.md` 保持准备稿（未改）。写报告后实测：`docs/review-combat/round2-findings.md` 的字节数与 sha256 见 #27 submit 证据（本文件无法自含自身哈希）。`%TEMP%\zm3_r2\evidence\`：`unit-r2.log`（2793 B）、`copy-verify.log`（16694 B）、`copy-selfverify.log`（1311 B）、`copy-build.log`（356 B）、`copy-tsc.log`（0 B）、`f02-compare.log`（847 B）、`negative-verify.log`（17202 B, `9fc9cf85…`）、`negative-selfverify.log`（1311 B）、`negative-test.log`（437 B）、`final-hashes.log`（2197 B）。`docs/review-combat/` 只有既有 round1 + checklist + 本文件；没有写 `docs/review/`。
   - **只读核对**：`Get-FileHash` 显示 `game/src/main.ts`、`scene.ts` 等 21 个关键文件至 19:10 与快照一致；19:12 后变化的 4 个文件属 #12（见 §0/§6），不是本复核写入。`git status` 不可用（无 `.git`）。
