# #21 第二轮复核执行清单（round2-checklist.md）

- 作者：织码3（只读复核；写范围仅 `docs/review-combat/`）。
- 建立时间：2026-12-26 18:55 前后（**在 #10 submit 之前**；按主理人 18:53 指示，本清单只依据 round1 报告与 #10 Thread seq=24 的逐条交账，**未读 game/ 任何文件**）。
- 用途：拿到 #10 提交版后的执行脚本。跑完后把结论填进 `round2-findings.md`，本清单保留为方法记录。
- 输入：`round1-findings.md`（sha256 8B2EF06A2F36701B7F1B4FE1103D24D5C1C890D0FAA2662C09562D151D732114，48,078 B）；#10 Thread seq=24 交账（织码）；#10 Thread seq=23 裁定（4 项 FAIL 分类）；#21 Thread seq=1/2/4；主理人 18:42、18:48、18:53 追加口径。

## 0. 触发、认领与冻结快照

- [ ] 触发：看板 #10 状态变成 `pending_acceptance`（或主理人在 #21 Thread 通知已 submit）→ **立刻** `team tasks` 查 #21 最新 revision → claim（expectedRevision）。
- [ ] 读 #21 Thread 记 headSeq；读 #10 Thread 最新 headSeq 与 **#10 submit 的 submission/证据正文**（逐条自证输出：F01_ALTAR_META_SAME_SOURCE、F03～F06、verify 日志）。
- [ ] 不写 `game/`、`docs/review/`、`docs/design/`、`assets/`、`docs/qa/`；只写 `docs/review-combat/round2-findings.md`（本清单已先建）。不运行会写原工作树的命令（`npm run build`、原目录 `npm run verify` 等）——需要运行时只在 `%TEMP%` 副本跑。
- [ ] 快照（记进 findings §0）：`Get-ChildItem` 的 Length、LastWriteTime（HH:mm:ss）与 `Get-FileHash -Algorithm SHA256`，至少覆盖：
  `game/src/main.ts`、`game/src/game/{scene,renderer,flowUi,flowSpec,assets,tuning,persistence,content,blessings}.ts`、`game/src/ui/touchControls.ts`、`game/src/core/input.ts`、`game/index.html`、`game/src/style.css`、`game/scripts/{verify,content6,flow10,self-verify-fixes}.mjs`、`game/README.md`、`game/package.json`；若有 `game/artifacts/*` 或 `game/dist/*` 一并记。
- [ ] 冻结校验：核对 docs/design 与 manifest 的 sha256 与本清单 §0.1 一致；不一致就记录是哪份、mtime、是否有人改过（只记录，不修改）。
- [ ] 复核期间若工作树变化：重读变化文件并在 findings 标「提交后变化，以提交时快照为准 + 变化时间」。

### 0.1 提交前已记录的规格基线 sha256（2026-12-26 18:53 前后，只读计算）

| 文件 | bytes | mtime | sha256 |
|---|---|---|---|
| docs/design/tuning-v0.1.json | 19186 | 16:27:24 | 9AFA735B385AB7AFFE2DB6D19697B4FA1C681C465D349ED8457603EDF339229D |
| docs/design/tuning-v0.1-addendum.json | 20419 | 17:03:23 | AFE1537A4EBF8AE5142AC8A2731AB93F3F97DE698030C28F1648541A1583EDE3 |
| docs/design/tuning-v0.1-addendum-2.json | 13809 | 17:48:59 | 6B76DD1A0D591D93984051FCF6ADD8ADDE71D96D4F8BD10C92F3C15BB1571EEC |
| docs/design/content-f1.json | 49864 | 16:35:53 | 9CB3152D50A9091516FB4D64EE23984F8307AC5F21538B54DD5924D1753D01EC |
| docs/design/flow-ui-f1.json | 40803 | 16:45:13 | A4149722CB3BCECABFFFFAB2A4C05CA612B68F556E37B0032058990D06426DAA |
| docs/design/core-loop-and-numbers.md | 83598 | 16:27:15 | 85E6B6C6061524767E70ACB61EF21D9591FABA36DB1D4F642B3826FAABBD402E |
| assets/pixel/manifest.json | 24137 | 17:45:31 | 53168CD48B2DA3A91BC4493E1B37714B5D90711432CF4FC46E0514BD3ECB12A0 |
| docs/review-combat/round1-findings.md | 48078 | 18:08:11 | 8B2EF06A2F36701B7F1B4FE1103D24D5C1C890D0FAA2662C09562D151D732114 |

## 1. 通用取证手段（与 round1 同口径）

- 纯函数：用 `game/node_modules/esbuild` 的 build API 把单个 TS 模块 bundle 成 cjs 到 `%TEMP%\zm3_r2\`（platform:'node', format:'cjs', bundle:true），node 调用导出；**只写 %TEMP%**。本轮需重新建脚本（round1 的临时文件已删）。
- 静态：`Select-String -Path ... -Pattern ...` / 读文件引文；**按引文不按行号**（round1 行号全部作废）。
- 类型：`cd game; npx tsc --noEmit`（不写盘）——若它写 tsbuildinfo，改在副本或加 `--incremental false`。
- 运行时：只允许在 `%TEMP%` 副本（见 §5）跑；原目录只读。
- 类别判定规则（互斥，先看数值依据）：设计有字段且程序读取＝**同源**；设计无字段/标 `provisional`＝**程序占位**；设计有定值而程序另写一份（没读）＝**硬编码残留**。每项必须归一类。
- 每条发现结构：编号 / 严重度（沿用 round1；新问题另编号 N-xx）/ 修复状态（已修复｜部分修复｜未修复｜修复引入新问题）/ 代码引文（按引文）/ 规格依据（文件＋字段路径＋原文引文）/ 可复现检查方法（命令＋输出）/ 建议修法 / 复核时间。

## 2. F-01～F-10 逐条执行项

### F-01 祭坛同源（阻断）——织码交账：已修
- 交账（seq=24）：「`persistence.ts` 全部从 `TUNING.deathAndRestart.metaUpgrades` 读 `maxRank` 与三组 `rankCosts`（按 id `meta_hp/meta_dmg/meta_dash` 映射 hp/dmg/dash）；`sanitizeSave` 的 meta 上限改为 `altarMaxRank`；README 旧口径作废」；自证 `F01_ALTAR_META_SAME_SOURCE`。
- 静态核对：
  - [ ] `Select-String -Path game\src\game\persistence.ts -Pattern 'metaUpgrades|metaFullUpgradeTotalCost|PLACEHOLDER_ALTAR|altarMaxRank|rankCosts|altarUpgradeCost|30|Math\.pow'`：确认无 30/翻倍/5 级残留、无 `PLACEHOLDER_ALTAR_*` 导出；`metaUpgrades` 从 `TUNING.deathAndRestart.metaUpgrades` 读；三条线按 id 映射。
  - [ ] `Select-String -Path game\src\game\flowUi.ts,game\src\main.ts -Pattern 'altarUpgradeCost|altarMaxRank|metaUpgrades|altarOpen|ALTAR_BUTTONS'`：确认调用方传的是线 id（或新签名）且价格显示用同源函数；购买时扣 shards、加 metaRanks、写存档。
  - [ ] `Select-String -Path game\README.md -Pattern '30|5 级|占位|metaUpgrades|祭坛|390'`：确认旧「30 起翻倍、最高 5 级、无设计依据」表述已作废并改为同源；找到「门禁」名。
  - [ ] 找门禁：`Select-String -Path game\scripts\*.mjs -Pattern 'metaUpgrades|rankCosts|390|F01_ALTAR|altarUpgradeCost'`；读该门禁断言体：是读 JSON 算期望，还是硬写 20/40/60（可接受但注明）；是否检查 README 无旧表述。
- 纯函数实测（bundle persistence 后按提交签名调用）：
  - [ ] 三条线 rank 0→1,1→2,2→3 的 cost：hp 20/40/60；dmg 25/50/75；dash 20/40/60；到 maxRank 后的返回值（0/null，按签名）与规格一致；三条线满级合计 `120+150+120=390`，并确认是否读到 `metaFullUpgradeTotalCost`（若未读、只算出来，记录分类）。
  - [ ] `sanitizeSave({metaRanks:{hp:99,dmg:-3,dash:2.9}})` → 期望 `{hp:3,dmg:0,dash:2}`（不再 5）。
  - [ ] `sanitizeSave({})` 默认值、非法 meta 类型均不崩。
- 通过标准：代码读 `metaUpgrades`、数值与上表全等、sanitize 上限 3、README 无旧口径且存在门禁；若 README 旧口径还在→部分修复。

### F-02 数值同源（阻断，**本轮不修，归 #12**）——织码交账：未改，未把 360 写进新断言，未声称已同源
- 只确认三件事（不要求修）：
  - [ ] `Select-String -Path game\src\game\tuning.ts -Pattern 'PATTERN_PARAMS|swordWaveSpeedPx|addendum'`：确认仍 12 项、`swordWaveSpeedPx: 360`、未 import addendum（记「未修复，归 #12」）。
  - [ ] 「没有新断言把 swordWaveSpeedPx 写成 360」：`Select-String -Path game\scripts\*.mjs -Pattern 'swordWaveSpeedPx|360'` 逐条看命中——新门禁（flow10.mjs / self-verify-fixes.mjs 等）不得出现把 360 当正确值的断言；旧 verify.mjs 顶部 `GAP_PARAMS` 的 360（round1 §7.3 已记）若无新增断言则照实写「旧测试侧字面量仍在，属 #12 范围，未见新断言」。若发现新断言期望 360 → 记为「修复引入/遗留冲突」。
  - [ ] 「没有任何文档/注释声称 12 项已同源」：`Select-String -Path game\README.md,game\src\game\tuning.ts,game\src\game\scene.ts -Pattern '同源|12 项|PATTERN_PARAMS'`；README §8.2/§9.3 应写「设计权威定值 330（建议初值、待实机调校）」「已知偏差由 #12 收口」，不得写 12 项已同源。若 README 仍写 360 为定值或已同源 → 记偏差。
  - [ ] 重跑 bundle tuning.ts 与两份 addendum 比对（应仍是 10 项同值 + 1 项 360≠330 + projectileRadiusPx 属 provisional）。
- 通过标准：三件事都满足即「记录为未修复（归 #12），无新增错误断言/声明」。

### F-03 灼烧死亡爆炸（一般）——交账：已修
- [ ] `Select-String -Path game\src\game\scene.ts -Pattern 'wasBurning|e\.burning = false|bs\.pyroCore'`：`const wasBurning = e.burning;` 必须在清 `e.burning=false` **之前**；判定改 `if (bs.pyroCore && wasBurning)`；`flameExplosion` 仍由该分支调用（无第二处破坏）；查 `wasBurning` 其它使用无误。
- [ ] 若新门禁/自证含 F03（bundle scene 或 headless）→ 跑/读；否则静态给结论并注明「行为未在无头环境实测」。
- 规格依据照抄 round1（content-f1.json blessings[id=r_pyro_core].effects[1]：timing onBurningEnemyKilled / op explodeAroundPosition / radiusPx 36 / baseDamage 16 / maxChainDepth 2 / scaleWithDamagePct false）。
- 通过标准：引文显示先存 wasBurning 再清、条件用 wasBurning。若顺序没改或 wasBurning 也在清之后取→未修复。

### F-04 多重弹幕单发折扣（一般）——交账：已修
- [ ] `Select-String -Path game\src\game\scene.ts -Pattern 'situationalMultLossPerExtraProj|extraProjPerStar|shotDamageMult|multishotFan|spreadDegPerExtraProj|maxProjectilesHardCap|round4|extraCount'`：读 `startRangedAttack` 全段引文。
- [ ] 核对：extra = star × extraProjPerStar（不再把 star 当额外弹数）；总弹数 n 受 maxProjectilesHardCap 封顶且该值来自效果字段；单发 `shotDamageMult = 1 - loss × (n−1)`（1 星 n=2→0.88；2 星 n=3→0.76）——按 content：`situationalMultLossPerExtraProj` 0.12 → 1−0.12=0.88、1−0.24=0.76；spread 读 `spreadDegPerExtraProj`；每发 `damage = round4(w.damage.value * shotDamageMult)` 且 `round4` 四舍五入/截断行为要读定义（round4 若为保留4位小数可接受）。
- [ ] 确认 `?? 7` 兜底是否移除（若仍在且 maxProjectilesHardCap 缺省可绕过 → 记 F-09 相关偏差仍存在 / 或 F-04 部分修复）。
- [ ] 有无被其它弹道（staff 溅射/穿透/situational）误用；用 grep `shotDamageMult` 所有出现确认只作用于 multishot 的 shot。
- 通过标准：引文公式与字段读取对上、1 星 0.88 / 2 星 0.76 可算出来；若只改了折扣但没读 extraProjPerStar→部分修复。

### F-05 dash 含 metaDamagePct（一般）——交账：已修
- [ ] `Select-String -Path game\src\game\scene.ts -Pattern 'scaleWithDamagePct === true'` 找 `scheduleDashBlast` 与 `applyDashSlash` 两处：应为 `1 + bs.damagePct + this.metaDamagePct`（仅当 `scaleWithDamagePct === true`）。
- [ ] 确认 2 处都改到；其它 `damagePct` 的计算未被改坏（metaDamagePct 是否已含在别处、不要重复加）。
- 通过标准：两处引文均含 metaDamagePct。

### F-06 保底换卡按权重随机（一般）——交账：已修
- [ ] 读 `game/src/game/blessings.ts` `drawDraftChoices` 保底分支（`Select-String ... -Pattern 'archetypeGuarantee|weightOf|cRoll|remaining|tag'`）：候选＝可用池中带 tag 且不在当前 3 张；按 `weightOf` 加权累计随机（cRoll -= weightOf，用 rng() 初始化）；被替换目标仍是「当前 3 张中权重最低的非 t 卡」；只有 1 个候选时必选它；tieBreak 逻辑不变。
- [ ] 可复算：用固定 rng 的 stub / loop 多次调用 `drawDraftChoices`（若导出可调；否则静态）确认替换卡不再恒为最高权重，且各候选有非零概率；若不能调用，说明仅静态并写未覆盖。
- 通过标准：权重随机抽；若只加了 loop 但仍排序取第一个→未修复；若把「被替换卡」规则也改错→新问题。

### F-07 c_crit cap 0.8（建议；归 #12）
- [ ] 确认代码仍 `critChanceAdd += per * star;` 无 cap（`critChance` 分支）；在 findings 记「未修复（归 #12，已在 #10 提交说明写明）」。
- [ ] 核对 #10 提交说明（seq=24 或 submit 正文）里 F-07 的归口句；未写明 → 注记。
- 规格依据：content-f1.json blessings[id=c_crit].effects[0] cap 0.8；F1 最大 0.23，当前不可达。

### F-08 上限字面量 0.4 / 2.0（建议；归 #12）
- [ ] grep `Math\.min\(0\.4|Math\.min\(2\.0|groupCapWithMeta|dashCap`：确认 `Math.min(0.4, …)`、`Math.min(2.0, 1 + bs.attackSpeedPct)` 是否仍在（预期仍）；记「未修复（归 #12）」。
- [ ] 核对提交说明归口句。

### F-09 其它小残留（建议；归 #12）
- [ ] grep 下列引文是否仍在：`const floor = 1;`、`queueDraft('common', 'level_up')`、`: 7`（hardCap 兜底）、`BOSS.summonMaxAlive`（vs op.maxAliveSummons/enemyId）、`scene.runTime / 0.45`、`drawSlashes` 的 `reqNum(MELEE_WEAPON.rangePx`。
- [ ] 逐项记录「仍在（未修复，归 #12）」或「已顺手修」；核对提交说明归口句。F-04 若已改读 maxProjectilesHardCap，注意 `:7` 是否同步移除。

### F-10 sanitizeSave 拒绝非法值（建议）——交账：已修
- [ ] bundle persistence 实测：`sanitizeSave({lastUsedWeapon:'bogus'}).lastUsedWeapon` → `longsword`；`sanitizeSave({lastUsedWeapon:'staff'}).lastUsedWeapon` → `staff`；四把初始武器均通过、其它字符串拒绝。
- [ ] `sanitizeSave({records:{bestClearTimeSec:-5}}).records.bestClearTimeSec` → 期望 `null`（round1 修法「只接受 >=0 有限数」；若归零需记录实现 0 是否被规格允许）；`0`、正数通过；`NaN/Infinity` 拒绝。
- [ ] meta 99 → 3（与 F-01 同一断言）。
- [ ] `settlementCommitted`：`Select-String -Path game\src\main.ts,game\src\game\scene.ts -Pattern 'settlementCommitted|lastSettlement|writeSave|settleRun'`；确认 main 有实际写入点（交账说 main.ts:277，按引文找）、`scene.settlementCommitted` 提前 return 幂等、`scene.restart()` 重置 false；确认该写入点在 `settleRun` 之后且在重开之前只执行一次。

## 3. main.ts 接线与 Q-01～Q-03

- [ ] Q-01：`Select-String -Path game\src\main.ts -Pattern 'flowState|tickDying|tickDraftAge|loadSave|writeSave|altarUpgradeCost|META_RULES|DRAFT_RULES|beginDying|abandonRun|canInteractNow|setAimVector|weapon_select|pause|title'` → 逐项确认有实际调用（不是只声明）。核对：
  - title→weapon_select→playing 的状态转移与入口（按钮/键盘/触控）；
  - dying 的 `tickDying(realDt)` 被渲染循环按真实 dt 调用、0.8 s 后 death；
  - 三选一 `tickDraftAge` 被调用（防误触 0.25 s）；
  - altar 打开/购买/关闭与 `altarUpgradeCost` 接线；
  - 4 把武器选择入口与 lastUsedWeapon 高亮；
  - 真实运行证据：读 #10 submit 的 verify/冒烟输出；若需，副本跑指定门禁（见 §5）。
- [ ] Q-02：`settlementCommitted` 写入点存在；追 settleRun 的调用路径（HP 归零→dying→tickDying→death→settleRun；victory；abandonRun）确认每种结束都恰好 commit 一次；重开（restart）不重复入账、不清 shards/metaRanks/records；刷新后从 save 读回。记录 `writeSave` 调用时机（death/victory/购买后等）。
- [ ] Q-03：`sanitizeSave` 拒绝 `bogus` 后 `lastUsedWeapon` 只会是 4 把初始武器之一；main 是否直接 `getWeaponTuning(lastUsedWeapon)` 不再可能抛错（引文）。若 main 仍另有校验也不影响结论。
- 结论写成「已收口 / 仍待确认（缺什么）」。

## 4. 新增核对项（#21 Thread seq=2、seq=4；#20 D-04）

### 4.1 FLOW10_DEATH_ALTAR_RESTART_AND_RUN_START_RESET
- [ ] 读提交版 verify/flow10 结果：该门禁是 PASS 还是 FAIL；`Select-String -Path game\scripts\*.mjs -Pattern 'FLOW10_DEATH_ALTAR_RESTART_AND_RUN_START_RESET'` 找测试体与断言；读它点按/按键步骤（开祭坛→Esc→R 等）。
- [ ] 读 `game/src/main.ts`（及 flowUi.ts）中 `altarOpen` 全部出现：设置点、关闭点（drawAltar/setAltarOpen/Esc）、重开路径（keydown R / 'r' / restart）。确认：Esc 关闭祭坛后 `altarOpen` 是否仍为 true 或被谁复位；R 的 handler 是否因 `altarOpen` 守卫提前 return 而不进 weapon_select。
- [ ] 判定：**已修**（有复位改动且门禁 PASS）还是 **仍失败**（给出引文缺口）；若仍失败，写清 `altarOpen` 复位缺口、复现步骤（开祭坛→Esc→R，预期进 weapon_select）、影响（重开路径失效）、临时规避（刷新页面）；检查提交说明是否列入「已知功能缺陷」并标「#14 必修」；并在结论写「#14 必修」。
- [ ] 不要写成测试脚本问题（主理人 seq=23 已裁定它是真实功能缺陷）。

### 4.2 FLOW10_ELITE_1_25_NEAREST_PIXEL_MAPPING（检查脚本取测对象有误？）
- [ ] 读 `renderer.ts`：`getNearestScaled` 实现（缓存生成、源索引表达式）、drawEnemies 精英分支如何用它（drawW=20?）。核对源索引序列 d=0..19 == floor(d*16/20) == `[0,0,1,2,3,4,4,5,6,7,8,8,9,10,11,12,12,13,14,15]`；最大值 15<16；是否真正用于 drawImage 的源（source canvas/drawImage src rect），而不是只造了一个没人用的数组。
- [ ] 读改后的门禁（flow10.mjs 中 `FLOW10_ELITE_1_25_NEAREST_PIXEL_MAPPING` 测试体）：它实际调用/读取的是什么？是调用 renderer 导出函数、读取缓存 canvas 像素、还是只复算公式？判断「真的测 renderer 产物」是否成立；若只是重复公式，如实写「测试仍非端到端，证据强度有限」。
- [ ] 断言目标值是不是 `floor(d*16/20)` 原样（不放松：不改成 round、不改成范围/容差、不改成只测 drawW 20）；有没有对比旧断言的条件（无旧文件就按「目标值是否仍等于规格公式」判断并说明无法对旧版做 diff）。
- [ ] 独立核对 manifest 四条精英素材 `display_scale: 1.25`（assets/pixel/manifest.json），content-f1 eliteVariant.radiusMult 1.25；报告「判定是否成立」。
- [ ] 若通过：#10 专项门禁应为 PASS；在 findings 写清实测。

### 4.3 FLOW10_PROJECTILE_ROTATION_DIRECTION（检查脚本取测对象有误？）
- [ ] 读 renderer.ts 投射物绘制：是否 `ctx.translate(x,y); ctx.rotate(Math.atan2(vy,vx) + 补偿角)`（或等价）+ 锚点在中心；补偿角是否按素材朝向（0° 朝右 → 0）。读 `drawProjectiles`/`getNearestScaled` 相关。
- [ ] 读改后的门禁测试体：它如何测量——是否读 canvas 像素（箭头尖端/最长轴）或调用 renderer 产物；断言目标是否仍为 `atan2(vy,vx)`（按屏幕坐标 y 向下，角度容差要记）、有没有放松角度容差或改测运动方向而非渲染方向。
- [ ] 判断「用质心算角度有误」是否成立（非对称贴图质心≠尖端方向）；给出「实现满足 / 不满足」与「脚本是否真测 renderer / 断言是否放宽」两条结论。
- [ ] 若通过：门禁 PASS。

### 4.4 标题「设置」入口（D-04，来自 #20 已验收报告；裁定 #20 Thread seq=11）
- 口径原文：#21 seq=4——从标题点「设置」应打开 `pause_settings` 覆盖层且 `returnTo='title'`；返回按钮按 returnTo 显示「返回标题」或「返回暂停」，不得跳到不存在的暂停状态；`flow-ui-f1.json` 里 `title_settings_btn.action` 字面量是 `open_settings`，而状态机 `overlays` 枚举里没有它。
- [ ] `Select-String -Path game\src\game\flowUi.ts,game\src\main.ts -Pattern 'title_settings_btn|open_settings|pause_settings|returnTo'` → 看 action 映射：是否把 `open_settings` 处理成 openOverlay('pause_settings', returnTo='title')？还是直接拿字符串 openOverlay(action) 失败/无操作？按钮是否可达？
- [ ] 返回按钮文案：`returnTo` 为 title 时显示「返回标题」，pause 时显示「返回暂停」；是否写死「返回暂停」？点返回是否回到 title 而不是不存在的暂停状态？
- [ ] 判定：① 是否按口径实现（代码引文）；② 若把 action 字符串直接映射到 pause_settings，返回按钮是否写死「返回暂停」；不符合→写「#14 必修」＋复现步骤（标题→点设置→期望 pause_settings 且 returnTo title→实际…）。
- [ ] 参考已裁定口径（若提交版实现成别的样子，照实记偏差）：D-02 暂停「返回标题」不结算印记（有意设计）；D-03 设置项首版 4 个开关；D-06 精英只用 content-f1 两个模板。

## 5. 负向测试（至少 1 个 #10 新增门禁；只在 %TEMP% 副本）

1. [ ] 找 #10 新增门禁：`flow10.mjs` 的 `FLOW10_*` 或 `self-verify-fixes.mjs` 的条目；读脚本 argv/入口判断能否单跑某项（例如 `node scripts/verify.mjs --only <name>` 或 `node scripts/flow10.mjs`）；若只能全量，副本里跑全量。
2. [ ] 建副本：`$dst = Join-Path $env:TEMP 'zm3_r2\copy'`；用 robocopy 把 `game`（/XD node_modules dist artifacts 或整份）、`docs/design`、`assets/pixel` 复制到 `$dst`（保留 `docs/review-combat` 不需要）。node_modules 用 junction 指向原 `C:\Users\29221\works\game\node_modules`（只读依赖；若脚本不接受，则 robocopy 整份）。**副本路径不写进原工作区**。
3. [ ] 副本里先跑选定门禁一次：应 PASS（记退出码与输出）。
4. [ ] 只改副本中的目标（例如把 `persistence.altarUpgradeCost` 的 20 改成 21，或把 renderer 的 `getNearestScaled` 源索引改错一位——选能最快触发该门禁失败的改动；绝不能改原目录）。再跑同一门禁：应 FAIL，记输出中该门禁名、断言信息、退出码。
5. [ ] 删除 `%TEMP%\zm3_r2\copy` 整份（`Remove-Item -Recurse -Force`，前确认路径在 $env:TEMP 下）；核对原文件 sha256 与步骤 0 快照完全相同（至少 mutated target 的上一级文件）。
6. [ ] findings §5 记：门禁名、副本位置、改坏方式、基线/失败输出与退出码、清理、原哈希 before/after、结论。
- 备选：若门禁整个无法在副本运行（缺浏览器、路径写死等），如实记「负向测试未完成」及原因并在未覆盖项列出；不能拿原目录凑。

## 6. 数值三分类（本轮必须逐项标注、不得有未标注项）

- [ ] 沿 round1 §7 三类表逐项重核（同源项只抽核代表 + 变化项，重点重列被改动的）：F-01 祭坛三组 rankCosts / maxRank / total 390 → 应变为「同源」；F-02 的 12 项：`projectileRadiusPx` 属「程序占位」（addendum provisional:true，仍写死，归 #12）、其余 10 项 + swordWaveSpeedPx=360 属「硬编码残留」（归 #12）；F-04 的 loss/spread/hardCap 由硬编码变同源（若已读 `multishotFan` 字段）；F-05 的 metaDamagePct 加成同源；F-06 权重同源（weightOf 读 flow 文本）；F-07/F-08/F-09 的遗留：0.4、2.0、floor=1、'common'、??7、0.45、drawSlashes longsword.rangePx、bossSummon 等 → 硬编码残留（归 #12，除已顺手改的）。
- [ ] 程序占位（#10 seq=24 自报，要逐条确认在代码里并已标注）：`flowUi.ts` 的 `ALTAR_BUTTONS` 与标题框 `[72,30,176,12]`（祭坛/标题框布局 rect 规格没给）；`flowSpec.ts` 中文说明句数值解析的 `: 1` 兜底（正常路径全取规格原值）；`touchControls.ts` 的 `SAFE_INSET_CSS_PX = 4`（不在本卡重点，但列出避免漏标）；`projectileRadiusPx=3`；`maxProjectilesHardCap` 的 `??7` 若仍在算硬编码残留还是兜底（按性质：有字段却留兜底 → 硬编码残留）。
- [ ] 表格：项 | 分类（三选一） | 来源（文件＋字段路径或代码引文） | 证据（实测/引文）。若某值已改读规格→同源并引代码。不得留「未标注」项；不确定的放「待确认」并写缺什么。

## 7. 交付与提交前检查

- [ ] 填 `docs/review-combat/round2-findings.md`（可改骨架，保持章节）；把本清单也没改（清单是准备稿）。
- [ ] 统计：已修复 / 部分修复 / 未修复 / 修复引入新问题 各几条；已确认偏差、待确认项、未覆盖项分列；每条 F 有复核时间。
- [ ] 报告末尾附：文件路径＋字节数＋sha256；复核命令与输出摘录；`git` 不可用（repo 无 .git）→ 用 `Get-ChildItem docs\review-combat` 与 mtime 佐证只读；原 game/ 哈希未变。
- [ ] 提交前重读最新工作树（文件 mtime/hash）确认未变；如果 #10 被要求返工或验收后改变文件，记清。
- [ ] `team submit`（#21）证据：findings 路径/字节数/统计/命令/负向测试记录；Thread 回复主理人与织码（如发现偏差）。
- [ ] 等试炼验收；被要求修改就按 thread 指示补。
