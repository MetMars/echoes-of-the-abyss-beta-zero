# tuning-v0.1 数值增补（只增不改）：程序已在用、tuning-v0.1.json 未单列的 11 项

- 状态：待验收（pending_acceptance）
- 被增补文件：`docs/design/tuning-v0.1.json`（只读，19,186 字节，SHA256 `9afa735b385ab7affe2db6d19697b4fa1c681c465d349ed8457603edf339229d`，本卡未改动）
- 机器可读版：`docs/design/tuning-v0.1-addendum.json`；只读校验脚本：`docs/design/tools/verify_tuning_addendum.py`
- 口径：只增不改。不修改 `tuning-v0.1.json`，不改任何已验收文件，不写 `game/`、`assets/`、`docs/art/`。

## 1. 这份文件解决什么问题

任务 #5「战斗与敌人系统」验收通过后，程序在 `game/README.md` §8.2 逐条列出了 11 项「`tuning-v0.1.json` 没有对应字段、当前沿用 `game/src/game/tuning.ts` 的 `PATTERN_PARAMS`」的缺口（攻击前摇、挥砍特效时长、击退时长、连招重置、投射物半径、动画帧间隔等）。`tuning-v0.1.json` 已验收冻结、谁都不能改，所以新增本增补文件，把这 11 项登记成程序可读的同源数值。

- 本卡**不新增、不修改任何数值**：11 个取值全部是程序当前已在用的值，逐个与 `game/README.md` §8.2 表格、`game/src/game/tuning.ts` 的 `PATTERN_PARAMS` 中与 §8.2 对应的 11 键核对一致（校验脚本 [2] 自动比对；程序侧另有 1 个不在 §8.2 清单的新键，见第 7 节）。
- 11 个键名与程序 `PATTERN_PARAMS` 的键名完全相同（`programKey` 字段给出 `PATTERN_PARAMS.<key>`），将来程序改为读本文件时可机械替换；程序是否改读由后续卡决定，本卡不改 `game/`。
- 键名与 `tuning-v0.1.json` 现有键名无任何重复（校验脚本递归检查整个增补文件的所有键）。

## 2. 字段含义与图例

### 2.1 JSON 顶层字段

| 字段 | 含义 |
| --- | --- |
| `addendumSchema` | 增补文件格式版本，固定 `eota.tuning-addendum/1.0` |
| `title` | 文件标题 |
| `status` | 状态，当前 `pending_acceptance`（待验收） |
| `purpose` | 一句话说明这份文件为什么存在 |
| `frozenTarget` | 被增补的冻结文件：`path` 路径、`bytes` 字节数、`sha256` 哈希、`readOnly` 恒为 true |
| `conventions` | 阅读约定（字符串数组），解释下面这些字段怎么读 |
| `params` | **11 个增补参数条目**，字段见 2.2 |
| `openQuestions` | 待确认的问题：`topic` 主题、`question` 问题、`currentSuggestion` 当前建议、`why` 为什么还没定 |
| `boundaries` | 范围边界：`writes` 本卡写的文件、`doesNotTouch` 没动的文件与目录、`outOfScope` 不在本卡范围的事 |
| `baselineHashes` | 只读文件的验收基线：文件相对路径 → SHA256（10 个文件，校验脚本 [7] 逐个核对） |

### 2.2 `params` 每个条目的字段

| 字段 | 含义 |
| --- | --- |
| `key` | 增补键名，与程序 `PATTERN_PARAMS` 的键相同；也是与 `tuning-v0.1.json` 现有键不重名的那个键 |
| `programKey` | 程序当前访问路径，固定为 `PATTERN_PARAMS.<key>` |
| `plainName` | 中文名 |
| `category` | 分类：`enemy_ai` 敌人 AI、`melee_timing` 近战时序、`projectile` 投射物、`animation` 动画表现 |
| `amount` | 取值（数值本体） |
| `unit` | 单位：`px` 像素、`s` 秒、`Hz` 赫兹 |
| `valueText` | 人读文本，等于 `amount` + 空格 + `unit`（如 `48 px`） |
| `dataType` | 固定 `number` |
| `tunability` | 可调标记，沿用 `tuning-v0.1.json` 的 `tunabilityLegend`：`T` 核心调参旋钮（试玩迭代优先调整）、`t` 次级可调参数、`C` 结构常量 |
| `relation` | 与 `tuning-v0.1.json` 现有字段的关系：`new_field` = 新增字段（tuning 里没有对应字段）；`refines_existing` = 对现有字段的细化（tuning 有相关字段，但缺这层时序或窗口信息） |
| `relationText` | 这句关系的人话说明：具体细化的是哪个现有字段、或新增的字段补在哪个对象旁 |
| `relatedExisting` | 相关的现有字段，用 tuning 的字段路径写法；末段一定是 tuning 现有键名（校验脚本 [4] 检查） |
| `basis` | 设计依据：引自已验收文档的原文，写明文件与行号；没有依据的如实写「没有设计依据」 |
| `usage` | 程序当前用在哪（做什么） |
| `provisional` | `true` = 没有设计依据、纯程序占位的**建议值**；`false` = 取值来自已验收设计或美术规范原文 |
| `needsRuntimeTuning` | `true` = 仍是可调初值，需实机试玩调校 |
| `codeRef` | 程序使用位置（文件:行，来自 game/README.md §8.2 的「用途与使用位置」列） |
| `readmeRef` | 缺口清单出处（`game/README.md` §8.2 表格的行号） |
| `sourceRefs` | 依据来源数组，每条 `{file, line, quote}`：文件、行号（1 起）、原文摘录；校验脚本逐条核对 quote 出现在该行 |

## 3. 11 项总表

| # | key | 中文名 | 取值 | 关系 | tunability | provisional | 需实机调校 | 设计依据（简） |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `slimeLungeTriggerPx` | 史莱姆扑击前摇触发距离 | 48 px | 新增字段 | T | false | true | core-loop:359 距玩家 < 48 px 进入 0.40 s 前摇 |
| 2 | `batSineAmplitudePx` | 蝙蝠追击正弦摆动振幅 | 12 px | 新增字段 | t | false | true | core-loop:360 振幅 12 px |
| 3 | `batSineFreqHz` | 蝙蝠追击正弦摆动频率 | 3 Hz | 新增字段 | t | false | true | core-loop:360 频率 3 Hz |
| 4 | `meleeWindupSec` | 近战攻击前摇 | 0 s | 对现有字段的细化 | T | false | true | core-loop:346 按下瞬间立即出判定（无前摇） |
| 5 | `meleeSlashEffectSec` | 近战挥砍特效总时长 | 0.12 s | 对现有字段的细化 | t | false | true | core-loop:346 近战挥砍特效显示 0.12 s；art:106 三帧 1:1:2 |
| 6 | `knockbackDurationSec` | 击退持续时间 | 0.12 s | 对现有字段的细化 | t | false | true | core-loop:341/344 击退力度持续 0.12 s |
| 7 | `meleeComboResetSec` | 近战连招重置窗口 | 1.0 s | 对现有字段的细化 | T | false | true | core-loop:341 断刀超 1.0 s 重置 |
| 8 | `projectileRadiusPx` | 投射物碰撞半径 | 3 px | 新增字段 | t | true | true | 无（game/README.md:149 纯程序占位） |
| 9 | `heroIdleFrameSec` | 主角待机动画帧间隔 | 0.5 s | 新增字段 | t | false | true | art:104 500 ms / 帧 |
| 10 | `heroWalkFrameSec` | 主角行走动画帧间隔 | 0.12 s | 新增字段 | t | false | true | art:105 120 ms / 帧 |
| 11 | `enemyFrameSec` | 敌人动画帧间隔 | 0.3 s | 新增字段 | t | false | true | art:107 300 ms / 帧 |

## 4. 逐项说明

### 4.1 `slimeLungeTriggerPx` — 史莱姆扑击前摇触发距离

- **取值**：48 px（`amount`=48，`unit`=px，`tunability`=T）
- **关系**：新增字段。新增字段：tuning 的 enemies[id=slime].attack 已有 kind/windupSec/lungeSpeedPx/lungeDurationSec/activeRangePx/damage/cooldownSec，但没有「离玩家多近才进入前摇」的距离阈值；本项补在史莱姆的 attack 行为参数里，不改任何现有字段。
- **相关的现有字段**：`enemies[id=slime].attack.windupSec`、`enemies[id=slime].attack.activeRangePx`、`enemies[id=slime].speedPx`
- **设计依据**：core-loop-and-numbers.md:359 史莱姆一行：「直线追击玩家；距玩家 < 48 px 进入 0.40 s 前摇」。48 px 是触发前摇的玩家中心距阈值，不是命中半径（命中半径另有 attack.activeRangePx=14，命中判定再叠加玩家半径 5 px → 中心距 ≤ 19 px）。
- **程序当前用法**：scene.ts:673 史莱姆每 tick 判断与玩家中心距离 < 48 px 且视线可见时进入前摇并锁定方向。（`game/src/game/scene.ts:673`）
- **状态**：provisional=false，needsRuntimeTuning=true；出处 `game/README.md:142`。

### 4.2 `batSineAmplitudePx` — 蝙蝠追击正弦摆动振幅

- **取值**：12 px（`amount`=12，`unit`=px，`tunability`=t）
- **关系**：新增字段。新增字段：tuning 的 enemies[id=bat] 只有 hp/radiusPx/speedPx/attack，没有追击时的摆动参数；本项描述蝙蝠沿追击线法向做正弦摆动的振幅。
- **相关的现有字段**：`enemies[id=bat].speedPx`、`enemies[id=bat].attack`
- **设计依据**：core-loop-and-numbers.md:360 蝙蝠一行：「带正弦左右摆动向玩家靠近（振幅 12 px、频率 3 Hz）」。
- **程序当前用法**：scene.ts:698 蝙蝠沿追击线法向做正弦摆动（振幅 12 px、频率 3 Hz）靠近玩家。（`game/src/game/scene.ts:698`）
- **状态**：provisional=false，needsRuntimeTuning=true；出处 `game/README.md:143`。

### 4.3 `batSineFreqHz` — 蝙蝠追击正弦摆动频率

- **取值**：3 Hz（`amount`=3，`unit`=Hz，`tunability`=t）
- **关系**：新增字段。新增字段：与 batSineAmplitudePx 成对，tuning 现有字段里没有摆动频率。
- **相关的现有字段**：`enemies[id=bat].speedPx`、`enemies[id=bat].attack`
- **设计依据**：core-loop-and-numbers.md:360：「带正弦左右摆动向玩家靠近（振幅 12 px、频率 3 Hz）」。
- **程序当前用法**：scene.ts:698 蝙蝠追击时正弦摆动的频率（3 Hz）。（`game/src/game/scene.ts:698`）
- **状态**：provisional=false，needsRuntimeTuning=true；出处 `game/README.md:144`。

### 4.4 `meleeWindupSec` — 近战攻击前摇

- **取值**：0 s（`amount`=0，`unit`=s，`tunability`=T）
- **关系**：对现有字段的细化。对现有字段的细化：weapons[melee].intervalSec 只给两次攻击的间隔（长剑 0.42 s、双刃 0.26 s），没有说明按下后多久出判定；meleeWindupSec 是这段间隔里的前摇段，值 0 表示按下瞬间立即判定（无前摇）。
- **相关的现有字段**：`weapons[id=longsword].intervalSec`、`weapons[id=dualblades].intervalSec`
- **设计依据**：core-loop-and-numbers.md:346：「玩家攻击按下瞬间立即出判定（无前摇，保证跟手），随后进入 attackInterval 冷却」。
- **程序当前用法**：scene.ts:545、560 近战判定在按下当 tick 结算（前摇 0 s）。（`game/src/game/scene.ts:545,560`）
- **状态**：provisional=false，needsRuntimeTuning=true；出处 `game/README.md:145`。

### 4.5 `meleeSlashEffectSec` — 近战挥砍特效总时长

- **取值**：0.12 s（`amount`=0.12，`unit`=s，`tunability`=t）
- **关系**：对现有字段的细化。对现有字段的细化：是 weapons[melee].intervalSec（长剑 0.42 s、双刃 0.26 s）之内的表现时长，不是新的冷却；主角攻击三帧 hero_attack_0..2 按 1:1:2 切分这 0.12 s，即 0.03 / 0.03 / 0.06 s。
- **相关的现有字段**：`weapons[id=longsword].intervalSec`、`weapons[id=dualblades].intervalSec`
- **设计依据**：core-loop-and-numbers.md:346：「近战挥砍特效显示 0.12 s」；pixel-art-spec.md:106 主角攻击三帧「播放比例 1 : 1 : 2」且「总时长取程序当前的攻击时长参数」，:109 写明该参数即 PATTERN_PARAMS.meleeSlashEffectSec（当前 0.12 s）。
- **程序当前用法**：scene.ts:268、399、546、549-550、556 挥砍动画、刀光与命中特效在 0.12 s 内播放；三帧按 1:1:2 切分。（`game/src/game/scene.ts:268,399,546,549-550,556`）
- **状态**：provisional=false，needsRuntimeTuning=true；出处 `game/README.md:146`。

### 4.6 `knockbackDurationSec` — 击退持续时间

- **取值**：0.12 s（`amount`=0.12，`unit`=s，`tunability`=t）
- **关系**：对现有字段的细化。对现有字段的细化：weapons[].knockbackPx 只给击退初速（长剑 80 px/s、双刃 55 px/s），没有给持续多久；本项补时长，程序按初速在 0.12 s 内线性衰减到 0，总位移 = 0.5 × 初速 × 0.12 s，长剑约 4.8 px、双刃约 3.3 px。
- **相关的现有字段**：`weapons[id=longsword].knockbackPx`、`weapons[id=dualblades].knockbackPx`
- **设计依据**：core-loop-and-numbers.md:341 长剑一行：「击退力度 80 px/s 持续 0.12 s」；:344 双刃一行：「击退力度 55 px/s 持续 0.12 s」。
- **程序当前用法**：scene.ts:596、788 击退速度在 0.12 s 内线性衰减。（`game/src/game/scene.ts:596,788`）
- **状态**：provisional=false，needsRuntimeTuning=true；出处 `game/README.md:147`。

### 4.7 `meleeComboResetSec` — 近战连招重置窗口

- **取值**：1.0 s（`amount`=1.0，`unit`=s，`tunability`=T）
- **关系**：对现有字段的细化。对现有字段的细化：weapons[].comboMults 只给三刀循环倍率 [1.0, 1.0, 1.3]，没有给断连窗口；超过 1.0 s 未攻击，下一刀回到第一段倍率 1.0。
- **相关的现有字段**：`weapons[id=longsword].comboMults`、`weapons[id=dualblades].comboMults`
- **设计依据**：core-loop-and-numbers.md:341：「3 刀循环倍率 [1.0, 1.0, 1.3]（断刀超 1.0 s 重置）」。
- **程序当前用法**：scene.ts:478、538 距上次攻击超过 1.0 s 时连招段数重置。（`game/src/game/scene.ts:478,538`）
- **状态**：provisional=false，needsRuntimeTuning=true；出处 `game/README.md:148`。

### 4.8 `projectileRadiusPx` — 投射物碰撞半径

- **取值**：3 px（`amount`=3，`unit`=px，`tunability`=t）
- **关系**：新增字段。新增字段：tuning 的 enemies[].attack 有 projectileSpeedPx、projectileCount，但没有碰撞半径；本项是投射物碰撞半径的基准值，目前只被骸骨射手的箭使用。
- **相关的现有字段**：`enemies[id=skeleton_archer].attack.projectileSpeedPx`、`enemies[id=skeleton_archer].attack.projectileCount`
- **设计依据**：没有设计依据：core-loop-and-numbers.md §6.4 只给了骸骨射手箭速 165 px/s 与伤害 10，没有给投射物碰撞半径；game/README.md:149 写明「设计文档未给数值，纯程序占位」。本卡沿用程序现值 3 px 登记，属于建议值，需设计确认或实机调校。
- **程序当前用法**：scene.ts:870 骸骨射手箭矢的碰撞半径；命中判定 = 箭半径 + 玩家半径。（`game/src/game/scene.ts:870`）
- **状态**：provisional=true，needsRuntimeTuning=true；出处 `game/README.md:149`。

### 4.9 `heroIdleFrameSec` — 主角待机动画帧间隔

- **取值**：0.5 s（`amount`=0.5，`unit`=s，`tunability`=t）
- **关系**：新增字段。新增字段：tuning 现有字段里没有任何动画帧时长；本项是主角待机两帧（hero_idle_0..1）的帧间隔，属表现参数，不参与战斗结算。
- **相关的现有字段**：`engine.fixedDtSec`
- **设计依据**：pixel-art-spec.md:104：「主角待机 hero_idle_0..1 | 2 | 500 ms / 帧 | 上下 1 像素呼吸」。
- **程序当前用法**：renderer.ts:316 主角待机时每 0.5 s 切换一帧。（`game/src/game/renderer.ts:316`）
- **状态**：provisional=false，needsRuntimeTuning=true；出处 `game/README.md:150`。

### 4.10 `heroWalkFrameSec` — 主角行走动画帧间隔

- **取值**：0.12 s（`amount`=0.12，`unit`=s，`tunability`=t）
- **关系**：新增字段。新增字段：表现参数，不参与战斗结算；主角行走四帧（hero_walk_0..3）每帧 0.12 s，折合 60 Hz 固定步长 7.2 tick（不是整数 tick，程序按累计时间取帧）。
- **相关的现有字段**：`engine.fixedDtSec`
- **设计依据**：pixel-art-spec.md:105：「主角移动 hero_walk_0..3 | 4 | 120 ms / 帧」。
- **程序当前用法**：renderer.ts:313 主角行走时每 0.12 s 切换一帧。（`game/src/game/renderer.ts:313`）
- **状态**：provisional=false，needsRuntimeTuning=true；出处 `game/README.md:151`。

### 4.11 `enemyFrameSec` — 敌人动画帧间隔

- **取值**：0.3 s（`amount`=0.3，`unit`=s，`tunability`=t）
- **关系**：新增字段。新增字段：表现参数；F1 三种普通敌人两帧素材（*_0..1）每帧 0.3 s，折合 60 Hz 固定步长 18 tick。精英变体、Boss 是否沿用此值不在本卡。
- **相关的现有字段**：`engine.fixedDtSec`
- **设计依据**：pixel-art-spec.md:107：「敌人 *_0..1 | 2 | 300 ms / 帧」。
- **程序当前用法**：renderer.ts:242 敌人每 0.3 s 切换一帧。（`game/src/game/renderer.ts:242`）
- **状态**：provisional=false，needsRuntimeTuning=true；出处 `game/README.md:152`。

## 5. 与 tuning-v0.1.json 现有字段的关系总览

**对现有字段的细化（4 项）**——tuning 已有相关字段，但没有这层时序或窗口信息，本增补补上，不改原字段的值和含义：

| 增补 key | 细化的现有字段 | 补了什么 |
| --- | --- | --- |
| `meleeWindupSec` | `weapons[id=longsword].intervalSec`、`weapons[id=dualblades].intervalSec` | 两次攻击间隔之内的前摇段；0 s = 按下瞬间判定 |
| `meleeSlashEffectSec` | `weapons[id=longsword].intervalSec`、`weapons[id=dualblades].intervalSec` | 间隔之内的挥砍表现时长；三帧 1:1:2 → 0.03 / 0.03 / 0.06 s |
| `knockbackDurationSec` | `weapons[id=longsword].knockbackPx`、`weapons[id=dualblades].knockbackPx` | 击退初速的持续/线性衰减时长；总位移 0.5×初速×0.12 s → 长剑 4.8 px、双刃 3.3 px |
| `meleeComboResetSec` | `weapons[id=longsword].comboMults`、`weapons[id=dualblades].comboMults` | 三刀循环倍率的断连窗口；超 1.0 s 未攻击回到第一段 |

**新增字段（7 项）**——tuning 里没有对应字段，属于全新的键：

- 敌人 AI 3 项：`slimeLungeTriggerPx`（史莱姆前摇触发距离）、`batSineAmplitudePx`（蝙蝠摆动振幅）、`batSineFreqHz`（蝙蝠摆动频率）。
- 投射物 1 项：`projectileRadiusPx`（投射物碰撞半径基准，无设计依据，程序占位建议值）。
- 动画表现 3 项：`heroIdleFrameSec`、`heroWalkFrameSec`、`enemyFrameSec`（帧间隔，只影响表现，不参与战斗结算）。

**键名冲突检查**：11 个 `key` 都不在 `tuning-v0.1.json` 的现有键里；增补文件里出现的所有键名（递归，含顶层字段与每条条目的字段名）与 tuning 的现有键名集合交集为空。为做到这一点，增补文件用 `amount` 而不是 `value`、用 `unit`、`basis` 等独立字段名，避免与 tuning 现有键混淆。

## 6. 建议值与需要实机调校的项

**建议值（没有设计依据，纯程序占位）**：

- `projectileRadiusPx` = 3 px（`provisional`=true）。`game/README.md:149` 写明「设计文档未给数值，纯程序占位」。它是否作为所有投射物（骸骨射手箭、短弓箭、法杖法球、Boss 弹）的统一碰撞半径，需设计确认或实机调校；详见 `openQuestions` 第 1 条。

**有设计依据、但仍是可调初值、需要实机试玩调校的 10 项**（`provisional`=false，`needsRuntimeTuning`=true）：

- 敌人 AI：`slimeLungeTriggerPx` 48 px、`batSineAmplitudePx` 12 px、`batSineFreqHz` 3 Hz —— 前摇触发距离与摆动手感未经试玩。
- 近战时序：`meleeWindupSec` 0 s、`meleeSlashEffectSec` 0.12 s、`knockbackDurationSec` 0.12 s、`meleeComboResetSec` 1.0 s —— 其中 `meleeWindupSec`=0 是设计明确意图（跟手），不建议调大；其余是手感旋钮。
- 动画表现：`heroIdleFrameSec` 0.5 s、`heroWalkFrameSec` 0.12 s、`enemyFrameSec` 0.3 s —— 来自美术规范的「建议帧时长」，不是实机测出来的；折合 60 Hz 固定步长分别是 30 / 7.2 / 18 tick，`heroWalkFrameSec` 不是整数 tick，程序按累计时间取帧。

**本卡没有新增或修改任何数值**：11 个取值全部是程序当前已经在用的值。

## 7. 未覆盖与限制

- 本卡只登记数值，不改程序：`game/src/game/tuning.ts` 的 `PATTERN_PARAMS` 仍在用，程序改为读本增补文件由后续卡决定。
- 只覆盖 `game/README.md` §8.2 列出的 11 项；游戏里其它尚未进入 tuning 的规则或表现（例如受击闪白时长、刷怪点二次筛选等）不在本卡范围。
- 11 项都未经真人试玩调校；动画帧时长来自美术规范的建议值，不是实机测量结果。
- 精英变体、Boss、短弓/法杖投射物、VFX 的素材与时长不在本卡；`art-requests-f1.json` 里 Boss 待机 500 ms/帧 等素材需求建议值没有被并入本增补。
- 校验脚本 [2] 会实时读取 `game/README.md` §8.2 与 `game/src/game/tuning.ts` 的 `PATTERN_PARAMS` 做交叉核对；这两个文件属于程序工作区、没有锁哈希（后续卡会改它们），若它们被改动，交叉核对会如实报出差异。
- 未改 `game/`、`assets/`、`docs/art/` 与任何已验收文件（10 个基线文件的字节数与 SHA256 见第 8 节，校验脚本 [7] 逐个核对）。
- **程序侧在本卡执行期间的变化（如实记录）**：写增补与回填期间，`game/src/game/tuning.ts` 的 `PATTERN_PARAMS` 于 17:01:43 被程序侧改动，新增了一个不在 `game/README.md` §8.2 清单里的键 `swordWaveSpeedPx: 360`（注释：「r_sword_wave 剑气弹的飞行速度 px/s，content-f1.json 只有 rangePx 110 / widthPx 18 / pierce，无 speed 字段」）。`game/README.md` 的 §8.2 仍是 11 行（未改）。该键不在本卡「§8.2 的 11 项」范围内，**本增补没有纳入它**；是否要纳入增补或另开卡，由主理人决定（已向主理人报告）。校验脚本 [2] 的规则因此是：§8.2 列出的 11 个键必须都在 `PATTERN_PARAMS` 里且取值相等；`PATTERN_PARAMS` 里多出来的键只报告、不判失败，并会在 [2] 行打印出来。
- 同一原因：`game/src/game/tuning.ts` 已不是任务开始时的 5611 字节 / SHA256 `bcfc9d2feb03be4edd0ce7cbfaddd597fcf3ed6adbabd9395a81742cdc20db3b`，而是 5798 字节 / SHA256 `79d3785608bbc94a3cc21f8c1195e380bae05c2b21eda825bc6f5a97615faf14`（程序侧改动，本卡没有写 `game/`）。`game/README.md` 仍是 20384 字节 / SHA256 `c75ec6358d86e93bf2bd16992a223c35610fd34cbd9adb280b64b6feb3f8e80d`（未变）。这两个文件是只读交叉核对来源、没有锁哈希。

## 8. 同源来源与基线哈希

| 文件 | 字节数 | SHA256 | 用途 |
| --- | --- | --- | --- |
| `docs/design/tuning-v0.1.json` | 19,186 | `9afa735b385ab7affe2db6d19697b4fa1c681c465d349ed8457603edf339229d` | 被增补的冻结文件（只读） |
| `docs/design/core-loop-and-numbers.md` | 83,598 | `85e6b6c6061524767e70acb61ef21d9591faba36db1d4f642b3826faabbd402e` | 玩法设计来源（敌人 AI、武器时序） |
| `docs/art/pixel-art-spec.md` | 11,513 | `99538512f6d681ac95f22a7172bc8c2aaa6ee8ec5b0c04cf685664e8a9c26d05` | 动画帧时长来源 |
| `docs/design/content-f1.json` | 49,864 | `9cb3152d50a9091516fb4d64ee23984f8307ac5f21538b54dd5924d1753d01ec` | 已验收内容数据表（只读基线） |
| `docs/design/content-f1.md` | 42,615 | `09effcf4251b033dca489dca07aadbc0563da7c9ea8083c5029d49c75a19cf51` | 已验收内容数据表（只读基线） |
| `docs/design/flow-ui-f1.json` | 40,803 | `a4149722cb3bcecabffffab2a4c05ca612b68f556e37b0032058990d06426daa` | 已验收流程与界面规格（只读基线） |
| `docs/design/flow-ui-f1.md` | 45,747 | `0c00b09ea2b0a4e977c44edda596c77446a4b41d58a8702d8911a1c42520d37f` | 已验收流程与界面规格（只读基线） |
| `docs/design/art-requests-f1.json` | 138,609 | `b4fec98d84066ae780cf2a6563797e33c7f8997da8a73930f36d33750cc4e849` | 已验收素材需求（只读基线） |
| `docs/design/art-requests-f1.md` | 117,662 | `b8234eca1342cbb4a5b5bd0045448d68c5e45d903a67cf11beb5b880310b1f87` | 已验收素材需求（只读基线） |
| `assets/pixel/manifest.json` | 9,073 | `00e66d9e186adbdb6fb35cc199ff3f1c610631889f4085b455d3b1b0544ef353` | 现有素材清单（只读基线） |

程序侧来源（只读引用、不锁哈希，后续卡可能更新）：

- `game/README.md` §8.2 缺口清单（表格第 142–152 行，共 11 行）；`game/src/game/tuning.ts` 的 `PATTERN_PARAMS`（卡开始执行时为 120–138 行共 11 键；程序侧 17:01:43 新增 `swordWaveSpeedPx` 后为 120–140 行共 12 键，多出的键不在 §8.2 清单，见第 7 节）。
- `codeRef` 与 `usage` 里的代码行号引自 `game/README.md` §8.2 的「用途与使用位置」列，程序侧后续改动可能让行号偏移；它们只是定位辅助，不是本卡锁定的内容。

## 9. 校验脚本与实际运行输出

命令：`python -X utf8 docs/design/tools/verify_tuning_addendum.py`

退出码：0

```text
<!-- VERIFY_OUTPUT_BEGIN -->
[0] 只读加载成功：tuning-v0.1-addendum.json（20419 字节，params 11 条）；tuning-v0.1-addendum.md（26721 字节）
[1] JSON 结构通过：顶层 10 个字段齐全；params 11 条；每条 18 个字段非空、类型与枚举合法
[2] 11 项齐全且同源：game/README.md §8.2 解析 11 行、game/src/game/tuning.ts PATTERN_PARAMS 中对应的 11 键、增补 params 11 条，键名/顺序/取值/单位逐一相等；另：程序 PATTERN_PARAMS 多出 1 个不在 §8.2 清单的键（swordWaveSpeedPx=360），不在本卡 11 项范围、未纳入增补，见 MD 第 7 节
[3] 键名无冲突：增补文件递归键名 53 个，与 tuning-v0.1.json 现有键名 304 个交集为空；11 个 key 均不在 tuning 现有键中
[4] 关系自洽：细化现有字段 4 项（meleeWindupSec/meleeSlashEffectSec/knockbackDurationSec/meleeComboResetSec），新增字段 7 项；每条 relatedExisting 的末段都是 tuning 现有键
[5] 来源引用通过：14 条 sourceRefs 的 file/line/quote 全部命中原文；派生复算通过：攻击三帧 0.03/0.03/0.06 s，击退位移 4.8 px（长剑）/ 3.3 px（双刃），帧间隔折合 30 / 7.2 / 18 tick
[6] MD 一致：10 节标题齐全，11 个键与取值文本都在 MD；实际运行输出块已回填真实输出
[7] 只读基线通过：10 个已验收文件字节数与 SHA256 均未变；tuning-v0.1.json 19186 字节 SHA256 9afa735b385ab7affe2db6d19697b4fa1c681c465d349ed8457603edf339229d
[8] 运行前后只读哈希不变：10/10；范围检查通过（本脚本只读，未写任何文件）
TUNING_ADDENDUM_JSON=PASS
TUNING_ADDENDUM_STRUCTURE=PASS
TUNING_ADDENDUM_COVERAGE=PASS
TUNING_ADDENDUM_NO_KEY_COLLISION=PASS
TUNING_ADDENDUM_RELATIONS=PASS
TUNING_ADDENDUM_SOURCE_QUOTES=PASS
TUNING_ADDENDUM_MD=PASS
TUNING_ADDENDUM_BASELINE=PASS
TUNING_ADDENDUM_READONLY=PASS
ALL CHECKS PASSED: tuning-v0.1-addendum.json 与 tuning-v0.1-addendum.md 校验全部通过，退出码 0
<!-- VERIFY_OUTPUT_END -->
```

## 10. 文件清单

- `docs/design/tuning-v0.1-addendum.json` — 20,419 字节（机器可读，本文件同名 .json）
- `docs/design/tuning-v0.1-addendum.md` — 本文件（人读）
- `docs/design/tools/verify_tuning_addendum.py` — 19,685 字节（只读校验脚本，实际运行输出见第 9 节）
