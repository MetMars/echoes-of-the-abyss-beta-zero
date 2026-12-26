# #15 第一版实机验收执行清单（预备版，不含实测与通过结论）

- 归属任务：`#15 第一版实机验收：真实浏览器端到端（桌面与手机视口）`（`tsk_01MARVFTR5M4GZX1QJJVSW`），写范围 `docs/qa`，负责人「试炼」。
- 状态：**预备清单**。当前 `#14` 未交付，`#15` 仍 `pending` 且被阻塞；本文件只细化执行步骤与判定口径，**不启动实机流程、不预填程序加载值、不写任何通过或失败结论**。
- 执行前置（全部满足才开工）：`#10 → #12 → #14` 全部验收通过；`#14` 提交说明给出确切启动命令与构建产物路径；`#27`、`#28` 第二轮独立复核的必修项（若有）已并入本清单。
- 只读纪律：只写 `docs/qa/`（本清单、`docs/qa/e2e-v1-report.md`、`docs/qa/e2e-v1-shots/`、执行时新建的 `docs/qa/e2e-v1-probe.mjs`）；不改 `game/`、`assets/`、`docs/design/`。不在 `#15` 内执行 `npm run build`（会写 `game/dist`），直接运行 `#14` 交付的构建产物。
- 空白记录表：`docs/qa/e2e-v1-record-template.md`（保持不变，实机时另写 `docs/qa/e2e-v1-report.md`）。
- 事实来源：`docs/design/tuning-playtest-criteria-v1.md`（#17 已验收，12 条判据）、`#20 Thread seq=11`（#20 已验收，D-01～D-06 裁定）、`#15 Thread seq=1–7`（主理人历次口径）、`docs/design/flow-ui-f1.json`（4 个参考视口与触控档位）、`docs/design/content-f1.json`（商店与精英模板）、`#10` 提交说明（未覆盖与限制）。

## 0. 环境、命令与记录字段

### 0.1 已核实的本机工具（2026-12-26 19:06 只读探测）

| 工具 | 实测路径/版本 | 用途 |
| --- | --- | --- |
| Node.js | `v24.22.3` | 驱动 Playwright 探针脚本 |
| playwright-core | `game/node_modules/playwright-core`，`1.66.1` | 从 `docs/qa/e2e-v1-probe.mjs` 按绝对路径加载，驱动本机 Edge |
| Microsoft Edge | `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe` | 真实浏览器（`executablePath` 显式指定） |
| ffmpeg | `C:\Users\29221\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.0.2-full_build\bin\ffmpeg.exe` | 60 fps 无丢帧录屏与逐帧拆帧 |
| PowerShell | `7.6.11` | 命令执行与退出码记录 |

### 0.2 启动与复跑命令（`#14` 交付后按提交说明替换 `<START_CMD>` 与 `<URL>`）

1. 启动构建产物：在 `#14` Thread 抄录启动命令原样执行，例如 `<START_CMD>`（**不猜、不自行 `npm run build`**）；记录命令全文、工作目录、端口与启动日志路径 `docs/qa/e2e-v1-shots/server.log`。
2. 就绪探测：`Invoke-WebRequest -Uri <URL> -UseBasicParsing | Select-Object StatusCode`；记录 `STATUS=` 与退出码。
3. 端到端探针（执行时写到 `docs/qa/e2e-v1-probe.mjs`，只读浏览器，不写 `game/`）：
   ```powershell
   node docs/qa/e2e-v1-probe.mjs --mode e2e --viewport 1280x720 --out docs/qa/e2e-v1-shots/desktop
   echo "EXIT=$LASTEXITCODE"
   ```
   ```powershell
   node docs/qa/e2e-v1-probe.mjs --mode e2e --viewport 390x844 --out docs/qa/e2e-v1-shots/phone
   echo "EXIT=$LASTEXITCODE"
   ```
   四个参考视口布局核对（触控档位与重叠/越界）：
   ```powershell
   node docs/qa/e2e-v1-probe.mjs --mode layout --viewport 568x320,844x390,1100x600,1280x720 --out docs/qa/e2e-v1-shots/layout
   echo "EXIT=$LASTEXITCODE"
   ```
   探针模板要点：`import { createRequire } from 'node:module'; const require = createRequire(import.meta.url); const { chromium } = require('../game/node_modules/playwright-core');`；`chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: false })`（真实浏览器窗口）；每个视口独立上下文，注册 `page.on('pageerror')` 与 `page.on('console', m => m.type()==='error')` 收集到 `docs/qa/e2e-v1-shots/<viewport>/console.json`；截图 `page.screenshot({ path })` 使用物理像素坐标；读取 `window.__GAME__?.getState()` 与 `window.__GAME__?.debug`。
4. 12 键无头判据测量（10 项 `auto_headless`，在同一个 `page.evaluate` 同步函数内 `stepFrames(1)` + `getState()`，禁止拆成异步调用）：
   ```powershell
   node docs/qa/e2e-v1-probe.mjs --mode criteria --keys 1,2,3,4,5,6,7,8,9,10 --out docs/qa/e2e-v1-shots/criteria
   echo "EXIT=$LASTEXITCODE"
   ```
5. 60 fps 人工观察录屏（§3.11、§3.12）：使 Edge 游戏窗口置于前台且不被遮挡，用 ffmpeg gdigrab 录窗口区域：
   ```powershell
   & "C:\Users\29221\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.0.2-full_build\bin\ffmpeg.exe" -y -f gdigrab -framerate 60 -offset_x <X> -offset_y <Y> -video_size <W>x<H> -i desktop -c:v libx264 -preset ultrafast -pix_fmt yuv420p -r 60 docs/qa/e2e-v1-shots/manual/walk_60fps.mp4
   echo "EXIT=$LASTEXITCODE"
   ```
   帧率核验与逐帧拆帧：
   ```powershell
   ffprobe -v error -select_streams v:0 -show_entries stream=avg_frame_rate,nb_frames -of default=noprint_wrappers=1 docs/qa/e2e-v1-shots/manual/walk_60fps.mp4
   ffmpeg -y -i docs/qa/e2e-v1-shots/manual/walk_60fps.mp4 -fps_mode passthrough docs/qa/e2e-v1-shots/manual/walk_frames/%04d.png
   echo "EXIT=$LASTEXITCODE"
   ```
   录屏达不到真实 60 fps 或无丢帧时改逐帧截图＋时间戳差值，不得用 25 fps 的 Playwright 自带录屏顶替。

### 0.3 每一步必记字段（缺一不可，缺项写「未验证」不写「通过」）

| 字段 | 口径 |
| --- | --- |
| 步骤编号 | `D1–D10`（桌面 1280×720）、`M1–M9`（手机 390×844）、`L1–L4`（4 参考视口）、`C1–C12`（12 判据）、`R1–R6`（D-01～D-06 裁定核对） |
| 视口与档位 | 宽×高 CSS px；触控档位 `compact` / `standard` / `wide`（见 `flow-ui-f1.json → ui.touch.tiers`） |
| 输入方式 | `keyboard` / `mouse` / `touch` / `debug.*`；具体按键或按钮 id 与坐标 |
| 实际现象 | 客观描述画面、按钮状态、控制台；**不写主观评价** |
| 实测数值 | 血量、房间数、击杀数、金币、印记、帧数、判据实测值与单位、程序加载参数值、样本量 |
| 截图或日志路径 | `docs/qa/e2e-v1-shots/...` 下真实存在的文件路径；无截图该步结论只能是「未验证」 |
| 退出码 | 每条命令的 `EXIT=`（或 `STATUS=`），取自实际终端输出，不凭推断 |
| 结论 | `通过` / `阻塞级缺陷` / `非阻塞级缺陷` / `未验证` / `需调值` / `需改设计`，附判据条目编号 |

## 1. 端到端逐步骤执行表（真实浏览器，桌面与手机各跑完整一局）

必测视口：桌面 **1280×720**（规格参考视口之一，`wide`/2×）、手机 **390×844**（实机竖屏触控，对应 `compact`/1×）；另加规格 4 个参考视口 **568×320**（compact/1×）、**844×390**（standard/1×）、**1100×600**（wide/2×）、**1280×720**（wide/2×）做布局与触控档位核对。桌面与手机两局各自必须覆盖：标题→武器 4 选 1→至少 2 个房间→击败敌人→拾取→祝福三选一→死亡或胜利结算，并额外覆盖祭坛、暂停、设置、商店（若走到）。

| 步骤 | 确切操作 | 记录要点与证据 |
| --- | --- | --- |
| D1 / M1 | 打开 `<URL>`，加载标题页；核对 canvas 为 320×180、无白屏、无 pageerror/console.error | 标题截图、4 个按钮位置、控制台日志、STATUS/EXIT |
| D2 / M2 | 点击「开始」进入武器选择，依次核对 4 把武器 `longsword` / `shortbow` / `staff` / `dualblades` 的选项与描述；选 `longsword` 进入起点房 | 武器选择截图、选中武器、血量/房间数/击杀数初始读数 |
| D3 / M3 | 起点房移动/交互进入第 1 间战斗房；记录关门预警 0.6 s、关门刷波、清波延迟 1.2 s；桌面用键盘（WASD/J/空格/Esc），手机用触控摇杆＋攻击/闪避/暂停/交互按钮 | 战斗房截图、按钮可点且无遮挡、触控按钮与 HUD 无重叠、房间数、血量 |
| D4 / M4 | 击败敌人、拾取金币/心；顺带在截图里核对精英比普通怪大且边缘无糊边、投射物朝向与飞行方向一致（看不出记「未验证」并写明） | 击杀截图、击杀数、血量、金币、掉落拾取前后对比 |
| D5 / M5 | 触发祝福三选一（升级走 common 池，精英/开箱/Boss 走 rare 池）；核对 3 张同池不混池、互斥组 `element_core` 二选一、刷新 1 次、防误触 0.25 s、放弃按钮与 X 键 | 三选一截图、卡牌 id、刷新前后卡片、按 X 或点放弃后金币 +10 与 pendingDrafts 出队 |
| D6 / M6 | 进入第 2 间战斗房（含精英房时核对 1 精英＋4 小怪，精英仅 `slime` / `skeleton_archer`）；手机端重点再核一次触控不遮挡关键信息 | 第 2 房截图、房间数、击杀数、血量、触控遮挡核对 |
| D7 / M7 | 走到死亡结算（HP=0 慢动作 0.8 s）或胜利结算（楼梯出现 1.0 s 后 active、印记 +20）；核对结算面板、重开回武器 4 选 1、保留 shards/metaRanks/records/settings | 结算截图、结算数值公式核对（层数×5＋精英×3＋Boss×10＋通关 20）、重开后截图 |
| D8 | 祭坛流程：死亡结算后开祭坛，按 `tuning-v0.1.json → deathAndRestart.metaUpgrades`（maxRank 3、三组 rankCosts 20/40/60、25/50/75、20/40/60、合计 390）逐档购买与满级拒购；随后执行「开祭坛→Esc→R」验证重开回 weapon_select（#10 已修，若 #14 交付时复现失败按**阻塞级**记，不因「已知缺陷」降级） | 每档扣费前后 shards 与等级截图、满级拒购截图、重开路径截图、EXIT |
| D9 | 暂停面板：核对「继续」「重新开始本局」「返回标题」；按 D-02 口径「返回标题」不结算印记、shards 不变，「重新开始本局」按公式结算（**有意设计，不记缺陷**） | 暂停截图、两种按钮前后 shards 读数 |
| D10 | 设置面板：标题与暂停两个入口各进一次；核对 4 个开关（音乐/音效/屏幕震动/辅助瞄准）、改完即写 localStorage、重开与重启浏览器后保留；标题入口 `returnTo='title'` 返回落回 title 且按钮显示「返回标题」（D-04 口径） | 设置截图、localStorage 内容、重启后复核截图 |
| L1–L4 | 4 个参考视口逐个跑布局核对（`--mode layout`）：9 屏 66 元素落在 320×180、位置与 `flow-ui-f1.json` 一致无重叠；触控按钮 CSS px 整数倍、三档位间距 ≥8 CSS px、clamp 在视口内、无越界；极矮窗口回退不抛异常 | 每视口截图、`overlaps`/`outOfBounds` 数值、EXIT |

手机 390×844 与桌面 1280×720 两局均为**独立完整流程**；任一局不能走完标题→结算，记阻塞级缺陷并写明中断步骤与复现步骤，不以另一局通过抵消。

## 2. 12 条实机调校判据执行表（来源：`docs/design/tuning-playtest-criteria-v1.md`）

总口径：先读 `getState().patternParams` 的程序加载值 P_cfg（与实测值分列）；每步记录「实测值＋单位＋样本量＋试次作废次数＋程序加载值＋判定档位＋依据条目编号」；三档互斥且穷尽——**通过**（指标落 `passBand` 且满足 `verdictPass` 全部附带条件）、**需调值**（未通过、无 `verdictRedesign` 结构性失效，且在 `tuneRange` 内调该键可达成通过）、**需改设计**（触发 `verdictRedesign` 任一条件，调单键无法解决）。`tuneRange ⊆ basisRange`，严禁把调值建议写到允许区间外。

### 2.1 自动判定 10 项（`auto_headless`）

共同执行法：在 `page.evaluate` 单个同步回调内完成 `restart(); clearEnemies(); stepFrames(45)` 与逐 tick 采样，`stepFrames(1)` 与 `getState()` 不拆成异步调用；键盘事件用 `window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyJ'}))` 与 `keyup`；**不采信 `game/scripts/verify.mjs` 的 PASS 代替本表**（其期望取自测试侧 `GAP_PARAMS` 常量）。

| 判据 | 测什么（指标/单位） | 怎么测（确切动作） | 记录什么 | 三档结论怎么判 |
| --- | --- | --- | --- | --- |
| §3.1 `slimeLungeTriggerPx` | 临界触发中心距 `d_crit`（px） | 玩家固定开阔走廊 y=100，史莱姆在正左方距 d；每试次清场后 `stepFrames(45)`，`teleportPlayer` 后 `stepFrames(1)` 读敌人 `state==='windup'`；在 [36,60] px 二分至区间宽 ≤0.125 px；抽查 d=47.95 触发、d=48.05 不触发及隔墙不触发 | `d_crit`、最大未触发/最小触发距离、前摇 tick 数与期间位移、隔墙抽查结果、样本/作废次数、`P_cfg` | 通过：`[47.5,48.5]` px 且前摇 24±1 tick、位移 <0.01 px、隔墙不触发；需调值：落 `[40,56]` px 内或调回 `[47.5,48.5]` 可解；需改设计：调 `[40,56]` 端点仍无反应窗口/无威慑、无位移必中或直行必躲、隔墙触发 |
| §3.2 `batSineAmplitudePx` | 追击段横向偏移半峰峰值振幅 `A_meas`（px） | 玩家 (132,100) 静止，蝙蝠 spawn (248,100)，同步逐 tick 采 `(x,y,state)` 至首次 `windup`，只取 `chase` 段；`lat_i=e.y−p.y` 做最小二乘直线去趋势，`A_meas=(max−min)/2` | `A_meas`、chase 有效 tick 数（要求 ≥40）、与 §3.3 组合单步合成位移、样本/作废次数、`P_cfg` | 通过：`[10.5,13.5]` px 且有效长度 ≥40 tick；需调值：落 `[8,14]` px 内或调回可解且无卡墙/合成超速；需改设计：超出 `[8,14]`、任意取值都追不上静止玩家（>4 s）、门洞卡墙 ≥2 s、与 §3.3 组合单步 ≥6 px |
| §3.3 `batSineFreqHz` | 去趋势横向偏移过零中位间隔推算频率 `f_meas`（Hz） | 复用 §3.2 同一组 chase 采样；`d_i` 去趋势后线性插值求过零 tick `t_cross=i+d_i/(d_i−d_{i+1})`，中位半周期 `median_gap_ticks`，`f_meas=1/(2×median_gap_ticks×dt)`，dt=1/60 | `f_meas`、过零点数（≥4）、中位间隔样本数（≥3）、间隔标准差/中位数、合成单步位移、`P_cfg` | 通过：`[2.6,3.4]` Hz 且过零 ≥4、合成单步 <6 px；需调值：落 `[2.2,3.8]` Hz 内且无周期失稳；需改设计：`[2.2,3.8]` 两端过零间隔仍不稳（std/median>0.4）、须压到 <2 Hz 才可读、合法组合下单步仍 ≥6 px |
| §3.4 `meleeWindupSec` | 按下沿到首次近战伤害落地延迟 `t_delay=d_ticks×dt`（s） | `KeyD` 1 tick 设朝右，玩家正前方 30 px 生成满血史莱姆，`stepFrames(1)` 记 `hp0`；同步块内 `KeyJ` keydown → `stepFrames(1)` → `keyup`，读 `enemy.hp` 与 `player.attackWindupTimer`，未掉血则续步至掉血或 10 tick；重启重复 5 次取 `max(d_ticks)` | 5 次各自 `d_ticks`、`attackWindupTimer`、`stats.hitsLanded` 增量、`P_cfg` | 通过：5 次 `d_ticks` 全 0 且 `attackWindupTimer ≤1e-9`；需调值：`d_ticks=0` 但计时器 >1e-9（调回 0）；需改设计：任一 `d_ticks ≥1`（违背按下即判定，输入/冷却链路问题） |
| §3.5 `meleeSlashEffectSec` | 挥砍标称时长 `L_dur`（s）及 `activeSlashes`/`attackTimer` 三段切分 | 清场、冷却归零，`KeyJ`+`stepFrames(1)` 记 k=0，连续采 12 tick 的 `player.attackAnimDuration`、`attackTimer`、`activeSlashes`；按 `elapsedRatio=1−attackTimer/L_dur` 统计 N1(<0.25)、N2([0.25,0.5))、N3(≥0.5) | `L_dur`、`N_slash`、`N1/N2/N3`、`attackTimer` 归零 k、样本数、`P_cfg` | 通过：`L_dur=0.12±1e-6`、`N_slash∈[6,8]`、N1/N2∈[1,2]、N3∈[3,5] 且 N3>N1、k=7 或 8 归零；需调值：`L_dur∈[0.10,0.14]` 或 `N_slash=5/9` 可回调；需改设计：落 `[0.10,0.14]` 外、两端仍 N1=0 或 N2=0、时长超过武器 intervalSec 吞刀光、不衰减残留 |
| §3.6 `knockbackDurationSec` | 有效击退持续时长 `T_eff`（s） | 同场景双跑差分：对照组玩家 (140,100) 朝右、史莱姆 (180,100)，不攻击逐 tick 记 30 tick 得 `x_ctrl[k]`；实验组同布置第 0 tick 单发 `KeyJ`，记 15 tick `x_hit[k]`；`D(k)=(x_hit[k]−x_hit[0])−(x_ctrl[k]−x_ctrl[0])`，`ΔD(k)=D(k)−D(k−1)`，`k_last=max{k: ΔD(k)>0.12 px}`，`T_eff=k_last×dt` | `T_eff`、`D_max=max D(k)`、差分曲线单调性、样本/作废次数、`P_cfg` | 通过：`T_eff∈[0.10,0.15]` s 且 `P_cfg=0.12±1e-6` 且 `D_max∈[3.0,6.6]` px；需调值：`T_eff∈[0.08,0.20]` s 或曲线单调仅 `D_max` 略超；需改设计：超出 `[0.08,0.20]`、D 为负/非单调衰减、改小后出现除零或恒速冲刺 |
| §3.7 `meleeComboResetSec` | 断招临界间隔 `T_reset_est=(k_c+0.5)×dt`（s） | 清场空挥（不依赖敌人存活）；`stepFrames(50)` 后连挥 2 刀（每刀间隔 26 tick ≥0.42 s 冷却）使 `comboIndex=2`；对每个 k 独立从「连挥 2 刀」起空等 k tick 再挥一刀，读 `player.lastComboMult`（1.3 未重置 / 1.0 已重置）；在 k∈[45,75] 二分首个 1.0 的 `k_c` | `k_c`、`T_reset_est`、`k_c×dt` 一侧 1.3 与超过后 1.0 的边界读数、过渡次数、`P_cfg` | 通过：`[0.9667,1.0333]` s 且边界一侧 1.3/超过 1.0、过渡仅一次；需调值：`[0.8,1.2]` s 内且下界仍 >0.42 s 可回调；需改设计：`≤0.45` s、偏离 `[0.8,1.2]` 超 0.1 s、两端仍异常重置/不重置、长剑与双刃连招断裂不公平 |
| §3.8 `projectileRadiusPx` | 反推投射物半径 `r_proj_est=D_hit_est−5`（px；5 px 为玩家碰撞半径） | 玩家 (80,100)、骸骨射手 (200,100)，步进至其射出朝玩家的水平箭矢，记 id、`pr`、`v`、单位方向 `u` 与法向 `n`；`teleportPlayer` 至 `pr+14u+d·n`，静止 10 tick，读 `hp<100` 或 `recentPlayerHitEvents` 新增判命中；d∈[5.0,11.0] px 步长 0.25 做 25 次独立试次；箭撞墙/超射程提前消失的 d 作废换更空旷 y 重做；`D_hit_est=(d_hit_max+d_miss_min)/2` | `d_hit_max`、`d_miss_min`、`D_hit_est`、`r_proj_est`、单调分界是否成立、作废试次清单、`P_cfg` | 通过：`r_proj_est∈[2.75,3.25]` px（D_hit_est∈[7.75,8.25]）、严格单调分界、`P_cfg=3`；需调值：落 `[2.0,4.0]` px 内可回调恢复单调；需改设计：分界非单调、0°/90° 半径差 >1 px、调 `[2,4]` 两端仍系统偏离 >0.5 px（第二份写死半径）、宽扇形弹需按弹种拆半径 |
| §3.9 `swordWaveSpeedPx` | 剑气飞行速度 `v_wave`（px/s）及单步位移、步数、射程 | 先单列 `P_cfg=getState().patternParams.swordWaveSpeedPx`（若仍为 360，直接记「#12 未接入 330」，按需调值处理）；`grantBlessing('r_sword_wave',1)`，玩家 x=60,y=100，`KeyD` 1 tick 朝右，`KeyJ` 单击后同步逐 tick 采 `ownerType==='sword_wave'` 投射物 `(x,y,vx,vy)` 至消失（≤40 tick）；`v_wave=median(hypot(vx,vy))`、`s_step=median(d_k)`、`max_step`、`N_step`、`D_est=N_step×s_step` | `P_cfg`、`v_wave`、`s_step`、`max_step`、`N_step`、`D_est`、是否撞内墙提前消失、样本/作废次数 | 通过：`v_wave∈[324,336]` px/s、`s_step∈[5.40,5.60]` px、`max_step<6` px、`N_step∈[19,21]`、`D_est∈[104,116]` px、无提前撞墙；需调值：`v_wave∈[262,359]` px/s 或 `P_cfg=360` 未接入（下调至 330）；需改设计：合法区间内仍被门框截短至 <60 px、须 ≥360 才够用、剑气非匀速直线 |
| §3.10 `heroIdleFrameSec` | 主角静止时 24×24 局部画布像素哈希换帧间隔中位数 `T_idle`（s） | `clearEnemies()`，玩家 (160,100) 周围 24×24 无其它动态实体，松键不攻击、`hurtInvulnTimer===0`；主 canvas 320×180 上用离屏 2d canvas `drawImage(main,round(p.x)−12,round(p.y)−12,24,24,0,0,24,24)` 取 `getImageData(0,0,24,24).data` 拼 FNV-1a 哈希；每 `stepFrames(1)` 采一次共 150 tick，剔除前 2 tick，统计相邻哈希变化间隔中位数/最小/最大 | `T_idle`、有效换帧次数（≥4）、≥90% 间隔落 [29,31] tick、`P_cfg`、素材 `hero_idle_0/1` 像素差异核对 | 通过：`T_idle∈[29/60,31/60]` s（29–31 tick）＋有效 ≥4 次＋≥90% 在 [29,31]＋`P_cfg=0.5±1e-6`；需调值：`[0.45,0.60]` s 内可回调；需改设计：150 tick 零换帧、间隔在 2–5 与 60 tick 间乱跳、须拉到 `[0.45,0.60]` 外才看得出呼吸 |

### 2.2 必须人工试玩 2 项（`manual_playtest`）

不能自动判定的原因与人工观察口径严格按 `docs/design/tuning-playtest-criteria-v1.md` §4.1，不把自动哈希或主观手感描述当结论。

| 判据 | 测什么／为什么人工 | 怎么测（人工＋辅助读数） | 记录什么 | 三档结论怎么判 |
| --- | --- | --- | --- | --- |
| §3.11 `heroWalkFrameSec` | 主角行走四姿态切换平均帧间隔 `T_walk`（s）。原因：`getState()` 不返回绘制精灵帧号，且每 tick 位移约 1.75 px，局部像素哈希每次都变，无法区分「位移变化」与「换帧变化」 | 真实浏览器桌面端，关闭遮挡主角的触控按钮或保证主角居中；在长直走廊按住 `KeyD` 连续行走 ≥3 s（到头转向时跳过转向那 1 帧间隔）；用 0.2 节的 ffmpeg gdigrab 录真实 60 fps 无丢帧视频并拆帧；逐帧按四姿态顺序「左腿前跨→双腿分开→右腿前跨→双腿并拢」识别每次切换的视频帧序号，取 ≥10 个连续间隔 `n_i`，`T_walk=mean(n_i)/60`；同步读 `P_cfg=getState().patternParams.heroWalkFrameSec` | 录屏路径、拆帧目录、帧率核验输出、每个 `n_i` 与 `N_avg`、`T_walk`、7/8 帧占比、四姿态顺序是否正确、有无原地滑步/跨步脱节、`P_cfg` | 通过：`T_walk∈[0.115,0.125]` s（N_avg∈[6.9,7.5]）、≥80% `n_i∈{7,8}`、无 3–4 帧或 ≥12 帧异常、`P_cfg=0.12±1e-6`；需调值：`[0.10,0.13]` s 内可回调且四帧顺序不乱；需改设计：区间外、四帧顺序跳变/合并、停步后仍循环或卡帧 >0.13 s、步伐与移速明显脱节 |
| §3.12 `enemyFrameSec` | 敌人两姿态互换间隔中位数 `T_enemy`（s）。原因：`animTime` 持续累加，前摇每 4 tick 白闪、史莱姆前摇还压扁高度，快照无帧索引，自动哈希会被污染 | 测试房只留一只目标敌人（优先蝙蝠看扇翅起落，其次史莱姆上下 1 px），玩家保持距离风筝、**不攻击**（避免受击白闪；若被摸到闪白，剔除闪白前后各 0.2 s）；录 ≥5 s 60 fps 无丢帧视频并拆帧；只取连续 ≥1.5 s 无闪白的普通移动/追击片段，数两姿态互换间隔 `n_i`，取 ≥5 个有效间隔中位数 `T_enemy=med_frames/60`；严格排除 4 tick windup 白闪与史莱姆压扁前摇；同步读 `P_cfg=getState().patternParams.enemyFrameSec` | 录屏路径、拆帧目录、帧率核验、有效片段起止帧、每个 `n_i` 与中位数、`T_enemy`、[17,19] 帧占比、剔除的闪白段、`P_cfg` | 通过：`T_enemy∈[17/60,19/60]` s（17–19 帧）、≥80% `n_i∈[17,19]`、`P_cfg=0.3±1e-6`；需调值：中位约 15–16 或 20–21 帧且落 `[0.25,0.35]` s 可回调；需改设计：落 `[0.25,0.35]` 外、非闪白段大量 4 帧间隔、>1 s 卡死同姿态而移动正常、大小怪共用参数无法兼顾 |

### 2.3 测判据时的附带人工观察（不阻塞自动结论）

§3.1 顺带记普通房被史莱姆扑击命中次数与剩余血量；§3.2 顺带记站桩是否被 100% 咬中；§3.3 抽看 1 s 追击是否约 3 次完整左右往复；§3.4 观察按住攻击时手感是否同步（若「按了没反应」记是否处于冲刺或冷却）；§3.5 逐帧看举剑/横斩/收势三姿态顺序与收势时长；D3/D4 截图核对精英放大无糊边、投射物朝向与飞行方向一致（看不出记「未验证」）。

## 3. D-01～D-06 六条规格裁定逐条核对方法

来源：`#20 Thread seq=11` 裁定，第一版一律以 `flow-ui-f1.json` 与 `content-f1.json` 为准。以下六项**均按裁定断言，不因规格文字尚未补齐判阻断**（规格文字修订在 `#25`，排在 `#15` 之后）；与裁定一致的实测现象是「有意设计」，不得记为缺陷。

| 裁定 | 核对方法（确切操作与期望） | 不应误判为缺陷的现象 |
| --- | --- | --- |
| D-01 三选一「放弃换 10 金」保留 | D5/M5 在祝福三选一界面核对存在「放弃 (+10金)」按钮（`draft_decline_btn`）与 X 键；记录放弃前金币 G0、按 X 或点按钮后金币 G1=G0+10、`pendingDrafts` 出队继续（下一条或恢复游戏）、免费刷新次数不返还、不可撤销 | 界面比 core 操作表多一个放弃按钮、金币多 +10（裁定保留，`rewardGoldIsSuggested=true` 已视为定值，#12 不得改） |
| D-02 暂停「返回标题」不结算印记 | D9 先在暂停界面读 shards S0 与本局层数/击杀/精英/Boss 状态；点「返回标题」后核对 shards S1=S0、本局印记未入账、落回 title；另开一局点「重新开始本局」，核对其按公式 `层数×5＋精英×3＋Boss×10＋(通关?20:0)` 结算 | 「返回标题」与「重新开始本局」结算行为不同（有意设计，不记缺陷） |
| D-03 设置 4 个开关 | D10 核对设置面板恰有 4 个开关：音乐开/关、音效开/关、屏幕震动开/关（默认开）、辅助瞄准开/关（默认开）；逐项切换后立即读 localStorage，重开本局与重启浏览器再读同一值 | 无 0–100% 音量滑条、无手机/纯键盘两个独立辅助瞄准开关（首版按 flow，列为后续增强） |
| D-04 标题「设置」入口 | D10 在标题页点「设置」（热键 S 一并核对）：核对打开 `pause_settings` 覆盖层且 `returnTo='title'`、返回按钮显示「返回标题」；点返回后落回 title、不进入 pause 状态；再从暂停进设置，核对返回按钮显示「返回暂停」并落回 pause | `flow-ui-f1.json` 里 `title_settings_btn.action` 仍写 `open_settings` 字面量（文字修订在 #25，不判阻断）；按 `returnTo` 分流是裁定行为 |
| D-05 商店 UI 程序占位、数值按 `content-f1.json → shopItems` | 走到商店房时核对数值：回血药剂 25 金回 40 HP（满血显示「生命已满」且不可买，HP/金币不变）、武器箱 40 金（掉出非当前手持武器、可交互交换、旧武器原地可换回）、生命护符 50 金（+15 最大生命并立即回 15 HP）、每件限购 1 次、售罄显示「已售罄」、不支持刷新；界面布局按占位记录不判缺规格 | 商店界面无 `flow-ui-f1.json` 元素与 rect 定义、自绘占位布局（裁定不阻断） |
| D-06 精英种类固定两模板 | 进入精英房时核对组成恒为 1 精英＋4 小怪，精英 `enemyId` 属 `content-f1.json` 的 `elite_01` / `elite_02`（`slime` / `skeleton_archer`）；记录精英种类、放大倍率 1.25、边缘清晰度 | F1 刷不出 `bat` 精英（裁定：首版不做运行时从普通敌人池重抽，不记缺陷） |

补充两口径（来自 `#15 Thread seq=4`）：① 若 `#14` 交付时「开祭坛→Esc→R 不进 weapon_select」仍复现，按实际行为实测并判**阻塞级**，不因「已知缺陷」降级（#10 验收时该链路已通过，#15 仍需实机复测）；② 精英 1.25 倍与投射物朝向以实机截图核对，看不出写「未验证」并说明原因，不重跑 `flow10` 门禁。

## 4. 判定门槛：阻断 / 可延后 / 已知限制

### 4.1 阻塞级（阻断 `#15`，必须逐条给复现步骤、期望、实际、截图或日志路径）

1. 流程阻断：无法从标题进入武器选择、无法进入至少 2 个房间、无法击败敌人或拾取、祝福三选一弹不出或选后卡死、无法进入死亡或胜利结算、重开无法回武器 4 选 1、祭坛重开（开祭坛→Esc→R）复现旧缺陷。
2. 双端不可用：桌面或手机任一视口不能走完完整流程；触控按钮点不到、被遮挡致关键操作无法完成、摇杆/攻击/闪避/交互任一按钮失效；4 个参考视口存在触控按钮重叠、越界或抛异常。
3. 白屏与运行时报错：pageerror、console.error、资源加载 404 导致画面或功能异常（含 PNG 缺失、素材错位或明显错图）。
4. `swordWaveSpeedPx` 程序加载值仍为 360（#12 未接入 330）、祭坛价格/等级与 `tuning-v0.1.json → deathAndRestart.metaUpgrades` 不一致、§3 判据触发「需改设计」且影响首版可玩或双端可用。
5. 截图缺失：关键步骤无截图却写「通过」（直接视为该步未验证，不允许结论通过）。

### 4.2 非阻塞级（记入报告，可延后到 `#16` 或后续卡，不阻断 `#15`）

1. 12 条判据中「需调值」且单键在 `tuneRange` 内回调即可（列实测值、建议方向与区间），或 `manual_playtest` 2 项因录屏条件不足暂记未验证并给出补测方案（若影响核心手感仍须在报告显式提示，由主理人裁定是否延后）。
2. 属 `#16` 素材补齐范围的视觉问题：10 个延后 PNG 对应的特效占位（剑气程序绘制、燃烧/霜印/爆炸/碎裂等未引用特效键）、商店自绘占位布局、已声明的程序占位 UI，只要不影响可玩与双端可用。
3. 10 项 `auto_headless` 的附带人工观察项出现轻微体验备注（如站桩 100% 被咬中、刀光三帧肉眼不明显），不推翻自动结论时只作观察备注。
4. 不影响流程的文案、排版微瑕（非 320×180 越界、非触控按钮重叠）。

### 4.3 已知限制（只记入报告，不判缺陷）

1. `projectileRadiusPx` 为纯程序占位（`provisional=true`），其通过带为推导值，实机后可能按精灵像素宽度重定。
2. `#17` 判据文档明示：所有推导区间未经真人试玩验证，且一次只判单键；多键联动改值须重跑已改联动项（尤其 §3.2×§3.3、§3.4×攻击间隔、§3.8×不同弹速）。
3. 触屏与键盘输入延迟差异、不同浏览器 rAF 调度差异不在无头判据范围，由双端端到端流程单独覆盖。
4. D-01～D-06 六条裁定对应的「与未修订规格文字不一致」现象（见 §3），以及暂停返回标题不结算印记、商店无界面规格、F1 无 bat 精英。
5. 性能帧率、长时间挂机稳定性、存档跨大版本迁移等未在 `#15` 卡面要求的维度，如实列入「本次未覆盖项」。

## 5. `#10` 提交说明的四项未覆盖与限制：影响首版体验的判断口径

| `#10` 声明 | 是否影响首版体验 | 实机判断口径与证据 |
| --- | --- | --- |
| 10 个延后素材未落盘（Boss 施法帧、剑气、燃烧、霜印、爆炸、碎裂特效；剑气走程序绘制占位，其余特效键不被引用） | 一般**不影响可玩性**，属 `#16` 素材补齐；若占位导致看不清攻击结果或画面错位则升级为阻塞/非阻塞视觉缺陷 | D4–D7/M4–M7 截图核对：① 剑气程序绘制能看出飞行方向、速度按 §3.9 测、击中敌人有可读反馈；② Boss 施法帧缺失时仍能读懂前摇并躲避；③ 未引用的特效键不应造成 404 或 `console.error`。只在「占位影响操作判断、白屏报错、素材明显错位」时记缺陷并归 `#16` 可延后项，不伪造图片、不因键未落盘记缺失 |
| 商店界面仍是程序占位，数值以 `content-f1.json → shopItems` 为准 | **不影响首版体验的可玩性**（D-05 已裁定程序占位、不判阻断），但数值必须准确 | 按 §3 D-05 行逐项断言三件商品数值、满血「生命已满」不可买、售罄「已售罄」、限购 1 次、无刷新；数值不符记阻塞级（影响经济与进度），仅布局朴素记已知限制 |
| 三选一放弃换 10 金币是建议值 | **不影响首版体验，且已定值**（D-01 裁定保留 10 金、`rewardGoldIsSuggested=true` 不再视为待调） | 按 §3 D-01 行核对按钮＋X 键、金币 +10、出队继续、不返还刷新、不可撤销；数值不符或无法放弃记缺陷，不得因「建议值」跳过核对，也不得把 10 金当未定义玩法 |
| 手感与数值尚未实机调校 | **正是 `#15` 的核心验证对象**，直接影响首版体验结论 | 必须跑完 §2 的 10 项 `auto_headless`＋2 项人工判据与 §1 桌面/手机两局完整流程；按 §2 三档逐条落「实测值＋档位＋依据编号」，按 §4.1/§4.2 分级。未跑即不得写「手感与数值通过」；若仅部分完成，报告如实写「未验证」并列补测清单 |

## 6. 收尾与交付格式（实机完成后适用）

1. 正式报告 `docs/qa/e2e-v1-report.md` 至少含：运行环境（浏览器与版本、所有视口尺寸、启动命令、产物路径、执行时间）、§1 逐步骤表（截图路径＋血量/房间数/击杀数）、§2 12 判据逐条表（实测值＋单位＋判定档位＋依据编号＋`P_cfg`＋样本量＋作废次数）、§3 D-01～D-06 核对结果、缺陷清单（阻塞级与非阻塞级分开，阻塞级逐条复现步骤）、本次未覆盖项、截图目录路径与截图总数。
2. 提交时在 `#15` Thread 附报告路径、截图目录路径、截图数量、实际浏览器与视口尺寸；**只读验收声明**：`game/` 与 `assets/` 文件哈希差异 0（提交前用基线快照核对）。
3. 本清单在 `#14` 交付前不填任何实测值或结论；若 `#27`、`#28` 结论先到，其必修项追加到 §1/§3 对应行后再开工。
