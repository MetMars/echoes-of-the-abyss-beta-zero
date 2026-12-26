# 《深渊回响》首版实机调校判定线 v1（供任务 #15 执行）

- 文档定位：只给「建议值、需实机调校」的 12 个键写可执行判据，**不改任何数值文件、不改程序、不跑实机、不预设实测结果**。
- 来源键集合：`docs/design/tuning-v0.1-addendum.json` 的 11 个 `params` + `docs/design/tuning-v0.1-addendum-2.json` 的 1 个 `addendum2Entries`（`swordWaveSpeedPx`），共 12 键，双向差集为空。
- 只读校验脚本：`docs/design/tools/verify_tuning_playtest_criteria.py`（只读打开文件，不写入仓库任何文件）。

## 1. 通用测量口径与使用前提

1. **测量环境**：在 `game/` 下先 `npm run build` 再用 Vite preview 启动产物（或 #15 既定构建产物），用 Playwright（`game/` 已带 `playwright-core`）驱动本机 Edge/Chromium。逻辑画布 320×180、固定步长 dt = 1/60 s；调试接口挂在 `window.__GAME__`（程序源码引文：「`window.__GAME__`」提供 `getState()` 与 `debug` 下的 `clearEnemies` / `spawnEnemy` / `teleportPlayer` / `setPlayerHp` / `enterRoom` / `grantBlessing` / `damageEnemy` / `stepFrames`）。
2. **逐帧采样的关键纪律**：循环 `stepFrames(1)` + 采样 `getState()` 必须放在**同一个 `page.evaluate` 同步函数**内完成。因为 JS 单线程，同步执行期间浏览器主循环 rAF 不会插进来多跑 tick；若拆成多次 Playwright 异步调用，两次调用之间 rAF 可能多推进逻辑帧，导致测出的 tick 间隔偏大。
3. **键盘输入注入**：`debug` 接口没有专门的「按攻击」方法，用 `window.dispatchEvent(new KeyboardEvent('keydown', {code:'KeyJ'}))` 注入攻击（松开派 `keyup`；键位引文来自 `game/src/config.ts`：`attack: ['KeyJ', 'KeyZ']`），输入层会把按键边沿 latch 到下一次 `consumeFrame()`，`stepFrames(1)` 内部会调用 `stepOne` 消费这一帧输入。
4. **不要拿旧自测脚本的 PASS 代替本表判据**：`game/scripts/verify.mjs` 的注释原文写明「与运行时同源的 JSON 文件（测试侧直接读它作为期望值，不在脚本里另抄一份数值）」，但缺口参数放在测试文件自己的 `GAP_PARAMS` 常量里（引文：`slimeLungeTriggerPx: 48,` 等）。当增补改值后若测试脚本未同步，旧自测通过不能证明本表通过，#15 必须直接读 `getState()` 按本文档指标测。
5. **`swordWaveSpeedPx` 的前置核对**：第二份增补的设计值是 330 px/s，而本卡核查时 `game/src/game/tuning.ts` 源码里仍写着 `swordWaveSpeedPx: 360,`（任务 #12 接入工作与本卡并行）。#15 测这项之前先读 `getState().patternParams.swordWaveSpeedPx`：若为 360 则记录「程序未接入 330」，按本表「需调值（下调至 330）」记录并附上该加载值，不要误判成设计值本身错误。
6. **区间与三档互斥口径**：每条给三个区间——`basisRange`（设计依据范围，含推导过程）、`tuneRange`（允许调值区间，⊆ basisRange 且包含设计取值）、`passBand`（通过带，⊆ tuneRange 且包含设计取值）。判定三档互斥且穷尽：
   - **通过**：实测指标落入 `passBand` 且满足该条 `verdictPass` 的全部附带条件。
   - **需调值**：未通过，但不存在 `verdictRedesign` 列出的结构性失效，且把该键在 `tuneRange` 内调整（方向见 `tuneDirection`）可使之满足 `verdictPass`。
   - **需改设计**：触发 `verdictRedesign` 中任一条件——意味着只调这一个数已不能解决问题（例如参数联动结构、寻路/碰撞实现、动画素材差异本身不成立）。
7. **最小触碰原则**：所有无头测试通过 `debug.*` 摆放位置与清场，不修改 `game/` 任何文件；记录实测结果时把「实测值、单位、样本量、试次作废次数、程序加载参数值」一起写进 #15 报告。

## 2. 十二键总览索引

| 键名 | 设计取值 | 单位 | 通过带（含端点） | 允许调值区间（含端点） | 判定方式 |
| --- | --- | --- | --- | --- | --- |
| `slimeLungeTriggerPx` | 48 | px | [47.5, 48.5] | [40, 56] | auto_headless（纯无头自动判定） |
| `batSineAmplitudePx` | 12 | px | [10.5, 13.5] | [8, 14] | auto_headless（纯无头自动判定） |
| `batSineFreqHz` | 3 | Hz | [2.6, 3.4] | [2.2, 3.8] | auto_headless（纯无头自动判定） |
| `meleeWindupSec` | 0 | s | [0, 0] | [0, 0] | auto_headless（纯无头自动判定） |
| `meleeSlashEffectSec` | 0.12 | s | [0.12, 0.12] | [0.1, 0.14] | auto_headless（纯无头自动判定） |
| `knockbackDurationSec` | 0.12 | s | [0.1, 0.15] | [0.08, 0.2] | auto_headless（纯无头自动判定） |
| `meleeComboResetSec` | 1 | s | [0.9667, 1.0333] | [0.8, 1.2] | auto_headless（纯无头自动判定） |
| `projectileRadiusPx` | 3 | px | [2.75, 3.25] | [2, 4] | auto_headless（纯无头自动判定） |
| `swordWaveSpeedPx` | 330 | px/s | [324, 336] | [262, 359] | auto_headless（纯无头自动判定） |
| `heroIdleFrameSec` | 0.5 | s | [0.4833, 0.5167] | [0.45, 0.6] | auto_headless（纯无头自动判定） |
| `heroWalkFrameSec` | 0.12 | s | [0.115, 0.125] | [0.1, 0.13] | manual_playtest（需人工试玩/读录屏） |
| `enemyFrameSec` | 0.3 | s | [0.2833, 0.3167] | [0.25, 0.35] | manual_playtest（需人工试玩/读录屏） |

## 3. 逐键判据（12 条）

> 每条的机器可读判据放在紧随说明后的 ```json 块中，由只读脚本解析并与两份增补交叉核对；字段含义：`passBand` = 通过带、`tuneRange` = 允许调值区间、`basisRange` = 设计依据范围，`basisRangeNote` 解释后两者的推导依据（原文只给点值或占位的键已注明）。game/ 目录的文件一律按原文引文引用，不引用行号。

### 3.1 `slimeLungeTriggerPx`（史莱姆扑击前摇触发距离）

- **当前设计取值与单位**：`48 px`（tunability=T，provisional=false，来源 `docs/design/tuning-v0.1-addendum.json`）
- **设计依据（含引文）**：《core-loop-and-numbers.md》原文：「距玩家 `< 48 px` 进入 **0.40 s 前摇**」。48 px 是触发前摇的玩家中心距阈值（判定条件为严格小于，且要求视线可见、扑击冷却就绪），不是命中半径；命中另有 activeRangePx=14，叠加玩家半径 5 px 后命中中心距 ≤ 19 px（《game/README.md》§8.2 口径说明：「命中判定再叠加玩家半径 5 → 中心距 ≤ 19 px」）。程序引文（game/README.md §8.2 表格）：「史莱姆进入扑击前摇的触发距离」，当前程序值为 48 px。
- **依据范围与调值区间推导**：basisRange = `[40, 56] px`，tuneRange = `[40, 56] px`。原文只给点值 48 px；依据区间为推导区间，取点值的 ±1/6 取整（48×5/6=40 至 48×7/6=56）划为 [40, 56] px。下界 40 px 约为命中中心距 19 px 的 2.1 倍，不会把触发点压到命中圈里；上界 56 px 小于 4 格（64 px），不会变成跨半场突袭。
- **测量指标与单位**：临界触发中心距 d_crit（单位 px，取最后未触发距离与首次触发距离的中点）；判据单位 `px`
- **测量方法**：无头浏览器打开预览构建产物，进入一局后调 `__GAME__.debug.clearEnemies()` 清场，固定玩家在某开阔点（例如 y=100 水平走廊中部，先用探测确认该横向段无内墙）。对距离 d 的候选值做二分试探：每次试次重启清场并步进 45 tick 清掉残余状态，`teleportPlayer` 到史莱姆正左方距离 d px 处，调用 `stepFrames(1)`，读取 `getState().enemies` 中该史莱姆的 `state` 是否为 `'windup'`。在 [36, 60] px 区间二分至区间宽度 ≤ 0.125 px，记录最大触发距离与最小未触发距离，d_crit = (d_trig_min + d_notrig_max)/2。同时抽查 d=48 临界邻域确认原实现为严格 `<`（d=47.95 触发、d=48.05 不触发）。
- **判定线（通过带）**：[47.5, 48.5] px
  - 通过：d_crit ∈ [47.5, 48.5] px，且触发后进入 0.40 s（24 tick ± 1 tick）前摇、前摇期间史莱姆中心位移 < 0.01 px，视线被内墙挡住时不触发。
  - 需调值：未满足通过条件，但不属于下述需改设计情形，且实测 d_crit 落在 tuneRange [40, 56] px 内，或虽偏离但仍可通过把 meleeLunge 触发阈值调回 [47.5, 48.5] px 解决。典型如 d_crit 落在 (48.5, 56] px（偏早扑击）或 [40, 47.5) px（偏晚扑击）。
  - 需改设计：出现任一结构性失效：一、触发阈值调到 [40, 56] px 任一端点仍无法同时满足「玩家有走位反应窗口」与「扑击有威慑」；二、前摇时长或命中距离本身导致玩家在 0.40 s 前摇内无位移也 100% 被命中，或正常直线行走即可 100% 躲开（说明问题在 windupSec / lungeSpeedPx / lungeDurationSec 联动，而非触发距离）；三、隔墙也触发前摇（视线判断失效，属实现缺陷而非数值调校）。
- **调值方向与允许区间**：允许区间 `[40, 56] px`（须落在依据范围 `[40, 56]` 内）。下调：实测 d_crit 高于 48.5 px（史莱姆隔着过半条走廊就起跳、空扑频繁）时，向 [40, 56] 中下调，步长建议每次 2 px。上调：实测 d_crit 低于 47.5 px（玩家已贴到脸上史莱姆仍只追不扑、威胁不足）时，向 [40, 56] 中上调，步长建议每次 2 px。每次调整后重测 d_crit 直到进入 [47.5, 48.5] px。
- **能否自动判定**：`auto_headless`
  - 无头可做的步骤：重启并 clearEnemies，stepFrames(45)，确认目标史莱姆 cooldownTimer <= 0 且玩家 hurtInvulnTimer <= 0；按二分法设置 teleportPlayer 偏移 d，每次 stepFrames(1) 后读 getState().enemies 对应 id 的 state；区间宽 ≤ 0.125 px 时取中点得 d_crit，并与 passBand 比较。
  - 人工观察要求：自动判通过后即可记录本项结论；人工试玩时可顺带记录 F1 普通房中被史莱姆扑击命中的总次数与玩家剩余血量（供全局难度复盘，不改本项自动结论）。
- **证据状态**：设计推导判据，未经 #15 实机验证；本卡只给判据，不预设实测结果

```json
{
  "key": "slimeLungeTriggerPx",
  "plainName": "史莱姆扑击前摇触发距离",
  "sourceAddendum": "docs/design/tuning-v0.1-addendum.json",
  "value": 48,
  "unit": "px",
  "tunability": "T",
  "provisional": false,
  "basisSummary": "《core-loop-and-numbers.md》原文：「距玩家 `< 48 px` 进入 **0.40 s 前摇**」。48 px 是触发前摇的玩家中心距阈值（判定条件为严格小于，且要求视线可见、扑击冷却就绪），不是命中半径；命中另有 activeRangePx=14，叠加玩家半径 5 px 后命中中心距 ≤ 19 px（《game/README.md》§8.2 口径说明：「命中判定再叠加玩家半径 5 → 中心距 ≤ 19 px」）。程序引文（game/README.md §8.2 表格）：「史莱姆进入扑击前摇的触发距离」，当前程序值为 48 px。",
  "basisRefs": [
    {
      "file": "docs/design/core-loop-and-numbers.md",
      "quote": "距玩家 `< 48 px` 进入 **0.40 s 前摇**"
    },
    {
      "file": "game/README.md",
      "quote": "命中判定再叠加玩家半径 5 → 中心距 ≤ 19 px"
    },
    {
      "file": "game/README.md",
      "quote": "史莱姆进入扑击前摇的触发距离"
    }
  ],
  "basisRange": {
    "min": 40,
    "max": 56,
    "minInclusive": true,
    "maxInclusive": true
  },
  "basisRangeNote": "原文只给点值 48 px；依据区间为推导区间，取点值的 ±1/6 取整（48×5/6=40 至 48×7/6=56）划为 [40, 56] px。下界 40 px 约为命中中心距 19 px 的 2.1 倍，不会把触发点压到命中圈里；上界 56 px 小于 4 格（64 px），不会变成跨半场突袭。",
  "metricName": "临界触发中心距 d_crit（单位 px，取最后未触发距离与首次触发距离的中点）",
  "measureUnit": "px",
  "measureMethod": "无头浏览器打开预览构建产物，进入一局后调 `__GAME__.debug.clearEnemies()` 清场，固定玩家在某开阔点（例如 y=100 水平走廊中部，先用探测确认该横向段无内墙）。对距离 d 的候选值做二分试探：每次试次重启清场并步进 45 tick 清掉残余状态，`teleportPlayer` 到史莱姆正左方距离 d px 处，调用 `stepFrames(1)`，读取 `getState().enemies` 中该史莱姆的 `state` 是否为 `'windup'`。在 [36, 60] px 区间二分至区间宽度 ≤ 0.125 px，记录最大触发距离与最小未触发距离，d_crit = (d_trig_min + d_notrig_max)/2。同时抽查 d=48 临界邻域确认原实现为严格 `<`（d=47.95 触发、d=48.05 不触发）。",
  "passBand": {
    "min": 47.5,
    "max": 48.5,
    "minInclusive": true,
    "maxInclusive": true
  },
  "verdictPass": "d_crit ∈ [47.5, 48.5] px，且触发后进入 0.40 s（24 tick ± 1 tick）前摇、前摇期间史莱姆中心位移 < 0.01 px，视线被内墙挡住时不触发。",
  "verdictTune": "未满足通过条件，但不属于下述需改设计情形，且实测 d_crit 落在 tuneRange [40, 56] px 内，或虽偏离但仍可通过把 meleeLunge 触发阈值调回 [47.5, 48.5] px 解决。典型如 d_crit 落在 (48.5, 56] px（偏早扑击）或 [40, 47.5) px（偏晚扑击）。",
  "verdictRedesign": "出现任一结构性失效：一、触发阈值调到 [40, 56] px 任一端点仍无法同时满足「玩家有走位反应窗口」与「扑击有威慑」；二、前摇时长或命中距离本身导致玩家在 0.40 s 前摇内无位移也 100% 被命中，或正常直线行走即可 100% 躲开（说明问题在 windupSec / lungeSpeedPx / lungeDurationSec 联动，而非触发距离）；三、隔墙也触发前摇（视线判断失效，属实现缺陷而非数值调校）。",
  "tuneDirection": "下调：实测 d_crit 高于 48.5 px（史莱姆隔着过半条走廊就起跳、空扑频繁）时，向 [40, 56] 中下调，步长建议每次 2 px。上调：实测 d_crit 低于 47.5 px（玩家已贴到脸上史莱姆仍只追不扑、威胁不足）时，向 [40, 56] 中上调，步长建议每次 2 px。每次调整后重测 d_crit 直到进入 [47.5, 48.5] px。",
  "tuneRange": {
    "min": 40,
    "max": 56,
    "minInclusive": true,
    "maxInclusive": true
  },
  "automation": {
    "level": "auto_headless",
    "headlessSteps": [
      "重启并 clearEnemies，stepFrames(45)，确认目标史莱姆 cooldownTimer <= 0 且玩家 hurtInvulnTimer <= 0",
      "按二分法设置 teleportPlayer 偏移 d，每次 stepFrames(1) 后读 getState().enemies 对应 id 的 state",
      "区间宽 ≤ 0.125 px 时取中点得 d_crit，并与 passBand 比较"
    ],
    "manualObservation": "自动判通过后即可记录本项结论；人工试玩时可顺带记录 F1 普通房中被史莱姆扑击命中的总次数与玩家剩余血量（供全局难度复盘，不改本项自动结论）。"
  },
  "evidenceStatus": "设计推导判据，未经 #15 实机验证；本卡只给判据，不预设实测结果"
}
```

### 3.2 `batSineAmplitudePx`（蝙蝠追击正弦摆动振幅）

- **当前设计取值与单位**：`12 px`（tunability=t，provisional=false，来源 `docs/design/tuning-v0.1-addendum.json`）
- **设计依据（含引文）**：《core-loop-and-numbers.md》原文：「带正弦左右摆动向玩家靠近（振幅 12 px、频率 3 Hz）」。程序引文（game/README.md §8.2）：「蝙蝠追击正弦摆动振幅」。实现引文（game/src/game/scene.ts）：「const targetSine = Math.sin(e.sinePhase * Math.PI * 2 * PATTERN_PARAMS.batSineFreqHz) * PATTERN_PARAMS.batSineAmplitudePx;」，即沿追击方向法向叠加正弦偏移。既有自动化容差引文（game/scripts/verify.mjs）：「near(amplitude, GAP_PARAMS.batSineAmplitudePx, 1.5)」。注意 verify.mjs 中期望值取自测试侧 GAP_PARAMS 常量而非本增补，故本卡给定独立测量口径与通过带。
- **依据范围与调值区间推导**：basisRange = `[8, 14] px`，tuneRange = `[8, 14] px`。原文给点值 12 px。推导区间 [8, 14] px 依据：下界 8 px = 2 倍蝙蝠碰撞半径（4 px），低于此值轨迹偏移不足两个身位宽度、正弦机动不可辨认；上界 14 px 小于门洞半宽 16 px（门洞宽 32 px）并留 2 px 余量，避免蝙蝠追入门洞走廊时因横向摆动撞门框卡住。
- **测量指标与单位**：追击段横向偏移半峰峰值振幅 A_meas（单位 px）；判据单位 `px`
- **测量方法**：无头模式 `restart(); clearEnemies(); stepFrames(45)`，玩家传送并静止于 (132, 100)，在 (248, 100) 生成一只蝙蝠（初始间距 116 px，保证有足够追击段覆盖 ≥ 2.5 个摆动周期）。在单个 page.evaluate 同步回调内每次 `stepFrames(1)` 后采样该蝙蝠 `x, y, state` 与玩家 `y`，直至首次进入 `'windup'` 停止采样（只取 state 全为 `'chase'` 的前 w 个点，避免前摇停止更新横向偏移污染样本）。取横向偏移序列 lat_i = e.y_i − p.y（若追击主方向非水平，改用垂直于初始追击方向的单位法向量投影）。对 lat 序列做一次最小二乘直线去趋势（消除追击中线漂移），再取 A_meas = (max(lat_detrended) − min(lat_detrended)) / 2。
- **判定线（通过带）**：[10.5, 13.5] px
  - 通过：A_meas ∈ [10.5, 13.5] px（目标 12 px ± 1.5 px，与既有无头判定的 1.5 px 容差口径一致），且追击段有效长度 ≥ 40 tick（约 2 个周期以上）。
  - 需调值：未满足 A_meas 通过带，但 A_meas 仍在 tuneRange [8, 14] px 内（例如落在 [8, 10.5) 或 (13.5, 14] px），或实测偏移完全为 0 / 非周期抖动但调回 tuneRange 内即可恢复，且未出现需改设计中的卡墙或合成超速。
  - 需改设计：出现任一结构性失效：一、A_meas 偏离超过 tuneRange（如摆幅 > 14 px 且已明显越出走廊），或 A_meas 在 [8, 14] 内任意取值时蝙蝠仍无法进入咬击前摇（追击耗时 > 4 s 或永远咬不到静止玩家）；二、在门洞或内墙边，蝙蝠因横向摆动连续 ≥ 2 s 卡在同一坐标附近抖动（水平位移 < 2 px/0.5 s，属避障/寻路结构问题）；三、与 batSineFreqHz 的当前组合使合成单步位移 ≥ 6 px。
- **调值方向与允许区间**：允许区间 `[8, 14] px`（须落在依据范围 `[8, 14]` 内）。下调：A_meas > 13.5 px（轨迹偏移过大、在狭窄走廊擦墙，或玩家极难预判落点）时，向 tuneRange [8, 14] px 内下调，步长每次 1 px，下调后与频率联合核对合成单步位移。上调：A_meas < 10.5 px（蝙蝠近乎直线飞来、横移机动形同虚设）时，向 tuneRange 内上调，步长每次 1 px；若上调超过 13.5 px 仍因采样去趋势偏低，按需改设计排查实现链路而非继续加大数值。
- **能否自动判定**：`auto_headless`
  - 无头可做的步骤：在单个 page.evaluate 同步块内 spawnEnemy('bat', 248, 100) 并循环 stepFrames(1) 采样至 state 变为 windup；截取 chase 段计算 lat = e.y - p.y，做线性去趋势后取 (max-min)/2；确认追击采样点数 ≥ 40 后与 passBand [10.5, 13.5] 比较。
  - 人工观察要求：本项数值由无头判定；人工试玩时额外观察（非阻塞本项自动结论）：玩家不移动站桩被咬中时，是否因蝙蝠横向摆动出现「擦身未中」的合理脱靶，若所有试次都 100% 咬中站桩玩家，记录到试玩报告的观察备注。
- **证据状态**：设计推导判据，未经 #15 实机验证；本卡只给判据，不预设实测结果

```json
{
  "key": "batSineAmplitudePx",
  "plainName": "蝙蝠追击正弦摆动振幅",
  "sourceAddendum": "docs/design/tuning-v0.1-addendum.json",
  "value": 12,
  "unit": "px",
  "tunability": "t",
  "provisional": false,
  "basisSummary": "《core-loop-and-numbers.md》原文：「带正弦左右摆动向玩家靠近（振幅 12 px、频率 3 Hz）」。程序引文（game/README.md §8.2）：「蝙蝠追击正弦摆动振幅」。实现引文（game/src/game/scene.ts）：「const targetSine = Math.sin(e.sinePhase * Math.PI * 2 * PATTERN_PARAMS.batSineFreqHz) * PATTERN_PARAMS.batSineAmplitudePx;」，即沿追击方向法向叠加正弦偏移。既有自动化容差引文（game/scripts/verify.mjs）：「near(amplitude, GAP_PARAMS.batSineAmplitudePx, 1.5)」。注意 verify.mjs 中期望值取自测试侧 GAP_PARAMS 常量而非本增补，故本卡给定独立测量口径与通过带。",
  "basisRefs": [
    {
      "file": "docs/design/core-loop-and-numbers.md",
      "quote": "带正弦左右摆动向玩家靠近（振幅 12 px、频率 3 Hz）"
    },
    {
      "file": "game/README.md",
      "quote": "蝙蝠追击正弦摆动振幅"
    },
    {
      "file": "game/src/game/scene.ts",
      "quote": "const targetSine = Math.sin(e.sinePhase * Math.PI * 2 * PATTERN_PARAMS.batSineFreqHz) * PATTERN_PARAMS.batSineAmplitudePx;"
    },
    {
      "file": "game/scripts/verify.mjs",
      "quote": "near(amplitude, GAP_PARAMS.batSineAmplitudePx, 1.5)"
    }
  ],
  "basisRange": {
    "min": 8,
    "max": 14,
    "minInclusive": true,
    "maxInclusive": true
  },
  "basisRangeNote": "原文给点值 12 px。推导区间 [8, 14] px 依据：下界 8 px = 2 倍蝙蝠碰撞半径（4 px），低于此值轨迹偏移不足两个身位宽度、正弦机动不可辨认；上界 14 px 小于门洞半宽 16 px（门洞宽 32 px）并留 2 px 余量，避免蝙蝠追入门洞走廊时因横向摆动撞门框卡住。",
  "metricName": "追击段横向偏移半峰峰值振幅 A_meas（单位 px）",
  "measureUnit": "px",
  "measureMethod": "无头模式 `restart(); clearEnemies(); stepFrames(45)`，玩家传送并静止于 (132, 100)，在 (248, 100) 生成一只蝙蝠（初始间距 116 px，保证有足够追击段覆盖 ≥ 2.5 个摆动周期）。在单个 page.evaluate 同步回调内每次 `stepFrames(1)` 后采样该蝙蝠 `x, y, state` 与玩家 `y`，直至首次进入 `'windup'` 停止采样（只取 state 全为 `'chase'` 的前 w 个点，避免前摇停止更新横向偏移污染样本）。取横向偏移序列 lat_i = e.y_i − p.y（若追击主方向非水平，改用垂直于初始追击方向的单位法向量投影）。对 lat 序列做一次最小二乘直线去趋势（消除追击中线漂移），再取 A_meas = (max(lat_detrended) − min(lat_detrended)) / 2。",
  "passBand": {
    "min": 10.5,
    "max": 13.5,
    "minInclusive": true,
    "maxInclusive": true
  },
  "verdictPass": "A_meas ∈ [10.5, 13.5] px（目标 12 px ± 1.5 px，与既有无头判定的 1.5 px 容差口径一致），且追击段有效长度 ≥ 40 tick（约 2 个周期以上）。",
  "verdictTune": "未满足 A_meas 通过带，但 A_meas 仍在 tuneRange [8, 14] px 内（例如落在 [8, 10.5) 或 (13.5, 14] px），或实测偏移完全为 0 / 非周期抖动但调回 tuneRange 内即可恢复，且未出现需改设计中的卡墙或合成超速。",
  "verdictRedesign": "出现任一结构性失效：一、A_meas 偏离超过 tuneRange（如摆幅 > 14 px 且已明显越出走廊），或 A_meas 在 [8, 14] 内任意取值时蝙蝠仍无法进入咬击前摇（追击耗时 > 4 s 或永远咬不到静止玩家）；二、在门洞或内墙边，蝙蝠因横向摆动连续 ≥ 2 s 卡在同一坐标附近抖动（水平位移 < 2 px/0.5 s，属避障/寻路结构问题）；三、与 batSineFreqHz 的当前组合使合成单步位移 ≥ 6 px。",
  "tuneDirection": "下调：A_meas > 13.5 px（轨迹偏移过大、在狭窄走廊擦墙，或玩家极难预判落点）时，向 tuneRange [8, 14] px 内下调，步长每次 1 px，下调后与频率联合核对合成单步位移。上调：A_meas < 10.5 px（蝙蝠近乎直线飞来、横移机动形同虚设）时，向 tuneRange 内上调，步长每次 1 px；若上调超过 13.5 px 仍因采样去趋势偏低，按需改设计排查实现链路而非继续加大数值。",
  "tuneRange": {
    "min": 8,
    "max": 14,
    "minInclusive": true,
    "maxInclusive": true
  },
  "automation": {
    "level": "auto_headless",
    "headlessSteps": [
      "在单个 page.evaluate 同步块内 spawnEnemy('bat', 248, 100) 并循环 stepFrames(1) 采样至 state 变为 windup",
      "截取 chase 段计算 lat = e.y - p.y，做线性去趋势后取 (max-min)/2",
      "确认追击采样点数 ≥ 40 后与 passBand [10.5, 13.5] 比较"
    ],
    "manualObservation": "本项数值由无头判定；人工试玩时额外观察（非阻塞本项自动结论）：玩家不移动站桩被咬中时，是否因蝙蝠横向摆动出现「擦身未中」的合理脱靶，若所有试次都 100% 咬中站桩玩家，记录到试玩报告的观察备注。"
  },
  "evidenceStatus": "设计推导判据，未经 #15 实机验证；本卡只给判据，不预设实测结果"
}
```

### 3.3 `batSineFreqHz`（蝙蝠追击正弦摆动频率）

- **当前设计取值与单位**：`3 Hz`（tunability=t，provisional=false，来源 `docs/design/tuning-v0.1-addendum.json`）
- **设计依据（含引文）**：《core-loop-and-numbers.md》原文：「带正弦左右摆动向玩家靠近（振幅 12 px、频率 3 Hz）」。程序引文（game/README.md §8.2）：「蝙蝠追击正弦摆动频率」。实现引文（game/src/game/scene.ts）：「e.sinePhase += dt;」（sinePhase 以秒为单位累加，再乘 2π×batSineFreqHz）。既有自动化容差引文（game/scripts/verify.mjs）：「near(freqHz, GAP_PARAMS.batSineFreqHz, 0.4)」，并采用过零间隔估计频率。
- **依据范围与调值区间推导**：basisRange = `[2, 4] Hz`，tuneRange = `[2.2, 3.8] Hz`。原文给点值 3 Hz。推导区间 [2.0, 4.0] Hz 依据：下界 2 Hz 对应单周期 0.5 s，慢于 0.3 s 前摇太多会显得只是斜线漂移；上界 4 Hz 对应单周期 0.25 s = 15 tick（每半周期 7.5 tick，高于奈奎斯特采样下限），且当振幅取调值上限 14 px 时峰值横向速度 2π×4×14 ≈ 352 px/s（在 tuneRange 频率上界 3.8 Hz 处降至约 334 px/s，与追击速度合成后单步位移约 5.75 px，仍 < 6 px 硬约束）。
- **测量指标与单位**：去趋势横向偏移的过零中位间隔推算频率 f_meas（单位 Hz）；判据单位 `Hz`
- **测量方法**：复用 batSineAmplitudePx 的同一组 chase 段采样（蝙蝠在 (248,100)、玩家在 (132,100)、逐 tick 采样至首次 windup，取 chase 段）。对 lat_i 去线性趋势得到 d_i；对相邻符号异号（d_i × d_{i+1} < 0）的点做线性插值求过零时刻 t_cross = i + d_i/(d_i − d_{i+1})（单位 tick）；取相邻过零间隔的中位数 median_gap_ticks（半周期），f_meas = 1 / (2 × median_gap_ticks × dt)。要求 chase 段内过零点数 ≥ 4（即至少约 2 个完整周期）且使用的中位间隔至少基于 3 个间隔样本。
- **判定线（通过带）**：[2.6, 3.4] Hz
  - 通过：f_meas ∈ [2.6, 3.4] Hz（目标 3 Hz ± 0.4 Hz，与既有无头 0.4 Hz 容差口径一致），有效过零点数 ≥ 4，且与当前振幅组合的单步合成位移 < 6 px。
  - 需调值：f_meas 未落在 [2.6, 3.4] Hz 内，但落在 tuneRange [2.2, 3.8] Hz 内（偏慢 [2.2, 2.6) 或偏快 (3.4, 3.8]），或程序实际频率与设计不符但改回 tuneRange 内即可恢复，且未触发需改设计的周期/位移上限。
  - 需改设计：出现任一结构性失效：一、把频率调到 tuneRange [2.2, 3.8] Hz 两端仍无法让过零间隔稳定（间隔标准差/中位数 > 0.4，轨迹被碰撞或寻路覆盖成非正弦）；二、为了规避卡墙必须把频率压到 < 2 Hz 才有可读轨迹（说明撞击或追踪权重压制了摆动，需改运动混合方式）；三、在频率 ≤ 4 Hz 与振幅 ≤ 14 px 的合法组合下合成单步位移仍 ≥ 6 px 造成穿墙或穿透命中。
- **调值方向与允许区间**：允许区间 `[2.2, 3.8] Hz`（须落在依据范围 `[2, 4]` 内）。下调：f_meas > 3.4 Hz（扇翅机动过碎、残影化，或玩家难以读出摆动方向）时，向 tuneRange [2.2, 3.8] Hz 内下调，步长每次 0.2 Hz，下调可降低峰值横向速度。上调：f_meas < 2.6 Hz（横向摆动太慢、追击看起来像斜线直走）时，向 tuneRange 内上调，步长每次 0.2 Hz；上调时若同时上调振幅，须保持 2π×f×A ≤ 349 px/s 以维持单步合成位移 < 6 px。
- **能否自动判定**：`auto_headless`
  - 无头可做的步骤：与 batSineAmplitudePx 同步采集 chase 段轨迹（≥ 40 tick，过零点 ≥ 4 个）；对 lat 去趋势后线性插值求过零 tick 时刻，取相邻间隔中位数；以 f_meas = 1/(2*median_gap*dt) 计算并与 [2.6, 3.4] Hz 比较。
  - 人工观察要求：本项数值由无头判定；人工试玩时可在 60 fps 录屏里抽看一段 1 秒追击（应看到约 3 次完整的左右往复，即约 3 个左偏峰和 3 个右偏峰），用于交叉确认无头插值算法没有把抖动误算成高频。
- **证据状态**：设计推导判据，未经 #15 实机验证；本卡只给判据，不预设实测结果

```json
{
  "key": "batSineFreqHz",
  "plainName": "蝙蝠追击正弦摆动频率",
  "sourceAddendum": "docs/design/tuning-v0.1-addendum.json",
  "value": 3,
  "unit": "Hz",
  "tunability": "t",
  "provisional": false,
  "basisSummary": "《core-loop-and-numbers.md》原文：「带正弦左右摆动向玩家靠近（振幅 12 px、频率 3 Hz）」。程序引文（game/README.md §8.2）：「蝙蝠追击正弦摆动频率」。实现引文（game/src/game/scene.ts）：「e.sinePhase += dt;」（sinePhase 以秒为单位累加，再乘 2π×batSineFreqHz）。既有自动化容差引文（game/scripts/verify.mjs）：「near(freqHz, GAP_PARAMS.batSineFreqHz, 0.4)」，并采用过零间隔估计频率。",
  "basisRefs": [
    {
      "file": "docs/design/core-loop-and-numbers.md",
      "quote": "带正弦左右摆动向玩家靠近（振幅 12 px、频率 3 Hz）"
    },
    {
      "file": "game/README.md",
      "quote": "蝙蝠追击正弦摆动频率"
    },
    {
      "file": "game/src/game/scene.ts",
      "quote": "e.sinePhase += dt;"
    },
    {
      "file": "game/scripts/verify.mjs",
      "quote": "near(freqHz, GAP_PARAMS.batSineFreqHz, 0.4)"
    }
  ],
  "basisRange": {
    "min": 2.0,
    "max": 4.0,
    "minInclusive": true,
    "maxInclusive": true
  },
  "basisRangeNote": "原文给点值 3 Hz。推导区间 [2.0, 4.0] Hz 依据：下界 2 Hz 对应单周期 0.5 s，慢于 0.3 s 前摇太多会显得只是斜线漂移；上界 4 Hz 对应单周期 0.25 s = 15 tick（每半周期 7.5 tick，高于奈奎斯特采样下限），且当振幅取调值上限 14 px 时峰值横向速度 2π×4×14 ≈ 352 px/s（在 tuneRange 频率上界 3.8 Hz 处降至约 334 px/s，与追击速度合成后单步位移约 5.75 px，仍 < 6 px 硬约束）。",
  "metricName": "去趋势横向偏移的过零中位间隔推算频率 f_meas（单位 Hz）",
  "measureUnit": "Hz",
  "measureMethod": "复用 batSineAmplitudePx 的同一组 chase 段采样（蝙蝠在 (248,100)、玩家在 (132,100)、逐 tick 采样至首次 windup，取 chase 段）。对 lat_i 去线性趋势得到 d_i；对相邻符号异号（d_i × d_{i+1} < 0）的点做线性插值求过零时刻 t_cross = i + d_i/(d_i − d_{i+1})（单位 tick）；取相邻过零间隔的中位数 median_gap_ticks（半周期），f_meas = 1 / (2 × median_gap_ticks × dt)。要求 chase 段内过零点数 ≥ 4（即至少约 2 个完整周期）且使用的中位间隔至少基于 3 个间隔样本。",
  "passBand": {
    "min": 2.6,
    "max": 3.4,
    "minInclusive": true,
    "maxInclusive": true
  },
  "verdictPass": "f_meas ∈ [2.6, 3.4] Hz（目标 3 Hz ± 0.4 Hz，与既有无头 0.4 Hz 容差口径一致），有效过零点数 ≥ 4，且与当前振幅组合的单步合成位移 < 6 px。",
  "verdictTune": "f_meas 未落在 [2.6, 3.4] Hz 内，但落在 tuneRange [2.2, 3.8] Hz 内（偏慢 [2.2, 2.6) 或偏快 (3.4, 3.8]），或程序实际频率与设计不符但改回 tuneRange 内即可恢复，且未触发需改设计的周期/位移上限。",
  "verdictRedesign": "出现任一结构性失效：一、把频率调到 tuneRange [2.2, 3.8] Hz 两端仍无法让过零间隔稳定（间隔标准差/中位数 > 0.4，轨迹被碰撞或寻路覆盖成非正弦）；二、为了规避卡墙必须把频率压到 < 2 Hz 才有可读轨迹（说明撞击或追踪权重压制了摆动，需改运动混合方式）；三、在频率 ≤ 4 Hz 与振幅 ≤ 14 px 的合法组合下合成单步位移仍 ≥ 6 px 造成穿墙或穿透命中。",
  "tuneDirection": "下调：f_meas > 3.4 Hz（扇翅机动过碎、残影化，或玩家难以读出摆动方向）时，向 tuneRange [2.2, 3.8] Hz 内下调，步长每次 0.2 Hz，下调可降低峰值横向速度。上调：f_meas < 2.6 Hz（横向摆动太慢、追击看起来像斜线直走）时，向 tuneRange 内上调，步长每次 0.2 Hz；上调时若同时上调振幅，须保持 2π×f×A ≤ 349 px/s 以维持单步合成位移 < 6 px。",
  "tuneRange": {
    "min": 2.2,
    "max": 3.8,
    "minInclusive": true,
    "maxInclusive": true
  },
  "automation": {
    "level": "auto_headless",
    "headlessSteps": [
      "与 batSineAmplitudePx 同步采集 chase 段轨迹（≥ 40 tick，过零点 ≥ 4 个）",
      "对 lat 去趋势后线性插值求过零 tick 时刻，取相邻间隔中位数",
      "以 f_meas = 1/(2*median_gap*dt) 计算并与 [2.6, 3.4] Hz 比较"
    ],
    "manualObservation": "本项数值由无头判定；人工试玩时可在 60 fps 录屏里抽看一段 1 秒追击（应看到约 3 次完整的左右往复，即约 3 个左偏峰和 3 个右偏峰），用于交叉确认无头插值算法没有把抖动误算成高频。"
  },
  "evidenceStatus": "设计推导判据，未经 #15 实机验证；本卡只给判据，不预设实测结果"
}
```

### 3.4 `meleeWindupSec`（近战攻击前摇时长）

- **当前设计取值与单位**：`0 s`（tunability=T，provisional=false，来源 `docs/design/tuning-v0.1-addendum.json`）
- **设计依据（含引文）**：《core-loop-and-numbers.md》原文：「玩家攻击**按下瞬间立即出判定**（无前摇，保证跟手）」。程序引文（game/README.md §8.2 表格）：「近战前摇，0 表示按下即判定」。实现引文（game/src/game/scene.ts）：「this.performMeleeHit(comboMult);」在 startMeleeSwing 中直接调用，同时「p.attackWindupTimer = PATTERN_PARAMS.meleeWindupSec;」。关键事实：当前实现里伤害判定在按下当 tick 立即执行，meleeWindupSec 只写入 attackWindupTimer 与 attackPhase，并不延后 performMeleeHit；且 updatePlayer 后段会把 attackPhase 覆写为 recovery/idle。因此测量必须同时看「实际掉血 tick」与「attackWindupTimer 读数」，不能只看 attackPhase。
- **依据范围与调值区间推导**：basisRange = `[0, 0.0167] s`，tuneRange = `[0, 0] s`。原文明确「无前摇」，即语义点值为 0 s。考虑到 60 Hz 固定时间步（dt = 1/60 s ≈ 0.016667 s）下小于 1 tick 的时间差在帧离散上不可区分，设计依据区间放宽到 0–1 tick，即 [0, 1/60] s；允许调值区间收紧为 [0, 0] s（只能保持无前摇），任何非 0 前摇都属于改设计而非调参。
- **测量指标与单位**：按下沿被消费到首次近战伤害落地的延迟时长 t_delay = d_ticks × dt（单位 s）；判据单位 `s`
- **测量方法**：无头模式清场后，把玩家传送到开阔点，先通过 `window.dispatchEvent(new KeyboardEvent('keydown', {code:'KeyD'}))` 并按 `keyup` 配合 `stepFrames(1)` 令 facingX≈1，随后用 `teleportPlayer` 固定玩家位置，在 `p.x + 30, p.y` 处生成一只满血史莱姆（长剑 rangePx 46、扇形 100°，正前方 30 px 在判定内），`stepFrames(1)` 消除生成帧抖动并记录 `hp0 = enemy.hp`。在单个 page.evaluate 同步块内：派发 `KeyJ` keydown，执行第 1 次 `stepFrames(1)` 后立即派发 `keyup`，记录 `hp1 = enemy.hp` 与 `player.attackWindupTimer`；若 `hp1 == hp0`（当 tick 未掉血），继续每次 `stepFrames(1)` 直到 `enemy.hp` 下降或满 10 tick 仍未掉血，记首次掉血发生在按下后的第 d_ticks 次 stepFrames（第 1 次即掉血则 d_ticks = 0）。t_delay = d_ticks × (1/60)。重复 5 次（每次重启重置攻击冷却与位置）取最大值作为判定值。
- **判定线（通过带）**：[0, 0] s
  - 通过：5 次试次的 d_ticks 全部为 0（t_delay = 0 s，即按下沿被消费的同一个 tick 内 enemy.hp 已下降、stats.hitsLanded 增加），且该 tick 末 `player.attackWindupTimer` ≤ 1e-9 s。
  - 需调值：d_ticks 仍为 0（伤害确实当帧落下），但第 1 次 stepFrames 后 `player.attackWindupTimer` > 1e-9 s（计时器被赋了非零前摇值而伤害未延迟），此时把 meleeWindupSec 调回 0（唯一允许值）即可消除残留计时器。
  - 需改设计：d_ticks ≥ 1（t_delay ≥ 1/60 s，按下后要等后续帧才出伤害）即判需改设计：这直接违背《core-loop-and-numbers.md》「按下瞬间立即出判定」条款；即使把 meleeWindupSec 调到 0 仍 d_ticks ≥ 1，说明延迟来自输入消费、冷却判断或伤害结算链路（如 attackCooldown 残留、按键 latch 未在同一步消费），需排查逻辑实现而非调数值。
- **调值方向与允许区间**：允许区间 `[0, 0] s`（须落在依据范围 `[0, 0.0167]` 内）。下调（也是本键唯一合法的调值方向）：若配置或计时器非零，将 meleeWindupSec 直接下调至 0。说明：本键不允许向上调（上调至 > 0 即偏离「无前摇」设计依据，属于改设计）；若有人提议改为带前摇近战，须另开设计变更重审 §6.2 与玩家操作契约，不在本判据调参范围内。
- **能否自动判定**：`auto_headless`
  - 无头可做的步骤：KeyD 1 tick 设朝向，spawnEnemy 在玩家正前方 30 px，记录 hp0；单个 evaluate 内派发 KeyJ keydown 后 stepFrames(1)，读 enemy.hp 与 player.attackWindupTimer，随后 keyup；若当 tick 未掉血继续 stepFrames 至掉血或 10 tick 上限，重复 5 次取 max(d_ticks)。
  - 人工观察要求：自动判定伤害延迟为 0 tick 即可；人工试玩可额外观察桌面鼠标/键盘与手机触控按钮在持续按住攻击时的出手反馈是否与按键动作同步，若出现「按了没反应」，记录发生时玩家是否处于冲刺或攻击冷却中（用于区分输入链路问题与 windup 参数）。
- **证据状态**：设计推导判据，未经 #15 实机验证；本卡只给判据，不预设实测结果

```json
{
  "key": "meleeWindupSec",
  "plainName": "近战攻击前摇时长",
  "sourceAddendum": "docs/design/tuning-v0.1-addendum.json",
  "value": 0,
  "unit": "s",
  "tunability": "T",
  "provisional": false,
  "basisSummary": "《core-loop-and-numbers.md》原文：「玩家攻击**按下瞬间立即出判定**（无前摇，保证跟手）」。程序引文（game/README.md §8.2 表格）：「近战前摇，0 表示按下即判定」。实现引文（game/src/game/scene.ts）：「this.performMeleeHit(comboMult);」在 startMeleeSwing 中直接调用，同时「p.attackWindupTimer = PATTERN_PARAMS.meleeWindupSec;」。关键事实：当前实现里伤害判定在按下当 tick 立即执行，meleeWindupSec 只写入 attackWindupTimer 与 attackPhase，并不延后 performMeleeHit；且 updatePlayer 后段会把 attackPhase 覆写为 recovery/idle。因此测量必须同时看「实际掉血 tick」与「attackWindupTimer 读数」，不能只看 attackPhase。",
  "basisRefs": [
    {
      "file": "docs/design/core-loop-and-numbers.md",
      "quote": "玩家攻击**按下瞬间立即出判定**（无前摇，保证跟手）"
    },
    {
      "file": "game/README.md",
      "quote": "近战前摇，0 表示按下即判定"
    },
    {
      "file": "game/src/game/scene.ts",
      "quote": "this.performMeleeHit(comboMult);"
    },
    {
      "file": "game/src/game/scene.ts",
      "quote": "p.attackWindupTimer = PATTERN_PARAMS.meleeWindupSec;"
    }
  ],
  "basisRange": {
    "min": 0,
    "max": 0.016666666666666666,
    "minInclusive": true,
    "maxInclusive": true
  },
  "basisRangeNote": "原文明确「无前摇」，即语义点值为 0 s。考虑到 60 Hz 固定时间步（dt = 1/60 s ≈ 0.016667 s）下小于 1 tick 的时间差在帧离散上不可区分，设计依据区间放宽到 0–1 tick，即 [0, 1/60] s；允许调值区间收紧为 [0, 0] s（只能保持无前摇），任何非 0 前摇都属于改设计而非调参。",
  "metricName": "按下沿被消费到首次近战伤害落地的延迟时长 t_delay = d_ticks × dt（单位 s）",
  "measureUnit": "s",
  "measureMethod": "无头模式清场后，把玩家传送到开阔点，先通过 `window.dispatchEvent(new KeyboardEvent('keydown', {code:'KeyD'}))` 并按 `keyup` 配合 `stepFrames(1)` 令 facingX≈1，随后用 `teleportPlayer` 固定玩家位置，在 `p.x + 30, p.y` 处生成一只满血史莱姆（长剑 rangePx 46、扇形 100°，正前方 30 px 在判定内），`stepFrames(1)` 消除生成帧抖动并记录 `hp0 = enemy.hp`。在单个 page.evaluate 同步块内：派发 `KeyJ` keydown，执行第 1 次 `stepFrames(1)` 后立即派发 `keyup`，记录 `hp1 = enemy.hp` 与 `player.attackWindupTimer`；若 `hp1 == hp0`（当 tick 未掉血），继续每次 `stepFrames(1)` 直到 `enemy.hp` 下降或满 10 tick 仍未掉血，记首次掉血发生在按下后的第 d_ticks 次 stepFrames（第 1 次即掉血则 d_ticks = 0）。t_delay = d_ticks × (1/60)。重复 5 次（每次重启重置攻击冷却与位置）取最大值作为判定值。",
  "passBand": {
    "min": 0,
    "max": 0,
    "minInclusive": true,
    "maxInclusive": true
  },
  "verdictPass": "5 次试次的 d_ticks 全部为 0（t_delay = 0 s，即按下沿被消费的同一个 tick 内 enemy.hp 已下降、stats.hitsLanded 增加），且该 tick 末 `player.attackWindupTimer` ≤ 1e-9 s。",
  "verdictTune": "d_ticks 仍为 0（伤害确实当帧落下），但第 1 次 stepFrames 后 `player.attackWindupTimer` > 1e-9 s（计时器被赋了非零前摇值而伤害未延迟），此时把 meleeWindupSec 调回 0（唯一允许值）即可消除残留计时器。",
  "verdictRedesign": "d_ticks ≥ 1（t_delay ≥ 1/60 s，按下后要等后续帧才出伤害）即判需改设计：这直接违背《core-loop-and-numbers.md》「按下瞬间立即出判定」条款；即使把 meleeWindupSec 调到 0 仍 d_ticks ≥ 1，说明延迟来自输入消费、冷却判断或伤害结算链路（如 attackCooldown 残留、按键 latch 未在同一步消费），需排查逻辑实现而非调数值。",
  "tuneDirection": "下调（也是本键唯一合法的调值方向）：若配置或计时器非零，将 meleeWindupSec 直接下调至 0。说明：本键不允许向上调（上调至 > 0 即偏离「无前摇」设计依据，属于改设计）；若有人提议改为带前摇近战，须另开设计变更重审 §6.2 与玩家操作契约，不在本判据调参范围内。",
  "tuneRange": {
    "min": 0,
    "max": 0,
    "minInclusive": true,
    "maxInclusive": true
  },
  "automation": {
    "level": "auto_headless",
    "headlessSteps": [
      "KeyD 1 tick 设朝向，spawnEnemy 在玩家正前方 30 px，记录 hp0",
      "单个 evaluate 内派发 KeyJ keydown 后 stepFrames(1)，读 enemy.hp 与 player.attackWindupTimer，随后 keyup",
      "若当 tick 未掉血继续 stepFrames 至掉血或 10 tick 上限，重复 5 次取 max(d_ticks)"
    ],
    "manualObservation": "自动判定伤害延迟为 0 tick 即可；人工试玩可额外观察桌面鼠标/键盘与手机触控按钮在持续按住攻击时的出手反馈是否与按键动作同步，若出现「按了没反应」，记录发生时玩家是否处于冲刺或攻击冷却中（用于区分输入链路问题与 windup 参数）。"
  },
  "evidenceStatus": "设计推导判据，未经 #15 实机验证；本卡只给判据，不预设实测结果"
}
```

### 3.5 `meleeSlashEffectSec`（近战挥砍特效显示时长）

- **当前设计取值与单位**：`0.12 s`（tunability=t，provisional=false，来源 `docs/design/tuning-v0.1-addendum.json`）
- **设计依据（含引文）**：《core-loop-and-numbers.md》原文：「近战挥砍特效显示 0.12 s」；《pixel-art-spec.md》原文：「播放比例 1 : 1 : 2」及「三帧按 1 : 1 : 2 分配这段时间」。程序引文（game/README.md §8.2 表格）：「近战动画/刀光/特效总时长，三帧按 1:1:2 切分」。实现引文（game/src/game/renderer.ts）：「按 1:1:2 比例切分 tuning 中的攻击时长（不写死 240ms）」，切分点为 elapsedRatio < 0.25 用第一帧、< 0.5 用第二帧、否则第三帧。
- **依据范围与调值区间推导**：basisRange = `[0.1, 0.15] s`，tuneRange = `[0.1, 0.14] s`。原文给点值 0.12 s（在 60 Hz 下为 7.2 tick）。推导依据区间取 [0.10, 0.15] s（约 ±20%）：0.12 s 恰好按 1:1:2（即 0.25 / 0.25 / 0.50 时长占比）切分后三段理论长度为 0.03 / 0.03 / 0.06 s（对应 1.8 / 1.8 / 3.6 tick），下界 0.10 s 时前两段仍各 ≥ 1.5 tick、离散后能各占 ≥ 1 tick，上界 0.15 s 仍远小于长剑基础攻击间隔 0.42 s（不会导致前一次刀光未结束就被下一次覆盖而造成长间隔错觉）。
- **测量指标与单位**：挥砍特效标称时长 L_dur（attackAnimDuration，单位 s），配合 `activeSlashes` 存续帧数与 `attackTimer` 三段切分帧数；判据单位 `s`
- **测量方法**：无头模式清场并确保周围没有其它敌人尸体干扰 `activeSlashes`（刀光数量只来自玩家挥砍），固定玩家朝向与位置，冷却归零后派发 `KeyJ` 按下并 `stepFrames(1)`（记该步为 k=0），随后连续 `stepFrames(1)` 采样最多 12 个 tick，记录 `player.attackAnimDuration`、`player.attackTimer`、`activeSlashes`。统计：一、`attackAnimDuration` 实测值 L_dur；二、`activeSlashes > 0` 的持续采样次数 N_slash（注意刀光 life 在挥砍当 tick 的 updateEffects 里已扣 1 次 dt，因此 0.12 s 理论对应 k=0..6 共 7 次非零，第 8 次为 0）；三、在 `attackTimer > 0` 的采样中按 elapsedRatio = 1 − attackTimer/attackAnimDuration 统计 N1（<0.25）、N2（[0.25, 0.5)）、N3（≥0.5）。
- **判定线（通过带）**：[0.12, 0.12] s
  - 通过：L_dur = 0.12 s（浮点误差 ≤ 1e-6 s），N_slash ∈ [6, 8]（7 tick 标称 ±1 tick 离散容差），N1 ∈ [1, 2]、N2 ∈ [1, 2]、N3 ∈ [3, 5] 且 N3 严格大于 N1（符合 1:1:2 后段最长），同时 `attackTimer` 在 k=7 或 k=8 归零。
  - 需调值：L_dur 不在 0.12 ± 1e-6 s 内，但落在 tuneRange [0.10, 0.14] s 内（例如 L_dur 为 0.10–0.11 或 0.13–0.14 s），或 N_slash 为 5 或 9（偏离目标仅 1–2 tick 量级），通过把 meleeSlashEffectSec 调回 0.12 s（或在 tuneRange 内向 0.12 靠近）即可解决。
  - 需改设计：出现任一结构性失效：一、L_dur 落在 tuneRange 外（< 0.10 s 导致前两段画面各不足 1 tick 无法看清举剑与横斩，或 > 0.14 s 且实测三帧切分失衡），或调值到 [0.10, 0.14] 两端仍出现 N1=0 或 N2=0（整数 tick 下中间帧丢帧）；二、L_dur 被改动到超过当前武器 intervalSec（例如高于 0.42 s 并吞掉下一次攻击的前段特效），使连击时刀光常亮一片；三、`activeSlashes` 或 `attackTimer` 不衰减归零造成刀光永久残留。
- **调值方向与允许区间**：允许区间 `[0.1, 0.14] s`（须落在依据范围 `[0.1, 0.15]` 内）。下调：若实测刀光持续帧数 > 8 帧（视觉残留偏长、长剑第三刀 1.3 倍重击的收势与下一次挥砍叠在一起），或 L_dur > 0.12 s，向 tuneRange [0.10, 0.14] s 内下调（优先以 0.1167 s ≈ 7 tick 试起）。上调：若 L_dur < 0.12 s 或 60 fps 下只看到一闪而过的 4 帧以下刀光、三阶段姿态里前两段几乎看不见，向 tuneRange 内上调（优先以 0.1333 s ≈ 8 tick 试起），并以 N1≥1、N2≥1、N3≥3 为约束。
- **能否自动判定**：`auto_headless`
  - 无头可做的步骤：KeyJ 触发挥砍的 tick 记 k=0，连续 stepFrames(1) 采样 12 tick 的 attackAnimDuration/attackTimer/activeSlashes；读取 L_dur 并统计 activeSlashes>0 的次数 N_slash；对 attackTimer>0 样本按 elapsedRatio 阈值 0.25/0.5 统计 N1/N2/N3 并与通过条件比较。
  - 人工观察要求：自动判定时长与三段比例通过即可；人工试玩可在 60 fps 逐帧回放里按三姿态外观复核：举剑（hero_attack_0）、横斩（hero_attack_1）、收势（hero_attack_2，见 pixel-art-spec 原文「0 举剑、1 横斩、2 收势」）三种姿态应依次出现、收势段停留时间约等于前两段之和，且全程约 7–8 帧。
- **证据状态**：设计推导判据，未经 #15 实机验证；本卡只给判据，不预设实测结果

```json
{
  "key": "meleeSlashEffectSec",
  "plainName": "近战挥砍特效显示时长",
  "sourceAddendum": "docs/design/tuning-v0.1-addendum.json",
  "value": 0.12,
  "unit": "s",
  "tunability": "t",
  "provisional": false,
  "basisSummary": "《core-loop-and-numbers.md》原文：「近战挥砍特效显示 0.12 s」；《pixel-art-spec.md》原文：「播放比例 1 : 1 : 2」及「三帧按 1 : 1 : 2 分配这段时间」。程序引文（game/README.md §8.2 表格）：「近战动画/刀光/特效总时长，三帧按 1:1:2 切分」。实现引文（game/src/game/renderer.ts）：「按 1:1:2 比例切分 tuning 中的攻击时长（不写死 240ms）」，切分点为 elapsedRatio < 0.25 用第一帧、< 0.5 用第二帧、否则第三帧。",
  "basisRefs": [
    {
      "file": "docs/design/core-loop-and-numbers.md",
      "quote": "近战挥砍特效显示 0.12 s"
    },
    {
      "file": "docs/art/pixel-art-spec.md",
      "quote": "播放比例 1 : 1 : 2"
    },
    {
      "file": "docs/art/pixel-art-spec.md",
      "quote": "PATTERN_PARAMS.meleeSlashEffectSec"
    },
    {
      "file": "game/README.md",
      "quote": "近战动画/刀光/特效总时长，三帧按 1:1:2 切分"
    },
    {
      "file": "game/src/game/renderer.ts",
      "quote": "按 1:1:2 比例切分 tuning 中的攻击时长（不写死 240ms）"
    }
  ],
  "basisRange": {
    "min": 0.1,
    "max": 0.15,
    "minInclusive": true,
    "maxInclusive": true
  },
  "basisRangeNote": "原文给点值 0.12 s（在 60 Hz 下为 7.2 tick）。推导依据区间取 [0.10, 0.15] s（约 ±20%）：0.12 s 恰好按 1:1:2（即 0.25 / 0.25 / 0.50 时长占比）切分后三段理论长度为 0.03 / 0.03 / 0.06 s（对应 1.8 / 1.8 / 3.6 tick），下界 0.10 s 时前两段仍各 ≥ 1.5 tick、离散后能各占 ≥ 1 tick，上界 0.15 s 仍远小于长剑基础攻击间隔 0.42 s（不会导致前一次刀光未结束就被下一次覆盖而造成长间隔错觉）。",
  "metricName": "挥砍特效标称时长 L_dur（attackAnimDuration，单位 s），配合 `activeSlashes` 存续帧数与 `attackTimer` 三段切分帧数",
  "measureUnit": "s",
  "measureMethod": "无头模式清场并确保周围没有其它敌人尸体干扰 `activeSlashes`（刀光数量只来自玩家挥砍），固定玩家朝向与位置，冷却归零后派发 `KeyJ` 按下并 `stepFrames(1)`（记该步为 k=0），随后连续 `stepFrames(1)` 采样最多 12 个 tick，记录 `player.attackAnimDuration`、`player.attackTimer`、`activeSlashes`。统计：一、`attackAnimDuration` 实测值 L_dur；二、`activeSlashes > 0` 的持续采样次数 N_slash（注意刀光 life 在挥砍当 tick 的 updateEffects 里已扣 1 次 dt，因此 0.12 s 理论对应 k=0..6 共 7 次非零，第 8 次为 0）；三、在 `attackTimer > 0` 的采样中按 elapsedRatio = 1 − attackTimer/attackAnimDuration 统计 N1（<0.25）、N2（[0.25, 0.5)）、N3（≥0.5）。",
  "passBand": {
    "min": 0.119999,
    "max": 0.120001,
    "minInclusive": true,
    "maxInclusive": true
  },
  "verdictPass": "L_dur = 0.12 s（浮点误差 ≤ 1e-6 s），N_slash ∈ [6, 8]（7 tick 标称 ±1 tick 离散容差），N1 ∈ [1, 2]、N2 ∈ [1, 2]、N3 ∈ [3, 5] 且 N3 严格大于 N1（符合 1:1:2 后段最长），同时 `attackTimer` 在 k=7 或 k=8 归零。",
  "verdictTune": "L_dur 不在 0.12 ± 1e-6 s 内，但落在 tuneRange [0.10, 0.14] s 内（例如 L_dur 为 0.10–0.11 或 0.13–0.14 s），或 N_slash 为 5 或 9（偏离目标仅 1–2 tick 量级），通过把 meleeSlashEffectSec 调回 0.12 s（或在 tuneRange 内向 0.12 靠近）即可解决。",
  "verdictRedesign": "出现任一结构性失效：一、L_dur 落在 tuneRange 外（< 0.10 s 导致前两段画面各不足 1 tick 无法看清举剑与横斩，或 > 0.14 s 且实测三帧切分失衡），或调值到 [0.10, 0.14] 两端仍出现 N1=0 或 N2=0（整数 tick 下中间帧丢帧）；二、L_dur 被改动到超过当前武器 intervalSec（例如高于 0.42 s 并吞掉下一次攻击的前段特效），使连击时刀光常亮一片；三、`activeSlashes` 或 `attackTimer` 不衰减归零造成刀光永久残留。",
  "tuneDirection": "下调：若实测刀光持续帧数 > 8 帧（视觉残留偏长、长剑第三刀 1.3 倍重击的收势与下一次挥砍叠在一起），或 L_dur > 0.12 s，向 tuneRange [0.10, 0.14] s 内下调（优先以 0.1167 s ≈ 7 tick 试起）。上调：若 L_dur < 0.12 s 或 60 fps 下只看到一闪而过的 4 帧以下刀光、三阶段姿态里前两段几乎看不见，向 tuneRange 内上调（优先以 0.1333 s ≈ 8 tick 试起），并以 N1≥1、N2≥1、N3≥3 为约束。",
  "tuneRange": {
    "min": 0.1,
    "max": 0.14,
    "minInclusive": true,
    "maxInclusive": true
  },
  "automation": {
    "level": "auto_headless",
    "headlessSteps": [
      "KeyJ 触发挥砍的 tick 记 k=0，连续 stepFrames(1) 采样 12 tick 的 attackAnimDuration/attackTimer/activeSlashes",
      "读取 L_dur 并统计 activeSlashes>0 的次数 N_slash",
      "对 attackTimer>0 样本按 elapsedRatio 阈值 0.25/0.5 统计 N1/N2/N3 并与通过条件比较"
    ],
    "manualObservation": "自动判定时长与三段比例通过即可；人工试玩可在 60 fps 逐帧回放里按三姿态外观复核：举剑（hero_attack_0）、横斩（hero_attack_1）、收势（hero_attack_2，见 pixel-art-spec 原文「0 举剑、1 横斩、2 收势」）三种姿态应依次出现、收势段停留时间约等于前两段之和，且全程约 7–8 帧。"
  },
  "evidenceStatus": "设计推导判据，未经 #15 实机验证；本卡只给判据，不预设实测结果"
}
```

### 3.6 `knockbackDurationSec`（击退持续时间与线性衰减时长）

- **当前设计取值与单位**：`0.12 s`（tunability=t，provisional=false，来源 `docs/design/tuning-v0.1-addendum.json`）
- **设计依据（含引文）**：《core-loop-and-numbers.md》长剑原文：「击退力度 **80 px/s 持续 0.12 s**」；双刃原文：「击退力度 **55 px/s 持续 0.12 s**」。程序引文（game/README.md §8.2 表格）：「击退持续时间，也是击退速度线性衰减时长」，口径说明原文：「长剑 `knockbackPx` 80 按像素/秒的初速接入，在 `knockbackDurationSec` 内线性衰减」。实现引文（game/src/game/scene.ts）：「const kbScale = e.kbTimer > 0 ? e.kbTimer / PATTERN_PARAMS.knockbackDurationSec : 0;」，即击退速度按剩余时间比例线性衰减到 0，理论总击退位移 = 0.5 × 初速 × 时长（长剑约 4.8 px，双刃约 3.3 px）。
- **依据范围与调值区间推导**：basisRange = `[0.06, 0.28] s`，tuneRange = `[0.08, 0.2] s`。原文给点值 0.12 s（= 长剑挥砍特效时长）。推导依据区间 [0.06, 0.28] s：下界 0.06 s ≈ 3.6 tick，低于此值击退只在 2–3 帧内完成、更像瞬移抖动；上界 0.28 s 约为长剑攻击间隔 0.42 s 的三分之二，低于它才能保证敌人开始减速时下一刀已接近就绪（若击退时间接近 0.42 s，敌人会在下一段连招期间仍持续漂移）。
- **测量指标与单位**：有效击退持续时长 T_eff（由「命中组减对照组」的差分位移衰减至噪声阈值以下的时刻换算，单位 s）；判据单位 `s`
- **测量方法**：采用同场景双跑差分消除敌人追击位移干扰。准备：清场，玩家固定在 (140,100) 朝右，生成一只史莱姆在正前方 (180,100)（距玩家 40 px，无内墙），不攻击地每次 stepFrames(1) 记录 30 tick 位置，得对照轨迹 x_ctrl[k]（保留各 tick 的 e.x，若命中组敌人死亡则换更高血量目标或用 debug 生成后将 hp 保持在高位——可改选蝙蝠或只统计命中后前 10 tick 的 x，史莱姆 30 hp 吃第一刀 22 伤不死亡，第三刀才会死，故只打一刀即无死亡问题）。实验组：同样初始布置，在第 0 tick 按一次攻击（单点 KeyJ 确保只挥一刀），逐 tick 记录命中后 k=0..14 的敌方 `e.x` 得 x_hit[k]，计算净击退位移曲线 D(k) = (x_hit[k] − x_hit[0]) − (x_ctrl[k] − x_ctrl[0]) 及差分增量 ΔD(k) = D(k) − D(k−1)。定义 k_last = 满足 ΔD(k) > 0.12 px 的最大 k（低于 0.12 px/tick 视为衰减尾声/追击微扰），T_eff = k_last × dt。同时记录总净击退位移 D_max = max_k D(k)，并核对 `getState().patternParams.knockbackDurationSec` 参数加载值。
- **判定线（通过带）**：[0.1, 0.15] s
  - 通过：T_eff ∈ [0.10, 0.15] s（对应差分增量持续到第 6–9 tick 结束，围绕 0.12 s 标称 ±1.5 tick），且 `patternParams.knockbackDurationSec` = 0.12 ± 1e-6 s，辅助量 D_max（长剑单下击退净位移）∈ [3.0, 6.6] px（理论 4.8 px 扣除追击反馈与离散化误差）。
  - 需调值：T_eff 未落在 [0.10, 0.15] s 内但落在 tuneRange [0.08, 0.20] s 内（偏短 [0.08, 0.10) 或偏长 (0.15, 0.20]），或 T_eff 通过而 D_max 略超 [3.0, 6.6] px 但击退曲线仍单调衰减（可配合本键微调），均按调值处理。
  - 需改设计：出现任一结构性失效：一、T_eff 偏离 tuneRange 边界之外（例如击退持续超过 0.20 s 或不到 0.08 s），或调到 tuneRange 两端时下一刀 0.42 s 间隔内仍出现目标大幅漂移脱离近战 46 px 有效扇形；二、D_max 为负或 D 曲线非单调衰减（击退方向反了、被软排斥或寻路逻辑完全覆盖），说明 kbVx 与 moveX 叠加结构有问题，不是调 T 能解决的；三、`knockbackDurationSec` 改小后出现除以零或速度不衰减的常量冲刺。
- **调值方向与允许区间**：允许区间 `[0.08, 0.2] s`（须落在依据范围 `[0.06, 0.28]` 内）。下调：T_eff > 0.15 s 或 D_max 偏大（敌人被打得一路滑开、玩家第二刀追不上）时，在 tuneRange [0.08, 0.20] s 内下调，步长每次 0.01 s（约 0.6 tick），目标回落到 0.10–0.15 s。上调：T_eff < 0.10 s 或 D_max 过小（几乎看不出被打退，击退反馈不明显）时，在 tuneRange 内上调，步长每次 0.01 s，注意与振幅/刀光时长的视觉一致性。
- **能否自动判定**：`auto_headless`
  - 无头可做的步骤：同初始位置跑对照组（不攻击）与实验组（第 0 tick 单击 KeyJ 一次），各记录 15 tick 的 e.x；计算差分曲线 D(k) 与增量 ΔD(k)，取最后一个 ΔD(k) > 0.12 px 的 k 乘 dt 得 T_eff，并取 D_max；与 passBand [0.10, 0.15] s 比较并核对 patternParams.knockbackDurationSec。
  - 人工观察要求：自动判定 T_eff 与 D_max 即可；人工试玩可顺带用双刃（击退初速 55 px/s）与长剑各打一组木桩感受击退距离差异（理论位移比 55:80 ≈ 0.69），只记录观察备注，不改变本键以长剑基准测得的 T_eff 结论。
- **证据状态**：设计推导判据，未经 #15 实机验证；本卡只给判据，不预设实测结果

```json
{
  "key": "knockbackDurationSec",
  "plainName": "击退持续时间与线性衰减时长",
  "sourceAddendum": "docs/design/tuning-v0.1-addendum.json",
  "value": 0.12,
  "unit": "s",
  "tunability": "t",
  "provisional": false,
  "basisSummary": "《core-loop-and-numbers.md》长剑原文：「击退力度 **80 px/s 持续 0.12 s**」；双刃原文：「击退力度 **55 px/s 持续 0.12 s**」。程序引文（game/README.md §8.2 表格）：「击退持续时间，也是击退速度线性衰减时长」，口径说明原文：「长剑 `knockbackPx` 80 按像素/秒的初速接入，在 `knockbackDurationSec` 内线性衰减」。实现引文（game/src/game/scene.ts）：「const kbScale = e.kbTimer > 0 ? e.kbTimer / PATTERN_PARAMS.knockbackDurationSec : 0;」，即击退速度按剩余时间比例线性衰减到 0，理论总击退位移 = 0.5 × 初速 × 时长（长剑约 4.8 px，双刃约 3.3 px）。",
  "basisRefs": [
    {
      "file": "docs/design/core-loop-and-numbers.md",
      "quote": "击退力度 **80 px/s 持续 0.12 s**"
    },
    {
      "file": "docs/design/core-loop-and-numbers.md",
      "quote": "击退力度 **55 px/s 持续 0.12 s**"
    },
    {
      "file": "game/README.md",
      "quote": "击退持续时间，也是击退速度线性衰减时长"
    },
    {
      "file": "game/README.md",
      "quote": "长剑 `knockbackPx` 80 按像素/秒的初速接入，在 `knockbackDurationSec` 内线性衰减"
    },
    {
      "file": "game/src/game/scene.ts",
      "quote": "const kbScale = e.kbTimer > 0 ? e.kbTimer / PATTERN_PARAMS.knockbackDurationSec : 0;"
    }
  ],
  "basisRange": {
    "min": 0.06,
    "max": 0.28,
    "minInclusive": true,
    "maxInclusive": true
  },
  "basisRangeNote": "原文给点值 0.12 s（= 长剑挥砍特效时长）。推导依据区间 [0.06, 0.28] s：下界 0.06 s ≈ 3.6 tick，低于此值击退只在 2–3 帧内完成、更像瞬移抖动；上界 0.28 s 约为长剑攻击间隔 0.42 s 的三分之二，低于它才能保证敌人开始减速时下一刀已接近就绪（若击退时间接近 0.42 s，敌人会在下一段连招期间仍持续漂移）。",
  "metricName": "有效击退持续时长 T_eff（由「命中组减对照组」的差分位移衰减至噪声阈值以下的时刻换算，单位 s）",
  "measureUnit": "s",
  "measureMethod": "采用同场景双跑差分消除敌人追击位移干扰。准备：清场，玩家固定在 (140,100) 朝右，生成一只史莱姆在正前方 (180,100)（距玩家 40 px，无内墙），不攻击地每次 stepFrames(1) 记录 30 tick 位置，得对照轨迹 x_ctrl[k]（保留各 tick 的 e.x，若命中组敌人死亡则换更高血量目标或用 debug 生成后将 hp 保持在高位——可改选蝙蝠或只统计命中后前 10 tick 的 x，史莱姆 30 hp 吃第一刀 22 伤不死亡，第三刀才会死，故只打一刀即无死亡问题）。实验组：同样初始布置，在第 0 tick 按一次攻击（单点 KeyJ 确保只挥一刀），逐 tick 记录命中后 k=0..14 的敌方 `e.x` 得 x_hit[k]，计算净击退位移曲线 D(k) = (x_hit[k] − x_hit[0]) − (x_ctrl[k] − x_ctrl[0]) 及差分增量 ΔD(k) = D(k) − D(k−1)。定义 k_last = 满足 ΔD(k) > 0.12 px 的最大 k（低于 0.12 px/tick 视为衰减尾声/追击微扰），T_eff = k_last × dt。同时记录总净击退位移 D_max = max_k D(k)，并核对 `getState().patternParams.knockbackDurationSec` 参数加载值。",
  "passBand": {
    "min": 0.1,
    "max": 0.15,
    "minInclusive": true,
    "maxInclusive": true
  },
  "verdictPass": "T_eff ∈ [0.10, 0.15] s（对应差分增量持续到第 6–9 tick 结束，围绕 0.12 s 标称 ±1.5 tick），且 `patternParams.knockbackDurationSec` = 0.12 ± 1e-6 s，辅助量 D_max（长剑单下击退净位移）∈ [3.0, 6.6] px（理论 4.8 px 扣除追击反馈与离散化误差）。",
  "verdictTune": "T_eff 未落在 [0.10, 0.15] s 内但落在 tuneRange [0.08, 0.20] s 内（偏短 [0.08, 0.10) 或偏长 (0.15, 0.20]），或 T_eff 通过而 D_max 略超 [3.0, 6.6] px 但击退曲线仍单调衰减（可配合本键微调），均按调值处理。",
  "verdictRedesign": "出现任一结构性失效：一、T_eff 偏离 tuneRange 边界之外（例如击退持续超过 0.20 s 或不到 0.08 s），或调到 tuneRange 两端时下一刀 0.42 s 间隔内仍出现目标大幅漂移脱离近战 46 px 有效扇形；二、D_max 为负或 D 曲线非单调衰减（击退方向反了、被软排斥或寻路逻辑完全覆盖），说明 kbVx 与 moveX 叠加结构有问题，不是调 T 能解决的；三、`knockbackDurationSec` 改小后出现除以零或速度不衰减的常量冲刺。",
  "tuneDirection": "下调：T_eff > 0.15 s 或 D_max 偏大（敌人被打得一路滑开、玩家第二刀追不上）时，在 tuneRange [0.08, 0.20] s 内下调，步长每次 0.01 s（约 0.6 tick），目标回落到 0.10–0.15 s。上调：T_eff < 0.10 s 或 D_max 过小（几乎看不出被打退，击退反馈不明显）时，在 tuneRange 内上调，步长每次 0.01 s，注意与振幅/刀光时长的视觉一致性。",
  "tuneRange": {
    "min": 0.08,
    "max": 0.2,
    "minInclusive": true,
    "maxInclusive": true
  },
  "automation": {
    "level": "auto_headless",
    "headlessSteps": [
      "同初始位置跑对照组（不攻击）与实验组（第 0 tick 单击 KeyJ 一次），各记录 15 tick 的 e.x",
      "计算差分曲线 D(k) 与增量 ΔD(k)，取最后一个 ΔD(k) > 0.12 px 的 k 乘 dt 得 T_eff，并取 D_max",
      "与 passBand [0.10, 0.15] s 比较并核对 patternParams.knockbackDurationSec"
    ],
    "manualObservation": "自动判定 T_eff 与 D_max 即可；人工试玩可顺带用双刃（击退初速 55 px/s）与长剑各打一组木桩感受击退距离差异（理论位移比 55:80 ≈ 0.69），只记录观察备注，不改变本键以长剑基准测得的 T_eff 结论。"
  },
  "evidenceStatus": "设计推导判据，未经 #15 实机验证；本卡只给判据，不预设实测结果"
}
```

### 3.7 `meleeComboResetSec`（近战连招断招重置间隔）

- **当前设计取值与单位**：`1 s`（tunability=T，provisional=false，来源 `docs/design/tuning-v0.1-addendum.json`）
- **设计依据（含引文）**：《core-loop-and-numbers.md》原文：「（断刀超 1.0 s 重置）」，同处长剑循环倍率为「3 刀循环倍率 [1.0, 1.0, 1.3]」。程序引文（game/README.md §8.2 表格）：「超过该时间未攻击则连招倍率重置到第一段」。实现引文（game/src/game/scene.ts）：「if (p.timeSinceLastAttack > PATTERN_PARAMS.meleeComboResetSec) p.comboIndex = 0;」，判定为严格大于；`getState()` 直接暴露 `player.lastComboMult`，可避开随机暴击对伤害数字的干扰。
- **依据范围与调值区间推导**：basisRange = `[0.5, 1.5] s`，tuneRange = `[0.8, 1.2] s`。原文给点值 1.0 s。推导区间 [0.5, 1.5] s：下界 0.5 s 必须大于长剑基础攻击间隔 0.42 s（留 ≥ 4 tick 余量），否则玩家正常按住连攻时 timeSinceLastAttack 峰值也会触发重置、第三刀 1.3 倍率永远打不出来；上界 1.5 s 仍短于史莱姆一次完整扑击周期（前摇 0.4 + 扑击 0.25 + 冷却 1.2 = 1.85 s），避免跨过一次敌方攻击循环还白留第三刀高倍率。
- **测量指标与单位**：断招临界间隔 T_reset_est（由 lastComboMult 从 1.3 变为 1.0 的临界等待 tick 数换算，单位 s）；判据单位 `s`
- **测量方法**：无头模式清场，玩家固定朝右，在正前方 30 px 放一只高血量目标（若史莱姆血量不够吃完三刀不死，可用 `debug.damageEnemy` 之外的纯加血不可用时改为每打完一组就重开重放前两刀：更稳妥做法是用 Boss 或满血靶位，但本卡只用现有调试接口，采用「每试次重开、前两刀用普通史莱姆/两只史莱姆、或读 lastComboMult 而不依赖血量」——`lastComboMult` 在 startMeleeSwing 中不依赖目标是否存活即被赋值，因此即使目标中途死亡也不影响 `getState().player.lastComboMult` 的读数！只需每刀把玩家与目标位置对齐或干脆清掉目标后纯空挥也能推进 comboIndex（代码 startMeleeSwing 不论是否命中都会更新 comboIndex 与 lastComboMult），故用「空挥」最干净：不需要敌人，排除击退与死亡干扰）。步骤：重启清场，`stepFrames(50)`，连挥 2 刀（每刀间隔 26 tick = 0.433 s ≥ 0.42 s 冷却）使 `comboIndex` 进到 2；随后 `stepFrames(k)` 空等 k tick（期间 `player.timeSinceLastAttack` 累加），再按一次攻击并 `stepFrames(1)`，读 `player.lastComboMult`：未重置应为 1.3，已重置为 1.0。对每个 k 独立从「连挥 2 刀」起测，在 k ∈ [45, 75] 区间二分查找首个使 lastComboMult == 1.0 的 k_c。因判定时本 tick 刚加过 1 次 dt，满足 (k_c + 1) × dt > T_reset ≥ k_c × dt，故 T_reset_est = (k_c + 0.5) × dt。
- **判定线（通过带）**：[0.9667, 1.0333] s
  - 通过：T_reset_est ∈ [0.9667, 1.0333] s（即标称 1.0 s ± 2 tick，覆盖浮点累加与边界 tick 偏移），且间隔 k_c × dt ≤ 1.0 s 一侧确实维持 1.3 倍率、超过后回到 1.0 倍率（过渡只发生一次，没有提前重置）。
  - 需调值：T_reset_est 未落在 [0.9667, 1.0333] s 内，但落在 tuneRange [0.8, 1.2] s 内（例如 0.85–0.95 或 1.05–1.15 s），或实测恒为 1.0（没进第三刀）/恒为 1.3 而调回 tuneRange 即可恢复且下界仍 > 0.42 s 攻击间隔，判需调值。
  - 需改设计：出现任一结构性失效：一、T_reset_est ≤ 0.45 s（接近或小于长剑基础攻击间隔 0.42 s，正常按住连续攻击也会断连招，导致 1.3 倍第三刀在高间隔武器上无法触发）；二、T_reset_est 偏离 tuneRange [0.8, 1.2] s 超过 0.1 s，或调到 tuneRange 两端仍出现连按两刀后隔 0.1 s 就重置、或隔 2 s 仍不重置（说明 timeSinceLastAttack 计时或重置分支逻辑有误）；三、不同武器（长剑 0.42 s 与双刃 0.26 s）因共用该键产生明显不公平的连招断裂。
- **调值方向与允许区间**：允许区间 `[0.8, 1.2] s`（须落在依据范围 `[0.5, 1.5]` 内）。下调：T_reset_est > 1.0333 s（玩家躲一次扑击或捡个金币回来还能接着第三刀，连招惩罚太松）时，在 tuneRange [0.8, 1.2] s 内下调，步长每次 0.05 s。上调：T_reset_est < 0.9667 s（稍微停半拍重置、第三刀难以接出）时，在 tuneRange 内上调，步长每次 0.05 s；任何情况下调后的值必须 > 0.45 s，否则直接改判需改设计。
- **能否自动判定**：`auto_headless`
  - 无头可做的步骤：重启清场空挥 2 刀（间隔 26 tick）使 comboIndex 到 2，再 stepFrames(k) 后攻击 1 tick 读 lastComboMult；对每个 k 从空挥两刀重放一次（纯内存内重放无需重开页面），二分求首个返回 1.0 的 k_c；计算 T_reset_est = (k_c + 0.5)/60 与 passBand [1-2dt, 1+2dt] 比较。
  - 人工观察要求：本项由 lastComboMult 自动判定；人工试玩时可在木桩或史莱姆上实际观察连击数字：前两刀为普通伤字，第三刀数字明显变大（带 1.3 倍率），停顿约 1 秒后再出手数字回到基础伤害水平。
- **证据状态**：设计推导判据，未经 #15 实机验证；本卡只给判据，不预设实测结果

```json
{
  "key": "meleeComboResetSec",
  "plainName": "近战连招断招重置间隔",
  "sourceAddendum": "docs/design/tuning-v0.1-addendum.json",
  "value": 1.0,
  "unit": "s",
  "tunability": "T",
  "provisional": false,
  "basisSummary": "《core-loop-and-numbers.md》原文：「（断刀超 1.0 s 重置）」，同处长剑循环倍率为「3 刀循环倍率 [1.0, 1.0, 1.3]」。程序引文（game/README.md §8.2 表格）：「超过该时间未攻击则连招倍率重置到第一段」。实现引文（game/src/game/scene.ts）：「if (p.timeSinceLastAttack > PATTERN_PARAMS.meleeComboResetSec) p.comboIndex = 0;」，判定为严格大于；`getState()` 直接暴露 `player.lastComboMult`，可避开随机暴击对伤害数字的干扰。",
  "basisRefs": [
    {
      "file": "docs/design/core-loop-and-numbers.md",
      "quote": "（断刀超 1.0 s 重置）"
    },
    {
      "file": "game/README.md",
      "quote": "超过该时间未攻击则连招倍率重置到第一段"
    },
    {
      "file": "game/src/game/scene.ts",
      "quote": "if (p.timeSinceLastAttack > PATTERN_PARAMS.meleeComboResetSec) p.comboIndex = 0;"
    },
    {
      "file": "docs/design/core-loop-and-numbers.md",
      "quote": "[1.0, 1.0, 1.3]"
    }
  ],
  "basisRange": {
    "min": 0.5,
    "max": 1.5,
    "minInclusive": true,
    "maxInclusive": true
  },
  "basisRangeNote": "原文给点值 1.0 s。推导区间 [0.5, 1.5] s：下界 0.5 s 必须大于长剑基础攻击间隔 0.42 s（留 ≥ 4 tick 余量），否则玩家正常按住连攻时 timeSinceLastAttack 峰值也会触发重置、第三刀 1.3 倍率永远打不出来；上界 1.5 s 仍短于史莱姆一次完整扑击周期（前摇 0.4 + 扑击 0.25 + 冷却 1.2 = 1.85 s），避免跨过一次敌方攻击循环还白留第三刀高倍率。",
  "metricName": "断招临界间隔 T_reset_est（由 lastComboMult 从 1.3 变为 1.0 的临界等待 tick 数换算，单位 s）",
  "measureUnit": "s",
  "measureMethod": "无头模式清场，玩家固定朝右，在正前方 30 px 放一只高血量目标（若史莱姆血量不够吃完三刀不死，可用 `debug.damageEnemy` 之外的纯加血不可用时改为每打完一组就重开重放前两刀：更稳妥做法是用 Boss 或满血靶位，但本卡只用现有调试接口，采用「每试次重开、前两刀用普通史莱姆/两只史莱姆、或读 lastComboMult 而不依赖血量」——`lastComboMult` 在 startMeleeSwing 中不依赖目标是否存活即被赋值，因此即使目标中途死亡也不影响 `getState().player.lastComboMult` 的读数！只需每刀把玩家与目标位置对齐或干脆清掉目标后纯空挥也能推进 comboIndex（代码 startMeleeSwing 不论是否命中都会更新 comboIndex 与 lastComboMult），故用「空挥」最干净：不需要敌人，排除击退与死亡干扰）。步骤：重启清场，`stepFrames(50)`，连挥 2 刀（每刀间隔 26 tick = 0.433 s ≥ 0.42 s 冷却）使 `comboIndex` 进到 2；随后 `stepFrames(k)` 空等 k tick（期间 `player.timeSinceLastAttack` 累加），再按一次攻击并 `stepFrames(1)`，读 `player.lastComboMult`：未重置应为 1.3，已重置为 1.0。对每个 k 独立从「连挥 2 刀」起测，在 k ∈ [45, 75] 区间二分查找首个使 lastComboMult == 1.0 的 k_c。因判定时本 tick 刚加过 1 次 dt，满足 (k_c + 1) × dt > T_reset ≥ k_c × dt，故 T_reset_est = (k_c + 0.5) × dt。",
  "passBand": {
    "min": 0.9666666666666667,
    "max": 1.0333333333333334,
    "minInclusive": true,
    "maxInclusive": true
  },
  "verdictPass": "T_reset_est ∈ [0.9667, 1.0333] s（即标称 1.0 s ± 2 tick，覆盖浮点累加与边界 tick 偏移），且间隔 k_c × dt ≤ 1.0 s 一侧确实维持 1.3 倍率、超过后回到 1.0 倍率（过渡只发生一次，没有提前重置）。",
  "verdictTune": "T_reset_est 未落在 [0.9667, 1.0333] s 内，但落在 tuneRange [0.8, 1.2] s 内（例如 0.85–0.95 或 1.05–1.15 s），或实测恒为 1.0（没进第三刀）/恒为 1.3 而调回 tuneRange 即可恢复且下界仍 > 0.42 s 攻击间隔，判需调值。",
  "verdictRedesign": "出现任一结构性失效：一、T_reset_est ≤ 0.45 s（接近或小于长剑基础攻击间隔 0.42 s，正常按住连续攻击也会断连招，导致 1.3 倍第三刀在高间隔武器上无法触发）；二、T_reset_est 偏离 tuneRange [0.8, 1.2] s 超过 0.1 s，或调到 tuneRange 两端仍出现连按两刀后隔 0.1 s 就重置、或隔 2 s 仍不重置（说明 timeSinceLastAttack 计时或重置分支逻辑有误）；三、不同武器（长剑 0.42 s 与双刃 0.26 s）因共用该键产生明显不公平的连招断裂。",
  "tuneDirection": "下调：T_reset_est > 1.0333 s（玩家躲一次扑击或捡个金币回来还能接着第三刀，连招惩罚太松）时，在 tuneRange [0.8, 1.2] s 内下调，步长每次 0.05 s。上调：T_reset_est < 0.9667 s（稍微停半拍重置、第三刀难以接出）时，在 tuneRange 内上调，步长每次 0.05 s；任何情况下调后的值必须 > 0.45 s，否则直接改判需改设计。",
  "tuneRange": {
    "min": 0.8,
    "max": 1.2,
    "minInclusive": true,
    "maxInclusive": true
  },
  "automation": {
    "level": "auto_headless",
    "headlessSteps": [
      "重启清场空挥 2 刀（间隔 26 tick）使 comboIndex 到 2，再 stepFrames(k) 后攻击 1 tick 读 lastComboMult",
      "对每个 k 从空挥两刀重放一次（纯内存内重放无需重开页面），二分求首个返回 1.0 的 k_c",
      "计算 T_reset_est = (k_c + 0.5)/60 与 passBand [1-2dt, 1+2dt] 比较"
    ],
    "manualObservation": "本项由 lastComboMult 自动判定；人工试玩时可在木桩或史莱姆上实际观察连击数字：前两刀为普通伤字，第三刀数字明显变大（带 1.3 倍率），停顿约 1 秒后再出手数字回到基础伤害水平。"
  },
  "evidenceStatus": "设计推导判据，未经 #15 实机验证；本卡只给判据，不预设实测结果"
}
```

### 3.8 `projectileRadiusPx`（敌方投射物碰撞半径（纯占位来源））

- **当前设计取值与单位**：`3 px`（tunability=t，provisional=true，来源 `docs/design/tuning-v0.1-addendum.json`）
- **设计依据（含引文）**：本项是两份增补里唯一 provisional=true 的键：《game/README.md》§8.2 表格原文写明「设计文档未给数值，纯程序占位」。玩家碰撞半径引自 tuning（`player.radiusPx` = 5 px，`player.halfW` 同源）。程序命中判定引文（game/src/game/scene.ts）：「Math.hypot(pr.x - this.player.x, pr.y - this.player.y) <= pr.radiusPx + this.player.halfW」，即敌方投射物中心与玩家中心距离 ≤ 投射物半径 + 5 px 时判命中（另需玩家不在受伤无敌期、且该投射物未被墙提前消除）。当前设计占位取值 3 px 对应临界命中中心距 D_hit = 3 + 5 = 8.0 px。
- **依据范围与调值区间推导**：basisRange = `[1, 5] px`，tuneRange = `[2, 4] px`。原文与美术规范均未给投射物碰撞半径，basisRange 属于纯设计推导区间 [1, 5] px：下界 1 px 避免碰撞体接近零导致肉眼被弹体像素覆盖却不判中；上界 5 px 使总命中半径 r_proj + 5 ≤ 10 px，不超过主角 16×16 精灵半宽 8 px 太多（最多外扩 2 px），避免「看着擦身过去却掉血」。
- **测量指标与单位**：临界命中中心距 D_hit 对应的反推投射物半径 r_proj_est = D_hit_est − 5（单位 px）；判据单位 `px`
- **测量方法**：只使用现有 `__GAME__.debug` 接口做弹道垂足偏移扫描。单次试次流程：一、`g.restart(); g.debug.clearEnemies(); g.debug.stepFrames(45)` 保证 hp=100 且 hurtInvulnTimer=0；二、把玩家放在 P=(80,100)、骸骨射手放在 (200,100)，步进直到射手射出第一支 `ownerType === 'skeleton_archer'` 且水平速度方向朝向玩家的敌方箭矢（记录该箭 `id` 与当 tick 位置 pr、速度向量 v，单位飞行方向 u = (vx, vy)/|v|，法向 n = (−uy, ux)）；三、立刻 `teleportPlayer` 把玩家放到「该箭当前位置前方 14 px、沿法向偏移 d px」处：P_t = pr + 14·u + d·n，玩家此后保持不动，连续 `stepFrames(1)` 共 10 tick（箭速约 165 px/s 即 2.75 px/tick，约 5 tick 经过最近点），记录 `player.hp < 100` 或 `recentPlayerHitEvents` 新增即为命中。作废规则：若测试过程中该箭 id 在到达玩家前方垂足之前就从 `projectiles` 消失（撞墙消失或超过射程），而玩家未掉血，该 d 试次作废，换一条更空旷的水平走廊（不同 y）重做，不得把撞墙算作「未命中」。在 d ∈ [5.0, 11.0] px 内以 0.25 px 步长做 25 次独立试次，取最大命中 d 为 d_hit_max、最小未命中 d 为 d_miss_min，D_hit_est = (d_hit_max + d_miss_min)/2，r_proj_est = D_hit_est − playerRadius（5 px，从 `player` 碰撞半径同源常量或配置取，若为缩放分支以当前 tuning 值代入）。
- **判定线（通过带）**：[2.75, 3.25] px
  - 通过：r_proj_est ∈ [2.75, 3.25] px（即临界中心距 D_hit_est ∈ [7.75, 8.25] px，对应标称 3 px ± 0.25 px），且满足严格单调分界：小于 d_hit_max 的偏移全部命中、大于 d_miss_min 的偏移全部不命中（无离散落点误判），`patternParams.projectileRadiusPx` = 3。
  - 需调值：r_proj_est 落在 tuneRange [2.0, 4.0] px 内但不在 [2.75, 3.25] px 内（如 2.25 或 3.75 px，表现为箭矢明显偏「宽容」或偏「严苛」），或 r_proj_est 略超 tuneRange 但改回 tuneRange 即可使扫描曲线恢复单调分界，判需调值。
  - 需改设计：出现任一结构性失效：一、判定区间不是单调区间（例如 d=6 不命中但 d=9 命中、或在某些方位 90° 与 0° 测出的半径差 > 1 px），说明碰撞体实际用了非圆/非中心模型或敌弹 host/玩家 halfW 口径不一致；二、调值到 [2, 4] px 两端，实测 r_proj_est 都与设定值系统性偏离 > 0.5 px（说明读取的不是 `projectileRadiusPx`，而是有第二个写死的碰撞半径来源）；三、统一半径套用到 Boss 大招或宽扇形弹幕上明显不合理（例如宽扇形弹视觉宽度 20 px 却只给 3 px 碰撞半径导致大量穿模），届时需改设计按弹种拆半径字段。
- **调值方向与允许区间**：允许区间 `[2, 4] px`（须落在依据范围 `[1, 5]` 内）。下调：r_proj_est > 3.25 px（玩家反馈「没碰到箭也掉血」，箭头尚未碰到身体轮廓就触发命中）时，向 tuneRange [2.0, 4.0] px 内下调，步长每次 0.25 px。上调：r_proj_est < 2.75 px（箭尖视觉已经插进角色身体仍无伤，擦弹穿模感强）时，向 tuneRange 内上调，步长每次 0.25 px。因为本键是 provisional 纯占位值，任何改动都须同步记入试玩报告的调参记录表并保留改动前后两次 d_hit_max/d_miss_min 数据。
- **能否自动判定**：`auto_headless`
  - 无头可做的步骤：每次试次 restart + clearEnemies + stepFrames(45) 确保 hp=100 且无无敌；等 skeleton_archer 射出箭后按弹道前方 14 px、法向偏移 d px 传送玩家，stepFrames(10) 记录是否掉血；对 d=5.0..11.0（步长 0.25）收集命中布尔序列（剔除撞墙提前消失的无效试次），求 d_hit_max 与 d_miss_min 并换算 r_proj_est。
  - 人工观察要求：本项数值可由无头偏移扫描判定；人工试玩时重点复核观感一致性：站桩故意用身体边缘去接骸骨射手或 Boss 弹幕，记录 10 次「视觉上箭尖与角色像素边缘相距约 2–3 像素」的擦边瞬间实际掉血比例，若视觉擦边 3 px 仍有明显过半掉血，把截图交给程序核对精灵绘制锚点与碰撞中心是否对齐。
- **证据状态**：provisional 纯程序占位来源的设计判据（取值依据原文：「设计文档未给数值，纯程序占位」），未在 #15 实机验证

```json
{
  "key": "projectileRadiusPx",
  "plainName": "敌方投射物碰撞半径（纯占位来源）",
  "sourceAddendum": "docs/design/tuning-v0.1-addendum.json",
  "value": 3,
  "unit": "px",
  "tunability": "t",
  "provisional": true,
  "basisSummary": "本项是两份增补里唯一 provisional=true 的键：《game/README.md》§8.2 表格原文写明「设计文档未给数值，纯程序占位」。玩家碰撞半径引自 tuning（`player.radiusPx` = 5 px，`player.halfW` 同源）。程序命中判定引文（game/src/game/scene.ts）：「Math.hypot(pr.x - this.player.x, pr.y - this.player.y) <= pr.radiusPx + this.player.halfW」，即敌方投射物中心与玩家中心距离 ≤ 投射物半径 + 5 px 时判命中（另需玩家不在受伤无敌期、且该投射物未被墙提前消除）。当前设计占位取值 3 px 对应临界命中中心距 D_hit = 3 + 5 = 8.0 px。",
  "basisRefs": [
    {
      "file": "game/README.md",
      "quote": "设计文档未给数值，纯程序占位"
    },
    {
      "file": "game/src/game/scene.ts",
      "quote": "Math.hypot(pr.x - this.player.x, pr.y - this.player.y) <= pr.radiusPx + this.player.halfW"
    },
    {
      "file": "game/src/game/scene.ts",
      "quote": "radiusPx: PATTERN_PARAMS.projectileRadiusPx, life: 0"
    }
  ],
  "basisRange": {
    "min": 1,
    "max": 5,
    "minInclusive": true,
    "maxInclusive": true
  },
  "basisRangeNote": "原文与美术规范均未给投射物碰撞半径，basisRange 属于纯设计推导区间 [1, 5] px：下界 1 px 避免碰撞体接近零导致肉眼被弹体像素覆盖却不判中；上界 5 px 使总命中半径 r_proj + 5 ≤ 10 px，不超过主角 16×16 精灵半宽 8 px 太多（最多外扩 2 px），避免「看着擦身过去却掉血」。",
  "metricName": "临界命中中心距 D_hit 对应的反推投射物半径 r_proj_est = D_hit_est − 5（单位 px）",
  "measureUnit": "px",
  "measureMethod": "只使用现有 `__GAME__.debug` 接口做弹道垂足偏移扫描。单次试次流程：一、`g.restart(); g.debug.clearEnemies(); g.debug.stepFrames(45)` 保证 hp=100 且 hurtInvulnTimer=0；二、把玩家放在 P=(80,100)、骸骨射手放在 (200,100)，步进直到射手射出第一支 `ownerType === 'skeleton_archer'` 且水平速度方向朝向玩家的敌方箭矢（记录该箭 `id` 与当 tick 位置 pr、速度向量 v，单位飞行方向 u = (vx, vy)/|v|，法向 n = (−uy, ux)）；三、立刻 `teleportPlayer` 把玩家放到「该箭当前位置前方 14 px、沿法向偏移 d px」处：P_t = pr + 14·u + d·n，玩家此后保持不动，连续 `stepFrames(1)` 共 10 tick（箭速约 165 px/s 即 2.75 px/tick，约 5 tick 经过最近点），记录 `player.hp < 100` 或 `recentPlayerHitEvents` 新增即为命中。作废规则：若测试过程中该箭 id 在到达玩家前方垂足之前就从 `projectiles` 消失（撞墙消失或超过射程），而玩家未掉血，该 d 试次作废，换一条更空旷的水平走廊（不同 y）重做，不得把撞墙算作「未命中」。在 d ∈ [5.0, 11.0] px 内以 0.25 px 步长做 25 次独立试次，取最大命中 d 为 d_hit_max、最小未命中 d 为 d_miss_min，D_hit_est = (d_hit_max + d_miss_min)/2，r_proj_est = D_hit_est − playerRadius（5 px，从 `player` 碰撞半径同源常量或配置取，若为缩放分支以当前 tuning 值代入）。",
  "passBand": {
    "min": 2.75,
    "max": 3.25,
    "minInclusive": true,
    "maxInclusive": true
  },
  "verdictPass": "r_proj_est ∈ [2.75, 3.25] px（即临界中心距 D_hit_est ∈ [7.75, 8.25] px，对应标称 3 px ± 0.25 px），且满足严格单调分界：小于 d_hit_max 的偏移全部命中、大于 d_miss_min 的偏移全部不命中（无离散落点误判），`patternParams.projectileRadiusPx` = 3。",
  "verdictTune": "r_proj_est 落在 tuneRange [2.0, 4.0] px 内但不在 [2.75, 3.25] px 内（如 2.25 或 3.75 px，表现为箭矢明显偏「宽容」或偏「严苛」），或 r_proj_est 略超 tuneRange 但改回 tuneRange 即可使扫描曲线恢复单调分界，判需调值。",
  "verdictRedesign": "出现任一结构性失效：一、判定区间不是单调区间（例如 d=6 不命中但 d=9 命中、或在某些方位 90° 与 0° 测出的半径差 > 1 px），说明碰撞体实际用了非圆/非中心模型或敌弹 host/玩家 halfW 口径不一致；二、调值到 [2, 4] px 两端，实测 r_proj_est 都与设定值系统性偏离 > 0.5 px（说明读取的不是 `projectileRadiusPx`，而是有第二个写死的碰撞半径来源）；三、统一半径套用到 Boss 大招或宽扇形弹幕上明显不合理（例如宽扇形弹视觉宽度 20 px 却只给 3 px 碰撞半径导致大量穿模），届时需改设计按弹种拆半径字段。",
  "tuneDirection": "下调：r_proj_est > 3.25 px（玩家反馈「没碰到箭也掉血」，箭头尚未碰到身体轮廓就触发命中）时，向 tuneRange [2.0, 4.0] px 内下调，步长每次 0.25 px。上调：r_proj_est < 2.75 px（箭尖视觉已经插进角色身体仍无伤，擦弹穿模感强）时，向 tuneRange 内上调，步长每次 0.25 px。因为本键是 provisional 纯占位值，任何改动都须同步记入试玩报告的调参记录表并保留改动前后两次 d_hit_max/d_miss_min 数据。",
  "tuneRange": {
    "min": 2,
    "max": 4,
    "minInclusive": true,
    "maxInclusive": true
  },
  "automation": {
    "level": "auto_headless",
    "headlessSteps": [
      "每次试次 restart + clearEnemies + stepFrames(45) 确保 hp=100 且无无敌",
      "等 skeleton_archer 射出箭后按弹道前方 14 px、法向偏移 d px 传送玩家，stepFrames(10) 记录是否掉血",
      "对 d=5.0..11.0（步长 0.25）收集命中布尔序列（剔除撞墙提前消失的无效试次），求 d_hit_max 与 d_miss_min 并换算 r_proj_est"
    ],
    "manualObservation": "本项数值可由无头偏移扫描判定；人工试玩时重点复核观感一致性：站桩故意用身体边缘去接骸骨射手或 Boss 弹幕，记录 10 次「视觉上箭尖与角色像素边缘相距约 2–3 像素」的擦边瞬间实际掉血比例，若视觉擦边 3 px 仍有明显过半掉血，把截图交给程序核对精灵绘制锚点与碰撞中心是否对齐。"
  },
  "evidenceStatus": "provisional 纯程序占位来源的设计判据（取值依据原文：「设计文档未给数值，纯程序占位」），未在 #15 实机验证"
}
```

### 3.9 `swordWaveSpeedPx`（剑气波飞行速度（第二份增补定值 330））

- **当前设计取值与单位**：`330 px/s`（tunability=T，provisional=false，来源 `docs/design/tuning-v0.1-addendum-2.json`）
- **设计依据（含引文）**：《core-loop-and-numbers.md》剑气波原文：「飞行距离 **110 px**、宽 **18 px**、穿透 **1** 个敌人」，发射规则「每次近战挥砍额外向前发射 1 道剑气波」；引擎硬约束原文：「最快移动体单步位移 `< 6 px`」与「固定时间步 **`dt = 1/60 s`**（60 Hz）」；长剑攻击间隔原文「**0.42 s**」，参照弹速：短弓「箭速 **320 px/s**，最大射程 **260 px**」、法杖「弹速 **240 px/s**，最大射程 **240 px**」。第二份增补把设计值定为 330 px/s（单步 5.5 px < 6 px，20 tick 飞完 110 px）。注意：程序当前仍可能跑旧值 360——《game/README.md》原文「`swordWaveSpeedPx` | 360 px/s」、`game/src/game/tuning.ts` 引文「swordWaveSpeedPx: 360,」。测前必须确认 #12/#10 已把程序切到 330（读 `getState().patternParams.swordWaveSpeedPx` 核对），否则测到 360 属程序未接入增补而非设计值错误。
- **依据范围与调值区间推导**：basisRange = `[262, 359] px/s`，tuneRange = `[262, 359] px/s`。直接取自第二份增补 entrySuggestedBounds：下界闭区间 262 px/s（由 110 px ÷ 0.42 s ≈ 261.9 px/s 向上取整，保证一道剑气在长剑一刀间隔 0.42 s 内飞完 110 px 射程）；上界严格小于 360 px/s（由单步位移 < 6 px 且 dt = 1/60 s 推出 6 × 60 = 360 px/s），本表用整数闭区间上界 359 px/s 表达严格小于 360，且 359/60 = 5.983 px < 6 px。
- **测量指标与单位**：剑气实测飞行速度 v_wave（来自投射物 vx/vy 合成速度，单位 px/s）及单步位移、飞行寿命；判据单位 `px/s`
- **测量方法**：无头模式 `restart(); clearEnemies(); stepFrames(45)`，先读 `getState().patternParams.swordWaveSpeedPx` 记录程序加载值 P_cfg（与实测值分开列）。调 `debug.grantBlessing('r_sword_wave', 1)` 并确认返回 true；把玩家传送到开阔水平线左段（例如 x=60, y=100，确保正前方 120 px 内无内墙、无敌方单位把剑气提前拦截），用 `KeyD` 1 tick 把朝向设为向右（facingX≈1, facingY≈0），记录挥砍前位置 p0。单击 `KeyJ` 一次（keydown 后 `stepFrames(1)` 再 keyup），立即在 `getState().projectiles` 中找 `ownerType === 'sword_wave'` 的新投射物（找不到则说明祝福未授予或武器不是近战，先排查环境再判）。随后每次 `stepFrames(1)` 采样该 id 的 `(x, y, vx, vy)` 直到它从 `projectiles` 数组消失（最多采 40 tick）。计算：v_wave = median(hypot(vx_i, vy_i))；相邻采样点间单步位移 d_k = hypot(x_k − x_{k−1}, y_k − y_{k−1})，取中位数 s_step 与最大值 max_step；总飞行步数 N_step = 首次出现到消失的步进总间隔数（含首 tick 已走的 1 步），总飞行距离估计 D_est = N_step × s_step。
- **判定线（通过带）**：[324, 336] px/s
  - 通过：v_wave ∈ [324, 336] px/s（围绕设计 330 px/s ± 6 px/s），中位单步位移 s_step ∈ [5.40, 5.60] px 且全程最大单步位移 max_step 严格 < 6 px，总飞行步数 N_step ∈ [19, 21]（20 tick = 110 ÷ 330 标称，±1 tick 量化），对应总飞行距离 D_est ∈ [104, 116] px（围绕射程 110 px），全程不因撞内墙提前消失（若提前消失换无障碍走廊重测）。
  - 需调值：实测 v_wave 未进 [324, 336] px/s，但仍落在 tuneRange [262, 359] px/s 内（例如程序还是旧值以外的中间值 300 或 350，单步仍 < 6 px），或者 P_cfg 仍为旧程序占位值 360（README 原文「`swordWaveSpeedPx` | 360 px/s」）且 #12 应接未接、尚未写入 330——此时判需调值：方向为下调程序值为 330，不需要改玩法设计。
  - 需改设计：出现任一结构性失效：一、即使 v_wave 在 tuneRange [262, 359] 内，剑气仍频繁在 0.42 s 长剑间隔内无法完成对前方敌人的覆盖（如射程实测因墙体碰撞半径 9 px 被走廊门框大幅截短到 < 60 px，说明瓶颈在碰撞宽度 widthPx 18 与门洞/内墙几何而非飞行速度）；二、要把速度提到 ≥ 360 px/s（单步 ≥ 6 px）才能缓解剑气飞行过慢的问题，这意味着射程或攻击间隔设计本身要改；三、剑气实际运动不沿 facing 直线（出现追踪、偏转或速度逐帧衰减），说明实现未按匀速直线弹处理，需先修实现。
- **调值方向与允许区间**：允许区间 `[262, 359] px/s`（须落在依据范围 `[262, 359]` 内）。下调：当实测 v_wave > 336 px/s（含旧占位 360 px/s 导致单步位移 6.0 px 违反 < 6 px 硬约束）时，向 tuneRange [262, 359] px/s 内下调，目标首选 330 px/s（单步恰好 5.5 px、20 tick 走满 110 px）。上调：当实测 v_wave < 324 px/s 时，向 tuneRange 内上调，首选回到 330 px/s；任何时候不得上调到 ≥ 360 px/s。
- **能否自动判定**：`auto_headless`
  - 无头可做的步骤：clearEnemies 后 grantBlessing('r_sword_wave', 1)，设玩家朝右并在前方留 ≥ 120 px 无障碍走廊；单击 KeyJ 触发挥砍，在 projectiles 中按 ownerType==='sword_wave' 找到该弹并逐 tick 记录 x,y,vx,vy 至消失；计算 hypot(vx,vy) 中位数、相邻位置差中位数/最大值与飞行总步数 N_step，对照 v∈[324,336]、max_step<6、N_step∈[19,21]。
  - 人工观察要求：自动判定速度与单步位移即可；人工试玩时补看一项视觉可读性（非阻塞自动结论）：剑气宽度 18 px 从长剑挥砍点到 110 px 终点消失的过程在原速下是否清晰可辨（目标 0.33 s 约 20 帧画面，不应一闪即没或慢到追不上近战第三刀）。
- **证据状态**：设计推导判据，未经 #15 实机验证；本卡只给判据，不预设实测结果；程序现状可能仍为 360（见依据引文），需 #15 先核对 P_cfg

```json
{
  "key": "swordWaveSpeedPx",
  "plainName": "剑气波飞行速度（第二份增补定值 330）",
  "sourceAddendum": "docs/design/tuning-v0.1-addendum-2.json",
  "value": 330,
  "unit": "px/s",
  "tunability": "T",
  "provisional": false,
  "basisSummary": "《core-loop-and-numbers.md》剑气波原文：「飞行距离 **110 px**、宽 **18 px**、穿透 **1** 个敌人」，发射规则「每次近战挥砍额外向前发射 1 道剑气波」；引擎硬约束原文：「最快移动体单步位移 `< 6 px`」与「固定时间步 **`dt = 1/60 s`**（60 Hz）」；长剑攻击间隔原文「**0.42 s**」，参照弹速：短弓「箭速 **320 px/s**，最大射程 **260 px**」、法杖「弹速 **240 px/s**，最大射程 **240 px**」。第二份增补把设计值定为 330 px/s（单步 5.5 px < 6 px，20 tick 飞完 110 px）。注意：程序当前仍可能跑旧值 360——《game/README.md》原文「`swordWaveSpeedPx` | 360 px/s」、`game/src/game/tuning.ts` 引文「swordWaveSpeedPx: 360,」。测前必须确认 #12/#10 已把程序切到 330（读 `getState().patternParams.swordWaveSpeedPx` 核对），否则测到 360 属程序未接入增补而非设计值错误。",
  "basisRefs": [
    {
      "file": "docs/design/core-loop-and-numbers.md",
      "quote": "飞行距离 **110 px**、宽 **18 px**、穿透 **1** 个敌人"
    },
    {
      "file": "docs/design/core-loop-and-numbers.md",
      "quote": "每次近战挥砍额外向前发射 1 道剑气波"
    },
    {
      "file": "docs/design/core-loop-and-numbers.md",
      "quote": "最快移动体单步位移 `< 6 px`"
    },
    {
      "file": "docs/design/core-loop-and-numbers.md",
      "quote": "固定时间步 **`dt = 1/60 s`**（60 Hz）"
    },
    {
      "file": "docs/design/core-loop-and-numbers.md",
      "quote": "**0.42 s**"
    },
    {
      "file": "docs/design/core-loop-and-numbers.md",
      "quote": "箭速 **320 px/s**，最大射程 **260 px**"
    },
    {
      "file": "docs/design/core-loop-and-numbers.md",
      "quote": "弹速 **240 px/s**，最大射程 **240 px**"
    },
    {
      "file": "game/src/game/tuning.ts",
      "quote": "swordWaveSpeedPx: 360,"
    }
  ],
  "basisRange": {
    "min": 262,
    "max": 359,
    "minInclusive": true,
    "maxInclusive": true
  },
  "basisRangeNote": "直接取自第二份增补 entrySuggestedBounds：下界闭区间 262 px/s（由 110 px ÷ 0.42 s ≈ 261.9 px/s 向上取整，保证一道剑气在长剑一刀间隔 0.42 s 内飞完 110 px 射程）；上界严格小于 360 px/s（由单步位移 < 6 px 且 dt = 1/60 s 推出 6 × 60 = 360 px/s），本表用整数闭区间上界 359 px/s 表达严格小于 360，且 359/60 = 5.983 px < 6 px。",
  "metricName": "剑气实测飞行速度 v_wave（来自投射物 vx/vy 合成速度，单位 px/s）及单步位移、飞行寿命",
  "measureUnit": "px/s",
  "measureMethod": "无头模式 `restart(); clearEnemies(); stepFrames(45)`，先读 `getState().patternParams.swordWaveSpeedPx` 记录程序加载值 P_cfg（与实测值分开列）。调 `debug.grantBlessing('r_sword_wave', 1)` 并确认返回 true；把玩家传送到开阔水平线左段（例如 x=60, y=100，确保正前方 120 px 内无内墙、无敌方单位把剑气提前拦截），用 `KeyD` 1 tick 把朝向设为向右（facingX≈1, facingY≈0），记录挥砍前位置 p0。单击 `KeyJ` 一次（keydown 后 `stepFrames(1)` 再 keyup），立即在 `getState().projectiles` 中找 `ownerType === 'sword_wave'` 的新投射物（找不到则说明祝福未授予或武器不是近战，先排查环境再判）。随后每次 `stepFrames(1)` 采样该 id 的 `(x, y, vx, vy)` 直到它从 `projectiles` 数组消失（最多采 40 tick）。计算：v_wave = median(hypot(vx_i, vy_i))；相邻采样点间单步位移 d_k = hypot(x_k − x_{k−1}, y_k − y_{k−1})，取中位数 s_step 与最大值 max_step；总飞行步数 N_step = 首次出现到消失的步进总间隔数（含首 tick 已走的 1 步），总飞行距离估计 D_est = N_step × s_step。",
  "passBand": {
    "min": 324,
    "max": 336,
    "minInclusive": true,
    "maxInclusive": true
  },
  "verdictPass": "v_wave ∈ [324, 336] px/s（围绕设计 330 px/s ± 6 px/s），中位单步位移 s_step ∈ [5.40, 5.60] px 且全程最大单步位移 max_step 严格 < 6 px，总飞行步数 N_step ∈ [19, 21]（20 tick = 110 ÷ 330 标称，±1 tick 量化），对应总飞行距离 D_est ∈ [104, 116] px（围绕射程 110 px），全程不因撞内墙提前消失（若提前消失换无障碍走廊重测）。",
  "verdictTune": "实测 v_wave 未进 [324, 336] px/s，但仍落在 tuneRange [262, 359] px/s 内（例如程序还是旧值以外的中间值 300 或 350，单步仍 < 6 px），或者 P_cfg 仍为旧程序占位值 360（README 原文「`swordWaveSpeedPx` | 360 px/s」）且 #12 应接未接、尚未写入 330——此时判需调值：方向为下调程序值为 330，不需要改玩法设计。",
  "verdictRedesign": "出现任一结构性失效：一、即使 v_wave 在 tuneRange [262, 359] 内，剑气仍频繁在 0.42 s 长剑间隔内无法完成对前方敌人的覆盖（如射程实测因墙体碰撞半径 9 px 被走廊门框大幅截短到 < 60 px，说明瓶颈在碰撞宽度 widthPx 18 与门洞/内墙几何而非飞行速度）；二、要把速度提到 ≥ 360 px/s（单步 ≥ 6 px）才能缓解剑气飞行过慢的问题，这意味着射程或攻击间隔设计本身要改；三、剑气实际运动不沿 facing 直线（出现追踪、偏转或速度逐帧衰减），说明实现未按匀速直线弹处理，需先修实现。",
  "tuneDirection": "下调：当实测 v_wave > 336 px/s（含旧占位 360 px/s 导致单步位移 6.0 px 违反 < 6 px 硬约束）时，向 tuneRange [262, 359] px/s 内下调，目标首选 330 px/s（单步恰好 5.5 px、20 tick 走满 110 px）。上调：当实测 v_wave < 324 px/s 时，向 tuneRange 内上调，首选回到 330 px/s；任何时候不得上调到 ≥ 360 px/s。",
  "tuneRange": {
    "min": 262,
    "max": 359,
    "minInclusive": true,
    "maxInclusive": true
  },
  "automation": {
    "level": "auto_headless",
    "headlessSteps": [
      "clearEnemies 后 grantBlessing('r_sword_wave', 1)，设玩家朝右并在前方留 ≥ 120 px 无障碍走廊",
      "单击 KeyJ 触发挥砍，在 projectiles 中按 ownerType==='sword_wave' 找到该弹并逐 tick 记录 x,y,vx,vy 至消失",
      "计算 hypot(vx,vy) 中位数、相邻位置差中位数/最大值与飞行总步数 N_step，对照 v∈[324,336]、max_step<6、N_step∈[19,21]"
    ],
    "manualObservation": "自动判定速度与单步位移即可；人工试玩时补看一项视觉可读性（非阻塞自动结论）：剑气宽度 18 px 从长剑挥砍点到 110 px 终点消失的过程在原速下是否清晰可辨（目标 0.33 s 约 20 帧画面，不应一闪即没或慢到追不上近战第三刀）。"
  },
  "evidenceStatus": "设计推导判据，未经 #15 实机验证；本卡只给判据，不预设实测结果；程序现状可能仍为 360（见依据引文），需 #15 先核对 P_cfg"
}
```

### 3.10 `heroIdleFrameSec`（主角待机两帧间隔）

- **当前设计取值与单位**：`0.5 s`（tunability=t，provisional=false，来源 `docs/design/tuning-v0.1-addendum.json`）
- **设计依据（含引文）**：《pixel-art-spec.md》原文：「500 ms / 帧」，同行姿态说明原文：「上下 1 像素呼吸」（主角待机为 2 帧循环 `hero_idle_0..1`）。程序引文（game/README.md §8.2 表格）：「主角待机两帧的帧间隔」。实现引文（game/src/game/renderer.ts）：「const f = Math.floor(scene.runTime / PATTERN_PARAMS.heroIdleFrameSec) % 2;」，注意取帧用的是全局 `runTime` 而非角色局部状态计时，因此待机切帧相位不随站立时刻归零，但稳态间隔仍等于 heroIdleFrameSec。
- **依据范围与调值区间推导**：basisRange = `[0.4, 0.7] s`，tuneRange = `[0.45, 0.6] s`。原文给点值 500 ms（0.5 s = 30 tick）。推导依据区间 [0.40, 0.70] s：两帧呼吸是 1 像素的微小起伏，间隔低于 0.40 s（< 24 tick，每秒 > 2.5 次切换、呼吸循环短于 0.8 s）容易与受击闪白或攻击后摇抢视觉注意力；高于 0.70 s（呼吸周期 > 1.4 s）在玩家原地观察房间/读祝福卡时看不出角色有呼吸起伏。
- **测量指标与单位**：主角静止时局部画布图像哈希的换帧间隔中位数 T_idle（单位 s）；判据单位 `s`
- **测量方法**：利用待机时主角位置完全不动、主角精灵框内只有地板与该精灵（无移动位移导致的逐帧哈希变化）这一特性做无头自动测量：清场（clearEnemies），把玩家传送到远离内墙和其它掉落物的空地（x=160, y=100，周围 24×24 px 内无其它动态实体与飘字），松开全部按键不攻击，确认 `player.hurtInvulnTimer === 0`。在 page.evaluate 内写一个局部抓图函数：取主 canvas（逻辑分辨率 320×180，尺寸从 `document.querySelector('canvas')` 读取 width/height 核对），用离屏 2d canvas 调 `drawImage(main, Math.round(p.x)-12, Math.round(p.y)-12, 24, 24, 0, 0, 24, 24)` 后取 `getImageData(0,0,24,24).data` 拼成字符串或计算 FNV-1a 整数哈希。连续每次 `stepFrames(1)` 后计算一次该 24×24 区域哈希，共采 150 tick（2.5 s）。剔除前 2 tick（防传送/挥砍残影），记录哈希发生变化的相邻 tick 间隔（tick 数），取中位数 med_ticks 与最小/最大值，T_idle = med_ticks × dt。
- **判定线（通过带）**：[0.4833, 0.5167] s
  - 通过：T_idle ∈ [29/60, 31/60] s ≈ [0.4833, 0.5167] s（对应中位间隔 29–31 tick，标称 30 tick = 0.5 s ± 1 tick），有效换帧次数 ≥ 4 次，且 90% 以上间隔落在 [29, 31] tick 内（排除个别边界采样偏差），`patternParams.heroIdleFrameSec` = 0.5 ± 1e-6。
  - 需调值：T_idle 不在 [29/60, 31/60] s 内但落在 tuneRange [0.45, 0.60] s 内（即实测中位换帧间隔在约 27–28 或 32–36 tick），说明程序加载值不是 0.5 s 或被设为邻近值，通过把 heroIdleFrameSec 调回 0.5 s（或 tuneRange 内向 0.5 靠拢）即可。
  - 需改设计：出现任一结构性失效：一、待机换帧间隔完全测不出来（静止 150 tick 内哈希变化 0 次，且已排除像素完全一致——若两帧素材本身只差 1 px 透明边被裁掉，需先核对素材 `hero_idle_0/1` 的像素差异）；二、换帧间隔极不规则（相邻间隔在 2–5 tick 与 60 tick 之间乱跳），说明有其它状态（如受击闪烁、冲刺残影、帧计数器 bug）在驱动帧索引；三、为了读出待机动作必须把间隔拉到 tuneRange 之外，说明 `上下 1 像素呼吸` 素材差异太弱，需美术调整素材而非改时间参数。
- **调值方向与允许区间**：允许区间 `[0.45, 0.6] s`（须落在依据范围 `[0.4, 0.7]` 内）。下调：T_idle > 31/60 s（待机半秒多才动一下、角色看起来僵住）时，在 tuneRange [0.45, 0.60] s 内下调，步长每次 0.025 s（约 1.5 tick）。上调：T_idle < 29/60 s（待机两帧抖动频率偏高、比敌人动作还急）时，在 tuneRange 内上调，步长每次 0.025 s。
- **能否自动判定**：`auto_headless`
  - 无头可做的步骤：clearEnemies 后把玩家放在空旷点静止，确认无敌计时归零、无输入；每 stepFrames(1) 用离屏 canvas 裁切玩家周围 24×24 区域算像素哈希，共 150 tick；求相邻哈希变化间隔的中位数乘 dt 得 T_idle，并统计落在 29–31 tick 的间隔占比 ≥ 90%。
  - 人工观察要求：本项可由局部画布哈希自动判定；人工复核时直接观察站立不动的主角胸口/身体轮廓，应看到约每半秒一次、上下 1 像素幅度的平缓呼吸，且呼吸节奏不会被角色站立前做了什么动作改变周期长度。
- **证据状态**：设计推导判据，未经 #15 实机验证；本卡只给判据，不预设实测结果

```json
{
  "key": "heroIdleFrameSec",
  "plainName": "主角待机两帧间隔",
  "sourceAddendum": "docs/design/tuning-v0.1-addendum.json",
  "value": 0.5,
  "unit": "s",
  "tunability": "t",
  "provisional": false,
  "basisSummary": "《pixel-art-spec.md》原文：「500 ms / 帧」，同行姿态说明原文：「上下 1 像素呼吸」（主角待机为 2 帧循环 `hero_idle_0..1`）。程序引文（game/README.md §8.2 表格）：「主角待机两帧的帧间隔」。实现引文（game/src/game/renderer.ts）：「const f = Math.floor(scene.runTime / PATTERN_PARAMS.heroIdleFrameSec) % 2;」，注意取帧用的是全局 `runTime` 而非角色局部状态计时，因此待机切帧相位不随站立时刻归零，但稳态间隔仍等于 heroIdleFrameSec。",
  "basisRefs": [
    {
      "file": "docs/art/pixel-art-spec.md",
      "quote": "500 ms / 帧"
    },
    {
      "file": "docs/art/pixel-art-spec.md",
      "quote": "上下 1 像素呼吸"
    },
    {
      "file": "game/README.md",
      "quote": "主角待机两帧的帧间隔"
    },
    {
      "file": "game/src/game/renderer.ts",
      "quote": "const f = Math.floor(scene.runTime / PATTERN_PARAMS.heroIdleFrameSec) % 2;"
    }
  ],
  "basisRange": {
    "min": 0.4,
    "max": 0.7,
    "minInclusive": true,
    "maxInclusive": true
  },
  "basisRangeNote": "原文给点值 500 ms（0.5 s = 30 tick）。推导依据区间 [0.40, 0.70] s：两帧呼吸是 1 像素的微小起伏，间隔低于 0.40 s（< 24 tick，每秒 > 2.5 次切换、呼吸循环短于 0.8 s）容易与受击闪白或攻击后摇抢视觉注意力；高于 0.70 s（呼吸周期 > 1.4 s）在玩家原地观察房间/读祝福卡时看不出角色有呼吸起伏。",
  "metricName": "主角静止时局部画布图像哈希的换帧间隔中位数 T_idle（单位 s）",
  "measureUnit": "s",
  "measureMethod": "利用待机时主角位置完全不动、主角精灵框内只有地板与该精灵（无移动位移导致的逐帧哈希变化）这一特性做无头自动测量：清场（clearEnemies），把玩家传送到远离内墙和其它掉落物的空地（x=160, y=100，周围 24×24 px 内无其它动态实体与飘字），松开全部按键不攻击，确认 `player.hurtInvulnTimer === 0`。在 page.evaluate 内写一个局部抓图函数：取主 canvas（逻辑分辨率 320×180，尺寸从 `document.querySelector('canvas')` 读取 width/height 核对），用离屏 2d canvas 调 `drawImage(main, Math.round(p.x)-12, Math.round(p.y)-12, 24, 24, 0, 0, 24, 24)` 后取 `getImageData(0,0,24,24).data` 拼成字符串或计算 FNV-1a 整数哈希。连续每次 `stepFrames(1)` 后计算一次该 24×24 区域哈希，共采 150 tick（2.5 s）。剔除前 2 tick（防传送/挥砍残影），记录哈希发生变化的相邻 tick 间隔（tick 数），取中位数 med_ticks 与最小/最大值，T_idle = med_ticks × dt。",
  "passBand": {
    "min": 0.48333333333333334,
    "max": 0.5166666666666666,
    "minInclusive": true,
    "maxInclusive": true
  },
  "verdictPass": "T_idle ∈ [29/60, 31/60] s ≈ [0.4833, 0.5167] s（对应中位间隔 29–31 tick，标称 30 tick = 0.5 s ± 1 tick），有效换帧次数 ≥ 4 次，且 90% 以上间隔落在 [29, 31] tick 内（排除个别边界采样偏差），`patternParams.heroIdleFrameSec` = 0.5 ± 1e-6。",
  "verdictTune": "T_idle 不在 [29/60, 31/60] s 内但落在 tuneRange [0.45, 0.60] s 内（即实测中位换帧间隔在约 27–28 或 32–36 tick），说明程序加载值不是 0.5 s 或被设为邻近值，通过把 heroIdleFrameSec 调回 0.5 s（或 tuneRange 内向 0.5 靠拢）即可。",
  "verdictRedesign": "出现任一结构性失效：一、待机换帧间隔完全测不出来（静止 150 tick 内哈希变化 0 次，且已排除像素完全一致——若两帧素材本身只差 1 px 透明边被裁掉，需先核对素材 `hero_idle_0/1` 的像素差异）；二、换帧间隔极不规则（相邻间隔在 2–5 tick 与 60 tick 之间乱跳），说明有其它状态（如受击闪烁、冲刺残影、帧计数器 bug）在驱动帧索引；三、为了读出待机动作必须把间隔拉到 tuneRange 之外，说明 `上下 1 像素呼吸` 素材差异太弱，需美术调整素材而非改时间参数。",
  "tuneDirection": "下调：T_idle > 31/60 s（待机半秒多才动一下、角色看起来僵住）时，在 tuneRange [0.45, 0.60] s 内下调，步长每次 0.025 s（约 1.5 tick）。上调：T_idle < 29/60 s（待机两帧抖动频率偏高、比敌人动作还急）时，在 tuneRange 内上调，步长每次 0.025 s。",
  "tuneRange": {
    "min": 0.45,
    "max": 0.6,
    "minInclusive": true,
    "maxInclusive": true
  },
  "automation": {
    "level": "auto_headless",
    "headlessSteps": [
      "clearEnemies 后把玩家放在空旷点静止，确认无敌计时归零、无输入",
      "每 stepFrames(1) 用离屏 canvas 裁切玩家周围 24×24 区域算像素哈希，共 150 tick",
      "求相邻哈希变化间隔的中位数乘 dt 得 T_idle，并统计落在 29–31 tick 的间隔占比 ≥ 90%"
    ],
    "manualObservation": "本项可由局部画布哈希自动判定；人工复核时直接观察站立不动的主角胸口/身体轮廓，应看到约每半秒一次、上下 1 像素幅度的平缓呼吸，且呼吸节奏不会被角色站立前做了什么动作改变周期长度。"
  },
  "evidenceStatus": "设计推导判据，未经 #15 实机验证；本卡只给判据，不预设实测结果"
}
```

### 3.11 `heroWalkFrameSec`（主角行走四帧间隔）

- **当前设计取值与单位**：`0.12 s`（tunability=t，provisional=false，来源 `docs/design/tuning-v0.1-addendum.json`）
- **设计依据（含引文）**：《pixel-art-spec.md》原文：「120 ms / 帧」，同行给出四帧外观定义原文：「0 左腿前跨、1 双腿分开、2 右腿前跨、3 双腿并拢；四帧姿态互不相同，也不与待机帧重复」。《game/README.md》§8.2 原文：「主角行走四帧的帧间隔」。实现引文（game/src/game/renderer.ts）：「const f = Math.floor(p.walkCycle / PATTERN_PARAMS.heroWalkFrameSec) % 4;」与（game/src/game/scene.ts）「if (moveLen > 0.1) p.walkCycle += dt;」。为什么不能纯无头用画布哈希测：移动时主角坐标每 tick 变化（105 px/s ÷ 60 ≈ 1.75 px/tick，取整后每 1–2 tick 平移 1 px），整框像素哈希几乎每 tick 都变，无法与换帧区分；且 `getState()` 快照不暴露当前绘制的精灵帧 key。故本键数值加载可自动核对，画面换帧节奏必须人工看逐帧录屏判定。
- **依据范围与调值区间推导**：basisRange = `[0.0571, 0.1333] s`，tuneRange = `[0.1, 0.13] s`。原文给点值 120 ms（0.12 s = 7.2 tick）。推导依据区间由「迈步循环与位移匹配、不滑步不碎步」反推：玩家步速 105 px/s（tuning player.moveSpeedPx=105），4 帧一个完整迈步循环若对应位移约 1.5–3.5 格（24–56 px），则循环周期 T_cycle ∈ [24/105, 56/105] = [0.2286, 0.5333] s，单帧时长 T = T_cycle / 4 ∈ [0.0571, 0.1333] s，四舍五入后取 basisRange = [0.0571, 0.1333] s（0.12 s 在区间内偏上段，符合像素小人小碎步特征）。
- **测量指标与单位**：连续行走中四姿态切换间隔的平均帧间隔 T_walk（单位 s，人工逐帧读录屏）；判据单位 `s`
- **测量方法**：人工试玩（#15 执行人员或指派观察员）配合 60 fps 录屏：桌面端打开无头不可见也可用真实浏览器窗口，关闭触控按钮遮挡主角的位置或保证主角居中，清出一条长直走廊（或宽阔房间），按住 `KeyD`（或移动键持续向一个方向，到头前转向平行走廊来回走，转向瞬间的那 1 帧间隔单独标记跳过）。录制 ≥ 3 s 的 60 fps 视频（必须确认录制帧率真实为 60 fps，无丢帧；若录屏工具丢帧，改用逐帧截图或记录每帧时间戳按帧时间戳差值算）。逐帧回放，按 pixel-art-spec 四姿态定义（左腿前跨 → 双腿分开 → 右腿前跨 → 双腿并拢）识别每一次精灵姿态切换的视频帧序号，记相邻切换的视频帧序号差 n_i（1 视频帧在 60 fps 无丢帧时 = 1 逻辑 tick = 1/60 s）。采集至少 10 个连续切换间隔 n_1..n_10，计算平均间隔帧数 N_avg = mean(n_i)，换算 T_walk = N_avg × (1/60) s。同时自动读一次 `getState().patternParams.heroWalkFrameSec` 确认参数加载值。
- **判定线（通过带）**：[0.115, 0.125] s
  - 通过：平均间隔换算 T_walk ∈ [0.115, 0.125] s（对应 N_avg ∈ [6.9, 7.5] 帧，标称 7.2 帧），且 ≥ 80% 的单次间隔 n_i 为 7 或 8 帧（因 0.12 s = 7.2 tick，理论序列以 7、7、7、7、8 循环为主），未混入连续的 3–4 帧或 12 帧以上的异常间隔；`patternParams.heroWalkFrameSec` = 0.12 ± 1e-6 s。
  - 需调值：N_avg 对应的 T_walk 未落在 [0.115, 0.125] s 内，但落在 tuneRange [0.10, 0.13] s 内（对应平均约 6.0–6.8 帧或 7.6–7.8 帧），例如视觉步伐比实际位移略碎或略拖，但仍保持四帧顺序不乱，可通过把 heroWalkFrameSec 调回 0.12 s（或在 tuneRange 内向 0.12 调整）解决。
  - 需改设计：出现任一结构性失效：一、T_walk 在 tuneRange [0.10, 0.13] s 外，或调到区间两端仍出现步伐与移速明显脱节（要么在原地快速倒腾小腿像滑步，要么跨出 3 格以上才换一步）；二、四帧循环顺序不固定（出现跳帧漏姿态，如 0 → 2 → 1，或经常两帧合并），说明渲染取帧除数或 walkCycle 累加逻辑有 bug；三、停下不动后仍按行走帧继续循环或卡住四帧中的中间姿态且超过 0.13 s 不切换（idle/walk 状态判定问题而非帧时长参数）。
- **调值方向与允许区间**：允许区间 `[0.1, 0.13] s`（须落在依据范围 `[0.0571, 0.1333]` 内）。下调：人工实测 T_walk > 0.125 s（N_avg > 7.5 帧，迈步偏慢、看起来像脚底抹油滑着走）时，在 tuneRange [0.10, 0.13] s 内下调，步长每次约 1 帧（0.0167 s，候选值 1/60≈0.0167 的整数倍或 0.11 s）。上调：人工实测 T_walk < 0.115 s（N_avg < 6.9 帧，小腿倒腾过快、四帧姿态来不及看清）时，在 tuneRange 内上调，步长每次约 1 帧；每次调整后必须重录一段 ≥ 2 s 行走视频复核均值。
- **能否自动判定**：`manual_playtest`
  - 无头可做的步骤：无头只能做前置核对：读 getState().patternParams.heroWalkFrameSec 是否等于 0.12±1e-6，并确认移动时 player.x/y 位移对应移速约 105 px/s；无头无法从快照拿到当前绘制精灵帧 key，且移动使整框像素哈希逐帧改变，故本项最终通过/调值结论必须由人工逐帧读 60 fps 录屏给出。
  - 人工观察要求：需人工试玩观察：主角在平地持续跑动时的四姿态顺序是否为「左腿前跨 → 双腿分开 → 右腿前跨 → 双腿并拢」循环，逐帧数每个姿态停留的视频帧数（目标多数为 7–8 帧、平均 7.2 帧），并同步观察脚步切换频率是否与角色在地面上平移的步幅匹配（不出现明显原地踏步滑步或跨步过大）。
- **证据状态**：设计推导判据，未经 #15 实机与人工试玩验证；画面帧节奏部分本卡无运行时实测

```json
{
  "key": "heroWalkFrameSec",
  "plainName": "主角行走四帧间隔",
  "sourceAddendum": "docs/design/tuning-v0.1-addendum.json",
  "value": 0.12,
  "unit": "s",
  "tunability": "t",
  "provisional": false,
  "basisSummary": "《pixel-art-spec.md》原文：「120 ms / 帧」，同行给出四帧外观定义原文：「0 左腿前跨、1 双腿分开、2 右腿前跨、3 双腿并拢；四帧姿态互不相同，也不与待机帧重复」。《game/README.md》§8.2 原文：「主角行走四帧的帧间隔」。实现引文（game/src/game/renderer.ts）：「const f = Math.floor(p.walkCycle / PATTERN_PARAMS.heroWalkFrameSec) % 4;」与（game/src/game/scene.ts）「if (moveLen > 0.1) p.walkCycle += dt;」。为什么不能纯无头用画布哈希测：移动时主角坐标每 tick 变化（105 px/s ÷ 60 ≈ 1.75 px/tick，取整后每 1–2 tick 平移 1 px），整框像素哈希几乎每 tick 都变，无法与换帧区分；且 `getState()` 快照不暴露当前绘制的精灵帧 key。故本键数值加载可自动核对，画面换帧节奏必须人工看逐帧录屏判定。",
  "basisRefs": [
    {
      "file": "docs/art/pixel-art-spec.md",
      "quote": "120 ms / 帧"
    },
    {
      "file": "docs/art/pixel-art-spec.md",
      "quote": "0 左腿前跨、1 双腿分开、2 右腿前跨、3 双腿并拢；四帧姿态互不相同，也不与待机帧重复"
    },
    {
      "file": "game/README.md",
      "quote": "主角行走四帧的帧间隔"
    },
    {
      "file": "game/src/game/renderer.ts",
      "quote": "const f = Math.floor(p.walkCycle / PATTERN_PARAMS.heroWalkFrameSec) % 4;"
    }
  ],
  "basisRange": {
    "min": 0.0571,
    "max": 0.1333,
    "minInclusive": true,
    "maxInclusive": true
  },
  "basisRangeNote": "原文给点值 120 ms（0.12 s = 7.2 tick）。推导依据区间由「迈步循环与位移匹配、不滑步不碎步」反推：玩家步速 105 px/s（tuning player.moveSpeedPx=105），4 帧一个完整迈步循环若对应位移约 1.5–3.5 格（24–56 px），则循环周期 T_cycle ∈ [24/105, 56/105] = [0.2286, 0.5333] s，单帧时长 T = T_cycle / 4 ∈ [0.0571, 0.1333] s，四舍五入后取 basisRange = [0.0571, 0.1333] s（0.12 s 在区间内偏上段，符合像素小人小碎步特征）。",
  "metricName": "连续行走中四姿态切换间隔的平均帧间隔 T_walk（单位 s，人工逐帧读录屏）",
  "measureUnit": "s",
  "measureMethod": "人工试玩（#15 执行人员或指派观察员）配合 60 fps 录屏：桌面端打开无头不可见也可用真实浏览器窗口，关闭触控按钮遮挡主角的位置或保证主角居中，清出一条长直走廊（或宽阔房间），按住 `KeyD`（或移动键持续向一个方向，到头前转向平行走廊来回走，转向瞬间的那 1 帧间隔单独标记跳过）。录制 ≥ 3 s 的 60 fps 视频（必须确认录制帧率真实为 60 fps，无丢帧；若录屏工具丢帧，改用逐帧截图或记录每帧时间戳按帧时间戳差值算）。逐帧回放，按 pixel-art-spec 四姿态定义（左腿前跨 → 双腿分开 → 右腿前跨 → 双腿并拢）识别每一次精灵姿态切换的视频帧序号，记相邻切换的视频帧序号差 n_i（1 视频帧在 60 fps 无丢帧时 = 1 逻辑 tick = 1/60 s）。采集至少 10 个连续切换间隔 n_1..n_10，计算平均间隔帧数 N_avg = mean(n_i)，换算 T_walk = N_avg × (1/60) s。同时自动读一次 `getState().patternParams.heroWalkFrameSec` 确认参数加载值。",
  "passBand": {
    "min": 0.115,
    "max": 0.125,
    "minInclusive": true,
    "maxInclusive": true
  },
  "verdictPass": "平均间隔换算 T_walk ∈ [0.115, 0.125] s（对应 N_avg ∈ [6.9, 7.5] 帧，标称 7.2 帧），且 ≥ 80% 的单次间隔 n_i 为 7 或 8 帧（因 0.12 s = 7.2 tick，理论序列以 7、7、7、7、8 循环为主），未混入连续的 3–4 帧或 12 帧以上的异常间隔；`patternParams.heroWalkFrameSec` = 0.12 ± 1e-6 s。",
  "verdictTune": "N_avg 对应的 T_walk 未落在 [0.115, 0.125] s 内，但落在 tuneRange [0.10, 0.13] s 内（对应平均约 6.0–6.8 帧或 7.6–7.8 帧），例如视觉步伐比实际位移略碎或略拖，但仍保持四帧顺序不乱，可通过把 heroWalkFrameSec 调回 0.12 s（或在 tuneRange 内向 0.12 调整）解决。",
  "verdictRedesign": "出现任一结构性失效：一、T_walk 在 tuneRange [0.10, 0.13] s 外，或调到区间两端仍出现步伐与移速明显脱节（要么在原地快速倒腾小腿像滑步，要么跨出 3 格以上才换一步）；二、四帧循环顺序不固定（出现跳帧漏姿态，如 0 → 2 → 1，或经常两帧合并），说明渲染取帧除数或 walkCycle 累加逻辑有 bug；三、停下不动后仍按行走帧继续循环或卡住四帧中的中间姿态且超过 0.13 s 不切换（idle/walk 状态判定问题而非帧时长参数）。",
  "tuneDirection": "下调：人工实测 T_walk > 0.125 s（N_avg > 7.5 帧，迈步偏慢、看起来像脚底抹油滑着走）时，在 tuneRange [0.10, 0.13] s 内下调，步长每次约 1 帧（0.0167 s，候选值 1/60≈0.0167 的整数倍或 0.11 s）。上调：人工实测 T_walk < 0.115 s（N_avg < 6.9 帧，小腿倒腾过快、四帧姿态来不及看清）时，在 tuneRange 内上调，步长每次约 1 帧；每次调整后必须重录一段 ≥ 2 s 行走视频复核均值。",
  "tuneRange": {
    "min": 0.1,
    "max": 0.13,
    "minInclusive": true,
    "maxInclusive": true
  },
  "automation": {
    "level": "manual_playtest",
    "headlessSteps": [
      "无头只能做前置核对：读 getState().patternParams.heroWalkFrameSec 是否等于 0.12±1e-6，并确认移动时 player.x/y 位移对应移速约 105 px/s",
      "无头无法从快照拿到当前绘制精灵帧 key，且移动使整框像素哈希逐帧改变，故本项最终通过/调值结论必须由人工逐帧读 60 fps 录屏给出"
    ],
    "manualObservation": "需人工试玩观察：主角在平地持续跑动时的四姿态顺序是否为「左腿前跨 → 双腿分开 → 右腿前跨 → 双腿并拢」循环，逐帧数每个姿态停留的视频帧数（目标多数为 7–8 帧、平均 7.2 帧），并同步观察脚步切换频率是否与角色在地面上平移的步幅匹配（不出现明显原地踏步滑步或跨步过大）。"
  },
  "evidenceStatus": "设计推导判据，未经 #15 实机与人工试玩验证；画面帧节奏部分本卡无运行时实测"
}
```

### 3.12 `enemyFrameSec`（敌人两帧循环间隔）

- **当前设计取值与单位**：`0.3 s`（tunability=t，provisional=false，来源 `docs/design/tuning-v0.1-addendum.json`）
- **设计依据（含引文）**：《pixel-art-spec.md》原文：「300 ms / 帧」，同行敌人外观变化原文：「史莱姆、骷髅整体下沉 1 像素（史莱姆两帧整体上移 1 像素，底边仍留 1 像素透明边）；蝙蝠扇翅；幽灵火苗摆动」。《game/README.md》§8.2 原文：「敌人两帧的帧间隔」。实现引文（game/src/game/renderer.ts）：「const frame = Math.floor(e.animTime / PATTERN_PARAMS.enemyFrameSec) % 2;」，以及（game/src/game/scene.ts）「e.animTime += dt;」（只要敌人生存就持续累加，不区分 chase/windup）。需人工看录屏的原因：敌人移动时精灵框像素位置逐 tick 平移、windup 期间还有每 4 tick 一次的白色闪烁遮罩（引文见 renderer：「e.state === 'windup' && Math.floor(scene.tickCount / 4) % 2 === 0」），像素哈希法会被位移和闪白污染，故须由人眼在非闪白片段里按姿态变化数帧。
- **依据范围与调值区间推导**：basisRange = `[0.2, 0.4] s`，tuneRange = `[0.25, 0.35] s`。原文给点值 300 ms（0.3 s = 18 tick，两帧完整循环 0.6 s）。推导依据区间 [0.20, 0.40] s：下界 0.20 s 时完整两帧循环 0.40 s，恰好与史莱姆 0.40 s 前摇同长，再短会让追击蠕动与前摇蓄力节奏难以区分；上界 0.40 s 时完整循环 0.80 s，在肉鸽快节奏小房间交战中再慢敌人会像静态贴图滑行。
- **测量指标与单位**：非闪白、非受击片段中敌人两姿态互换间隔的中位数 T_enemy（单位 s）；判据单位 `s`
- **测量方法**：人工试玩配合 60 fps 录屏逐帧数帧：在测试房间内只保留一只目标敌人（推荐用蝙蝠，扇翅上下两姿态对比最明显；若测史莱姆，看底部像素整体上下 1 px 的交替），玩家保持距离走位风筝（不攻击该敌人，避免 `hurtTimer` 受击白闪叠加；若被摸一下导致画面闪白，把闪白前后各 0.2 s 片段整段剔除）。录制约 5 s 的 60 fps 无丢帧视频。逐帧回放并只取该敌人处于普通移动/追击状态、且外观未进入白色闪烁遮罩的连续片段（连续 ≥ 1.5 s 无闪白片段），识别相邻两次两姿态互换（蝙蝠翅膀抬起 ↔ 翅膀落下，或史莱姆整体上移 1 px ↔ 下沉 1 px）之间的视频帧数 n_i，取至少 5 个有效间隔的中位数 med_frames，换算 T_enemy = med_frames × (1/60) s。注意两点防误判：一、windup 白色闪烁的 4 tick 一亮一灭不是两帧姿态切换，必须跳过闪白段；二、史莱姆 windup 压扁高度变化属于前摇特效不是本循环换帧，统计段须避开压扁前摇期或只数扇翅（蝙蝠不压扁高度，但同样避开闪白）。无头侧同步核对 `getState().patternParams.enemyFrameSec`。
- **判定线（通过带）**：[0.2833, 0.3167] s
  - 通过：非闪白片段的姿态互换间隔中位数 T_enemy ∈ [17/60, 19/60] s ≈ [0.2833, 0.3167] s（对应 17–19 帧，标称 18 帧 = 0.3 s），且 ≥ 80% 的单次间隔 n_i 落在 [17, 19] 帧之间，`patternParams.enemyFrameSec` = 0.3 ± 1e-6 s。
  - 需调值：T_enemy 未落在 [0.2833, 0.3167] s 内，但落在 tuneRange [0.25, 0.35] s 内（对应中位间隔约 15–16 帧或 20–21 帧），说明当前值偏快或偏慢了一点但仍能稳定循环，通过把 enemyFrameSec 调回 0.30 s（或 tuneRange 内向 0.30 靠拢）即可解决。
  - 需改设计：出现任一结构性失效：一、T_enemy 落在 tuneRange [0.25, 0.35] s 之外（例如快于 0.25 s 显得敌人抽搐，或慢于 0.35 s 完全看不出活着在动）；二、非闪白段里出现大量 4 帧间隔的「换帧」（说明把 4 tick 闪烁或另一种动画计时混进了 animTime，需查渲染分支），或长时间卡死在同一姿态不动（超过 1 s 不变）而移动正常；三、Boss 或精英怪因共用此全局参数出现体型放大后动画节奏违和且无法靠调这一全局值同时兼顾大小怪（届时需改设计拆分普通/精英/Boss 帧间隔字段）。
- **调值方向与允许区间**：允许区间 `[0.25, 0.35] s`（须落在依据范围 `[0.2, 0.4]` 内）。下调：T_enemy > 0.3167 s（敌人两帧切换拖沓、看起来像平移贴纸）时，在 tuneRange [0.25, 0.35] s 内下调，步长每次约 0.025 s（1.5 tick，优先选整数 tick 值如 17/60 s）。上调：T_enemy < 0.2833 s（切换过急、翅膀或身体抖动过快看不清两帧）时，在 tuneRange 内上调，步长每次约 0.025 s（优先选整数 tick 值如 19/60 s）。
- **能否自动判定**：`manual_playtest`
  - 无头可做的步骤：无头前置核对：getState().patternParams.enemyFrameSec 是否等于 0.3±1e-6；因 windup 4 tick 闪白与移动位移会污染画布哈希且快照无 sprite frame 字段，画面换帧周期由人工在无闪白 60 fps 录屏片段中数姿态切换帧间隔得出。
  - 人工观察要求：需人工试玩观察：在风筝拉扯、不攻击敌人的前提下，看敌人（优先蝙蝠看扇翅、其次史莱姆看身体整体上下 1 像素）两姿态交替的间隔，逐帧数帧数；特别留意不要把前摇白闪（一亮一灭）当成换帧，若玩家分不清白闪与换帧，先看非前摇的直线追击阶段录屏。
- **证据状态**：设计推导判据，未经 #15 实机与人工试玩验证；画面帧节奏部分本卡无运行时实测

```json
{
  "key": "enemyFrameSec",
  "plainName": "敌人两帧循环间隔",
  "sourceAddendum": "docs/design/tuning-v0.1-addendum.json",
  "value": 0.3,
  "unit": "s",
  "tunability": "t",
  "provisional": false,
  "basisSummary": "《pixel-art-spec.md》原文：「300 ms / 帧」，同行敌人外观变化原文：「史莱姆、骷髅整体下沉 1 像素（史莱姆两帧整体上移 1 像素，底边仍留 1 像素透明边）；蝙蝠扇翅；幽灵火苗摆动」。《game/README.md》§8.2 原文：「敌人两帧的帧间隔」。实现引文（game/src/game/renderer.ts）：「const frame = Math.floor(e.animTime / PATTERN_PARAMS.enemyFrameSec) % 2;」，以及（game/src/game/scene.ts）「e.animTime += dt;」（只要敌人生存就持续累加，不区分 chase/windup）。需人工看录屏的原因：敌人移动时精灵框像素位置逐 tick 平移、windup 期间还有每 4 tick 一次的白色闪烁遮罩（引文见 renderer：「e.state === 'windup' && Math.floor(scene.tickCount / 4) % 2 === 0」），像素哈希法会被位移和闪白污染，故须由人眼在非闪白片段里按姿态变化数帧。",
  "basisRefs": [
    {
      "file": "docs/art/pixel-art-spec.md",
      "quote": "300 ms / 帧"
    },
    {
      "file": "docs/art/pixel-art-spec.md",
      "quote": "史莱姆、骷髅整体下沉 1 像素（史莱姆两帧整体上移 1 像素，底边仍留 1 像素透明边）；蝙蝠扇翅；幽灵火苗摆动"
    },
    {
      "file": "game/README.md",
      "quote": "敌人两帧的帧间隔"
    },
    {
      "file": "game/src/game/renderer.ts",
      "quote": "const frame = Math.floor(e.animTime / PATTERN_PARAMS.enemyFrameSec) % 2;"
    },
    {
      "file": "game/src/game/scene.ts",
      "quote": "e.animTime += dt;"
    },
    {
      "file": "game/src/game/renderer.ts",
      "quote": "e.state === 'windup' && Math.floor(scene.tickCount / 4) % 2 === 0"
    }
  ],
  "basisRange": {
    "min": 0.2,
    "max": 0.4,
    "minInclusive": true,
    "maxInclusive": true
  },
  "basisRangeNote": "原文给点值 300 ms（0.3 s = 18 tick，两帧完整循环 0.6 s）。推导依据区间 [0.20, 0.40] s：下界 0.20 s 时完整两帧循环 0.40 s，恰好与史莱姆 0.40 s 前摇同长，再短会让追击蠕动与前摇蓄力节奏难以区分；上界 0.40 s 时完整循环 0.80 s，在肉鸽快节奏小房间交战中再慢敌人会像静态贴图滑行。",
  "metricName": "非闪白、非受击片段中敌人两姿态互换间隔的中位数 T_enemy（单位 s）",
  "measureUnit": "s",
  "measureMethod": "人工试玩配合 60 fps 录屏逐帧数帧：在测试房间内只保留一只目标敌人（推荐用蝙蝠，扇翅上下两姿态对比最明显；若测史莱姆，看底部像素整体上下 1 px 的交替），玩家保持距离走位风筝（不攻击该敌人，避免 `hurtTimer` 受击白闪叠加；若被摸一下导致画面闪白，把闪白前后各 0.2 s 片段整段剔除）。录制约 5 s 的 60 fps 无丢帧视频。逐帧回放并只取该敌人处于普通移动/追击状态、且外观未进入白色闪烁遮罩的连续片段（连续 ≥ 1.5 s 无闪白片段），识别相邻两次两姿态互换（蝙蝠翅膀抬起 ↔ 翅膀落下，或史莱姆整体上移 1 px ↔ 下沉 1 px）之间的视频帧数 n_i，取至少 5 个有效间隔的中位数 med_frames，换算 T_enemy = med_frames × (1/60) s。注意两点防误判：一、windup 白色闪烁的 4 tick 一亮一灭不是两帧姿态切换，必须跳过闪白段；二、史莱姆 windup 压扁高度变化属于前摇特效不是本循环换帧，统计段须避开压扁前摇期或只数扇翅（蝙蝠不压扁高度，但同样避开闪白）。无头侧同步核对 `getState().patternParams.enemyFrameSec`。",
  "passBand": {
    "min": 0.2833333333333333,
    "max": 0.31666666666666665,
    "minInclusive": true,
    "maxInclusive": true
  },
  "verdictPass": "非闪白片段的姿态互换间隔中位数 T_enemy ∈ [17/60, 19/60] s ≈ [0.2833, 0.3167] s（对应 17–19 帧，标称 18 帧 = 0.3 s），且 ≥ 80% 的单次间隔 n_i 落在 [17, 19] 帧之间，`patternParams.enemyFrameSec` = 0.3 ± 1e-6 s。",
  "verdictTune": "T_enemy 未落在 [0.2833, 0.3167] s 内，但落在 tuneRange [0.25, 0.35] s 内（对应中位间隔约 15–16 帧或 20–21 帧），说明当前值偏快或偏慢了一点但仍能稳定循环，通过把 enemyFrameSec 调回 0.30 s（或 tuneRange 内向 0.30 靠拢）即可解决。",
  "verdictRedesign": "出现任一结构性失效：一、T_enemy 落在 tuneRange [0.25, 0.35] s 之外（例如快于 0.25 s 显得敌人抽搐，或慢于 0.35 s 完全看不出活着在动）；二、非闪白段里出现大量 4 帧间隔的「换帧」（说明把 4 tick 闪烁或另一种动画计时混进了 animTime，需查渲染分支），或长时间卡死在同一姿态不动（超过 1 s 不变）而移动正常；三、Boss 或精英怪因共用此全局参数出现体型放大后动画节奏违和且无法靠调这一全局值同时兼顾大小怪（届时需改设计拆分普通/精英/Boss 帧间隔字段）。",
  "tuneDirection": "下调：T_enemy > 0.3167 s（敌人两帧切换拖沓、看起来像平移贴纸）时，在 tuneRange [0.25, 0.35] s 内下调，步长每次约 0.025 s（1.5 tick，优先选整数 tick 值如 17/60 s）。上调：T_enemy < 0.2833 s（切换过急、翅膀或身体抖动过快看不清两帧）时，在 tuneRange 内上调，步长每次约 0.025 s（优先选整数 tick 值如 19/60 s）。",
  "tuneRange": {
    "min": 0.25,
    "max": 0.35,
    "minInclusive": true,
    "maxInclusive": true
  },
  "automation": {
    "level": "manual_playtest",
    "headlessSteps": [
      "无头前置核对：getState().patternParams.enemyFrameSec 是否等于 0.3±1e-6",
      "因 windup 4 tick 闪白与移动位移会污染画布哈希且快照无 sprite frame 字段，画面换帧周期由人工在无闪白 60 fps 录屏片段中数姿态切换帧间隔得出"
    ],
    "manualObservation": "需人工试玩观察：在风筝拉扯、不攻击敌人的前提下，看敌人（优先蝙蝠看扇翅、其次史莱姆看身体整体上下 1 像素）两姿态交替的间隔，逐帧数帧数；特别留意不要把前摇白闪（一亮一灭）当成换帧，若玩家分不清白闪与换帧，先看非前摇的直线追击阶段录屏。"
  },
  "evidenceStatus": "设计推导判据，未经 #15 实机与人工试玩验证；画面帧节奏部分本卡无运行时实测"
}
```

## 4. 人工试玩与限制（未覆盖项）

### 4.1 必须人工参与才能给出最终结论的条目（2 项）

本表 12 项中，**2 项为 `manual_playtest`**：

1. **`heroWalkFrameSec`**（当前 0.12 s）：原因——`getState()` 不返回当前绘制的精灵帧编号，且主角移动时每 tick 位置改变约 1.75 px，画布局部像素哈希几乎逐 tick 都变，无头无法仅凭像素哈希分辨「位移导致的像素变化」与「换帧导致的像素变化」。**人工试玩观察什么**：在 ≥ 3 s 的 60 fps 无丢帧录屏里逐帧看四姿态顺序是否为「左腿前跨 → 双腿分开 → 右腿前跨 → 双腿并拢」，数每次姿态切换相隔的视频帧数 n_i，要求至少 10 个间隔平均换算值落在 [0.115, 0.125] s（约 7.2 帧）、≥80% 间隔为 7 或 8 帧，同时观察是否有原地滑步或跨步脱节。
2. **`enemyFrameSec`**（当前 0.3 s）：原因——敌人 `animTime` 持续累加，前摇时有每 4 tick 一次的白色遮罩闪烁，史莱姆前摇还额外压扁高度（drawH 从 16 变 12），这些像素变化都会污染自动哈希判定，且快照无帧索引。**人工试玩观察什么**：在不攻击敌人（避免受击白闪）、风筝其追击的状态下录 ≥ 5 s 60 fps 视频，只在无闪白的追击片段数两姿态切换（优先蝙蝠扇翅起落，其次史莱姆整体上下 1 px）的间隔帧数，要求至少 5 个间隔中位数落在 [17/60, 19/60] s（17–19 帧），并排除把 4 tick 前摇闪白误当成换帧。

### 4.2 其余 10 项的自动化边界

其余 10 项均为 `auto_headless`：本键的通过/需调值/需改设计判定不依赖人工主观判断，但每条 `automation.manualObservation` 仍写了一项人工试玩时可顺带观察的现象（供 #15 全局复盘与交叉核对参考，不阻塞该键自动结论）。

### 4.3 未覆盖与已知限制

- **推导值尚无实测支撑**：本文档所有 `passBand`、`tuneRange`、以及标为推导的 `basisRange` 区间（除原文给定的 48 px、3 Hz、0 s、0.12 s、1.0 s、500 ms、120 ms、300 ms、330 px/s 点值与 262–359 px/s 边界外），全部是**基于设计约束与几何/时序关系推导出来的阈值，未经 #15 实机或任何真人试玩验证**。本卡按要求只写判据，没有运行游戏、没有做人工试玩，不能把它们当成「实测最优区间」。
- **占位键无设计依据**：`projectileRadiusPx` 在来源中明确为纯程序占位（provisional=true），其 basisRange [1, 5] px、tuneRange [2, 4] px、passBand [2.75, 3.25] px 均为本卡推导，实机后可能需要按精灵实际像素宽度重定。
- **未覆盖的联动维度**：本判据一次只判一个键；若 #15 实测同时修改多个键（尤其 `batSineAmplitudePx` × `batSineFreqHz`、`meleeWindupSec` × 攻击间隔、`projectileRadiusPx` × 不同弹种弹速），需重跑已改过相关联动项的判据并满足文内联合约束（如蝙蝠合成单步位移 < 6 px）。
- **环境差异**：手机触控与桌面键盘的输入延迟差异、不同浏览器 rAF 调度差异不在本表无头判据的测量范围内（本表统一用固定步进 `stepFrames` 隔离帧率波动），#15 的真机/触控端到端表现仍须按 #15 卡面另行验证。
- **范围锁定**：本卡只新增 `docs/design/tuning-playtest-criteria-v1.md` 与 `docs/design/tools/verify_tuning_playtest_criteria.py` 两个文件；未改 `tuning-v0.1.json`、两份增补、`core-loop-and-numbers.md`、`game/`、`assets/`、`docs/art`、`docs/qa`。

## 5. 校验脚本与实际运行结果

- 执行命令：`python -X utf8 docs/design/tools/verify_tuning_playtest_criteria.py`（工作目录为仓库根目录 `C:\Users\29221\works`）
- 退出码：`0`
- 实测标准输出（与定稿文件重跑一次逐字节一致）：

```text
[detail] 12 键与两份增补双向差集均为空；索引表 12 行、取值/单位/可调等级与增补逐项一致
[detail] 必填字段非空且最小长度达标；54 条依据引文逐字命中源文件；无禁用措辞与 game/ 行号引用
[detail] 自动化分级：纯无头可判定 10 项，需人工参与 2 项（均已在第 4 节点名列出观察要求）
[detail] 12 条全部满足 value ∈ passBand ⊆ tuneRange ⊆ basisRange（端点开闭一致），且 tuneDirection 含上调/下调双向规则
[detail] swordWaveSpeedPx 调值上界 359 px/s < 硬上限 360.0 px/s 且落在第二份增补建议区间内
[detail] 蝙蝠调值角点合成单步位移 5.748 px < 6.0 px（蝙蝠追击速度 85 px/s）
[detail] 14 个已验收/上游基线文件字节数与 SHA256 全部一致，差异 0
[detail] AST 自检确认本脚本只读：无写模式 open、write_text/write_bytes/unlink/remove 等调用
================================================================
GATE_PC12_KEY_COVERAGE = PASS
GATE_PC12_CRITERIA_FIELDS = PASS
GATE_PC12_RANGE_SELFCONSIST = PASS
GATE_PC12_BASELINE_FROZEN = PASS
OVERALL = PASS
```
