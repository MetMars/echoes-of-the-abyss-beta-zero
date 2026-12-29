# #87 楼梯缺陷只读实测报告

- 任务：#87「只读核实：已验收的 84 条产物是否带楼梯缺陷（把推断变实测）」；taskId `tsk_01MAY6ZVAJB3RZ3NK322M9`。
- 执行：织码3（agent-12）。执行时间：2026-12-28 19:37–19:59（Asia/Shanghai）。
- 本卡唯一写入：本文件 `docs/qa/stairs-baseline-repro-report.md`（新建）。其余所有复制、解包、测试脚本、运行结果与截图都在系统临时目录 `%TEMP%\eota-87\`。
- 三个被测产物都被复制到临时目录后再打开和操作；**没有读工作区 `game/dist`，没有运行 `npm run build` / `npm run verify` / 任何门禁脚本**。

## 0. 结论（实测）

| 场景 | zip | deploy/site | single | 结论 |
|---|---|---|---|---|
| **1-1 末房 R4（双精英）**，站楼梯图标中心 (264,92)：E / Enter / 触控 | 三条都不推进 | 三条都不推进 | 三条都不推进 | **带缺陷** |
| 1-1 末房 R4，对照点 (216,140)：E / Enter / 触控 | 三条都进 1-2 | 三条都进 1-2 | 三条都进 1-2 | 对照通过 |
| **1-3 Boss 房末房 R4**，站图标中心 (264,92)：E / Enter / 触控 | 三条都进 SUPPLY 补给房，草稿确认后再按同一条输入都到 2-1 | 同左 | 同左 | **不带这个缺陷** |

- **1-1 末房带缺陷（实测）**：三个产物的结论一致。清完两只精英、领完奖励、走完 3 次草稿选择后 `portalState` 已 `active`、`overlay` 为 null、`pendingDrafts` 为 0，但站在楼梯图标上时 `canInteractNow=false`；E、Enter、触控交互三条输入全部无法推进（`stageIndex` 仍 1、`currentRoomId` 仍 R4）。触控 `#btn-interact` 的 `display:none`、`getBoundingClientRect()` 为 0×0。改站到 `portalSpecForStage` 的规格中心 **(216,140)**，`canInteractNow=true`，三条输入全部进 1-2（stageIndex 2、currentRoomId R0）。
- **1-3 Boss 房不带缺陷（实测）**：这一步同样清房后 `portalState=active`，图标位置 (264,92) 与规格中心一致，`canInteractNow=true`；E、Enter、触控三条输入都进入 SUPPLY 补给房（`currentRoomId=SUPPLY`、`overlay=blessing_draft`），草稿确认后再按同一条输入都到 2-1（`stageIndex=4`、`stageKey=2-1`、`currentRoomId=R0`）。这说明缺陷**只影响用旧常量与规格不一致的关卡，不是全关卡失效**。
- **与 #85 修复后的预期对比（一句话）**：若 #85 把楼梯图标改画在 `portalSpecForStage(stageIndex).centerPx`（1-1 为 (216,140)），按本卡实测，1-1 末房的三条输入都应能推进；这是对新包的预期，**本卡没有验证修复后的新包**。

## 1. 被测产物身份（开工时与报告定稿前两次核对，一致）

| 产物 | 字节数 | sha256 |
|---|---:|---|
| `deploy/upload/eota-cloudflare-pages.zip` | 287,036 | `a8137a0c2ff6deb6bf08b440abb5ff3a0ce2c873712f9de9618a7a955de03677` |
| `deploy/site/`（目录：90 个文件，共 929,091 B；入口 `index.html`） | index.html 2,083 | `c293c49db6cd36cf66dcb3e3c6810469255dc04051d1ebf74e11e30ea44d2adf` |
| `deliverables/eota-v2-single.html` | 328,707 | `68c04ebf7e867fb9fafa0b5d0af4f7569a0edeb56d42bab4a07104aab8fa0d15` |

- zip 解包后也是 90 个文件、929,091 B（与 deploy/site 目录同构）。zip、site 属 #56 验收、single 属 #75 验收；三者的哈希与已验收基线一致；开工后到定稿前再次计算哈希未变（也见第 6 节：三个产物都不在 before→after 的差异清单里）。
- 复制方式：`Expand-Archive deploy\upload\eota-cloudflare-pages.zip` → `%TEMP%\eota-87\zip`；`Copy-Item deploy\site` → `%TEMP%\eota-87\site`；`Copy-Item deliverables\eota-v2-single.html` → `%TEMP%\eota-87\single\eota-v2-single.html`。

## 2. 复现方法与命令原文

环境：Windows，Node v24.22.3；无头 Microsoft Edge，用 `game/node_modules/playwright-core`（只读引用，没有安装东西）；测试页面由 harness 内置的 Node http 静态服务器从临时目录提供；每个用例新建一个浏览器 context。

```
cd %TEMP%\eota-87
node harness.cjs
```

- 可过滤子集的环境变量：`ONLY_ART`（zip/site/single）、`ONLY_SCEN`（`1-1`/`1-3`）、`ONLY_INPUT`（`E`/`Enter`/`touch`）、`SKIP_SPEC=1`。最终数据用无过滤的整轮 27 例。
- **末次运行退出码：0**（`final-exit.txt` 内容为 `EXIT=0`，由 `node harness.cjs *> harness.log; "EXIT=$LASTEXITCODE"` 捕获）。
- 末次结果：`results.json` 139,876 B，sha256 `888e925d06186428122f761308778a86850394bb3642a92f6eb685e6e768714c`；`harness.log` 2,841 B，sha256 `08a256f7d644cf9a57f1c6aece5d784ddafb79fef9e3409c9704f52756f6fbbe`；`harness.cjs` 16,236 B，sha256 `ced9fd3620b58ad1b69474a12556ca9fe12d4db0c98a469b6712906a4938c79f`。三者都在 `%TEMP%\eota-87\`，不是工作区文件。
- 视图：E / Enter 用 1280×720 桌面视口；touch 用 390×844、`hasTouch:true, isMobile:true, deviceScaleFactor:2`，用 `page.touchscreen.tap(x,y)` 点 `#btn-interact` 的 `getBoundingClientRect()` 中心。
- 末次完整输出（即可粘贴复跑的控制台日志全文，27 行结果 + 1 行 DONE）：

```
zip 1-1 icon E: before canInteract=false portal=active stage=1 -> after stage=1 (1-1) advanced=false
zip 1-1 icon Enter: before canInteract=false portal=active stage=1 -> after stage=1 (1-1) advanced=false
zip 1-1 icon touch: before canInteract=false portal=active stage=1 -> after stage=1 (1-1) advanced=false
zip 1-1 spec E: before canInteract=true portal=active stage=1 -> after stage=2 (1-2) advanced=true
zip 1-1 spec Enter: before canInteract=true portal=active stage=1 -> after stage=2 (1-2) advanced=true
zip 1-1 spec touch: before canInteract=true portal=active stage=1 -> after stage=2 (1-2) advanced=true
zip 1-3 icon E: before canInteract=true portal=active stage=3 -> after stage=3 (1-3) advanced=true
zip 1-3 icon Enter: before canInteract=true portal=active stage=3 -> after stage=3 (1-3) advanced=true
zip 1-3 icon touch: before canInteract=true portal=active stage=3 -> after stage=3 (1-3) advanced=true
site 1-1 icon E: before canInteract=false portal=active stage=1 -> after stage=1 (1-1) advanced=false
site 1-1 icon Enter: before canInteract=false portal=active stage=1 -> after stage=1 (1-1) advanced=false
site 1-1 icon touch: before canInteract=false portal=active stage=1 -> after stage=1 (1-1) advanced=false
site 1-1 spec E: before canInteract=true portal=active stage=1 -> after stage=2 (1-2) advanced=true
site 1-1 spec Enter: before canInteract=true portal=active stage=1 -> after stage=2 (1-2) advanced=true
site 1-1 spec touch: before canInteract=true portal=active stage=1 -> after stage=2 (1-2) advanced=true
site 1-3 icon E: before canInteract=true portal=active stage=3 -> after stage=3 (1-3) advanced=true
site 1-3 icon Enter: before canInteract=true portal=active stage=3 -> after stage=3 (1-3) advanced=true
site 1-3 icon touch: before canInteract=true portal=active stage=3 -> after stage=3 (1-3) advanced=true
single 1-1 icon E: before canInteract=false portal=active stage=1 -> after stage=1 (1-1) advanced=false
single 1-1 icon Enter: before canInteract=false portal=active stage=1 -> after stage=1 (1-1) advanced=false
single 1-1 icon touch: before canInteract=false portal=active stage=1 -> after stage=1 (1-1) advanced=false
single 1-1 spec E: before canInteract=true portal=active stage=1 -> after stage=2 (1-2) advanced=true
single 1-1 spec Enter: before canInteract=true portal=active stage=1 -> after stage=2 (1-2) advanced=true
single 1-1 spec touch: before canInteract=true portal=active stage=1 -> after stage=2 (1-2) advanced=true
single 1-3 icon E: before canInteract=true portal=active stage=3 -> after stage=3 (1-3) advanced=true
single 1-3 icon Enter: before canInteract=true portal=active stage=3 -> after stage=3 (1-3) advanced=true
single 1-3 icon touch: before canInteract=true portal=active stage=3 -> after stage=3 (1-3) advanced=true
DONE 27 cases
```

（上面的日志只打 `advanced=` 的前半段；1-3 的 `advanced=true` 指“进了 SUPPLY”，之后从 SUPPLY 到 2-1 记在 `results.json` 的 `advancedToNextStage`，见第 4 节。27 例 `errors` 均为空，无 fatal。）

## 3. 每个用例做了什么（复现步骤）

对每个产物、每个场景、每条输入（E / Enter / touch），harness 做同样的步骤：

1. 打开临时副本的页面（`http://127.0.0.1:<port>/...`），等 `window.__GAME__` 就绪；`addInitScript` 已在页面脚本之前包了 `CanvasRenderingContext2D.prototype.drawImage`：当 `img.src` 含 `stairs_down` 时记录画布宽高、canvas id、当前变换矩阵 `[a,b,c,d,e,f]` 与 `drawImage` 其余参数。
2. 页面内：`window.__GAME__.chooseWeapon('longsword')` → `debug.enterStage(1|3)` → `debug.enterRoom('R4')`（1-1 的 R4 为 double_elite 末房，6 只敌人；1-3 的 R4 为 boss 房）→ `debug.stepFrames(36)` 等刷怪。
3. 记录清房前状态；对每只存活敌人调 `debug.damageEnemy(id, 999999)`，必要时回满血免得玩家死（`debug.setPlayerHp(100)`）。记录清房后的 `phase`、`overlay`、`portalState`。
4. `debug.setAutoDraftFirst(false)`；循环：`overlay==='blessing_draft'` 时 `stepFrames(30)` 后 `debug.confirmDraft(0)`，直到 `overlay===null && pendingDrafts===0`。记录每次 `confirmDraft` 的返回、来源、选项数、`draftsResolvedDelta` 等；记录结束后的 `portalState/portalTimer`。
5. 记录楼梯的 `drawImage` 监听结果，然后 `debug.teleportPlayer(x,y)` 再 `stepFrames(2)`，读 `player.{x,y}`、`canInteractNow`、`portalState` 等（记作 `before`）。
6. 发送该用例的输入：E → `page.keyboard.press('e')`；Enter → `page.keyboard.press('Enter')`；touch → 读 `#btn-interact` 的 `getBoundingClientRect()` 后用 `page.touchscreen.tap(中心)`。然后 `stepFrames(8)`，读 `stageIndex/stageKey/currentRoomId/flowState/overlay`（记作 `after`）。`advanced` = stageIndex 增大。
7. 仅 1-3：进了 SUPPLY 后再把 supply 草稿（`source=supply`）确认完（`setAutoDraftFirst(false)`、`stepFrames(30)`、`confirmDraft(0)`，直到 overlay null），**等两帧 requestAnimationFrame**（让 rAF 渲染回调刷新 DOM 按钮，见第 5 节）后读 `#btn-interact`，再用**同一条输入**（E / Enter / tap 同一坐标）按一次、`stepFrames(8)`、读状态（记作 `supplyAfter`）。`advancedToNextStage` = `supplyAfter.stageIndex===4 && stageKey==='2-1'`。

测试坐标：
- `icon` = **(264,92)**：由 zip / site 监听到的 `drawImage(img,256,84,16,16)` 推出 `(256+16/2, 84+16/2)=(264,92)`（画布 320×180，坐标 1:1）。
- `spec` = **(216,140)**：对照点，取自 `portalSpecForStage(stageIndex).centerPx`（#85 Thread 报出的规格中心）。本卡没有直接调用 `portalSpecForStage`（它不在 `window.__GAME__` 暴露的接口里）；这一点是否成立由实测反证支撑：在 (216,140) `canInteractNow=true`，三条输入都推进；在 (264,92) `canInteractNow=false`，三条输入都不推进。
- 1-3 的 icon 与 spec 是同一个点 (264,92)，只跑一次。

## 4. 关键实测证据（末次有效轮，`results.json`）

### 4.1 1-1 末房：清房 → 三次草稿 → portal active

（zip / site / single 各得到同一组数字；下为三产物共有的观察）

- 进入 R4 后：`stageIndex=1, stageKey=1-1, currentRoomId=R4, roomType=double_elite`；`stepFrames(36)` 后刷出 6 只敌人：`skeleton_archer`(精英, hp72)、`slime`(精英, hp90)、`slime`×2(hp30)、`bat`×2(hp16)。
- 击杀后 `afterKill`: `aliveEnemies=0, phase=cleared, portalState=hidden, overlay=blessing_draft`。
- 草稿确认 3 次：`source=elite_clear`（rare）×2，`source=level_up`（common）×1；`confirmCount=3, draftsResolvedDelta=3, goldDelta=35`。
- 草稿全部走完：`portalState=active, portalTimer=0, overlay=null, pendingDrafts=0, flowState=playing, stageIndex=1, currentRoomId=R4, cleared=true, bossDefeated=false`。
- `stairsDraws`（zip / site 各 18 个用例全部记录到同一条）：`{"cw":320,"ch":180,"cid":"game-canvas","m":[1,0,0,1,0,0],"args":[256,84,16,16]}` → 绘制矩形 (256..272, 84..100)，中心 **(264,92)**。**single 的 `stairsDraws` 为空数组**：单文件版的素材是内联 data URL，`img.src.indexOf('stairs_down')` 匹配不到——所以对 single 只能凭行为实测（下两段）下判断，不能把 [256,84,16,16] 这个绘制参数安到 single 上。
- 站 `icon` (264,92)：`atPos.player=(264,92)`、`canInteractNow=false`、`portalState=active`、`roomCleared=true`、`flowState=playing`。
  - E：after `stageIndex=1, stageKey=1-1, currentRoomId=R4`，`advanced=false`。
  - Enter：同上，`advanced=false`。
  - touch：同上，`advanced=false`；`#btn-interact` `display:none`、`visibility:visible`、`pointerEvents:auto`、`rect={x:0,y:0,width:0,height:0}`、文字「交互」、`touchControlsVisible:true`。
  - 三个产物 × 三条输入 = **9 例**，全部同结果。
- 站 `spec` (216,140)：`atPos.player=(216,140)`、`canInteractNow=true`。
  - E / Enter / touch 都得到 after `stageIndex=2, stageKey=1-2, currentRoomId=R0, overlay=null`，`advanced=true`。
  - touch 的 `#btn-interact`：`display:block`、`rect={x:338,y:448.625,width:48,height:48}`、tap 点 (362,473)。
  - 三个产物 × 三条输入 = **9 例**，全部推进到 1-2。

### 4.2 1-3 Boss 房：图标中心与规格一致，三条输入都能走

- `enterStage(3)` → `enterRoom('R4')` → 清房：`stageIndex=3, stageKey=1-3`；草稿 1 次（`source=boss_kill`，rare），确认后 `portalState=active, overlay=null, pendingDrafts=0`。
- zip / site 记录到的 `stairsDraws` 同 4.1：`args=[256,84,16,16]`，中心 (264,92)。single 同因 data URL 无记录。
- 站 (264,92)：`canInteractNow=true`（与 1-1 的 false 直接对照）。
  - E / Enter / touch → after `stageIndex=3, stageKey=1-3, currentRoomId=SUPPLY, overlay=blessing_draft`，`advanced=true`；touch 的按钮为 `display:block`、`rect=48×48 @ (338,448.625)`、tap (362,473)。
  - 三个产物 × 三条输入 = **9 例**，全部进入 SUPPLY。
- 补给房内补跑（zip / site / single 都测了，见第 5 节）：草稿确认后（`supplyDrafts.confirms` 1 次 `source=supply`；`overlay=null, pendingDrafts=0, inSupplyRoom=true, canInteractNow=true`）等两帧 rAF 后读按钮：`display:block, rect={x:338,y:448.625,width:48,height:48}`，tap 点 (362,473)；**同一条输入再按一次**（E / Enter / tap）→ `supplyAfter`：`stageIndex=4, stageKey=2-1, currentRoomId=R0, flowState=playing, overlay=null, inSupplyRoom=false`，`advancedToNextStage=true`。
  - 9 例（三产物 × 三条输入）全部 `advancedToNextStage=true`。三产物的这一路结论一致。

## 5. 轮次与作废记录（照实写，不只报最后一轮）

同一个 `harness.cjs`，无过滤整轮 27 例（三产物 ×（1-1 icon 3 输入 + 1-1 spec 3 输入 + 1-3 icon 3 输入））共跑了 **4 轮**：

1. **第 1 轮（作废触控数据）**：27 例跑完，E / Enter 的结果与末轮一致；所有 `touch` 例抛 `TypeError: G.debug.setTouchControls is not a function`。原因：我把「打开触控」写成了 `G.debug.setTouchControls(true)`，实际它在 `window.__GAME__.setTouchControls` 顶层（不在 `debug` 下）。**本轮触控数据作废，未留盘**；修正为 `G.setTouchControls(true)` 后重跑。
2. **第 2 轮**：27 例 `errors=0`，`advanced=18`（1-1 spec 9 + 1-3 9）；`advancedToNextStage=7`。只有 zip / site 在 1-3 补给房那一步 `supplyTouchButton.display='none'`，single 是 `block` 且到 2-1。此时已怀疑是读取时机问题。
3. **第 3 轮**：试着在读按钮前多调 `G.debug.stepFrames(3)` 后重跑：`advancedToNextStage=8`，zip / site 这次通过、换成 single 的 `supplyTouchButton.display='none'`。说明加 `stepFrames` 并不能保证按钮显隐已刷新。随后读源码定位：`game/src/main.ts:847-852` 的 `debug.stepFrames(n)` 只循环 `stepDebugFrame()` 并 `renderer.render(scene,ZERO)`，**没有调用 `touch.applyLayoutAndContext`**；按钮显隐只在 `game/src/main.ts:702-711` 的 `FixedTimestepLoop` 渲染回调里调 `touch.applyLayoutAndContext(...)` 时按 `game/src/ui/touchControls.ts:346` 的规则写 `display`。于是把 touch 读取改成：先 `setTouchControls(true)`，再**在页面内等待两次 `requestAnimationFrame`**，然后才读 `#btn-interact`。
4. **第 4 轮（末次，最终数据）**：27 例 `errors=0`、`advanced=18`、`advancedToNextStage=9`。zip / site / single 的 1-3 补给房 touch 全部 `display=block`、tap (362,473) 并到 2-1。`results.json` 的 sha256 见第 2 节。

结论：第 2、3 轮在补给房触控上的 `display:none` 是**测试脚本读取时机**造成的误判（DOM 的 `display` 还停在草稿态，而 `canInteractNow` 已是 true），不是产品缺陷，也不是 1-3 带缺陷的证据。`state.canInteractNow` 在 1-3 两轮都一直是 true；`#btn-interact` 在等过 rAF 后三产物都是 block。第 1 轮触控 API 调错只影响该轮触控数据，已作废重跑。

## 6. 工作区写入与开工前后快照对比

本卡只写了本报告一个文件（`docs/qa/stairs-baseline-repro-report.md`）；下列被测与周边目录的任何字节都没有由本卡写入。

- 开工快照：`%TEMP%\eota-87\baseline-before.tsv`，975 个文件，141,297 B，sha256 `fb6c9fe667982da86e9a82a512f993fb9a47e63aff64b8b97659750672f47671`。范围：`game`、`deploy`、`deliverables`、`assets`、`docs\art`、`docs\design`（包含 `game/node_modules` 的 497 个文件；每行：相对路径、字节数、sha256、mtime）。
- 收工快照：`%TEMP%\eota-87\baseline-after.tsv`，987 个文件，137,945 B，sha256 `84a34ed6d3100b28afdf47f52be5243f3c917df3bbe18d602a14e18dd3216767`（末次 `node harness.cjs` 跑完后重算，同范围同格式）。
- 对比结果（按「路径 + 字节数 + sha256」比，不按 mtime 比）：**开工 975 个 / 收工 987 个；内容改变 8 个、新增 14 个、删除 2 个。快照不是完全一致**。逐条如下（时间均为本机时间）：

| 变化 | 路径 | 收工 mtime |
|---|---|---|
| 改 | `game/src/game/renderer.ts`（32,638→33,101 B） | 19:40:11 |
| 改 | `game/dist/index.html`、`game/dist/manifest.json`（30,311→35,135 B） | 19:41:52 / 19:26:52* |
| 改 | `docs/design/art-requests-f1.json`、`docs/design/art-requests-f1.md` | 19:54:22 |
| 改 | `docs/design/v2-scope-and-split-v1.md` | 19:53:05 |
| 改 | `docs/design/tools/verify_manifest_hash_registry.py` | 19:56:06 |
| 改 | `docs/design/tools/verify_v2_scope_and_split.py` | 19:53:32 |
| 增 | `game/dist/assets/index-DYhpJ2Gj.js`、`.js.map` | 19:41:52 |
| 增 | `game/dist/tiles/` 下 neon_* ×5、rain_* ×7（共 12 个 PNG） | 19:26:52* |
| 删 | `game/dist/assets/index-CanHE5iL.js`、`.js.map` | — |

\* 这两个是构建时从源素材复制保留的旧 mtime，不代表是本卡写的。

### 6.1 24 条差异完整清单（路径、字节、sha256、mtime；均为开工→收工）

| 变化 | 路径 | 字节 before→after | sha256 before → after | 收工 mtime（UTC+8） |
|---|---|---|---|---|
| 改 | docs/design/art-requests-f1.json | 164756→164756 | fb81097c4e3319ebece95957ffa1bcf5fbb7a92d6570ba0380c1a4026f57af82 → a2852d0c7a2c70795999a9760bcca642c943f47de60c70dcd9c547a6b5e80ac7 | 2026-12-28 19:54:22 |
| 改 | docs/design/art-requests-f1.md | 131256→131256 | bd1fa405d4d48a58ca6b337582f0f84b19c2e1cee6666ee1c267cac59d2b7bff → 6f6cf8601bb9c440d89e0f02cc93eef2948c516d7fd9547c5b6ef650a8f49383 | 2026-12-28 19:54:22 |
| 改 | docs/design/tools/verify_manifest_hash_registry.py | 21928→23302 | 121028d3a7ccceb91ad3d094cd40c889a2ca1929934733c4614060fa2d396096 → 94658a6660e81f75d8cd5b2ce30a9ef3f95e2aa2a4eba92beb7135d528583851 | 2026-12-28 19:56:06 |
| 改 | docs/design/tools/verify_v2_scope_and_split.py | 52547→55147 | ce0a283c6c0dd9326f39fff8390ee8ba45e4b87eb05c72f00d557252526bfe1f → 765cb53357130f6d517e6c4ce53e02fbe60cc60f2f57a88604dcf21c9e2c81bd | 2026-12-28 19:53:32 |
| 改 | docs/design/v2-scope-and-split-v1.md | 70165→70370 | 87a1682b0b92f1a387e37f716b7cbf1ef382ea8228d23be13d279fe47ae3eea3 → 1abe645d251893f3a3f811971e5438b69d38976d041e179100983bb448ad658f | 2026-12-28 19:53:05 |
| 删 | game/dist/assets/index-CanHE5iL.js | 288336→- | 620e8091f47f9d2647b0fd826413445328fc129cb9a9eed5a64494e352173aa3 → — | 2026-12-28 14:23:18 |
| 删 | game/dist/assets/index-CanHE5iL.js.map | 581187→- | 7a75803310708d9213809248ef92948868f047648276b49e5a181ca74c45ffa1 → — | 2026-12-28 14:23:18 |
| 增 | game/dist/assets/index-DYhpJ2Gj.js | -→291587 | — → 895473c81c579ee05c71d9a92f7523e248d541ab61a140ab7a6ad708d3496b94 | 2026-12-28 19:41:52 |
| 增 | game/dist/assets/index-DYhpJ2Gj.js.map | -→581729 | — → 2943e7c88833cb9d27a67a493bb8028cbe50a9321565415f995e76a208a2a0f3 | 2026-12-28 19:41:52 |
| 改 | game/dist/index.html | 2083→2083 | c293c49db6cd36cf66dcb3e3c6810469255dc04051d1ebf74e11e30ea44d2adf → 0162f236749e24bf13d0271159925b17f2041e08699f7e487a25557c6878b5ae | 2026-12-28 19:41:52 |
| 改 | game/dist/manifest.json | 30311→35135 | 6052be4b831dbb891c3b379b86c10ed1f84879b15f8996031e186270f277dd75 → 29a792665f69be33c16277aa68a43837d689d7309b67cd6b89362241111bc096 | 2026-12-28 19:26:52 |
| 增 | game/dist/tiles/neon_floor_a.png | -→86 | — → 2948f1d8e47b566fb89adb1ffd1dbb219702b133c4547dba911e9b22740b3a15 | 2026-12-28 19:26:52 |
| 增 | game/dist/tiles/neon_floor_b.png | -→86 | — → 06b057b79359839fe38246565dc266f084945adbd0cefebbe8559ebf18a05d96 | 2026-12-28 19:26:52 |
| 增 | game/dist/tiles/neon_floor_c.png | -→103 | — → dd6c43329cd50651edf0c28b6c2bf49c575ff5d64120fc34ea092f0586594ac3 | 2026-12-28 19:26:52 |
| 增 | game/dist/tiles/neon_sign.png | -→133 | — → ef20a632d9d9d986c2dae6a17f9bc6696ba31f307d2b06ab5fe4fed682ebd301 | 2026-12-28 19:26:52 |
| 增 | game/dist/tiles/neon_wall_front.png | -→159 | — → f3fa0de379192f00b4014ad724a3e52ee0550214dcc342243ae052b1e0ff6606 | 2026-12-28 19:26:52 |
| 增 | game/dist/tiles/neon_wall_top.png | -→145 | — → f47341302435a428fb4d8b568ff867c26a1a63f6ad26d717cb4e7e143978d987 | 2026-12-28 19:26:52 |
| 增 | game/dist/tiles/rain_chain.png | -→160 | — → bd3bd71766af4d7d714521addd01ce4581b6ed2423da3c714435272247bafaa5 | 2026-12-28 19:26:52 |
| 增 | game/dist/tiles/rain_floor_a.png | -→86 | — → 2948f1d8e47b566fb89adb1ffd1dbb219702b133c4547dba911e9b22740b3a15 | 2026-12-28 19:26:52 |
| 增 | game/dist/tiles/rain_floor_b.png | -→86 | — → b719e930c37d12ff0cfe22ef85b45a28eae28c667c0d900687d78c39e523415c | 2026-12-28 19:26:52 |
| 增 | game/dist/tiles/rain_floor_c.png | -→102 | — → c33fa69697bb94ce3608a21bb40666840a10f60768a396e1e96f8abffd321072 | 2026-12-28 19:26:52 |
| 增 | game/dist/tiles/rain_wall_front.png | -→159 | — → 0d59270ffe0e5e9b628919f000ef474df56129648696a53f8117f14bf48650a4 | 2026-12-28 19:26:52 |
| 增 | game/dist/tiles/rain_wall_top.png | -→145 | — → 6d247e9fd48e3d95b0d5ad5191f085d58fe52efb85f6bddd46185bcd10775519 | 2026-12-28 19:26:52 |
| 改 | game/src/game/renderer.ts | 32638→33101 | 3747bd650d1609ed68fd1036aac70409f23dc43436ca95248a1b2977f3b79821 → 4dd977a21df980408b84b2112329866860917ff49558c1543f3c8caedea878f4 | 2026-12-28 19:40:11 |

**归因（非本卡）**：这 24 个路径是并行工作造成的——19:40 起 `renderer.ts` 被 #85 的楼梯修复改动、随后 `game/dist` 被重建（bundle 哈希由 `index-CanHE5iL.js` 变成 `index-DYhpJ2Gj.js`）；`docs/design/*` 是另一条并行文档线的改动（19:53–19:56）。**本卡在此期间只写了 `%TEMP%\eota-87\` 下的文件**（复制品、harness、results、日志、快照），运行 `node harness.cjs` 也只读临时副本、把结果写回 `%TEMP%\eota-87\results.json` 与 `harness.log`，没有一条命令写 `game/`、`deploy/`、`deliverables/`、`assets/`、`docs/art/`、`docs/design/`，也没有跑 `npm run build` / `npm run verify`。所以「工作区快照哈希完全一致」这条**没有满足**，本报告不把它写成一致；上面给出完整的 before→after 文件数、字节数与哈希差异清单，供验收核对。
- 三个被测产物本身在 `before→after` 中未变（zip、site 与 single 的哈希同第 1 节），即本卡的测试没有改动它们。

## 7. 实测 / 推断 / 未验证（分开列）

**实测（本报告有运行数据支撑）**
- 1-1 末房 R4：zip / site / single 三产物，清房 + 3 次草稿后 `portalState=active`；站 (264,92) 时 `canInteractNow=false`，E、Enter、触控三条输入全都不推进（stageIndex 仍 1、currentRoomId 仍 R4；触控按钮 `display:none`、rect 0×0）；站 (216,140) 时 `canInteractNow=true`，三条全都进 1-2。
- 1-3 Boss 房：三产物在 (264,92) `canInteractNow=true`，E、Enter、触控三条全都进 SUPPLY；草稿确认后再按同一条 input 三条都到 2-1（`stageIndex=4`、`R0`）。
- zip / site 的楼梯 `drawImage` 参数：`[256,84,16,16]`、画布 320×180、变换矩阵 `[1,0,0,1,0,0]`。single 未记录到绘制参数（内联 data URL，src 过滤不命中）。

**推断 / 源码依据（没有在本卡中把根因当运行结果测）**
- 缺陷的代码层解释（背景，来自此前 #85 的报告与本卡读过的源码）：修复前（本卡 19:39 左右读到的版本）`game/src/game/renderer.ts:319-343` 画楼梯用 `game/src/game/content.ts:208` 的 `STAIRS`（=`flow.flow.stairs`，F1 旧常量 rectPx [256,84,16,16]，中心 (264,92)），而 `game/src/game/scene.ts:1271-1273` 的判定用 `portalSpecForStage(stageIndex).centerPx`（`dist(p, portal.centerPx) <= portal.interactionRadiusPx`；同文件 :800 的 `portal` 也取自 `portalSpecForStage`）。两者只在中心一致时才不冲突。此段是对源码的阅读，**不是**运行期直接观测到的根因；且 #85 在 19:40 之后已经改了 `renderer.ts`（见当前的 `game/src/game/renderer.ts:319-330`，已改为 `portalSpecForStage(scene.stageIndex).rectPx`，收工快照里它的哈希变了），本卡没有读取或验证修复后的版本。
- stage 6 / `boss_02` 的错位、2-1 之后的关卡行为、其它房型：**未验证**，本报告不写结论。
- 其它 84 条产物是否带同一缺陷：本卡只对三个指定产物（#56 的 zip、deploy/site，#75 的 single）的 1-1、1-3 做了实测，不外推。

**限制**
- 触控是 Chromium（无头 Edge）的 `touchscreen.tap` 触摸模拟 + `hasTouch/isMobile` 视口，**不是真机触摸屏**。
- 装备/选项等走 `window.__GAME__` 的 debug 接口（`enterStage`、`enterRoom`、`damageEnemy`、`teleportPlayer`、`stepFrames` 等），不是手动打怪通关；击杀与推进只验证到「输入→状态变化」这段。
- 测试在临时副本上进行，不覆盖线上部署或 CDN。
