# V2 第一步独立验收报告（#42 / V2-11）

- 任务：#42「V2-11 独立验收：复跑 V2 第一步的全部实机判据（界面、氛围、武器、追踪、旋转）」（tsk_01MATWRSAYQ1EC014B2JY7）
- 报告人 / 执行人 / 验收人：试炼（agent-15，QA）。#42 卡面 `qaRequired=false`，主理人指定试炼为唯一验收会话：执行与验收由同一人完成（自跑自验），此点如实记录。
- 时间：2026-12-28 10:48–11:12（Asia/Shanghai）；11:09 按第 1 轮验收退回意见补写 §五第 9、10 条；11:09–11:11 在项目根前台最终复跑全部门禁（exit 0、全 PASS）并同步 §二／§6.2 的 artifacts 时间戳；未改动任何实测数字与证据副本。
- 工作目录：`C:\Users\29221\works`
- **结论：通过**（5/5 条 checklist 均有实跑证据；2 项人工试玩判据如实列为未验证，见 §五）

---

## 一、验收范围与版本

- 对象：`game/` 当前工作区（截至 2026-12-28 10:55），由本机在 `game` 根前台现场 `npm run build` 重新产出的 `dist/`（`✓ built in 608ms`），未沿用他人构建产物或日志。
- 覆盖：#42 resultDefinition 列出的 V2-02 / V2-04 / V2-05 / V2-06 / V2-08 / V2-09 判据；#10 / #14 验收基线回归；主理人在 #42 Thread seq13 追加的「12 项调校实测 + 近战消弹三项数值」。
- 未重跑规格类卡（V2-01 / V2-03 / V2-07 由各自验收人负责）。
- 版本指纹：10:55 复核 `game/src` + `game/scripts`（不含 `node_modules`、`dist`、`artifacts`）共 30 个文件的 sha256 清单合并摘要 = `82af0a2a6010a089c4fa90c30726d82048f40ca1dc2074778577024b645e1c9e`。
  - 10:30 之后源码/门禁侧只有 `game/scripts/verify-v2-08.mjs` 于 10:31:09 变动（#59 的补正，已在其后验收通过），10:48–10:55 无源文件变化（按 mtime 复核，`game/artifacts` 除外）。
- 写范围：只在 `docs/qa/` 新增本报告、截图与证据副本；没有修改任何源码、规格或门禁脚本。跑门禁本身会刷新 `game/artifacts` 下由门禁生成的报告/日志/截图（清单见 §六），属门禁行为而非人工编辑。

## 二、独立执行的门禁（全部在 game 根前台实跑）

| 门禁 | 实际命令 | exitCode | 实测通过数 | 实际输出末行 / 摘要 |
|---|---|---:|---|---|
| BUILD | `npm run build`（`tsc --noEmit && vite build`，由下一行 `npm run verify` 一并执行） | 0 | — | `✓ built in 608ms` |
| VERIFY_FULL | `npm run verify` | 0 | **214 PASS / 0 FAIL** | `VERIFY=PASS`（PASS 行 214、FAIL 行 0） |
| TUNING_SINGLE_SOURCE | 同上日志第 18 行 | 0 | PASS | `PASS TUNING_SINGLE_SOURCE - importsJson=true readsJsonFields=true …` |
| V2_02 | `node scripts/verify-v2-02.mjs` | 0 | 11 PASS / 0 FAIL | `V2_02_SUMMARY pass=11 fail=0` |
| V2_04 | `node scripts/verify-v2-04.mjs` | 0 | 17 PASS / 0 FAIL | `VERIFY_V2_04=PASS` |
| V2_05 | `node scripts/verify-v2-05.mjs` | 0 | 17 PASS / 0 FAIL | `VERIFY_V2_05=PASS` |
| V2_06 | `node scripts/verify-v2-06.mjs` | 0 | 12 PASS / 0 FAIL | `VERIFY_V2_06=PASS` |
| V2_08 | `node scripts/verify-v2-08.mjs` | 0 | 41 PASS / 0 FAIL | `VERIFY_V2_08=PASS` |
| V2_13 | `node scripts/verify-v2-13.mjs` | 0 | 22 PASS / 0 FAIL | `VERIFY_V2_13=PASS` |
| DUAL_END_SMOKE（#10 基线） | `node scripts/dual-end-smoke.mjs` | 0 | 20 PASS / 0 FAIL | `SMOKE_SUMMARY pass=20 fail=0` / `DUAL_END_SMOKE=PASS` |
| SELF_VERIFY_FIXES（#14 基线） | `node scripts/self-verify-fixes.mjs` | 0 | 6 PASS / 0 FAIL | `SELF_VERIFY=PASS (6/6 PASS)` |

- 全量报告 `game/artifacts/verify-report.json`：`result=PASS`，`checks` 共 214 条、全部 `result=PASS`；现磁盘 finishedAt=11:10:29（本地），487659B。该文件在验收期间被多次复跑刷新：我 10:49 首次复跑（finishedAt=10:49:33）→ 我 11:01–11:03 第 2 次 → 验收人试炼2 11:05–11:07 独立复跑（finishedAt=11:06:27）→ 退回后我 11:09–11:11 在项目根前台最终复跑（finishedAt=11:10:29，19 个门禁名全 PASS、EXIT=0）。当前磁盘时间戳见 §6.2；本报告 §6.1 的 9 份日志副本与哈希仍为 11:01–11:03 那次输出（副本未改，哈希复核一致）。
- 各 standalone 报告（同目录）：`verify-v2-02.json` 11/11 PASS；`verify-v2-04-report.json` 17/17 PASS；`verify-v2-05-report.json` 17/17；`verify-v2-06-report.json` 12/12；`verify-v2-08-report.json` 41/41 PASS（`result=PASS`）；`verify-v2-13-report.json` 22/22；`dual-end-smoke.json` 20/20；`self-verify-fixes.json` 6/6。
- 本报告引用的门禁日志与实测 JSON 已复制到 `docs/qa/v2-step1-evidence/`（校验值见 §六）。

---

## 三、checklist 逐条判定（原文 + 证据）

### 1) 「V2-02 在 4 档视口实机通过：热区 ≥44、间距 ≥8、字号 ≥14、图标像素化、说明文字不截断」→ **通过**

证据：`V2_02.log`（standalone 11/11 PASS，重复 4 视口 × PC/触控 = 8 轮），且在全量 214 中同样通过。

- `V202_LAYOUT_GEOMETRY_AND_HOTZONE_4VIEWPORTS`：8 轮 getBoundingClientRect 全通过；最大误差 0.01px（≤0.5）；最小热区 44×44px（≥44）；最小间距 9.50px（≥8）；无越界、无重叠。
- `V202_STYLE_FONT_RADIUS_BORDER_MASK`：字号 ≥14（标题 18/600）、行高 1.25、圆角 8px、1px #5f6b9c、底色 #14182a、遮罩 1.0 / 0.65 全通过。
- `V202_ICONS_32_SLOT_PIXELATED_AND_WEAPON_1X`：图标槽 32×32；祝福图标 16×16 放大 2×=32 CSS px 且 pixelated；武器按 §1.4（wave_sword 24×24、hero_attack_0 24×16、arrow_shortbow / bolt_staff 32×32）；图片真实解码 naturalWidth>0。
- `V202_BLESSING_TEXT_21_FROM_JSON_NOT_TRUNCATED`：8 轮 × 21 条说明文字（最长 27 字符），`Range.getClientRects` 行数全部 ≤3 行，scrollHeight 不超 52.5±1.5，scrollWidth 不溢出，当前 3 卡文本逐字等于 JSON。
- 其余：`STATE_AND_IDS_12_REPLACED_NOT_66`（两屏 id=6+6，9 屏元素 68 与已验收口径一致）；`TOUCH_NO_KEYBOARD_HINT`（触控端 hint「点卡片」且无键盘提示，PC 端有）；`INTERACTION_REAL_POINTER_DOM_SELECT`（真实指针点 weapon_card_2→shortbow、draft_card_2 by dataset.blessingId）；`BEHAVIOR_ANTI_MISCLICK_REROLL_DECLINE_WORLDPAUSED`（0.25s 防误触、draft 期间 worldPaused、reroll 后禁用、放弃 +10 金）；`STATE_AND_DOM_IDS_4VIEWPORTS`；`NO_RUNTIME_ERRORS`（0 条）。
- 新截图（4 档视口）：`docs/qa/v2-step1-shots/v2-step1-weapon-select-{1280x720,1100x600,844x390,568x320}.png`。

### 2) 「V2-04／V2-05／V2-06 实机通过：M1–M6、H1–H7、H7 朝向」→ **通过**

证据：`V2_04.log` 17/17、`V2_05.log` 17/17、`V2_06.log` 12/12，全部 exitCode=0；另有我自写的近战消弹探针补测（§四）。

**V2-04（近战消弹 M1–M6）关键实测**
- `M1_ARCHER_ARROW_CLEARED_AT_ENTRY`：dBefore=49.7526 → dIfSurvived=47.0026（阈值 49），cleared 1 颗，hp 100→100；`M1_CONTROL_NO_SWING_TAKES_DAMAGE`：不挥砍 hp 100→90（射手 attack.damage=10）。
- `M2_NEAREST_SIX_TIE_BY_ID`：8 颗（含距离 30 并列 2 颗）→ clearedNormal=6，实消 ids=[6,5,12,8,9,7]（期望 [5,6,7,8,9,12]），剩余 [10,11] 正确；后续 3 帧仍剩 2 颗、累计 6。
- `M3_BOSS_FAN_5_CLEARS_3`：Boss 扇形 5 颗同时可消 → clearedBoss=3、clearedNormal=0；`M4_BOSS_CHARGE_NOT_CLEARED`：冲锋不被消（bossAlive=true, clearedBoss=0）；`M5_DUALBLADES_HOLD_2S_8_WINDOWS`：双刃按住 120 帧 → windowsOpened=8, attackCount=8，松手后再走 30 帧仍 8；`M6_CLEAR_10_NO_REWARD_NO_DAMAGE_TEXT`：两刀合计 clearedNormal=10，xp/gold/hp/kills/hitsLanded/pickups/drafts 前后全不变。
- `WINDOW_8_FIXED_STEPS_ONLY`：checksDone 1..7 且第 7 步 remaining=0.0033 → 第 8 步后 window=null, lastWindowChecks=8；第 9 步放弹未被消；下一刀 clears=1。`WINDOW_CATCHES_NEWLY_ENTERED`：第 2 步消掉新飞入的弹。`WINDOW_FACING_LOCKED_TO_SWING`：窗口朝玩家新朝向，旧朝向弹不再被消；`SWORD_WAVE_NOT_CLEARED`（剑气不被消）；`SWITCH_OFF_NO_CLEAR_HIT_STILL_APPLIES` 与 `SWITCH_OFF_GAMEPLAY_FRAME_EQUIVALENT`（关开关 60 帧首个差异帧=-1，等式一致）；`SWITCH_DEFAULT_ON`；`NO_RUNTIME_ERRORS` 0 条。
- 默认值绑定：`longsword: r=46 a=100`、`dualblades: r=38 a=80`、`window=0.12s`，与 weapons-v2 / tuning 一致（`SPEC_DEFAULTS_BOUND_TO_TUNING`）。

**V2-05（远程追踪 H1–H7）关键实测**
- `H1_SHORTBOW_STATIC_200PX`：开 100/100 命中，关 100/100；首弹 `homingTurnRateDegPerSec=180`、`homingMaxRangePx=260`；`RUNTIME_SHORTBOW_HOMING_PARAMS`：首帧锁目标=1，首帧 homingActive=false（静止正对目标第 1 帧即判安全停转，是 Q8 新机制预期）。
- `H2_BAT_150PX_TRACKING_AT_LEAST_90`：开 100/100、关 100/100；`H2_GUARD_ON_NOT_WORSE_THAN_OFF`：100 发 ≥ 100 发，停转时弹与目标最近 7.65px；`H2_BAT_200PX_ON_NOT_WORSE_THAN_OFF`：30/30 vs 30/30；`H2_BAT_100PX_ON_NOT_WORSE_THAN_OFF`：0/30 = 0/30（实测 0 对 0，不是 0 对 30 的反超）。
- `H3_TARGET_DEATH_STOPS_HOMING`：目标死后 22 帧不换诱饵，死后每帧方向变化 0°（≤1°）；`H4_MAX_RANGE_EXPIRY_NO_HOMING`：281.62px>200 不锁目标，飞出 256px 消失；`H5_OFF_STRAIGHT_FRAME_EQUAL`：首个差异帧 -1（20 帧逐帧同）。
- `H6_STAFF_SPLASH_STILL_WORKS`：直接命中 20（非暴击），命中帧实际中心距 inner=33.956px（≤36）溅射 14=20×0.7；outer=38px 无溅射；HP primary 22→inner 28、outer 42 未溅射。
- `H7_EIGHT_DIRECTIONS_INTEGER_PIXELS_NO_STRETCH`：8 方向首次飞行角 0/45/90/…/315° 全部精确；落点 translate 全整数（32 帧）；smoothing=false、drawImage(-8,-8,16,16)；`MULTISHOT_SHARED_TARGET_FAN_DAMAGE`、`Q8_TARGET_NEAREST_TIE_RANGE`、`HOMING_RESTORED_ON`、`NO_RUNTIME_ERRORS` 均通过。

**V2-06（H7 旋转朝向）关键实测**
- 40 组用例（8 方向 × 5 素材）每组恰 1 次投射物绘制，`PAGE_RUN_NO_EXCEPTION`。
- 同一旋转实现 `save>translate>rotate>drawImage>restore`：arrow_shortbow、arrow_skeleton_archer、bolt_staff、wave_sword 四种调用形状一致；`BOSS_ORB_NOT_ROTATED` 仅 `drawImage`、无旋转变换，且与素材差集像素逐像素一致（不一致 0）。
- `H7_TRACKING_ARROW_TIP_DIRECTION`（短弓追踪弹 8 方向）：尾端→尖端连线与飞行方向最大偏差 **0.9776°**（判据 ≤10°）；锚点→尖端质心最大偏差 0.8069°（≤15°，箭尖行在锚点线上方 0.5px 的固有偏置）；尖端颜色在领先端=true。
- `H7_WAVE_SWORD_24PX_FORWARD`：24×24、锚点 (12,12)、drawImage(-12,-12,24,24) 不缩放；像素全部在锚点前方（minProj ≥ -1.5）；沿飞行方向薄（≤9px）、垂直方向高（≥18px）；锚点→尖端质心最大偏差 4.5378°；`H7_STAFF_BOLT_ROTATED` 旋转角偏差最大 0°；`EIGHT_DIRECTIONS_INTEGER_PIXELS_NO_STRETCH` 8 方向角度/锚点整数/无越界色。
- 我复跑刷新并目视检查了两张实机截图：`game/artifacts/v2-06-rotation-sheet-8dirs.png`（8 方向箭 fan 与 Boss 圆弹同屏）与 `v2-06-rotation-wave-sword-and-arrow.png`（短弓箭与剑气）。

### 3) 「V2-08 实机通过：三层氛围、亮度、层级、性能、暂停冻结、开关关闭」→ **通过（含 1 条已知限制，见下）**

证据：`V2_08.log` 41/41 PASS、exitCode=0；全量 214 的 V2_08 段同样全 PASS。

- **亮度**：`SPEC_PALETTE_UNDER_LUMINANCE_170` 9 色独立重算 maxL=168.004 ≤170、L 差>0.01=[]、禁色命中=[]；`CYBER_COLORS_UNDER_LIMIT` 5 色、`RAIN_COLORS_UNDER_LIMIT` 5 色均无超限；`RAIN_RESPAWN_RETURNS_TO_20` 20 列×3 轮不一致列=0（样例 t=2.789: yHead=21.213 = 期望 21.213±0.5）。
- **层级（三层氛围）**：`SPEC_THEME_BY_BIG_LAYER` 9 关主题序列一致，大层→theme 映射 layer1→dungeon、layer2→cyber_neon、layer3→digital_rain；`AMBIENCE_OFF_EQUIVALENT_TO_LAYER_1` 关总开关时层2 vs 层1 不同像素=0、层3 vs 层1=0（开时层2 vs 层1=34964>0）；`AMBIENCE_OFF_HIDES_ALL_PIECES` 全 0；`DIGIT_RAIN_TOGGLE_ONLY_RAIN`（on 174 blocks→off 0，棋盘/描边保留）；`DEGRADED_RAIN_CAPS`、`DEGRADED_LAMPS_SPACING_8`、`DEGRADE_RESETS_ON_NEW_RUN`。我新截的 2-1 / 3-1 截图分别呈 cyber/数字雨画面（见截图目录）。
- **性能**：`PERF_60_FRAME_WINDOW_UNDER_1MS`：canvas 960×540，samples=60，avg=0.065ms，max=0.5ms，阈值 1ms → degraded=false；`PERF_AUTO_DEGRADE_OVER_BUDGET`：人为 +0.5ms×3→1.5ms/帧，65 帧后 degraded=true，恢复后还原（patched=true, restored=true）。
- **暂停冻结**：`PAUSE_FREEZES_AMBIENCE`：pause 下 30 帧 runTime 保持 0.5、tick 51→81、雨链快照一致=true；`AMBIENCE` 仍按降级规则。
- **暂停/设置界面（#51 口径，4 档视口）**：`AC_10_PAUSE_SETTINGS_4_VIEWPORTS_8_ELEMENTS`（1280×720: 3×/960×540 CSS，7 按钮，最小热区 360×75，最小间距 24；1100×600 同；844×390: 2×/640×360，240×50，16；568×320: 1×/320×180，120×25，8）；`AC_10_HOTZONES_AT_LEAST_44CSS_3_VIEWPORTS`（前三档 ≥44 CSS px）；`AC_10_REAL_UI_OPEN_AND_8_LABELS`（Esc→暂停→真实鼠标点「设置」→pause_settings，fillText 8 条标题/按钮全对）；`AC_10_REAL_POINTER_TOGGLES_IMMEDIATE`（真实点按关闭氛围、关闭数字雨即时生效）；`AC_10_REAL_REFRESH_PERSISTS_SAVE`（localStorage 与 reload 后读回一致）。
- **已知限制（不是 44px 达标）**：568×320 档为整数 1× 缩放，最小热区 120×25 CSS px <44。按主理人 2026-12-27 的 44px 裁定，门禁 `V2_08_AC_10_568X320_KNOWN_LIMIT_SUBSTITUTE` 改验：7 按钮命中框=绘制框=规格、全在画布内、无重叠、最小间距 8≥8。报告与验收按「已知限制 + 替代判据通过」记录，不写成 44px 通过。
- 另外，门禁 `verify-v2-08.mjs` 第一档视口经 #59 修正后为 1280×720（我 10:50 复跑时它已通过；该项已在 #59 验收中核对）。

### 4) 「V2-09 通过：9 小关可进入、波次预算与 Boss 分布符合规格」→ **通过**

证据：`V2_13.log` 22/22 PASS（`VERIFY_V2_13=PASS`）、exitCode=0；全量 214 的 V2_13 段也通过（整场 9 关走查在同一份全量报告里复现）。为避免与 22 条 standalone 的「V2_13」混淆，此处引用 standalone 22 条。

- `STAGE_SEQUENCE_LAYER_AMBIENCE_AND_SAVE_STAGE`：processed = 1-1 → 1-2 → 1-3 → 2-1 → 2-1 → 2-2 → 2-3 → 3-1 → 3-2 → 3-3；每关 stageIndex/stageKey/currentBigLayer/save.stage/ambience(theme,layerIndex,stageIndex) 一致。
- `ALL_ROOMS_MATCH_FLOORS_V2_DATA`：10 次进关 × 8 房 = 80 条记录核对（id/roomType/templateId/currentRoomId/stage）。
- `NORMAL_ENEMY_USES_STAGE_MULTIPLIERS`：逐关 hp/dmg（1-1 30/12 … 3-3 66/18）与 floors-v2 一致；`DOUBLE_ELITE_FIRST_WAVE_MATCHES_DATA`：6 只（2 精英）× 各关，逐只按 tuning×ELITE×stage 对过；`DOUBLE_ELITE_REWARD_TWO_RARE_DRAFTS_AND_BONUS_GOLD`：elite_clear=2(rare)、gold +36、waves=1。
- **Boss 分布**：`BOSS_STATS_AND_PHASE_TRANSITIONS`：1-3 abyss_warden hp=1350 2 阶段；2-3 magma_colossus hp=2150 2 阶段；3-3 lord_of_abyss hp=6500 2→3 阶段；`LORD_P3_AOE_SPAWNS_WITH_TUNED_ZONES` zones=4 radius=34 damage=18。
- `PORTAL_ACTIVE_INTERACT_ADVANCES_9_STAGES`：9 关推进链路（1-3→补给→2-1；2-3→补给→3-1；3-3→胜利）；`SUPPLY_KEEPS_STAGE_KEY_HEALS_AND_GIVES_RARE_DRAFT`；`NEW_BIG_LAYER_RESETS_LAYER_TIME_AND_THEME`；`VICTORY_SETTLEMENT_USES_V2_SHARD_FORMULA_AND_BEST_STAGE`：victory=true, cause=boss_kill, floor=9, shards=91（期望 91，elite=8 boss=2），bestStage=3-3；`TOPBAR_RESTART_*`、`VICTORY_RESTART_OPENS_WEAPON_SELECT_AND_STARTS_AT_3_1`、`GATE_LEAVES_CLEAN_PLAYING_RUN`、`NO_RUNTIME_ERRORS` 0 条。

### 5) 「既有 #10／#14 的门禁回归仍通过；报告列清未验证项」→ **通过**

- #10 基线：`node scripts/dual-end-smoke.mjs` exitCode=0，`SMOKE_SUMMARY pass=20 fail=0`，`DUAL_END_SMOKE=PASS`（含 SMOKE_DESKTOP_1280x720_TITLE_AND_ASSETS 素材 54/54、移动端 375×667 / 320×568 / 844×390 布局与触控项）。
- #14 基线：`node scripts/self-verify-fixes.mjs` exitCode=0，`SELF_VERIFY=PASS (6/6 PASS)`。
- 全量 214/214 还覆盖了 #47 的 flow10 旧断言（含 `TUNING_SINGLE_SOURCE`、`STAIRS_APPEARING_NOT_INTERACTABLE`、`FLOW10_BOSS_HUD_KILL_STAIRS_VICTORY`、`FLOW10_V2_13_*` 等名称仍在 PASS 列表）与 #37 雨链重生（`V2_08_RAIN_RESPAWN_RETURNS_TO_20`）。
- 未验证项见 §五。

---

## 四、调校实测 12 项 + 近战消弹三项（#42 Thread seq13 追加）

### 4.1 调校 12 项

- 判据来源：`docs/design/tuning-playtest-criteria-v1.md`（#20 已验收）的 12 个键；目标/容差取自其机读摘录（`%TEMP%\v2-42-tuning-criteria-extract.json`）。
- 执行方式：`node %TEMP%\eota-42-qa\tuning-harness.mjs %TEMP%\eota-42-qa\tuning-report-20261228.json C:\Users\29221\works\game`。**EXIT=0**，用时 6.1s，运行时错误 0，`allPass=true`，`finishedAt` 2026-12-28 10:49:47。
- 原始实测 JSON：`docs/qa/v2-step1-evidence/tuning-measurements-20261228.json`。

| # | 键 | 目标（容差带） | 我的实测 | 判定 |
|---|---|---|---|---|
| 1 | slimeLungeTriggerPx | 48 px [47.5, 48.5] | dCrit = 47.9531 px（8 次二分，lo 47.9063 / hi 48.0）；windup 23 tick 后转 lunge；贴墙则保持 chase（墙边豁免生效） | PASS |
| 2 | batSineAmplitudePx | 12 px [10.5, 13.5] | 去趋势后振幅 11.9853 px；nChase=70 点；maxStep 3.9696 px | PASS |
| 3 | batSineFreqHz | 3 Hz [2.6, 3.4] | 3.0253 Hz（过零 7 次 / 6 个间隔，median gap 9.916 tick；整周期 19.9535 tick → 3.007 Hz） | PASS |
| 4 | meleeWindupSec | 0 s [0, 0] | 5 次重测伤害延迟均 0 tick（按下当帧 hp 30→8，−22，hitsDelta 1，windupAfter1=0） | PASS |
| 5 | meleeSlashEffectSec | 0.12 s [0.119999, 0.120001] | 时长 0.12 s；activeSlashes>0 共 8 帧（0..7），第 8 帧归零；三段 2/2/4 帧 | PASS |
| 6 | knockbackDurationSec | 0.12 s [0.10, 0.15] | 末个正增量在 k=6 → T_eff=0.10 s（带内下缘）；D_max=4.1481 px | PASS |
| 7 | meleeComboResetSec | 1.0 s [0.9667, 1.0333] | 首个回 1.0 的 k=59 → T_reset=0.99167 s（轨迹 45 为 1.3，59 为 1.0） | PASS |
| 8 | projectileRadiusPx | 3 px [2.75, 3.25] | 命中最大法向偏移 7.75 px（HIT）、未命中最小 8.0 px（miss），估 r=2.875 px；25 个有效试次、0 作废、单调 | PASS |
| 9 | swordWaveSpeedPx | 330 px/s [324, 336] | 实测 v=330 px/s；每步 5.5 px（20 步、maxStep 5.5、dEst 110、samples 19） | PASS |
| 10 | heroIdleFrameSec | 0.5 s [0.4833, 0.5167] | 帧间中位 30 tick → 0.5 s；5 次变化间隔 [30,30,30,30] 全在 29–31、占比 1 | PASS |
| 11 | heroWalkFrameSec | 0.12 s [0.115, 0.125] | **未验证**（manual_playtest：需 60 fps 录屏逐帧数四姿态）；仅无头前置读到 `env.pp.heroWalkFrameSec=0.12` | 未验证（非缺陷） |
| 12 | enemyFrameSec | 0.3 s [0.2833, 0.3167] | **未验证**（manual_playtest：需 60 fps 录屏逐帧数换帧）；仅无头前置读到 `env.pp.enemyFrameSec=0.3` | 未验证（非缺陷） |

小结：10 项 `auto_headless` 判据全部 PASS（均在容差带内）；2 项 `manual_playtest` 判据没有人工试玩/录屏证据，按判据定义记为「未验证」，不写 PASS。

### 4.2 近战消弹三项实测（自写探针，不依赖 verify-v2-04）

- 脚本：`%TEMP%\eota-42-qa\melee-probe.mjs`（只读 dist，vite preview + Playwright Chromium/Edge，headless，1280×720）。
- 命令：`node %TEMP%\eota-42-qa\melee-probe.mjs %TEMP%\eota-42-qa\melee-20261228.json`，**EXIT=0**，pageerror/console.error = 0。
- 原始实测：`docs/qa/v2-step1-evidence/melee-clear-measurements-20261228.json`。

| 量 | 实测 | 方法摘要 |
|---|---|---|
| clearWindowSec（有效消弹窗口时长） | **8 tick = 8/60 s = 0.1333 s** | M1 同款长刀挥砍：按下挥砍当帧窗口 `remaining=0.1033, checksDone=1`，之后存活 6 个 tick → 闭合时 `lastWindowChecks=8`；再逐 tick 注入一颗扇形内 22px 静止测试弹，k=0..6 被消、k≥7 起不再被消。配置 `meleeSlashEffectSec=0.12 s`（7.2 tick → 向上取整 8 tick，与已验收的 WINDOW_8_FIXED_STEPS_ONLY 一致）。M5 双刃按住 2s：8 个窗口逐个记录，`lastWindowChecks` 全为 8（8000ms？否：8×1/60=0.1333 s），与 M1 一致。 |
| maxClearedPerSwing（单刀普通弹上限） | **6 颗** | M2 同款长刀：玩家右前方 20–38px 扇内一次放入 10 颗普通测试弹（全部在 46px/100° 范围内），步 1 帧后 `clearedNormal` 0→6（ids 13..18），剩 4 颗；再等 6 帧仍为 6/4，不再多消。 |
| bossClearCapPerSwing（单刀 Boss 弹上限） | **3 颗** | M3 同款长刀：扇内一次放 6 颗 `boss=true` 测试弹，步 1 帧后 `clearedBoss` 0→3、`clearedNormal=0`，剩 3 颗；再 6 帧仍为 3/3。 |

换算说明：上述窗口时长由「窗口存活帧数 × 1/60 s」换算（门禁同用 60 fps 的 `dt=1/60`）；不是估算值。若要以秒的配置值口径对照，配置为 0.12 s，有效覆盖为 8 个仿真 tick。

---

## 五、未验证项、已知限制与边界

1. **2 项人工试玩判据未验证**：`heroWalkFrameSec`（0.12 s）与 `enemyFrameSec`（0.3 s）属 `manual_playtest`，本卡只做了无头参数读取（patternParams 显示 0.12 / 0.3），未做 60 fps 录屏逐帧读数或人工姿态顺序/步幅观察。按判据文件，这两项不能由无头结论代替；需人工试玩/录屏后另行判定。不写成 PASS，也不视作实现缺陷。
2. **未做人工手感/难度体验评估**：本卡判定全部来自无头浏览器脚本与截图；未评估「打起来是否顺手」、难度曲线、长期游玩留存等主观体验（不在 resultDefinition 的实测判据内）。
3. **未在真机手机 / 真实触屏设备上验证**：触控相关证据为无头 Chromium 的触摸模拟（dual-end-smoke、375×667 / 320×568 / 844×390 触控门禁与 V2-02 的 PC/触控两轮），未测真实 iOS/Android 浏览器、真实触控延迟/多指，也未测 devicePixelRatio≠1（截图与门禁在 DPR=1 下采集）。
4. **568×320 的暂停设置热区是已知限制**：#51 起按主理人 44px 裁定用替代判据（命中框=绘制框、全在画布、无重叠、间距 8≥8），最小热区 120×25 CSS px <44，不能写成 44px 达标。V2_02 的 4 档视口 44×44 最小值是武器选择/祝福两屏的实测，不含暂停设置屏。
5. **性能口径**：`avg=0.065ms / max=0.5ms ≤1ms` 是门禁在 60 帧窗口内对矩形绘制的合成计时（960×540 canvas、无头浏览器软件渲染）；不等于真实手机上 GPU/合成器的帧耗时，未做真机帧率测量。
6. **深层 Boss 机制**：Boss 阶段、出招、AOE 数值由 V2_13 门禁覆盖（如深渊之主 P3 的 4 个 34px/18 伤害圈）；但「Boss 出招特效贴图未接、三 Boss 共用 32×32 待机贴图」属 art-spec 范围（见 #47 提交说明未验证项），本卡未做视觉美术完整性评估。
7. **范围外**：未重跑部署/上传链路（#55 由他人验收）；未重做 V2-01/03/07 规格类验收；未测超长时运行/内存占用。
8. 本卡由试炼一人完成执行与验收（qaRequired=false，主理人指定唯一验收会话）；已用自写探针与多轮独立复跑降低自证风险，但仍是自跑自验，特此记录。
9. **标题等静态页未逐屏目检**：本卡只采集 9 张截图（仅对其中 2 张旋转抽检图做了目视检查），未对标题、暂停设置等静态页逐屏目检。
10. **调校靶值为单次无头脚本实测（6.1 s），不是统计样本**：未做重复测量或统计区间，10 项 auto PASS 只代表本轮读数（详见 §4.1）。

## 六、证据文件与复核入口

### 6.1 本卡新增（写范围 `docs/qa/`）

- 本报告：`docs/qa/v2-step1-acceptance-report.md`
- 新截图（9 张 + 清单）：`docs/qa/v2-step1-shots/`
  - `v2-step1-title-1280x720.png`（初始标题）
  - `v2-step1-weapon-select-{1280x720,1100x600,844x390,568x320}.png`（4 档视口武器选择）
  - `v2-step1-gameplay-1-1-1280x720.png`（shortbow 开局 1-1，HUD 含 1-1、0/8、血量 100/100）
  - `v2-step1-pause-settings-1280x720.png`（pause_settings 浮层）
  - `v2-step1-layer2-2-1-1280x720.png`（stageIndex=4, bigLayer=2, layerTimeSec=0.75，cyber_neon）
  - `v2-step1-layer3-3-1-1280x720.png`（stageIndex=7, bigLayer=3, layerTimeSec=0.75，digital_rain）
  - `shots-manifest.json`（每张的说明、字节数、采集时间、browser、runtimeErrors=0）
- 证据副本：`docs/qa/v2-step1-evidence/`
  - `tuning-measurements-20261228.json`（25524B，sha256 d9a867b40502c1924e03e8a20cea105c827e9397e9dcc65839fd56e0bf381b4f）
  - `melee-clear-measurements-20261228.json`（4203B，sha256 ddd40e4c2c4b346c1b9bf8d60c79e11bf9cf566041513991a82165b1e264ec50）
  - `gate-logs/verify-full.log`（45993B，sha256 de8775999e632a7cca82b6e551a996d76b8d559a34cf9b016fece0d05060c024）
  - `gate-logs/V2_02.log` sha256 80c108f93a3e550bcd8c45f00fc81ea20f8f7a375c449ea937d4b2e0552dbdab
  - `gate-logs/V2_04.log` sha256 3057fb458fadf0242b81d4fd0f7c647baeb169981bf399e2ad1305377c8116c8
  - `gate-logs/V2_05.log` sha256 5632e70ad7d5e79751db627de14e8fcc84642c21962b6a163fa389689d470edd
  - `gate-logs/V2_06.log` sha256 755520a76c79ed121da8a362949d42ea3d9391cf1d71a24113bf2bfb3e2357d5
  - `gate-logs/V2_08.log` sha256 d9cf83343a80a0be7384fc7788df88c378a9e9e17fa72900666800fdb259fd73
  - `gate-logs/V2_13.log` sha256 bff8c101d35d1290485c6dc692bde753c0aed425bd98e9693b31e37d9ad79a96
  - `gate-logs/DUAL_END_SMOKE.log` sha256 2aa821555c67d06f017adb7a97fcc9dafdb652777a5cd5f1fac29cbb45b716ae
  - `gate-logs/SELF_VERIFY_FIXES.log` sha256 09223e40481dd5d7089ed02880317b7d379377abf72e135e04091d7a75ed6541
- 临时脚本（不在仓库，仅本机 `%TEMP%\eota-42-qa\`）：`tuning-harness.mjs`（10:49 实跑用）、`melee-probe.mjs`（我自写）、`shots.mjs`（我自写）、原始日志 `qa42-verify-full.log` 与 `gates-final\*.log`；可随时清理，关键输出已复制进 `docs/qa/v2-step1-evidence/`。

### 6.2 门禁自动刷新的 `game/artifacts` 文件（未人工改动内容；时间戳随复跑变化）

以下文件由门禁每次运行时自产并覆盖，不属于交付物：`tuning-keyset-report.json`、`desktop-1280x800.png`、`mobile-375x667.png`、`mobile-320x568.png`、`mobile-844x390.png`、`verify-report.json`、`verify-v2-02.json`、`verify-v2-04-report.json`、`verify-v2-05-report.json`、`v2-06-rotation-sheet-8dirs.png`、`v2-06-rotation-wave-sword-and-arrow.png`、`verify-v2-06-report.json`、`verify-v2-08-report.json`、`verify-v2-13-report.json`、`dual-end-smoke.json`、`self-verify-fixes.json`。

- 我 10:49 首次复跑时这些文件的 mtime 为 10:48:43–10:49:33（当时 `verify-report.json` 487748B）；11:01–11:03 我的最终复跑刷新过一次（§6.1 的 9 份日志副本即该次输出）。
- 验收人试炼2 在 11:05:35–11:07:46 独立复跑（全 PASS：全量 214/0，各 standalone 同数 PASS）刷新过一次（finishedAt=11:06:27）。
- 退回后我于 11:09–11:11 在项目根前台最终复跑全部门禁（exit 0，全 PASS），当前磁盘 mtime 为：`tuning-keyset-report.json` 11:09:37、`desktop-1280x800.png` 11:10:23、`mobile-375x667.png` 11:10:25、`mobile-320x568.png` 11:10:27、`mobile-844x390.png` 11:10:28、`verify-report.json` 11:10:29（finishedAt=11:10:29 本地，487659B）、`verify-v2-02.json` 11:10:36、`verify-v2-04-report.json` 11:10:41、`verify-v2-05-report.json` 11:10:59、`v2-06-rotation-sheet-8dirs.png` 与 `v2-06-rotation-wave-sword-and-arrow.png` 11:11:02、`verify-v2-06-report.json` 11:11:03、`verify-v2-08-report.json` 11:11:08、`verify-v2-13-report.json` 11:11:12、`dual-end-smoke.json` 11:11:20、`self-verify-fixes.json` 11:11:22。
- 这些自产文件的字节数与时间戳每次运行都会变，本报告的判定依据是 §6.1 的 `docs/qa/v2-step1-evidence/` 哈希副本与多轮复跑一致的 PASS 计数，不以 artifacts 时间戳为证据。

### 6.3 复跑命令（在 `C:\Users\29221\works\game` 前台）

```powershell
npm run verify                                 # BUILD + 全量 214 条，末尾 VERIFY=PASS
node scripts/verify-v2-02.mjs                  # V2_02_SUMMARY pass=11 fail=0
node scripts/verify-v2-04.mjs                  # VERIFY_V2_04=PASS
node scripts/verify-v2-05.mjs                  # VERIFY_V2_05=PASS
node scripts/verify-v2-06.mjs                  # VERIFY_V2_06=PASS
node scripts/verify-v2-08.mjs                  # VERIFY_V2_08=PASS
node scripts/verify-v2-13.mjs                  # VERIFY_V2_13=PASS
node scripts/dual-end-smoke.mjs                # DUAL_END_SMOKE=PASS（#10 基线）
node scripts/self-verify-fixes.mjs             # SELF_VERIFY=PASS (6/6 PASS)（#14 基线）
```
