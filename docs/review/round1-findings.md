# 独立只读复核（第 1 轮）：#10 在途实现 × 已验收规格的偏差清单

- 复核卡：#18 `tsk_01MARWKR8947T1EQ7PVN26`；复核人：织码2（`agent-11`）
- 复核对象：`game/src/`、`game/scripts/`、`game/README.md` 与 `docs/design/*`（**#10 当前在途版本，不是提交版**）
- 快照时间：2026-12-26 18:06–18:14（Asia/Shanghai；**提交前最后复核 18:13:36–18:14:46**）
- 写入范围：只新增本文件（`docs/review/`）。复核全程没有写入 `game/`、`assets/`、`docs/design/`、`docs/art/`、`docs/qa/`，没有改任何既有文件。
- 重要前提：#10 仍在途（#10 Thread seq=14，18:06：「正在写：重写 `main.ts` … 预计还需约 40 分钟」）。本清单是快照时点的偏差清单，不代表对提交版的最终验收。
- 修订记录：
  - 18:09:46 初稿（按 18:03–18:08 工作树）。
  - 18:10–18:11 复核 #10 18:07:40 `scene.ts` / 18:09:00 `main.ts` → 原阻断 F-01/F-02/F-03 **已修复**、F-11 的 tsc exit 0 **已回退**，新增阻断 F-12（`META_RULES.maxRank` 不存在，tsc exit 2）。
  - 18:12 复核 #10 18:11:46 又一轮改动（`main.ts`、`scene.ts`、`flowUi.ts`、`flowSpec.ts`、`persistence.ts`）→ F-04 / F-08 / F-09 / F-12 **已修复**，F-10 部分修复；但出现新错误 **F-13**（`scene.ts` 引用未导入的 `FLOOR`，tsc exit 2）。
  - 18:13 复核 #10 18:12:36 一轮改动（`scene.ts` 88738 字节、`renderer.ts` 24754 字节）→ **F-13 已修复**（`scene.ts` 的 content import 清单已加 `FLOOR,`；用**项目自己的** `game/node_modules/typescript/bin/tsc --noEmit` 跑，18:13:36 **exit 0**，1.2 s）；**F-05 已修复**（`renderer.ts` 改为先把精英精灵按 `eliteNearestSourceIndex` 自写映射到整数画布再 1:1 绘制；纯函数实测 16→20 映射 = `[0,0,1,2,3,4,4,5,6,7,8,8,9,10,11,12,12,13,14,15]`，与 `floor(d*16/20)` 完全相等）。**本文件已按 18:13 最新工作树更新，是最新版本。**
  - 18:14:45–18:14:46 提交前最后一次复读：上述 7 个源文件 mtime/字节数与 18:13:50 一致（未再变），`tsc --noEmit` 复跑 exit 0、无输出。此时 `README.md` 仍 17:29:32、`verify.mjs` 仍 17:16:19、`assets.ts` 仍 17:45:06（F-06/F-07 仍在）。

## 0. 条目统计

| 类别 | 数量 | 编号 |
|---|---:|---|
| 已确认偏差 · 阻断（当前仍存在） | 0 | — |
| 已确认偏差 · 一般 | 2 | F-06、F-07 |
| 已确认偏差 · 建议（部分修复） | 1 | F-10 |
| 已修复（复核期内消除，复核时间 18:10 / 18:12 / 18:13） | 9 | F-01 ～ F-05、F-08、F-09、F-12、F-13 |
| 已回退（状态记录，不计入已修复） | — | F-11 |
| 待确认（缺信息，未判定为偏差） | 2 | Q-01、Q-02 |

## 1. 重点核验项逐项结论

| # | 核验项 | 结论 | 要点 |
|---|---|---|---|
| 1 | 9 屏 66 元素 rect 与规格一致 | **通过（数据层）** | JSON 9 屏 66 元素，`flowSpec.totalUiElementCount()` = 66；`flowUi.ts` 的 66 个元素 rect 一律从规格对象读取（`el.rect` / `[...el.rect]`），未发现抄错或硬写的元素 rect。逐像素画面未验（见 §5） |
| 2 | 6 态 + 3 覆盖层命名取自规格原值 | **命名通过；可达性代码已补齐（F-02/F-03 已修复，18:10）；覆盖层断言已补（F-09 已修复，18:12）；tsc 已恢复 exit 0（18:13:36）** | `FLOW_STATES` / `FLOW_OVERLAYS` 与 JSON 原值逐字相等（实测）；18:09:00 版 `main.ts` 的 `openWeaponSelect` 设 `scene.flowState = 'weapon_select'`，`togglePause` 设 `scene.overlay = 'pause'` / `'pause_settings'`，Esc/P、HUD 暂停热区、暂停四按钮与设置返回均已接线（F-02/F-03）；18:11:46 版 `flowSpec.ts` 已加 `EXPECTED_OVERLAYS` 断言（F-09）。类型联合本身仍是手写字面量 |
| 3 | 4 个祝福触发来源均可达（含 `chest_open`） | **静态 4 个调用点都在；`chest_open` 有 Node 逻辑级复现；入口已在 `main.ts` 接线（原 F-01 已修复）；tsc 18:13:36 exit 0；仍未做浏览器端到端** | 静态：`level_up` / `elite_clear` / `boss_kill` / `chest_open` 均有 `queueDraft(...)` 调用点；运行：Node 实例化 `GameScene`，`loadRoom('R6')` 后把玩家放到宝箱格 `(152,72)` 发一帧 `interactPressed:true` → `overlay='blessing_draft'`、`draftSession.source='chest_open'`、`pool='rare'` |
| 4 | 精英 1.25 倍放大按 `floor(d*16/20)` 最近邻映射 | **通过（代码层 + 纯函数实测；F-05 已修复，18:13）** | 18:12:36 版 `renderer.ts`：精英 `getNearestScaled()` 用 `eliteNearestSourceIndex(dstIndex, 16, 20) = Math.min(srcSize - 1, Math.floor((dstIndex * srcSize) / dstSize))` 自写像素到 20×20 画布再 1:1 `drawImage`；18:13:50 打包后实测 16→20 映射 = `[0,0,1,2,3,4,4,5,6,7,8,8,9,10,11,12,12,13,14,15]` = `floor(d*16/20)`（sourceIndex 映射由 18:12 的浏览器实测反例 `[0,1,1,2,...]` 驱动）。未做浏览器端截图 |
| 5 | 投射物朝向与速度方向一致 | **通过（静态）** | `const ang = Math.atan2(pr.vy, pr.vx);` 后绕 `(8,8)` 锚点 `rotate(ang)` 再 `drawImage(img,-8,-8,16,16)`；manifest 四张投射物素材均注「素材朝右 0°」/「无方向」、锚点 `(8,8)`。未做真实浏览器多角度截图（§5） |
| 6 | 缺失 10 个 PNG 键跳过渲染并登记 README | **前半通过，登记不通过（一般，F-06）** | `assets.ts` 对 10 个键均无定义、`renderer.ts` 只出现 `wave_sword` 注释（程序画剑气条）其余为程序粒子图形，无「没图仍 `new Image()`/断链」；但 `README.md`（17:29:32）未更新，#10 要求的 10 PNG 缺口清单未登记（只在旧行 223/226 提到其中 2 个） |
| 7 | 触控 3 档布局与按钮间距 ≥8px | **通过（4 个参考视口 + 边界抽样）** | 打包 `touchControls.ts` 调 `computeTouchLayout(w,h)`：568×320、844×390、1100×600、1280×720 的按钮两两最小间距 9.84 / 29.80 / 15.00 / 38.40 px，全部 ≥8 且不出界；但极矮宽屏 1200×300（wide 档）抛错（Q-02） |
| 8 | 数值同源读取（tuning.ts 与 PATTERN_PARAMS 不留硬编码数值） | **tuning.ts / PATTERN_PARAMS 通过；残留已部分修复（建议，F-10，18:13 复核）** | `tuning.ts` 直接 `import` JSON 并 `export const TUNING = rawTuning as unknown as TuningData;`；`PATTERN_PARAMS` 的 12 个键是 JSON 没有的 AI/表现占位值；18:11:46 版已把 `10` 改为 `DRAFT_DECLINE_GOLD`、`const floor = 1` 改为 `const floor = FLOOR;`、祭坛上限改读 `altarMaxRank(key)`（来自 `deathAndRestart.metaUpgrades`）；18:12:36 版 `scene.ts` 已补 `FLOOR,` import（F-13 已修复，tsc exit 0）；祭坛面板 rect 仍为程序自定 |
| 9 | 存档键 `eota_save_v1` | **通过** | 实测 `flowSpec.SAVE_STORAGE_KEY === 'eota_save_v1'`，由 `flow.restart.steps` 文本正则解析得出；`persistence.ts` 用 `st.getItem(SAVE_STORAGE_KEY)` / `st.setItem(SAVE_STORAGE_KEY, JSON.stringify(data))`，没有写死键名 |

## 2. 已确认偏差

> 代码定位按引文，不按行号（#10 仍在改）。每条的「复核状态」都指 2026-12-26 18:13:36–18:13:50 的最后一次工作树复核（18:12:36 版 `scene.ts` 88738 字节、`renderer.ts` 24754 字节；18:11:46 版 `main.ts` 29805、`flowUi.ts` 22065、`flowSpec.ts` 7966、`persistence.ts` 5026 字节；`verify.mjs` 45282 @17:16:19、`README.md` 36404 @17:29:32 未变）。

### F-01 【已修复】`main.ts` 曾未接入 #10 的任何模块（原阻断）—— 18:09:00 版已接线

- **原偏差（18:06–18:08 快照）**：`game/src/main.ts`（当时 434 行、14,786 字节、mtime 17:09:36）对下列符号全为 0 命中：`flowUi`、`flowSpec`、`persistence`、`hitTestUi`、`clickableTargets`、`tickDraftAge`、`tickDying`、`flowState`、`weapon_select`、`togglePause`、`SAVE_STORAGE_KEY`、`eota_save`。入口从未设置 `flowState`/`overlay`，也从未调用 `drawFlowUi`、`tickDraftAge`、`tickDying`。
- **修复复核（复核时间 18:10）**
  - `game/src/main.ts`（731 行、29,799 字节、mtime 18:09:00）已补接线：`import { SAVE_STORAGE_KEY, META_RULES } from './game/flowSpec';`、`import { loadSave, writeSave, altarUpgradeCost, type SaveData } from './game/persistence';`、`import { uiViewState, activeScreens, clickableTargets, hitTestUi, type ClickTarget } from './game/flowUi';`、`import { uiElements } from './game/flowSpec';`、`import { TouchControls } from './ui/touchControls';`。
  - 18:10:44 计数（`Select-String -Path game/src/main.ts -Pattern <关键字>`，逐关键字求 `Matches.Count` 之和）：`flowUi=1`、`flowSpec=2`、`persistence=1`、`hitTestUi=2`、`clickableTargets=5`、`tickDraftAge=2`、`tickDying=1`、`flowState=16`、`weapon_select=3`、`togglePause=5`、`SAVE_STORAGE_KEY=4`。
  - 已接上的入口：`window.addEventListener('pointerdown', ...)` → `hitTestUi(scene, lx, ly)` → `runActionFromTarget(t)`；`window.addEventListener('keydown', ...)` 路由 `title` / `weapon_select` / `death` / `victory` / `blessing_draft` / `pause` / `pause_settings`；rAF 的 `stepRealTime(dt)` 在 `playing && overlay === null` 调 `scene.update(dt, frame)`，`blessing_draft` 时 `scene.tickDraftAge(dt)`，`dying` 时 `scene.tickDying(dt)`；`new TouchControls(...)` 与每帧 `touch.applyLayoutAndContext({ flowState: scene.flowState, overlay: scene.overlay, canInteractNow: () => scene.canInteractNow(), dashCooldownRatio: dashRatio, ... })`；`renderer.ts` 的 `drawFlowUi(...)` 每帧绘制。
  - **限制**：接线后的 `tsc` 报新错（见 **F-12**），当前尚不能构建；本项只标「代码已补、复核时已接线」，不等于运行验收通过。
- **规格依据**（`docs/design/flow-ui-f1.json`）
  - `flow.stateMachine.states` 原文：`["title", "weapon_select", "playing", "dying", "death", "victory"]`
  - `flow.stateMachine.overlays` 原文：`["blessing_draft", "pause", "pause_settings"]`
  - `flow.pause.trigger` 原文：「playing 状态下按 Esc 或 P（PC）或点击触控暂停按钮 btn_pause / HUD 暂停图标热区 [294,0,24,20]」
  - `flow.restart.steps[3]` 原文：「4. 保留 shards / metaRanks / records / settings（写入 localStorage 键 eota_save_v1）」
- **可复现检查**
  - `Select-String -Path game/src/main.ts -Pattern 'flowUi|flowSpec|persistence|hitTestUi|clickableTargets|tickDraftAge|tickDying|flowState|weapon_select|togglePause|SAVE_STORAGE_KEY'` → 每关键字≥1 命中（计数见上）。
  - `(Get-Content game/src/main.ts).Count` → `731`；`(Get-Item game/src/main.ts) | Select-Object Length,LastWriteTime` → `29799` / `2026/12/26 18:09:00`。
  - 反例（旧版复现）：18:06:44 与 18:08 对旧 434 行版本的同一组关键字计数为 0。
- **建议修法**：已实施接线。剩余：修 F-12 后重跑 tsc / 构建与九屏点击冒烟，确认 F-01 的「代码已接线」变成运行通过。
- **复核状态**：已对照 18:09:00 `main.ts` 工作树复核（18:10:44），**已修复**。

### F-02 【已修复】状态 `weapon_select` 曾没有任何代码赋值（原阻断）—— 18:09:00 版 `main.ts` 已接线

- **原偏差（18:06–18:08 快照）**：`game/src/game/scene.ts` 里 `this.flowState = '…'` 的字面量赋值只有 `'victory'`、`'playing'`、`'dying'`、`'death'`，没有 `'weapon_select'`；全文件无 `startRun` / `selectWeapon` / `enterWeaponSelect` 方法（Node 实例化后 `typeof s.startRun === 'undefined'`）；标题「开始游戏」走不到选武器。
- **修复复核（复核时间 18:10）**
  - 18:09:00 版 `main.ts` 的 `openWeaponSelect`：`uiViewState.selectedWeaponIndex = lastIdx >= ZERO ? lastIdx : sceneIdx >= ZERO ? sceneIdx : ZERO;` 之后直接 `scene.flowState = 'weapon_select'; scene.phase = 'playing'; scene.overlay = null; scene.draftSession = null;`。由 `title_start_btn` → `openWeaponSelect()` 进入；`triggerActionById` 另有 `if (id.startsWith('weapon_card_')) { ... startRunWithWeapon(wid); }`，`runActionFromTarget` 的 `kind === 'card' && scene.flowState === 'weapon_select'` 也走 `startRunWithWeapon`；键盘 `Digit1..3` / 左右方向改选中索引 / `Enter`、`Space` 开始 / `Escape` 回标题。
  - `startRunWithWeapon(weaponId)`：`scene.metaRanks = { ...save.metaRanks }; scene.restart(weaponId); save.lastUsedWeapon = weaponId; writeSave(save);`。
  - 18:10:44 复核 `main.ts` 中 `weapon_select` 3 处命中、`startRun` 2 处命中；`scene.ts`（18:07:40）里仍不出现 `weapon_select` 字面量赋值——由 `main.ts` 直接设 `scene.flowState`（原建议的 `enterWeaponSelect()` 改名路径不是必须的）。
  - **限制**：当前 `tsc` 失败（F-12），未做真实运行冒烟。
- **规格依据**（`docs/design/flow-ui-f1.json`）
  - `flow.stateMachine.states` 含 `"weapon_select"`（原文见 F-01）。
  - `flow.title.buttons[0]` 原文：`{"id":"title_start_btn","label":"开始游戏","action":"state = weapon_select","pcKey":"Enter"}`
  - `ui.screens.weaponSelect.visibleWhen` 原文：`"state == 'weapon_select'"`；6 个元素（`weapon_select_title`、`weapon_card_1..3`、`weapon_confirm_btn` 等）。
  - `flow.restart.steps[2]` 原文：「3. 进入 state = weapon_select（默认高亮上一局武器）；确认武器后按 runStart 流程进入 R0 start_01 出生点 (152,92)」
- **可复现检查**
  - `Select-String -Path game/src/main.ts -Pattern 'weapon_select'` → 3 处（18:10:44）；`Select-String -Path game/src/main.ts -Pattern "scene\.flowState = 'weapon_select'"` → 1 处（`openWeaponSelect` 内）。
  - `Select-String -Path game/src/game/scene.ts -Pattern "this\.flowState\s*=\s*'" -AllMatches` → 仍只有 `victory / title / playing / dying / death`；`weapon_select` 在 `main.ts` 里赋值。旧快照的 Node 复现（`typeof s.startRun === 'undefined'`）不再作为现状依据。
- **建议修法**：已实施（main 直接设 `scene.flowState = 'weapon_select'` + `startRunWithWeapon`）。剩余：修 F-12 后实跑「标题 → 开始 → weapon_select → 确认 → playing → 存档 lastUsedWeapon 写入」。
- **复核状态**：已对照 18:09:00 `main.ts` 工作树复核（18:10:44），**已修复**。

### F-03 【已修复】覆盖层 `pause` / `pause_settings` 曾没有任何入口（原阻断）—— 18:09:00 版 `main.ts` 已接线

- **原偏差（18:06–18:08 快照）**：`game/src/game/scene.ts` 里 `this.overlay = '…'` 的字面量只出现 `'blessing_draft'`（其余赋 `null`）；没有 `'pause'` / `'pause_settings'`；全文件没有 `togglePause` / `openPause` / `pauseSettings` / `resume` 方法；`flowUi.ts` 的 pause 绘制分支运行时永远画不到。
- **修复复核（复核时间 18:10）**
  - 18:09:00 版 `main.ts`：`const togglePause = (): void => { if (scene.flowState !== 'playing') return; if (scene.overlay === null) scene.overlay = 'pause'; else if (scene.overlay === 'pause') scene.overlay = null; else if (scene.overlay === 'pause_settings') scene.overlay = 'pause'; };`
  - 入口：keydown 里 `playing` 无覆盖层时 `Escape`/`KeyP` → `togglePause()`，`overlay === 'pause'` 时 `Escape`/`KeyP` → `togglePause()`，`pause_settings` 时 → `closeSettingsOverlay()`；`hud_pause_icon` → `togglePause()`；`TouchControls` 的暂停回调 `() => togglePause()`。
  - 按钮：`pause_resume_btn` → `scene.overlay = null`；`pause_restart_btn` → `scene.abandonRun(); commitSettlementIfReady();`；`pause_settings_btn` → `scene.overlay = 'pause_settings'`；`pause_title_btn` → `returnToTitle()`（`scene.discardToTitle()`）；`settings_back_btn` → `closeSettingsOverlay()`（`pause_settings` 时回到 `pause`）；`settings_music_btn` / `settings_sfx_btn` / `settings_shake_btn` / `settings_aim_btn` 翻转 `save.settings[k]` 并 `writeSave(save)`。title 的设置用 `uiViewState.settingsFromTitle = true` 走同一套 `settings_*` 按钮（不设 overlay）。
  - 18:10:44 复核：`togglePause` 在 `main.ts` 5 处命中；`scene.overlay = 'pause'` / `'pause_settings'` 均在 `main.ts`；`scene.ts`（18:07:40）的 `this.overlay = '…'` 字面量仍只有 `blessing_draft`（暂停由 main 直接设）。
  - **限制**：当前 `tsc` 失败（F-12），未做真实运行冒烟（世界是否冻结由 `scene.update` 开头 `if (this.flowState !== 'playing' || this.overlay !== null) return;` 与 main 的 `stepRealTime` 判定保证，静态可读）。
- **规格依据**（`docs/design/flow-ui-f1.json`）
  - `flow.stateMachine.overlays` 含 `"pause"`、`"pause_settings"`（原文见 F-01）。
  - `flow.pause.trigger` 原文（见 F-01）；`flow.pause.buttons` 四个按钮原文（`pause_resume_btn`「继续游戏」action「关闭暂停 overlay，恢复 playing」、`pause_restart_btn`、`pause_settings_btn`「打开 pause_settings 覆盖层」、`pause_title_btn`「返回 title（当前局不结算印记，直接丢弃）」）。
  - `flow.pause.note` 原文：「暂停界面打开期间所有敌人、弹幕、计时器停止推进」
  - `flow.stateMachine.worldPausedWhen` 原文含 `"overlay == 'pause'"`、`"overlay == 'pause_settings'"`。
  - `ui.screens.pause` 5 元素、`ui.screens.pauseSettings` 6 元素（`settings_title`、`music`、`sfx`、`shake`、`aim`、`back`）。
- **可复现检查**
  - `Select-String -Path game/src/main.ts -Pattern 'togglePause'` → 5 处（18:10:44）；`Select-String -Path game/src/main.ts -Pattern "scene\.overlay = 'pause'"` 等 → 命中。
  - `Select-String -Path game/src/game/scene.ts -Pattern "this\.overlay\s*=\s*'" -AllMatches` → 仍只有 `blessing_draft`（暂停覆盖层由 main 设）。旧快照的「`togglePause|Escape|KeyP` 0 命中」不再成立。
- **建议修法**：已实施（main 直接设 `scene.overlay = 'pause'` / `'pause_settings'` 并路由按钮/热键）。剩余：修 F-12 后实跑「playing → Esc → overlay=pause 且世界冻结 → 设置 → pause_settings → 返回 → 恢复」。
- **复核状态**：已对照 18:09:00 `main.ts` 工作树复核（18:10:44），**已修复**。

### F-04 【已修复】HUD 等级与金币文字曾不符合规格：`LV${level}` / `X${gold}`（应 `Lv.{level}` / `x{gold}`）—— 18:11:46 版已改

- **涉及文件与代码引文**（`game/src/game/flowUi.ts`）
  - `case 'hud_level_text': drawText(\`LV${scene.level}\`, x + 1, y + 2, '#6fe3f0', 1); break;`
  - `case 'hud_coin_text': drawText(\`X${scene.gold}\`, x, y + 2, '#f5c542', 1); break;`
- **规格依据**（`docs/design/flow-ui-f1.json`）
  - `ui.screens.hud.elements[id=hud_level_text].text` 原文：`Lv.{level}`
  - `ui.screens.hud.elements[id=hud_coin_text].text` 原文：`x{gold}`
  - 两者 `font` 均为 `8px pixel`（文本值直接抄规格即可）。
- **可复现检查**
  - `Select-String -Path game/src/game/flowUi.ts -Pattern 'LV\$\{scene\.level\}|X\$\{scene\.gold\}|Lv\.|x\{gold\}'` → 前两条命中（`LV${...}`、`X${...}`），后两条 0 命中。
  - 18:06 用 esbuild 打包 `flowSpec.ts` 读 JSON 原文比对：`hud_level_text.text = "Lv.{level}"`、`hud_coin_text.text = "x{gold}"`。
- **建议修法**：不要手写两个模板，用规格元素自带的 `text` 做占位替换：`const s = String(el.text ?? '').replace('{level}', String(scene.level))` / `.replace('{gold}', String(scene.gold))`；这样以后再改规格无需改代码。
- **修复复核（复核时间 18:12）**（`game/src/game/flowUi.ts` 18:11:46 版、22,065 字节）：
  - `case 'hud_level_text': drawText(String(el.text).replace('{level}', String(scene.level)), x + 1, y + 2, '#6fe3f0', 1); break;`
  - `case 'hud_coin_text': drawText(String(el.text).replace('{gold}', String(scene.gold)), x, y + 2, '#f5c542', 1); break;`
  - 即采纳了「用规格元素自带 `text` 做占位替换」的修法；`LV${...}` / `X${...}` 的旧字面量在 `flowUi.ts` 中不再存在（18:12:13 复 grep）。F-13 于 18:12:36 修复、tsc 18:13:36 exit 0；仍未做运行截图。
- **复核状态**：已对照 18:11:46 `flowUi.ts` 工作树复核（18:12:13），**已修复**（代码层）。

### F-05 【已修复】精英 1.25 倍最近邻放大曾不符合承诺的 `floor(d*16/20)` 采样——18:12:36 版改为预缩放画布 + `eliteNearestSourceIndex`

- **涉及文件与代码引文**（`game/src/game/renderer.ts`）
  - `const eliteScale = e.isElite ? ELITE.radiusMult : 1;`
  - `const drawW = Math.round(16 * eliteScale);`
  - `const drawH = Math.round((e.typeId === 'slime' && e.state === 'windup' ? 12 : 16) * eliteScale);`
  - `this.drawSpriteFlipped(drawObj, ix - drawW / 2, drawTop, drawW, drawH, e.facingSign < 0)`
  - `drawSpriteFlipped` 内 `ctx.drawImage(img, left, top, w, h)`（翻转分支同为 `drawImage(img, 0, 0, w, h)`）；构造与 resize 时 `this.ctx.imageSmoothingEnabled = false`。
  - 结论：**倍率做了**（普通 16→`round(20)`=20；史莱姆前摇 12→`round(15)`=15），但**采样落点由浏览器 `drawImage` 决定**，不是自写的 `floor(d*16/20)`。
- **规格依据**
  - `docs/design/content-f1.json` → `eliteVariant.radiusMult` = `1.25`；`eliteVariant.visualRule` 原文：「精灵绘制放大 radiusMult 倍并切换精英调色板，AI 状态机复用原普通敌人」；`eliteVariant.radiusPxFormula` 原文：「baseRadiusPx * radiusMult」。
  - `assets/pixel/manifest.json` 四条精英条目（`enemies/slime_elite_0/1.png`、`enemies/skeleton_archer_elite_0/1.png`）均有 `"display_scale":1.25`，尺寸 16×16。
  - #10 Thread seq=3（织码给 lead 的口径）原文：「采用与关闭 `imageSmoothingEnabled` 后 `drawImage(img, 0, 0, 20, 20)` 一致的最近邻像素映射，即目标像素 `d∈[0,20)` 采源像素 `floor(d*16/20)`。宽度分配呈固定周期 `[2,1,1,1]`…」；seq=4 lead 回「两点口径确认收到，按你写的执行」；seq=7 lead 再说「精英变体 16×16 按 display_scale 1.25 最近邻放大（floor(d*16/20)）」。→ 该采样映射已是验收口径。
- **可复现检查**（本次用 `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe --headless=new --disable-gpu --dump-dom file:///%TEMP%/eota-review-18/elite-scale-test.html`，临时 HTML 在 `%TEMP%`，不进仓库）
  1. 建一个 16×16 的源 canvas，每列用 `r/g/b` 编码列号 r，每行编码行号 g（两列相邻可区分）。
  2. `const d = dst.getContext('2d'); d.imageSmoothingEnabled = false; d.drawImage(src, 0, 0, 16, 16, 0, 0, 20, 20);` 读到 20×20。
  3. `getImageData` 读回 20 列源列索引（Edge 159 headless 实测）：`[0,1,1,2,3,4,5,5,6,7,8,9,9,10,11,12,13,13,14,15]`；行索引相同。
  4. `floor(d*16/20)` 对 d=0..19 = `[0,0,1,2,3,4,4,5,6,7,8,8,9,10,11,12,12,13,14,15]`。两者不等：本次浏览器实测重复源列/行为 1、5、9、13（每 5 个目标里第 2、3 个重复），承诺值是重复 0、4、8、12（第 1 个重复）。周期都不是 `[2,1,1,1]`。
  5. 复测可把 `drawImage` 换成 `createImageBitmap`/自写 `ImageData` 采样对比；也可直接在游戏里用 `ctx.getImageData` 量。
- **附注**：史莱姆前摇目标高 `round(12*1.25)=15`，高度与宽度 (20) 不再保持同一倍率，见 F-05 第 3 条引文；规格未单独规定前摇压缩帧的取整，这点记入观察、不另立偏差。
- **建议修法**：不要依赖浏览器缩放规则。用 `OffscreenCanvas(20,20)`（或预生成 20×20 的 `ImageBitmap` 缓存）按 `srcX = Math.floor(d * 16 / 20)`、`srcY = Math.floor(e * 16 / 20)` 用 `ImageData` 显式采样后整块 `drawImage` 到 `(left, top)`（1:1 不缩放）；加 verify 对照 20 列源索引 = `[0,0,1,2,3,4,4,5,6,7,8,8,9,10,11,12,12,13,14,15]`。若验收方最终只要求「最近邻无糊边」而不强制该公式，请把口径写回规格，本条可降级。
- **修复复核（复核时间 18:13:36–18:13:50）**（`game/src/game/renderer.ts` 18:12:36 版、24,754 字节）：
  - 绘制路径改为：`if (e.isElite && drawW !== 16 && drawH !== 16) { const pre = this.getNearestScaled(drawObj, drawW, drawH, \`${key}:${isFlash ? 'm' : 's'}:${drawW}x${drawH}\`); this.drawSpriteFlipped(pre, ix - drawW / 2, drawTop, drawW, drawH, e.facingSign < 0); }`，`drawSpriteFlipped` 的签名已接受 `HTMLImageElement | HTMLCanvasElement`。
  - 新增 `private getNearestScaled(src, dstW, dstH, cacheKey): HTMLCanvasElement`：建 `dstW×dstH` 的 canvas，用 `const sy = eliteNearestSourceIndex(dy, sh, dstH);` / `const sx = eliteNearestSourceIndex(dx, sw, dstW);` 从 `getImageData` 逐像素拷贝 → `octx.putImageData(outImg, 0, 0)` → `this.scaledCache.set(cacheKey, out)`（缓存键含 spriteKey、是否闪白、宽高），之后 1:1 绘制不二次缩放。
  - 新增导出纯函数 `export function eliteNearestSourceIndex(dstIndex: number, srcSize: number, dstSize: number): number { return Math.min(srcSize - 1, Math.floor((dstIndex * srcSize) / dstSize)); }`，注释原文「精英最近邻放大源像素下标：srcIndex = floor(dstIndex * srcSize / dstSize)。纯函数导出供 verify 直接核对 16→20 映射为 [0,0,1,2,3,4,4,5,6,7,8,8,9,10,11,12,12,13,14,15]。」
  - **实测（18:13:50）**：`node game/node_modules/esbuild/bin/esbuild src/game/renderer.ts --bundle --format=cjs --platform=node --outfile=%TEMP%/r18.js` → `node -e "…[...Array(20).keys()].map(i=>m.eliteNearestSourceIndex(i,16,20))"` → 输出 `eliteNearestSourceIndex 16->20: [0,0,1,2,3,4,4,5,6,7,8,8,9,10,11,12,12,13,14,15]`，`expected floor : [0,0,1,2,3,4,4,5,6,7,8,8,9,10,11,12,12,13,14,15]`，`equal= true`，`node exit=0`。
  - 未做：真实浏览器里截精英 20×20 画面复核（本轮只读，没有起 dev server）。`verify.mjs` 仍未加该用例（F-07）。
- **复核状态**：已对照 18:12:36 `renderer.ts` 工作树复核（18:13:36–18:13:50），**已修复**（代码 + 纯函数实测）。

### F-06 【一般】缺失的 10 个 PNG 没有登记进 README 缺口清单（跳过渲染成立）

- **涉及文件与代码引文**
  - `game/README.md`（36,404 字节，mtime 17:29:32，早于 #10 开工）中与 10 键相关的只有旧表的 2 处：一行以「| Boss `abyss_warden` 本体 |」开头提到 `abyss_warden_cast_0.png`「#9 明确延后未出」；一行「| 剑气弹（`r_sword_wave`） |」提到 `projectiles/wave_sword.png`。其余 8 个键（`burn_0`、`burn_1`、`frost_mark`、`explosion_0`、`explosion_1`、`explosion_2`、`shatter_0`、`shatter_1`）在 README 中 0 命中；README 没有「#10 缺失 10 PNG」的新缺口清单。
  - `game/src/game/assets.ts` 对这 10 个键**全无定义**；`game/src/game/renderer.ts` 只出现 `wave_sword`（注释说程序画横向青色像素条）——即「跳过渲染 / 程序表现」这一半成立，没有引入新断链。
  - 对照 #10 Thread seq=1 给的 10 个键全名：`boss/abyss_warden_cast_0.png`、`projectiles/wave_sword.png`、`vfx/burn_0.png`、`vfx/burn_1.png`、`vfx/frost_mark.png`、`vfx/explosion_0.png`、`vfx/explosion_1.png`、`vfx/explosion_2.png`、`vfx/shatter_0.png`、`vfx/shatter_1.png`。
- **规格依据**
  - #10 Thread seq=7 lead 原文：「可延后的 6 项 / 10 个 PNG（剑气波 24×24、爆炸特效 48×48 等）本版未做，若程序逻辑引用到这些键，就跳过渲染并在 README 缺口清单登记，不要临时造图。」
  - #10 Thread seq=1 原文：「仍缺 10 个 PNG（#9 列为可延后，第一版需占位或程序绘制，并在交付说明写明）」
  - `docs/design/art-requests-f1.md` §3 缺口清单总表同样列了这些可延后素材。
- **可复现检查**：`Select-String -Path game/README.md -Pattern 'abyss_warden_cast|wave_sword|burn_0|burn_1|frost_mark|explosion_0|explosion_1|explosion_2|shatter_0|shatter_1'` → 只有前两条命中（旧行 223、226）；`Get-Item game/README.md` → 36404 / 17:29:32。
- **建议修法**：README 新增「#10 缺失 10 PNG」表：键名、manifest 路径、当前程序表现（Boss 施法姿态→程序表现 / `wave_sword`→渲染器程序画剑气条 / 其余 VFX→程序粒子或图形）、来源备注（#9 列为可延后）。并在提交说明引用该表。
- **复核状态**：已对照 18:13:46–18:14:46 工作树复核（`README.md`/`verify.mjs` 等 mtime 未变），**仍存在**。

### F-07 【一般】`verify` 脚本仍是 #10 之前旧版：#10 专项门禁与两项新约定检查都没落盘

- **涉及文件与代码引文**
  - `game/scripts/verify.mjs`（45,282 字节、mtime 17:16:19，早于 `flowSpec.ts` 17:54 / `scene.ts` 18:03 等落盘）中 `flowSpec`、`flowUi`、`touchLayout`、`draftSession`、`eota_save` 全部 0 命中；仍是旧 36 项检查（`game/package.json`：`"verify": "npm run build && node scripts/verify.mjs"`）。
  - #10 Thread seq=14 织码自述「随后更新 verify 旧重开断言并新增 #10 专项门禁」，截至快照未落盘。
- **规格依据**
  - #10 Thread seq=4 lead 原文：「两点口径确认收到，按你写的执行，并请在 #10 的 verify 里各加一条对应检查（精英取整的像素映射、投射物朝向与速度方向一致）」
  - #10 Thread seq=3 织码原文：「#10 的 verify 会加检查验证不同飞行角下弹道朝向与速度方向一致」
  - #10 卡 resultDefinition 要求复核 `game/` 下的 verify 脚本。
- **可复现检查**：`Select-String -Path game/scripts/verify.mjs -Pattern 'flowSpec|flowUi|touchLayout|draftSession|eota_save' | Measure-Object` → `Count : 0`；`Get-Item game/scripts/verify.mjs` → 45282 / 17:16:19。
- **建议修法**：在 verify 里至少补：#10 专项（9 屏 66 元素 rect 与规格比对、6 态 + 3 覆盖层可达性、4 个祝福来源、宝箱一次性 rare 三选一、antiMisclick 0.25s、触控 3 档 minGap ≥8、存档键读写与异常回退），以及上述两条约定检查（精英 20 列源索引用 F-05 的期望值；投射物按不同 speed 角度验证 `atan2` 与素材 0° 的对应）。**本轮只读，未运行 build/verify**（会写 `game/dist` 等产物）。
- **复核状态**：已对照 18:13:46–18:14:46 工作树复核（`README.md`/`verify.mjs` 等 mtime 未变），**仍存在**。

### F-08 【已修复】防误触 0.25 s 曾只拦 UI 命中，`scene.rerollDraft()` 在 0.25 s 内仍可成功——18:11:46 版已加判断

- **涉及文件与代码引文**（`game/src/game/scene.ts`）
  - `rerollDraft(): boolean { const d = this.draftSession; if (!d || d.rerollLeft <= 0) return false; d.choices = drawDraftChoices(...); d.rerollLeft -= 1; return true; }` —— **没有 `ageSec < DRAFT_ANTI_MISCLICK_SEC` 判断**。
  - 同文件 `declineDraft(): boolean { const d = this.draftSession; if (!d || d.ageSec < DRAFT_ANTI_MISCLICK_SEC) return false; ... }`，`confirmDraft` 同样查 `d.ageSec < DRAFT_ANTI_MISCLICK_SEC`。
  - `flowUi.clickableTargets` 里 `if (el.id === 'draft_reroll_btn') enabled = Boolean(scene.draftSession && scene.draftSession.rerollLeft > 0 && scene.canChooseDraft);` —— 只在点击命中时挡；任何直接调用（热键/verify/调试）会绕过。
- **规格依据**（`docs/design/flow-ui-f1.json`）
  - `blessingDraft.antiMisclickSec` = `0.25`
  - `ui.screens.blessingDraft.elements[id=draft_reroll_btn]` 的 `hotkey` = `R`、`enabledWhen` 原文：「rerollLeft > 0 且 elapsedSinceOpen >= 0.25 s」；`draft_decline_btn` 的 `enabledWhen` 原文：「elapsedSinceOpen >= 0.25 s」。→ 0.25 s 内刷新与放弃都不应生效
  - `blessingDraft.reroll.freeRerollsPerDraft` = `1`
- **可复现检查**（Node 实例化打包后的 `GameScene`，18:05:03 实测）
  - `s.debugOpenDraft('common','level_up')` → `overlay=blessing_draft age=0 canChooseDraft=false rerollLeft=1`
  - `s.rerollDraft()` → 返回 `true`，`rerollLeft` 1→0，`age=0`，`canChooseDraft=false`
  - 随后 `s.confirmDraft(0)` → `false`；`s.declineDraft()` → `false`（说明防误触对另两个入口生效）
- **建议修法**：`rerollDraft()` 开头加 `if (!d || d.ageSec < DRAFT_ANTI_MISCLICK_SEC) return false;`（或统一走一个 `canStartDraftAction()`）；verify 加一条「打开后立即调 rerollDraft 返回 false、0.25 s 后返回 true」。
- **修复复核（复核时间 18:12）**（`scene.ts` 18:11:46 版、88,633 字节）：
  - 新版 `rerollDraft(): boolean { const d = this.draftSession; if (!d || d.ageSec < DRAFT_ANTI_MISCLICK_SEC || d.rerollLeft <= 0) return false; d.choices = drawDraftChoices(...); d.rerollLeft -= 1; return true; }` —— 已加 `ageSec < DRAFT_ANTI_MISCLICK_SEC` 判断（与 `confirmDraft` / `declineDraft` 一致）。
  - 未在 18:11:46 版上重跑 Node 动态复现（只读；18:13:36 tsc 已 exit 0）；以上是源码引文核对。`verify.mjs` 仍未加「0.25 s 内 rerollDraft 返回 false」的用例（见 F-07）。
- **复核状态**：已对照 18:11:46 `scene.ts` 工作树复核（18:12:13），**已修复**（代码层）。

### F-09 【已修复】6 态 / 3 覆盖层的类型联合是手写字面量；运行时曾只校验 states 未校验 overlays——18:11:46 版已补 `EXPECTED_OVERLAYS`

- **涉及文件与代码引文**（`game/src/game/flowSpec.ts`）
  - `export type FlowState = 'title' | 'weapon_select' | 'playing' | 'dying' | 'death' | 'victory';`
  - `export type OverlayKind = 'blessing_draft' | 'pause' | 'pause_settings';`
  - `FLOW_STATES` / `FLOW_OVERLAYS` 的值来自 `docs/design/flow-ui-f1.json` 的 cast；对 states 有 `EXPECTED_STATES` 齐全性断言，**没看到对 overlays 的同等断言**（只读检视）。
- **规格依据**：`flow.stateMachine.states`、`flow.stateMachine.overlays` 原文见 F-01；任务要求「命名取自规格原值」。
- **可复现检查**：`Select-String -Path game/src/game/flowSpec.ts -Pattern "export type FlowState|export type OverlayKind|EXPECTED_"`；再打包 `flowSpec.ts` 核对 `FLOW_STATES`/`FLOW_OVERLAYS` 与 JSON 相等（§6 实测相等）。
- **建议修法**：类型用 JSON 推导（如以常量断言 `as const` 的 `typeof FLOW_STATES[number]`），或对 overlays 也加 `EXPECTED_OVERLAYS` 断言；这样规格变动会编译/启动即报错而不是漂移。
- **修复复核（复核时间 18:12）**（`flowSpec.ts` 18:11:46 版、7,966 字节）：
  - 已新增 `const EXPECTED_OVERLAYS = ['blessing_draft', 'pause', 'pause_settings'];`，随后 `for (const o of EXPECTED_OVERLAYS) { ... if (!FLOW_OVERLAYS.includes(o as OverlayKind)) throw new Error(\`flow.stateMachine.overlays 缺少覆盖层 ${o}\`); ... }` 以及 `if (FLOW_OVERLAYS.length !== EXPECTED_OVERLAYS.length) throw new Error('flow.stateMachine.overlays 覆盖层数与预期 3 覆盖层不符');`。
  - 残留（建议级）：`export type OverlayKind = 'blessing_draft' | 'pause' | 'pause_settings';` 仍是手写字面量联合（未改为由常量推导）；运行时断言现已能兜住漂移。
- **复核状态**：已对照 18:11:46 `flowSpec.ts` 工作树复核（18:12:13），**已修复**（overlays 断言）。

### F-10 【建议｜部分已修复】数值同源读取的残留硬编码：`10`、祭坛面板 rect、`const floor = 1`

- **涉及文件与代码引文**
  - `flowUi.ts`：`drawButtonBox(ctx, dBtn.rect, \`放弃 (+${10}金)\`, can);` —— 10 应取已存在的 `DRAFT_DECLINE_GOLD`（其值实测 10，来自 `blessingDraft.decline.rewardGold`）。
  - `flowUi.ts` 另有 `ALTAR_BUTTONS` 的 4 个手写 rect（如 `[80, 48, 160, 18]`、`[110, 120, 100, 20]`）与祭坛标题 `[72, 30, 176, 12]`，均不在 `flow-ui-f1.json` 的 9 屏 66 元素里 → **属程序自定的祭坛面板，不是已验收规格元素**，但应在提交说明里标为「占位/程序自定」。
  - `scene.ts` 的 `settleRun` 里有 `const floor = 1;`（硬编码层号）。
  - `flowSpec.ts` 读 `reroll.freeRerollsPerDraft` 时带 `: 1` 兜底字面量（与 JSON 现值 1 一致，不报错）。
  - 反过来，通过项：`tuning.ts` 直接 import JSON（`export const TUNING = rawTuning as unknown as TuningData;`）并用 `F1_ENEMIES = TUNING.enemies.filter(...)` 等派生；`PATTERN_PARAMS` 只有 12 个 JSON 里没有的键（slimeLungeTriggerPx 48、batSineAmplitudePx 12、batSineFreqHz 3、meleeWindupSec 0、meleeSlashEffectSec 0.12、knockbackDurationSec 0.12、meleeComboResetSec 1.0、projectileRadiusPx 3、swordWaveSpeedPx 360、heroIdleFrameSec 0.5、heroWalkFrameSec 0.12、enemyFrameSec 0.3），其中 projectileRadiusPx、swordWaveSpeedPx 标了「占位」。未发现把 `tuning-v0.1.json` 已有数值重抄一份的情况（抽看）。
- **规格依据**：`blessingDraft.decline.rewardGold` = `10`、`blessingDraft.decline.label` 原文「放弃 (+10金)」；`docs/design/tuning-v0.1.json` 的 `eliteVariant` 等字段；任务要求「数值同源读取（tuning.ts 与 PATTERN_PARAMS 不留硬编码数值）」。
- **可复现检查**：`Select-String -Path game/src/game/*.ts -Pattern '放弃 \(\+\$\{10\}金\)|const floor = 1|DRAFT_DECLINE_GOLD'`；`node -e "const F=require(...flowSpec); console.log(F.SAVE_STORAGE_KEY, F.DRAFT_ANTI_MISCLICK_SEC, F.DRAFT_DECLINE_GOLD, F.DRAFT_FREE_REROLLS)"` → `eota_save_v1 0.25 10 1`（§6）。
- **建议修法**：标签改用 `DRAFT_DECLINE_GOLD`（或规格 `el.text`）；`floor` 从当前层配置取；祭坛面板/按钮加常量注释并登记为「程序自定占位」；`PATTERN_PARAMS` 的每个值在 README 或注释中保留出处一行。均为建议级，不阻断。
- **18:11:46 部分修复复核（复核时间 18:12）**：
  - 已改：`flowUi.ts` 里 `drawButtonBox(ctx, dBtn.rect, \`放弃 (+${DRAFT_DECLINE_GOLD}金)\`, can);` 并 `import { DRAFT_DECLINE_GOLD } from './flowSpec';`（不再写 `10`）。
  - 已改：`scene.ts` 的 `const floor = FLOOR;`（原 `const floor = 1;`）；`FLOOR` 定义在 `content.ts`、`flowUi.ts` 有 `import { FLOOR } from './content';`；18:11:46 版 `scene.ts` 漏 import → tsc `TS2552: Cannot find name 'FLOOR'`（当时单列 **F-13**，18:12:36 已补 `FLOOR,` 并修复，见 F-13）。
  - 已改：`persistence.ts` 的祭坛上限/价格改读 `tuning-v0.1.json` 的 `deathAndRestart.metaUpgrades`（`altarMaxRank(key)`；`const list = TUNING.deathAndRestart.metaUpgrades;`），`main.ts` 改为 `if (rank >= altarMaxRank(key)) return false;` —— 同时修掉了 F-12。
  - 仍在：`flowUi.ts` 的 `ALTAR_BUTTONS` 手写 rect / 祭坛标题 rect 仍为程序自定（不在 9 屏 66 元素规格内），仍建议在提交说明标为占位；`flowSpec.ts` 的 `: 1` 兜底仍在（与 JSON 现值一致）。
- **复核状态**：已对照 18:13:46 工作树复核，**部分修复，保留为建议级**（残余为祭坛面板 rect 登记；18:11:46 版的 `FLOOR` 导入缺口已在 18:12:36 修复，见 F-13）。

### F-11 【状态变更记录】`tsc --noEmit` 18:06 exit 0 → 18:09:59 起 exit 2（F-12）→ 18:13:36 恢复 exit 0

- **历史**（#10 Thread seq=10，织码3 17:57 只读核对）：「`npx tsc --noEmit` 报 3 错——flowUi.ts(7,10) `uiElement` 未使用、flowUi.ts(268,58) `RoomRuntime` 无 `visited`、flowUi.ts(400,59) `victory` 未使用」。18:06:44 复核实测（当时 `scene.ts`/`renderer.ts` 18:03:09 版）：同一命令 **exit 0、0 报错**，1.2 s；18:08 复跑仍 exit 0；织码 seq=14（18:06）也自报 0 错 → 当时记为「已修复」。
- **18:09:59 回落**：`node game/node_modules/typescript/bin/tsc -p game/tsconfig.json --noEmit` → **exit 2**，1 个报错：`game/src/main.ts(318,28): error TS2339: Property 'maxRank' does not exist on type '{ hpBase: number; hpPerRank: number; dmgPerRank: number; dashPerRank: number; dashCap: number; }'.`；18:10:44 再跑仍 exit 2。触发点是 `main.ts` 18:09:00 版新增的 `buyMetaRank` 引用了 `META_RULES.maxRank`。**状态改为「已回退」，详见 F-12。**
- **未覆盖**：仍未跑 `npm run build`（`tsc --noEmit && vite build`，会写 `game/dist`）与 `verify`，只实测了类型检查。
- **18:13:36 终态**：18:11:46 版修掉 F-12，18:12:36 版修掉 F-13（`scene.ts` 补 `FLOOR` import）。在 `game` 目录跑**项目自己的** `node node_modules/typescript/bin/tsc --noEmit` → **exit 0、无输出**、1.2 s。本条只作「曾回退、已恢复」的时点记录；F-12、F-13 的修复证据各见其条目。

### F-12 【已修复】18:09:00 版 `main.ts` 曾引用不存在的 `META_RULES.maxRank`：`tsc --noEmit` exit 2（18:09:59 起；18:11:46 版已改）

- **涉及文件与代码引文**
  - `game/src/main.ts`（731 行、29,799 字节、mtime 18:09:00）：
    - `const buyMetaRank = (key: 'hp' | 'dmg' | 'dash'): boolean => { const rank = save.metaRanks[key]; if (rank >= META_RULES.maxRank) return false; ... }`
    - 报错行原文：`if (rank >= META_RULES.maxRank) return false;`
  - `game/src/game/flowSpec.ts` 的 `export const META_RULES = { hpBase: ..., hpPerRank: ..., dmgPerRank: ..., dashPerRank: ..., dashCap: ... };` **只有这 5 个字段，没有 `maxRank`**；`Select-String -Path game/src/game/flowSpec.ts,game/src/game/flowUi.ts,game/src/main.ts -Pattern 'maxRank'` → 仅 `main.ts:318` 1 处命中。
  - 附注：`maxRank` 在已验收数值里确实存在——`docs/design/tuning-v0.1.json` → `deathAndRestart.metaUpgrades` 三条各带 `maxRank`；当前 `game/src/game/persistence.ts` 另有占位 `export const PLACEHOLDER_ALTAR_MAX_RANK = 5;`（`altarUpgradeCost` 用 `PLACEHOLDER_ALTAR_BASE_COST * Math.pow(2, ...)`）。若只是补常量，请先与验收方确认按规格的 3 还是占位的 5（本清单只指出编译错误，不判定占位规则）。
- **规格依据**
  - `docs/design/tuning-v0.1.json` → `deathAndRestart.metaUpgrades[0]` 原文：`{"id":"meta_hp","name":"生命锤炼","maxRank":3,"bonusPerRank":"+6 最大生命（满级+18）","rankCosts":[20,40,60]}`；`meta_dmg` `maxRank: 3`、`rankCosts: [25,50,75]`；`meta_dash` `maxRank: 3`、`rankCosts: [20,40,60]`。
  - QA checklist 要求复核所涉模块的类型检查／构建可过；类型错误阻断 `tsc --noEmit`，进而阻断 `npm run build`（`tsc --noEmit && vite build`）。
- **可复现检查**
  - `node game/node_modules/typescript/bin/tsc -p game/tsconfig.json --noEmit` → `game/src/main.ts(318,28): error TS2339: Property 'maxRank' does not exist on type '{ hpBase: number; hpPerRank: number; dmgPerRank: number; dashPerRank: number; dashCap: number; }'.`，**exit 2**，1.2 s（18:09:59）；18:10:44 复跑仍 exit 2。
  - 对照：18:06:44 同一命令 exit 0（当时 `main.ts` 仍是 17:09:36 版）→ 错误由 18:09:00 的 `main.ts` 改写引入。
  - 本轮只读，未改任何代码，也未运行写 `game/dist` 的 `npm run build` / `verify`。
- **建议修法**：同源补 `maxRank`：在 `flowSpec.ts` 读 `deathAndRestart.metaUpgrades`（三条的 `maxRank` 与 `rankCosts`）得到 `META_RULES.maxRank`（或按 key 映射各 `maxRank` / `rankCosts`），不要手写 3 或 5；同时让 `persistence.altarUpgradeCost` 的占位与规格一致或保留已获准的占位并在 README 标注。修完重跑 tsc → exit 0，再跑 build / verify。
- **修复复核（复核时间 18:12:13；tsc 复跑 18:13:36）**（18:11:46 版 `main.ts` 29,805 字节、`persistence.ts` 5,026 字节、`flowUi.ts` 22,065 字节）：
  - `main.ts` 的 import 已含 `altarMaxRank`；报错行改为 `if (rank >= altarMaxRank(key)) return false;`。
  - `persistence.ts` 已删除 `PLACEHOLDER_ALTAR_MAX_RANK`，改为从 tuning 派生：`const list = TUNING.deathAndRestart.metaUpgrades;`，并导出 `export function altarMaxRank(key: MetaKey): number`（按 `metaUpgrades` 的 `maxRank` / `rankCosts` 取，缺失或长度不符会 `throw new Error(\`tuning deathAndRestart.metaUpgrades 缺少或 rankCosts 长度不符: ${id}\`)`）；存档加载也 clamp 到 `altarMaxRank(...)`。
  - `flowUi.ts` 同样 `import { altarUpgradeCost, altarMaxRank, type MetaKey } from './persistence';`；全仓 grep `META_RULES.maxRank` 0 命中（18:12:13）。
  - 18:13:36 用项目 `tsc --noEmit` 复跑 **exit 0**（1.2 s）。
- **复核状态**：已对照 18:11:46 版工作树 + 18:13:36 tsc 复核，**已修复**。

### F-13 【已修复】18:11:46 版 `scene.ts` 引用未导入的 `FLOOR`：`tsc --noEmit` exit 2（18:12:13 实测；18:12:36 已补 import）

- **涉及文件与代码引文**（`game/src/game/scene.ts` 18:11:46 版、88,633 字节）
  - `private settleRun(...): void { if (this.lastSettlement) return; const floor = FLOOR; ...`（18:11:46 把 `const floor = 1;` 改为 `const floor = FLOOR;`，见 F-10 修复）
  - 当时 `scene.ts` 顶部 `import { ... } from './content';` 的清单里没有 `FLOOR`；同一时刻 `flowUi.ts` 有 `import { FLOOR } from './content';` → `FLOOR` 是 `content.ts` 的既有导出。
- **规格依据**
  - `game/package.json` → scripts `"build": "tsc --noEmit && vite build"`：类型错误阻断 build 与 `verify`；另见 #18 的「自测 / 质量」要求。
  - 数值同源要求见 F-10 与 `docs/design/tuning-v0.1.json`。
- **可复现检查**
  - `cd game; node node_modules/typescript/bin/tsc --noEmit`（18:12:13）→ `game/src/game/scene.ts(2127,19): error TS2552: Cannot find name 'FLOOR'. Did you mean 'floor'?`，exit 2。
  - 当时 `Select-String -Path game/src/game/scene.ts -Pattern 'FLOOR'` 只命中 `const floor = FLOOR;` 1 处（没有 import）。
- **建议修法（已由 #10 采纳）**：在 `scene.ts` 的 `from './content'` 导入清单补 `FLOOR,`（不要回退成硬编码 `1`）。
- **修复复核（复核时间 18:13:36）**（`scene.ts` 18:12:36 版、88,738 字节）：
  - `scene.ts` 的 content 导入清单已出现 `FLOOR,`（`Select-String -Path game/src/game/scene.ts -Pattern 'FLOOR'` → 导入行 + `const floor = FLOOR;`）。
  - 18:13:36 在 `game` 目录 `node node_modules/typescript/bin/tsc --noEmit` → **exit 0**、无输出、1.2 s。
- **复核状态**：已对照 18:12:36 版 `scene.ts` 复核（18:13:36），**已修复**。

## 3. 待确认项（缺信息，未判为偏差）

### Q-01 任务卡点名的 `uiLayer.ts` 在工作树中不存在

- **现象**：`game/src/` 下没有 `uiLayer.ts`；任务卡要求复核「flowSpec.ts、flowUi.ts、scene.ts、uiLayer.ts、touchControls.ts…」。`flowUi.ts`（21,477 字节，18:00:03）已含 `drawFlowUi`、`clickableTargets`、`hitTestUi`、`drawUiText` 等 9 屏 UI 绘制与命中，**推测**它取代了 `uiLayer.ts`；#10 Thread seq=6 曾写「新建 `uiLayer.ts` 渲染 9 屏 66 元素并接线全部按钮与热键」。
- **缺什么信息才能判定**：需要 @织码 在 #10 提交说明里确认文件是否已改名/合并（还是打算另写 DOM 版 `uiLayer.ts`）。若已由 `flowUi.ts` 取代，请在验收清单把文件名按实际更新；本清单不把它记为偏差。
- **现场**：`Get-ChildItem game/src -Recurse -Filter uiLayer.ts` → 无；`Get-ChildItem game/src/game` → assets.ts、blessings.ts、content.ts、flowSpec.ts、flowUi.ts、persistence.ts、renderer.ts、scene.ts、tuning.ts、world.ts + 子目录。

### Q-02 极矮宽屏 1200×300（wide 档）下 `computeTouchLayout` 抛错；是否属支持视口待定

- **现象**：`T.computeTouchLayout(1200,300)` 抛 `touchLayout 在 1200×300（wide）无法在 12 轮内满足 btn-attack 与 btn-dash 的 8 CSS px 间距`；而 `touchLayout.referenceViewports` 的 4 个参考视口（568×320、844×390、1100×600、1280×720）全部通过（9.84 / 29.80 / 15.00 / 38.40 px ≥ 8），另测 360×200、900×260、1280×400 也通过（恰好 8.00 px）。
- **缺什么信息才能判定**：规格只给 4 个参考视口 + `minGapRule`「任意两触控按钮矩形边缘间距 ≥ 8 CSS px（同档位内检查）」，没有规定极矮窗口下应抛错、降级还是缩小按钮。需要 @织码/验收方确认支持的最小视口清单（或改为 clamp 到视口内、间距不足时降档/缩小而不抛异常）。
- **可复现检查**：打包 `touchControls.ts` 后在 Node 调 `computeTouchLayout(1200,300)` → catch 到上述 error（§6）。

## 4. 复核方法、快照与只读佐证

### 4.1 只读范围与快照（18:13:46 最后复读）

- 复核开始时 workspace 顶层：`assets`、`docs`、`game`、`project-001`；`docs/` 下只有 `art`、`design`、`review-combat`（`docs/review` 复核期间新建，仅写入本文件）。
- 工作区不是 git 仓库：`git status --short` → `fatal: not a git repository (or any of the parent directories): .git`（exit 1），所以用 mtime + 文件大小作只读佐证。
- 提交前最后复核（18:13:46）的文件 mtime / 字节数（`flowSpec` 7966 @18:11:46、`flowUi` 22065 @18:11:46、`scene` 88738 @18:12:36、`renderer` 24754 @18:12:36、`tuning` 6524 @18:11:46、`persistence` 5026 @18:11:46、`main` 29805 @18:11:46；其余未变）：

| 文件 | 字节 | mtime |
|---|---:|---|
| game/src/game/flowSpec.ts | 7966 | 18:11:46 |
| game/src/game/flowUi.ts | 22065 | 18:11:46 |
| game/src/game/scene.ts | 88738 | 18:12:36 |
| game/src/game/renderer.ts | 24754 | 18:12:36 |
| game/src/game/assets.ts | 8180 | 17:45:06 |
| game/src/game/tuning.ts | 6524 | 18:11:46 |
| game/src/game/persistence.ts | 5026 | 18:11:46 |
| game/src/main.ts | 29805 | 18:11:46 |
| game/scripts/verify.mjs | 45282 | 17:16:19 |
| game/README.md | 36404 | 17:29:32 |

- 复核期间 #10 的改动（按 mtime）：17:57–18:08 的结论按 18:03:09 版 `scene.ts`/`renderer.ts` 核对；18:07:40 `scene.ts`（87,517→88,039）与 18:09:00 `main.ts`（14,786→29,799，434→731 行）改写 → 18:10:44 重核，F-01/F-02/F-03 已修复、F-11 的 tsc exit 0 回退并入 F-12；18:11:46 又改 `main.ts` 29805、`scene.ts` 88633、`flowUi.ts` 22065、`flowSpec.ts` 7966、`persistence.ts` 5026、`tuning.ts` 6524 → 18:12:13 复核，F-04/F-08/F-09/F-12 已修复、F-10 部分修复、新错 F-13；18:12:36 改 `scene.ts` 88738、`renderer.ts` 24754 → 18:13:36 复核，F-13 已修复、F-05 已修复、tsc exit 0。未变的文件：`assets.ts` 8180 @17:45:06、`verify.mjs` 45282 @17:16:19、`README.md` 36404 @17:29:32、`docs/design/*` 16:27–16:45（`docs/design/tuning-playtest-criteria-v1.md` 18:05、`docs/design/tools` 18:07 有他人更新，不属本轮核对范围，未改动）。
- 所有临时脚本/HTML 都在 `%TEMP%\eota-review-18\`，没有写入仓库，也没有留给 `docs/review/`。

### 4.2 用到的检查命令（摘要）

| 用途 | 命令 | 结果 |
|---|---|---|
| 类型检查 | `node game/node_modules/typescript/bin/tsc --noEmit`（cwd=`game`，项目自带 typescript 5.7.2） | 18:06:44 exit 0 → 18:09:59 / 18:10:44 exit 2（F-12 `META_RULES.maxRank`）→ 18:12:13 exit 2（F-13 `FLOOR`）→ **18:13:36 exit 0**（1.2 s） |
| main 接线（18:11:46 新版，18:12:34 复测） | 逐关键字 `Select-String -Path game/src/main.ts -Pattern <关键字>` 求 `Matches.Count` 之和 | `flowUi=1 flowSpec=2 persistence=1 hitTestUi=2 clickableTargets=5 tickDraftAge=2 tickDying=1 flowState=16 weapon_select=3 togglePause=5 SAVE_STORAGE_KEY=4`（旧 17:09:36 版全 0；18:10:44 版相同） |
| 状态赋值 | `Select-String -Path game/src/game/scene.ts -Pattern "this\.flowState\s*=\s*'" -AllMatches` | scene 里为 victory/title/playing/dying/death；`weapon_select` 由 `main.ts` 的 `openWeaponSelect` 直接设 `scene.flowState = 'weapon_select'`（18:10:44） |
| 覆盖层赋值 | `Select-String -Path game/src/game/scene.ts -Pattern "this\.overlay\s*=\s*'" -AllMatches` | scene 里 `this.overlay` 仅 blessing_draft；`pause` / `pause_settings` 由 `main.ts` 的 `togglePause` 等直接设 `scene.overlay`（18:10:44） |
| 规格同名 | esbuild 打包 `flowSpec.ts` → `require` 后与 JSON 比较 | 见 §6 |
| 元素 rect | 同左（`flowUi` 源码检视 + JSON 统计） | 9 屏 66 元素；`flowUi.ts` 7 处四元字面量（祭坛面板/热区/兜底） |
| 触控布局 | esbuild 打包 `touchControls.ts` → `computeTouchLayout` | §6 |
| 精英放大 | ① 18:12 前的 `msedge --headless=new --dump-dom` 临时 HTML 读回 `drawImage` 像素列索引（旧实现，实测不满足）② 18:13:50 打包 `renderer.ts` 调 `eliteNearestSourceIndex` | §6.3 / §6.9 |
| 防误触 | esbuild 打包 `scene.ts` → `new GameScene()` → `debugOpenDraft` → `rerollDraft()` | §6 |
| 宝箱来源 | 同上 → `loadRoom('R6')` → 设玩家 `(152,72)` → `update(1/60, interactPressed)` | `overlay=blessing_draft`、`source=chest_open`、`pool=rare` |
| 缺失 PNG | `Select-String -Path game/README.md,game/src/game/assets.ts,game/src/game/renderer.ts -Pattern 'abyss_warden_cast|wave_sword|burn_0|burn_1|frost_mark|explosion_0|explosion_1|explosion_2|shatter_0|shatter_1'` | README 仅 2 个键；assets.ts 0；renderer 仅 wave_sword |
| 存档键 | 打包 `flowSpec.ts` → `SAVE_STORAGE_KEY` | `eota_save_v1`；persistence 用该常量读写 |

### 4.3 未覆盖 / 限制

- 未运行 `npm run build`、`npm run verify`（会写 `game/dist`、构建产物，违反只读）；未跑真实浏览器打开 `index.html` 的整机冒烟（只读要求）。`tsc --noEmit` 在 18:09:59–18:12:13 曾 exit 2（F-12 → F-13），18:13:36 复跑 exit 0；F-01/F-02/F-03/F-05 等的「已修复」是代码层（+ 纯函数）复核，不等于运行验收通过。
- 「9 屏 66 元素 rect 一致」只证明数据来源（rect 取自规格对象、无抄错）；**没有做逐像素截图/叠加比对**，也没有逐键实测热键/点击命中；`ui.screens.death`（12 元素）与 `victory`（11 元素）的逐元素绘制未逐条核对。
- 4 个祝福来源里只有 `chest_open` 做了 Node 逻辑级运行复现；`level_up` / `elite_clear` / `boss_kill` 只做了静态调用点核对（`queueDraft('common','level_up')`、`queueDraft(drop.draftPool,'elite_clear')`、`queueDraft(reward.draftPool,'boss_kill')` 都在，且 `queueDraft` 有 `if (source !== 'level_up' || !this.inCombat()) this.maybeOpenDraft();` 与 `if (head.source === 'level_up' && this.inCombat()) return;` 的战斗中延后逻辑）。
- 投射物朝向只读代码与 manifest 的「素材朝右 0°」说明，未在真实 Canvas 里按多个飞行角截图验证。
- 「数值同源」只抽看（tuning.ts / PATTERN_PARAMS / flowSpec 派生常量）；未逐字段核完 `tuning-v0.1.json` 全表，也未对 `flowSpec` 各正则解析结果逐个对照原文字符串（除实测的 6 个常量：SAVE_STORAGE_KEY、DRAFT_ANTI_MISCLICK_SEC、DRAFT_DECLINE_GOLD、DRAFT_FREE_REROLLS、DYING_SEC、DYING_TIME_SCALE）。
- `worldObjects` / chest / shopItems 口径核对结论：`content-f1.json` 的 `chest_01.chestReward`（`chestTile [9,4]`、`draftsOnOpen 1`、`draftPool "rare"`、`openInteractionRadiusPx 32`）与 `scene.ts` 的实现一致（`chestSpec.chestTile`、`chestSpec.openInteractionRadiusPx`、`chestSpec.draftsOnOpen`、`chestSpec.draftPool`）；`worldObjects` 对应 chest 的「开箱：入队 1 次 rare 三选一并立即弹出；开箱后宝箱置为已开（不再可交互）」与代码 `if (chestSpec && !this.openedChests[roomId] && input.interactPressed ...)` + `this.openedChests[roomId] = true;` 一致；商店 `shop_01.shopItems` 未被 #10 做购买逻辑（符合 lead #10 seq=4 裁定「商店 M 格第一版不做购买逻辑」），`ui.screens` 9 屏确无商店界面（实测 keys：hud/bossHud/blessingDraft/pause/pauseSettings/death/victory/weaponSelect/title）。**`content-f1.json` 原文的 `eliteVariant` 只有 `radiusMult` 1.25，没有 `display_scale` 字段；`display_scale 1.25` 来自 `assets/pixel/manifest.json` 的四条精英素材** —— 织码在 #10 Thread seq=9 请求核对的表述里「精英 20×20 最近邻 floor(d*16/20)」与「商店 M 格保持地板」与 JSON 原文/裁定一致；但「`display_scale`」属 manifest 而非 content-f1.json，提交说明请写清出处。
- `content-f1.json` 的 `eliteVariant.applicableBaseEnemiesF1` 原文为 `["slime","skeleton_archer"]`；`enemySprites`（flow-ui-f1.json）列了 4 张精英图；`tuning-v0.1.json` 的 `eliteVariant` 也有 `radiusMult 1.25`（同源双份，非本轮新增偏差，见 §5）。

## 5. 其它观察（不单列为偏差）

- `tuning-v0.1.json` 与 `content-f1.json` 的 `eliteVariant` 都带 `radiusMult: 1.25`：`scene.ts` 的 `createEnemy` 用的是 `content.ts` 的 `ELITE`（`export const ELITE = content.eliteVariant;`），不是 tuning 的；两处数值一致，但**双份来源**有漂移风险（建议后续只留一处）。
- `tuning.ts` 的 `PATTERN_PARAMS` 12 个值不在 `tuning-v0.1.json` 中，属设计文档口径的程序占位（`projectileRadiusPx 3`、`swordWaveSpeedPx 360` 已标占位）；本轮没有把它们判成「硬编码残留」。
- `flowUi.ts` 的祭坛面板（`ALTAR_BUTTONS` 4 个 rect、标题 `[72,30,176,12]`、`深渊祭坛  印记:${...}`）不在 9 屏 66 元素里，是程序自定 UI；规格 `flow.title.buttons[1].action = "open_altar"` 要求有「深渊祭坛」入口，但面板布局规格未给，建议在提交说明注为占位。
- 复核期间 `docs/review-combat/`（#19 写）已出现，与本卡 `docs/review/` 不重叠；本卡没有读改 #19 的目录。

## 6. 实测输出（节选，供复核者复跑对照）

### 6.1 规格同名 + 计数（esbuild 打包 `flowSpec.ts`，Node 18:06:44–18:08）

```
FLOW_STATES=["title","weapon_select","playing","dying","death","victory"]
JSON states=["title","weapon_select","playing","dying","death","victory"]
FLOW_OVERLAYS=["blessing_draft","pause","pause_settings"]
JSON overlays=["blessing_draft","pause","pause_settings"]
totalUiElementCount=66
JSON screens=9 elements=66
perScreen=hud:11 bossHud:4 blessingDraft:6 pause:5 pauseSettings:6 death:12 victory:11 weaponSelect:6 title:5
spec rect anomalies (out of 320x180 or malformed)=none
```

常量实测：`{"SAVE_STORAGE_KEY":"eota_save_v1","DRAFT_ANTI_MISCLICK_SEC":0.25,"DRAFT_DECLINE_GOLD":10,"DRAFT_FREE_REROLLS":1,"DYING_SEC":0.8,"DYING_TIME_SCALE":0.25}`。

`flowUi.ts` 文本字面量 grep：`LV${scene.level}` PRESENT、`Lv.` absent；`X${scene.gold}` PRESENT、`x` absent；`放弃 (+${10}金)` PRESENT。

### 6.2 触控布局（esbuild 打包 `touchControls.ts` → Node → `computeTouchLayout(w,h)`）

```
568x320 tier=compact scale=1 minGap=9.84 (btn-attack/btn-dash) outside=none
844x390 tier=standard scale=1 minGap=29.80 (btn-attack/btn-interact) outside=none
1100x600 tier=wide scale=2 minGap=15.00 (btn-attack/btn-dash) outside=none
1280x720 tier=wide scale=2 minGap=38.40 (btn-attack/btn-dash) outside=none
360x200 tier=compact scale=1 minGap=8.00 (btn-attack/btn-interact) outside=none
900x260 tier=standard scale=1 minGap=8.00 (btn-attack/btn-interact) outside=none
1200x300 ERROR=touchLayout 在 1200×300（wide）无法在 12 轮内满足 btn-attack 与 btn-dash 的 8 CSS px 间距
1280x400 tier=wide scale=2 minGap=8.00 (btn-attack/btn-interact) outside=none
```

（minGap 是 4 个按钮 `btn-attack` / `btn-dash` / `btn-interact` / `btn-pause` 两两最小边缘间距。）

### 6.3 精英 1.25 放大（Edge 159 headless，`imageSmoothingEnabled=false`，16×16 → 20×20）

```
实测 20 列源列索引 = [0,1,1,2,3,4,5,5,6,7,8,9,9,10,11,12,13,13,14,15]
floor(d*16/20)    = [0,0,1,2,3,4,4,5,6,7,8,8,9,10,11,12,12,13,14,15]
列一致? false；行一致? false
```

（目标 20 列中重复的源列：实测 1、5、9、13；期望 0、4、8、12。）

### 6.4 防误触（Node 实例化 `GameScene`，18:05:03）

```
scene exports: GameScene
initial flowState=title overlay=null
after debugOpenDraft overlay=blessing_draft age=0 canChooseDraft=false rerollLeft=1
rerollDraft() during antiMisclick returned true rerollLeft=0 age=0 canChooseDraft=false
confirmDraft within 0.25s returned false; declineDraft returned false
```

### 6.5 宝箱 `chest_open` 来源（Node 实例化 `GameScene`，18:07:4x）

```
rooms keys=["R0","R1","R2","R3","R4","R5","R6","R7"]
loaded flowState=playing phase=playing room=R6
player before: {"x":56,"y":92,"alive":true}
after update overlay=blessing_draft draftSource=chest_open pool=rare pending=[]
```

（该复现直接调用私有方法 `loadRoom('R6', null)` 并把玩家钉到宝箱格 `(152,72)` 后喂一帧 `InputFrame`；只证明 `scene.ts` 逻辑可达，不代表玩家现在能在游戏里开到箱——入口还没接线，见 F-01。）

### 6.6 缺失 PNG 与 verify 静态检查

```
README contains abyss_warden_cast: YES / wave_sword: YES
README contains burn_0: no / burn_1: no / frost_mark: no / explosion_0: no / explosion_1: no / explosion_2: no / shatter_0: no / shatter_1: no
assets.ts contains 10 keys: all no (wave_sword 也不在 assets.ts)；renderer.ts contains wave_sword: YES，其余 no
manifest entries=70
verify.mjs 中 flowSpec|flowUi|touchLayout|draftSession|eota_save 命中=0；verify.mjs mtime 17:16:19；长度 45282
```

### 6.7 类型检查

```
node game/node_modules/typescript/bin/tsc -p game/tsconfig.json --noEmit
18:06:44  tsc exit=0 elapsed=1.2s          （旧 17:09:36 版 main.ts）
18:09:59  tsc exit=2 elapsed=1.2s          （18:09:00 版 main.ts 引入 F-12）
18:10:44  tsc exit=2                        （复跑仍同 1 个错）
game/src/main.ts(318,28): error TS2339: Property 'maxRank' does not exist on type '{ hpBase: number; hpPerRank: number; dmgPerRank: number; dashPerRank: number; dashCap: number; }'.
18:12:13  tsc exit=2                        （18:11:46 版 scene.ts 引入 F-13）
game/src/game/scene.ts(2127,19): error TS2552: Cannot find name 'FLOOR'. Did you mean 'floor'?
18:13:36  tsc exit=0 elapsed=1.2s           （cwd=game；node node_modules/typescript/bin/tsc --noEmit；无输出）
```

（18:08 复跑仍 exit 0；18:09:59 起 exit 2；18:12:36 版修 F-13 后 18:13:36 恢复 exit 0。注：期间误用 `npx tsc` 会装成无关的 npm 包 `tsc@2.0.3`、输出 "This is not the tsc command you are looking for"，不算数，已改用项目自带 `game/node_modules/typescript/bin/tsc`。）

### 6.8 18:11:46 版 `main.ts` 接线计数（18:12:34；与 18:10:44 版相同）

```
flowUi=1 flowSpec=2 persistence=1 hitTestUi=2 clickableTargets=5 tickDraftAge=2 tickDying=1
flowState=16 weapon_select=3 togglePause=5 SAVE_STORAGE_KEY=4
Select-String ... -Pattern 'maxRank'  → 0 命中（18:09:00 版曾为 main.ts:318 if (rank >= META_RULES.maxRank) return false;，18:11:46 已改为 altarMaxRank）
scene.ts flowState 赋值字面量：victory / title / playing / dying / death（无 weapon_select，由 main.ts openWeaponSelect 直接设）
scene.ts overlay 赋值字面量：blessing_draft（pause / pause_settings 由 main.ts togglePause 直接设）
```

---

### 6.9 精英最近邻映射（18:13:50）

```
node game/node_modules/esbuild/bin/esbuild src/game/renderer.ts --bundle --format=cjs --platform=node --outfile=%TEMP%/r18.js
node -e "... [...Array(20).keys()].map(i=>m.eliteNearestSourceIndex(i,16,20))"
eliteNearestSourceIndex 16->20: [0,0,1,2,3,4,4,5,6,7,8,8,9,10,11,12,12,13,14,15]
expected floor  : [0,0,1,2,3,4,4,5,6,7,8,8,9,10,11,12,12,13,14,15]
equal= true
node exit=0
```

---

复核人：织码2（agent-11）｜2026-12-26 18:14（Asia/Shanghai；最后复核 18:13:36–18:14:46）
