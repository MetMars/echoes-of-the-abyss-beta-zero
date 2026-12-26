# 第一版交付说明（DELIVERY-v1）

- 项目：《Echoes of The Abyss》（深渊回响）像素肉鸽地牢网页游戏
- 交付范围：F1 第一层完整可玩循环（标题 → 武器选择 → 8 房战斗/宝箱/Boss → 楼梯 → 胜利或死亡结算 → 祭坛/再来一局）
- 交付日期：2026-12-26
- 负责卡：#14 第一版打包与交付（接 #2 骨架 → #5 战斗 → #6 内容 → #10 流程界面 → #12 数值同源收口）

## 1. 启动方式（实机验收直接照此执行）

```bash
cd game
npm run build      # 类型检查 tsc --noEmit + vite build，产物写入 game/dist/
npm run preview    # 静态服务 game/dist/，监听 0.0.0.0:4173
```

- **构建产物目录**：`game/dist/`
- **访问地址**：桌面 `http://127.0.0.1:4173/`；同一局域网手机用 `http://<电脑局域网 IP>:4173/`
- **端口**：4173（`npm run preview` = `vite preview --host 0.0.0.0`）
- **不依赖开发服务器**：`vite.config.ts` 的 `base: './'`，`dist/index.html` 用相对路径引用 `./assets/*`；任意静态文件服务（如 `python -m http.server 4173 -d game/dist`）也可直接打开
- **停止**：运行 `npm run preview` 的终端按 `Ctrl+C`；需要按进程树终止时 `taskkill /T /F /PID <pid>`，4173 端口随之释放
- **环境**：Node.js ≥ 20（本机实测 v24.22.3 / npm 11.19.1），浏览器 Edge / Chrome / 手机移动浏览器

### 1.1 构建产物清单（2026-12-26 19:43 实测）

`game/dist/` 共 **75 个文件、678,845 字节**（`Get-ChildItem -Recurse -File dist` 统计）：

| 类别 | 数量 | 说明 |
| --- | --- | --- |
| HTML | 1 | `index.html` 2,024 字节 |
| JS | 1 | `assets/index-BfSkvBGF.js` 205,905 字节；另有同名 `.js.map` 426,892 字节（sourcemap） |
| CSS | 1 | `assets/index-CITMPDM9.css` 3,994 字节 |
| manifest | 1 | `manifest.json` 24,137 字节（素材清单，70 项） |
| PNG | 70 | 目录分布：`boss/` 2、`enemies/` 12、`hero/` 9、`icons/` 21、`pickups/` 5、`projectiles/` 4、`tiles/` 7、`touch/` 6、`ui/` 4 |

顶层条目：`index.html`、`manifest.json` 与目录 `assets/ boss/ enemies/ hero/ icons/ pickups/ projectiles/ tiles/ touch/ ui/`。

## 2. 双端操作说明

| 动作 | 电脑键盘 / 鼠标 | 手机 / 触控屏 |
| --- | --- | --- |
| 移动 | `W A S D` 或方向键（对角线已归一化） | 左下角虚拟摇杆（16% 死区与平滑行程）；鼠标也可拖动摇杆 |
| 攻击（近战扇形挥砍） | `J` 或 `Z` | 右下角「攻击」大圆按钮 `#btn-attack` |
| 闪避（冲刺 + 残影 + 短暂无敌） | `Space` 或 `K` / `Shift` | 右下角「闪避」按钮 `#btn-dash` |
| 交互（开宝箱 / 走楼梯） | `E` 或 `Enter` | 「交互」按钮 `#btn-interact`（仅当宝箱可开或楼梯可交互时显示） |
| 暂停 / 返回上一级 | `Esc` 或 `P` | 右上角「暂停」按钮 / 顶栏暂停按钮 |
| 三选一：选卡 / 刷新 / 放弃 | `1` `2` `3` 选卡、`R` 刷新、`X` 放弃；也可鼠标点卡与按钮 | 直接点三张卡、「刷新」或「放弃」按钮 |
| 死亡 / 胜利后：再来一局、开祭坛 | `R` 或 `Enter` 进武器选择、`A` 开祭坛（祭坛内 `Esc`/`A` 关闭）；界面按钮也可鼠标点 | 直接点结算界面按钮 |
| 标题页：开始 / 祭坛 / 设置 | 鼠标点按钮；键盘 `Enter` 开始、`S` 打开设置 | 直接点按钮 |
| 开关触控控件 | 右上角「触控」按钮（自动 / 开 / 关） | 同左 |

- 触控控件默认在触屏设备（`pointer: coarse` 或 `maxTouchPoints > 0`）或窗口宽度 ≤ 900px 时自动显示；URL 加 `?touch=1` 强制开、`?touch=0` 强制关。
- 设置面板首版含 4 个开关：音乐、音效、屏幕震动、辅助瞄准（`settings_*_btn`）。
- 界面按钮在画布内按 `flow-ui-f1.json` 的 rect 命中：桌面用鼠标（pointerdown），手机用触摸（pointerdown/touch）。**战斗进行中且无覆盖层时，摇杆区内的按下全权交给摇杆**，其余状态照常走画布按钮命中（#14 修复，见 §5）。

## 3. 版本范围

### 3.1 已实现（第一版可玩闭环）

- **状态机与覆盖层**：6 态 `title` / `weapon_select` / `playing` / `dying` / `death` / `victory` 与 3 覆盖层 `blessing_draft` / `pause` / `pause_settings`，逐字取自 `flow-ui-f1.json`；9 屏 66 个界面元素按原 rect 绘制与命中（`src/game/flowUi.ts`，经 `main.ts` 路由）。
- **战斗**：玩家（HP 100、移速 105 px/s、冲刺 280 px/s×0.16 s、无敌 0.6 s、暴击 5%/1.5×）、长剑（伤害 22、间隔 0.42 s、连招倍率 `[1,1,1.3]`、扇形 46 px / 100°）、3 只 F1 敌人 `slime` / `bat` / `skeleton_archer`（各带前摇-扑击/咬击-冷却 AI、射手距离带与走位）、2 个精英模板（slime / skeleton_archer，1.25× 最近邻像素映射）、Boss `abyss_warden`（HP 1350、两阶段 5→7 发弹幕、召唤、1 s 无敌转阶段）。
- **F1 流程**：`content-f1.json` 的 8 房（R0 起点 … R7 Boss）、14 个房间模板、波次（预警 0.6 s、锁门、两波、清房重开门）、宝箱 `C` 格一次性 `chest_open` 三选一、楼梯（Boss 死亡后待全部草稿处理完再出现，`appearing` 1.0 s → `active`）、商店 `M` 格保持可行走地板（不画界面、不接购买）。
- **祝福**：21 张祝福按 maxStar 展开 53 行，全部属性/条件/即时效果读 `content-f1.json`；三选一 4 个触发来源（`level_up→common`，`elite_clear` / `chest_open` / `boss_kill→rare`）；3 张不混池、无放回、互斥组 `element_core` 二选一、0.25 s 防误触、免费刷新 1 次、放弃 +10 金。
- **存档与祭坛**：`localStorage` 键 `eota_save_v1`（`shards` / `metaRanks` / `records` / `lastUsedWeapon` / `settings`）；坏 JSON 回退默认值、脏字段经 `sanitizeSave` 清洗；祭坛 3 项升级（`meta_hp` / `meta_dmg` / `meta_dash`），`maxRank=3`，价格 `[20,40,60]` / `[25,50,75]` / `[20,40,60]`（读 `tuning-v0.1.json → deathAndRestart.metaUpgrades`，满级合计 390 印记）。
- **数值同源（#12 收口）**：`PATTERN_PARAMS` 12 项全部在运行时读两份增补 JSON（缺键即抛错，无兜底数字）；`swordWaveSpeedPx = 330`（增补二）；上限常量读规格（`DASH_CD_GROUP_CAP`、`ATTACK_SPEED_MULT_CAP`）；`TUNING_KEYSET_CONSISTENCY` 门禁：程序读了但规格没有 = 0 项。
- **双端输入**：键盘 + 鼠标 + 触控（虚拟摇杆、攻击/闪避/交互/暂停 4 键、触控自动判定与 `?touch=` 强制开关、顶栏「触控」按钮）。
- **渲染**：320×180 逻辑分辨率整数倍缩放、`imageSmoothingEnabled=false`、CSS `image-rendering: pixelated`；#9 验收的 44 个运行时素材键（正式 PNG）全部加载，实测 44/44、失败 0。

### 3.2 程序占位（保留并如实标注，不是素材占位）

- 祭坛面板按钮 rect `ALTAR_BUTTONS` 与祭坛标题框 `[72,30,176,12]`（`flowUi.ts`）——祭坛面板不在 `ui.screens` 的 66 元素内，为可读可点采用程序自定布局。
- `flowSpec.ts` 文本解析兜底 `: 1`（楼梯延迟、缩放类字段只写在中文说明句里，正则不匹配时才触发）。
- Boss 待机帧时长 0.45 s（`renderer.ts:359`，唯一候选 `art-requests-f1.json` 的 `frameMs: 500` 是建议值，未采纳，待 #15 实机确认后定值）。
- 剑气波（`r_sword_wave`，`wave_sword` PNG 延后）用程序绘制青色刀波；灼烧 / 冰缓 / 爆炸 / 碎裂用程序染色、粒子、飘字表现；Boss 施法前摇复用 idle 精灵 + 程序预警条。
- 商店界面：第一版不画、不接购买；数值仍按 `content-f1.json → shopItems` 保留在数据里。

### 3.3 未做（第一版之外）

- 多楼层与程序化房间图生成器、`runStructure.*` 生成参数（本版为固定的 8 房 F1 流程）；商店购买；非 F1 敌人/Boss/祝福；联机/账号/云存档/内购/广告（范围锁声明）。
- #9 明确延后的 6 项 / 10 个 PNG（见 §4）：本版不渲染、程序跳过并登记在 README §9.3，不加载不存在的文件。
- 真实手机硬件的长时间试玩；`heroWalkFrameSec`、`enemyFrameSec` 两项帧时长需人工试玩确认（#17 判据）。

## 4. 素材来源与缺口

- **来源**：`assets/pixel/`（#9 验收通过，只读未改）。manifest 70 项、palette 27 色、canvas 320×180、图块基准 16×16。
- **已接入**（本版运行时引用 44 个素材键，`npm run smoke` 实测加载 44/44、失败 0）：Boss `abyss_warden` 2 帧、精英变体（slime / skeleton_archer 各 2 帧）、4 种投射物 PNG、21 张祝福图标（2× 显示）、`hero` 9 张、普通敌人 12 张、门/楼梯、触控 4 键与摇杆、经验珠 `xp_gem.png`、HUD 心/血条框。
- **本版无素材占位**：Boss、精英变体、投射物、祝福图标、交互按钮、xp_gem 均已接入 #9 验收的正式素材。
- **可延后 6 项 / 10 个 PNG（#9 声明，本版不渲染、不加载，登记见 README §9.3 表）**：
  `projectiles/wave_sword.png`（`wave_sword`）、`boss/abyss_warden_cast_0.png`（`abyss_warden_cast`）、`vfx/burn_0.png`、`vfx/burn_1.png`（`burn_0`/`burn_1`）、`vfx/frost_mark.png`（`frost_mark`）、`vfx/explosion_0.png`、`vfx/explosion_1.png`、`vfx/explosion_2.png`（`explosion_0/1/2`）、`vfx/shatter_0.png`、`vfx/shatter_1.png`（`shatter_0/1`）。

## 5. 本版（#14）修复记录

| 项 | 问题 | 修法 | 验证 |
| --- | --- | --- | --- |
| R2-01（#28 第二轮复核，必修） | 标题「设置」只置布尔 `settingsFromTitle`，`scene.overlay` 仍为 `null`（activeScreens 显示 pauseSettings 但覆盖层没真正打开） | `flowUi.ts` 改用 `scene.overlay === 'pause_settings'` 决定显示，新增 `settingsReturnTo: 'title' \| 'pause' \| null` 与 `settingsBackLabel()`（返回标题/返回暂停）；`main.ts` 的 `openWeaponSelect` / `startRunWithWeapon` / `returnToTitle` 复位 `settingsReturnTo`，`closeSettingsOverlay` 按 returnTo 决定回到 title 还 pause，键盘 Esc/S/Enter 同步 | `game/scripts/flow10.mjs` 新增两条门禁 `FLOW10_TITLE_SETTINGS_OVERLAY_RETURN_TO_TITLE`、`FLOW10_PAUSE_SETTINGS_RETURN_TO_PAUSE`，19:43 全量 verify 通过（详见 §6） |
| 手机端阻塞缺陷（#14 自测发现） | 触控模式下 `#joystick-zone` 覆盖整个视口，`main.ts` 的画布点击路由把落在 `#joystick-zone` 的 pointerdown 整片忽略 → 手机端点不到标题/武器选择/三选一/结算等画布按钮 | `main.ts` 路由忽略列表只保留 `#top-bar, #touch-controls .action-btn`；新增 `onStickZone` 判断：仅当 `flowState === 'playing' && overlay === null` 才 return，其余界面照常做画布命中 | `game/scripts/dual-end-smoke.mjs`：手机 390×844 用真实触摸点完 标题→武器→战斗→三选一→结算→标题 全链路，20 项全过（§6） |
| R2-02（#28 第二轮复核，建议） | README 旧句「角色与敌人纯代码占位」与 §9.3 的 44 键正式素材冲突 | `game/README.md:131` 改为：已接入 #9 正式素材、本版无素材占位、运行时引用 44 键实测 44/44、10 个延后 PNG 登记 | 读回 README 第 131 行核对；`FLOW10_README_GAPS_AND_PLACEHOLDER_NOTES` 门禁通过 |
| 祭坛重开缺陷（#10 修复，本卡复核） | 开祭坛→Esc 关闭→按 R 不进 weapon_select（`altarOpen` 未复位） | #10 已修（`main.ts` 的 `openWeaponSelect`/`startRunWithWeapon`/`returnToTitle` 复位 `altarOpen=false`） | 19:43 verify 的 `FLOW10_DEATH_ALTAR_RESTART_AND_RUN_START_RESET` 实测：死亡按 A 开祭坛=true、Esc 关=true、R→weapon_select=true、选武器后 R0 (152.0,92.0) 祝福=0 Lv=1 金币=0 保留印记=5 |

## 6. 验证命令与实测结果（2026-12-26 19:43，一条 PowerShell 会话串行复跑）

在 `game/` 目录下：

```bash
node node_modules/typescript/bin/tsc --noEmit       # 退出码 0（无输出）
npm run build                                       # 退出码 0（dist 同上）
npm run verify                                      # 退出码 0（97 项 PASS，0 项 FAIL）
npm run smoke                                       # 退出码 0（20 项 PASS，0 项 FAIL）
node scripts/self-verify-fixes.mjs                  # 退出码 0（6 项 PASS，0 项 FAIL）
```

| 命令 | 退出码 | 实测结果 | 日志 / 报告 |
| --- | --- | --- | --- |
| `tsc --noEmit` | 0 | 无类型错误 | — |
| `npm run build`（= tsc + vite build） | 0 | `dist/index.html` 2.02 kB、`dist/assets/index-BfSkvBGF.js` 205.91 kB、`dist/assets/index-CITMPDM9.css` 3.99 kB，built in 539ms | `game/artifacts/build-final-14.log` |
| `npm run verify` | 0 | **97 项 PASS / 0 FAIL**，末尾打印 `VERIFY=PASS`；含 R2-01 两条新门禁 | `game/artifacts/verify-final-14.log`、`game/artifacts/verify-report.json` |
| `npm run smoke` | 0 | **20 项 PASS / 0 FAIL**，末尾 `DUAL_END_SMOKE=PASS`；桌面 1280×720 与手机 390×844 各 10 项 | `game/artifacts/smoke-final-14.log`、`game/artifacts/dual-end-smoke.json` |
| `node scripts/self-verify-fixes.mjs` | 0 | 6 项 PASS（F-01/F-03/F-04/F-05/F-06/NO_PAGE_ERRORS） | `game/artifacts/self-verify-fixes-14.log` |

### 6.1 双端冒烟（`npm run smoke`）实测要点

- 浏览器：本机 Microsoft Edge（playwright-core 无头），临时 vite preview 端口 5191，`baseUrl=http://127.0.0.1:5191/`。
- 桌面视口 **1280×720**：键盘 `KeyD` 移动、`KeyJ` 攻击、`Digit1` 选卡、`Escape` 返回标题；触控层自动判定 = false（期望 false）；可见控件 `[btn-touch-toggle, btn-restart]`。
- 手机视口 **390×844**（`hasTouch: true, isMobile: true, deviceScaleFactor: 3`）：CDP `Input.dispatchTouchEvent` 拖 `#joystick-base`、`page.touchscreen.tap` 按 `#btn-attack`、触摸点 `draft_card_1` 与 `death_title_btn`；触控层自动判定 = true；可见控件 6 个（joystick-base / btn-attack / btn-dash / btn-pause / btn-touch-toggle / btn-restart）两两重叠 0、越界 0。
- 两端都从标题 → 武器选择 → 战斗（真实输入移动+攻击）→ 三选一 → 死亡结算 → 回标题完整走通；运行时报错 / pageerror / console.error = 0。
- 结算核对：手机端实测 `{"shardsGained":5,"victory":false,"cause":"hp_zero","floor":1,"eliteKills":0,"bossKills":0,"runTimeSec":1.6167}`，`save.shards` 增量 = 5、`save.records.runs` 增量 = 1（同步步进 73 帧到 death）。
- 素材：两端 `sprites` 加载 44/44、失败 0。

### 6.2 关键门禁（`npm run verify` 97 项，此处只列针对本卡与验收重点）

- `FLOW10_TITLE_SETTINGS_OVERLAY_RETURN_TO_TITLE`：鼠标点 `title_settings_btn` → `overlay=pause_settings`、`returnTo=title`、文案「返回标题」；点 `settings_back_btn` → 回标题且 `overlay=null`；键盘 S 开 / Esc 关。
- `FLOW10_PAUSE_SETTINGS_RETURN_TO_PAUSE`：Esc → pause → 点 `pause_settings_btn` → `pause_settings` 且 `returnTo=pause`、文案「返回暂停」→ 返回 pause。
- `FLOW10_PAUSE_SETTINGS_MOUSE_KEYBOARD_FREEZE_PERSIST`：暂停设置期间 `runTime` 不变。
- `FLOW10_DEATH_ALTAR_RESTART_AND_RUN_START_RESET`：见 §5 表。
- `FLOW10_66_ELEMENTS_RECT_MATCH_SPEC`：9 屏 66 个元素 id 与 rect 与 `flow-ui-f1.json` 逐项一致。
- `TUNING_SINGLE_SOURCE` / `TUNING_ADDENDUM_RUNTIME_SOURCE` / `TUNING_KEYSET_CONSISTENCY`：数值同源与键集合差异（程序读但规格无 = 0 项）。

## 7. 已知限制与未覆盖项（如实列出）

### 7.1 来自 #10 提交说明（原样）

- **10 个延后素材未落盘**：剑气走程序绘制占位，其余特效键不被引用，README §9.3 已登记（清单见 §4）。
- **商店界面仍是程序占位**（商店购买第一版未做，`shop_01` 的 3 条 `shopItems` 不接购买；`ui.screens` 无商店屏）。
- **三选一「放弃换 10 金」为建议值**：`+10` 金币、不返还刷新次数、不可撤销。
- **手感与数值尚未实机调校**：全部按 JSON 表值接入并用无头浏览器固定 1/60 s 逐帧实测，但没有真人长时间试玩。

### 7.2 来自 #12 数值同源收口

- **Boss 待机帧 0.45 s 为程序占位**（`renderer.ts:359`；`art-requests-f1.json` 的 500 ms 是建议值未采纳，待 #15 实机确认后定值）。
- **`projectileRadiusPx = 3`**：已同源读取，但增补一标注 `provisional: true`。
- **`swordWaveSpeedPx = 330`**：增补二标注为建议初值、待实机调校（`dt=1/60` 单步位移 5.5 px < 6 px）。
- **祝福叠加手感与 Boss 四技能循环难度尚未做真人长时间试玩调校**。

### 7.3 其他未覆盖

- **可延后的 10 个 PNG 未补**（见 #16 的安排，见 §4 清单）。
- **需人工试玩确认的 2 项帧时长**：`heroWalkFrameSec`（0.12 s）、`enemyFrameSec`（0.3 s）——#17 判据列为人工试玩项。
- 尚未在真实手机硬件浏览器上做长时间实机手感测试（verify 与 smoke 均用本机 Edge 无头 + CDP 触摸事件模拟）。
- `docs/review/round2-findings.md:87` 的 `hotkeyElements=35` 应为 14：本卡写范围仅 `game/`，未改 `docs/review/` 文件，在此登记更正。核对依据：`flow-ui-f1.json` 共 66 个元素（带 id 与 rect），其中带 `id` 且定义 `hotkey` 的元素为 **14 个**（另 2 条 `hotkey` 定义 `blessingDraft.reroll` / `blessingDraft.decline` 无 id，与 `draft_reroll_btn` / `draft_decline_btn` 重复，不另计）。
- 最小支持视口：`568×320`、`844×390`、`1100×600`、`1280×720`（CSS px）下触控 5 个独立按钮间距 ≥ 8 px；超出参考视口为尽力而为（不抛异常，可能间距不足）。
- `runStructure.*`、`controlsMobile.*`、`bosses` 等规格字段程序未读（54 项，逐条说明见 README §9.5 第 2 节，属信息项不阻断）。

## 8. 独立复跑（给 #15 实机验收）

```bash
cd game
npm run build
# 终端 A：npm run preview   → 监听 0.0.0.0:4173
# 浏览器：http://127.0.0.1:4173/   （手机同局域网：http://<电脑 IP>:4173/）
npm run verify              # 先 build 再跑 97 项，末尾 VERIFY=PASS，退出码 0
npm run smoke               # 20 项双端冒烟，末尾 DUAL_END_SMOKE=PASS，退出码 0
```

- 报告：`game/artifacts/verify-report.json`（每一项的 measured 数值）、`game/artifacts/dual-end-smoke.json`（20 项逐条 detail）。
- 复跑会覆盖同名日志与 JSON 报告，无需保留旧文件即可重跑。
- 写范围：本次只改 `game/`（源码、脚本、README、本文件）。`docs/design/*.json`、`docs/review/`、`assets/pixel/` 均为只读，未改动。
