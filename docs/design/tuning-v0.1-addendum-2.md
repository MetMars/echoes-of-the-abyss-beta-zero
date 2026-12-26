# 数值增补二：剑气波飞行速度 `swordWaveSpeedPx` 设计定值

> 任务卡 #13「数值增补二：为 #6 新增的无源数值给设计定值（只增不改）」｜设计：筑梦（玩法设计）｜状态：设计定值已写入，待验收
> 机读：`docs/design/tuning-v0.1-addendum-2.json`｜校验器：`docs/design/tools/verify_tuning_addendum_2.py`

## 1. 解决什么问题

#6（内容数据接入）在程序里新增了 1 个设计文档没有直接来源的数值 `swordWaveSpeedPx = 360`（px/s，剑气波飞行速度）。已验收冻结的 `tuning-v0.1.json` 与第一份增补（#11）不能再改，所以另起一份「只增不改」的第二份增补，给它一个设计定值，并写清这个定值从哪些已验收原文推导而来。

本卡只补齐这 1 项，不改任何程序，也不改任何已验收文件。程序是否改读本增补由后续卡决定。

## 2. 覆盖清单与来源

来源：#6 提交说明 + `game/README.md` 缺口清单（§8.2 表、§9.3）。

| # | 键名 | 程序现值 | 缺口出处 |
|---|---|---|---|
| 1 | `swordWaveSpeedPx` | 360 px/s | `game/README.md:154`（§8.2 表新增行）；`game/README.md:240`（§9.3 写明「#6 新增的无设计依据数值（仅 1 项，供 #13 建第二份增补时逐条覆盖）」） |

原文（`game/README.md:154` 的表格行摘要）：「`swordWaveSpeedPx` | 360 px/s | `r_sword_wave` 剑气弹飞行速度（任务 #6 新增）；`content-f1.json` 只有 `rangePx` 110、`widthPx` 18、`pierce` 1，无速度字段 | 无（纯程序占位，需实机确认）」。

`projectileRadiusPx = 3` 属 §8.2 的 11 项、已由 #11 第一份增补登记，不是 #6 新增，不在本卡。

## 3. JSON 字段含义

### 3.1 顶层字段

| 字段 | 类型 | 含义 |
|---|---|---|
| `addendum2Schema` | string | 本增补文件的格式版本 `eota.tuning-addendum/2.0` |
| `addendum2Title` | string | 本增补的标题 |
| `addendum2Status` | string | 交付状态 |
| `addendum2Purpose` | string | 这份增补解决什么问题 |
| `addendum2FrozenTarget` | object | 挂靠的冻结文件 `tuning-v0.1.json` 的 `frozenPath`/`frozenBytes`/`frozenSha256`/`frozenReadOnly` |
| `addendum2Conventions` | string[] | 读法约定：单位、只增不改、建议值与程序现值怎么读 |
| `addendum2Triage` | object | 三类归类：`suggestedKeys` 建议值、`runtimeTuningKeys` 需实机调校、`keptLegacyKeys` 因缺设计依据只能沿用程序当前值、`triageNote` 说明。本卡 `keptLegacyKeys` 为空 |
| `addendum2Entries` | object[] | 逐条数值条目（本卡 1 条，见 3.2） |
| `addendum2OpenQuestions` | object[] | 留给后续卡或试玩的问题：`oqTopic` 主题、`oqQuestion` 问题、`oqSuggestion` 建议、`oqWhy` 原因 |
| `addendum2Boundaries` | object | `writtenPaths` 本卡新增的 3 个文件、`untouchedPaths` 不得改动的 11 个已验收文件、`notInScope` 明确不做的事 |
| `addendum2Baseline` | object[] | 11 个只读基线的 `baselineFile`、`baselineBytes`、`baselineSha256` |
| `addendum2BaselineNote` | string | 基线范围说明 |

### 3.2 条目字段（`addendum2Entries[]`）

| 字段 | 类型 | 含义 |
|---|---|---|
| `entryKey` | string | 增补字段的键名：`swordWaveSpeedPx`（与程序 `PATTERN_PARAMS` 同名，便于后续接入） |
| `entryName` | string | 人读名称：剑气波飞行速度 |
| `entryGroup` | string | 所属玩法组：`blessing.spawnWaveProjectile`（祝福 `r_sword_wave` 的剑气波效果） |
| `entryValue` | number | **设计定值 330** |
| `entryUnit` | string | 单位 `px/s`（逻辑像素/秒，与 `core-loop-and-numbers.md:27` 一致） |
| `entryValueLabel` | string | 人读文本 `330 px/s` |
| `entryDataType` | string | `number` |
| `entryTunability` | string | 沿用 `tuning-v0.1.json` 的 `tunabilityLegend`：`T`=核心调参旋钮、`t`=次级可调、`C`=结构常量；本项为 `T` |
| `entryKind` | string | 取值性质：`derived_design_value`＝由已验收原文的约束推导出的设计定值，不是原文直接给出的数字 |
| `entryRelation` | string | 与现有字段的关系：`new_field`＝新增字段（原表没有速度字段） |
| `entryRelationNote` | string | 关系文字说明：存活期 = rangePx ÷ speed，射程仍严格由 rangePx=110 给定 |
| `entryLinkedKeys` | string[] | 需要一起读的现有键：`r_sword_wave`、`rangePx`、`widthPx`、`pierce`、`damageRatioByStar`（只表示关联，不表示同名） |
| `entryBasis` | string | 设计依据：引用的原文行号与约束关系 |
| `entryUsage` | string | 这条数值怎么用：生成剑气波时的飞行速度，存活期 = rangePx ÷ speed |
| `entryCodeSpot` | string | 程序里现在用这个值的位置（只读观察，不改） |
| `entryReadmeSpot` | string | `game/README.md` 缺口清单里的出处行号 |
| `entryLegacyProgramValue` | number | 程序当前值 360（只作对照，不是设计定值） |
| `entryIsSuggested` | boolean | 是否建议值：true（330 px/s 为建议初值，尚未实机试玩校准） |
| `entryNeedsPlaytest` | boolean | 是否需实机调校：true |
| `entrySuggestedBounds` | object | 建议可调区间：`entryMinInclusive`=262、`entryMaxExclusive`=360、`entryBoundsNote` 说明 |
| `entryDerived` | object | 由设计定值算出的派生数：`derivedStepPxAt60Hz`=5.5、`derivedLifetimeSec`=0.333333、`derivedLifetimeTicks`=20、`derivedWidthSweepSec`=0.054545 |
| `entryDerivation` | string[] | 取值推导的每一步（上界、下界、取 330、档位参照、取整理由） |
| `entryEvidence` | object[] | 18 条「文件 + 行号 + 原文引文」，每条 `evidencePath`、`evidenceLine`、`evidenceQuote`，由校验脚本逐条回读核对 |

## 4. 本条设计定值总表

| 键名 | 名称 | 设计定值 | 单位 | 可调类型 | 与现有字段关系 | 建议值 | 需实机调校 | 程序现值 |
|---|---|---|---|---|---|---|---|---|
| `swordWaveSpeedPx` | 剑气波飞行速度 | **330** | px/s | T | new_field（新增） | 是 | 是 | 360 |

## 5. 取值依据（`core-loop-and-numbers.md` / `content-f1.md` 原文行号与引文）

### 5.1 已有字段（必须原样尊重，不改）

| 文件:行 | 原文引文 |
|---|---|
| `docs/design/core-loop-and-numbers.md:227` | 「飞行距离 **110 px**、宽 **18 px**、穿透 **1** 个敌人」是该祝福的固定射程/弹宽/穿透；同一行还写「每次近战挥砍额外向前发射 1 道剑气波」 |
| `docs/design/content-f1.md:453` | `"op":"spawnWaveProjectile","rangePx":110,"widthPx":18,"pierce":1`（`r_sword_wave` 的 effects，没有速度字段） |
| `docs/design/content-f1.md:425` | 操作表：「近战挥砍额外射出剑气波」，参数列 `rangePx`、`widthPx`、`pierce`、`damageRatioByStar` |

### 5.2 推导用到的已验收约束与参照

| 文件:行 | 原文引文 | 用途 |
|---|---|---|
| `docs/design/core-loop-and-numbers.md:27` | 「固定时间步 **`dt = 1/60 s`**（60 Hz）」「最快移动体单步位移 `< 6 px`」 | C 级结构约束 → 速度上界 360 px/s（须严格小于） |
| `docs/design/core-loop-and-numbers.md:341` | 长剑「**0.42 s**」攻击间隔（`intervalSec`） | 下界依据 → 110 ÷ 0.42 ≈ 261.9 px/s |
| `docs/design/core-loop-and-numbers.md:342` | 「箭速 **320 px/s**，最大射程 **260 px**」 | 速度档位参照（短弓） |
| `docs/design/core-loop-and-numbers.md:343` | 「弹速 **240 px/s**，最大射程 **240 px**」 | 速度档位参照（法杖） |

### 5.3 取值推导

1. 上界：单步位移要 `< 6 px`，`dt = 1/60 s` → 速度 `< 6 × 60 = 360 px/s`。程序现值 360 px/s 的单步位移正好 6.0 px，**不满足「小于 6 px」**，所以不能把 360 当作设计定值。
2. 下界：射程 110 px，长剑一刀 0.42 s → 速度 ≥ 110 ÷ 0.42 ≈ 261.9 px/s，才能在一刀间隔内飞完整个射程。
3. 取 330 px/s：单步 330 ÷ 60 = 5.5 px < 6 px；存活期 110 ÷ 330 = 0.3333 s = 20 tick < 0.42 s；扫过自身宽度 18 ÷ 330 ≈ 0.0545 s。
4. 档位参照：短弓 320 px/s、法杖 240 px/s；330 px/s 比短弓快 3.125%，低于硬上限 360 px/s。
5. 建议可调区间 262–359 px/s（`entryMinInclusive`=262，`entryMaxExclusive`=360）；取 330 是因为 60 Hz 下每 tick 恒为 5.5 px、20 tick 恰好飞完 110 px，便于读数和调参。

> 如实标注：`core-loop-and-numbers.md` 与 `content-f1.md` **没有直接写出剑气波速度的数字**。330 px/s 是用上表已验收原文的约束推导出的**建议初值**，不是原文引文，需实机试玩调校后定稿。

### 5.4 与现有字段的关系

- `content-f1.json` 的 `blessings[id=r_sword_wave].effects[0]` 是 `spawnWaveProjectile`，现有 `rangePx`=110、`widthPx`=18、`pierce`=1、`damageRatioByStar`=[0.65, 1.0]、`timing`=`onMeleeSwing`，**没有速度字段**。
- 本增补新增 `swordWaveSpeedPx`，与 `rangePx` 一起决定存活期：`maxLife = rangePx ÷ speed`（`game/src/game/scene.ts:1141` 的现有写法）。射程仍严格等于 `rangePx` 的 110 px，不改伤害比、宽度、穿透、触发时机。
- `tuning-v0.1.json` 与第一份增补里都没有 `swordWaveSpeedPx` 这个键；本增补的 JSON 键在任何层级都不与两者递归重名（校验脚本第 [6] 段）。
- 程序现状（只读观察）：`game/src/game/tuning.ts:150` 的 `PATTERN_PARAMS.swordWaveSpeedPx = 360`，`game/src/game/scene.ts:1131` 读取它、`:1140` 用 `radiusPx: width / 2`、`:1141` 用 `range / speed` 算存活期。**本卡不改程序**，程序是否改读由后续卡决定。

## 6. 建议值、需实机调校、沿用程序当前值

| 分类 | 键名 | 说明 |
|---|---|---|
| 建议值（`entryIsSuggested=true`） | `swordWaveSpeedPx` | 330 px/s 是由已验收约束推导的建议初值，未试玩校准 |
| 需实机调校（`entryNeedsPlaytest=true`） | `swordWaveSpeedPx` | 在 262–359 px/s 区间按剑气手感微调；需试玩确认 5.5 px/tick 的步进下命中判定与视觉表现 |
| 因缺设计依据只能沿用程序当前值（`keptLegacyKeys`） | 无 | 本卡 1 项都有可推导的约束依据并给出了设计定值，没有只能沿用程序当前值的条目；程序现行 360 px/s 仅记录在 `entryLegacyProgramValue` 作对照 |

## 7. 未覆盖与限制

- 本卡只覆盖 #6 清单的 1 项 `swordWaveSpeedPx`；#11 第一份增补的 11 项、其它既有数值不在本卡。
- 设计定值 330 px/s 是推导的建议初值，**未实机试玩**；手感（剑气是否看得清、命中反馈是否及时）需试玩调校。
- 程序当前仍读 `PATTERN_PARAMS.swordWaveSpeedPx = 360`，**没有接入本增补**；本卡不写 `game/`，是否改读由后续卡决定。因此本卡的 330 px/s 未在运行时生效，未做运行验证。
- 只读校验脚本只覆盖本增补的 JSON 结构、条目、行号引文命中、推导算术、键名不冲突、11 个基线哈希与 MD 标记；不验证游戏手感与性能。
- `entryEvidence` 中 `game/` 的现状引文（`game/README.md`、`game/src/game/tuning.ts`、`game/src/game/scene.ts`）的行号会随并行任务改动而漂移：校验脚本只对冻结设计文档（`core-loop-and-numbers.md`、`content-f1.md`、`flow-ui-f1.md`）的 9 条做「行号 + 引文」严格校验；`game/` 的 9 条只校验引文仍在文件内出现，行号偏了会打印「行号漂移」但不判失败，以引文为准。本卡写稿并跑校验时（2026-12-26 17:50 前后）`game/src/game/tuning.ts:150`、`game/src/game/scene.ts:1131/1140/1141`；`game/README.md` 的 :142/:154/:240 也属同类。
- 本卡只改 docs/design 下三个新文件；`game/` 正由并行任务（#10 等）改动，`tuning.ts` 与 `scene.ts` 的引文行号在写作期间已跟着挪过一次；因此凡与 `game/` 现状有关的行号都以本卡校验时的文件为准，程序是否改读 330 px/s 仍是后续卡的决定。
- `assets/pixel/manifest.json` 与 `docs/art/pixel-art-spec.md` 已由美术侧后续任务更新（不在本卡 11 个基线内）；第一份增补的 `verify_tuning_addendum.py` 现跑会因这些他人后续改动报错（非本卡所为，本卡未改它，也未改第一份增补）。
- 校验脚本的 `[8]` 只检查 `addendum2Boundaries` 声明的范围文本与文件存在，不能单独证明没有改动范围外文件；范围的独立核对见验收方按哈希与时间窗的复核。

## 8. 同源来源与基线哈希（11 个只读文件）

| # | 文件 | 字节 | SHA256 |
|---|---|---|---|
| 1 | `docs/design/tuning-v0.1.json` | 19186 | `9afa735b385ab7affe2db6d19697b4fa1c681c465d349ed8457603edf339229d` |
| 2 | `docs/design/core-loop-and-numbers.md` | 83598 | `85e6b6c6061524767e70acb61ef21d9591faba36db1d4f642b3826faabbd402e` |
| 3 | `docs/design/content-f1.json` | 49864 | `9cb3152d50a9091516fb4d64ee23984f8307ac5f21538b54dd5924d1753d01ec` |
| 4 | `docs/design/content-f1.md` | 42615 | `09effcf4251b033dca489dca07aadbc0563da7c9ea8083c5029d49c75a19cf51` |
| 5 | `docs/design/flow-ui-f1.json` | 40803 | `a4149722cb3bcecabffffab2a4c05ca612b68f556e37b0032058990d06426daa` |
| 6 | `docs/design/flow-ui-f1.md` | 45747 | `0c00b09ea2b0a4e977c44edda596c77446a4b41d58a8702d8911a1c42520d37f` |
| 7 | `docs/design/art-requests-f1.json` | 138609 | `b4fec98d84066ae780cf2a6563797e33c7f8997da8a73930f36d33750cc4e849` |
| 8 | `docs/design/art-requests-f1.md` | 117662 | `b8234eca1342cbb4a5b5bd0045448d68c5e45d903a67cf11beb5b880310b1f87` |
| 9 | `docs/design/tuning-v0.1-addendum.json` | 20419 | `afe1537a4ebf8ae5142ac8a2731ab93f3f97de698030c28f1648541a1583ede3` |
| 10 | `docs/design/tuning-v0.1-addendum.md` | 26721 | `231cd0153d96980e072479a526c632967f0917988b87c67991cfdb8b101c1b52` |
| 11 | `docs/design/tools/verify_tuning_addendum.py` | 19685 | `e00ad48782ab8d879f4f3c89b43e7c36ed1ad54ca55df30ad0b16f9895cac1db` |

`addendum2FrozenTarget` 指向其中的 `docs/design/tuning-v0.1.json`（19186 字节，SHA256 9afa735b385ab7affe2db6d19697b4fa1c681c465d349ed8457603edf339229d）。

## 9. 校验脚本与实际运行输出

在仓库根目录执行（只读，不写任何文件）：

```
python -X utf8 docs/design/tools/verify_tuning_addendum_2.py
```

本次实际运行的标准输出（原样回填；起止标记各只出现一次）：

```
<!-- VERIFY_OUTPUT_BEGIN -->
[0] 加载：docs/design/tuning-v0.1-addendum-2.json 可解析（13809 字节），docs/design/tuning-v0.1-addendum-2.md 存在
[1] 顶层结构：12 个顶层字段与约定一致；addendum2Entries 共 1 条；triage/openQuestions 齐全
[2] 条目齐全：swordWaveSpeedPx = 330（px/s）；可调类型 T；entryIsSuggested=True；entryNeedsPlaytest=True；entryLegacyProgramValue=360
[3] 设计依据：18 条引文跨 5 个文件；冻结设计文档 9 条按 行号+引文 严格命中；game/ 现状引文 9 条按文件内存在性校验（行号漂移 2 条，不判失败，以引文为准）
  [3] 行号漂移：game/src/game/scene.ts 记录 :1131 → 现在 :1298
  [3] 行号漂移：game/src/game/scene.ts 记录 :1141 → 现在 :1308
[4] 推导算术：330.0 px/s ÷ 60 = 5.5 px < 6 px；110 ÷ 330 = 0.3333 s = 20 tick < 0.42 s；18 ÷ 330 = 0.0545 s；区间 [262, 360)
[5] 与现有字段的关系：content-f1.json r_sword_wave.effects[0] 有 rangePx=110 / widthPx=18 / pierce=1 / damageRatioByStar=[0.65, 1.0] / timing=onMeleeSwing，无速度字段；tuning 无 swordWaveSpeedPx 键；长剑 intervalSec.value=0.42
[6] 键名不冲突：本增补递归键 63 个；tuning 304 个、第一份增补 53 个，交集 0
[7] 基线未变：11 个已验收文件 字节与 SHA256 全部与 addendum2Baseline 一致（含 tuning-v0.1.json 与第一份增补 json/md/verify）
[8] 边界：writtenPaths 恰为 3 个本卡文件且都存在；untouchedPaths 等于 11 个基线；notInScope 含 game/、assets/、docs/art/
[9] MD：字段含义、取值依据、限制、基线表齐全；实际运行输出 起止标记各 1 次且块非空
ALL CHECKS PASSED: tuning-v0.1-addendum-2.json 与 tuning-v0.1-addendum-2.md 校验通过（[0]–[9] 十段全部 PASS），退出码 0
GATE_ADDENDUM2_STRUCTURE = PASS
GATE_ADDENDUM2_ENTRIES_COMPLETE = PASS
GATE_ADDENDUM2_KEYS_UNIQUE = PASS
GATE_ADDENDUM2_BASELINE_UNCHANGED = PASS
<!-- VERIFY_OUTPUT_END -->
```

退出码 0（输出最后一行 `ALL CHECKS PASSED: ...`）。

## 10. 文件清单（本次新增，共 3 个）

| 文件 | 作用 |
|---|---|
| `docs/design/tuning-v0.1-addendum-2.json` | 机读的数值增补（程序后续可读） |
| `docs/design/tuning-v0.1-addendum-2.md` | 人读说明（本文） |
| `docs/design/tools/verify_tuning_addendum_2.py` | 只读校验脚本 |

