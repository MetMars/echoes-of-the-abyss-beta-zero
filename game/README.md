# Echoes of The Abyss — 双端像素风网页游戏基础工程

《Echoes of The Abyss》的肉鸽地牢网页游戏工程骨架，支持电脑浏览器键盘操作与手机浏览器触控（虚拟摇杆 + 动作按键）双端游玩。当前包含一个可直接运行、可战斗、可重开的地牢最小演示场景，用于验证像素渲染、固定时间步、碰撞与双端输入手感，并为后续接入正式玩法数值与像素美术素材预留清晰边界。

## 1. 环境要求

- Node.js >= 20（本机实测 v24.22.3，npm 11.19.1）
- 浏览器：桌面 Chrome / Edge / Safari 或手机移动浏览器；自动化验收脚本默认调用本机 Microsoft Edge（也可用环境变量 `EDGE_PATH` 或 `CHROME_PATH` 指定 Chrome/Edge 路径）

## 2. 安装、启动与构建（命令均可复现）

在 `game` 目录下执行：

```bash
cd game
npm install

# 开发模式启动（监听 0.0.0.0:5173，手机与电脑同一局域网时可用电脑局域网 IP 访问，例如 http://192.168.x.x:5173）
npm run dev
# 或 npm start（等价于 npm run dev）

# 类型检查 + 生产构建，产物输出到 game/dist/
npm run build

# 本地预览生产构建产物（监听 0.0.0.0:4173）
npm run preview
```

### 一键自动化实测验收

```bash
cd game
npm run verify
```

该命令会先执行 `npm run build`（含 `tsc --noEmit` 类型检查与 `vite build`），再启动临时 Vite 预览服务并用本机 Edge 无头浏览器实测：

- 像素渲染：逻辑分辨率 320×180（对齐 `docs/design/tuning-v0.1.json`）、`ctx.imageSmoothingEnabled === false`、CSS `image-rendering: pixelated`、整数倍缩放、画布像素颜色数非空校验、零运行报错；
- 固定时间步：`fixedDt = 1/60`，逻辑累计时间与 tick 步数一致；
- 键盘操作：方向移动、墙体碰撞不穿透、近战挥砍命中敌人、闪避冲刺、`R` 键重开；
- 手机触控：CDP 真实触摸事件拖动摇杆移动、多指并发（左手推摇杆同时右手按攻击）、触控闪避与重开按钮；
- 小屏布局：`375×667`（iPhone SE）、`320×568`（超小屏）、`844×390`（横屏手机）下摇杆、动作按钮、顶栏按钮两两不重叠且不越出屏幕。

退出码 `0` 表示全部通过（末尾输出 `VERIFY=PASS`），非 `0` 表示失败。实测报告与截图写入 `game/artifacts/`（`verify-report.json` 及对应 PNG）。

### 第一版交付（#14）：离线构建产物与启动命令

第一版交付物是不依赖开发服务器的静态产物，实机验收（#15）按下面两条命令启动：

```bash
cd game
npm run build      # 类型检查 + 生产构建，产物写入 game/dist/
npm run preview    # 静态服务 game/dist/，监听 0.0.0.0:4173
```

- 构建产物目录：`game/dist/`（`index.html` + `assets/*.js` + `assets/*.css` + `manifest.json` + 像素素材 PNG；逐项清单见 `game/DELIVERY-v1.md`）。`vite.config.ts` 的 `base: './'` 让产物不依赖开发服务器与绝对路径，任何静态文件服务都能直接打开。
- 访问地址：电脑 `http://127.0.0.1:4173/`；同一局域网的手机用 `http://<电脑局域网 IP>:4173/`（`npm run preview` 已带 `--host 0.0.0.0`）。
- 停止服务：在运行 `npm run preview` 的终端按 `Ctrl+C`；需要按进程树终止时用 `taskkill /T /F /PID <pid>`，4173 端口随之释放。
- 双端冒烟（第一版新增）：先 `npm run build`，再 `npm run smoke`——桌面 1280×720 键盘与手机 390×844 触摸各从标题玩到结算界面再回标题，全程记录运行时报错，手机端核对控件不重叠不越界；报告写入 `game/artifacts/dual-end-smoke.json`。

## 3. 操作键位与双端操作方案

| 动作 | 电脑键盘 | 手机 / 触控屏（也可鼠标拖动摇杆） |
| --- | --- | --- |
| 移动 | `W A S D` 或方向键（对角线已归一化，不会斜向加速） | 左下角虚拟摇杆（带 16% 死区与平滑行程） |
| 攻击（近战扇形挥砍） | `J` 或 `Z` | 右下角「攻击」大圆按钮 |
| 闪避（冲刺 + 残影 + 短暂无敌） | `Space`（空格）或 `K` / `Shift` | 右下角「闪避」按钮 |
| 交互（宝箱开箱 / 楼梯传送门） | `E` 或 `Enter` | 「交互」按钮（`#btn-interact`，已接入 #9 正式素材 `touch/btn_interact.png`；仅在宝箱可开或楼梯可交互时显示） |
| 暂停 / 返回上一级 | `Esc` 或 `P` | 左上角/右上角「暂停」控件或顶栏暂停按钮 |
| 祝福三选一选卡 / 免费刷新 / 放弃 | `1`/`2`/`3` 选卡、`R` 刷新、`X` 放弃（也可鼠标直接点卡与按钮） | 直接点击三张卡、「刷新」或「放弃」按钮 |
| 死亡/通关后再来一局 / 打开祭坛 | `R` 或 `Enter` 进武器选择、`A` 开祭坛（祭坛内 `Esc`/`A` 关闭）；死亡界面各按钮也可鼠标点击 | 直接点击结算界面按钮 |
| 开关触控控件 | 点击右上角「触控」按钮切换（自动 / 开 / 关） | 同左 |

触控控件默认在触屏设备（`pointer: coarse` / `maxTouchPoints > 0`）或窗口宽度 ≤ 900px 时自动显示，也可在 URL 加 `?touch=1` 强制开启、`?touch=0` 强制关闭，方便测试与验收。

## 4. 最小演示场景与手感设计

- **场景**：32×22 格（每格 16×16 像素）的地牢房间，四周石墙 + 8 组对称柱群、北侧出口门垫标记，镜头跟随玩家并限制在房间边界内。
- **主角**：蓝甲小骑士占位像素角色（4 朝向头盔面甲缝、披风、行走起伏与脚步尘土），演示用 6 颗心生命条；基础动作带完整反馈链：
  - 攻击：冷却 0.28s，扇形半径 28px、半角 62°，命中触发白色受击闪、击退、伤害数字 `1` / 击杀 `KO`、像素粒子、屏幕震动与 0.038s 顿帧（hit-stop）；贴身重叠时也有近战宽容判定。
  - 闪避：冲刺速度 280px/s、持续 0.16s（对齐设计表 `tuning-v0.1.json`）、冷却 0.5s（骨架演示值），带青色残影与起步粒子。
  - 受击与倒地：3 只紫色史莱姆占位敌人会在 96px 内缓慢追击，接触造成 1 点伤害（0.85s 无敌闪烁 + 红屏边缘闪烁 + 击退），生命归零进入 `DEFEATED` 倒地状态，按 `R` 或点「重开」立即重开并生成新局横幅提示。
  - 重开：重置玩家位置/生命、3 只敌人状态与血量、粒子与计时器，累计局数 `RUN N`。

## 5. 架构说明（游戏循环 / 状态机 / 输入 / 碰撞分离）

```
game/
├── index.html                # 页面入口与画布、触控 DOM 结构
├── package.json              # dev / build / preview / verify 脚本与依赖声明
├── package-lock.json         # 锁定的依赖版本（保证 npm install 可复现）
├── tsconfig.json             # TypeScript 严格模式配置
├── vite.config.ts            # Vite 构建与 0.0.0.0 局域网监听配置
├── README.md                 # 本说明文档
├── scripts/
│   ├── verify.mjs            # 构建产物的无头浏览器双端实测脚本
│   └── content6.mjs          # 任务 #6 内容数据专项检查（被 verify.mjs 调用）
└── src/
    ├── main.ts               # 启动装配、画布缩放策略、循环接线、window.__GAME__ 调试接口
    ├── config.ts             # 集中可调参数表（分辨率、固定步长、速度、冷却、键位映射）
    ├── style.css             # 全屏防滚动防缩放样式、像素渲染 CSS、触控布局与小屏媒体查询
    ├── core/
    │   ├── loop.ts           # FixedTimestepLoop：1/60s 固定步长累加器 + 最大补偿步数封顶 + 渲染 alpha 插值
    │   └── input.ts          # InputManager：键盘与触控统一为 InputFrame，动作按下沿锁存（防高刷屏丢键）
    ├── game/
    │   ├── world.ts          # DungeonWorld：按房间模板 grid 与关门状态生成瓦片碰撞 + AABB 分轴解算
    │   ├── content.ts        # F1 内容数据接入层（只读 import content-f1.json 与 flow-ui-f1.json）
    │   ├── blessings.ts      # 祝福池抽取、星级互斥与属性/状态效果纯函数
    │   ├── scene.ts          # GameScene：playing/dead/victory、房间流程状态机（idle/warning/combat/cleared）、波次、Boss、祝福
    │   └── renderer.ts       # PixelRenderer：320×180 纯整数坐标像素绘制 + 3×5 像素字体（零外部素材依赖）
    └── ui/
        └── touchControls.ts  # TouchControls：Pointer Events 多指跟踪、虚拟摇杆死区与归一化、按钮按压反馈
```

### 关键设计点

1. **像素清晰不糊**：内部画布固定 `320×180`（与设计表 `tuning-v0.1.json` 一致），绘制前每帧强制 `imageSmoothingEnabled = false`，所有精灵/图块/刀光均以整数像素矩形绘制（避免旋转或半透明双线性插值糊边），字体为手绘 3×5 像素点阵字体。画布 CSS 采用 `image-rendering: pixelated`；视口够大时取**最大整数倍缩放**（如 1280×800 下整数 4 倍放大为 1280×720），小屏放不下 1 倍原尺寸时才等比缩小适配。
2. **固定时间步主循环**：逻辑更新固定 `dt = 1/60s`，120Hz 屏幕下每 2 次渲染更新 1 次逻辑，60Hz 下每帧 1 步，手感一致；单帧最大累计 0.1s、最多补偿 5 步，切后台回来不会「死亡螺旋」。渲染用 `alpha` 插值前后位置再取整，兼顾流畅与像素对齐。
3. **统一输入抽象层**：键盘与触控都只产出 `InputFrame { moveX, moveY, attackPressed, attackHeld, dashPressed, restartPressed, interactPressed, source }`。攻击/闪避/重开/交互采用**按下沿锁存（latch）**，即使点按在两帧之间快速松开或一帧内多次渲染，动作也恰好被消费一次，不会丢键或连发。
4. **碰撞与状态机**：`world.ts` 只做几何与瓦片碰撞（分 X、Y 两轴独立推进，撞墙可沿墙滑动；关门门洞按实心墙处理）；`scene.ts` 管理 `playing` / `dead` / `victory` 与单房间 `idle` / `warning` / `combat` / `cleared` 状态转换、`restart()` 全量重置与计时器。

## 6. 后续接入点（给后续任务）

- **美术素材（任务 #3）**：`assets/pixel/` 的 PNG 就绪后，在 `src/game/renderer.ts` 中用 `Image` / 精灵表 `drawImage` 替换 `drawWorld` / `drawPlayer` / `drawDummies` 里的占位像素矩形即可；继续保留 `imageSmoothingEnabled = false` 与整数坐标。基准格当前为 16×16（`src/config.ts` 的 `tileSize`），若美术规范定为 16 或 32 可在此调整。
- **玩法数值（任务 #1）**：移速、生命、攻击冷却/范围、冲刺参数、敌人数量与血量全部集中在 `src/config.ts` 的 `GAME_CONFIG`，改数值不需要动逻辑代码。
- **联机/关卡/房间扩展**：`GameScene.restart()` 即新一局入口，`DungeonWorld` 构造器可替换为程序化房间生成器，`window.__GAME__.getState()` 提供只读状态快照供自动化测试使用。

## 7. 已知边界与未覆盖项

- 本任务只交付**基础工程骨架与最小演示场景**，尚未实现肉鸽多房间地牢生成、随机掉落/三选一成长、楼层推进等完整玩法循环（属于后续玩法任务）。骨架为验证手感保留了简化的生命/伤害数值（如 6 颗心生命条、接触扣 1 心、攻击冷却 0.28s、摇杆固定底部左下角）；设计文档 `tuning-v0.1.json` 中的正式数值（100 HP、受击间隔、浮动摇杆与按钮比例坐标、连招倍率等）已在对齐注释中标明，可在下一玩法实现任务中按表替换。
- 角色、敌人、Boss、精英、投射物、祝福图标、交互按钮与经验珠已接入 `assets/pixel` 的正式 PNG 素材（#9 验收：manifest 70 项、palette 27 色、canvas 320×180；图块基准 16×16 与 `tuning-v0.1.json` / 素材规范一致），本版无素材占位；本版运行时引用 44 个素材键（`npm run smoke` 实测加载 44/44、失败 0）。尚未落盘的是 #9 声明的可延后 6 项 / 10 个 PNG（剑气波 24×24、爆炸特效 48×48 等，见 §9.3），本版不渲染、程序跳过并登记在缺口清单。
- `npm run verify` 使用桌面 Edge 的触摸模拟（CDP touch events）验证触控逻辑与小屏布局；尚未在真实手机硬件浏览器上做长时间实机手感测试。
- 若使用 `npm install` 时 npm 11 提示 `esbuild` postinstall 未在 allowScripts 中执行：Windows 下 esbuild 直接依赖平台二进制包 `@esbuild/win32-x64`，本机已实测无需 postinstall 即可正常构建与运行；若换到未预装二进制的环境，按 npm 提示允许 `esbuild` 构建脚本即可。

## 8. 战斗与敌人系统（任务 #5：F1 首批敌人 AI 与正式战斗数值接入）

> 第 4、7 节写的是任务 #2 骨架演示时的数值（6 颗心、3 只史莱姆、32×22 格等），已被本节取代；战斗相关口径以本节和实测报告为准。

### 8.1 数值单一来源

- 玩家、近战武器、敌人的战斗数值全部从 `docs/design/tuning-v0.1.json`（schema 0.1.0，本卡未改动该文件）直接 import，集中在 `src/game/tuning.ts`。该文件只做类型化读取与换算，不再保存第二份数值表。
- 读取必需数值统一走 `reqNum()`（`src/game/tuning.ts:141`）：字段缺失或不是有限数字时立刻抛错，不再用 `?? 数字` 静默兜底。
- **玩家**：生命 100、移速 105 px/s、半径 5；受击无敌 0.6 s；冲刺 280 px/s × 0.16 s、冲刺无敌 0.2 s、冷却 1.1 s；暴击率 5%、暴击倍率 1.5；拾取磁吸半径 40 px、飞行速度 220 px/s，清房后 320 px/s。
- **长剑（近战）**：伤害 22、攻击间隔 0.42 s、扇形半径 46 px、圆心角 100°、连招倍率 `[1, 1, 1.3]`、击退 80 px（按初速 80 px/s 在 0.12 s 内线性衰减接入，总位移约 4.8 px）。命中判定 = 扇形点积 + 贴身宽容（中心距 ≤ 玩家半径 + 敌人半径时必中）。按下即判定，冷却结束后才能再按。
- **F1 三只敌人**（由 `unlockFloor === 1` 从 JSON 自动筛出）：

| 敌人 | 生命 / 移速 / 半径 | 行为（全部读自 JSON 的 `attack` 字段） |
| --- | --- | --- |
| 史莱姆 `slime` | 30 / 55 / 6 | 直线追击；与玩家距离 < 48 px 且看得见玩家（未被石柱挡视线）时进入 0.4 s 前摇并锁方向（期间不动）→ 以 120 px/s 扑击 0.25 s → 冷却 1.2 s；命中 12 伤害，每次扑击最多结算一次。命中判定为中心距 ≤ `activeRangePx`(14) + 玩家半径(5) = 19 px。 |
| 蝙蝠 `bat` | 16 / 85 / 4 | 沿追击线法向做正弦摆动（振幅 12 px、3 Hz）靠近；中心距 ≤ 22 px 时进入 0.3 s 前摇 → 以 85 px/s 前扑咬击 0.15 s → 冷却 1.5 s；命中 8 伤害，每次咬击最多一次，判定为中心距 ≤ `activeRangePx`(22)。 |
| 骸骨射手 `skeleton_archer` | 24 / 45 / 6 | 距离 > 160 px 靠近、< 110 px 后退、110–160 px 区间内横向走位（走位撞墙或石柱会掉头）；区间内、冷却结束且看得见玩家时停下前摇 0.5 s → 朝前摇结束瞬间的玩家位置发射 1 支箭（165 px/s、伤害 10，箭半径 3 px）→ 冷却 2.4 s。 |

- **受击 / 死亡 / 重开**：玩家受击后 0.6 s 内无敌（两只史莱姆先后扑中也只掉一次血），无敌或冲刺无敌期间不消耗敌人本次攻击的命中机会；生命 ≤ 0 进入 `dead`，忽略攻击/冲刺/移动输入；按 `R` 或点「重开」重置整局（玩家回到 R0 `start_01` 出生点 S 格中心 (152,92)，本局房间清理/波次/Boss/祝福/草稿/掉落与统计全部清零，已清理房也一并复原）。
- **掉落**：击杀给经验（史莱姆 4 / 蝙蝠 3 / 弓手 5）和 1 金币；按 JSON 的 `bloodOrbDropFromMobChance`（4%）掉血珠，拾取回复 `bloodOrbHealHp`（10）；经验与金币用 `xpNeededToAdvance()` 按 JSON 经验表逐级结算。清房（敌人全灭）后场上掉落物全部磁吸飞向玩家。
- **身体接触不掉血**：`formulas.meleeBodyContactDamage = false`；敌人与玩家之间只做软排斥，防止叠进身体里。

### 8.2 增补数值同源（#12 收口后状态）

`src/game/tuning.ts` 的 `PATTERN_PARAMS` 已不再保留任何数字常量：12 项全部在模块加载时从两份只读增补文件读取——11 项走 `readAddendumAmount()` 读 `docs/design/tuning-v0.1-addendum.json` 的 `params[].amount`，`swordWaveSpeedPx` 走 `readAddendum2Value()` 读 `docs/design/tuning-v0.1-addendum-2.json` 的 `addendum2Entries[].entryValue`。数组缺失、键缺失、键重复或数值非有限数时**直接抛错**（失败关闭），没有任何兜底数字；`game/src` 内不再有第二份同值常量，`game/scripts` 内也不再出现 360。`swordWaveSpeedPx` 现为设计定值 **330 px/s**（增补二登记为建议初值、待实机调校）。除这 12 项外，玩家/武器/敌人/Boss/精英/波次/祝福/祭坛价格均无第二份内容表。

| 参数（`PATTERN_PARAMS.*`） | 运行时取值 | 读取来源 | 状态 |
| --- | --- | --- | --- |
| `slimeLungeTriggerPx` | 48 px | `tuning-v0.1-addendum.json → params[].amount` | 同源（原依据 `core-loop-and-numbers.md:359`） |
| `batSineAmplitudePx` | 12 px | `tuning-v0.1-addendum.json → params[].amount` | 同源 |
| `batSineFreqHz` | 3 Hz | `tuning-v0.1-addendum.json → params[].amount` | 同源 |
| `meleeWindupSec` | 0 s | `tuning-v0.1-addendum.json → params[].amount` | 同源 |
| `meleeSlashEffectSec` | 0.12 s | `tuning-v0.1-addendum.json → params[].amount` | 同源 |
| `knockbackDurationSec` | 0.12 s | `tuning-v0.1-addendum.json → params[].amount` | 同源 |
| `meleeComboResetSec` | 1.0 s | `tuning-v0.1-addendum.json → params[].amount` | 同源 |
| `projectileRadiusPx` | 3 px | `tuning-v0.1-addendum.json → params[].amount` | 同源；增补一标注 `provisional: true`（无设计依据的程序占位建议值入册） |
| `swordWaveSpeedPx` | 330 px/s | `tuning-v0.1-addendum-2.json → addendum2Entries[].entryValue` | 同源；增补二标注建议初值、待实机调校（`dt=1/60` 下单步位移 5.5 px < 6 px） |
| `heroIdleFrameSec` | 0.5 s | `tuning-v0.1-addendum.json → params[].amount` | 同源 |
| `heroWalkFrameSec` | 0.12 s | `tuning-v0.1-addendum.json → params[].amount` | 同源 |
| `enemyFrameSec` | 0.3 s | `tuning-v0.1-addendum.json → params[].amount` | 同源 |

口径说明：

- **祭坛价格与上限已同源**（不再是占位）：`src/game/persistence.ts` 的 `altarUpgradeCost` / `altarMaxRank` / `sanitizeSave` 全部读取 `docs/design/tuning-v0.1.json → deathAndRestart.metaUpgrades`：`maxRank = 3`，三组 `rankCosts` 分别为生命 `meta_hp` `[20,40,60]`、伤害 `meta_dmg` `[25,50,75]`、冲刺 `meta_dash` `[20,40,60]`（满级合计 390 印记），旧说法「tuning 没有祭坛价格字段、30×2^rank、上限 5 级」已作废。
- 史莱姆 `activeRangePx` 14 按自身有效碰撞半径理解（命中再叠加玩家半径 5）；蝙蝠 `activeRangePx` 22 按中心距直接判定。两者本身均来自 `tuning-v0.1.json`。

#### 8.2.1 键集合差异比对（`npm run verify` 的 `TUNING_KEYSET_CONSISTENCY`，报告 `game/artifacts/tuning-keyset-report.json`）

- **程序读了但规格里没有：0 项。** 核对口径：`game/src/**/*.ts` 里出现的每个 `TUNING.<路径>` 逐段在 `tuning-v0.1.json` 里解析；每个 `PATTERN_PARAMS.<键>` 必须在两份增补的键集合里；`tuning.ts` 的 `EnemyTuning` / `EnemyAttackTuning` / `WeaponTuning` 声明的每个字段至少在一个规格条目里存在。
- **规格有而程序未读：54 项**（信息项，不阻断；判定口径为「字段名在 `game/src` 任意 `.ts` 中出现即视为已读」，数组叶子整体计一项）。逐条说明见 §9.5 第 2 节。

### 8.3 表现与手感说明（#10 后最新状态见 §9.3）

- **正式投射物与经验珠已接入**：敌人箭矢、玩家短弓箭矢、法杖法弹、Boss 弹球分别使用 `arrow_skeleton_archer.png`、`arrow_shortbow.png`、`bolt_staff.png`、`orb_abyss_warden.png`（素材朝右 0°，程序按 `θ=atan2(vy,vx)` 绕锚点 (8,8) 旋转绘制），经验珠使用 `pickups/xp_gem.png`。仅 `r_sword_wave` 剑气波（`projectiles/wave_sword.png` 为 #9 延后项）仍用程序绘制的青色刀波表现（见 §9.3）。素材若异常加载失败会退回纯色块并在 `getState().assets` 如实暴露。
- **手感尚未真人长时间调校**：所有数值都按 JSON 表值接入，并用无头浏览器按 1/60 s 固定步长逐帧实测了机制与数值，但没有真人试玩来评价前摇/冷却是否舒服。
- **已解决（#6 接入）**：房间模板、门洞 2 格宽与 `door_closed.png` / `stairs_down.png`、波次、精英、Boss 与祝福、双端楼梯交互（PC E/Enter + 触控 `#btn-interact`）已在 #6 接入（见 §9）。暂停图标控件与三选一弹窗留给 #10。
- **多段冲刺充能未实现**：JSON 的 `dashCharges` 当前为 1，与现在的「单段冲刺按冷却循环」行为一致；若以后改为 > 1，需要补充能逻辑。
- **只接入了 F1 三只敌人**：`slime`、`bat`、`skeleton_archer`。其它敌人 id 若被调试接口 `__GAME__.debug.spawnEnemy` 强行生成，只走直线追击的保底路径，不具备正式 AI 与数值。

### 8.4 自动化实测（`npm run verify`）

2026-12-26 19:43（任务 #14 交付复跑，最新）：`npm run build` 退出码 0，`npm run verify` 末尾 `VERIFY=PASS`、退出码 0，**97 项 PASS、0 项 FAIL**；日志 `game/artifacts/build-final-14.log`、`game/artifacts/verify-final-14.log`，逐项明细 `game/artifacts/verify-report.json`。`npm run smoke` 双端冒烟 20 项 PASS、0 项 FAIL（`game/artifacts/dual-end-smoke.json`）。完整交付说明见 `game/DELIVERY-v1.md`。

2026-12-26 任务 #6 完成后的运行：`npm run build` 退出码 0，`npm run verify` `VERIFY=PASS`、退出码 0，**67 项全部 PASS、0 项 FAIL**（36 项骨架与战斗项 + 31 项 #6 内容项）。日志在 `game/artifacts/verify-run.log`，逐项明细在 `game/artifacts/verify-report.json`（本次 #6 同时重跑了 `npm run build`，日志 `game/artifacts/build-run.log`），同批截图在 `game/artifacts/desktop-1280x800.png`、`mobile-375x667.png`、`mobile-320x568.png`、`mobile-844x390.png`。

战斗相关检查项与实测要点（期望值均从 JSON 读取）：

| 检查项 | 实测结果 |
| --- | --- |
| `TUNING_SINGLE_SOURCE` / `TUNING_RUNTIME` / `TUNING_ADDENDUM_RUNTIME_SOURCE` / `TUNING_KEYSET_CONSISTENCY` | `tuning.ts` 直接 import 三份 JSON（tuning + 两份增补）；`PATTERN_PARAMS` 块内无数字字面量、每个值都是 `readAddendumAmount` / `readAddendum2Value`；`scene.ts`、`renderer.ts`、`main.ts` 里没有 `?? 数字` 兜底；运行时快照与 JSON 逐字段一致，12 个键与两份增补键集合一致、来源标注与 provisional 键一致；程序读了但规格没有的键 = 0 |
| `PLAYER_MOVE_SPEED` / `WALL_COLLISION` | 稳态 vx = 105；撞墙后停在 x = 21.009（碰撞边界 21），不穿透 |
| `MELEE_RANGE_ARC` | 正面史莱姆命中（22 伤害，30 → 8），背后史莱姆不掉血；暴击率 0.05 |
| `MELEE_ATTACK_ANIM_DURATION` / `MELEE_COMBO_TIMING` / `MELEE_COMBO_RESET` | 动画时长 0.12 s；按住 J 三次倍率 1 → 1 → 1.3，间隔约 420 ms；停手 1.25 s 后回到第一段 |
| `DASH_ACTION` | 冲刺中 vx = 280、无敌计时 > 0、位移约 54 px；冷却中再按无效；冷却结束后可再次冲刺 |
| `ENEMY_SLIME_LUNGE` | 追击 55 px/s；前摇 24 tick（0.4 s）期间位移 0；扑击 15 tick、120 px/s；命中 12 伤害（100 → 88），冷却 1.2 s |
| `ENEMY_BAT_SINE_BITE` | 摆动振幅实测 11.741 px（期望 12）、频率 2.939 Hz（期望 3）；前摇 18 tick、咬击 9 tick；命中 8 伤害（100 → 92），冷却 1.5 s |
| `ARCHER_APPROACH` / `ARCHER_RETREAT` | 距离 176 px 时靠近（12 tick 位移 −9 px）；距离 40 px 时后退（+9 px） |
| `ARCHER_STRAFE_SHOOT` | 区间内横移；前摇 30 tick 期间 x 不动；第 30 tick 发射；箭速 165 px/s、瞄准点积 1.00000、箭伤 10（100 → 90）、飞行 36 tick（期望 35.365）；场上同时最多 1 支箭；冷却 2.4 s；射后横移 24.554 px（走到石柱前被挡后掉头） |
| `PLAYER_HURT_INVULN` | 两只史莱姆相隔 0.13 s 先后扑中，只掉一次血（100 → 88），`timesHit = 1` |
| `PLAYER_DEATH` / `DEAD_IGNORES_INPUT` / `RESTART_KEYBOARD` | 生命归零进入 `dead`，再步进 40 tick 仍为 `dead` 且不再掉血；死亡后按攻击/冲刺不计数；按 R 后回到 `start_01` 出生点 (152, 92)、生命 100、房间重置（初始安全房 0 怪，`aliveEnemies=0`）、统计清零 |
| `KILL_DROP_PICKUP` | 调试接口放入 1 只史莱姆，真实 J 键两次攻击击杀：kills = 1、经验 4、金币 1、当前房间未完成清房条件故 `roomClear=false`、磁吸后场上掉落物为 0、玩家生命 88（期间受击 12） |
| `PIXEL_CANVAS` / `DESKTOP_NO_RUNTIME_ERRORS` | 画布 320×180、CSS 960×540、整数 3 倍、`imageSmoothingEnabled = false`、像素颜色数 14；控制台 0 报错 |
| 触控 15 项（375×667、320×568、844×390） | 布局无重叠无越界；摇杆、多指同时摇杆+攻击、冲刺、重开均生效；移动端关闭平滑 |

## 9. 内容数据接入（任务 #6：房间模板、波次、精英、Boss、楼梯与 21 张祝福）

> 第 4、7 节写的是任务 #2 骨架演示场景，第 8.3 节写的「房间模板/波次未做」已被本节取代。当前开局直接进入 F1 8 房默认图的 R0（`start_01` 安全房），门洞、预警、波次、切房、Boss 与通关都已可在浏览器内实测。

### 9.1 数据源与运行时引用

- **房间 / 波次 / 精英 / Boss / 祝福**：`src/game/content.ts` 与 `src/game/blessings.ts` 直接只读 `import` `docs/design/content-f1.json` 与 `docs/design/flow-ui-f1.json`，没有复制到 `src/` 内的第二份 JSON。类型层字段与权威 JSON 一一对应。
- **玩家 / 武器 / 基础敌人战斗数值**：仍全部来自 `docs/design/tuning-v0.1.json`（见 §8.1）。
- `src/game/content.ts` 暴露给场景的统一出口：`roomGraph`、`entryAnchor(roomId, dir)`、`templateOfRoom(roomId)`、`ROOM_CLEAR_RULES`、`STAIRS`、`ELITE`、`BOSS`、`doorWarningSec(tpl)`、`tileCenter(col, row)` 等；`src/game/scene.ts` 直接消费这些导出（`verify` 的 `CONTENT_RUNTIME_USES_DATA` 专门检查）。
- 只读校验：`content-f1.json` 14 个模板均为 10×20 网格、恰好 1 个 `S`、所有刷怪位置都落在 `X` 格、敌人 id 在 tuning 内；`flow-ui-f1.json` 8 房 `doors` 双向一致、模板 `roomType` 一致、入口锚点落在 `.` 格。

### 9.2 已实现的规则（对照 `flow-ui-f1.json` 与 `content-f1.json`）

- **房间与门**：按当前房 `grid` 建碰撞（`#` 为墙，`.`/`S`/`E`/`X`/`C`/`M` 均为可行走地板）；只有 `node.doors` 列出的方向开 2 格门洞。未清理战斗房进门内空矩形 `[16,304)×[36,164)` → `warning`（计时 `waves[0].trigger.delaySec`，普通房 0.6 s，Boss 房 `doorCloseDelaySec` 0.6 s），期间门仍开，离开内空（含提前跨边界切房）即取消回 `idle` 不刷怪；到期仍在内空 → `combat` + 锁门（门洞画 16×16 `door_closed.png` 且两格为实心墙碰撞，玩家实测被挡在 x=21.882 ≥ 21）+ 刷第 1 波。非战斗房与已清理房门常开。
- **波次**：支持 `onRoomEnterDoorLocked`（首波）与 `onWaveCleared`（后续波按 `previousWaveIndex` 延迟 `trigger.delaySec` 刷出，如 R1 第 2 波延迟 1.2 s）；全部波清空 → `cleared`、`roomCleared=true`、门立即重开且不再刷怪。切房触发条件 = 门开且玩家中心越过画布边界，落点为 `entryAnchorByRoom`（`flow` 中按 `doorInnerTiles` 首 `.` 格中心）。开局落点为 R0 模板 `S` 格 (152,92)。
- **清房奖励与经验**：`roomClear` 后立即全场磁吸（速度读 `tuning-v0.1.json` 的 `player.roomClearMagnetFlySpeedPx` = 320 px/s）金币/经验/血珠；普通房按 `clearReward` 清房血珠概率/参数；精英房 `bloodOrbFromElite` 血珠（拾取回 10）+ `bonusGoldFromElite` 15 金币 + 1 次 `rare` 草稿；升级按 `xpNeededToAdvance`（tuning 累计表差分）逐级结算入队 `common` 草稿。
- **精英变体**：`ELITE` 公式 `hp=round(baseHp×hpMult×floorHpMult(F1))`、`damage=round(baseAtk×damageMult×floorDmgMult(F1))`、`speed×speedMult`、`radius×radiusMult`、经验取精英固定 `xp` 25。实测精英史莱姆 HP 90 / 伤害 16 / 移速 57.75 / 半径 7.5 / XP 25。
- **Boss `abyss_warden`**：R4 预警后关门，在 `spawnTile` [10,4] 生成 HP 1350 Boss（`bossFightActive=true`、顶部 Boss 血条）；`phase1Loop` / `phase2Loop` 按序执行 `fan` / `charge`（含预警期，结束后恢复间隔）/ `ring` / `summon`（场上存活召唤物上限 `summonMaxAlive`=4，增援走对应 summon 配置）；HP 首次 ≤ 50% 触发转阶段（1.0 s 无敌硬直、`speedPxAfter` 55、是否清弹幕读 `clearEnemyProjectiles`）。Boss 死亡：`bossFightActive=false`、门重开、+25 金币、回 20 HP（不超上限）、入队 1 次 `rare` 草稿，随后 `bossPortalTile` E 格 (264,92) 显示 `stairs_down.png`（`portalState='appearing'`，alpha 0.35 不可交互；`portalActivationDelaySec`=1 s 后转 `active`）。`active` 且玩家中心距 (264,92) ≤ 32 按 `E`/`Enter` → `phase='victory'`、`stats.victory=true`。
- **祝福 21 张**：`blessings.ts` 实现 `maxStar`、互斥组（`element_core` 二选一，获得后占用该组）、`reqWeaponType` 过滤、无放回抽 3 张不同 id、稀有度权重 + 标签倾斜、属性汇总 `computeBlessingStats` 与全部战斗钩子：即时的 `maxHp`/治疗、击杀回血计数（`c_vamp`）、磁吸额外金币概率（`c_magnet`）、攻速/暴击/暴伤/移速/冲刺冷却、穿透计数、灼烧（每秒 1 tick 共 3 tick，刷新不叠层，`r_pyro_core` 倍率与击杀爆炸）、减速（上限 0.6，`r_cryo_core` 倍率与 <30% HP 一次性碎裂）、近战剑气（穿透）、冲刺结束延迟爆炸（可暴击）、冲刺路径伤害（每目标每次冲刺一次）、击杀/受击相关 `r_echo_strike` 连段追加与 `r_berserk` 半血条件属性、兜底 `f_life_crystal`（不进普通抽取权重）。`element_core` 互斥、满星不可再获得、`c_vitality`/`f_life_crystal` 即时回满上限内生命、`r_berserk` 条件切换、`r_sword_wave` 出剑伤害与 `c_burn` 3 tick 灼烧均有独立行为实测。
- **四把武器与范围过滤**：#10 武器选择界面开放 4 把武器（长剑 `longsword`、双刃 `dualblades` 近战；短弓 `shortbow`、法杖 `staff` 远程），数值全部读 `tuning-v0.1.json → weapons`。近战三选一候选池会按 `reqWeaponType` 过滤 `ranged` 专属卡（如 `c_pierce`、`r_multishot`）；远程武器可抽到这些卡，`r_multishot` 已实现「每多 1 发单发伤害乘折减系数（读祝福 effect 字段）」并实测。

### 9.3 正式素材、10 个延后键缺口清单、流程界面与程序占位（#10 当前实际状态）

> 本节取代 #6 时期关于「三选一自动取第 1 张、远程未开放、交互按钮 CSS 占位、Boss/投射物/经验珠占位、HP≤0 直接 dead」等旧描述。以下内容均可在无头浏览器实测（`npm run verify` 中 `flow10.mjs` 与 `content6.mjs` 覆盖）。

**1. 已接入的 #9 正式素材（无 CSS/旧图占位替代下列对象）：**

- Boss `abyss_warden`：`boss/abyss_warden_idle_0.png`、`abyss_warden_idle_1.png`（32×32，锚点 16,16）两帧呼吸 + 前摇/转阶段程序特效叠加。
- 精英变体：`enemies/slime_elite_0/1.png`、`skeleton_archer_elite_0/1.png`（16×16）。贴图放大倍率 `display_scale = 1.25` 出自 **`assets/pixel/manifest.json` 的四条精英素材条目**（`content-f1.json` 的 `eliteVariant` 只有 `radiusMult: 1.25`，没有 `display_scale` 字段）。16×16 → 20×20 非整数倍采用与 `imageSmoothingEnabled=false` 关闭平滑一致的纯像素最近邻映射：源索引 `floor(d*16/20)`，即 `[0,0,1,2,3,4,4,5,6,7,8,8,9,10,11,12,12,13,14,15]`（源像素宽度周期 `[2,1,1,1]` 循环 5 次）。因 Chromium 原生 `drawImage` 对非整数缩放的亚像素取样与 `floor` 略有出入，`renderer.ts` 的 `getNearestScaled()` 调用纯像素函数 `nearestScaleRgba()`（用 `eliteNearestSourceIndex`）预生成 20×20 画布缓存后 `1:1` 绘制，史莱姆前摇压扁同样走该映射。`FLOW10_ELITE_1_25_NEAREST_PIXEL_MAPPING` 门禁直接测同一像素函数并核对行列映射。
- 投射物（4 种正式 PNG，锚点 8,8）：`projectiles/arrow_shortbow.png`、`arrow_skeleton_archer.png`、`bolt_staff.png`、`orb_abyss_warden.png`。素材朝右 0° 出图，程序按 `ang = Math.atan2(pr.vy, pr.vx)`（默认朝向补偿角 0，素材本身即朝右）`ctx.translate(ix, iy)` → `ctx.rotate(ang)` → `ctx.drawImage(img, -8, -8, 16, 16)` 绕锚点旋转；`FLOW10_PROJECTILE_ROTATION_DIRECTION` 核对源码矩阵与离屏像素旋转后的朝向一致性。
- 经验珠：`pickups/xp_gem.png`（16×16，锚点 0,0）。
- 祝福图标：21 张祝福与 `icons/` 下 21 个正式图标双向一一对应（16×16，`display_scale` 2），在三选一卡面按 `icon` rect `[24,37,32,32]` 以 2 倍尺寸绘制；HUD 心/血条框与触控 4 键（`touch/btn_attack.png`、`btn_dash.png`、`btn_interact.png`、`btn_pause.png`，以及摇杆底座与帽图）均接入正式 PNG。
- 门与楼梯：`door_closed.png`（2 格宽门洞各画一张）与 `stairs_down.png` 沿用正式素材。

**2. #9 明确延后的 10 个 PNG 缺口清单（本版不临时造图、不伪造文件；代码不引用缺失键或走程序绘制表现）：**

| 缺口键名 | 对应未出 PNG 路径 | 本版程序处理 |
| --- | --- | --- |
| `wave_sword` | `projectiles/wave_sword.png` | `r_sword_wave` 剑气仍由 renderer 程序绘制青色横向刀波表现（非占位 PNG） |
| `abyss_warden_cast` | `boss/abyss_warden_cast_0.png` | Boss 施法前摇复用 idle 精灵 + 程序绘制前摇方向预警条/蓄力闪白表现，不加载不存在的 cast PNG |
| `burn_0` | `vfx/burn_0.png` | 灼烧状态以敌人像素染色/粒子程序绘制表现，不加载 vfx PNG |
| `burn_1` | `vfx/burn_1.png` | 同上（灼烧第 2 帧位延后，程序染色与粒子循环表现） |
| `frost_mark` | `vfx/frost_mark.png` | 减速/冰缓以敌人染色与状态计时程序表现，不加载 frost_mark PNG |
| `explosion_0` | `vfx/explosion_0.png` | 爆炸特效以 `burst()` 像素粒子与屏幕震动程序表现，不加载 explosion PNG |
| `explosion_1` | `vfx/explosion_1.png` | 同上（爆炸中段帧位延后） |
| `explosion_2` | `vfx/explosion_2.png` | 同上（爆炸尾帧延后） |
| `shatter_0` | `vfx/shatter_0.png` | 碎裂（<30% HP 冰碎）以高伤数值飘字 + 碎冰粒子程序表现，不加载 shatter PNG |
| `shatter_1` | `vfx/shatter_1.png` | 同上（碎裂第 2 帧位延后） |

`assets.ts` 只登记已存在的 44 个素材键（`manifest` 共 70 项，其余为英雄/普通敌人/门/楼梯/血珠等键），不包含上述 10 个未出文件键，因此不存在 404 加载失败；缺口在 `verify` 的 `FLOW10_README_GAPS_AND_PLACEHOLDER_NOTES` 中逐字核对本表登记完整。

**3. 流程、界面与触控已落地内容：**

- **状态机与覆盖层**：`flow.stateMachine` 的 6 态 `title` / `weapon_select` / `playing` / `dying` / `death` / `victory` 与 3 覆盖层 `blessing_draft` / `pause` / `pause_settings` 逐字同源（`flowSpec.ts` 读 `flow-ui-f1.json`）。HP ≤ 0 进入 `dying`（持续 0.8 s、逻辑 `timeScale=0.25` 慢动作、世界模拟继续但输入锁定，玩家 `runTime` 不再累计），结束进 `death` 并按印记规则结算一次（`settlementCommitted` 保证幂等；失败公式见 `SHARD_RULES`）。暂停「重新开始本局」按 `cause='abandoned'` 走同一结算后进 `death`。
- **三选一（4 个触发来源全部真弹窗）**：`level_up` 用 `common` 池（战斗中升级时先排队，清房后弹出），`elite_clear` / `chest_open` / `boss_kill` 用 `rare` 池；每批 3 张不混池、无放回、互斥组 `element_core`（`r_pyro_core` 与 `r_cryo_core`）二选一、0.25 s 防误触、免费刷新 1 次（同样受 0.25 s 防误触限制）、「放弃」按钮 `+10` 金币（规格建议值）。弹窗期间世界暂停。Boss 死亡后先完成全部草稿再显示 `stairs_down`（`stairsAfterDrafts` 门控），全部处理完 `portalState` 由 `hidden` → `appearing`（alpha 0.35 不可交互）→ 1.0 s 后 `active`（按 `E`/`Enter` 或交互键通关进 `victory`）。
- **9 屏 66 元素由 `flowUi.ts` 承担，任务卡点名的 `uiLayer.ts` 未创建**（主理人 seq=18 Q-01 已裁定接受）：`src/game/flowUi.ts` 按 `flow-ui-f1.json` `ui.screens` 的 66 个元素原 rect 在画布上绘制并做鼠标/触控命中，`main.ts` 路由键盘热键与 `triggerUi`；HUD、Boss 血条、祝福草稿、暂停、暂停设置、死亡、胜利、武器选择、标题均由此绘制。
- **宝箱 `C` 格**：走近 `chestReward` 的 `openInteractionRadiusPx`（32 px）内按 `E`/`Enter` 或触控交互键，一次性开启并触发 `chest_open` `rare` 三选一；`chestReward` 规格无钥匙/金币消耗字段，按主理人 seq=4 裁定「不消耗、一次性（开过的箱子 `opened=true` 不再触发）」执行（占位性质为口径裁定，非新增数值）。
- **商店 `M` 格**：保持可行走地板、不做购买逻辑，也不画商店界面（`ui.screens` 共 9 屏不含商店，`shop_01` 的 3 条 `shopItems` 第一版不接购买，列入 #14 交付说明已知限制）。
- **存档与祭坛**：`localStorage` 键 `eota_save_v1` 保存 `shards` / `metaRanks` / `records` / `lastUsedWeapon` / `settings`；坏 JSON 回退默认值，脏字段（`bogus` 武器、负时间、超上限 `metaRanks`）经 `sanitizeSave` 清洗（meta 上限读 `altarMaxRank=3`）；每局 `restart()` 重置本局房间/波次/祝福/金币/等级，永久保留 `shards` / `metaRanks` / `records`。

**4. 程序占位（主理人 seq=18 F-10 裁定：本轮保留并如实标注理由，不要求消除）：**

- `flowUi.ts` 的祭坛面板按钮 rect（`ALTAR_BUTTONS`）与祭坛标题框 `[72,30,176,12]`：祭坛面板不在 `ui.screens` 的 9 屏 66 元素内（`flow.death` 文字描述提及祭坛但未给 UI 布局 rect），为保证死亡/标题界面内可读可点，采用程序自定的固定布局矩形，属程序占位。
- `flowSpec.ts` 文本解析兜底 `: 1`：部分数值（如楼梯出现延迟、缩放类字段）只写在 `flow-ui-f1.json` 的中文说明句中，代码用正则抽取并以 `parseFloat(...) || 1` / `: 1` 做文本解析失败兜底；当且仅当规格文本改写导致正则不匹配时才会触发，属解析兜底占位（常规路径全部命中规格原值）。

**5. 最小支持视口（Q-02 裁定）：**

- 最小支持视口为规格 `touchLayout.referenceViewports` 的 4 个参考视口：**`568×320`、`844×390`、`1100×600`、`1280×720`**（CSS px）。在这 4 个视口下触控 5 个独立按钮两两边缘间距均 ≥ 8 CSS px（`FLOW10_TOUCH_VIEWPORT_GRID_NO_THROW_AND_REF_GAP` 实测通过）。
- 超出上述参考视口范围的窗口（例如极矮窗口）为**尽力而为、不保证 8px 间距**：`computeTouchLayout(vw, vh)` 对任意正数有限视口尺寸**绝不抛异常**；在自然档位 12 轮排布未满足 8px 时先回退到最紧凑档 `compact` 再排 12 轮，仍不足则允许间距不足（`minGap=0` 尽力减少重叠），门禁对 12 组极端视口网格实测零抛错。触控死区、三档 `displayPx`/`centerRatio`、激活区全部从 `touchLayout` 读取。

**6. 已知数值偏差与未实机调校声明：**

- **`swordWaveSpeedPx` 已同源（#12 收口）**：程序运行时读 `docs/design/tuning-v0.1-addendum-2.json` 的 `addendum2Entries[].entryValue` = **330 px/s**（建议初值、待实机调校；设计依据 `dt=1/60` 下单步位移 < 6 px，360 恰好等于 6.0 px 不满足），程序内与脚本内的 360 均已删除。增补一的 11 项同样改为运行时读取，键缺失即抛错。剑气射程仍读 `content-f1.json` 的 `rangePx=110`。
- 按 `flow-ui-f1.json` 原表，`entryAnchorByRoom` 的部分入口锚点本身落在「内空矩形」`x∈[16,304)` 内（例如 R2 west 锚点 (24,92)，x=24 ≥ 16），所以玩家从西墙刚进 R2 落地后下一 tick 就会开始 0.6 s 预警——这是 flow 表「内空矩形 + 入口锚点」组合的自然结果，代码未改动表值，已用 `ROOM_TRANSITION_ANCHOR` 与 `ROOM_TRANSITION_TRIGGERS_WARNING` 实测确认。
- 数值均来自只读 JSON，但祝福叠加手感和 Boss 四技能循环难度尚未做真人长时间试玩调校。

### 9.4 #6 自动化实测（`npm run verify` 中新增 31 项）

测试脚本 `game/scripts/content6.mjs` 直接从三份 JSON（`content-f1.json`、`flow-ui-f1.json`、`tuning-v0.1.json`）现场读取期望值，不手写数值常量，通过无头 Edge 调 `window.__GAME__.debug.stepFrames` 固定 1/60 s 逐帧推进。

| 分组 | 检查项（31 项全部 PASS） | 关键实测值 |
| --- | --- | --- |
| 数据源与静态一致性（5） | `CONTENT_SOURCE_IMPORTS` / `CONTENT_DATA_COUNTS` / `CONTENT_TEMPLATE_SANITY` / `CONTENT_ROOM_GRAPH_SANITY` / `CONTENT_RUNTIME_USES_DATA` | 无 src 内 JSON 副本；14 模板 / 21 祝福 / 8 房；common 12 / rare 8 / fallback 1；祝福 ID 集合与 tuning 一致；14 模板 S、E 各 1、S→E BFS 可达、外圈全 `#`、波内刷怪位置无重复；8 房 doors 与锚点全部合法 |
| 普通房流程与切房（10） | `ROOM_WARNING_NOT_TRIGGERED` / `ROOM_WARNING_TIMER` / `ROOM_WARNING_CANCEL` / `ROOM_WAVE1_SPAWN_LOCK` / `ROOM_CLOSED_DOOR_BLOCKS` / `ROOM_WAVE2_DELAY` / `ROOM_CLEAR_REOPEN` / `ROOM_CLEAR_XP_LEVEL_DRAFT` / `ROOM_TRANSITION_ANCHOR` / `ROOM_TRANSITION_TRIGGERS_WARNING` | 预警 0.6 s、取消不刷怪；R1 首波 4 只、锁门 x=21.882；次波 1.2 s 刷 6 只；清房 xp=37、gold=10 → Lv2 余 xp 7 + common 草稿；切到 R2 落点 (24,92) 并触发预警 |
| 精英房（2） | `ELITE_ROOM_SPAWN` / `ELITE_ROOM_CLEAR_REWARD` | 精英 slime HP 90 / 伤 16 / 速 57.75 / 半径 7.5 / XP 25；清房 5 怪 XP 39 → Lv2 余 9、gold 20（含精英奖励 15）、血珠 1 颗、rare `elite_clear` + common `level_up` 草稿 |
| Boss 与楼梯（6） | `BOSS_ROOM_WARNING` / `BOSS_SPAWN_AND_PHASE1_FAN` / `BOSS_PHASE2_TRIGGER` / `BOSS_PHASE2_FAN_7` / `BOSS_DEATH_REWARD_PORTAL` / `STAIRS_APPEARING_NOT_INTERACTABLE` | 预警 0.6 s 后 HP 1350 Boss、fan 5 发伤 12；HP 674（≤50%）→ Phase2 speed 55 + 1s 无敌后 fan 7 发；死亡后 HP 50→70、gold +25、rare 草稿、门重开、portal appearing 1.0s → active；appearing 按 E 不通关，active 后距 (264,92) ≤32 按 E → victory |
| 祝福（6） | `BLESSING_STATS_21_CARDS` / `BLESSING_EXCLUSIVE_MAXSTAR` / `BLESSING_INSTANT_EFFECTS` / `BLESSING_BERSERK_CONDITIONAL` / `BLESSING_SWORD_WAVE_BEHAVIOUR` / `BLESSING_BURN_BEHAVIOUR` | 21 张按 maxStar 展开 53/53 行、1166 个属性字段独立重算 0 不一致；`element_core` 双向互斥、满星拒绝；vitality maxHp 118 / life_crystal maxHp 115；berserk 2 星 HP<50% 时 damagePct 0.5 / atkSpeed 0.4；剑气 22×0.65=14.3；灼烧 [4,4,4] 共 12 |
| 双端完整流程（2） | `KEYBOARD_FULL_ROOM_CLEAR` / `TOUCH_ROOM_FLOW_375x667` | **键盘纯真实 KeyboardEvent**：R0 走东门进 R1 → 锁门刷首波 4 只 → 按 J 近战 431 tick 清 2 波共 10 杀（剩 HP 60）→ cleared=true、门全开、磁吸 XP37 gold10 升 Lv2 获 1 祝福 → 键盘穿东门到 R2。**手机 375×667 纯 CDP 触控**：拖摇杆（joyX=1）从 R0 进 R1 → 预警后锁门 → 拖摇杆走位 + 点按 `#btn-attack` 清两波 10 杀（cleared=true、门全开）→ 拖摇杆穿东门进 R2（HP 72、存活、0 报错） |

### 9.5 #12 数值同源收口：#19 round1 复核项结论、键集合差异与占位清单

**1. 复核项逐条结论（原文见 `docs/review-combat/round1-findings.md`）**

| 项 | 原问题 | #12 处理 | 依据 |
| --- | --- | --- | --- |
| F-02［阻断］ | `PATTERN_PARAMS` 是第二份数值表；11 项未同源读取，`swordWaveSpeedPx=360` 与已验收增补二的 330 冲突 | 已收口：12 项全部运行时读两份增补，缺失即抛错；程序与脚本内 360 已删除 | `game/src/game/tuning.ts`（`readAddendumAmount` / `readAddendum2Value` / `PATTERN_PARAMS`）、`game/scripts/verify.mjs:42-58` |
| F-04［一般］ | `r_multishot` 没读 `extraProjPerStar`，`maxProjectilesHardCap` 带 `?? 7` 兜底 | 已收口：两处均改读 `content-f1.json` 的 `r_multishot` 效果字段，缺失即抛错；单发伤害折扣（0.88 / 0.76）现行代码已实现，由 `self-verify-fixes.mjs` 的 `F04_MULTISHOT_PER_PROJECTILE_DISCOUNT` 复跑核对 | `game/src/game/scene.ts`（`fanSpec` / `reqNum`）、`docs/design/content-f1.json:554-555` |
| F-07［建议］ | `c_crit` 的 `cap: 0.8` 没被应用 | 复核确认现行代码已按 `ef.cap` 封顶暴击率加成，本卡未改 | `game/src/game/blessings.ts:78-87`、`docs/design/content-f1.json:384` |
| F-08［建议］ | 上限常量仍是字面量（冲刺 0.4 / 攻速 2.0），`c_dash_cd.groupCapWithMeta` 没读 | 已收口：冲刺合计封顶读 `c_dash_cd.groupCapWithMeta`（`DASH_CD_GROUP_CAP`），攻速乘区上限由 `tuning.formulas.attackInterval` 文本解析（`ATTACK_SPEED_MULT_CAP`），`computeBlessingStats` 封顶改为 `cap → groupCapWithMeta → Infinity` | `game/src/game/content.ts`（`DASH_CD_GROUP_CAP`）、`game/src/game/tuning.ts`（`ATTACK_SPEED_MULT_CAP`）、`game/src/game/blessings.ts:77-89`、`game/src/game/scene.ts` |
| F-09［建议］ | 其它「第二份数字/字符串」残留 | 已收口 5 处：升级草稿池改 `draftPoolForSource('level_up')` 读 `DRAFT_RULES.triggerSources`；`bossSummon` 改读 `op.maxAliveSummons` / `op.count` / `op.enemyId`；刀光半径改用当次武器 `s.rangePx`；`settleRun` 的 `floor` 读 `content.ts` 的 `FLOOR`；`maxProjectilesHardCap` 去掉 `?? 7`。**保留 1 处程序占位**：Boss 待机帧 0.45 s（见第 3 节） | `game/src/game/scene.ts`、`game/src/game/renderer.ts:359` |

**2. 键集合差异（`TUNING_KEYSET_CONSISTENCY`）**

- 程序读了但规格里没有：**0 项**。
- 规格有而程序未读：**54 项**，逐条如下：
  - `project`
  - `scopeLock.accountLoginOrCloudSave`、`scopeLock.monetizationOrIapOrAds`、`scopeLock.multiplayerOrOnline`
  - `mvpContentFloor.blessingCardsMin`、`mvpContentFloor.blessingFallbackCards`、`mvpContentFloor.bossArchetypesMin`、`mvpContentFloor.bossEncountersConfigured`、`mvpContentFloor.normalEnemyTypesMin`、`mvpContentFloor.roomLayoutTemplatesMin`、`mvpContentFloor.roomsOnFloor5`、`mvpContentFloor.roomsPerFloorF1toF4`、`mvpContentFloor.weaponTypesMin`
  - `runStructure.bossDoorCloseDelaySec`、`runStructure.bossKillBonusGold`、`runStructure.bossKillHealHp`、`runStructure.floors`、`runStructure.graphGridSize`、`runStructure.mainPathEdgeDistRange`、`runStructure.mainPathMinNormalRooms`、`runStructure.maxGenRetries`、`runStructure.minRoomLayoutTemplates`、`runStructure.noKeyLocks`、`runStructure.normalRoomMinXpGuarantee`、`runStructure.roomLayoutTemplatesByType.supply_in_start_template_variant`、`runStructure.supplySpringHealPct`、`runStructure.totalFloors`、`runStructure.wave1BudgetBase`、`runStructure.wave1BudgetPerFloorAdd`、`runStructure.wave2BudgetBase`、`runStructure.wave2BudgetPerFloorAdd`、`runStructure.waveIntervalSec`
  - `controlsMobile.attackBtn.cdOverlay`、`controlsMobile.attackBtn.cxRatio`、`controlsMobile.attackBtn.cyRatio`、`controlsMobile.attackBtn.radiusRatioOfW`、`controlsMobile.attackBtn.slideAimDeadzonePx`、`controlsMobile.dashBtn.cxRatio`、`controlsMobile.dashBtn.cyRatio`、`controlsMobile.dashBtn.radiusRatioOfW`、`controlsMobile.dashBtn.showCooldownOverlay`、`controlsMobile.draftCards.cardHeightRatioOfH`、`controlsMobile.draftCards.cardWidthRatioOfW`、`controlsMobile.draftCards.centersXRatio`、`controlsMobile.draftCards.cyRatio`、`controlsMobile.draftCards.rerollBtnCenterRatio`、`controlsMobile.interactBtn.contextualVisibility`、`controlsMobile.interactBtn.cxRatio`、`controlsMobile.interactBtn.cyRatio`、`controlsMobile.interactBtn.radiusRatioOfW`、`controlsMobile.pauseBtn.cxRatio`、`controlsMobile.pauseBtn.cyRatio`、`controlsMobile.pauseBtn.minTouchBoxDp`
  - `bosses`
- 逐条说明：`project` 与 `scopeLock.*` 是项目元信息与范围锁声明，程序无需读取；`mvpContentFloor.*` 是内容规模下限声明，由 `content6.mjs` 的 `CONTENT_DATA_COUNTS` 等门禁按 JSON 核对，运行时不需要；`runStructure.*` 是程序化房间图与波次预算生成器参数，本版 F1 为 `content-f1.json` 固定的 8 房与模板波次，未实现生成器；`controlsMobile.*` 是早期触控比例草案，实际布局读 `flow-ui-f1.json → touchLayout`（`game/src/ui/touchControls.ts`、`game/src/game/flowSpec.ts:152`）；`bosses` 数组未读，Boss 数值实际读 `content-f1.json → bossF1`。

**3. 仍为程序占位 / 未实机调校的数值**

- **Boss 待机帧时长 0.45 s**（`game/src/game/renderer.ts:359`，`Math.floor(scene.runTime / 0.45) % 2`）：程序占位 0.45 s；唯一候选为 `docs/design/art-requests-f1.json` 里 `boss_abyss_warden_idle` 的建议值 `frameMs: 500`（该文件 `:183` 自述「帧数 2、帧间隔 500 ms/帧…是建议值，需实机确认」），**未采纳**（读它会给动画时序引入第二份口径来源）；主理人 19:20 裁定保留占位，待 #15 实机确认后定值。
- `PATTERN_PARAMS.projectileRadiusPx = 3`：已同源读取，但增补一自身标注 `provisional: true`（无设计依据的程序占位建议值入册）。
- `PATTERN_PARAMS.swordWaveSpeedPx = 330`：已同源读取，增补二标注为建议初值、待实机调校。
- 祝福叠加手感与 Boss 四技能循环难度仍未做真人长时间试玩调校（见 §9.3⑥）。
