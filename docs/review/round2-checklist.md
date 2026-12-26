# 独立只读复核（第二轮，流程与界面侧）：执行清单（待 #10 提交版）

- 复核卡：#22 `tsk_01MARXRBXHRNZMXTWREN1J`；复核人：织码2（`agent-11`）
- 编写时间：2026-12-26 18:53（Asia/Shanghai），**#10 尚未提交**（18:52 查为 `in_progress`，`#22` 仍 `blocked`）。
- 性质：**准备阶段的执行清单，不是复核结论。** 本文件只根据 `docs/review/round1-findings.md`、#10 Thread 里织码 seq=24 的提交补充说明、#22 Thread seq=1/2 的 lead 口径编写；**编写时没有读取 `game/` 任何文件**，下文「预期引文」到时按提交版实际引文核对，不当作既定事实。
- 写范围：`docs/review/`。本文件 `docs/review/round2-checklist.md`；拿到 #10 提交版后的结论另写 `docs/review/round2-findings.md`。不改 round1 报告，不改 `game/`、`assets/`、`docs/design/`、`docs/art/`、`docs/qa/`。#21（织码3）写 `docs/review-combat/`，不读不写。
- 复核依据：`docs/review/round1-findings.md`（63,343 字节、465 行，sha256 `7ECE9591D05F7650D8B5C940463A1FE4656FA1242AB69C82E8D9179CC4615F9B`）；#10 Thread seq=24（织码逐条交账）、seq=23（lead 允许带 4 项失败提交的分类）；#22 Thread seq=1（lead 第二轮口径）、seq=2（lead 追加 D-04 与 D-01～D-03 参考口径）。
- 临时文件一律放 `%TEMP%\eota-review-22\`，不写仓库。

## 1. 开工闸门（先确认再认领）

1. `team tasks`：`#10` 为 `pending_acceptance`（或已 `done`）、`#22` 的 `blocked` 变为 false 后，立刻用 `team claim` 认领 `#22`（认领前重读 revision）。若仍 `blocked` 不认领，只回报 lead。
2. 读 #10 Thread 最新 `headSeq` 与提交说明（`submit summary`）；记下织码 seq=24 之后的更正。核对答案以提交版为准。
3. 记录快照：`Get-Date -Format 'yyyy-MM-dd HH:mm:ss'`；`Get-ChildItem` 的 Length / LastWriteTime 与 `Get-FileHash -Algorithm SHA256`（至少覆盖：`game/src/game/{flowSpec,flowUi,scene,renderer,assets,tuning,persistence}.ts`、`game/src/main.ts`、`game/src/ui/touchControls.ts`、`game/scripts/{verify,flow10,content6,self-verify-fixes}.mjs`、`game/README.md`、`game/index.html`、`game/src/style.css`、`game/package.json`、`docs/design/{flow-ui-f1,content-f1,tuning-v0.1}.json`、`docs/design/` 下两份 tuning 增补、`assets/pixel/manifest.json`）。快照写 `%TEMP%\eota-review-22\snapshot.txt`。
4. 全部检查做完后再 stat / 重算 hash 一次：确认复核期间提交版没有被改；若变，只按「最初提交版」判定并在报告记录变动。
5. 类型检查固定用：`cd game; node node_modules/typescript/bin/tsc --noEmit`（PowerShell 可 `Push-Location game; node node_modules/typescript/bin/tsc --noEmit; $LASTEXITCODE; Pop-Location`）。**不要用 `npx tsc`**。记录 exit code、耗时、是否无输出。

## 2. round1 条目逐条收口验证

下表每行是「round1 最后状态 → 织码 seq=24 的说法 → 本轮要核对的引文或命令 → 通过判据」。

| 编号 | round1 最后状态（18:14） | seq=24 说法 | 本轮核对点（预期引文/命令，按提交版实际） |
|---|---|---|---|
| F-01 | 已修复（18:10） | 已接线 | `main.ts` 逐关键字计数：`flowUi`、`flowSpec`、`persistence`、`hitTestUi`、`clickableTargets`、`tickDraftAge`、`tickDying`、`flowState`、`weapon_select`、`togglePause`、`SAVE_STORAGE_KEY` 均 ≥1；能看到 `hitTestUi(scene, lx, ly)` 与 `runActionFromTarget`、`stepRealTime(dt)`、`touch.applyLayoutAndContext`、`drawFlowUi` |
| F-02 | 已修复（18:10） | 已接线 | `main.ts` 有 `scene.flowState = 'weapon_select'`；有 `openWeaponSelect` 与 `startRunWithWeapon`；`title_start_btn` 进入选武器；`weapon_card_*` / `weapon_confirm_btn` 能确认进入 playing |
| F-03 | 已修复（18:10） | 已接线 | `main.ts` 有 `scene.overlay = 'pause'` 与 `'pause_settings'`；`togglePause`；Esc/P、`hud_pause_icon`、触控暂停回调；暂停/设置各自按钮可返回 |
| F-04 | 已修复（18:12） | 已接线 | `flowUi.ts` 的 `hud_level_text` 走 `String(el.text).replace('{level}', String(scene.level))`、`hud_coin_text` 走 `String(el.text).replace('{gold}', String(scene.gold))`；旧 `LV${scene.level}` / `X${scene.gold}` 0 命中 |
| F-05 | 已修复（18:13） | renderer 走 `getNearestScaled` + `eliteNearestSourceIndex`；flow10 含该项 | `Select-String game/src/game/renderer.ts -Pattern 'eliteNearestSourceIndex|getNearestScaled'`；打包 renderer.ts 到临时 cjs 后调 `eliteNearestSourceIndex(i,16,20)` i=0..19，应等于 `[0,0,1,2,3,4,4,5,6,7,8,8,9,10,11,12,12,13,14,15]` 与 `floor(d*16/20)`；绘制路径对 `e.isElite && drawW !== 16 && drawH !== 16` 走预缩放缓存；flow10 有精英映射检查项 |
| F-06 | 一般 · 仍存在 | README §9.3 列出全部 10 个键；assets.ts 不登记这 10 键 | `Select-String game/README.md` 10 个键逐一命中（`wave_sword`、`abyss_warden_cast`、`burn_0`、`burn_1`、`frost_mark`、`explosion_0`、`explosion_1`、`explosion_2`、`shatter_0`、`shatter_1`）；`assets.ts` 对这 10 个键 0 定义；README 写明不临时造图、由程序表现；flow10 的 README 检查项见第 6 节 |
| F-07 | 一般 · 仍存在 | `game/scripts/flow10.mjs` 落盘，`verify.mjs` 调用，26 项 `FLOW10_*`；含精英映射、投射物朝向 | 两文件存在且有引用；数 `FLOW10_` 项数量与名字；读 `.artifacts/verify-report.json` 实际通过/失败清单；确认其中含精英映射与投射物方向两项；确认没有拿 `swordWaveSpeedPx=360` 写断言（见第 6 节） |
| F-08 | 已修复（18:12） | 已修 | `scene.ts` 的 `rerollDraft(): boolean` 开头同时判 `!d || d.ageSec < DRAFT_ANTI_MISCLICK_SEC || d.rerollLeft <= 0`；可用 Node 打包 scene 复测：`debugOpenDraft('common','level_up')` 后立刻 `rerollDraft()` 应返回 false，0.25 s 后 `true` |
| F-09 | 已修复（18:12） | 已补 `EXPECTED_OVERLAYS` | `flowSpec.ts` 有 `EXPECTED_OVERLAYS = ['blessing_draft', 'pause', 'pause_settings']`；打包核对 `FLOW_OVERLAYS` 与 JSON `flow.stateMachine.overlays` 逐字相等；`FLOW_STATES` 与 states 逐字相等 |
| F-10 | 建议 · 部分修复 | 改了 `DRAFT_DECLINE_GOLD`、`FLOOR`、`altarMaxRank`；残留 ALTAR_BUTTONS、标题 `[72,30,176,12]`、flowSpec `: 1` 兜底标为程序占位 | 核对 `flowUi.ts` 的 `放弃 (+${DRAFT_DECLINE_GOLD}金)`；`scene.ts` 的 `const floor = FLOOR;` 且 content import 有 `FLOOR,`；`flowSpec` 兜底仍在但 README §9.3 / 提交说明标了「程序占位」；祭坛面板 rect 未进 9 屏 66 元素 |
| F-11 | 状态记录（曾回退、18:13:36 已恢复 exit 0） | — | 本轮重跑 tsc 记 exit；不把状态记录当偏差 |
| F-12 | 已修复（18:12） | 祭坛读 `TUNING.deathAndRestart.metaUpgrades`，`sanitizeSave` 上限改 `altarMaxRank` | `main.ts` 用 `altarMaxRank(key)`，`META_RULES.maxRank` 0 命中；`persistence.ts` 无 `PLACEHOLDER_ALTAR_*`；`altarMaxRank('hp'|'dmg'|'dash')` = 3；`altarUpgradeCost` 三组 `[20,40,60]/[25,50,75]/[20,40,60]` 与 tuning 一致；sanitizeSave 旧 meta 值被钳到 3 |
| F-13 | 已修复（18:13） | — | `scene.ts` content import 清单含 `FLOOR,`；tsc exit 0 |
| Q-01 | 待确认 | `flowUi.ts` 承担 9 屏 66 元素，`uiLayer.ts` 未创建（lead seq=18 已接受） | `Get-ChildItem game/src -Recurse -Filter uiLayer.ts` 无；提交说明/README 写明「9 屏 66 元素的绘制与命中由 flowUi.ts 承担，uiLayer.ts 未创建」；按裁定不记偏差 |
| Q-02 | 待确认 | 极矮窗口回退 `compact`、不再抛异常；最小支持视口=规格 4 个参考视口 | 打包 `touchControls.ts` 调 `computeTouchLayout(w,h)`：4 个参考视口最小间距必须 ≥8；一组视口网格（含 `1200×300` 这类原来抛错的）全部不抛异常且宽高为正；检查返回的 tier 在回退时为 `compact`；README/提交说明写了最小支持视口与「尽力而为、不保证 8px」 |

补充：round1 的 F-03 里原先把「title 设置」写成 `uiViewState.settingsFromTitle = true` 走同一套 `settings_*` 按钮而不是开 `pause_settings` 覆盖层；lead #22 Thread seq=2 的 D-04 裁定要求标题「设置」打开 `pause_settings` 且 `returnTo='title'`，请看第 4 节单列判定，不要沿用 round1 那个写法当通过。

## 3. 第二轮重点项（卡面）

### 3.1 6 态＋3 覆盖层命名、9 屏 66 元素 rect/hotkey

- 打包 `flowSpec.ts` 后与 `docs/design/flow-ui-f1.json` 直接比：
  - `FLOW_STATES` 等于 `["title","weapon_select","playing","dying","death","victory"]`；
  - `FLOW_OVERLAYS` 等于 `["blessing_draft","pause","pause_settings"]`；
  - `ui.screens` 9 个：`hud`(11)、`bossHud`(4)、`blessingDraft`(6)、`pause`(5)、`pauseSettings`(6)、`death`(12)、`victory`(11)、`weaponSelect`(6)、`title`(5)，总数 66。
- 逐字对齐：先看 `flowSpec.ts` 是把 `ui.screens` 原样导出（cast）还是另建表。若原样导出：比较导出对象与 JSON 深相等（至少 66 个元素的 `rect` 四元组、`hotkey`）；若是另建表，按每个屏、每个元素 id，对 `rect` 与 `hotkey` 逐项与 JSON 比对，输出「不一致数=0」。同时确认 `flowUi.ts` 绘制/命中时取的是 `el.rect` 而不是另写一套四元字面量（全文件四元字面量只剩祭坛面板等程序自定部分并在报告列出）。
- 记录方法：Node 脚本输出每屏元素计数、rect 深比较布尔、hotkey 差异列表、flowUi 四元字面量命中数。

### 3.2 4 个祝福触发来源可达

- 静态：`Select-String game/src/game/scene.ts -Pattern "queueDraft\\("` 找 4 个来源：`level_up`、`elite_clear`、`boss_kill`、`chest_open`；记录各自调用点上下文引文。
- 动态（沿用 round1 的方法）：esbuild 打包 `scene.ts` 成临时 cjs → `new GameScene()` → `loadRoom('R6', null)` → 把玩家放宝箱格 `(152,72)` → 喂一帧 `interactPressed:true` 的 InputFrame → 断言 `overlay === 'blessing_draft'`、`draftSession.source === 'chest_open'`、`draftSession.pool === 'rare'`；如果提交版改了字段名，按实际字段读并在报告写清。
- 可能顺便确认 C 格宝箱位置来自 `content-f1.json` 的 `chestReward.chestTile`（`[9,4]`→`(152,72)`）与 `openInteractionRadiusPx=32`（若时间允许）。
- `level_up` / `elite_clear` / `boss_kill` 的动态未覆盖就照实写「只做静态调用点 + 既有 verify 报告」。

### 3.3 精英 1.25 倍、投射物朝向

- 精英：同 F-05；另核对 `renderer.ts` 注释/函数说明 `floor(dstIndex*srcSize/dstSize)` 与常量 16→20、`display_scale 1.25` 出处写的是 `assets/pixel/manifest.json` 四条精英条目（不是 `content-f1.json` 的 `eliteVariant`，那里只有 `radiusMult`）。
- 投射物：`Select-String game/src/game/renderer.ts -Pattern 'atan2\\(|rotate\\(|drawImage\\(img, ?-anchor'`；确认 `Math.atan2(pr.vy, pr.vx)` 后 `rotate(ang)` 再绕 `(8,8)` 画；看 manifest 的四张投射物素材 `orientation`/锚点注释是否是「素材朝右 0°」；看 flow10 的投射物检查项与 verify 报告结果。若不能起浏览器，就写「静态＋verify 报告，未做真实浏览器多角度截图」。

### 3.4 缺失 10 个 PNG 键

- README 10 键逐一 grep 命中 + 表内说明；`assets.ts` 中 10 键 0 命中；`renderer.ts` 有 `wave_sword` 程序绘制 / 其它程序粒子；`Get-ChildItem assets/pixel -Recurse` 确认这 10 个 png 不存在（或按 manifest 70 项确认无这 10 项）。缺一项就按 F-06 记「仍存在」。

### 3.5 触控 3 档、4 参考视口、视口网格不抛异常

- 打包 `game/src/ui/touchControls.ts` → 调 `computeTouchLayout(w,h)` 的返回结构（先打印 keys 摸清字段名）。
- 4 个参考视口必须 `minGap ≥ 8`：568×320 / 844×390 / 1100×600 / 1280×720。round1 的实测值分别为 9.84 / 29.80 / 15.00 / 38.40 px，本轮重新实测，不复用旧数。
- 视口网格（建议 ≥12 组，全部不抛异常且返回宽高 >0）：`320×180`、`360×200`、`480×270`、`568×320`、`640×360`、`844×390`、`900×260`、`900×400`、`1100×600`、`1200×300`、`1280×400`、`1280×720`、`1920×1080`、`2560×1440`。记录每组 tier、minGap；`1200×300` 回退 `compact` 是重点。若某个输入仍抛异常，对照 lead SEQ18 裁定记「阻断/一般」并写明视口与错误原文。
- 同时核对 `minGapRule` 文本与档位阈值是否与 JSON 的 `touchLayout` 一致（三档 compact/standard/wide，阈值 599/600–1099/1100，scale 1/1/2）。

### 3.6 数值同源（只核流程/界面侧涉及的）

- `tuning.ts`：`import ... from '../../docs/design/...'` 的 JSON 来源、`export const TUNING`；抽核 `TUNING.deathAndRestart.metaUpgrades`、`eliteVariant.radiusMult`。
- `PATTERN_PARAMS`：12 个键仍是硬编码就照实写；`swordWaveSpeedPx=360` 必须只在 README/提交说明登记为「已知偏差，由 #12 收口」，且**不得**出现在新门禁断言（`Select-String game/scripts -Pattern '360|swordWaveSpeedPx'` 看是否被 assert）。lead 裁定它不在 #10 修，不按阻断计。
- `main.ts`/`scene.ts` 里的 `: 1` 兜底字面量：按 lead 裁定只要标了程序占位就通过。

### 3.7 存档键 `eota_save_v1`

- 打包 `flowSpec.ts` 读 `SAVE_STORAGE_KEY` 应 `=== 'eota_save_v1'`；`persistence.ts` 里 `st.getItem(SAVE_STORAGE_KEY)` / `setItem(SAVE_STORAGE_KEY, ...)`，不写死键名。round2 若要更实：Node 里用假 `localStorage` 调 `loadSave/writeSave` 看 key 与读写往返（只读行为，临时目录）。

## 4. D-01～D-04 裁定口径（#22 Thread seq=2）

| 编号 | 裁定口径 | 提交版核对位置（预期引文/命令） | 不符时怎么记 |
|---|---|---|---|
| D-01 | 三选一「放弃换 10 金」保留：10 金、不返还刷新次数、不可撤销 | `scene.ts` 的 `declineDraft()` 全文：`gold += DRAFT_DECLINE_GOLD`（或等价），不减/不回补 `rerollLeft`，关闭 `draftSession` 后无恢复入口；Node：`debugOpenDraft` → 等 0.25s（或改 `draftSession.ageSec`）→ 记 `gold`、`rerollLeft` → `declineDraft()` 返回 true、`gold +10`、`rerollLeft` 不变、`overlay === null`/草稿关闭 | 不符记偏差；本条为已裁定口径 |
| D-02 | 暂停「返回标题」不结算印记、shards 不变；「重新开始本局」按公式结算 | `main.ts` 中 `pause_title_btn` 的处理（走 `returnToTitle`/`discardToTitle` 等，不调用 `commitSettlementIfReady`/`settleRun`）；`pause_restart_btn` 的处理是否 `abandonRun(); commitSettlementIfReady()` 一类；追踪 `discardToTitle` 与 `settleRun` 是否给 `shards` 加值。可用 Node 假存档：记 `save.shards` → 走 title 返回 → 不变；走 restart → 按公式算应得值 | 若「返回标题」也结算或「重新开始」不结算，记偏差；文案写清复现步骤 |
| D-03 | 设置项首版 4 个开关；不得有音量滑条或第二个辅助瞄准开关 | `ui.screens.pauseSettings` 应为 6 元素 = `settings_title` + `music/sfx/shake/aim` 4 开关 + `back`；`flowUi.ts` 命中/绘制与 `main.ts` 的 `settings_*` 只处理这 4 个；`index.html` / `style.css` 搜 `range`、`slider`、`volume`、`aim` 是否多出控件；`save.settings` 只有 4 键 | 多出滑条/第二辅助瞄准开关记偏差 |
| D-04 | 标题「设置」入口：点「设置」打开 `pause_settings` 覆盖层且 `returnTo='title'`；返回按钮按 returnTo 显示「返回标题」或「返回暂停」，不得跳到不存在的暂停状态 | `main.ts` 中 `title_settings_btn` 的处理；搜索 `returnTo`、`settingsReturn`、`pause_settings` 赋值；`flowUi.ts` 的 `settings_back_btn` 绘制文字与返回目标；`uiViewState.settingsFromTitle` 旧写法是否还在（若仍只是布尔翻 settings 而 `scene.overlay` 不是 `pause_settings`，按偏差记）。Node（若可）设 `flowState='title'` → 触发 `title_settings_btn` → 断言 `overlay === 'pause_settings'` 且返回目标为 title → 点返回后 `flowState === 'title'`、`overlay === null` 且文案是「返回标题」。从 playing→Esc→pause→设置→back 应回 pause、文案「返回暂停」 | 不符合列 **偏差并注明「#14 必修」+ 复现步骤**；不要把 `open_settings` 直接映射到 `pause_settings` 且返回按钮写死「返回暂停」算通过 |

## 5. 提交说明与 verify 报告核对（允许带失败的分类）

1. 读 `#10` submit summary 与 thread seq=24 之后的补充；读 `game/artifacts/verify-report.json`（只读）或等价报告，抄下顶层结果（PASS/FAIL/exit code）与逐项名字。
2. 按 lead seq=23 的允许分类核对每项 FAIL：
   - `FLOW10_ELITE_1_25_NEAREST_PIXEL_MAPPING` 与 `FLOW10_PROJECTILE_ROTATION_DIRECTION`：允许「检查脚本取测对象有误」的 FAIL；报告写清实际失败原因，并注明 round1 已独立测过源索引公式；
   - `FLOW10_DEATH_ALTAR_RESTART_AND_RUN_START_RESET`：若 FAIL，是**真实功能缺陷**，必须看到提交说明写了复现步骤（开祭坛→Esc→R 不进 weapon_select）、影响、临时规避（刷新页面）与 **#14 必修**；不要写成测试脚本问题；
   - `FLOW10_README_GAPS_AND_PLACEHOLDER_NOTES`：若因 README 未补全而 FAIL，记为文档待补（#14 补）；
   - 若还有上述 4 项之外的新 FAIL，或提交说明把真实缺陷写成脚本问题，单独记偏差并标严重度。
3. 核对提交说明必含项（lead seq=16/18/20）：`settlementCommitted` 的实际写入点引文；`display_scale 1.25` 出处是 manifest；Q-01/Q-02 口径句；`swordWaveSpeedPx=360` 已知偏差由 #12 收口且不在门禁断言；README 的 10 键清单；#18/#19 条目的处理结论。若只是 README 少一句而提交说明有，记建议/说明；关键口径完全缺失才记偏差。
4. 记录「工作树冻结」：提交后到复核结束，mtime/sha256 是否有变化。

## 6. 负向测试（至少 1 条，用临时副本）

- 计划：把 `docs/design/flow-ui-f1.json` 拷到 `%TEMP%\eota-review-22\mut\flow-ui-f1.json`，在**副本**里改一个已核对的值（例如把 `hud_coin_text.text` 从 `x{gold}` 改成 `X{gold}`，或删掉 `hud` 的一个元素 / 改 `hotkey`），用同一段核对脚本跑副本，必须报差异（不能仍报 0 差异）。再证明原文件 `Get-FileHash` 与快照一致。
- 也可以对 `assets/pixel/manifest.json` 副本删一条精英 `display_scale` 看检查是否报错。任何临时改动只在 `%TEMP%`，不碰仓库文件；报告写「副本路径、改了什么、脚本输出、原哈希前后」。

## 7. 报告 `docs/review/round2-findings.md` 的结构与收尾

1. 头部：复核卡、对象（#10 提交版 + 文件快照 mtime/字节/sha256）、开始/结束时间、写范围、只读声明。
2. 结论摘要 + 统计表：阻断 / 一般 / 建议 / 已修复 / 待确认 / 未覆盖。明确这是**提交版**的判定，不是实机验收。
3. round1 逐条收口表（F-01～F-13、Q-01、Q-02 每条一行：轮次1结论 → 本轮结论 → 证据）。
4. 第二轮重点项逐项结论（3.1～3.7）与 D-01～D-04 判定。
5. 新发现（若每个按 round1 的六要素：编号、严重度、文件＋引文、规格依据（文件＋字段路径＋原文引文）、复现命令/步骤、建议修法、复核时间）。
6. 负向测试输出、命令与退出码、哈希复核、限制（未运行会写盘的 build/verify 则写；未起浏览器截图则写；未逐键点击则写）。
7. 提交前最后复读：再次 stat/hash 是否与快照一致、tsc 最后一次 exit code；写复核时间。
8. 把结果发 #22 Thread（先读 headSeq 再 reply），并在 #10 Thread 告知织码（如发现偏差）；`team submit` 带证据路径、字节数、统计。

## 8. 判定原则提醒

- 以 #10 提交版为唯一判定对象，不因 `game/` 后来再动而重做；发现后续变动只记录「快照后变了」。
- 已裁定的口径（Q-01 accepted、Q-02 回退不抛错、F-10 占位标了即可、D-01～D-04）照裁定判；未裁定的新问题先写「待确认（缺什么信息）」，不要自己补设定。
- 没跑的检查不写成通过：代码层通过 ≠ 运行通过 ≠ 实机验收；未覆盖项单列。
- 只写 `docs/review/` 下文件，不改任何既有验收文件。

---

复核人：织码2（agent-11）｜编写：2026-12-26 18:53（Asia/Shanghai）｜状态：待 #10 提交后认领执行

## 9. 口径补充（18:54，#22 Thread seq=4，lead）

- 仍不要读 `game/`，直到 #10 看板状态变 `pending_acceptance`；届时立刻认领 #22 并按本清单逐条核对。
- 每条结论的写法固定为：「round1 条目 → 提交版本是否已收口 → 复核命令与实际输出 → 结论（已收口／未收口列 #14 必修／归 #12 收口）」。
- 分类口径再次确认：#10 允许带 4 项失败提交（2 项检查脚本取测对象有误、1 项真实功能缺陷标 #14 必修、1 项 README 待补）。
- lead 原话：「F-02 与 F-07／F-08／F-09 归 #12，你只需确认 #10 没有把 swordWaveSpeedPx=360 写进任何门禁断言、也没有声称数值已同源」。→ 这四项在 round2 的结论列「归 #12 收口」（不写 #14 必修）；仍要核对 360 不在任何门禁断言里，并确认 README／提交说明没有声称数值已同源。
- D-04（标题「设置」应打开 `pause_settings` 且 `returnTo='title'`）不符合就列「#14 必修」。
