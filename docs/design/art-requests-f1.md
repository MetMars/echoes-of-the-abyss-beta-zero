# F1 缺失素材需求规格 — Echoes of The Abyss《深渊回响》

- 任务：`#8 F1 缺失素材需求规格：Boss、精英变体、投射物、祝福图标、交互按钮`（taskId `tsk_01MARRJRJ9MFFYKC6RNHJX`）
- 楼层：F1 首个可玩版本
- 作用：把 F1 需要但 `assets/pixel/manifest.json` 里没有的像素素材列成可执行需求清单，供美术按清单生成；程序不再自行编占位。**本文件只写需求，不改素材、不改程序。**
- 程序可读版本：[art-requests-f1.json](art-requests-f1.json)（本文件由同一份 JSON 生成，数字一致）
- 校验脚本：[docs/design/tools/verify_art_requests_f1.py](tools/verify_art_requests_f1.py)（只读）

## 1. 结论速览

| 指标 | 数量 |
|---|---|
| 需求项（items） | 36 |
| 其中：首版必须有（must_have） | 30 |
| 其中：可延后（defer） | 6 |
| 建议素材文件总数（PNG） | 43 |

| 类别 | 中文 | 项数 | 首版必须有 | 可延后 |
|---|---|---|---|---|
| boss | Boss | 2 | 1 | 1 |
| elite | 精英变体 | 2 | 2 | 0 |
| projectile | 投射物 | 5 | 4 | 1 |
| pickup | 拾取物 | 1 | 1 | 0 |
| blessing_icon | 祝福图标 | 21 | 21 | 0 |
| touch_button | 触控按钮 | 1 | 1 | 0 |
| vfx | VFX 特效 | 4 | 0 | 4 |

一句话结论：首版必须先补齐 **30 项**——深渊守卫待机 2 帧、2 种精英变体各 2 帧、短弓/法杖/骸骨射手/深渊守卫 4 个投射物、经验珠、21 张祝福图标、交互按钮 btn_interact；另有 6 项可延后（Boss 施法姿态、剑气波、4 项 VFX）。

## 2. 字段含义与图例

### 2.1 字段

| 字段 | 含义 |
|---|---|
| `id` | 需求项唯一编号（verify 校验唯一）。 |
| `category` | 类别：boss=层主素材；elite=精英变体；projectile=投射物；pickup=拾取物；blessing_icon=祝福图标；touch_button=触控按钮；vfx=可延后特效。 |
| `title` | 人读标题。 |
| `priority` | must_have=首版必须有；defer=可延后。 |
| `priorityLabel` | priority 的中文标签：首版必须有 / 可延后。 |
| `designIds` | 同源设计 ID：bossId / enemyId / weaponId / blessingId / controlId / pickupId / bossMoves / effectOps / blessingIds，均可回到 tuning-v0.1.json、content-f1.json 或 flow-ui-f1.json 查到。 |
| `sourceRefs` | 出处列表：file=只读来源文件；pointer=JSON Pointer（如 /bossF1/radiusPx）；quote=该处字符串值中必须出现的原文片段（有则校验）。 |
| `suggestedFiles` | 建议素材文件名列表：path=相对仓库根的路径；frame=帧序号（0 起）；relation=该帧与前一帧的关系：base=首帧/基准姿态，displacement=位移帧（同姿态仅整体位移），independent_pose=独立姿态，single_frame=单帧静态。 |
| `pixelSize` | 素材画布像素尺寸：width/height；tilesW/tilesH=折合 16×16 基准格数；largerThanBaseTile=是否需要大于 16×16 的画布；reason=尺寸依据。 |
| `frameCount` | 帧数（= suggestedFiles 条数）。 |
| `frameRelation` | 动画关系文字说明：哪些帧是位移关系、哪些是独立姿态。 |
| `frameRelationKinds` | 动画关系类型数组：displacement / independent_pose / single_frame。 |
| `frameMs` | 每帧停留毫秒数（建议值）；单帧静态为 null。 |
| `loop` | 是否循环播放。 |
| `facing` | 朝向与程序翻转/旋转约定。 |
| `anchor` | 锚点：x/y=素材画布像素坐标；space=canvas_px；rule=绘制时如何对齐。 |
| `placeholder` | 素材到位前程序如何占位：summary=一句话；detail=具体做法（颜色/尺寸来自现有规范或现有代码）。 |
| `brief` | 给美术的画面说明：画什么、轮廓、建议用色（只用 manifest 27 色）、1 px ink 描边、alpha 只 0/255。 |
| `needsRuntimeConfirm` | true=该尺寸/帧数含建议值，需要实机确认；false=尺寸由来源规格固定。 |
| `basis` | 依据说明：哪些数字来自同源文档、哪些是建议值。 |
| `notes` | 补充说明（可选）：同源字段、复用关系、不另请求的原因。 |

### 2.2 图例

- 优先级 `priority`：must_have = 首版必须有：F1 流程或界面直接依赖，素材到位前只能用程序占位色块/文字/占位图形。；defer = 可延后：首版可用程序绘制或复用现有素材占位，不阻塞 F1 可玩。
- 类别 `category`：boss = F1 层主 abyss_warden；elite = 精英变体（content-f1 eliteVariant）；projectile = 投射物；pickup = 拾取物；blessing_icon = 21 张祝福图标；touch_button = 触控按钮；vfx = 可延后特效
- 帧关系 `relation`：`base` = 首帧/基准姿态；`displacement` = 位移帧（与基准同姿态，只整体平移，常见 ±1 px）；`independent_pose` = 独立姿态（重新画的另一套姿态/形状，不是位移）；`single_frame` = 单帧静态。单帧项若标 `independent_pose` 表示「只有一帧的独立姿态、无动画」（如 Boss 施法姿态）。
- 基准格：16×16 px。`pixelSize.largerThanBaseTile = true` 表示需要比 16×16 更大的画布（Boss 32×32、剑气波 24×24、爆炸 48×48、交互按钮 48×48），原因见每项 `pixelSize.reason`。
- 调色板：只用 `assets/pixel/manifest.json` 的 27 色（如 `gold2 #f5c542`、`purple2 #8a6be0`、`cyan2 #6fe3f0`、`red2 #d94f4f`、`ink #14182a`）。
- `needsRuntimeConfirm = true`：该项含建议值（尺寸/帧数/帧间隔），需实机确认；`false`：尺寸由 flow-ui 规格固定。

### 2.3 硬约束（来自 docs/art/pixel-art-spec.md，只读引用）

- 调色板：只用 assets/pixel/manifest.json palette 的 27 色；需要新色须先由美术改规范与 manifest，不在本卡范围。
- 导出：PNG 8 位 RGBA、无隔行；alpha 只允许 0 或 255（禁止半透明/发光渐变/抗锯齿边）；角色/敌人/投射物/图标透明背景，图块与按钮圆面外透明；无预放大。
- 风格：整数像素绘制、1 px ink #14182a 描边、左上打光、无渐变/抖动/抗锯齿；只做整数倍放大（程序 imageSmoothingEnabled=false）。
- 命名：全小写下划线 <主体>_<动作或变体>_<帧号>.png；帧号从 0 连续不补零；单帧素材不带帧号；程序只从 manifest 读路径。
- 新目录：boss/、projectiles/、icons/、vfx/ 为本次建议新增目录（pickups/xp_gem.png、touch/btn_interact.png、enemies/*_elite_*.png 落在现有目录）；素材到位后由美术在 assets/pixel/manifest.json 登记路径/宽高/kind/frame/anchor 并更新 docs/art/pixel-art-spec.md；本卡不改 manifest 与 art-spec。
- 本卡只写需求：不修改已验收的 core-loop-and-numbers.md、tuning-v0.1.json、content-f1.json、content-f1.md、flow-ui-f1.json、flow-ui-f1.md，不写 game/、assets/、docs/art/。

## 3. 缺口清单总表

| # | id | 类别 | 素材 | 建议文件 | 像素尺寸 | 帧数 | 帧关系 | 优先级 |
|---|---|---|---|---|---|---|---|---|
| 1 | `boss_abyss_warden_idle` | Boss | F1 层主「深渊守卫」待机循环（2 帧） | `assets/pixel/boss/abyss_warden_idle_0.png`<br>`assets/pixel/boss/abyss_warden_idle_1.png` | 32×32（大于基准格） | 2 | 位移 | 首版必须有 |
| 2 | `boss_abyss_warden_cast` | Boss | F1 层主「深渊守卫」施法/蓄力姿态（1 帧，可延后） | `assets/pixel/boss/abyss_warden_cast_0.png` | 32×32（大于基准格） | 1 | 独立姿态 | 可延后 |
| 3 | `elite_slime` | 精英变体 | 精英史莱姆（普通史莱姆的精英变体，2 帧） | `assets/pixel/enemies/slime_elite_0.png`<br>`assets/pixel/enemies/slime_elite_1.png` | 16×16 | 2 | 位移 | 首版必须有 |
| 4 | `elite_skeleton_archer` | 精英变体 | 精英骸骨射手（skeleton_archer 的精英变体，2 帧） | `assets/pixel/enemies/skeleton_archer_elite_0.png`<br>`assets/pixel/enemies/skeleton_archer_elite_1.png` | 16×16 | 2 | 位移 | 首版必须有 |
| 5 | `proj_arrow_shortbow` | 投射物 | 短弓箭矢（玩家远程武器投射物） | `assets/pixel/projectiles/arrow_shortbow.png` | 16×16 | 1 | 单帧 | 首版必须有 |
| 6 | `proj_bolt_staff` | 投射物 | 法杖魔弹（玩家远程武器投射物） | `assets/pixel/projectiles/bolt_staff.png` | 16×16 | 1 | 单帧 | 首版必须有 |
| 7 | `proj_arrow_skeleton_archer` | 投射物 | 骸骨射手箭矢（敌方投射物） | `assets/pixel/projectiles/arrow_skeleton_archer.png` | 16×16 | 1 | 单帧 | 首版必须有 |
| 8 | `proj_orb_abyss_warden` | 投射物 | 深渊守卫弹幕圆弹（扇形 fan 与环形 ring 共用） | `assets/pixel/projectiles/orb_abyss_warden.png` | 16×16 | 1 | 单帧 | 首版必须有 |
| 9 | `proj_wave_sword` | 投射物 | 剑气波（稀有祝福「剑气纵横」r_sword_wave 的投射物） | `assets/pixel/projectiles/wave_sword.png` | 24×24（大于基准格） | 1 | 单帧 | 可延后 |
| 10 | `pickup_xp_gem` | 拾取物 | 经验珠（击杀敌人掉落的经验拾取物） | `assets/pixel/pickups/xp_gem.png` | 16×16 | 1 | 单帧 | 首版必须有 |
| 11 | `icon_c_sharp` | 祝福图标 | 祝福图标：利刃（c_sharp） | `assets/pixel/icons/blessing_c_sharp.png` | 16×16 | 1 | 单帧 | 首版必须有 |
| 12 | `icon_c_swift` | 祝福图标 | 祝福图标：疾攻（c_swift） | `assets/pixel/icons/blessing_c_swift.png` | 16×16 | 1 | 单帧 | 首版必须有 |
| 13 | `icon_c_boots` | 祝福图标 | 祝福图标：轻足（c_boots） | `assets/pixel/icons/blessing_c_boots.png` | 16×16 | 1 | 单帧 | 首版必须有 |
| 14 | `icon_c_vitality` | 祝福图标 | 祝福图标：体魄（c_vitality） | `assets/pixel/icons/blessing_c_vitality.png` | 16×16 | 1 | 单帧 | 首版必须有 |
| 15 | `icon_c_vamp` | 祝福图标 | 祝福图标：汲取（c_vamp） | `assets/pixel/icons/blessing_c_vamp.png` | 16×16 | 1 | 单帧 | 首版必须有 |
| 16 | `icon_c_crit` | 祝福图标 | 祝福图标：精准（c_crit） | `assets/pixel/icons/blessing_c_crit.png` | 16×16 | 1 | 单帧 | 首版必须有 |
| 17 | `icon_c_crit_dmg` | 祝福图标 | 祝福图标：弱点洞悉（c_crit_dmg） | `assets/pixel/icons/blessing_c_crit_dmg.png` | 16×16 | 1 | 单帧 | 首版必须有 |
| 18 | `icon_c_dash_cd` | 祝福图标 | 祝福图标：风步（c_dash_cd） | `assets/pixel/icons/blessing_c_dash_cd.png` | 16×16 | 1 | 单帧 | 首版必须有 |
| 19 | `icon_c_magnet` | 祝福图标 | 祝福图标：引力核心（c_magnet） | `assets/pixel/icons/blessing_c_magnet.png` | 16×16 | 1 | 单帧 | 首版必须有 |
| 20 | `icon_c_burn` | 祝福图标 | 祝福图标：余烬（c_burn） | `assets/pixel/icons/blessing_c_burn.png` | 16×16 | 1 | 单帧 | 首版必须有 |
| 21 | `icon_c_frost` | 祝福图标 | 祝福图标：霜痕（c_frost） | `assets/pixel/icons/blessing_c_frost.png` | 16×16 | 1 | 单帧 | 首版必须有 |
| 22 | `icon_c_pierce` | 祝福图标 | 祝福图标：贯穿（c_pierce） | `assets/pixel/icons/blessing_c_pierce.png` | 16×16 | 1 | 单帧 | 首版必须有 |
| 23 | `icon_r_multishot` | 祝福图标 | 祝福图标：多重弹幕（r_multishot） | `assets/pixel/icons/blessing_r_multishot.png` | 16×16 | 1 | 单帧 | 首版必须有 |
| 24 | `icon_r_sword_wave` | 祝福图标 | 祝福图标：剑气纵横（r_sword_wave） | `assets/pixel/icons/blessing_r_sword_wave.png` | 16×16 | 1 | 单帧 | 首版必须有 |
| 25 | `icon_r_dash_blast` | 祝福图标 | 祝福图标：残影爆破（r_dash_blast） | `assets/pixel/icons/blessing_r_dash_blast.png` | 16×16 | 1 | 单帧 | 首版必须有 |
| 26 | `icon_r_dash_slash` | 祝福图标 | 祝福图标：瞬身斩（r_dash_slash） | `assets/pixel/icons/blessing_r_dash_slash.png` | 16×16 | 1 | 单帧 | 首版必须有 |
| 27 | `icon_r_pyro_core` | 祝福图标 | 祝福图标：烈焰核心（r_pyro_core） | `assets/pixel/icons/blessing_r_pyro_core.png` | 16×16 | 1 | 单帧 | 首版必须有 |
| 28 | `icon_r_cryo_core` | 祝福图标 | 祝福图标：寒霜核心（r_cryo_core） | `assets/pixel/icons/blessing_r_cryo_core.png` | 16×16 | 1 | 单帧 | 首版必须有 |
| 29 | `icon_r_berserk` | 祝福图标 | 祝福图标：背水一战（r_berserk） | `assets/pixel/icons/blessing_r_berserk.png` | 16×16 | 1 | 单帧 | 首版必须有 |
| 30 | `icon_r_echo_strike` | 祝福图标 | 祝福图标：回响连击（r_echo_strike） | `assets/pixel/icons/blessing_r_echo_strike.png` | 16×16 | 1 | 单帧 | 首版必须有 |
| 31 | `icon_f_life_crystal` | 祝福图标 | 祝福图标：生命结晶（f_life_crystal） | `assets/pixel/icons/blessing_f_life_crystal.png` | 16×16 | 1 | 单帧 | 首版必须有 |
| 32 | `touch_btn_interact` | 触控按钮 | 触控「交互」情境按钮 btn_interact（48×48 素材） | `assets/pixel/touch/btn_interact.png` | 48×48（大于基准格） | 1 | 单帧 | 首版必须有 |
| 33 | `vfx_burn` | VFX 特效 | 灼烧状态指示火苗（2 帧，可延后） | `assets/pixel/vfx/burn_0.png`<br>`assets/pixel/vfx/burn_1.png` | 16×16 | 2 | 独立姿态 | 可延后 |
| 34 | `vfx_frost_mark` | VFX 特效 | 冰霜减速标记覆盖层（1 帧，可延后） | `assets/pixel/vfx/frost_mark.png` | 16×16 | 1 | 单帧 | 可延后 |
| 35 | `vfx_explosion` | VFX 特效 | 爆炸特效（3 帧，可延后） | `assets/pixel/vfx/explosion_0.png`<br>`assets/pixel/vfx/explosion_1.png`<br>`assets/pixel/vfx/explosion_2.png` | 48×48（大于基准格） | 3 | 独立姿态 | 可延后 |
| 36 | `vfx_shatter` | VFX 特效 | 碎冰特效（2 帧，可延后） | `assets/pixel/vfx/shatter_0.png`<br>`assets/pixel/vfx/shatter_1.png` | 16×16 | 2 | 独立姿态 | 可延后 |

## 4. 分类详表

### 4.1 Boss（boss）

#### `boss_abyss_warden_idle` — F1 层主「深渊守卫」待机循环（2 帧）

- **优先级**：首版必须有（`must_have`）
- **建议文件**：`assets/pixel/boss/abyss_warden_idle_0.png`（帧 0，base）；`assets/pixel/boss/abyss_warden_idle_1.png`（帧 1，displacement）
- **像素尺寸**：32×32（2.0×2.0 基准格）；是否需要更大画布：是。依据：Boss 碰撞半径 radiusPx=14（content-f1 bossF1.radiusPx）→ 直径 28 px；加四周 2 px 透明边距 = 32×32 画布（2×2 基准格），16×16 画不下；与 flow-ui 现有 32×32 占位色块同尺寸。
- **帧数**：2；**帧关系**：帧 0 = 基准姿态；帧 1 = 帧 0 整体上移 1 px 的位移帧（同一姿态，仅位移，不是独立姿态）。两帧交替循环。（`displacement`）
- **帧间隔**：500 ms/帧；**循环**：是
- **朝向**：正面朝下（面向镜头/玩家）；程序不翻转、不旋转。
- **锚点**：(16, 16) canvas_px；画布中心对齐 Boss 中心；绘制左上角 = (round(centerX)-16, round(centerY)-16)。出生时中心 = (168, 92)（flow-ui flow.boss.spawnCenterPx）。
- **素材到位前程序占位**：32×32 纯色块 #8a6be0（flow-ui worldObjects.boss 现行规定） —— 保持 flow-ui 现行占位：在 Boss 中心画 32×32 的 purple2 #8a6be0 实心色块；受击/阶段切换白闪由程序用白色遮罩叠加（现有敌人受击白闪同法），不新增素材。
- **画面说明（给美术）**：深渊守卫：披着破损紫袍的深渊看守者/浮空核心，正面朝下；主体约 26×28 px 居中（四周留 2 px 透明边），1 px ink #14182a 描边；主色 purple1 #4b348f / purple2 #8a6be0，胸口或眼部用 cyan2 #6fe3f0 或 gold2 #f5c542 做 2–4 px 发光核心；只用 27 色调色板，alpha 只 0/255。
- **同源设计 ID**：`{"bossId": "abyss_warden", "bossMoves": []}`
- **出处**：`flow-ui-f1.json` `/worldObjects/boss/note`（原文含「无 Boss 素材：用 32×32 占位色块（#8a6be0）」）；`content-f1.json` `/bossF1/id`（原文含「abyss_warden」）；`content-f1.json` `/bossF1/name`（原文含「深渊守卫」）；`content-f1.json` `/bossF1/radiusPx`；`flow-ui-f1.json` `/flow/boss/spawnTile`；`flow-ui-f1.json` `/flow/boss/spawnCenterPx`
- **建议值说明**：画布 32×32 由 radiusPx 14 与 flow-ui 32×32 占位推导；帧数 2、帧间隔 500 ms/帧、上移 1 px 是建议值（现有敌人帧间隔 300 ms/帧，Boss 放慢到 500 ms 更沉稳），需实机确认。（`needsRuntimeConfirm=true`）

#### `boss_abyss_warden_cast` — F1 层主「深渊守卫」施法/蓄力姿态（1 帧，可延后）

- **优先级**：可延后（`defer`）
- **建议文件**：`assets/pixel/boss/abyss_warden_cast_0.png`（帧 0，independent_pose）
- **像素尺寸**：32×32（2.0×2.0 基准格）；是否需要更大画布：是。依据：与待机同画布 32×32（Boss radiusPx=14 → 28 px + 2 px 边距），切换姿态时位置不跳。
- **帧数**：1；**帧关系**：单帧独立姿态：与 idle 帧 0 不是位移关系，而是另一套独立画法（双臂举起/核心外扩发光/法袍张开），轮廓必须与待机一眼可分。（`independent_pose`）
- **帧间隔**：无（单帧静态）；**循环**：否
- **朝向**：正面朝下（面向镜头）；程序不翻转。
- **锚点**：(16, 16) canvas_px；与 idle 相同：画布中心对齐 Boss 中心；切换帧不改位置。
- **素材到位前程序占位**：沿用 idle 帧或 32×32 #8a6be0 色块；冲锋预警靠程序绘制的地面红条 —— 素材到位前不切姿态：继续画 idle 帧/色块，charge 的 0.75 s 前摇由程序按 widthPx 26 绘制地面红色预警条表达（core-loop 已规定红条预警）。
- **画面说明（给美术）**：同一 Boss 的蓄力/施法姿态：核心放大并外扩 1–2 px 光晕（cyan2/gold2），双臂或法袍向两侧张开，整体轮廓比待机更宽；仍居中于 32×32 画布、1 px ink 描边、只用 27 色。
- **同源设计 ID**：`{"bossId": "abyss_warden", "bossMoves": ["charge"]}`
- **出处**：`content-f1.json` `/bossF1/phase1Loop/1/op`（原文含「charge」）；`content-f1.json` `/bossF1/phase1Loop/1/telegraphSec`；`flow-ui-f1.json` `/flow/boss/skillLoopRef`（原文含「content-f1.json bossF1.phase1Loop / phase2Loop」）
- **建议值说明**：1 帧、无动画时长是建议值；仅在 charge 的 telegraphSec=0.75 s 期间切换（content-f1 只给了 charge 前摇；fan/ring/summon 未定义前摇，不强制使用）。是否首版就接入由程序排期决定，故列为可延后。（`needsRuntimeConfirm=true`）
- **备注**：core-loop 描述阶段切换为「Boss 闪白光停止攻击与移动」，白闪用程序白色遮罩实现，不另需阶段/受击帧；content-f1 phase2Overrides 只改弹数/休息/移速，不要求二阶段专属外观。

### 4.2 精英变体（elite）

#### `elite_slime` — 精英史莱姆（普通史莱姆的精英变体，2 帧）

- **优先级**：首版必须有（`must_have`）
- **建议文件**：`assets/pixel/enemies/slime_elite_0.png`（帧 0，base）；`assets/pixel/enemies/slime_elite_1.png`（帧 1，displacement）
- **像素尺寸**：16×16（1.0×1.0 基准格）；是否需要更大画布：否（16×16 内）。依据：与普通版同 16×16 画布（1 基准格）；放大由程序按 radiusMult=1.25 绘制成 20×20 逻辑像素（content-f1 visualRule），素材本身不换大画布。
- **帧数**：2；**帧关系**：帧 0 = 基准姿态；帧 1 = 帧 0 整体上移 1 px 的位移帧（与普通史莱姆两帧的动画关系一致，不是独立姿态）。（`displacement`）
- **帧间隔**：300 ms/帧；**循环**：是
- **朝向**：朝右（素材默认朝向）；程序向左时只做水平翻转，不旋转。
- **锚点**：(0, 0) canvas_px；默认格子左上角；程序按 1.25× 放大为 20×20 后以碰撞圆心居中绘制（左上角 = round(cx)-10, round(cy)-10）。
- **素材到位前程序占位**：复用普通 slime_0/1 按 1.25× 最近邻放大 + 头顶程序绘制 3×2 px gold2 #f5c542 标记 —— 素材到位前：用现有 assets/pixel/enemies/slime_0.png / slime_1.png 按 1.25× 最近邻放大绘制，并在精灵上方用 fillRect 画 3×2 px 的 gold2 #f5c542 标记区分精英；不使用新素材。
- **画面说明（给美术）**：普通史莱姆的精英版：保持圆顶绿块轮廓，改「紫金」配色——精英调色板（本清单建议，仅用 27 色）：主体主色换 purple2 #8a6be0、暗部 purple1 #4b348f，眼睛/裂纹换 gold2 #f5c542，头顶加 3–5 px 宽 gold2 #f5c542 小冠；保留普通版轮廓与 1 px ink 描边，使「轮廓 + 配色」双区分。 体型仍填满 16×16 内的约 12×12 px，四周留透明边。
- **同源设计 ID**：`{"enemyId": "slime", "variant": "elite"}`
- **出处**：`content-f1.json` `/eliteVariant/visualRule`（原文含「精灵绘制放大 radiusMult 倍并切换精英调色板」）；`content-f1.json` `/eliteVariant/applicableBaseEnemiesF1`；`content-f1.json` `/eliteVariant/radiusMult`；`tuning-v0.1.json` `/enemies/0/id`（原文含「slime」）；`flow-ui-f1.json` `/enemySprites/slime/frameMs`
- **建议值说明**：16×16 画布、2 帧、300 ms/帧与普通版同源；1.25× 最近邻放大到 20×20 会产生不等宽像素，观感需实机确认（备选：美术改出 20×20 原生画布、程序按 1× 画，画面尺寸不变，需 lead/程序确认）。（`needsRuntimeConfirm=true`）

#### `elite_skeleton_archer` — 精英骸骨射手（skeleton_archer 的精英变体，2 帧）

- **优先级**：首版必须有（`must_have`）
- **建议文件**：`assets/pixel/enemies/skeleton_archer_elite_0.png`（帧 0，base）；`assets/pixel/enemies/skeleton_archer_elite_1.png`（帧 1，displacement）
- **像素尺寸**：16×16（1.0×1.0 基准格）；是否需要更大画布：否（16×16 内）。依据：与普通版同 16×16 画布（1 基准格）；放大由程序按 radiusMult=1.25 绘制成 20×20 逻辑像素（content-f1 visualRule），素材本身不换大画布。
- **帧数**：2；**帧关系**：帧 0 = 基准姿态；帧 1 = 帧 0 整体下沉 1 px 的位移帧（与普通骷髅两帧的动画关系一致，不是独立姿态）。（`displacement`）
- **帧间隔**：300 ms/帧；**循环**：是
- **朝向**：朝右（素材默认朝向）；程序向左时只做水平翻转，不旋转。
- **锚点**：(0, 0) canvas_px；默认格子左上角；程序按 1.25× 放大为 20×20 后以碰撞圆心居中绘制（左上角 = round(cx)-10, round(cy)-10）。
- **素材到位前程序占位**：复用普通 skeleton_0/1 按 1.25× 最近邻放大 + 头顶程序绘制 3×2 px gold2 #f5c542 标记 —— 素材到位前：用现有 assets/pixel/enemies/skeleton_0.png / skeleton_1.png（manifest enemy 字段为 skeleton，对应 tuning 的 skeleton_archer）按 1.25× 最近邻放大绘制，并在精灵上方用 fillRect 画 3×2 px 的 gold2 #f5c542 标记区分精英；不使用新素材。
- **画面说明（给美术）**：普通骸骨射手的精英版：保持骨白竖条人形与弓的轮廓，改「紫金」配色——精英调色板（本清单建议，仅用 27 色）：主体主色换 purple2 #8a6be0、暗部 purple1 #4b348f，眼睛/裂纹换 gold2 #f5c542，头顶加 3–5 px 宽 gold2 #f5c542 小冠；保留普通版轮廓与 1 px ink 描边，使「轮廓 + 配色」双区分。 弓可换 gold2 弓弦；仍朝右。
- **同源设计 ID**：`{"enemyId": "skeleton_archer", "variant": "elite"}`
- **出处**：`content-f1.json` `/eliteVariant/visualRule`（原文含「精灵绘制放大 radiusMult 倍并切换精英调色板」）；`content-f1.json` `/eliteVariant/applicableBaseEnemiesF1`；`content-f1.json` `/eliteVariant/radiusMult`；`tuning-v0.1.json` `/enemies/2/id`（原文含「skeleton_archer」）；`flow-ui-f1.json` `/enemySprites/skeleton_archer/frameMs`
- **建议值说明**：16×16 画布、2 帧、300 ms/帧与普通版同源；1.25× 最近邻放大到 20×20 的观感需实机确认（同上备选 20×20 原生画布）。（`needsRuntimeConfirm=true`）
- **备注**：content-f1 eliteVariant.applicableBaseEnemiesF1 只有 slime 与 skeleton_archer；蝙蝠 bat 不适用精英变体，故不请求 bat 精英素材。

### 4.3 投射物（projectile）

#### `proj_arrow_shortbow` — 短弓箭矢（玩家远程武器投射物）

- **优先级**：首版必须有（`must_have`）
- **建议文件**：`assets/pixel/projectiles/arrow_shortbow.png`（帧 0，single_frame）
- **像素尺寸**：16×16（1.0×1.0 基准格）；是否需要更大画布：否（16×16 内）。依据：1 基准格 16×16 画布；箭体约 12×4 px 居中，四周透明（程序 projectileRadiusPx=3，命中半径 3 px）。
- **帧数**：1；**帧关系**：单帧静态（无动画）。飞行方向由程序旋转表达，不做多朝向帧。（`single_frame`）
- **帧间隔**：无（单帧静态）；**循环**：否
- **朝向**：素材朝右（0°，箭尖指向 +x）；程序以飞行方向 atan2(vy,vx) 绕锚点旋转（最近邻、imageSmoothingEnabled=false），向左时等价于旋转 180°。
- **锚点**：(8, 8) canvas_px；几何中心；旋转中心与弹体中心 (round(x), round(y)) 对齐，绘制前 translate 到弹体中心再 rotate。
- **素材到位前程序占位**：保持现有程序占位：24/骨色像素箭矢（#14182a 底 + #a89f7d 箭杆 + #f5c542 箭头） —— game/src/game/renderer.ts 的 drawProjectiles 现用 fillRect 按飞行方向画 5×5 ink 底 + 3×3 骨色箭杆 + 3×3 gold2 箭头；素材到位前不改，不新增占位素材。
- **画面说明（给美术）**：玩家短弓箭：细长木杆（wood2 #9a6b3f）+ 箭尖 gold2 #f5c542 或 steel2 #c8d4e6 + 尾羽 white #f4f6fb；1 px ink 描边；朝右；亮度高于敌方箭，便于区分敌我。
- **同源设计 ID**：`{"weaponId": "shortbow"}`
- **出处**：`tuning-v0.1.json` `/weapons/1/id`（原文含「shortbow」）；`tuning-v0.1.json` `/weapons/1/projectileSpeedPx`；`tuning-v0.1.json` `/weapons/1/maxRangePx`；`content-f1.json` `/blessings/12/effects/0/op`（原文含「multishotFan」）
- **建议值说明**：16×16 画布、可见箭体 12×4 px 为建议值（碰撞半径 3 px 来自程序 PATTERN_PARAMS.projectileRadiusPx）；旋转绘制方式需实机确认（美术规范原写「不旋转（翻转除外）」，旋转弹体是本卡提出的例外，需程序确认）。（`needsRuntimeConfirm=true`）
- **备注**：r_multishot（多重弹幕）追加的弹体复用本素材，不另请求；c_pierce（贯穿）只改穿透次数，不改外观。

#### `proj_bolt_staff` — 法杖魔弹（玩家远程武器投射物）

- **优先级**：首版必须有（`must_have`）
- **建议文件**：`assets/pixel/projectiles/bolt_staff.png`（帧 0，single_frame）
- **像素尺寸**：16×16（1.0×1.0 基准格）；是否需要更大画布：否（16×16 内）。依据：1 基准格 16×16 画布；弹体约 8×8 px 居中（圆/菱形光弹），四周透明。
- **帧数**：1；**帧关系**：单帧静态（无动画）。法杖溅射范围（splashRadiusPx=28）由程序绘制范围环表达，不靠素材帧。（`single_frame`）
- **帧间隔**：无（单帧静态）；**循环**：否
- **朝向**：素材朝右（0°）；弹体近似中心对称，程序可按飞行方向旋转（旋转后观感不变）。
- **锚点**：(8, 8) canvas_px；几何中心；与弹体中心 (round(x), round(y)) 对齐。
- **素材到位前程序占位**：沿用现有程序占位（与敌方箭矢同一套 24/骨色像素箭矢），或改用 8×8 紫色方块 —— 素材到位前保持 renderer.ts drawProjectiles 现有 fillRect 箭矢占位；如需与短弓区分，可在弹体中心叠 3×3 purple2 #8a6be0 方块（程序绘制，不新增素材）。
- **画面说明（给美术）**：法杖魔弹：菱形/圆形光弹约 8×8 px，芯 white #f4f6fb 或 cyan2 #6fe3f0，外圈 purple2 #8a6be0 / cyan1 #2b7a9b，1 px ink 描边；与短弓箭矢（木杆金尖）一眼可分。
- **同源设计 ID**：`{"weaponId": "staff"}`
- **出处**：`tuning-v0.1.json` `/weapons/2/id`（原文含「staff」）；`tuning-v0.1.json` `/weapons/2/projectileSpeedPx`；`tuning-v0.1.json` `/weapons/2/maxRangePx`；`tuning-v0.1.json` `/weapons/2/splashRadiusPx`
- **建议值说明**：16×16 画布、8×8 可见弹体为建议值；旋转方式同 shortbow 需实机确认。（`needsRuntimeConfirm=true`）

#### `proj_arrow_skeleton_archer` — 骸骨射手箭矢（敌方投射物）

- **优先级**：首版必须有（`must_have`）
- **建议文件**：`assets/pixel/projectiles/arrow_skeleton_archer.png`（帧 0，single_frame）
- **像素尺寸**：16×16（1.0×1.0 基准格）；是否需要更大画布：否（16×16 内）。依据：1 基准格 16×16 画布；箭体约 11×4 px 居中，四周透明（与玩家箭同量级，命中半径沿用程序 projectileRadiusPx=3）。
- **帧数**：1；**帧关系**：单帧静态（无动画）。（`single_frame`）
- **帧间隔**：无（单帧静态）；**循环**：否
- **朝向**：素材朝右（0°）；程序按飞行方向 atan2(vy,vx) 绕锚点旋转（最近邻）。
- **锚点**：(8, 8) canvas_px；几何中心；与弹体中心 (round(x), round(y)) 对齐。
- **素材到位前程序占位**：保持现有程序占位：24/骨色像素箭矢（#14182a 底 + #a89f7d 箭杆 + #f5c542 箭头） —— 素材到位前保持 renderer.ts drawProjectiles 现有占位；敌方箭与玩家箭暂时同形。
- **画面说明（给美术）**：骸骨射手的骨箭：骨白 bone2 #e8e2c8 / bone1 #a89f7d 箭杆 + red1 #8f2a3a 或 red2 #d94f4f 箭尖 + 1 px ink 描边，朝右；整体比玩家箭暗、偏红，便于敌我区分。
- **同源设计 ID**：`{"enemyId": "skeleton_archer"}`
- **出处**：`tuning-v0.1.json` `/enemies/2/id`（原文含「skeleton_archer」）；`tuning-v0.1.json` `/enemies/2/attack/kind`（原文含「shot」）；`tuning-v0.1.json` `/enemies/2/attack/projectileSpeedPx`；`tuning-v0.1.json` `/enemies/2/attack/projectileCount`；`tuning-v0.1.json` `/enemies/2/attack/windupSec`
- **建议值说明**：16×16 画布、可见箭体 11×4 px 为建议值；旋转方式需实机确认。（`needsRuntimeConfirm=true`）

#### `proj_orb_abyss_warden` — 深渊守卫弹幕圆弹（扇形 fan 与环形 ring 共用）

- **优先级**：首版必须有（`must_have`）
- **建议文件**：`assets/pixel/projectiles/orb_abyss_warden.png`（帧 0，single_frame）
- **像素尺寸**：16×16（1.0×1.0 基准格）；是否需要更大画布：否（16×16 内）。依据：1 基准格 16×16 画布；可见圆弹 8×8 px 居中（core-loop 规定 Boss 圆弹半径 4 px → 直径 8 px），四周透明。
- **帧数**：1；**帧关系**：单帧静态（无动画）。弹数变化（fan 5→7、ring 12）只改生成数量，不换素材。（`single_frame`）
- **帧间隔**：无（单帧静态）；**循环**：否
- **朝向**：无方向（圆形对称）：程序不旋转、不翻转。
- **锚点**：(8, 8) canvas_px；圆心；与弹体中心 (round(x), round(y)) 对齐，绘制左上角 = (round(x)-8, round(y)-8)。
- **素材到位前程序占位**：程序绘制 8×8 圆弹：ink 底 + purple2 #8a6be0 外圈 + cyan2 #6fe3f0 芯（fillRect 像素圆） —— 素材到位前由程序按半径 4 px 画像素圆：3×3 中心 cyan2 #6fe3f0、外圈 purple2 #8a6be0、1 px ink #14182a 描边；不新增占位素材。
- **画面说明（给美术）**：深渊守卫的弹幕圆弹：8×8 px 像素圆，芯 cyan2 #6fe3f0 或 white #f4f6fb，外圈 purple2 #8a6be0 / purple1 #4b348f，1 px ink 描边；高对比、在暗色地面上必须一眼看清（这是玩家要闪避的主要威胁）。
- **同源设计 ID**：`{"bossId": "abyss_warden", "bossMoves": ["fan", "ring"]}`
- **出处**：`content-f1.json` `/bossF1/phase1Loop/0/op`（原文含「fan」）；`content-f1.json` `/bossF1/phase1Loop/0/count`；`content-f1.json` `/bossF1/phase1Loop/2/op`（原文含「ring」）；`content-f1.json` `/bossF1/phase1Loop/2/count`；`content-f1.json` `/bossF1/phase2Loop/0/count`；`content-f1.json` `/bossF1/phase2Loop/2/count`
- **建议值说明**：16×16 画布为建议值；8×8 可见圆弹由 core-loop「圆弹（弹半径 4 px）」固定，需与程序现有弹体碰撞半径核对后实机确认。（`needsRuntimeConfirm=true`）
- **备注**：core-loop：fan 朝玩家方向均布 count 颗、ring 自中心 360° 均布；两者同一素材。

#### `proj_wave_sword` — 剑气波（稀有祝福「剑气纵横」r_sword_wave 的投射物）

- **优先级**：可延后（`defer`）
- **建议文件**：`assets/pixel/projectiles/wave_sword.png`（帧 0，single_frame）
- **像素尺寸**：24×24（1.5×1.5 基准格）；是否需要更大画布：是。依据：宽 widthPx=18 px（垂直飞行方向的月牙宽度）> 16 px 基准格，16×16 画不下 → 24×24 画布（1.5×1.5 基准格），月牙可见部分约 10 px（沿飞行方向）×18–20 px（垂直方向）居中，四周透明。
- **帧数**：1；**帧关系**：单帧静态（无动画）；飞行 110 px 后消失，程序可逐帧降低可见度/裁剪尾部（不改素材）。（`single_frame`）
- **帧间隔**：无（单帧静态）；**循环**：否
- **朝向**：素材朝右（0°，月牙凸面指向 +x 飞行方向）；程序按 atan2(vy,vx) 绕锚点旋转（最近邻），向下/斜向发射时同样旋转。
- **锚点**：(12, 12) canvas_px；画布中心 = 月牙几何中心；与剑气碰撞盒中心对齐后按飞行方向旋转。
- **素材到位前程序占位**：程序按现有挥砍弧线画法绘制白色月牙（#f4f6fb/#c8d4e6 像素点弧） —— 素材到位前：复用 renderer.ts drawSlashes 的像素点弧线画法，在剑气位置画一道 18 px 宽的白/钢色月牙并随飞行前进；不新增占位素材。
- **画面说明（给美术）**：剑气波：月牙形能量弧，外缘 white #f4f6fb，内缘 cyan2 #6fe3f0 / steel2 #c8d4e6，1 px ink 描边；月牙厚度 3–4 px、两端尖；只用 27 色、alpha 只 0/255。
- **同源设计 ID**：`{"blessingId": "r_sword_wave", "effectOps": ["spawnWaveProjectile"]}`
- **出处**：`tuning-v0.1.json` `/blessings/13/id`（原文含「r_sword_wave」）；`content-f1.json` `/blessings/13/effects/0/op`（原文含「spawnWaveProjectile」）；`content-f1.json` `/blessings/13/effects/0/rangePx`；`content-f1.json` `/blessings/13/effects/0/widthPx`；`content-f1.json` `/blessings/13/effects/0/pierce`
- **建议值说明**：24×24 画布由 widthPx 18 推导（需大于 16）；月牙具体 10×18–20 px 与旋转方式为建议值，需实机确认。（`needsRuntimeConfirm=true`）
- **备注**：r_sword_wave 仅近战武器（长剑/双刃）可出（tuning reqWeaponType=melee）；只有拿到该稀有祝福才会出现，首版可先用程序月牙弧线占位，故列为可延后。

### 4.4 拾取物（pickup）

#### `pickup_xp_gem` — 经验珠（击杀敌人掉落的经验拾取物）

- **优先级**：首版必须有（`must_have`）
- **建议文件**：`assets/pixel/pickups/xp_gem.png`（帧 0，single_frame）
- **像素尺寸**：16×16（1.0×1.0 基准格）；是否需要更大画布：否（16×16 内）。依据：与现有 pickups/coin.png、heart.png 同 16×16 画布（1 基准格），透明背景、图案居中约 8–10 px。
- **帧数**：1；**帧关系**：单帧静态（无动画）；磁吸飞行由程序移动位置表达。（`single_frame`）
- **帧间隔**：无（单帧静态）；**循环**：否
- **朝向**：无方向（正面图标）。
- **锚点**：(0, 0) canvas_px；默认格子左上角（与现有 16×16 拾取物一致）；程序以格子中心居中绘制。
- **素材到位前程序占位**：保持现有程序占位：cyan2/cyan1 像素菱形 —— game/src/game/renderer.ts 现用 cyan2 #6fe3f0 / cyan1 #2b7a9b 像素菱形占位（源码注释已声明「assets/pixel 暂无独立经验珠素材」）；素材到位前不改。
- **画面说明（给美术）**：经验珠：菱形小宝石约 8×10 px，芯 white #f4f6fb 或 cyan2 #6fe3f0，边 cyan2 #6fe3f0 / cyan1 #2b7a9b，1 px ink 描边；与金币（gold2 圆）、血珠（heart.png 红心）颜色和轮廓都要区分。
- **同源设计 ID**：`{"pickupId": "xp"}`
- **出处**：`flow-ui-f1.json` `/flow/roomClear/sequence/1`（原文含「经验珠」）；`flow-ui-f1.json` `/flow/roomClear/sequence/3`（原文含「每颗经验珠按面值加到 xp」）；`flow-ui-f1.json` `/flow/roomClear/bloodOrbPersist`（原文含「血珠留在当前房间内直到被拾取或离开房间」）
- **建议值说明**：16×16 画布、单帧、图案 8×10 px 为建议值；flow-ui 只在流程文字中引用「经验珠」而未给 asset 字段，本项按 roomClear 掉落物补列为缺口，尺寸需与程序现有经验珠渲染核对。（`needsRuntimeConfirm=true`）
- **备注**：金币用现有 pickups/coin.png、血珠用现有 pickups/heart.png（flow-ui worldObjects），不重复请求。

### 4.5 祝福图标（blessing_icon）

#### `icon_c_sharp` — 祝福图标：利刃（c_sharp）

- **优先级**：首版必须有（`must_have`）
- **建议文件**：`assets/pixel/icons/blessing_c_sharp.png`（帧 0，single_frame）
- **像素尺寸**：16×16（1.0×1.0 基准格）；是否需要更大画布：否（16×16 内）。依据：16×16 素材画布（1 基准格）；卡面 icon rectInCard [24,37,32,32] 为 32×32 逻辑像素，素材按 2× 整数倍放大绘制正好填满（与 art-spec「只整数倍放大」一致，core-loop 亦写「中央像素图标（32×32 px 放大 2 倍）」）。
- **帧数**：1；**帧关系**：单帧静态图标（无动画）。（`single_frame`）
- **帧间隔**：无（单帧静态）；**循环**：否
- **朝向**：无方向（正面图标）。
- **锚点**：(0, 0) canvas_px；默认左上角；程序把 16×16 画布按 2× 绘制进卡面 icon rect [24,37,32,32]（相对卡片左上角）。
- **素材到位前程序占位**：标签主色 32×32 色块（flow-ui 现行占位，程序绘制） —— 素材到位前保持 flow-ui 现行占位：在卡面 icon rect [24,37,32,32] 内画 32×32 的标签主色色块（程序绘制，不用素材）。
- **画面说明（给美术）**：16×16 像素图标，单主体居中、1 px ink #14182a 描边、只用 27 色；图案：斜置剑刃（右下→左上）+ 右上小「+」号表示伤害提升；建议主色：steel2 #c8d4e6 剑身，gold2 #f5c542 剑柄/加号。同一标签的图标可共享主色，但 21 张图形状必须彼此可辨（不可只靠颜色区分）。标签：攻击；稀有度：普通。
- **同源设计 ID**：`{"blessingId": "c_sharp"}`
- **出处**：`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/note`（原文含「无专属祝福图标素材：用标签主色 32×32 色块（程序绘制）」）；`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/rectInCard`；`tuning-v0.1.json` `/blessings/0/id`（原文含「c_sharp」）；`tuning-v0.1.json` `/blessings/0/name`（原文含「利刃」）
- **建议值说明**：16×16 源画布 + 2× 显示为建议值（flow-ui 只固定卡面 rect 32×32 逻辑像素；若实机觉得 16×16 表达力不足，备选 32×32 原生 1×，需 lead/程序确认）；帧数 1 由静态图标性质决定。（`needsRuntimeConfirm=true`）
- **备注**：tags=['攻击']；maxStar=3；baseWeight=100；reqWeaponType=any；exclusiveGroup=None；pool=common（全部来自 tuning-v0.1.json blessings[0]）。

#### `icon_c_swift` — 祝福图标：疾攻（c_swift）

- **优先级**：首版必须有（`must_have`）
- **建议文件**：`assets/pixel/icons/blessing_c_swift.png`（帧 0，single_frame）
- **像素尺寸**：16×16（1.0×1.0 基准格）；是否需要更大画布：否（16×16 内）。依据：16×16 素材画布（1 基准格）；卡面 icon rectInCard [24,37,32,32] 为 32×32 逻辑像素，素材按 2× 整数倍放大绘制正好填满（与 art-spec「只整数倍放大」一致，core-loop 亦写「中央像素图标（32×32 px 放大 2 倍）」）。
- **帧数**：1；**帧关系**：单帧静态图标（无动画）。（`single_frame`）
- **帧间隔**：无（单帧静态）；**循环**：否
- **朝向**：无方向（正面图标）。
- **锚点**：(0, 0) canvas_px；默认左上角；程序把 16×16 画布按 2× 绘制进卡面 icon rect [24,37,32,32]（相对卡片左上角）。
- **素材到位前程序占位**：标签主色 32×32 色块（flow-ui 现行占位，程序绘制） —— 素材到位前保持 flow-ui 现行占位：在卡面 icon rect [24,37,32,32] 内画 32×32 的标签主色色块（程序绘制，不用素材）。
- **画面说明（给美术）**：16×16 像素图标，单主体居中、1 px ink #14182a 描边、只用 27 色；图案：剑刃 + 左侧两道速度横线（攻速提升）；建议主色：steel2 #c8d4e6 剑身，cyan2 #6fe3f0 速度线。同一标签的图标可共享主色，但 21 张图形状必须彼此可辨（不可只靠颜色区分）。标签：攻击；稀有度：普通。
- **同源设计 ID**：`{"blessingId": "c_swift"}`
- **出处**：`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/note`（原文含「无专属祝福图标素材：用标签主色 32×32 色块（程序绘制）」）；`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/rectInCard`；`tuning-v0.1.json` `/blessings/1/id`（原文含「c_swift」）；`tuning-v0.1.json` `/blessings/1/name`（原文含「疾攻」）
- **建议值说明**：16×16 源画布 + 2× 显示为建议值（flow-ui 只固定卡面 rect 32×32 逻辑像素；若实机觉得 16×16 表达力不足，备选 32×32 原生 1×，需 lead/程序确认）；帧数 1 由静态图标性质决定。（`needsRuntimeConfirm=true`）
- **备注**：tags=['攻击']；maxStar=3；baseWeight=100；reqWeaponType=any；exclusiveGroup=None；pool=common（全部来自 tuning-v0.1.json blessings[1]）。

#### `icon_c_boots` — 祝福图标：轻足（c_boots）

- **优先级**：首版必须有（`must_have`）
- **建议文件**：`assets/pixel/icons/blessing_c_boots.png`（帧 0，single_frame）
- **像素尺寸**：16×16（1.0×1.0 基准格）；是否需要更大画布：否（16×16 内）。依据：16×16 素材画布（1 基准格）；卡面 icon rectInCard [24,37,32,32] 为 32×32 逻辑像素，素材按 2× 整数倍放大绘制正好填满（与 art-spec「只整数倍放大」一致，core-loop 亦写「中央像素图标（32×32 px 放大 2 倍）」）。
- **帧数**：1；**帧关系**：单帧静态图标（无动画）。（`single_frame`）
- **帧间隔**：无（单帧静态）；**循环**：否
- **朝向**：无方向（正面图标）。
- **锚点**：(0, 0) canvas_px；默认左上角；程序把 16×16 画布按 2× 绘制进卡面 icon rect [24,37,32,32]（相对卡片左上角）。
- **素材到位前程序占位**：标签主色 32×32 色块（flow-ui 现行占位，程序绘制） —— 素材到位前保持 flow-ui 现行占位：在卡面 icon rect [24,37,32,32] 内画 32×32 的标签主色色块（程序绘制，不用素材）。
- **画面说明（给美术）**：16×16 像素图标，单主体居中、1 px ink #14182a 描边、只用 27 色；图案：侧视靴子 + 下方两颗尘点（移速提升）；建议主色：wood2 #9a6b3f 靴身，cyan2 #6fe3f0 尘点。同一标签的图标可共享主色，但 21 张图形状必须彼此可辨（不可只靠颜色区分）。标签：机动；稀有度：普通。
- **同源设计 ID**：`{"blessingId": "c_boots"}`
- **出处**：`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/note`（原文含「无专属祝福图标素材：用标签主色 32×32 色块（程序绘制）」）；`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/rectInCard`；`tuning-v0.1.json` `/blessings/2/id`（原文含「c_boots」）；`tuning-v0.1.json` `/blessings/2/name`（原文含「轻足」）
- **建议值说明**：16×16 源画布 + 2× 显示为建议值（flow-ui 只固定卡面 rect 32×32 逻辑像素；若实机觉得 16×16 表达力不足，备选 32×32 原生 1×，需 lead/程序确认）；帧数 1 由静态图标性质决定。（`needsRuntimeConfirm=true`）
- **备注**：tags=['机动']；maxStar=3；baseWeight=90；reqWeaponType=any；exclusiveGroup=None；pool=common（全部来自 tuning-v0.1.json blessings[2]）。

#### `icon_c_vitality` — 祝福图标：体魄（c_vitality）

- **优先级**：首版必须有（`must_have`）
- **建议文件**：`assets/pixel/icons/blessing_c_vitality.png`（帧 0，single_frame）
- **像素尺寸**：16×16（1.0×1.0 基准格）；是否需要更大画布：否（16×16 内）。依据：16×16 素材画布（1 基准格）；卡面 icon rectInCard [24,37,32,32] 为 32×32 逻辑像素，素材按 2× 整数倍放大绘制正好填满（与 art-spec「只整数倍放大」一致，core-loop 亦写「中央像素图标（32×32 px 放大 2 倍）」）。
- **帧数**：1；**帧关系**：单帧静态图标（无动画）。（`single_frame`）
- **帧间隔**：无（单帧静态）；**循环**：否
- **朝向**：无方向（正面图标）。
- **锚点**：(0, 0) canvas_px；默认左上角；程序把 16×16 画布按 2× 绘制进卡面 icon rect [24,37,32,32]（相对卡片左上角）。
- **素材到位前程序占位**：标签主色 32×32 色块（flow-ui 现行占位，程序绘制） —— 素材到位前保持 flow-ui 现行占位：在卡面 icon rect [24,37,32,32] 内画 32×32 的标签主色色块（程序绘制，不用素材）。
- **画面说明（给美术）**：16×16 像素图标，单主体居中、1 px ink #14182a 描边、只用 27 色；图案：实心心形 + 中央「+」号（最大生命提升）；建议主色：green2 #58d68d 心形，white #f4f6fb 加号。同一标签的图标可共享主色，但 21 张图形状必须彼此可辨（不可只靠颜色区分）。标签：生存；稀有度：普通。
- **同源设计 ID**：`{"blessingId": "c_vitality"}`
- **出处**：`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/note`（原文含「无专属祝福图标素材：用标签主色 32×32 色块（程序绘制）」）；`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/rectInCard`；`tuning-v0.1.json` `/blessings/3/id`（原文含「c_vitality」）；`tuning-v0.1.json` `/blessings/3/name`（原文含「体魄」）
- **建议值说明**：16×16 源画布 + 2× 显示为建议值（flow-ui 只固定卡面 rect 32×32 逻辑像素；若实机觉得 16×16 表达力不足，备选 32×32 原生 1×，需 lead/程序确认）；帧数 1 由静态图标性质决定。（`needsRuntimeConfirm=true`）
- **备注**：tags=['生存']；maxStar=3；baseWeight=100；reqWeaponType=any；exclusiveGroup=None；pool=common（全部来自 tuning-v0.1.json blessings[3]）。

#### `icon_c_vamp` — 祝福图标：汲取（c_vamp）

- **优先级**：首版必须有（`must_have`）
- **建议文件**：`assets/pixel/icons/blessing_c_vamp.png`（帧 0，single_frame）
- **像素尺寸**：16×16（1.0×1.0 基准格）；是否需要更大画布：否（16×16 内）。依据：16×16 素材画布（1 基准格）；卡面 icon rectInCard [24,37,32,32] 为 32×32 逻辑像素，素材按 2× 整数倍放大绘制正好填满（与 art-spec「只整数倍放大」一致，core-loop 亦写「中央像素图标（32×32 px 放大 2 倍）」）。
- **帧数**：1；**帧关系**：单帧静态图标（无动画）。（`single_frame`）
- **帧间隔**：无（单帧静态）；**循环**：否
- **朝向**：无方向（正面图标）。
- **锚点**：(0, 0) canvas_px；默认左上角；程序把 16×16 画布按 2× 绘制进卡面 icon rect [24,37,32,32]（相对卡片左上角）。
- **素材到位前程序占位**：标签主色 32×32 色块（flow-ui 现行占位，程序绘制） —— 素材到位前保持 flow-ui 现行占位：在卡面 icon rect [24,37,32,32] 内画 32×32 的标签主色色块（程序绘制，不用素材）。
- **画面说明（给美术）**：16×16 像素图标，单主体居中、1 px ink #14182a 描边、只用 27 色；图案：心形 + 右侧滴落血滴（击杀回血）；建议主色：red2 #d94f4f 心形与血滴，red3 #f2a08a 高光。同一标签的图标可共享主色，但 21 张图形状必须彼此可辨（不可只靠颜色区分）。标签：生存；稀有度：普通。
- **同源设计 ID**：`{"blessingId": "c_vamp"}`
- **出处**：`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/note`（原文含「无专属祝福图标素材：用标签主色 32×32 色块（程序绘制）」）；`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/rectInCard`；`tuning-v0.1.json` `/blessings/4/id`（原文含「c_vamp」）；`tuning-v0.1.json` `/blessings/4/name`（原文含「汲取」）
- **建议值说明**：16×16 源画布 + 2× 显示为建议值（flow-ui 只固定卡面 rect 32×32 逻辑像素；若实机觉得 16×16 表达力不足，备选 32×32 原生 1×，需 lead/程序确认）；帧数 1 由静态图标性质决定。（`needsRuntimeConfirm=true`）
- **备注**：tags=['生存']；maxStar=3；baseWeight=90；reqWeaponType=any；exclusiveGroup=None；pool=common（全部来自 tuning-v0.1.json blessings[4]）。

#### `icon_c_crit` — 祝福图标：精准（c_crit）

- **优先级**：首版必须有（`must_have`）
- **建议文件**：`assets/pixel/icons/blessing_c_crit.png`（帧 0，single_frame）
- **像素尺寸**：16×16（1.0×1.0 基准格）；是否需要更大画布：否（16×16 内）。依据：16×16 素材画布（1 基准格）；卡面 icon rectInCard [24,37,32,32] 为 32×32 逻辑像素，素材按 2× 整数倍放大绘制正好填满（与 art-spec「只整数倍放大」一致，core-loop 亦写「中央像素图标（32×32 px 放大 2 倍）」）。
- **帧数**：1；**帧关系**：单帧静态图标（无动画）。（`single_frame`）
- **帧间隔**：无（单帧静态）；**循环**：否
- **朝向**：无方向（正面图标）。
- **锚点**：(0, 0) canvas_px；默认左上角；程序把 16×16 画布按 2× 绘制进卡面 icon rect [24,37,32,32]（相对卡片左上角）。
- **素材到位前程序占位**：标签主色 32×32 色块（flow-ui 现行占位，程序绘制） —— 素材到位前保持 flow-ui 现行占位：在卡面 icon rect [24,37,32,32] 内画 32×32 的标签主色色块（程序绘制，不用素材）。
- **画面说明（给美术）**：16×16 像素图标，单主体居中、1 px ink #14182a 描边、只用 27 色；图案：十字准星 + 中心点（暴击率提升）；建议主色：gold2 #f5c542 准星，white #f4f6fb 中心点。同一标签的图标可共享主色，但 21 张图形状必须彼此可辨（不可只靠颜色区分）。标签：暴击；稀有度：普通。
- **同源设计 ID**：`{"blessingId": "c_crit"}`
- **出处**：`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/note`（原文含「无专属祝福图标素材：用标签主色 32×32 色块（程序绘制）」）；`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/rectInCard`；`tuning-v0.1.json` `/blessings/5/id`（原文含「c_crit」）；`tuning-v0.1.json` `/blessings/5/name`（原文含「精准」）
- **建议值说明**：16×16 源画布 + 2× 显示为建议值（flow-ui 只固定卡面 rect 32×32 逻辑像素；若实机觉得 16×16 表达力不足，备选 32×32 原生 1×，需 lead/程序确认）；帧数 1 由静态图标性质决定。（`needsRuntimeConfirm=true`）
- **备注**：tags=['暴击']；maxStar=3；baseWeight=100；reqWeaponType=any；exclusiveGroup=None；pool=common（全部来自 tuning-v0.1.json blessings[5]）。

#### `icon_c_crit_dmg` — 祝福图标：弱点洞悉（c_crit_dmg）

- **优先级**：首版必须有（`must_have`）
- **建议文件**：`assets/pixel/icons/blessing_c_crit_dmg.png`（帧 0，single_frame）
- **像素尺寸**：16×16（1.0×1.0 基准格）；是否需要更大画布：否（16×16 内）。依据：16×16 素材画布（1 基准格）；卡面 icon rectInCard [24,37,32,32] 为 32×32 逻辑像素，素材按 2× 整数倍放大绘制正好填满（与 art-spec「只整数倍放大」一致，core-loop 亦写「中央像素图标（32×32 px 放大 2 倍）」）。
- **帧数**：1；**帧关系**：单帧静态图标（无动画）。（`single_frame`）
- **帧间隔**：无（单帧静态）；**循环**：否
- **朝向**：无方向（正面图标）。
- **锚点**：(0, 0) canvas_px；默认左上角；程序把 16×16 画布按 2× 绘制进卡面 icon rect [24,37,32,32]（相对卡片左上角）。
- **素材到位前程序占位**：标签主色 32×32 色块（flow-ui 现行占位，程序绘制） —— 素材到位前保持 flow-ui 现行占位：在卡面 icon rect [24,37,32,32] 内画 32×32 的标签主色色块（程序绘制，不用素材）。
- **画面说明（给美术）**：16×16 像素图标，单主体居中、1 px ink #14182a 描边、只用 27 色；图案：准星 + 四角爆裂星芒（暴击伤害提升）；建议主色：red2 #d94f4f 星芒，gold2 #f5c542 准星。同一标签的图标可共享主色，但 21 张图形状必须彼此可辨（不可只靠颜色区分）。标签：暴击；稀有度：普通。
- **同源设计 ID**：`{"blessingId": "c_crit_dmg"}`
- **出处**：`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/note`（原文含「无专属祝福图标素材：用标签主色 32×32 色块（程序绘制）」）；`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/rectInCard`；`tuning-v0.1.json` `/blessings/6/id`（原文含「c_crit_dmg」）；`tuning-v0.1.json` `/blessings/6/name`（原文含「弱点洞悉」）
- **建议值说明**：16×16 源画布 + 2× 显示为建议值（flow-ui 只固定卡面 rect 32×32 逻辑像素；若实机觉得 16×16 表达力不足，备选 32×32 原生 1×，需 lead/程序确认）；帧数 1 由静态图标性质决定。（`needsRuntimeConfirm=true`）
- **备注**：tags=['暴击']；maxStar=3；baseWeight=90；reqWeaponType=any；exclusiveGroup=None；pool=common（全部来自 tuning-v0.1.json blessings[6]）。

#### `icon_c_dash_cd` — 祝福图标：风步（c_dash_cd）

- **优先级**：首版必须有（`must_have`）
- **建议文件**：`assets/pixel/icons/blessing_c_dash_cd.png`（帧 0，single_frame）
- **像素尺寸**：16×16（1.0×1.0 基准格）；是否需要更大画布：否（16×16 内）。依据：16×16 素材画布（1 基准格）；卡面 icon rectInCard [24,37,32,32] 为 32×32 逻辑像素，素材按 2× 整数倍放大绘制正好填满（与 art-spec「只整数倍放大」一致，core-loop 亦写「中央像素图标（32×32 px 放大 2 倍）」）。
- **帧数**：1；**帧关系**：单帧静态图标（无动画）。（`single_frame`）
- **帧间隔**：无（单帧静态）；**循环**：否
- **朝向**：无方向（正面图标）。
- **锚点**：(0, 0) canvas_px；默认左上角；程序把 16×16 画布按 2× 绘制进卡面 icon rect [24,37,32,32]（相对卡片左上角）。
- **素材到位前程序占位**：标签主色 32×32 色块（flow-ui 现行占位，程序绘制） —— 素材到位前保持 flow-ui 现行占位：在卡面 icon rect [24,37,32,32] 内画 32×32 的标签主色色块（程序绘制，不用素材）。
- **画面说明（给美术）**：16×16 像素图标，单主体居中、1 px ink #14182a 描边、只用 27 色；图案：双箭头残影/旋风（冲刺冷却缩短）；建议主色：cyan2 #6fe3f0 箭头，steel2 #c8d4e6 拖尾。同一标签的图标可共享主色，但 21 张图形状必须彼此可辨（不可只靠颜色区分）。标签：冲刺；稀有度：普通。
- **同源设计 ID**：`{"blessingId": "c_dash_cd"}`
- **出处**：`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/note`（原文含「无专属祝福图标素材：用标签主色 32×32 色块（程序绘制）」）；`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/rectInCard`；`tuning-v0.1.json` `/blessings/7/id`（原文含「c_dash_cd」）；`tuning-v0.1.json` `/blessings/7/name`（原文含「风步」）
- **建议值说明**：16×16 源画布 + 2× 显示为建议值（flow-ui 只固定卡面 rect 32×32 逻辑像素；若实机觉得 16×16 表达力不足，备选 32×32 原生 1×，需 lead/程序确认）；帧数 1 由静态图标性质决定。（`needsRuntimeConfirm=true`）
- **备注**：tags=['冲刺']；maxStar=3；baseWeight=100；reqWeaponType=any；exclusiveGroup=None；pool=common（全部来自 tuning-v0.1.json blessings[7]）。

#### `icon_c_magnet` — 祝福图标：引力核心（c_magnet）

- **优先级**：首版必须有（`must_have`）
- **建议文件**：`assets/pixel/icons/blessing_c_magnet.png`（帧 0，single_frame）
- **像素尺寸**：16×16（1.0×1.0 基准格）；是否需要更大画布：否（16×16 内）。依据：16×16 素材画布（1 基准格）；卡面 icon rectInCard [24,37,32,32] 为 32×32 逻辑像素，素材按 2× 整数倍放大绘制正好填满（与 art-spec「只整数倍放大」一致，core-loop 亦写「中央像素图标（32×32 px 放大 2 倍）」）。
- **帧数**：1；**帧关系**：单帧静态图标（无动画）。（`single_frame`）
- **帧间隔**：无（单帧静态）；**循环**：否
- **朝向**：无方向（正面图标）。
- **锚点**：(0, 0) canvas_px；默认左上角；程序把 16×16 画布按 2× 绘制进卡面 icon rect [24,37,32,32]（相对卡片左上角）。
- **素材到位前程序占位**：标签主色 32×32 色块（flow-ui 现行占位，程序绘制） —— 素材到位前保持 flow-ui 现行占位：在卡面 icon rect [24,37,32,32] 内画 32×32 的标签主色色块（程序绘制，不用素材）。
- **画面说明（给美术）**：16×16 像素图标，单主体居中、1 px ink #14182a 描边、只用 27 色；图案：U 形磁铁 + 两枚被吸向磁极的金币点（拾取范围/额外金币）；建议主色：red2 #d94f4f 磁铁，gold2 #f5c542 金币点。同一标签的图标可共享主色，但 21 张图形状必须彼此可辨（不可只靠颜色区分）。标签：经济；稀有度：普通。
- **同源设计 ID**：`{"blessingId": "c_magnet"}`
- **出处**：`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/note`（原文含「无专属祝福图标素材：用标签主色 32×32 色块（程序绘制）」）；`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/rectInCard`；`tuning-v0.1.json` `/blessings/8/id`（原文含「c_magnet」）；`tuning-v0.1.json` `/blessings/8/name`（原文含「引力核心」）
- **建议值说明**：16×16 源画布 + 2× 显示为建议值（flow-ui 只固定卡面 rect 32×32 逻辑像素；若实机觉得 16×16 表达力不足，备选 32×32 原生 1×，需 lead/程序确认）；帧数 1 由静态图标性质决定。（`needsRuntimeConfirm=true`）
- **备注**：tags=['经济']；maxStar=3；baseWeight=80；reqWeaponType=any；exclusiveGroup=None；pool=common（全部来自 tuning-v0.1.json blessings[8]）。

#### `icon_c_burn` — 祝福图标：余烬（c_burn）

- **优先级**：首版必须有（`must_have`）
- **建议文件**：`assets/pixel/icons/blessing_c_burn.png`（帧 0，single_frame）
- **像素尺寸**：16×16（1.0×1.0 基准格）；是否需要更大画布：否（16×16 内）。依据：16×16 素材画布（1 基准格）；卡面 icon rectInCard [24,37,32,32] 为 32×32 逻辑像素，素材按 2× 整数倍放大绘制正好填满（与 art-spec「只整数倍放大」一致，core-loop 亦写「中央像素图标（32×32 px 放大 2 倍）」）。
- **帧数**：1；**帧关系**：单帧静态图标（无动画）。（`single_frame`）
- **帧间隔**：无（单帧静态）；**循环**：否
- **朝向**：无方向（正面图标）。
- **锚点**：(0, 0) canvas_px；默认左上角；程序把 16×16 画布按 2× 绘制进卡面 icon rect [24,37,32,32]（相对卡片左上角）。
- **素材到位前程序占位**：标签主色 32×32 色块（flow-ui 现行占位，程序绘制） —— 素材到位前保持 flow-ui 现行占位：在卡面 icon rect [24,37,32,32] 内画 32×32 的标签主色色块（程序绘制，不用素材）。
- **画面说明（给美术）**：16×16 像素图标，单主体居中、1 px ink #14182a 描边、只用 27 色；图案：单簇火苗（命中附加灼烧）；建议主色：red2 #d94f4f 外焰，gold2 #f5c542 焰芯。同一标签的图标可共享主色，但 21 张图形状必须彼此可辨（不可只靠颜色区分）。标签：火焰；稀有度：普通。
- **同源设计 ID**：`{"blessingId": "c_burn"}`
- **出处**：`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/note`（原文含「无专属祝福图标素材：用标签主色 32×32 色块（程序绘制）」）；`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/rectInCard`；`tuning-v0.1.json` `/blessings/9/id`（原文含「c_burn」）；`tuning-v0.1.json` `/blessings/9/name`（原文含「余烬」）
- **建议值说明**：16×16 源画布 + 2× 显示为建议值（flow-ui 只固定卡面 rect 32×32 逻辑像素；若实机觉得 16×16 表达力不足，备选 32×32 原生 1×，需 lead/程序确认）；帧数 1 由静态图标性质决定。（`needsRuntimeConfirm=true`）
- **备注**：tags=['火焰']；maxStar=3；baseWeight=100；reqWeaponType=any；exclusiveGroup=None；pool=common（全部来自 tuning-v0.1.json blessings[9]）。

#### `icon_c_frost` — 祝福图标：霜痕（c_frost）

- **优先级**：首版必须有（`must_have`）
- **建议文件**：`assets/pixel/icons/blessing_c_frost.png`（帧 0，single_frame）
- **像素尺寸**：16×16（1.0×1.0 基准格）；是否需要更大画布：否（16×16 内）。依据：16×16 素材画布（1 基准格）；卡面 icon rectInCard [24,37,32,32] 为 32×32 逻辑像素，素材按 2× 整数倍放大绘制正好填满（与 art-spec「只整数倍放大」一致，core-loop 亦写「中央像素图标（32×32 px 放大 2 倍）」）。
- **帧数**：1；**帧关系**：单帧静态图标（无动画）。（`single_frame`）
- **帧间隔**：无（单帧静态）；**循环**：否
- **朝向**：无方向（正面图标）。
- **锚点**：(0, 0) canvas_px；默认左上角；程序把 16×16 画布按 2× 绘制进卡面 icon rect [24,37,32,32]（相对卡片左上角）。
- **素材到位前程序占位**：标签主色 32×32 色块（flow-ui 现行占位，程序绘制） —— 素材到位前保持 flow-ui 现行占位：在卡面 icon rect [24,37,32,32] 内画 32×32 的标签主色色块（程序绘制，不用素材）。
- **画面说明（给美术）**：16×16 像素图标，单主体居中、1 px ink #14182a 描边、只用 27 色；图案：六角雪花（命中附加减速）；建议主色：cyan2 #6fe3f0 雪花，white #f4f6fb 芯。同一标签的图标可共享主色，但 21 张图形状必须彼此可辨（不可只靠颜色区分）。标签：冰霜；稀有度：普通。
- **同源设计 ID**：`{"blessingId": "c_frost"}`
- **出处**：`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/note`（原文含「无专属祝福图标素材：用标签主色 32×32 色块（程序绘制）」）；`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/rectInCard`；`tuning-v0.1.json` `/blessings/10/id`（原文含「c_frost」）；`tuning-v0.1.json` `/blessings/10/name`（原文含「霜痕」）
- **建议值说明**：16×16 源画布 + 2× 显示为建议值（flow-ui 只固定卡面 rect 32×32 逻辑像素；若实机觉得 16×16 表达力不足，备选 32×32 原生 1×，需 lead/程序确认）；帧数 1 由静态图标性质决定。（`needsRuntimeConfirm=true`）
- **备注**：tags=['冰霜']；maxStar=3；baseWeight=100；reqWeaponType=any；exclusiveGroup=None；pool=common（全部来自 tuning-v0.1.json blessings[10]）。

#### `icon_c_pierce` — 祝福图标：贯穿（c_pierce）

- **优先级**：首版必须有（`must_have`）
- **建议文件**：`assets/pixel/icons/blessing_c_pierce.png`（帧 0，single_frame）
- **像素尺寸**：16×16（1.0×1.0 基准格）；是否需要更大画布：否（16×16 内）。依据：16×16 素材画布（1 基准格）；卡面 icon rectInCard [24,37,32,32] 为 32×32 逻辑像素，素材按 2× 整数倍放大绘制正好填满（与 art-spec「只整数倍放大」一致，core-loop 亦写「中央像素图标（32×32 px 放大 2 倍）」）。
- **帧数**：1；**帧关系**：单帧静态图标（无动画）。（`single_frame`）
- **帧间隔**：无（单帧静态）；**循环**：否
- **朝向**：无方向（正面图标）。
- **锚点**：(0, 0) canvas_px；默认左上角；程序把 16×16 画布按 2× 绘制进卡面 icon rect [24,37,32,32]（相对卡片左上角）。
- **素材到位前程序占位**：标签主色 32×32 色块（flow-ui 现行占位，程序绘制） —— 素材到位前保持 flow-ui 现行占位：在卡面 icon rect [24,37,32,32] 内画 32×32 的标签主色色块（程序绘制，不用素材）。
- **画面说明（给美术）**：16×16 像素图标，单主体居中、1 px ink #14182a 描边、只用 27 色；图案：一支箭穿过竖线（投射物贯穿）；建议主色：steel2 #c8d4e6 箭，white #f4f6fb 竖线。同一标签的图标可共享主色，但 21 张图形状必须彼此可辨（不可只靠颜色区分）。标签：弹道；稀有度：普通。
- **同源设计 ID**：`{"blessingId": "c_pierce"}`
- **出处**：`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/note`（原文含「无专属祝福图标素材：用标签主色 32×32 色块（程序绘制）」）；`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/rectInCard`；`tuning-v0.1.json` `/blessings/11/id`（原文含「c_pierce」）；`tuning-v0.1.json` `/blessings/11/name`（原文含「贯穿」）
- **建议值说明**：16×16 源画布 + 2× 显示为建议值（flow-ui 只固定卡面 rect 32×32 逻辑像素；若实机觉得 16×16 表达力不足，备选 32×32 原生 1×，需 lead/程序确认）；帧数 1 由静态图标性质决定。（`needsRuntimeConfirm=true`）
- **备注**：tags=['弹道']；maxStar=3；baseWeight=100；reqWeaponType=ranged；exclusiveGroup=None；pool=common（全部来自 tuning-v0.1.json blessings[11]）。

#### `icon_r_multishot` — 祝福图标：多重弹幕（r_multishot）

- **优先级**：首版必须有（`must_have`）
- **建议文件**：`assets/pixel/icons/blessing_r_multishot.png`（帧 0，single_frame）
- **像素尺寸**：16×16（1.0×1.0 基准格）；是否需要更大画布：否（16×16 内）。依据：16×16 素材画布（1 基准格）；卡面 icon rectInCard [24,37,32,32] 为 32×32 逻辑像素，素材按 2× 整数倍放大绘制正好填满（与 art-spec「只整数倍放大」一致，core-loop 亦写「中央像素图标（32×32 px 放大 2 倍）」）。
- **帧数**：1；**帧关系**：单帧静态图标（无动画）。（`single_frame`）
- **帧间隔**：无（单帧静态）；**循环**：否
- **朝向**：无方向（正面图标）。
- **锚点**：(0, 0) canvas_px；默认左上角；程序把 16×16 画布按 2× 绘制进卡面 icon rect [24,37,32,32]（相对卡片左上角）。
- **素材到位前程序占位**：标签主色 32×32 色块（flow-ui 现行占位，程序绘制） —— 素材到位前保持 flow-ui 现行占位：在卡面 icon rect [24,37,32,32] 内画 32×32 的标签主色色块（程序绘制，不用素材）。
- **画面说明（给美术）**：16×16 像素图标，单主体居中、1 px ink #14182a 描边、只用 27 色；图案：三支呈扇形散开的箭（每次多射 1 发）；建议主色：gold2 #f5c542 箭尖，steel2 #c8d4e6 箭杆。同一标签的图标可共享主色，但 21 张图形状必须彼此可辨（不可只靠颜色区分）。标签：弹道；稀有度：稀有。
- **同源设计 ID**：`{"blessingId": "r_multishot"}`
- **出处**：`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/note`（原文含「无专属祝福图标素材：用标签主色 32×32 色块（程序绘制）」）；`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/rectInCard`；`tuning-v0.1.json` `/blessings/12/id`（原文含「r_multishot」）；`tuning-v0.1.json` `/blessings/12/name`（原文含「多重弹幕」）
- **建议值说明**：16×16 源画布 + 2× 显示为建议值（flow-ui 只固定卡面 rect 32×32 逻辑像素；若实机觉得 16×16 表达力不足，备选 32×32 原生 1×，需 lead/程序确认）；帧数 1 由静态图标性质决定。（`needsRuntimeConfirm=true`）
- **备注**：tags=['弹道']；maxStar=2；baseWeight=100；reqWeaponType=ranged；exclusiveGroup=None；pool=rare（全部来自 tuning-v0.1.json blessings[12]）。

#### `icon_r_sword_wave` — 祝福图标：剑气纵横（r_sword_wave）

- **优先级**：首版必须有（`must_have`）
- **建议文件**：`assets/pixel/icons/blessing_r_sword_wave.png`（帧 0，single_frame）
- **像素尺寸**：16×16（1.0×1.0 基准格）；是否需要更大画布：否（16×16 内）。依据：16×16 素材画布（1 基准格）；卡面 icon rectInCard [24,37,32,32] 为 32×32 逻辑像素，素材按 2× 整数倍放大绘制正好填满（与 art-spec「只整数倍放大」一致，core-loop 亦写「中央像素图标（32×32 px 放大 2 倍）」）。
- **帧数**：1；**帧关系**：单帧静态图标（无动画）。（`single_frame`）
- **帧间隔**：无（单帧静态）；**循环**：否
- **朝向**：无方向（正面图标）。
- **锚点**：(0, 0) canvas_px；默认左上角；程序把 16×16 画布按 2× 绘制进卡面 icon rect [24,37,32,32]（相对卡片左上角）。
- **素材到位前程序占位**：标签主色 32×32 色块（flow-ui 现行占位，程序绘制） —— 素材到位前保持 flow-ui 现行占位：在卡面 icon rect [24,37,32,32] 内画 32×32 的标签主色色块（程序绘制，不用素材）。
- **画面说明（给美术）**：16×16 像素图标，单主体居中、1 px ink #14182a 描边、只用 27 色；图案：一道月牙剑气弧（近战挥砍飞出剑气）；建议主色：cyan2 #6fe3f0 弧心，white #f4f6fb 外缘。同一标签的图标可共享主色，但 21 张图形状必须彼此可辨（不可只靠颜色区分）。标签：近战、弹道；稀有度：稀有。
- **同源设计 ID**：`{"blessingId": "r_sword_wave"}`
- **出处**：`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/note`（原文含「无专属祝福图标素材：用标签主色 32×32 色块（程序绘制）」）；`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/rectInCard`；`tuning-v0.1.json` `/blessings/13/id`（原文含「r_sword_wave」）；`tuning-v0.1.json` `/blessings/13/name`（原文含「剑气纵横」）
- **建议值说明**：16×16 源画布 + 2× 显示为建议值（flow-ui 只固定卡面 rect 32×32 逻辑像素；若实机觉得 16×16 表达力不足，备选 32×32 原生 1×，需 lead/程序确认）；帧数 1 由静态图标性质决定。（`needsRuntimeConfirm=true`）
- **备注**：tags=['近战', '弹道']；maxStar=2；baseWeight=100；reqWeaponType=melee；exclusiveGroup=None；pool=rare（全部来自 tuning-v0.1.json blessings[13]）。

#### `icon_r_dash_blast` — 祝福图标：残影爆破（r_dash_blast）

- **优先级**：首版必须有（`must_have`）
- **建议文件**：`assets/pixel/icons/blessing_r_dash_blast.png`（帧 0，single_frame）
- **像素尺寸**：16×16（1.0×1.0 基准格）；是否需要更大画布：否（16×16 内）。依据：16×16 素材画布（1 基准格）；卡面 icon rectInCard [24,37,32,32] 为 32×32 逻辑像素，素材按 2× 整数倍放大绘制正好填满（与 art-spec「只整数倍放大」一致，core-loop 亦写「中央像素图标（32×32 px 放大 2 倍）」）。
- **帧数**：1；**帧关系**：单帧静态图标（无动画）。（`single_frame`）
- **帧间隔**：无（单帧静态）；**循环**：否
- **朝向**：无方向（正面图标）。
- **锚点**：(0, 0) canvas_px；默认左上角；程序把 16×16 画布按 2× 绘制进卡面 icon rect [24,37,32,32]（相对卡片左上角）。
- **素材到位前程序占位**：标签主色 32×32 色块（flow-ui 现行占位，程序绘制） —— 素材到位前保持 flow-ui 现行占位：在卡面 icon rect [24,37,32,32] 内画 32×32 的标签主色色块（程序绘制，不用素材）。
- **画面说明（给美术）**：16×16 像素图标，单主体居中、1 px ink #14182a 描边、只用 27 色；图案：残影剪影 + 星形爆点（冲刺结束延迟爆炸）；建议主色：cyan2 #6fe3f0 残影，gold2 #f5c542 爆点。同一标签的图标可共享主色，但 21 张图形状必须彼此可辨（不可只靠颜色区分）。标签：冲刺；稀有度：稀有。
- **同源设计 ID**：`{"blessingId": "r_dash_blast"}`
- **出处**：`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/note`（原文含「无专属祝福图标素材：用标签主色 32×32 色块（程序绘制）」）；`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/rectInCard`；`tuning-v0.1.json` `/blessings/14/id`（原文含「r_dash_blast」）；`tuning-v0.1.json` `/blessings/14/name`（原文含「残影爆破」）
- **建议值说明**：16×16 源画布 + 2× 显示为建议值（flow-ui 只固定卡面 rect 32×32 逻辑像素；若实机觉得 16×16 表达力不足，备选 32×32 原生 1×，需 lead/程序确认）；帧数 1 由静态图标性质决定。（`needsRuntimeConfirm=true`）
- **备注**：tags=['冲刺']；maxStar=2；baseWeight=100；reqWeaponType=any；exclusiveGroup=None；pool=rare（全部来自 tuning-v0.1.json blessings[14]）。

#### `icon_r_dash_slash` — 祝福图标：瞬身斩（r_dash_slash）

- **优先级**：首版必须有（`must_have`）
- **建议文件**：`assets/pixel/icons/blessing_r_dash_slash.png`（帧 0，single_frame）
- **像素尺寸**：16×16（1.0×1.0 基准格）；是否需要更大画布：否（16×16 内）。依据：16×16 素材画布（1 基准格）；卡面 icon rectInCard [24,37,32,32] 为 32×32 逻辑像素，素材按 2× 整数倍放大绘制正好填满（与 art-spec「只整数倍放大」一致，core-loop 亦写「中央像素图标（32×32 px 放大 2 倍）」）。
- **帧数**：1；**帧关系**：单帧静态图标（无动画）。（`single_frame`）
- **帧间隔**：无（单帧静态）；**循环**：否
- **朝向**：无方向（正面图标）。
- **锚点**：(0, 0) canvas_px；默认左上角；程序把 16×16 画布按 2× 绘制进卡面 icon rect [24,37,32,32]（相对卡片左上角）。
- **素材到位前程序占位**：标签主色 32×32 色块（flow-ui 现行占位，程序绘制） —— 素材到位前保持 flow-ui 现行占位：在卡面 icon rect [24,37,32,32] 内画 32×32 的标签主色色块（程序绘制，不用素材）。
- **画面说明（给美术）**：16×16 像素图标，单主体居中、1 px ink #14182a 描边、只用 27 色；图案：斜向闪电状斩痕 + 残影线（冲刺路径伤害）；建议主色：cyan2 #6fe3f0 斩痕，white #f4f6fb 残影线。同一标签的图标可共享主色，但 21 张图形状必须彼此可辨（不可只靠颜色区分）。标签：冲刺、近战；稀有度：稀有。
- **同源设计 ID**：`{"blessingId": "r_dash_slash"}`
- **出处**：`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/note`（原文含「无专属祝福图标素材：用标签主色 32×32 色块（程序绘制）」）；`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/rectInCard`；`tuning-v0.1.json` `/blessings/15/id`（原文含「r_dash_slash」）；`tuning-v0.1.json` `/blessings/15/name`（原文含「瞬身斩」）
- **建议值说明**：16×16 源画布 + 2× 显示为建议值（flow-ui 只固定卡面 rect 32×32 逻辑像素；若实机觉得 16×16 表达力不足，备选 32×32 原生 1×，需 lead/程序确认）；帧数 1 由静态图标性质决定。（`needsRuntimeConfirm=true`）
- **备注**：tags=['冲刺', '近战']；maxStar=2；baseWeight=100；reqWeaponType=any；exclusiveGroup=None；pool=rare（全部来自 tuning-v0.1.json blessings[15]）。

#### `icon_r_pyro_core` — 祝福图标：烈焰核心（r_pyro_core）

- **优先级**：首版必须有（`must_have`）
- **建议文件**：`assets/pixel/icons/blessing_r_pyro_core.png`（帧 0，single_frame）
- **像素尺寸**：16×16（1.0×1.0 基准格）；是否需要更大画布：否（16×16 内）。依据：16×16 素材画布（1 基准格）；卡面 icon rectInCard [24,37,32,32] 为 32×32 逻辑像素，素材按 2× 整数倍放大绘制正好填满（与 art-spec「只整数倍放大」一致，core-loop 亦写「中央像素图标（32×32 px 放大 2 倍）」）。
- **帧数**：1；**帧关系**：单帧静态图标（无动画）。（`single_frame`）
- **帧间隔**：无（单帧静态）；**循环**：否
- **朝向**：无方向（正面图标）。
- **锚点**：(0, 0) canvas_px；默认左上角；程序把 16×16 画布按 2× 绘制进卡面 icon rect [24,37,32,32]（相对卡片左上角）。
- **素材到位前程序占位**：标签主色 32×32 色块（flow-ui 现行占位，程序绘制） —— 素材到位前保持 flow-ui 现行占位：在卡面 icon rect [24,37,32,32] 内画 32×32 的标签主色色块（程序绘制，不用素材）。
- **画面说明（给美术）**：16×16 像素图标，单主体居中、1 px ink #14182a 描边、只用 27 色；图案：圆形核心 + 外环火焰（灼烧翻倍、灼烧死亡爆炸）；建议主色：red2 #d94f4f 外环火焰，gold2 #f5c542 核心。同一标签的图标可共享主色，但 21 张图形状必须彼此可辨（不可只靠颜色区分）。标签：火焰；稀有度：稀有。
- **同源设计 ID**：`{"blessingId": "r_pyro_core"}`
- **出处**：`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/note`（原文含「无专属祝福图标素材：用标签主色 32×32 色块（程序绘制）」）；`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/rectInCard`；`tuning-v0.1.json` `/blessings/16/id`（原文含「r_pyro_core」）；`tuning-v0.1.json` `/blessings/16/name`（原文含「烈焰核心」）
- **建议值说明**：16×16 源画布 + 2× 显示为建议值（flow-ui 只固定卡面 rect 32×32 逻辑像素；若实机觉得 16×16 表达力不足，备选 32×32 原生 1×，需 lead/程序确认）；帧数 1 由静态图标性质决定。（`needsRuntimeConfirm=true`）
- **备注**：tags=['火焰']；maxStar=1；baseWeight=90；reqWeaponType=any；exclusiveGroup=element_core；pool=rare（全部来自 tuning-v0.1.json blessings[16]）。

#### `icon_r_cryo_core` — 祝福图标：寒霜核心（r_cryo_core）

- **优先级**：首版必须有（`must_have`）
- **建议文件**：`assets/pixel/icons/blessing_r_cryo_core.png`（帧 0，single_frame）
- **像素尺寸**：16×16（1.0×1.0 基准格）；是否需要更大画布：否（16×16 内）。依据：16×16 素材画布（1 基准格）；卡面 icon rectInCard [24,37,32,32] 为 32×32 逻辑像素，素材按 2× 整数倍放大绘制正好填满（与 art-spec「只整数倍放大」一致，core-loop 亦写「中央像素图标（32×32 px 放大 2 倍）」）。
- **帧数**：1；**帧关系**：单帧静态图标（无动画）。（`single_frame`）
- **帧间隔**：无（单帧静态）；**循环**：否
- **朝向**：无方向（正面图标）。
- **锚点**：(0, 0) canvas_px；默认左上角；程序把 16×16 画布按 2× 绘制进卡面 icon rect [24,37,32,32]（相对卡片左上角）。
- **素材到位前程序占位**：标签主色 32×32 色块（flow-ui 现行占位，程序绘制） —— 素材到位前保持 flow-ui 现行占位：在卡面 icon rect [24,37,32,32] 内画 32×32 的标签主色色块（程序绘制，不用素材）。
- **画面说明（给美术）**：16×16 像素图标，单主体居中、1 px ink #14182a 描边、只用 27 色；图案：圆形核心 + 六角冰晶外环（减速倍率提升、碎冰）；建议主色：cyan2 #6fe3f0 冰晶，white #f4f6fb 核心。同一标签的图标可共享主色，但 21 张图形状必须彼此可辨（不可只靠颜色区分）。标签：冰霜；稀有度：稀有。
- **同源设计 ID**：`{"blessingId": "r_cryo_core"}`
- **出处**：`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/note`（原文含「无专属祝福图标素材：用标签主色 32×32 色块（程序绘制）」）；`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/rectInCard`；`tuning-v0.1.json` `/blessings/17/id`（原文含「r_cryo_core」）；`tuning-v0.1.json` `/blessings/17/name`（原文含「寒霜核心」）
- **建议值说明**：16×16 源画布 + 2× 显示为建议值（flow-ui 只固定卡面 rect 32×32 逻辑像素；若实机觉得 16×16 表达力不足，备选 32×32 原生 1×，需 lead/程序确认）；帧数 1 由静态图标性质决定。（`needsRuntimeConfirm=true`）
- **备注**：tags=['冰霜']；maxStar=1；baseWeight=90；reqWeaponType=any；exclusiveGroup=element_core；pool=rare（全部来自 tuning-v0.1.json blessings[17]）。

#### `icon_r_berserk` — 祝福图标：背水一战（r_berserk）

- **优先级**：首版必须有（`must_have`）
- **建议文件**：`assets/pixel/icons/blessing_r_berserk.png`（帧 0，single_frame）
- **像素尺寸**：16×16（1.0×1.0 基准格）；是否需要更大画布：否（16×16 内）。依据：16×16 素材画布（1 基准格）；卡面 icon rectInCard [24,37,32,32] 为 32×32 逻辑像素，素材按 2× 整数倍放大绘制正好填满（与 art-spec「只整数倍放大」一致，core-loop 亦写「中央像素图标（32×32 px 放大 2 倍）」）。
- **帧数**：1；**帧关系**：单帧静态图标（无动画）。（`single_frame`）
- **帧间隔**：无（单帧静态）；**循环**：否
- **朝向**：无方向（正面图标）。
- **锚点**：(0, 0) canvas_px；默认左上角；程序把 16×16 画布按 2× 绘制进卡面 icon rect [24,37,32,32]（相对卡片左上角）。
- **素材到位前程序占位**：标签主色 32×32 色块（flow-ui 现行占位，程序绘制） —— 素材到位前保持 flow-ui 现行占位：在卡面 icon rect [24,37,32,32] 内画 32×32 的标签主色色块（程序绘制，不用素材）。
- **画面说明（给美术）**：16×16 像素图标，单主体居中、1 px ink #14182a 描边、只用 27 色；图案：裂纹心形 + 向上箭头（半血以下增伤加速）；建议主色：red2 #d94f4f 心形，gold2 #f5c542 箭头。同一标签的图标可共享主色，但 21 张图形状必须彼此可辨（不可只靠颜色区分）。标签：攻击、生存；稀有度：稀有。
- **同源设计 ID**：`{"blessingId": "r_berserk"}`
- **出处**：`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/note`（原文含「无专属祝福图标素材：用标签主色 32×32 色块（程序绘制）」）；`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/rectInCard`；`tuning-v0.1.json` `/blessings/18/id`（原文含「r_berserk」）；`tuning-v0.1.json` `/blessings/18/name`（原文含「背水一战」）
- **建议值说明**：16×16 源画布 + 2× 显示为建议值（flow-ui 只固定卡面 rect 32×32 逻辑像素；若实机觉得 16×16 表达力不足，备选 32×32 原生 1×，需 lead/程序确认）；帧数 1 由静态图标性质决定。（`needsRuntimeConfirm=true`）
- **备注**：tags=['攻击', '生存']；maxStar=2；baseWeight=90；reqWeaponType=any；exclusiveGroup=None；pool=rare（全部来自 tuning-v0.1.json blessings[18]）。

#### `icon_r_echo_strike` — 祝福图标：回响连击（r_echo_strike）

- **优先级**：首版必须有（`must_have`）
- **建议文件**：`assets/pixel/icons/blessing_r_echo_strike.png`（帧 0，single_frame）
- **像素尺寸**：16×16（1.0×1.0 基准格）；是否需要更大画布：否（16×16 内）。依据：16×16 素材画布（1 基准格）；卡面 icon rectInCard [24,37,32,32] 为 32×32 逻辑像素，素材按 2× 整数倍放大绘制正好填满（与 art-spec「只整数倍放大」一致，core-loop 亦写「中央像素图标（32×32 px 放大 2 倍）」）。
- **帧数**：1；**帧关系**：单帧静态图标（无动画）。（`single_frame`）
- **帧间隔**：无（单帧静态）；**循环**：否
- **朝向**：无方向（正面图标）。
- **锚点**：(0, 0) canvas_px；默认左上角；程序把 16×16 画布按 2× 绘制进卡面 icon rect [24,37,32,32]（相对卡片左上角）。
- **素材到位前程序占位**：标签主色 32×32 色块（flow-ui 现行占位，程序绘制） —— 素材到位前保持 flow-ui 现行占位：在卡面 icon rect [24,37,32,32] 内画 32×32 的标签主色色块（程序绘制，不用素材）。
- **画面说明（给美术）**：16×16 像素图标，单主体居中、1 px ink #14182a 描边、只用 27 色；图案：双剑叠影 + 两道声波弧（连续命中同一目标追加伤害）；建议主色：steel2 #c8d4e6 剑影，purple2 #8a6be0 声波弧。同一标签的图标可共享主色，但 21 张图形状必须彼此可辨（不可只靠颜色区分）。标签：攻击；稀有度：稀有。
- **同源设计 ID**：`{"blessingId": "r_echo_strike"}`
- **出处**：`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/note`（原文含「无专属祝福图标素材：用标签主色 32×32 色块（程序绘制）」）；`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/rectInCard`；`tuning-v0.1.json` `/blessings/19/id`（原文含「r_echo_strike」）；`tuning-v0.1.json` `/blessings/19/name`（原文含「回响连击」）
- **建议值说明**：16×16 源画布 + 2× 显示为建议值（flow-ui 只固定卡面 rect 32×32 逻辑像素；若实机觉得 16×16 表达力不足，备选 32×32 原生 1×，需 lead/程序确认）；帧数 1 由静态图标性质决定。（`needsRuntimeConfirm=true`）
- **备注**：tags=['攻击']；maxStar=2；baseWeight=100；reqWeaponType=any；exclusiveGroup=None；pool=rare（全部来自 tuning-v0.1.json blessings[19]）。

#### `icon_f_life_crystal` — 祝福图标：生命结晶（f_life_crystal）

- **优先级**：首版必须有（`must_have`）
- **建议文件**：`assets/pixel/icons/blessing_f_life_crystal.png`（帧 0，single_frame）
- **像素尺寸**：16×16（1.0×1.0 基准格）；是否需要更大画布：否（16×16 内）。依据：16×16 素材画布（1 基准格）；卡面 icon rectInCard [24,37,32,32] 为 32×32 逻辑像素，素材按 2× 整数倍放大绘制正好填满（与 art-spec「只整数倍放大」一致，core-loop 亦写「中央像素图标（32×32 px 放大 2 倍）」）。
- **帧数**：1；**帧关系**：单帧静态图标（无动画）。（`single_frame`）
- **帧间隔**：无（单帧静态）；**循环**：否
- **朝向**：无方向（正面图标）。
- **锚点**：(0, 0) canvas_px；默认左上角；程序把 16×16 画布按 2× 绘制进卡面 icon rect [24,37,32,32]（相对卡片左上角）。
- **素材到位前程序占位**：标签主色 32×32 色块（flow-ui 现行占位，程序绘制） —— 素材到位前保持 flow-ui 现行占位：在卡面 icon rect [24,37,32,32] 内画 32×32 的标签主色色块（程序绘制，不用素材）。
- **画面说明（给美术）**：16×16 像素图标，单主体居中、1 px ink #14182a 描边、只用 27 色；图案：菱形水晶 + 内嵌心形芯（保底卡：最大生命 + 回血）；建议主色：green2 #58d68d 水晶，white #f4f6fb 心形芯。同一标签的图标可共享主色，但 21 张图形状必须彼此可辨（不可只靠颜色区分）。标签：生存；稀有度：保底。
- **同源设计 ID**：`{"blessingId": "f_life_crystal"}`
- **出处**：`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/note`（原文含「无专属祝福图标素材：用标签主色 32×32 色块（程序绘制）」）；`flow-ui-f1.json` `/ui/screens/blessingDraft/cardContent/icon/rectInCard`；`tuning-v0.1.json` `/blessings/20/id`（原文含「f_life_crystal」）；`tuning-v0.1.json` `/blessings/20/name`（原文含「生命结晶」）
- **建议值说明**：16×16 源画布 + 2× 显示为建议值（flow-ui 只固定卡面 rect 32×32 逻辑像素；若实机觉得 16×16 表达力不足，备选 32×32 原生 1×，需 lead/程序确认）；帧数 1 由静态图标性质决定。（`needsRuntimeConfirm=true`）
- **备注**：tags=['生存']；maxStar=999；baseWeight=0；reqWeaponType=any；exclusiveGroup=None；pool=fallback（全部来自 tuning-v0.1.json blessings[20]）。

### 4.6 触控按钮（touch_button）

#### `touch_btn_interact` — 触控「交互」情境按钮 btn_interact（48×48 素材）

- **优先级**：首版必须有（`must_have`）
- **建议文件**：`assets/pixel/touch/btn_interact.png`（帧 0，single_frame）
- **像素尺寸**：48×48（3.0×3.0 基准格）；是否需要更大画布：是。依据：flow-ui displayPx 1x=[48,48]、2x=[96,96]，且 integerMultipleRule 要求「显示宽高 = 素材像素尺寸 × 整数倍率（只允许 1×/2×）」→ 素材必须为 48×48，1× 画 48×48、2× 画 96×96（与现有 btn_pause.png 48×48 同档）。
- **帧数**：1；**帧关系**：单帧静态（无动画）；按下态由程序叠加高亮/遮罩，不靠素材帧。（`single_frame`）
- **帧间隔**：无（单帧静态）；**循环**：否
- **朝向**：无方向（正面图标，正对玩家）；手掌/感叹号图案居中，圆外透明。
- **锚点**：(0, 0) canvas_px；左上角；DOM 覆盖层按 flow-ui centerRatio [0.94,0.56] 与显示尺寸 48/96 定位矩形，素材铺满整个按钮矩形。
- **素材到位前程序占位**：保持 flow-ui 现行占位：CSS 圆形按钮 + 文字「交互」（48 / 96 CSS px） —— 素材到位前按 flow-ui note：DOM 用 CSS 圆形按钮 + 文字「交互」绘制，尺寸 48 / 96 与其它 1×/2× 档对齐；仅在角色进入可交互物 32 px 内时显示。
- **画面说明（给美术）**：48×48 像素圆钮：底色 ink #14182a / stone1 #1e2238 圆面 + steel2 #c8d4e6 1–2 px 外环，中央画手掌（skin #f2c9a0，轮廓 ink）或感叹号（gold2 #f5c542，1 px ink 描边）图案，圆外透明；风格对齐现有 btn_attack.png / btn_dash.png / btn_pause.png（只用 27 色，alpha 只 0/255）。core-loop 原文「手掌/感叹号像素图标」。
- **同源设计 ID**：`{"controlId": "btn_interact"}`
- **出处**：`flow-ui-f1.json` `/touchLayout/controls/4/id`（原文含「btn_interact」）；`flow-ui-f1.json` `/touchLayout/controls/4/note`（原文含「无专用素材」）；`flow-ui-f1.json` `/touchLayout/controls/4/displayPx/1x`；`flow-ui-f1.json` `/touchLayout/controls/4/displayPx/2x`；`flow-ui-f1.json` `/touchLayout/controls/4/action`（原文含「情境显示」）；`flow-ui-f1.json` `/touchLayout/integerMultipleRule`（原文含「显示宽高 = 素材像素尺寸 × 整数倍率」）
- **建议值说明**：48×48 与 1×/2× 显示尺寸由 flow-ui touchLayout 固定（非建议值）；单帧静态与现有 btn_attack/btn_dash/btn_pause 同为单张 PNG，属同源推定。图案用「手掌/感叹号」来自 core-loop 第 7.2 节触控表。（`needsRuntimeConfirm=false`）
- **备注**：flow-ui touchLayout.controls[4].asset 现为 null、assetSizePx 为 null；素材到位后需在 manifest.json 登记并回填 flow-ui 的 asset/assetSizePx（由对应负责人执行，本卡不改）。

### 4.7 VFX 特效（vfx）

#### `vfx_burn` — 灼烧状态指示火苗（2 帧，可延后）

- **优先级**：可延后（`defer`）
- **建议文件**：`assets/pixel/vfx/burn_0.png`（帧 0，base）；`assets/pixel/vfx/burn_1.png`（帧 1，independent_pose）
- **像素尺寸**：16×16（1.0×1.0 基准格）；是否需要更大画布：否（16×16 内）。依据：1 基准格 16×16 画布，火苗可见约 6×8 px，透明背景。
- **帧数**：2；**帧关系**：帧 0 = 基准火苗；帧 1 = 独立姿态（火舌形状左右摆动/分叉，不是整体位移帧）。两帧循环。（`independent_pose`）
- **帧间隔**：150 ms/帧；**循环**：是
- **朝向**：无方向（正面火苗）。
- **锚点**：(8, 15) canvas_px；底边中心（火苗根部）对齐敌人精灵顶部中心：绘制左上角 = (round(enemyCenterX)-8, enemyTop-15)。
- **素材到位前程序占位**：程序在敌人头顶画 2–3 px 橙红像素点（red2 #d94f4f / gold2 #f5c542）闪烁 —— 素材到位前：灼烧持续期间在敌人精灵顶部用 fillRect 画 2×3 px 的 red2 #d94f4f 火点 + 1×1 gold2 #f5c542 芯，按 150 ms 闪烁；不新增占位素材。
- **画面说明（给美术）**：灼烧指示火苗：red2 #d94f4f 外焰、gold2 #f5c542 焰芯、1 px ink 描边；小尺寸高对比，叠在敌人头顶不遮挡血条。
- **同源设计 ID**：`{"effectOps": ["applyBurn", "burnCoreModify"], "blessingIds": ["c_burn", "r_pyro_core"]}`
- **出处**：`content-f1.json` `/blessings/9/effects/0/op`（原文含「applyBurn」）；`content-f1.json` `/blessings/16/effects/0/op`（原文含「burnCoreModify」）；`content-f1.json` `/blessings/9/effects/0/dpsPerStar`；`content-f1.json` `/blessings/9/effects/0/durationSec`
- **建议值说明**：尺寸/帧数/帧间隔均为建议值（content-f1 只给灼烧数值，core-loop 文字「命中的敌人头顶冒火焰持续掉血」）。（`needsRuntimeConfirm=true`）
- **备注**：VFX 类均为可延后增强项：不是 flow-ui/content-f1 的 asset 字段引用，而是 content-f1 祝福效果与 core-loop 反馈描述推导；首版程序可用占位绘制。

#### `vfx_frost_mark` — 冰霜减速标记覆盖层（1 帧，可延后）

- **优先级**：可延后（`defer`）
- **建议文件**：`assets/pixel/vfx/frost_mark.png`（帧 0，single_frame）
- **像素尺寸**：16×16（1.0×1.0 基准格）；是否需要更大画布：否（16×16 内）。依据：1 基准格 16×16 画布，叠加在敌人精灵上；透明背景、只在轮廓/脚下留霜纹像素，不遮住敌人主体。
- **帧数**：1；**帧关系**：单帧静态（无动画）；覆盖层随敌人移动由程序每帧重绘，不靠素材帧。（`single_frame`）
- **帧间隔**：无（单帧静态）；**循环**：否
- **朝向**：无方向（覆盖层，跟随敌人朝向由程序翻转或不翻转均可，图案近似中心对称）。
- **锚点**：(8, 8) canvas_px；画布中心对齐敌人精灵中心；绘制左上角 = (round(cx)-8, round(cy)-8)。
- **素材到位前程序占位**：程序在减速敌人脚下画 1 px cyan2 #6fe3f0 像素环/头顶 2×2 青点 —— 素材到位前：减速持续期间在敌人精灵底部画 1 px 高 cyan2 #6fe3f0 像素横线/青点闪烁；不新增占位素材。
- **画面说明（给美术）**：霜痕标记：cyan2 #6fe3f0 / cyan1 #2b7a9b 的 2–4 px 冰晶点 + 1 px 霜边，叠在敌人肩部/脚下；不要整块盖住敌人（需保持辨识度）。
- **同源设计 ID**：`{"effectOps": ["applySlow", "slowMultiplier"], "blessingIds": ["c_frost", "r_cryo_core"]}`
- **出处**：`content-f1.json` `/blessings/10/effects/0/op`（原文含「applySlow」）；`content-f1.json` `/blessings/17/effects/0/op`（原文含「slowMultiplier」）；`content-f1.json` `/blessings/10/effects/0/durationSec`
- **建议值说明**：尺寸/帧数为建议值（content-f1 只给减速数值，core-loop 文字「冰霜减速」）。（`needsRuntimeConfirm=true`）
- **备注**：VFX 可延后项。

#### `vfx_explosion` — 爆炸特效（3 帧，可延后）

- **优先级**：可延后（`defer`）
- **建议文件**：`assets/pixel/vfx/explosion_0.png`（帧 0，base）；`assets/pixel/vfx/explosion_1.png`（帧 1，independent_pose）；`assets/pixel/vfx/explosion_2.png`（帧 2，independent_pose）
- **像素尺寸**：48×48（3.0×3.0 基准格）；是否需要更大画布：是。依据：半径 40 px（r_dash_blast）/ 36 px（r_pyro_core）的爆炸范围直径 72–80 px；48×48 画布（3×3 基准格）画扩散的火光/烟圈，程序可按半径微调绘制尺寸；16×16 画不下。
- **帧数**：3；**帧关系**：帧 0 起爆（小而亮）→ 帧 1 扩张（中圈）→ 帧 2 消散（外圈稀疏）；三帧是独立姿态（轮廓逐帧不同），不是整体位移帧。（`independent_pose`）
- **帧间隔**：80 ms/帧；**循环**：否
- **朝向**：无方向（中心对称爆炸）。
- **锚点**：(24, 24) canvas_px；画布中心对齐爆炸圆心；绘制左上角 = (round(cx)-24, round(cy)-24)。
- **素材到位前程序占位**：程序按 radiusPx 画 2 px 橙红像素环并在 0.25 s 内扩散 —— 素材到位前：在爆炸圆心按 radiusPx 画 red2 #d94f4f / gold2 #f5c542 的 2 px 像素环，0.25 s 内从 0.4× 扩散到 1× 后消失（core-loop 写爆炸动画 0.25 s）；不新增占位素材。
- **画面说明（给美术）**：爆炸特效 3 帧：白/金亮芯（white #f4f6fb / gold2 #f5c542）→ red2 #d94f4f 火环 → red1 #8f2a3a 稀疏烟圈；像素块风格、无半透明（alpha 只 0/255，可用稀疏像素表达消散）。
- **同源设计 ID**：`{"effectOps": ["delayedExplosion", "explodeAroundPosition"], "blessingIds": ["r_dash_blast", "r_pyro_core"]}`
- **出处**：`content-f1.json` `/blessings/14/effects/0/op`（原文含「delayedExplosion」）；`content-f1.json` `/blessings/14/effects/0/radiusPx`；`content-f1.json` `/blessings/16/effects/1/op`（原文含「explodeAroundPosition」）；`content-f1.json` `/blessings/16/effects/1/radiusPx`
- **建议值说明**：48×48 画布由半径 36–40 px 推导；3 帧 ×80 ms=240 ms 对齐 core-loop「视觉爆炸动画 0.25 s」；具体帧画法与 1× 绘制尺寸为建议值，需实机确认。（`needsRuntimeConfirm=true`）
- **备注**：VFX 可延后项；r_dash_blast 的残影复用现有 hero 精灵（见 reuseExistingAssets），不另请求素材。

#### `vfx_shatter` — 碎冰特效（2 帧，可延后）

- **优先级**：可延后（`defer`）
- **建议文件**：`assets/pixel/vfx/shatter_0.png`（帧 0，base）；`assets/pixel/vfx/shatter_1.png`（帧 1，independent_pose）
- **像素尺寸**：16×16（1.0×1.0 基准格）；是否需要更大画布：否（16×16 内）。依据：1 基准格 16×16 画布，冰屑可见约 12×12 px 居中，透明背景。
- **帧数**：2；**帧关系**：帧 0 = 冰晶崩裂（碎片向中心聚拢/交叉）→ 帧 1 = 碎片四散（独立姿态，轮廓不同，不是位移帧）。（`independent_pose`）
- **帧间隔**：100 ms/帧；**循环**：否
- **朝向**：无方向（中心对称）。
- **锚点**：(8, 8) canvas_px；画布中心对齐敌人精灵中心；绘制左上角 = (round(cx)-8, round(cy)-8)。
- **素材到位前程序占位**：程序在敌人中心画 cyan2 像素十字/4 个散开小方块 —— 素材到位前：触发碎冰时在敌人中心画 2×2 px cyan2 #6fe3f0 / white #f4f6fb 像素十字，100 ms 后换成 4 个向外偏移的 1×1 小方块；不新增占位素材。
- **画面说明（给美术）**：碎冰特效 2 帧：cyan2 #6fe3f0 / white #f4f6fb 的尖锐菱形碎片 + 1 px ink 描边；像素块风格、无半透明。
- **同源设计 ID**：`{"effectOps": ["shatterOncePerTarget"], "blessingIds": ["r_cryo_core"]}`
- **出处**：`content-f1.json` `/blessings/17/effects/1/op`（原文含「shatterOncePerTarget」）；`content-f1.json` `/blessings/17/effects/1/baseDamage`；`content-f1.json` `/blessings/17/effects/1/hpPctThreshold`
- **建议值说明**：尺寸/帧数/帧间隔为建议值（content-f1 只给碎冰数值 25 点与触发阈值 30%）。（`needsRuntimeConfirm=true`）
- **备注**：VFX 可延后项。

## 5. 不列入需求的内容（避免重复与越界）

### 5.1 已存在且被 flow-ui-f1.json / content-f1.json 引用的素材（18 个，全部在 manifest 中，不重复列入）

| 路径 | 尺寸 | kind | 被谁引用 |
|---|---|---|---|
| `assets/pixel/enemies/bat_0.png` | 16×16 | enemy | docs/design/flow-ui-f1.json |
| `assets/pixel/enemies/bat_1.png` | 16×16 | enemy | docs/design/flow-ui-f1.json |
| `assets/pixel/enemies/skeleton_0.png` | 16×16 | enemy | docs/design/flow-ui-f1.json |
| `assets/pixel/enemies/skeleton_1.png` | 16×16 | enemy | docs/design/flow-ui-f1.json |
| `assets/pixel/enemies/slime_0.png` | 16×16 | enemy | docs/design/flow-ui-f1.json |
| `assets/pixel/enemies/slime_1.png` | 16×16 | enemy | docs/design/flow-ui-f1.json |
| `assets/pixel/pickups/chest.png` | 16×16 | pickup | docs/design/flow-ui-f1.json |
| `assets/pixel/pickups/coin.png` | 16×16 | pickup | docs/design/flow-ui-f1.json |
| `assets/pixel/pickups/heart.png` | 16×16 | pickup | docs/design/flow-ui-f1.json |
| `assets/pixel/tiles/door_closed.png` | 16×16 | tile | docs/design/flow-ui-f1.json |
| `assets/pixel/tiles/stairs_down.png` | 16×16 | tile | docs/design/flow-ui-f1.json |
| `assets/pixel/touch/btn_attack.png` | 64×64 | touch | docs/design/flow-ui-f1.json |
| `assets/pixel/touch/btn_dash.png` | 64×64 | touch | docs/design/flow-ui-f1.json |
| `assets/pixel/touch/btn_pause.png` | 48×48 | touch | docs/design/flow-ui-f1.json |
| `assets/pixel/touch/joystick_base.png` | 96×96 | touch | docs/design/flow-ui-f1.json |
| `assets/pixel/touch/joystick_knob.png` | 48×48 | touch | docs/design/flow-ui-f1.json |
| `assets/pixel/ui/hp_bar_fill.png` | 64×10 | ui | docs/design/flow-ui-f1.json |
| `assets/pixel/ui/hp_bar_frame.png` | 64×10 | ui | docs/design/flow-ui-f1.json |

### 5.2 已裁定不改的做法

- `assets/pixel/tiles/door_closed.png`（16×16）：出口门/战斗房门为 2 格宽、并排两张 16×16 door_closed.png（任务 #7 已裁定）；door_closed.png 不需要改、不列入需求。

### 5.3 程序绘制、不引用素材的界面元素

- **HUD 小地图 hud_minimap**：kind=minimap，程序按 5×5 逻辑格、每格 3×3 px 点 + 1 px 间距绘制（flow-ui ui.screens.hud.elements[9]），不引用素材。
- **HUD 暂停图标 hud_pause_icon**：kind=icon，程序绘制两条 3×10 竖条 #c8d4e6（热区 [294,0,24,20]）；触控暂停按钮另有现有 btn_pause.png。
- **Boss 血条与名字 bossHud**：全部为 rect/border/text，程序绘制，不引用素材。
- **面板/按钮/标题/死亡/胜利/暂停界面**：kind 为 panel/button/text/rect，程序绘制矩形与文字，不引用素材。
- **祝福卡标签色块**：标签为文字/色块（程序绘制），不引用素材。
- **开门后的门洞**：openDoorVisual：门洞 2 格不绘制 door 素材，按普通可行走地板（floor_a/floor_b/floor_c_moss）绘制，无碰撞；不需要「开门帧」素材。
- **楼梯出现光晕**：stairs_down.png 现有；appearing 用 alpha 0.35，active 全亮 + 光晕（光晕程序绘制），不另需素材。
- **敌人受击白闪 / 攻击前摇闪烁**：程序用白色遮罩（现有 getWhiteMask 同法）叠色，不需要受击帧素材。
- **Boss 阶段切换白闪（1.0 s 无敌硬直）**：core-loop 写「Boss 闪白光停止攻击与移动」→ 程序白色遮罩；content-f1 phase2Overrides 不要求二阶段专属外观帧。
- **Boss 冲锋红色预警条**：程序按 widthPx 26 绘制地面红条预警（telegraphSec 0.75 s），不引用素材。
- **伤害飘字 / 血条 / 经验条 / 冷却遮罩 / 瞄准线**：程序绘制文字与矩形，不引用素材。

### 5.4 复用现有素材，不请求新素材

- **闪避/冲刺残影（r_dash_blast 的残影、r_dash_slash 的瞬身残影）**：复用 `assets/pixel/hero/hero_walk_0.png`、`assets/pixel/hero/hero_walk_1.png`、`assets/pixel/hero/hero_walk_2.png`、`assets/pixel/hero/hero_walk_3.png`。复用现有主角行走帧，由程序按 alpha 衰减叠画（半透明是程序绘制参数，不是素材 alpha）；不请求新残影素材。
- **金币掉落/磁吸**：复用 `assets/pixel/pickups/coin.png`。flow-ui worldObjects.coin 已引用，现有。
- **血珠（回 10 HP / Boss 死亡回 20 HP）**：复用 `assets/pixel/pickups/heart.png`。flow-ui worldObjects.heart 已引用，现有。
- **宝箱**：复用 `assets/pixel/pickups/chest.png`。flow-ui worldObjects.chest 已引用，现有；开启后的外观由程序切换（不再可交互），不需要开箱帧。
- **房门/出口楼梯**：复用 `assets/pixel/tiles/door_closed.png`、`assets/pixel/tiles/stairs_down.png`。现有；门为 2 格并排两张（#7 裁定），不改。
- **F1 普通敌人（slime / bat / skeleton_archer）基础精灵**：复用 `assets/pixel/enemies/slime_0.png`、`assets/pixel/enemies/slime_1.png`、`assets/pixel/enemies/bat_0.png`、`assets/pixel/enemies/bat_1.png`、`assets/pixel/enemies/skeleton_0.png`、`assets/pixel/enemies/skeleton_1.png`。flow-ui enemySprites 已引用，现有；精英版另见 elite_* 请求。
- **玩家攻击/待机/行走、血条、心形、金币、触控攻击/闪避/暂停/摇杆**：复用 `assets/pixel/hero/hero_attack_0.png`、`assets/pixel/ui/hp_bar_fill.png`、`assets/pixel/ui/hp_bar_frame.png`、`assets/pixel/touch/btn_attack.png`、`assets/pixel/touch/btn_dash.png`、`assets/pixel/touch/btn_pause.png`、`assets/pixel/touch/joystick_base.png`、`assets/pixel/touch/joystick_knob.png`。flow-ui 已引用且 manifest 现有，不重复请求。

### 5.5 超出本卡范围（不请求）

- **武器/装备/升级图标（含 4 把初始武器卡面图标）**：flow-ui weaponSelect 的 4 张卡是 kind=card（weaponId + 文字），没有引用图标素材；art-spec §10 虽声明未做，但不属于本卡「flow-ui-f1.json 与 content-f1.json 引用而 manifest 没有」的范围。
- **各武器专属主角攻击帧（短弓/法杖/双刃）**：flow-ui/content-f1 未引用；现有 hero_attack_0..2 是长剑挥砍，本卡不扩张到武器外观。
- **房间装饰（柱子、火把、陷阱）、光照遮罩、开门帧、敌人受击/死亡帧**：flow-ui/content-f1 未引用这些素材（开门直接用普通地板绘制；受击用程序白闪）；art-spec §10 已声明未覆盖，留给后续批次。
- **Boss 死亡动画帧 / 二阶段专属外观帧**：flow-ui flow.boss 写 hp<=0 立即 bossFightActive=false、门重开、1.0 s 后楼梯 active；content-f1 phase2Overrides 只改数值；无来源要求专属帧。
- **敌人 charger/shaman/turret 及其投射物、Boss magma_colossus/abyss_warden_nightmare/magma_colossus_overload/lord_of_abyss**：tuning 中 unlockFloor 分别为 2/3/4 或 floors 不含 1，不属于 F1 首批可玩内容。
- **小地图房型图标**：flow-ui hud_minimap 是 kind=minimap，按 3×3 px 色点程序绘制，不引用素材。

## 6. 哪些是建议值、哪些需要实机确认

**由来源固定的数字**：

- 逻辑画布 320×180、基准格 16×16、HUD 20 px（flow-ui-f1.json gridSpec / tuning engine）。
- Boss 中心 (168,92)（spawnTile [10,4] 的格中心）、碰撞半径 14 px → 直径 28 px、画布 32×32 与之匹配（flow-ui flow.boss.spawnCenterPx、content-f1 bossF1.radiusPx）。
- 精英倍率 radiusMult=1.25、适用普通敌人只有 slime 与 skeleton_archer（content-f1 eliteVariant）。
- 敌方帧间隔 300 ms/帧（flow-ui enemySprites.*.frameMs）。
- 投射物速度/射程/数量：shortbow 320 px/s、maxRange 260；staff 240 px/s、maxRange 240、splashRadius 28；skeleton_archer 165 px/s、projectileCount 1；Boss fan 5（二阶段 7）弹、ring 12 弹（tuning weapons / enemies；content-f1 bossF1）。
- 剑气 widthPx 18、rangePx 110、pierce 1（content-f1 r_sword_wave effects[0]）。
- 祝福 ID/名称 21 张（tuning blessings 与 content-f1 blessings 顺序一致）。
- 交互按钮 1× 显示 48×48、2× 显示 96×96，素材像素必须等于显示尺寸的整数分之一（只允许 1×/2×）→ 素材 48×48（flow-ui touchLayout.controls[4].displayPx 与 integerMultipleRule）。
- 祝福卡 icon rectInCard [24,37,32,32] 逻辑像素（flow-ui cardContent.icon）。
- 爆炸动画约 0.25 s（core-loop 文字）；Boss 圆弹半径 4 px（core-loop 文字）。

**仍是建议值、需实机确认**：

- Boss 待机 2 帧、500 ms/帧、帧 1 上移 1 px；cast 姿态 1 帧仅用于 charge 前摇 0.75 s——帧数/节奏为建议值，需实机确认。
- 精英变体 16×16 素材由程序按 radiusMult=1.25 最近邻放大到 20×20：非整数倍放大可能出现像素宽窄不均，需实机确认观感；备选为美术直接出 20×20 原生画布、程序按 1× 绘制（画面尺寸不变，需 lead/程序确认）。
- 精英「紫金」调色板为本卡建议（tuning/content-f1 只写「切换精英调色板」未给具体颜色），需美术与 lead 确认；确认前美术可按 brief 配色。
- 投射物素材按「朝右 0°」绘制、程序按飞行方向旋转（最近邻）：与 art-spec「不旋转（翻转除外）」的旧表述不同，属本卡提出的例外，需程序确认实现方式（旋转绘制或改多朝向帧）。
- 法杖魔弹、短弓箭矢、Boss 圆弹、剑气波在 16×16/24×24 画布内的可见像素尺寸（8×8 / 12×4 / 8×8 / 10×18–20）为建议值，需与程序碰撞半径（projectileRadiusPx=3、Boss 圆弹半径 4）实机对齐。
- 祝福图标 16×16 源画布按 2× 显示进 32×32 逻辑像素卡面 icon rect：为建议值；若实机觉得表达力不足，备选 32×32 原生 1×（需 lead/程序确认）。
- 经验珠在 flow-ui 仅于流程文字中引用（无 asset 字段），本卡按 roomClear 掉落物补列为缺口；16×16 单帧为建议值。
- VFX 4 项（burn/frost_mark/explosion/shatter）为可延后增强项：尺寸、帧数、帧间隔均为建议值；首版由程序按占位方案绘制，不阻塞 F1。
- btn_interact 48×48 与 1×/2× 显示尺寸由 flow-ui 固定，不是建议值；单帧静态与现有 btn_attack/btn_dash/btn_pause 一致。

## 7. 同源来源与只读基线

| 来源文件 | 角色 | 字节数 | SHA256 |
|---|---|---|---|
| `docs/design/tuning-v0.1.json` | 数值与 ID 权威来源：敌人、武器、Boss、祝福、精英变体倍率 | 19186 | `9afa735b385ab7affe2db6d19697b4fa1c681c465d349ed8457603edf339229d` |
| `docs/design/content-f1.json` | F1 内容数据表：Boss 招式循环、精英变体 visualRule、祝福 effects、房间模板 | 49864 | `9cb3152d50a9091516fb4d64ee23984f8307ac5f21538b54dd5924d1753d01ec` |
| `docs/design/flow-ui-f1.json` | F1 流程与界面规格：worldObjects、touchLayout、blessingDraft 卡面、roomClear | 40803 | `a4149722cb3bcecabffffab2a4c05ca612b68f556e37b0032058990d06426daa` |
| `assets/pixel/manifest.json` | 现有素材清单（只读）：已有 37 条素材的路径与尺寸 | 9073 | `00e66d9e186adbdb6fb35cc199ff3f1c610631889f4085b455d3b1b0544ef353` |
| `docs/art/pixel-art-spec.md` | 像素美术规范（只读）：27 色调色板、命名、导出、锚点、未覆盖清单 | 11513 | `99538512f6d681ac95f22a7172bc8c2aaa6ee8ec5b0c04cf685664e8a9c26d05` |
| `docs/design/core-loop-and-numbers.md` | 核心循环与数值（只读）：视觉反馈文字描述（弹半径、白闪、残影、火焰、爆炸时长） | 83598 | `85e6b6c6061524767e70acb61ef21d9591faba36db1d4f642b3826faabbd402e` |

以上文件在本卡执行前后只读、哈希不变（校验脚本会断言）。本卡只新增：`docs/design/art-requests-f1.json`、`docs/design/art-requests-f1.md`、`docs/design/tools/verify_art_requests_f1.py`。

## 8. 校验脚本与实际运行输出

运行命令（只读，不写任何文件）：

```
python -X utf8 docs/design/tools/verify_art_requests_f1.py
```

脚本检查：JSON 结构与必填字段非空；建议文件名不与 manifest 现有条目重名（全路径与 basename）；所有设计 ID 与 sourceRefs 指针同源存在且 quote 命中；21 张祝福图标覆盖全部且只覆盖 tuning 的 21 张祝福；精英覆盖 applicableBaseEnemiesF1；F1 必需缺口（Boss / 精英 / 投射物 / 经验珠 / 21 图标 / btn_interact）无遗漏；manifest 已引用的 18 个现有素材没有被重复列入需求；门 door_closed.png 不在需求里；只读来源哈希与冻结文件哈希运行前后不变。

实际输出（退出码 0，由脚本真实运行回填）：

```text
[0] 只读加载
[0] 只读加载成功：art-requests-f1.json / art-requests-f1.md 存在并可解析（未写任何文件）
[1] 顶层结构与字段非空
[1] 顶层结构/字段非空通过：items=36，id 唯一，scopeLock 全 false，gridSpec 与 flow-ui 一致（320×180/16/20×10/HUD20）
[2] 来源哈希与冻结文件只读基线
[2] 来源哈希与只读基线通过：6 个来源文件字节数与 SHA256 全部匹配；8 个冻结文件哈希未变
[3] 建议文件名与现有 manifest 不重名、路径合法
[3] 命名检查通过：43 个建议文件路径全部为小写下划线、位于 assets/pixel/ 允许子目录、与 manifest 37 个现有条目无全路径或 basename 冲突；door_closed.png 未列入需求
[4] 帧数、帧关系与像素尺寸一致
[4] 帧数/尺寸一致通过：frameCount 与文件数一致、帧序号连续、单帧与多帧的帧关系/帧间隔规则成立；6 个多帧项均写明位移帧或独立姿态
[5] designIds 同源存在性
[5] designIds 同源通过：bossId/enemyId/weaponId/blessingId/controlId/bossMoves/effectOps 均可在 tuning-v0.1.json、content-f1.json、flow-ui-f1.json 查到
[6] sourceRefs 指针可解析且 quote 命中
[6] sourceRefs 同源通过：150 条引用全部可在 tuning-v0.1.json / content-f1.json / flow-ui-f1.json 中解析，带 quote 的全部命中原文
[7] 21 张祝福图标全覆盖
[7] 祝福图标覆盖通过：21 项 icon_<id> 与 tuning-v0.1.json blessings[0..20] 一一对应，全部 must_have，标题含 tuning 名称
[8] 精英变体与 F1 必需缺口覆盖
[8] 必需缺口覆盖通过：Boss 待机×1、精英变体=['skeleton_archer', 'slime']（不含 bat）、投射物含 shortbow/staff/skeleton_archer/abyss_warden(fan+ring)、经验珠×1、btn_interact×1 全部列出
[9] 现有素材不重复列入
[9] 现有素材不重复列入通过：来源共引用 18 个现有 png 全部在 manifest；需求 43 个路径与 manifest 无交集；反向核对无遗漏引用
[10] 优先级、占位方案与实机确认标注
[10] 优先级与占位通过：must_have=30、defer=6；每项均写了程序占位做法；needsRuntimeConfirm true=35 / false=1
[11] MD 与 JSON 一致
[11] MD 与 JSON 一致通过：36 个 item id/标题/建议路径/优先级、18 个现有素材路径均在 MD 出现；第 8 节实际输出块已回填并含 [0]..[12] 与通过句
[12] 范围锁定
[12] 范围锁定通过：运行前后 8 个只读基线文件 SHA256 不变；本卡三文件 docs/design/art-requests-f1.json / docs/design/art-requests-f1.md / docs/design/tools/verify_art_requests_f1.py 存在

ALL CHECKS PASSED: art-requests-f1.json 与 art-requests-f1.md 校验全部通过（共 13 条通过断言），退出码 0
```

## 9. 范围锁定

- 只新增 `docs/design/art-requests-f1.json`、`docs/design/art-requests-f1.md`、`docs/design/tools/verify_art_requests_f1.py`；未修改已验收文件（core-loop-and-numbers.md、tuning-v0.1.json、content-f1.json、content-f1.md、flow-ui-f1.json、flow-ui-f1.md），未写 `game/`、`assets/`、`docs/art/`。
- 范围外：主机、联机、付费、账号登录/云存档（scopeLock 全 false）。

