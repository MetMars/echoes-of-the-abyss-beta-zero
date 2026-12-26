# 独立只读复核（第二轮，流程与界面侧）：#10 提交版 round1 条目收口验证

- 复核卡：#28 `tsk_01MARZY18JP7Q5P4ZF212M`（取代已作废的 #22 `tsk_01MARXRBXHRNZMXTWREN1J`）；复核人：织码2（`agent-11`）
- 时间：快照 **2026-12-26 18:57:13.952**（Asia/Shanghai）→ 检查 19:02–19:06 → 报告落盘 19:07 → 提交前最后复读见 §7。
- 复核对象：#10 提交版。织码 18:55:31 submit（`pending_acceptance`，rev3）；19:03 起 #10 为 `done` rev4（试炼独立验收通过、lead 确认）。本报告只对 18:57:13.952 快照里的提交版负责，**不代替实机验收**。
- 快照：`%TEMP%\eota-review-28\snapshot-before.txt`，228 行（5 行段头 + **223 条文件记录**），格式 `相对路径<TAB>字节数<TAB>mtime<TAB>sha256`；四段 `game`（排除 node_modules）、`assets`、`docs/design`、`docs/review`。
- 只读声明：本卡新增的文件只有本报告 `docs/review/round2-findings.md`。未写入 `game/`、`assets/`、`docs/design`、`docs/art`、`docs/qa`，未改 `docs/review/round1-findings.md` 与 `docs/review/round2-checklist.md`。所有临时脚本与输出在 `%TEMP%\eota-review-28\`。没有运行会写盘的 `npm run build` / `npm run verify` / `node scripts/self-verify-fixes.mjs`（只读约束）。
- 判定依据：`docs/review/round2-checklist.md`（执行前 18:53 编写，21,637 字节，sha256 `404FC37D14A0E9B074A45193B572E680CDAF8FF5A4832C02DD105E4B90352FB5`）；`docs/review/round1-findings.md`（63,343 字节，sha256 `7ECE9591D05F7650D8B5C940463A1FE4656FA1242AB69C82E8D9179CC4615F9B`）；lead 在 #22 Thread seq=1/2/4 与 #28 Thread 的口径（转记于 checklist §4/§9）；已验收规格 `docs/design/flow-ui-f1.json`、`docs/design/content-f1.json`、`docs/design/tuning-v0.1.json` + 两份增补；#10 Thread seq=24 提交补充说明与 seq=28。

## 快照关键文件（提交版）

| 文件 | 字节 | mtime（2026-12-26，Asia/Shanghai） | sha256 |
|---|---:|---|---|
| `game/src/main.ts` | 32092 | 18:35:34.513 | `8C0DDA0E37DE19305F5407BFC66C4021B3C5C23429F9378B94F82D208C275466` |
| `game/src/game/scene.ts` | 88754 | 18:18:45.258 | `76AC559B7B0A0B089F10BDB943125E75F73B7D087515DA6F91A09E68CAF6E40D` |
| `game/src/game/renderer.ts` | 25089 | 18:35:34.486 | `607B79FFC37309728BE41891A121735F398E5264585546F4E1E3480C5B042686` |
| `game/src/game/flowSpec.ts` | 7966 | 18:11:46.225 | `BE0DF70BE608735896990D5F072534AA86C7082A60044E804659ECDF95136F62` |
| `game/src/game/flowUi.ts` | 22065 | 18:11:46.248 | `9422CDF43AB3F3290BFDF9FC83C85CED2D24448458984E8382C570758B80F472` |
| `game/src/game/persistence.ts` | 5026 | 18:11:46.128 | `05BCCD385D33A9C841A2EAE8BDC9AE109528CF3FB0AE8FEC77372D7E35C519A0` |
| `game/src/game/tuning.ts` | 6524 | 18:11:46.102 | `D515AE47B87578619F1154D7C5D6E2940B081A18CF2BD403EF63900D4B6889D2` |
| `game/src/game/content.ts` | 11475 | 16:56:31.663 | `3D19CAB551BA9D16D80E7A8347744DDA038AF62818CDA1BCC6A3AB7E760CDF19` |
| `game/src/game/assets.ts` | 8180 | 17:45:06.143 | `A2522F6AEEFDD1EDF37EB2DFCC9CAE536579E71CD23DF799B339B4A7F105C947` |
| `game/src/ui/touchControls.ts` | 23554 | 18:33:48.806 | `2F9CA6FF751571003567620636A6D3A112B7800803D063CBA79E04B903AB3FE4` |
| `game/scripts/verify.mjs` | 46457 | 18:33:24.389 | `6C8F6ED8DD6563E89D81F393BF71ACF25998A11303EB4EC6B09F24634F5CFC2D` |
| `game/scripts/flow10.mjs` | 49226 | 18:35:34.541 | `AAE6320FB1D72CC2C6B7BADC91FD911F26234651AE03AED250C815835B785387` |
| `game/scripts/content6.mjs` | 58442 | 18:33:24.373 | `5F76566446439AD4457872D6089E443EDC54E2386F9BE0BCE0C4225AA3A14041` |
| `game/scripts/self-verify-fixes.mjs` | 14332 | 18:40:55.057 | `E87BCD9D668BB3D924A6DE580F07873AC5191A899F49368E55AD0715D62B239A` |
| `game/README.md` | 41685 | 18:36:55.163 | `D8B3452D06D169DDC73647C7CE689A8424BE6000FCCF720C7174123A56E7B64B` |
| `game/index.html` | 1975 | 18:03:09.604 | `BA8F411193E588FAE0E0F0CF0F6E1BF726008A3C0FB0A2DEF558A0DE325760BB` |
| `game/src/style.css` | 5504 | 18:03:09.814 | `9E9A028B3ED1EDB5E4E2EB5326E95E18802FE768EF4A6DE4380EC84BC7B4770F` |
| `game/package.json` | 539 | 16:17:26.875 | `92B0BF45C51FFCF500B779A3C7FC0E442622CBDAD08F1D783DAA02C88BCD1C1B` |
| `docs/design/flow-ui-f1.json` | 40803 | 16:45:13.065 | `A4149722CB3BCECABFFFFAB2A4C05CA612B68F556E37B0032058990D06426DAA` |
| `docs/design/content-f1.json` | 49864 | 16:35:53.043 | `9CB3152D50A9091516FB4D64EE23984F8307AC5F21538B54DD5924D1753D01EC` |
| `docs/design/tuning-v0.1.json` | 19186 | 16:27:24.139 | `9AFA735B385AB7AFFE2DB6D19697B4FA1C681C465D349ED8457603EDF339229D` |
| `docs/design/tuning-v0.1-addendum.json` | 20419 | 17:03:23.864 | `AFE1537A4EBF8AE5142AC8A2731AB93F3F97DE698030C28F1648541A1583EDE3` |
| `docs/design/tuning-v0.1-addendum-2.json` | 13809 | 17:48:59.162 | `6B76DD1A0D591D93984051FCF6ADD8ADDE71D96D4F8BD10C92F3C15BB1571EEC` |
| `assets/pixel/manifest.json` | 24137 | 17:45:31.055 | `53168CD48B2DA3A91BC4493E1B37714B5D90711432CF4FC46E0514BD3ECB12A0` |

## 0. 结论摘要与条目统计

**结论**：round1 的 15 条（F-01～F-13、Q-01、Q-02）在 #10 提交版上全部收口，无阻断、无待确认。第二轮重点项 3.1～3.7 均达到本轮判据（3.6 按 lead 裁定：`swordWaveSpeedPx=360` 归 #12，不在 #10 修）。D-01～D-03 通过；**D-04 不通过 → R2-01（一般，#14 必修）**。另有 1 条建议 R2-02（README §7 旧句与 §9.3 冲突，试炼 seq=30 已提）。

| 类别 | 数量 | 编号 |
|---|---:|---|
| 本轮新发现 · 阻断 | 0 | — |
| 本轮新发现 · 一般（偏差，#14 必修） | 1 | R2-01（D-04） |
| 本轮新发现 · 建议 | 1 | R2-02 |
| 本轮新发现 · 待确认 | 0 | — |
| round1 条目 · 已收口 | 15 | F-01～F-13、Q-01、Q-02 |
| 未覆盖项 | 4 | 见 §6.4 |

round1 的原始阶段结论保留：已修复 9（F-01～F-05、F-08、F-09、F-12、F-13）；一般 2（F-06、F-07，本轮确认提交版已补）；建议 1（F-10，本轮按裁定以「程序占位已标注」收口）；状态记录 1（F-11）；待确认 2（Q-01、Q-02，本轮按 lead 裁定关闭）。

---

## 1. round1 条目逐条收口表

> 统一说明：下表所有「已收口」都以 18:57:13.952 快照的提交版为准；复核时间为 2026-12-26 19:02–19:06，提交前最后复读见 §7。代码定位按引文，不按行号。

| 编号 | round1 最后状态（18:14） | 本轮结论 | 证据（复核命令与实际输出） |
|---|---|---|---|
| F-01 | 已修复（18:10） | **已收口** | `main.ts` 关键字计数（19:06）：`activeScreens` 3、`clickableTargets` 4、`hitTestUi` 2、`computeTouchLayout` 2、`stepRealtime` 3、`tickDying` 1、`tickDraftAge` 2、`loadSave` 7、`writeSave` 6、`SAVE_STORAGE_KEY` 5、`settlementCommitted` 2、`DRAFT_ANTI_MISCLICK_SEC` 2。浏览器实测标题→选武器→playing、hud_pause_icon→pause→pauseSettings→pause、三选一流程均走通。 |
| F-02 | 已修复（18:10） | **已收口** | 浏览器 `triggerUi('title_start_btn')` → `{flowState:'weapon_select', activeScreens:['weaponSelect']}`，4 张武器卡 `weapon_card_1..4` 可点；`triggerUi('weapon_card_1')` → `{flowState:'playing', overlay:null, activeScreens:['hud']}`。`main.ts` 有 `openWeaponSelect`、`startRunWithWeapon`。 |
| F-03 | 已修复（18:10） | **已收口** | 浏览器 `triggerUi('hud_pause_icon')` → `overlay:'pause'`、`activeScreens:['pause']`；`pause_settings_btn` → `overlay:'pause_settings'`、`activeScreens:['pauseSettings']`；`settings_back_btn` → `overlay:'pause'`。Esc/P 键与触控暂停回调见 `main.ts` `togglePause`。 |
| F-04 | 已修复（18:11） | **已收口** | `flowUi.ts` 有 `String(el.text).replace('{level}', String(scene.level))`（`hud_level_text`）与 `replace('{gold}', String(scene.gold))`（`hud_coin_text`）；旧 `LV${` / `X${gold` 0 命中。 |
| F-05 | 已修复（18:12） | **已收口** | `renderer.ts` 有 `getNearestScaled`、`eliteNearestSourceIndex`（`Math.min(srcSize - 1, Math.floor((dstIndex * srcSize) / dstSize))`）；浏览器 `debug.nearestScaleProbe()` → match true，actualX=actualY=expected=`[0,0,1,2,3,4,4,5,6,7,8,8,9,10,11,12,12,13,14,15]`；verify 报告含 `FLOW10_ELITE_1_25_NEAREST_PIXEL_MAPPING` PASS。 |
| F-06 | 一般 · 仍存在 | **已收口（已修复）** | `game/README.md` §9.3 表逐字含 10 个键（`wave_sword`、`abyss_warden_cast`、`burn_0`、`burn_1`、`frost_mark`、`explosion_0`、`explosion_1`、`explosion_2`、`shatter_0`、`shatter_1`）；`assets.ts` 对这 10 键 0 命中，未产生 404 加载；README 写明不临时造图、由程序表现；verify 报告 `FLOW10_README_GAPS_AND_PLACEHOLDER_NOTES` PASS。 |
| F-07 | 一般 · 仍存在 | **已收口（已修复）** | `verify.mjs` 有 `import { runFlow10Checks } from './flow10.mjs';` 并调用 `await runFlow10Checks(page, ...)`；`flow10.mjs` 存在；`game/artifacts/verify-report.json`（18:56:32，116561 字节）顶层 `result:'PASS'`，93 项 0 项非 PASS，其中 **FLOW10 前缀 26 项全 PASS**（含精英映射与投射物方向两项）。`swordWaveSpeedPx=360` 只在 `verify.mjs` 的 `GAP_PARAMS` 常量（未进断言，见 3.6）。 |
| F-08 | 已修复（18:12） | **已收口** | Node：`debugOpenDraft('common','level_up')` 后立刻 `rerollDraft()` 为 false；`tickDraftAge(0.26)` 后为 true、`rerollLeft` 1→0、再调 false。浏览器：`openDraft('common','level_up')` 后 `stepFrames(20)`，`ageSec 0.3500000007`，reroll 与 decline 均可成功。 |
| F-09 | 已修复（18:12） | **已收口** | Node 打包 `flowSpec.ts`：`FLOW_STATES` 与 JSON `flow.stateMachine.states` 深相等 true；`FLOW_OVERLAYS` 与 `overlays` 深相等 true（`EXPECTED_OVERLAYS=['blessing_draft','pause','pause_settings']`）。 |
| F-10 | 建议 · 部分已修复 | **已按裁定收口（占位已标注）** | `flowUi.ts` 使用 `\`放弃 (+${DRAFT_DECLINE_GOLD}金)\`` 与 `DRAFT_DECLINE_GOLD`（来自 flowSpec，取规格 `decline.rewardGold=10`）；`scene.ts` 有 `const floor = FLOOR;`；`flowSpec.ts` 的 `: 1` 兜底仍在，但 README §9.3 与提交说明均标「程序占位」；祭坛 `ALTAR_BUTTONS`、标题框 `[72,30,176,12]` 标程序占位（祭坛不在 9 屏 66 元素内）。 |
| F-11 | 状态记录（曾回退，18:13:36 恢复 exit 0） | **记录（不是偏差）** | 本轮 18:57:51 实测 `node node_modules/typescript/bin/tsc --noEmit` exit 0、无输出（2240 ms）；提交前末次复读见 §7。 |
| F-12 | 已修复（18:12） | **已收口** | `main.ts` 用 `if (rank >= altarMaxRank(key)) return false;`；`persistence.ts` 读 `TUNING.deathAndRestart.metaUpgrades`。Node 实测：`altarMaxRank` hp/dmg/dash = 3；`altarUpgradeCost` = hp `[20,40,60]`、dmg `[25,50,75]`、dash `[20,40,60]`（rank 0–2）与 tuning `rankCosts` 一致；`sanitizeSave({metaRanks:{hp:5,dmg:5,dash:5}})` → 全部钳到 3。`META_RULES.maxRank` 0 命中。 |
| F-13 | 已修复（18:12） | **已收口** | `scene.ts` 的 content import 清单含 `FLOOR,`；`const floor = FLOOR;`；tsc exit 0。 |
| Q-01 | 待确认 | **按裁定关闭（lead seq=18 接受）** | `game/src` 下无 `uiLayer.ts`（`Get-ChildItem -Filter uiLayer.ts` 0 个）；README 第 252 行写明「9 屏 66 元素由 `flowUi.ts` 承担，任务卡点名的 `uiLayer.ts` 未创建」；`flowUi.ts` 确有 9 屏绘制与命中逻辑。 |
| Q-02 | 待确认 | **按裁定关闭（回退不抛错）** | Node 打包 `touchControls.ts`，18 组视口（含 1200×300）全部不抛异常、inBounds=true；1200×300 回退 `tier='compact'`、minGap 16；4 参考视口 9.84 / 29.8 / 15 / 38.4 均 ≥8。README §9.3 写明最小支持视口=4 参考视口、超出尽力而为。 |

---

## 2. 第二轮重点项（3.1～3.7）

方法：`%TEMP%\eota-review-28\checks.mjs`（esbuild 把 `flowSpec.ts`/`scene.ts`/`touchControls.ts` 打到 `%TEMP%`，Node 运行，输出 `checks-out.json`，exit 0）；`browser-checks.mjs`（Playwright-Core 驱动 Edge headless，1280×720，读 `game/dist` 起 `127.0.0.1` 临时 HTTP 服务，输出 `browser-checks-out.json`，errors=[]，exit 0）；`persistence-check.mjs`；`negative-test2.mjs`。

### 3.1 6 态 + 3 覆盖层命名、9 屏 66 元素 rect/hotkey —— 通过（数据层）

- `statesEqual=true`、`overlaysEqual=true`、`uiDeepEqual=true`（`flowSpec.ts` 直接把 `ui.screens` 规格原样导出）；`totalUiElementCount()` = 66。
- 各屏元素数：hud 11、bossHud 4、blessingDraft 6、pause 5、pauseSettings 6、death 12、victory 11、weaponSelect 6、title 5 = **66**；`rectChecked=66`、`hotkeyElements=35`、`diffs=[]`。
- `flowUi.ts` 绘制/命中取 `el.rect`，全文件数字四元数组字面量仅 6 处、均非元素 rect 的副本：`export const ALTAR_BUTTONS = [` 的 4 个（`[80,48,160,18]`、`[80,72,160,18]`、`[80,96,160,18]`、`[110,120,100,20]`，程序自定祭坛面板）、`[0,0,10,10]`（内部小偏移）、`[72,30,176,12]`（祭坛标题框）。已按 lead 裁定接受。

### 3.2 4 个祝福触发来源可达（含 chest_open）—— 通过（chest_open 本轮动态；其余静态 + verify 报告）

静态 `queueDraft(` 调用点（`scene.ts`）：

- `chest_open`：`for (let i = 0; i < chestSpec.draftsOnOpen; i++) this.queueDraft(chestSpec.draftPool, 'chest_open');`
- `elite_clear`：`for (let i = 0; i < drop.draftsOnClear; i++) this.queueDraft(drop.draftPool, 'elite_clear');`
- `boss_kill`：`for (let i = 0; i < reward.drafts; i++) this.queueDraft(reward.draftPool, 'boss_kill');`
- `level_up`：`this.queueDraft('common', 'level_up');`
- 入队实现：`private queueDraft(pool: string, source: string): void { this.pendingDrafts.push({ pool, source }); if (source !== 'level_up' || !this.inCombat()) this.maybeOpenDraft();`（level_up 在战斗房内入队、清房结算后统一弹）

动态（Node）：`new GameScene()` → `debugAutoDraftFirst=false` → `loadRoom('R6', null)` → `update(1/60, {interactPressed:true})`（玩家在宝箱格中心 `(152,72)` 附近，`chestInfo()` = `{x:152, y:92, opened:false, radiusPx:32}`）→ `overlay:'blessing_draft'`、`draftSession.source:'chest_open'`、`pool:'rare'`、`choices:['r_sword_wave','r_dash_slash','r_dash_blast']`、`pendingDrafts:0`、`openedChests:{"R6":true}`、`batchIndex:1`、`batchTotal:1`；再喂一帧 `interactPressed:true` 不重复入队（`pendingDrafts` 仍 0、仍同一次 draft）。`chestReward.chestTile=[9,4]`→tileCenter 加 HUD 20px 偏移后为 `(152,92)`，`openInteractionRadiusPx=32`。`level_up` / `elite_clear` / `boss_kill` 本轮只做静态调用点 + 引用 verify 报告（FLOW10 全 PASS），未本轮重跑动态。

### 3.3 精英 1.25 倍、投射物朝向 —— 通过（静态 + 纯函数实测；未做真实浏览器多角度截图）

- 精英：`renderer.ts` 有 `const drawW = Math.round(16 * eliteScale);`、`if (e.isElite && drawW !== 16 && drawH !== 16) { const pre = this.getNearestScaled(drawObj, drawW, drawH, ...); this.drawSpriteFlipped(pre, ix - drawW / 2, drawTop, drawW, drawH, e.facingSign < 0); }`；`eliteNearestSourceIndex(dstIndex, srcSize, dstSize)` 返回 `Math.min(srcSize - 1, Math.floor((dstIndex * srcSize) / dstSize))`；浏览器 `debug.nearestScaleProbe()` match=true，20 个期望值与 `floor(d*16/20)` 一致。
- `display_scale 1.25` 出处：`assets/pixel/manifest.json` 四条精英素材（`skeleton_archer_elite_0/1`、`slime_elite_0/1`）的 `display_scale: 1.25` 与 `anchor.note`「程序按 radiusMult=1.25 最近邻放大为 20x20 后以碰撞圆心居中绘制」；`content-f1.json` 的 `eliteVariant` 只有 `radiusMult: 1.25`，没有 `display_scale` 字段（提交说明出处正确）。
- 投射物：`renderer.ts` `const ang = Math.atan2(pr.vy, pr.vx);` → `ctx.translate(ix, iy); ctx.rotate(ang); ctx.drawImage(img, -8, -8, 16, 16);`；manifest 四条 projectile 的 `anchor.x=8, anchor.y=8`、note「几何中心对齐弹体中心 (round(x), round(y))；素材朝右 0°；程序按飞行方向绕锚点旋转」（其中 `orb_abyss_warden` 的 note 写「无方向；程序不旋转不翻转」，见 §5 观察）。
- 未做真实浏览器多角度截图；verify 报告 `FLOW10_ELITE_1_25_NEAREST_PIXEL_MAPPING`、`FLOW10_PROJECTILE_ROTATION_DIRECTION` 均 PASS。

### 3.4 缺失 10 个 PNG 键 —— 通过

README §9.3 的 10 键表逐字含全部 10 个键（见 F-06），并写明「本版不临时造图、不伪造文件；代码不引用缺失键或走程序绘制表现」。`assets.ts` 10 键 0 命中；`assets/pixel/**` 无这 10 个文件名；`assets/pixel/manifest.json` 70 个 assets 条目里无这 10 项；`renderer.ts` 对 `wave_sword` 有程序绘制分支（`else { ... ctx.fillRect(-6,-2,12,4) ... }`），其余为程序粒子/染色表现。

### 3.5 触控 3 档、4 参考视口、视口网格不抛异常 —— 通过

`computeTouchLayout(w,h)` 在 18 组（含 14 组网格 + 4 参考视口）全部不抛异常、宽高为正、`inBounds=true`；每个返回 5 个独立控件（摇杆底座 `joystick-base`，攻击 `btn-attack`、闪避 `btn-dash`、交互 `btn-interact`、暂停 `btn-pause`；摇杆帽为嵌套、不计间距）。minGap = 两两矩形在 x/y 方向的边缘净距最大值中的最小值。

| 视口 | tier | minGap (CSS px) |
|---|---|---:|
| 320×180 | compact | 4 |
| 360×200 | compact | 8 |
| 480×270 | compact | 8 |
| **568×320**（参考） | compact | **9.84** |
| 640×360 | standard | 19.2 |
| **844×390**（参考） | standard | **29.8** |
| 900×260 | standard | 8 |
| 900×400 | standard | 32 |
| **1100×600**（参考） | wide | **15** |
| 1200×300 | compact（回退） | 16 |
| 1280×400 | wide | 8 |
| **1280×720**（参考） | wide | **38.4** |
| 1920×1080 | wide | 121.6 |
| 2560×1440 | wide | 204.8 |

- 4 参考视口全部 ≥8；1200×300 回退 `compact` 不抛错（`TOUCH_MIN_GAP_CSS_PX=8`）。
- 3 档与 JSON `ui.touchLayout.tiers` 一致：compact（`viewportWidthMax 599`，scale 1）、standard（600–1099，scale 1）、wide（≥1100，scale 2）；`minGapRule` 为「任意两触控按钮矩形边缘间距 ≥ 8 CSS px（同档位内检查）」。

### 3.6 数值同源（流程/界面侧）—— 通过（按 lead 裁定：360 归 #12）

- `tuning.ts` 直接 `import` JSON：`TUNING` 为 `docs/design/tuning-v0.1.json` 的导出口；本轮抽查 `TUNING.deathAndRestart.metaUpgrades` 三条 `meta_hp/meta_dmg/meta_dash` 与 `altarUpgradeCost` 一致（见 F-12）。
- `PATTERN_PARAMS` 的 12 个键仍是硬编码占位（`slimeLungeTriggerPx`…`enemyFrameSec`，`tuning.ts` 内注明「设计文档/占位」）；`swordWaveSpeedPx=360` 与 addendum-2 的 330 不一致 —— README §8.2 第 156 行、§9.3 第 269 行均标「已知偏差（360 vs 330），由 #12 收口」，并写「不声称已同源、不把 360 写进门禁断言」。全脚本扫 `360|swordWaveSpeedPx` 只命中 `verify.mjs:48` 的 `GAP_PARAMS` 值（与 `PATTERN_PARAMS` 的 gap 参数清单对照用，不在断言里）和 `content6.mjs:984` 的循环上界 360（巧合，与数值无关）。lead 裁定它不在 #10 修，不按阻断计。
- `flowSpec.ts` 中文说明句数值正则解析的 `: 1` 兜底仍在，README §9.3 / 提交说明已标程序占位，按裁定接受。

### 3.7 存档键 `eota_save_v1` —— 通过

`flowSpec.SAVE_STORAGE_KEY === 'eota_save_v1'`；`persistence.ts` 用 `st.getItem(SAVE_STORAGE_KEY)` / `st.setItem(SAVE_STORAGE_KEY, JSON.stringify(data))`，不写死键名。Node 注入假 storage 实测：`writeSave(s, st)` 后唯一键 `["eota_save_v1"]`，`loadSave(st).shards === 7`，raw 以 `{"shards":7,"metaRanks":...` 开头；`loadSave(storage)`/`writeSave(data, storage)` 的第二参数合法。

---

## 3. D-01～D-04 判定

| 编号 | 判定 | 证据 |
|---|---|---|
| D-01 三选一「放弃换 10 金」 | **通过** | Node：`debugOpenDraft('common','level_up')` → `gold=0、rerollLeft=1`；立即 `declineDraft()` → false（0.25s 防误触）；`tickDraftAge(0.26)` → `declineDraft()` true → `gold=10`（+10）、`rerollLeft` 仍 1（不返还）、`overlay=null`、`draftSession=null`、`draftsDeclined=1`、`goldCollected=10`。浏览器：`openDraft('common','level_up')` → `canChooseDraft=false、ageSec 0`；`stepFrames(20)` → `ageSec 0.3500000007、canChooseDraft=true`；`debug.declineDraft()` true → `overlay null、activeScreens ['hud']、gold 10`。代码 `flowUi.ts` 用 `DRAFT_DECLINE_GOLD` 文案。 |
| D-02 暂停「返回标题」不结算、「重新开始本局」按公式结算 | **通过** | 源码：`if (id === 'pause_restart_btn') { if (scene.overlay === 'pause') { scene.abandonRun(); commitSettlementIfReady(); return true; } return false; }`；`if (id === 'pause_title_btn') { if (scene.overlay === 'pause') { returnToTitle(); return true; } return false; }`。浏览器（假存档 shards=100）：playing→pause→`pause_title_btn` → `flowState:'title', overlay:null`，`save.shards 仍 100`、`lastSettlement null`；重新进入后 pause→`pause_restart_btn` → `flowState:'death'`、`overlay:null`、`save.shards 105`、`lastSettlement:{shardsGained:5,victory:false,cause:'abandoned',floor:1,eliteKills:0,bossKills:0,runTimeSec:0.0166666667}` = `floor(1*5)`。 |
| D-03 设置 4 开关、无障碍滑条/第二辅助瞄准开关 | **通过** | JSON `ui.screens.pauseSettings.elements` 6 个 id：`settings_title`、`settings_music_btn`、`settings_sfx_btn`、`settings_shake_btn`、`settings_aim_btn`、`settings_back_btn`；浏览器 `triggerUi('settings_music_btn')` → `settings {music:false,sfx:true,shake:true,aim:true}`（4 键）；`index.html`、`style.css` 搜 `range|slider|volume|aim` 0 命中。 |
| **D-04 标题「设置」入口应为 `pause_settings` 覆盖层且 `returnTo='title'`** | **不通过 → R2-01（一般，#14 必修）** | 浏览器：`triggerUi('title_settings_btn')` → `flowState:'title'、overlay:null、settingsFromTitle:true、activeScreens:['pauseSettings']`（**overlay 不是 `pause_settings`**）；返回文字截图显示「返回标题」，再 `triggerUi('settings_back_btn')` → `flowState:'title'、overlay:null、settingsFromTitle:false、activeScreens:['title']`。详见 §4 R2-01。 |

---

## 4. 本轮新发现（已确认偏差）

### R2-01 【一般｜#14 必修】标题「设置」用布尔 `settingsFromTitle` 旁路切屏，`scene.overlay` 仍是 `null`，没有进 `pause_settings` 覆盖层（即 D-04 不通过）

- 编号/严重度：R2-01，一般（不阻断 #10 已通过验收的事实，但为 #14 必修的流程口径偏差）。
- 涉及文件与代码引文（提交版）：
  - `game/src/main.ts`：
    - `if (id === 'title_settings_btn') { uiViewState.settingsFromTitle = true; return true; }`
    - `const closeSettingsOverlay = (): void => { if (uiViewState.settingsFromTitle) { uiViewState.settingsFromTitle = false; scene.flowState = 'title'; scene.overlay = null; } else if (scene.overlay === 'pause_settings') { scene.overlay = 'pause'; } };`
    - 唯一把 `pause_settings` 写进 overlay 的入口只有暂停里的按钮：`if (id === 'pause_settings_btn') { if (scene.overlay === 'pause') { scene.overlay = 'pause_settings'; return true; } return false; }`
  - `game/src/game/flowUi.ts`：
    - `export function activeScreens(scene: GameScene): string[] { if (scene.flowState === 'title') { return uiViewState.settingsFromTitle ? ['pauseSettings'] : ['title']; } ... if (scene.overlay === 'pause_settings') return ['pauseSettings']; ... }`
    - `if (el.id === 'settings_back_btn' && uiViewState.settingsFromTitle) label = '返回标题';`
- 规格依据：
  - `docs/design/flow-ui-f1.json` → `ui.screens.pauseSettings.visibleWhen` 原文：`overlay == 'pause_settings'`；`flow.stateMachine.overlays` = `["blessing_draft","pause","pause_settings"]`。
  - lead 在 #22 Thread seq=2 的 D-04 口径（转记于 `docs/review/round2-checklist.md` §4 表 D-04 行）原文：「标题「设置」入口：点「设置」打开 `pause_settings` 覆盖层且 `returnTo='title'`；返回按钮按 returnTo 显示「返回标题」或「返回暂停」，不得跳到不存在的暂停状态」；并注明「若仍只是布尔翻 settings 而 `scene.overlay` 不是 `pause_settings`，按偏差记」。
- 可复现的检查方法（19:02 实测，输出 `%TEMP%\eota-review-28\browser-checks-out.json`，exit 0，errors=[]）：
  1. `node "%TEMP%\eota-review-28\browser-checks.mjs"`（本地读 `game/dist` 起临时 HTTP，Playwright-Core + Edge headless，1280×720；不写仓库）。
  2. 页面加载后 `window.__GAME__.debug.triggerUi('title_settings_btn')` 返回 true；
  3. `window.__GAME__.getState()` → `{flowState:'title', overlay:null, settingsFromTitle:true, activeScreens:['pauseSettings']}` —— `overlay` 是 `null`，不是 `pause_settings`；
  4. 截图 `%TEMP%\eota-review-28\shot-title-settings.png`（1280×720）可见设置面板与「返回标题」文案；`triggerUi('settings_back_btn')` → `{flowState:'title', overlay:null, settingsFromTitle:false, activeScreens:['title']}`（返回结果本身正确）。
  - 对照（同一浏览器脚本）：暂停内 `pause_settings_btn` → `overlay:'pause_settings'`、`activeScreens:['pauseSettings']`，返回 → `overlay:'pause'`；说明只有标题入口走了布尔旁路。
- 建议修法：`title_settings_btn` 处理改为同时置 `scene.overlay = 'pause_settings'`（或显式增加 `returnTo:'title'|'pause'` 字段并保证 overlay 为 `pause_settings`），`activeScreens` 统一走 `scene.overlay === 'pause_settings'` 分支；`closeSettingsOverlay` 按来源写回 `flowState='title'`、`overlay=null` 或 `overlay='pause'`，文案仍按来源显示「返回标题」/「返回暂停」。补一条 flow10 断言：标题触发后 `overlay === 'pause_settings'`，返回后 `flowState==='title' && overlay===null`。归 **#14 必修**。
- 复核时间：2026-12-26 19:02（浏览器复跑）与 19:06（源码复读）。

### R2-02 【建议】`README.md` §7 第 116 行仍写「角色与敌人当前为纯代码绘制像素占位…尚未接入 assets/pixel PNG」，与 §9.3「已接入 #9 正式素材、44 键加载成功」冲突

- 编号/严重度：R2-02，建议（文档；试炼 seq=30 的「非阻断提示」也提到它，归 #14 写 `game/DELIVERY-v1.md` 时修正）。
- 涉及文件与引文：`game/README.md` 第 116 行原文「- 角色与敌人当前为纯代码绘制的像素占位图形，尚未接入 `assets/pixel` PNG 素材（图块基准 16×16 与 `tuning-v0.1.json` / 素材规范一致）。」；对照同文件 §9.3 第 222 行起「已接入的 #9 正式素材」、第 246 行「`assets.ts` 只登记已存在的 44 个素材键（`manifest` 共 70 项…）」。
- 规格依据：`game/README.md` §9.3（18:36:55 版，41685 字节）已声明正式素材接入（44 键），与 §7 第 116 行旧句相互矛盾；提交说明 `#10 Thread seq=24` 第三节亦声明 44 键全部加载成功、无旧图占位。
- 可复现的检查方法：`Select-String -Path game\README.md -Pattern '纯代码绘制|44 个素材键'` → 同时命中第 116 行与第 246 行。
- 建议修法：#14 在 `game/DELIVERY-v1.md`/README 中把 §7 第 116 行的旧口径改为「角色与敌人已接入 #9 正式素材（详见 §9.3）」，或删除该句。
- 复核时间：2026-12-26 19:06。

**待确认项：无。** 本轮未发现需要缺信息才能判定的条目。

---

## 5. 提交说明与 verify 报告核对

- #10 提交：18:55:31 submit（pending_acceptance rev3）→ 19:03 试炼独立验收通过、lead 确认（#10 done rev4）。submit summary 是 #10 Thread seq=24 交账的浓缩版（字段 8000 字符上限），逐条交账以 seq=24 为准（seq=28、lead seq=31 已确认）。
- 提交说明必含项核对（lead seq=16/18/20/23）：
  - `settlementCommitted`：`main.ts` 有 `if (!st || scene.settlementCommitted) return;` 与 `scene.settlementCommitted = true;`（真实写入点），`scene.restart()` 重置（见 #10 Thread seq=24）。
  - `display_scale 1.25` 出处：`assets/pixel/manifest.json` 四条精英素材（见 §3.3），不是 content-f1 的 `eliteVariant`（只有 `radiusMult`）。
  - Q-01：README §9.3 第 252 行「9 屏 66 元素由 `flowUi.ts` 承担，任务卡点名的 `uiLayer.ts` 未创建（主理人 seq=18 Q-01 已裁定接受）」；Q-02：README 第 264 行写最小支持视口=4 参考视口、超出尽力而为、回退不抛错。
  - `swordWaveSpeedPx=360` 已知偏差归 #12：README 第 156 行与第 269 行；不在门禁断言（见 §3.6 的 grep 实测）。
  - README 10 个延后 PNG 键缺口表：第 231–244 行（见 §3.4）。
  - #18/#19 条目处理结论在 seq=24 第一、二节，已按 P0/一般逐条交账（本轮只核验与本卡相关的 #18 条目：F-06/F-07/F-10/Q-01/Q-02）。
- `game/artifacts/verify-report.json`（116561 字节，mtime 18:56:32）：`result:'PASS'`，`checks` 93 项（0 项非 PASS），FLOW10 前缀 26 项全 PASS。**观察**：该报告与 `game/dist/`、4 张截图的时间戳（18:56:04–18:56:36）晚于 18:55:31 的 submit，但早于本卡 18:57:13.952 的快照；18:55:31 后 `game/src`、`game/scripts`、README 的 mtime 均未再变，属提交后自检复跑产物，不影响判定对象。

## 6. 负向测试、命令、哈希复核与限制

### 6.1 负向测试（临时副本，`%TEMP%\eota-review-28\`）

- 第一次尝试（已弃用）：把 `flowSpec.ts` 与 `flow-ui-f1.json` 一起复制到 `%TEMP%\eota-review-28\neg\` 再改副本 JSON，然后拿被改 JSON 同侧比对 → 两侧同变仍 0 差异（自证，无意义），不采信。
- 采用的负向测试（`negative-test2.mjs`，exit 0）：实现侧从**仓库** `game/src/game/flowSpec.ts` 打包（读仓库原 JSON，产物 `spec-orig.cjs`），期望侧读**临时副本** `%TEMP%\eota-review-28\neg\docs\design\flow-ui-f1.json`；把副本里的 `hud.hud_hp_fill.rect` 由 `[6,4,64,10]` 改为 `[7,4,64,10]`（副本 sha256 `86D41015F079D1D81BEF71787C8D43F6BB3A70F6CD8D745EB6442B718436C65F`）；同一段比对逻辑输出：
  - `diffCount=1` → `hud/hud_hp_fill: json rect [7,4,64,10] != spec rect [6,4,64,10]`
  - 仓库 `docs/design/flow-ui-f1.json` sha256 前后均 `A4149722CB3BCECABFFFFAB2A4C05CA612B68F556E37B0032058990D06426DAA`
  - 仓库 `game/src/game/flowSpec.ts` sha256 前后均 `BE0DF70BE608735896990D5F072534AA86C7082A60044E804659ECDF95136F62`
- 结论：比对逻辑能报 1px 差异；仓库文件未被修改（哈希前后一致）。

### 6.2 本轮运行的命令与退出码（全部在 `%TEMP%\eota-review-28\` 或只读查询）

| 命令 | 结果 |
|---|---|
| `node node_modules/typescript/bin/tsc --noEmit`（cwd `game`，18:57:51） | **exit 0**，无输出（2240 ms） |
| `node "%TEMP%\eota-review-28\checks.mjs"`（cwd `game`） | exit 0，`checks-out.json` |
| `node "%TEMP%\eota-review-28\browser-checks.mjs"` | exit 0，`browser-checks-out.json`，errors=[] |
| `node "%TEMP%\eota-review-28\persistence-check.mjs"`；`node -e` 假 storage 往返 | exit 0（见 §3.7、F-12） |
| `node "%TEMP%\eota-review-28\negative-test2.mjs"` | exit 0（见 §6.1） |
| 只读：`Get-FileHash` 全快照复算（19:02:10） | checked=223、changed=0、missing=0 |
| 只读：`Select-String` / `Get-ChildItem` / `node -e`（统计、grep、verify-report 汇总） | 见 §1–§3 |

没有运行会写盘的 `npm run build`、`npm run verify`、`node scripts/self-verify-fixes.mjs`（只读约束）；已有 `verify-report.json` 作为参考，未采信为唯一依据（关键项另做 Node/浏览器实测）。

### 6.3 哈希与冻结复核

- 快照时间 18:57:13.952，223 条文件记录；19:02:10 复算 223 条全部与快照一致（changed 0 / missing 0）。
- 提交后到本快照前，`game/dist`、`game/artifacts` 在 18:56:04–18:56:36 被自检复跑更新（已进入快照基线）；`game/src`、`game/scripts`、README 的最后 mtime 均早于 18:55:31（见快照表），无源码变动。
- 最后复读见 §7。

### 6.4 未覆盖 / 限制

1. **没有真实输入设备操作**：浏览器交互全部通过 `window.__GAME__.debug.triggerUi` / `debug.*` API 完成，未用物理鼠标/键盘/触摸点；viewport 仅 1280×720；触控布局只算不点；未做实机（手机）长时手感试玩（属 #15）。
2. **4 个祝福来源只动态验证了 `chest_open`**：`level_up` / `elite_clear` / `boss_kill` 只做了静态调用点 + 引用 verify 报告；未本轮重跑它们。
3. **D-02 只覆盖暂停→重新开始→death 与暂停→返回标题两条路径**：未在浏览器复现自然死亡（killing→death）或祭坛全链路；试炼 seq=30 已独立验收。
4. **未逐像素核对 9 屏**：3.1 是数据层逐元素 rect/hotkey 深比较 + 截图 1 张（标题设置）；没有对 9 屏逐个截图目测对位，也没有真实多角度投射物截图。
5. **未本轮重跑 build/verify/self-verify**（会写盘，违反只读约束）；`verify-report.json` 与 `self-verify-fixes` 结果只作参考。

## 7. 提交前最后复读

- 2026-12-26 **19:07:56**（Asia/Shanghai）：重跑 `node node_modules/typescript/bin/tsc --noEmit`（cwd `game`）→ **exit 0**、无输出（1220 ms）。
- 19:07:56 逐条复算快照 223 条 sha256 → checked=223、changed=0、missing=0。
- 本报告 `docs/review/round2-findings.md` 于 19:07:51 落盘；写后补记本节，最终字节数/哈希见 #28 submit evidence。`docs/review/` 现有 3 个文件（`round1-findings.md` 63343、`round2-checklist.md` 21637、`round2-findings.md`）；`game/`、`assets/`、`docs/design/` 无新增或修改。
- 提交对象：`team submit` #28；提交时按当时最新 revision。

---

复核人：织码2（`agent-11`）｜2026-12-26（Asia/Shanghai）｜#28 `tsk_01MARZY18JP7Q5P4ZF212M`
