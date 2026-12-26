# 规格自洽性复核报告 v1：八份已验收规格数值与口径交叉核对

Task #20（`tsk_01MARX80YFPT7N77CG1ARH`），编制：筑梦（玩法设计 `mem_design`）。本报告与 `docs/design/tools/verify_spec_consistency.py` 为本卡仅有的两个新增文件；所有已验收规格文件一个字未改。

## 0. 核对范围、八份核心文件与基线哈希

### 核对口径说明

- **八份核心核对文件**：`resultDefinition` 列出的六份主文件（含 `content-f1.json` 与 `content-f1.md`、`flow-ui-f1.json` 与 `flow-ui-f1.md` 镜像对）加两份只增补不改主表的数值增补（`tuning-v0.1-addendum.json`、`tuning-v0.1-addendum-2.json`），共八份；同时把 `tuning-v0.1-addendum.md`、`tuning-v0.1-addendum-2.md`、`art-requests-f1.json` 与 `art-requests-f1.md`、`tuning-playtest-criteria-v1.md` 作为扩展参照一并纳入交叉验证（因此卡面与 QA 中提到的「五份规格与两份增补」全部覆盖）。
- **三类差异严格定义**：① **规格之间确实矛盾**：两份及以上已验收规格对同一字段/规则给出互斥口径，给出建议裁定方与改法；② **规格一致但下游口径已过期**：已验收规格自身不冲突，但登记值或下游文档/程序常量停留在旧版本，给出过期来源与刷新去向；③ **规格留白未定义**：某字段/面板/交互在规格中未给出定义，**只登记不裁定哪侧为准**，供主理人决定是否补规格。
- **严重度三档**：`阻断`（会导致门禁假失败或无法按设计定值开测）、`一般`（会导致规则/字段/界面实现分歧）、`建议`（首版可降级或延后处理的细节）。
- **引文规范**：全部引文由脚本从源文件实时切取原文（`.json` 取字段路径对应值的逐字节原文，`.md` 取完整源行），`locator` 一律为 JSON 字段路径（点号+下标）或 Markdown 所属标题行原文，**不写任何行号**；所有缺席断言由脚本实测核验。
- **并发写入范围归属**：遵循团队既定口径 `ref-scope-gate-concurrent-writes`（#9 验收确立）：并发任务同时写工作区时，范围锁定核本卡 writeScopes 内文件改动，其余目录写入按时间窗与内容归属判给并发会话。本任务期间织码 `#10/#12` 在写 `game/`（例如新增了 `game/scripts/flow10.mjs`）、丹青 `#16` 可能写 `assets/`，均属并发合法改动而非本卡越界；本卡硬基线锁死的是 `docs/design` 下全部 **21 个既有文件** 的 SHA256 零变化。

### 八份核心文件实测字节数与 SHA256

| # | 文件路径 | 字节数 | SHA256 |
| --- | --- | --- | --- |
| 1 | `docs/design/core-loop-and-numbers.md` | 83598 | `85e6b6c6061524767e70acb61ef21d9591faba36db1d4f642b3826faabbd402e` |
| 2 | `docs/design/tuning-v0.1.json` | 19186 | `9afa735b385ab7affe2db6d19697b4fa1c681c465d349ed8457603edf339229d` |
| 3 | `docs/design/tuning-v0.1-addendum.json` | 20419 | `afe1537a4ebf8ae5142ac8a2731ab93f3f97de698030c28f1648541a1583ede3` |
| 4 | `docs/design/tuning-v0.1-addendum-2.json` | 13809 | `6b76dd1a0d591d93984051fcf6add8adde71d96d4f8bd10c92f3c15bb1571eec` |
| 5 | `docs/design/content-f1.json` | 49864 | `9cb3152d50a9091516fb4d64ee23984f8307ac5f21538b54dd5924d1753d01ec` |
| 6 | `docs/design/content-f1.md` | 42615 | `09effcf4251b033dca489dca07aadbc0563da7c9ea8083c5029d49c75a19cf51` |
| 7 | `docs/design/flow-ui-f1.json` | 40803 | `a4149722cb3bcecabffffab2a4c05ca612b68f556e37b0032058990d06426daa` |
| 8 | `docs/design/flow-ui-f1.md` | 45747 | `0c00b09ea2b0a4e977c44edda596c77446a4b41d58a8702d8911a1c42520d37f` |

## 1. 八个维度交叉核对矩阵

> 卡面点名七个维度：数值、键名、状态机状态名、界面元素与 rect、公式引用、奖励与祭坛参数、敌人字段；并加一节「规格间哈希基线引用」横向串查（矩阵内同时归入「键名」维度），合计 24 行核对项。

| 编号 | 核对维度 | 核对对象 | 核对方法（只读） | 结论 |
| --- | --- | --- | --- | --- |
| M-01 | 数值 | 逻辑画布 320×180、HUD 高 20、房间区 320×160、20×10 格、tile 16×16、内空 18×8 | python -B 比对 core 第 2 节、content gridSpec、flow gridSpec 数值 | 一致：三处均为 320×180 / 16×16 / HUD 20 px / 20×10 格（无其它画布口径混入） |
| M-02 | 数值 | 玩家基础生命 100、速度 105 px/s、碰撞半径 5 px、冲刺冷却 1.1 s、最短冷却 0.66 s、无敌帧 0.2 s、1 段充能 | 读取 tuning.player 各字段 value 并与 core 第 6.1 节玩家表逐项比对 | 一致：100/105/5/1.1/0.66/0.2/1 全部相同 |
| M-03 | 数值 | swordWaveSpeedPx 剑气飞行速度（设计 330 px/s vs 程序常量 360） | 读 add2 addendum2Entries[0]、tuning-playtest-criteria 提示句、正则读 game/src/game/tuning.ts | 下游程序常量过期：设计增补已定 330，程序仍 360，content-f1 按冻结约定不含该键（见 C-01） |
| M-04 | 数值 | 三选一放弃奖励 +10 金币（flow 独有） | 读 flow blessingDraft.decline.rewardGold，检索 core/tuning 的 decline 与 rewardGold | 不一致：flow 有 10 金建议奖励，core/tuning 无此规则（见 D-01） |
| M-05 | 数值 | 祭坛三条线 maxRank=3 与 rankCosts（20/40/60、25/50/75、20/40/60）与每级加成 | 比对 core 第 5.2 节、tuning deathAndRestart.metaUpgrades 与 flow 字段 | core 与 tuning 数值完全一致；flow 完全缺 rankCosts/maxRank 字段（归留白 S-01） |
| M-06 | 数值 | 商店三商品 25/40/50 金币、宝箱 rare 三选一、interactRadius 32 px | 比对 core 3.1 行、content templates[13].shopItems 与 templates[12].chestReward、flow worldObjects.chest | core、content、flow（宝箱部分）数值一致；商店 UI 在 flow 缺失（见 D-05），tuning 未收录（见 S-05） |
| M-07 | 数值 | 弹体碰撞半径（玩家箭 3 px、Boss fan/ring 弹半径） | 读 add1 params 中 projectileRadiusPx（amount 3，relationText 只给骸骨箭）与 content bossF1.phase1Loop | 部分留白：add1 只定义箭半径 3 px，Boss fan/ring 无统一机读弹半径字段（见 S-02） |
| M-08 | 数值 | 精英碰撞半径系数 radiusMult=1.25 与素材 display_scale=1.25（4 项） | 比对 tuning/content eliteVariant.radiusMult、visualRule 与 manifest display_scale 统计 | 数值同为 1.25 但缩放职责留白：若同时作用会叠乘成 1.5625 倍视觉（见 S-06） |
| M-09 | 键名 | manifest.json 的 SHA256 登记键（5 份规格文件 5 处） | 计算当前 manifest 实测 SHA256，与 flow.sources.sha256、add1.baselineHashes 及 3 处 md/json 记录比对 | 规格内登记过期：core/tuning/content 4 个 sha 仍匹配，唯独 manifest 5 处均为旧哈希 00e66d9e…（见 C-02） |
| M-10 | 键名 | content 波次生成列表字段名 `spawns`（含 enemyId/isElite/count/positions） | python -B 遍历 content templates[].waves[].spawns 并与 tuning.enemies 的 id 集合核对 | 键名一致合法：所有 spawns.enemyId 均属于 tuning.enemies，F1 波次只用 slime/bat/skeleton_archer |
| M-11 | 键名 | 祝福字段（tags、exclusiveGroup、reqWeaponType、baseWeight、maxStar、effects[].op） | 比对 content.blessings 21 张与 tuning.blessings 的 ID 顺序、稀有度（12/8/1）与标签/互斥组 | 一致：21 张 ID 顺序完全一致，互斥组仅 element_core，稀有度配额 12 common / 8 rare / 1 fallback 一致 |
| M-12 | 状态机状态名 | 主状态 states 6 个与 overlays 3 个（blessing_draft、pause、pause_settings） | 读取 flow.flow.stateMachine.states/overlays，并对照 core 第 4、5、8 节流程描述与 overlay 触发条件 | 主状态基本一致（core 未用英文枚举名但语义对应），但 overlays 内部存在 open_settings 未登记问题（见 D-04） |
| M-13 | 状态机状态名 | title `open_settings` / death 与 title `open_altar` 动作名与返回落点 | 检索 flow 所有按钮 action 字段并与 stateMachine 状态/overlay 字面量求差集 | 不一致/留白：open_settings 不在 states/overlays 中（D-04）；open_altar 无对应 altar 状态（S-01，按 lead 裁定留白） |
| M-14 | 状态机状态名 | 暂停中途结束本局的分支（pause_restart_btn vs pause_title_btn 与 causeAbandoned） | 比对 flow.pause.buttons 两个结束本局按钮的 action 与 flow.death.causeAbandoned 文本 | 同一 flow 内部口径冲突且与 core 印记规则不一致：一个按 abandoned 结算、一个不结算直接丢（见 D-02） |
| M-15 | 界面元素与rect | 祝福三选一卡片 rect [30,32,80,104]/[120,32,80,104]/[210,32,80,104] 与 core 比例 0.22/0.50/0.78W、0.25W×0.58H | 计算卡片中心比例（70/320=0.21875，160/320=0.5，250/320=0.78125）与高比（104/180≈0.578） | 一致：整数像素 rect 与 core 比例四舍五入吻合；但 flow 比 core 多一个放弃按钮（D-01） |
| M-16 | 界面元素与rect | pauseSettings 6 个元素与设置项（音乐/音效/震动/辅助瞄准） | 列出 pauseSettings.elements 的 id/rect/label 并对照 core 5.2 与 7.1 设置描述 | 设置项粒度不一致（音量百分比 vs 开关、辅助瞄准 1 个 vs 2 个），重置存档按钮留白（见 D-03、S-03） |
| M-17 | 界面元素与rect | Boss 血条 bossHud 与 HUD 暂停图标 rect [300,4,12,12]、热区 [294,0,24,20] 及触屏 btn_pause | 核对 flow.ui.screens.hud、bossHud 与 touchLayout.controls 中 btn_pause 的中心比例 0.95W/0.07H | 逻辑坐标内一致：触控暂停中心 (0.95W,0.07H) 对应右上角，热区 ≥44 px 声明满足；Boss 血条在顶部 HUD 下方（y=30–38）不与 HUD（0–20）重叠 |
| M-18 | 界面元素与rect | Boss 绘制素材（asset null 色块 vs manifest 中 abyss_warden idle 素材）与交互圆钮 asset null | 核对 flow.worldObjects.boss、touchLayout btn_interact 与磁盘/art-requests 中 Boss idle 文件 | Boss idle 素材已入库但 flow 写「无素材」属口径过期（C-03）；交互钮无像素素材属留白（S-04） |
| M-19 | 公式引用 | 灼烧公式 baseBurn 与 burnDps（灼烧星数或烈焰核心 6 基础、核心翻倍） | 提取 core 灼烧公式行与 tuning.formulas.burnRule 文本，比对 baseBurn 条件分支与持续 3 s 不叠 DPS 规则 | 语义一致：core 分段式与 tuning `burnRule` 数学等价（burnStar>0 取 4*star，否则 pyroCore 取 6，有核心再 ×2） |
| M-20 | 公式引用 | 升级经验 xpToNext(level)=30+18*(level-1)、Lv10 封顶与首普通房 30 XP 保底升 Lv2 | 重算 tuning 公式参数，并统计 content 6 个普通模板两波 waveXp 总和 | 一致：首房两波 XP 实测在 34–37 之间，全部 ≥30 保底，与 core 首分钟升 Lv2 目标吻合 |
| M-21 | 奖励与祭坛参数 | 精英房奖励（必掉 1 血珠回 10 HP、额外 15 金、1 次 rare 三选一）与 Boss 奖励（25 金、20 HP、rare 三选一） | 比对 core 3.1/3.4、content eliteVariant/bossF1.bossDeathReward 与 flow.flow.boss.bossDeathReward | 奖励数值一致：gold 25、healHp 20、drafts 1、draftPool rare、activatePortal true；flow 额外写明 portalActivationDelaySec 1.0 与 core 1.0 s 激活一致 |
| M-22 | 奖励与祭坛参数 | 深渊印记公式（层×5 + 精英×3 + 层主×10 + 通关×20）与保留/清零项 | 比对 core 5.2 与 flow.flow.death / flow.flow.restart.steps | 公式与重开保留项一致（重开回 weapon_select 且保留 metaRanks 一致）；但中途「返回标题」分支冲突（见 D-02） |
| M-23 | 敌人字段 | F1 敌人字段（hp、radiusPx、moveSpeedPx、cost、xp、unlockFloor）与层缩放公式 | 提取 tuning.enemies 中 unlockFloor==1 的字段与 content 波次 enemyId、core 6.4 表核对 | 字段与数值一致：slime 30HP/cost1/xp4、bat 16HP/cost0.8/xp3、skeleton_archer 24HP/cost1.5/xp5 与 core 相符 |
| M-24 | 敌人字段 | 精英基础怪来源（core 池随机 vs content 固定模板 slime / skeleton_archer） | 比对 core 3.4 精英组成句与 content elite_01、elite_02 中 isElite=true 的 enemyId 与 roomTypePlanF1.elite | 规则不一致：F1 池含 bat，但 content 两个精英模板固定为 slime 与 skeleton_archer（见 D-06） |

## 2. 点名键专节结论

五个被点名核查的键（`radiusMult`、`display_scale`、`shopItems`、`chestReward`、`swordWaveSpeedPx`）逐项结论如下：

### `radiusMult` —— 数值一致，但绘制缩放职责留白（见 S-06）

tuning 与 content 的 eliteVariant.radiusMult 均为 1.25，半径公式 baseRadiusPx*radiusMult 与 hpMult 3.0、damageMult 1.3、xp 25、bonusGold 15 一致；但 content.visualRule 要求精灵绘制也放大 radiusMult 倍，而 manifest 中 slime_elite 与 skeleton_archer_elite 的 4 张贴图已声明 display_scale=1.25，规格未说明是否叠乘，存在放大 1.5625 倍风险。

### `display_scale` —— 核心规格留白（0 次定义），素材清单内可选字段

display_scale 在八份核心规格文件中出现 0 次，只存在于 assets/pixel/manifest.json：70 项素材中 38 项声明（分布 1:13、1.25:4、2:21），32 项未声明。规格未定义缺省值、读取主体及与 eliteVariant.radiusMult 的关系（见 S-06）。

### `shopItems` —— content 机读数据完整且与 core 数值一致；flow 与 tuning 侧不全

content-f1.json templates[13]（shop_01）的 shopItems 完整列出 slotTile [6,2]/[10,2]/[14,2]、itemId shop_heal/shop_weapon/shop_charm、price 25/40/50；tuning-v0.1.json 的 lootAndShop.shopItems 与 core 3.1 价格同为 25/40/50（三处价格一致）。留白点：tuning 用键 id 含 perShopLimit，content 用键 itemId 含 slotTile，未定义唯一扣费源（S-05）；flow 侧无商店货架 worldObjects 与商店 UI 面板（D-05）。

### `chestReward` —— 一致（content 与 flow 引用吻合，与 core 规则一致）

content-f1.json templates[12]（chest_01）的 chestReward 为 chestTile [9,4]、draftsOnOpen 1、draftPool rare、openInteractionRadiusPx 32；flow.worldObjects.chest 的 tile 同为 [9,4]、tileSource 指向 content-f1 chest_01.chestReward.chestTile、interactRadiusPx 同为 32，与 core 宝箱房稀有池三选一并置为已开（不消失）的描述一致。

### `swordWaveSpeedPx` —— 设计增补已定 330；程序常量仍为 360（第二类，见 C-01）

tuning-v0.1-addendum-2.json addendum2Entries[0] 给出设计定值 330 px/s（range 110 / speed 330 = 0.3333 s 存活）；content-f1.json 与 tuning-v0.1.json 中均无该键（冻结只增不改约定，非矛盾）；当前 game/src/game/tuning.ts 实测仍为 360，tuning-playtest-criteria-v1.md 与 #12 卡面提示属于旧口径，需 #12 程序接入收口。

补充明细（`python -B` 实时读取源文件值）：

- `shopItems` 原值（`content-f1.json` → `templates[13].shopItems`）：`[{"slotTile": [6, 2], "itemId": "shop_heal", "price": 25}, {"slotTile": [10, 2], "itemId": "shop_weapon", "price": 40}, {"slotTile": [14, 2], "itemId": "shop_charm", "price": 50}]`
- `chestReward` 原值（`content-f1.json` → `templates[12].chestReward`）：`{"chestTile": [9, 4], "draftsOnOpen": 1, "draftPool": "rare", "openInteractionRadiusPx": 32}`
- `chest_01` 在 `templates` 中的下标为 12，`shop_01` 为 13（模板顺序：normal_01..06、elite_01..02、boss_01..03、start_01、chest_01、shop_01）。
- 精英 `radiusMult = 1.25`；manifest 中 `display_scale` 字段共 38 项声明、32 项省略，取 `1.25` 的 4 个素材为：`assets/pixel/enemies/skeleton_archer_elite_0.png`, `assets/pixel/enemies/skeleton_archer_elite_1.png`, `assets/pixel/enemies/slime_elite_0.png`, `assets/pixel/enemies/slime_elite_1.png`。

## 3. manifest 哈希登记过期专节（共 5 处、5 份规格文件）

- **当前 `assets/pixel/manifest.json` 实测**（用 `python -B` 下 `hashlib.sha256` 读取）：SHA256 = `53168cd48b2da3a91bc4493e1b37714b5d90711432cf4fc46e0514bd3ecb12a0`，字节数 = **24137**，`assets` 数组项数 = **70**。
- **规格中登记的旧哈希**：`00e66d9e186adbdb6fb35cc199ff3f1c610631889f4085b455d3b1b0544ef353`（对应早期 37 项清单时期）。
- **成因**：`#9` 素材清单验收后合法追加 **33 个 PNG**（由 37 项扩充到 70 项），manifest 文件字节数与内容哈希随之改变，但下面 5 份已验收规格文件里的哈希登记字段未同步刷新；随后丹青 `#16` 还会再追加 10 个 PNG，届时 manifest 哈希将再次变化。
- **lead 裁定（#20 Thread seq=5）**：归入**第二类（规格一致但下游口径已过期）**，#20 一个字不改；由 `#23` 在 `#16` 验收通过后再刷新这 5 处（避免刷完 #16 又改导致白刷）。
- **风险提示（门禁假失败）**：任何校验或验收脚本若拿上述规格里登记的旧哈希 `00e66d9e…` 做相等断言，在当前 70 项 manifest 上**必然假失败**；在 `#23` 完成刷新前，试炼 `#15` 与织码 `#12` 的门禁应以当前实测哈希（或 #16 完成后的最新实测哈希）为基线，且不要直接照搬 `verify_tuning_addendum.py` / `verify_art_requests_f1.py` 内部硬编码的旧哈希常量做素材门禁。

### 5 处过期登记逐条明细

| 序号 | 文件 | 字段路径 / 位置 | 登记的旧 SHA256 | 当前实测 SHA256 | 状态 |
| --- | --- | --- | --- | --- | --- |
| 1 | `docs/design/flow-ui-f1.json` | `sources.sha256`（sources.sha256 下键 "assets/pixel/manifest.json"） | `00e66d9e186adbdb6fb35cc199ff3f1c610631889f4085b455d3b1b0544ef353` | `53168cd48b2da3a91bc4493e1b37714b5d90711432cf4fc46e0514bd3ecb12a0` | 不一致（过期） |
| 2 | `docs/design/tuning-v0.1-addendum.json` | `baselineHashes`（baselineHashes 下键 "assets/pixel/manifest.json"） | `00e66d9e186adbdb6fb35cc199ff3f1c610631889f4085b455d3b1b0544ef353` | `53168cd48b2da3a91bc4493e1b37714b5d90711432cf4fc46e0514bd3ecb12a0` | 不一致（过期） |
| 3 | `docs/design/tuning-v0.1-addendum.md` | `## 8. 同源来源与基线哈希`（基线哈希表中含旧哈希的行） | `00e66d9e186adbdb6fb35cc199ff3f1c610631889f4085b455d3b1b0544ef353` | `53168cd48b2da3a91bc4493e1b37714b5d90711432cf4fc46e0514bd3ecb12a0` | 不一致（过期） |
| 4 | `docs/design/art-requests-f1.json` | `sources[3]`（sources 数组中 manifest 条目对象（含 sha256 字段）） | `00e66d9e186adbdb6fb35cc199ff3f1c610631889f4085b455d3b1b0544ef353` | `53168cd48b2da3a91bc4493e1b37714b5d90711432cf4fc46e0514bd3ecb12a0` | 不一致（过期） |
| 5 | `docs/design/art-requests-f1.md` | `## 7. 同源来源与只读基线`（基线哈希表中含旧哈希与 37 条素材的行） | `00e66d9e186adbdb6fb35cc199ff3f1c610631889f4085b455d3b1b0544ef353` | `53168cd48b2da3a91bc4493e1b37714b5d90711432cf4fc46e0514bd3ecb12a0` | 不一致（过期） |

补充旁证：`flow-ui-f1.json` 的 `sources.sha256` 共登记 5 个哈希，除 `assets/pixel/manifest.json` 过期外，另外 4 个（`core-loop-and-numbers.md`、`tuning-v0.1.json`、`content-f1.json`、`content-f1.md`）经 `python -B` 实测均与当前文件哈希完全匹配（MATCH）。

## 4. 差异清单（共 15 条：规格之间确实矛盾 6 / 规格一致但下游口径已过期 3 / 规格留白未定义 6）

### 4.1 第一类：规格之间确实矛盾（6 条）

#### D-01（严重度：一般）三选一「放弃换 10 金币」与 X 快捷键只出现在 flow，core 与 tuning 均无此规则与参数

- **类别**：规格之间确实矛盾
- **所属维度**：键名、数值、公式引用
- **是否阻断 #12 或 #15**：**需先裁定**
- **阻断判定理由**：织码若按 flow 实现 `draft_decline_btn` 与 X 键，QA 对照 core 操作表与 tuning 参数表会判多出未定义玩法（并凭空多发 10 金影响商店经济）；反之若程序不实现，又会违反 flow 界面元素与 hotkey。
- **可复现核对方法**：`python -B` —— python -B -c 读取 flow-ui-f1.json["blessingDraft"]["decline"] 与 ["ui"]["screens"]["blessingDraft"]["elements"] 中 id="draft_decline_btn" 项；再对 core-loop-and-numbers.md 和 tuning-v0.1.json 全文检索子串 "decline" 与 "放弃 (+10金)"，计数均为 0。

**引文 A（左侧）** —— `docs/design/core-loop-and-numbers.md`，定位：`### 7.1 双端动作映射对照表（两端都能独立完成全部操作，无缺一端功能）`

> | **三选一刷新（1 次免费）** | 按 **`R`** 或鼠标点击卡片下方「刷新 (1/1)」按钮 | 按 **`R`** | 点击 3 张卡正下方居中的 **「刷新」按钮**（按钮文字显示「刷新 1/1」，用掉后变为灰色「已刷新」） | 共用同一套 `reroll()` 重抽逻辑与次数限制 |

**引文 B（右侧）** —— `docs/design/flow-ui-f1.json`，定位：`blessingDraft.decline`

> {
>       "allowed": true,
>       "hotkey": "X",
>       "buttonId": "draft_decline_btn",
>       "label": "放弃 (+10金)",
>       "rule": "放弃本次祝福：不获得卡牌，立即获得 10 金币，pendingDrafts 出队并继续（下一条或恢复游戏）；不返还刷新次数；不可撤销",
>       "rewardGold": 10,
>       "rewardGoldIsSuggested": true
>     }

**补充佐证引文**（全部为源文件逐字原文）：

- 佐证 1：`docs/design/core-loop-and-numbers.md`，定位 `### 7.1 双端动作映射对照表（两端都能独立完成全部操作，无缺一端功能）`：
> | **祝福三选一选卡** | 按 **`1` / `2` / `3`** 直选第 1/2/3 张卡，或鼠标单击对应卡片（防误触延迟 0.25 s 后生效） | 按 **`1` / `2` / `3`** | 手指**轻点对应卡片**即选中（卡片本身印完整效果数值，无需悬停 tooltip；防误触延迟 0.25 s 同样生效） | 3 张卡按相同种子顺序排列，两端选择结果一致 |
- 佐证 2：`docs/design/flow-ui-f1.json`，定位 `ui.screens.blessingDraft.elements[5]`：
> { "id": "draft_decline_btn", "kind": "button", "rect": [172, 142, 72, 20], "label": "放弃 (+10金)", "hotkey": "X", "enabledWhen": "elapsedSinceOpen >= 0.25 s" }

**缺席断言（经脚本实测成立）**：
- `docs/design/core-loop-and-numbers.md` 全文不含 `decline` —— core 全文未定义任何 decline/放弃换金规则
- `docs/design/tuning-v0.1.json` 全文不含 `decline` —— tuning 无 decline 或放弃奖励配置字段
- `docs/design/tuning-v0.1.json` 全文不含 `rewardGold` —— tuning 无 rewardGold 字段
- 对应引文段 `left` 内不含 `放弃` —— core 三选一刷新规则引文中不存在「放弃」选项

**两栏核对（是否阻断 #12 或 #15 / 建议改法）**：

| 是否阻断 #12 或 #15 | 建议改法（改哪个文件哪个字段、改成什么） |
| --- | --- |
| 需先裁定：织码若按 flow 实现 `draft_decline_btn` 与 X 键，QA 对照 core 操作表与 tuning 参数表会判多出未定义玩法（并凭空多发 10 金影响商店经济）；反之若程序不实现，又会违反 flow 界面元素与 hotkey。 | 建议主理人二选一裁定：方案A（推荐，保持首版精简）在 docs/design/flow-ui-f1.json 的 `blessingDraft.decline` 字段改为 `{"allowed": false}` 或删除该字段，并同步从 `ui.screens.blessingDraft.elements` 移除 `draft_decline_btn`（同步改 flow-ui-f1.md 对应表）；方案B若保留放弃玩法，则需在 docs/design/core-loop-and-numbers.md 第 4.5 节操作表与 tuning-v0.1.json 增补参数 `blessingDraftDeclineRewardGold` 后两端再同步。 |

- **建议以哪侧为准（preferred）**：以 core-loop-and-numbers.md（已验收玩法规则母本）与 tuning-v0.1.json（参数母本）为准
- **对下游卡的具体影响**：影响织码 #12 的三选一输入处理（`blessingDraft.decline`、`X` 快捷键与 `rewardGold` 入账）与试炼 #15 对三选一界面元素数（7 个还是 6 个）、按钮文案和金币收支的验收。
- **结论/裁定状态（verdict）**：建议裁定保留或移除；移除对首版收口成本最低
- **下游影响一句话总结**：#12 三选一按键/按钮与金币入账分支；#15 界面元素数量与文案核对；任务 #20 不改文件仅建议。

#### D-02（严重度：一般）暂停面板「返回标题」在 flow 中直接丢弃不结算印记，与同一 flow 的主动放弃结算口径及 core 印记公式冲突

- **类别**：规格之间确实矛盾
- **所属维度**：数值、状态机状态名、公式引用
- **是否阻断 #12 或 #15**：**需先裁定**
- **阻断判定理由**：两个暂停按钮（「重新开始本局」与「返回标题」）都可能中途结束本局，一个给印记一个不给，直接决定玩家可刷/可损失的永久货币与 #15 结算断言。
- **可复现核对方法**：`python -B` —— python -B 读取 flow-ui-f1.json 的 flow.pause.buttons 数组，对比索引 1（pause_restart_btn）与索引 3（pause_title_btn）的 action 字段字符串，并用 core-loop-and-numbers.md 第 5.2 节印记公式行核对。

**引文 A（左侧）** —— `docs/design/core-loop-and-numbers.md`，定位：`### 5.2 保留项与不保留项（严格清单）`

> | 永久货币「深渊印记」 | 死亡或通关结算时按公式一次性发放并累加，**不清零、不消耗额外手续费**：<br>`获得印记 = 到达层数 * 5 + 本局击杀精英数 * 3 + 本局击败层主数 * 10 + (通关 ? 20 : 0)`（所有项 `T`）。<br>例：死在 F3、途中杀了 2 只精英、1 个 F2 层主：`3*5 + 2*3 + 1*10 = 31` 印记。正常首局死在 F1–F2 可得约 **10–25 印记**，足够第一次买 1 级祭坛。 | `shards`（整数） |

**引文 B（右侧）** —— `docs/design/flow-ui-f1.json`，定位：`flow.pause.buttons[3]`

> { "id": "pause_title_btn", "label": "返回标题", "action": "返回 title（当前局不结算印记，直接丢弃）" }

**补充佐证引文**（全部为源文件逐字原文）：

- 佐证 1：`docs/design/flow-ui-f1.json`，定位 `flow.pause.buttons[1]`：
> { "id": "pause_restart_btn", "label": "重新开始本局", "action": "按主动放弃处理：进入 death 结算（cause='abandoned'，按印记公式结算，无通关 +20）" }
- 佐证 2：`docs/design/flow-ui-f1.json`，定位 `flow.death.causeAbandoned`：
> "暂停面板「重新开始本局」→ 直接进入 state = death，cause = 'abandoned'，按同一印记公式结算（victory=false，无通关 +20）"
- 佐证 3：`docs/design/core-loop-and-numbers.md`，定位 `### 7.1 双端动作映射对照表（两端都能独立完成全部操作，无缺一端功能）`：
> | **暂停 / 继续与设置** | **`Esc`** 或 **`P`**：弹出暂停面板（继续游戏、重开本局回死亡流程、音量/震动/辅助瞄准开关） | **`Esc`** 或 **`P`** | 点击屏幕**右上角「Ⅱ」暂停图标**（触控热区 ≥ 44×44 dp，位于 HUD 安全区内）：弹出同一套暂停面板 | 暂停时两端均 `worldPaused = true`（或暂停界面直接冻结主循环更新） |

**缺席断言（经脚本实测成立）**：
- 对应引文段 `right` 内不含 `按同一印记公式结算` —— flow 的「返回标题」按钮 action 不含按印记公式结算

**两栏核对（是否阻断 #12 或 #15 / 建议改法）**：

| 是否阻断 #12 或 #15 | 建议改法（改哪个文件哪个字段、改成什么） |
| --- | --- |
| 需先裁定：两个暂停按钮（「重新开始本局」与「返回标题」）都可能中途结束本局，一个给印记一个不给，直接决定玩家可刷/可损失的永久货币与 #15 结算断言。 | 建议修改 docs/design/flow-ui-f1.json 中 `flow.pause.buttons[3]`（`id == "pause_title_btn"`）的 `action` 字段为 `"按主动放弃处理：进入 death 结算（cause='abandoned'，按印记公式结算，无通关 +20），随后从 death 返回 title"`（或在 flow.death 增加从 title 直达但同样先执行印记结算的明确分支），同步修改 flow-ui-f1.md；若坚持「返回标题=逃离深渊无印记」，则需在 core 第 5.1/5.2 节显式增加该例外规则，不能两份并存。 |

- **建议以哪侧为准（preferred）**：以「主动放弃也应按印记公式结算」口径为准（与 flow 自身 causeAbandoned 及 pause_restart_btn 保持一致）
- **对下游卡的具体影响**：影响织码 #12 暂停菜单返回标题按钮的状态迁移与 `metaUpgrades`/印记入账时机（避免重开/返回刷印记或误吞玩家印记），以及试炼 #15 对暂停流程、死亡原因 `cause` 和 `shards` 数值的测试断言。
- **结论/裁定状态（verdict）**：建议统一为「主动放弃均走 abandoned 结算再返回 title」，防刷防丢
- **下游影响一句话总结**：#12 暂停返回标题的状态机分支与印记发放；#15 对 `shards` 增量与 `cause='abandoned'` 的断言。

#### D-03（严重度：一般）设置面板音乐/音效用 0–100% 音量还是开/关、辅助瞄准是 1 个开关还是手机与纯键盘 2 个独立开关，core 与 flow 不一致

- **类别**：规格之间确实矛盾
- **所属维度**：界面元素与rect、数值、键名
- **是否阻断 #12 或 #15**：**需先裁定**
- **阻断判定理由**：设置项数量与数据结构（布尔 vs 0–100 整数、1 个辅助瞄准布尔 vs 2 个独立布尔）直接决定 `localStorage` 存档 `settings` 结构与界面按钮列表；#12 若按 flow 实现则无法通过 #15 对照 core 的设置项断言。
- **可复现核对方法**：`python -B` —— python -B 读取 flow-ui-f1.json["flow"]["pause"]["settings"] 与 ["ui"]["screens"]["pauseSettings"]["elements"]（共 6 个元素，其中按钮 5 个）；对照 core-loop-and-numbers.md 中「音乐/音效音量（0–100%）…纯键盘攻击辅助瞄准开关」那一行。

**引文 A（左侧）** —— `docs/design/core-loop-and-numbers.md`，定位：`### 5.2 保留项与不保留项（严格清单）`

> | 玩家设置项 | 音乐/音效音量（0–100%）、屏幕震动开关（默认开）、手机自动瞄准辅助开关（默认开）、纯键盘攻击辅助瞄准开关（默认开）。改完立即写入 `localStorage`，重开与重启浏览器都保留。 | `settings: {...}` |

**引文 B（右侧）** —— `docs/design/flow-ui-f1.json`，定位：`flow.pause.settings`

> ["音乐：开/关", "音效：开/关", "屏幕震动：开/关", "辅助瞄准：开/关"]

**补充佐证引文**（全部为源文件逐字原文）：

- 佐证 1：`docs/design/flow-ui-f1.json`，定位 `ui.screens.pauseSettings.elements`：
> [
>           { "id": "settings_title", "kind": "text", "rect": [136, 34, 48, 8], "text": "设置", "font": "8px pixel", "align": "center" },
>           { "id": "settings_music_btn", "kind": "button", "rect": [100, 50, 120, 16], "label": "音乐：{开|关}" },
>           { "id": "settings_sfx_btn", "kind": "button", "rect": [100, 70, 120, 16], "label": "音效：{开|关}" },
>           { "id": "settings_shake_btn", "kind": "button", "rect": [100, 90, 120, 16], "label": "屏幕震动：{开|关}" },
>           { "id": "settings_aim_btn", "kind": "button", "rect": [100, 110, 120, 16], "label": "辅助瞄准：{开|关}" },
>           { "id": "settings_back_btn", "kind": "button", "rect": [100, 132, 120, 16], "label": "返回暂停" }
>         ]

**缺席断言（经脚本实测成立）**：
- 对应引文段 `right` 内不含 `0–100%` —— flow 的暂停设置项列表不含音量 0–100% 百分比概念
- 对应引文段 `right` 内不含 `纯键盘` —— flow 设置项未区分手机自动瞄准与纯键盘攻击辅助瞄准

**两栏核对（是否阻断 #12 或 #15 / 建议改法）**：

| 是否阻断 #12 或 #15 | 建议改法（改哪个文件哪个字段、改成什么） |
| --- | --- |
| 需先裁定：设置项数量与数据结构（布尔 vs 0–100 整数、1 个辅助瞄准布尔 vs 2 个独立布尔）直接决定 `localStorage` 存档 `settings` 结构与界面按钮列表；#12 若按 flow 实现则无法通过 #15 对照 core 的设置项断言。 | 建议修改 docs/design/core-loop-and-numbers.md 第 5.2 节 `玩家设置项` 行的文字为 `音乐音效分别开关、屏幕震动开关（默认开）、辅助瞄准开关（默认开；兼容手机自动瞄准与纯键盘攻击辅助瞄准）`，将「音量 0–100%」降级为后续可选增强；反之若要保 0–100% 音量，则需修改 flow-ui-f1.json 的 `flow.pause.settings` 与 `ui.screens.pauseSettings.elements` 增加音量滑条控件及 rect（涉及 320×180 面板重排）。 |

- **建议以哪侧为准（preferred）**：界面布局与按钮清单以 flow-ui-f1.json 为准（设置项仅 4 行开关，适合 320×180 面板），但默认值与纯键盘开关语义需与 core 对齐
- **对下游卡的具体影响**：影响织码 #12 的 `settings` 存档字段（布尔与数值 schema）、`flow.pause.settings` 渲染以及试炼 #15 对设置开关数量、默认值、重开保留的检查。
- **结论/裁定状态（verdict）**：建议首版以 flow 的 4 个布尔开关收敛，core 同步修订描述，避免为重做面板重排 rect
- **下游影响一句话总结**：#12 `settings` 对象字段结构（布尔/整数）与 5 个设置按钮事件；#15 设置项默认开关与持久化核对。

#### D-04（严重度：一般）标题界面「设置」按钮动作写 open_settings，但 flow 状态机与覆盖层枚举只有 pause_settings，返回目标写成「返回暂停」

- **类别**：规格之间确实矛盾
- **所属维度**：状态机状态名、界面元素与rect
- **是否阻断 #12 或 #15**：**需先裁定**
- **阻断判定理由**：`open_settings` 不是状态机 `states` 或 `overlays` 中任何合法字面量，程序若按 action 字符串分发会出现未处理事件；若映射到 `pause_settings`，玩家在标题界面点「返回暂停」会跳去一个不存在的暂停面板。
- **可复现核对方法**：`python -B` —— python -B 读取 flow-ui-f1.json["flow"]["title"]["buttons"]（action 值为 open_settings），与 ["flow"]["stateMachine"]["overlays"]（仅含 blessing_draft / pause / pause_settings）及 ui.screens.pauseSettings.elements 中 settings_back_btn 的 label「返回暂停」交叉比对。

**引文 A（左侧）** —— `docs/design/flow-ui-f1.json`，定位：`flow.title.buttons[2]`

> { "id": "title_settings_btn", "label": "设置", "action": "open_settings", "pcKey": "S" }

**引文 B（右侧）** —— `docs/design/flow-ui-f1.json`，定位：`flow.stateMachine.overlays`

> ["blessing_draft", "pause", "pause_settings"]

**补充佐证引文**（全部为源文件逐字原文）：

- 佐证 1：`docs/design/flow-ui-f1.json`，定位 `flow.stateMachine.states`：
> ["title", "weapon_select", "playing", "dying", "death", "victory"]
- 佐证 2：`docs/design/flow-ui-f1.json`，定位 `ui.screens.pauseSettings.elements[5]`：
> { "id": "settings_back_btn", "kind": "button", "rect": [100, 132, 120, 16], "label": "返回暂停" }

**缺席断言（经脚本实测成立）**：
- 对应引文段 `right` 内不含 `open_settings` —— overlays 枚举中不存在 open_settings
- 对应引文段 `right` 内不含 `title_settings` —— overlays 枚举中不存在 title_settings

**两栏核对（是否阻断 #12 或 #15 / 建议改法）**：

| 是否阻断 #12 或 #15 | 建议改法（改哪个文件哪个字段、改成什么） |
| --- | --- |
| 需先裁定：`open_settings` 不是状态机 `states` 或 `overlays` 中任何合法字面量，程序若按 action 字符串分发会出现未处理事件；若映射到 `pause_settings`，玩家在标题界面点「返回暂停」会跳去一个不存在的暂停面板。 | 建议修改 docs/design/flow-ui-f1.json：① `flow.title.buttons` 中 `title_settings_btn` 的 `action` 改为 `"打开 pause_settings 覆盖层（returnTo='title'）"`；② 在 `ui.screens.pauseSettings` 的返回按钮 `action`/`label` 增加按 `returnTo` 显示「返回标题」或「返回暂停」的规则（同步改 flow-ui-f1.md）。无需新增 overlay 状态名。 |

- **建议以哪侧为准（preferred）**：以 flow 自身状态机枚举（overlays 只有 pause_settings）为基础，明确参数化返回目标
- **对下游卡的具体影响**：影响织码 #12 标题设置按钮的路由与 overlay 栈（`overlayHistory`/`returnTo`）以及试炼 #15 从标题打开设置再返回时的落点断言（应回到 `title` 而非 `pause`）。
- **结论/裁定状态（verdict）**：建议复用 pause_settings 覆盖层并记录 returnTo，不必新增第 4 个 overlay
- **下游影响一句话总结**：#12 `open_settings` 路由与 `settings_back_btn` 返回目标；#15 标题进入设置返回路径断言。

#### D-05（严重度：一般）core 规定商店 3 件商品及「生命已满」「已售罄」UI 状态，flow 界面屏与 worldObjects 均未定义商店面板或货架元素

- **类别**：规格之间确实矛盾
- **所属维度**：界面元素与rect、状态机状态名、键名
- **是否阻断 #12 或 #15**：**需先裁定**
- **阻断判定理由**：flow 把自身定位为 F1 UI/界面元素全集，却没有商店界面或货架交互提示 rect，织码只能自绘占位；QA 若严格按 flow 核对界面元素表，无法为商店购买、满血不可买、售罄状态找到规格依据（目前依赖 #10 程序占位）。
- **可复现核对方法**：`python -B` —— python -B 读取 flow-ui-f1.json["worldObjects"] 的键集合（chest、coin、heart、boss）与 ui.screens 的 9 个屏名；对照 content-f1.json["templates"][13]["shopItems"] 的 3 个商品与 core-loop-and-numbers.md 商店房行中的「已售罄」「生命已满」文案。

**引文 A（左侧）** —— `docs/design/core-loop-and-numbers.md`，定位：`### 3.1 层数、每层房间数与房型配额（全部为固定整数，可直接断言）`

> | `shop` | 商店房 | 固定 3 个商品位：① **回血药剂 25 金币**（回 40 HP，满血时商品显示「生命已满」不可买）；② **武器箱 40 金币**（掉出 1 把非当前手持武器，靠近按交互交换，旧武器原地可换回）；③ **生命护符 50 金币**（+15 最大生命并立即回 15 HP）。每件商品本店限购 1 次，售出后牌子显示「已售罄」；不支持刷新商品 | 否（买完即空） |

**引文 B（右侧）** —— `docs/design/flow-ui-f1.json`，定位：`worldObjects`

> {
>     "chest": { "asset": "assets/pixel/pickups/chest.png", "tile": [9, 4], "tileSource": "content-f1.json chest_01.chestReward.chestTile", "interactRadiusPx": 32, "onInteract": "开箱：入队 1 次 rare 三选一并立即弹出；开箱后宝箱置为已开（不再可交互）" },
>     "coin": { "asset": "assets/pixel/pickups/coin.png" },
>     "heart": { "asset": "assets/pixel/pickups/heart.png" },
>     "boss": { "asset": null, "note": "无 Boss 素材：用 32×32 占位色块（#8a6be0），见限制说明" }
>   }

**补充佐证引文**（全部为源文件逐字原文）：

- 佐证 1：`docs/design/flow-ui-f1.json`，定位 `flow.roomGraphF1.roomTypeCounts`：
> { "start": 1, "normal": 3, "elite": 1, "chest": 1, "shop": 1, "boss": 1 }
- 佐证 2：`docs/design/content-f1.json`，定位 `templates[13].shopItems`：
> [
>         {
>           "slotTile": [
>             6,
>             2
>           ],
>           "itemId": "shop_heal",
>           "price": 25
>         },
>         {
>           "slotTile": [
>             10,
>             2
>           ],
>           "itemId": "shop_weapon",
>           "price": 40
>         },
>         {
>           "slotTile": [
>             14,
>             2
>           ],
>           "itemId": "shop_charm",
>           "price": 50
>         }
>       ]

**缺席断言（经脚本实测成立）**：
- `docs/design/flow-ui-f1.json` 全文不含 `shop_heal` —— flow 全文未引用任何商店商品 ID（shop_heal 为 0 次）
- `docs/design/flow-ui-f1.json` 全文不含 `已售罄` —— flow 全文没有 core 规定的「已售罄」商品状态文案
- `docs/design/flow-ui-f1.json` 全文不含 `生命已满` —— flow 全文没有 core 规定的「生命已满」状态文案
- 对应引文段 `right` 内不含 `shop` —— flow 的 worldObjects 可交互世界对象里只有 chest/coin/heart/boss，没有 shop/货架对象

**两栏核对（是否阻断 #12 或 #15 / 建议改法）**：

| 是否阻断 #12 或 #15 | 建议改法（改哪个文件哪个字段、改成什么） |
| --- | --- |
| 需先裁定：flow 把自身定位为 F1 UI/界面元素全集，却没有商店界面或货架交互提示 rect，织码只能自绘占位；QA 若严格按 flow 核对界面元素表，无法为商店购买、满血不可买、售罄状态找到规格依据（目前依赖 #10 程序占位）。 | 建议主理人在后续补规格卡中（非 #23）给 docs/design/flow-ui-f1.json 的 `worldObjects` 增补 `shopItem` 对象定义（或新增 `shop` 覆盖层/`shopHints` 元素组，包含 3 个货架头顶价格标签、`interactRadiusPx: 32`、「生命已满」「已售罄」文案映射与按钮 rect），并同步 flow-ui-f1.md；在补齐前，#15 应将商店 UI 布局按「程序占位、数值按 content-f1.shopItems 断言」处理。 |

- **建议以哪侧为准（preferred）**：商品数值以 core-loop-and-numbers.md 与 content-f1.json 为准；商店界面呈现方式需补规格
- **对下游卡的具体影响**：影响织码 #12 商店交互提示/货架头顶标签是否自绘占位，以及试炼 #15 对满血不可买（HP 不变、金币不扣）、买后显示「已售罄」并限购 1 次的验收口径。
- **结论/裁定状态（verdict）**：建议先明确「商店数值按 content-f1 断言、UI 暂按程序占位」，另开补规格卡收编
- **下游影响一句话总结**：#12 商店货架绘制与提示文案来源；#15 满血拒绝购买与售罄限购的断言依据。

#### D-06（严重度：一般）精英基础怪：core 规定从本层已解锁敌人池随机抽 1 种（F1 含 bat），content-f1 只提供 slime 与 skeleton_archer 两个固定精英模板

- **类别**：规格之间确实矛盾
- **所属维度**：敌人字段、数值、键名
- **是否阻断 #12 或 #15**：**需先裁定**
- **阻断判定理由**：若织码按 content 模板实例化精英，F1 永远刷不出蝙蝠 `bat` 精英；若按 core 从 3 种池随机抽敌人替换模板里的 `enemyId`，`elite_01`/`elite_02` 模板内的波次配置与血量经验预估值又会部分失效。
- **可复现核对方法**：`python -B` —— python -B 从 tuning-v0.1.json 过滤 unlockFloor==1 得敌人 id 列表（slime、bat、skeleton_archer），再遍历 content-f1.json templates 中 roomType=="elite" 的 waves[].spawns[] 找出 isElite==true 的 enemyId（实测仅 slime 与 skeleton_archer），并与 core 的「从当前层已解锁普通敌人池随机抽 1 种」比对。

**引文 A（左侧）** —— `docs/design/core-loop-and-numbers.md`，定位：`### 3.4 普通房/精英房刷怪预算与波次规则（可直接照写的伪代码）`

> - 精英房固定组成：**1 只精英变体**（从当前层已解锁普通敌人池随机抽 1 种）+ **4 只小怪**（史莱姆与蝙蝠随机搭配）+ 若场上存活 <4 不卡上限（精英房固定 5 只，上限 12 足够）。

**引文 B（右侧）** —— `docs/design/content-f1.json`，定位：`roomTypePlanF1.elite`

> {
>       "name": "精英战斗房",
>       "roomsPerFloor": 1,
>       "hasCombat": true,
>       "templateIds": [
>         "elite_01",
>         "elite_02"
>       ],
>       "waveSource": "从 2 个精英模板中选 1 个，其 waves（单波 1 精英+4 小怪）"
>     }

**补充佐证引文**（全部为源文件逐字原文）：

- 佐证 1：`docs/design/content-f1.json`，定位 `templates[6].waves[0].spawns[0]`：
> {
>               "enemyId": "slime",
>               "isElite": true,
>               "count": 1,
>               "positions": [
>                 [
>                   7,
>                   1
>                 ]
>               ]
>             }
- 佐证 2：`docs/design/content-f1.json`，定位 `templates[7].waves[0].spawns[0]`：
> {
>               "enemyId": "skeleton_archer",
>               "isElite": true,
>               "count": 1,
>               "positions": [
>                 [
>                   5,
>                   1
>                 ]
>               ]
>             }

**缺席断言（经脚本实测成立）**：
- 对应引文段 `right` 内不含 `随机抽` —— content 的精英房生成规则是固定二选一模板，不含从已解锁敌人池随机抽基础怪

**两栏核对（是否阻断 #12 或 #15 / 建议改法）**：

| 是否阻断 #12 或 #15 | 建议改法（改哪个文件哪个字段、改成什么） |
| --- | --- |
| 需先裁定：若织码按 content 模板实例化精英，F1 永远刷不出蝙蝠 `bat` 精英；若按 core 从 3 种池随机抽敌人替换模板里的 `enemyId`，`elite_01`/`elite_02` 模板内的波次配置与血量经验预估值又会部分失效。 | 建议首版修改 docs/design/core-loop-and-numbers.md 第 3.4 节精英房固定组成那句中的 `（从当前层已解锁普通敌人池随机抽 1 种）` 为 `（首版由 content-f1.json 的精英模板预设：slime 或 skeleton_archer，从 2 个精英模板中随机选 1 个）`；若主理人坚持 bat 也要出精英，则需在 docs/design/content-f1.json `templates` 增补 `elite_03`（bat 精英）并同步扩大 `roomTypePlanF1.elite.templateIds`。 |

- **建议以哪侧为准（preferred）**：优先以 content-f1.json 已验收的静态模板为准收敛首版（可验收、可复现），或统一改为 core 池随机并同步扩模板
- **对下游卡的具体影响**：影响织码 #12 精英房生成器（读模板 `isElite` 行还是运行时重抽敌人 id）、精英调色板贴图（manifest 有 slime/skeleton 的 `display_scale=1.25` 素材）以及试炼 #15 对精英种类与固定 1 精英+4 小怪组成的断言。
- **结论/裁定状态（verdict）**：建议首版以 content 的 2 个预设模板收敛（不新增模板，减少重排坐标风险）
- **下游影响一句话总结**：#12 精英基础怪选取与精灵映射（bat 精英素材是否在 manifest 需一并核对）；#15 精英房型敌人组成断言。

### 4.2 第二类：规格一致但下游口径已过期（3 条）

#### C-01（严重度：阻断）swordWaveSpeedPx 设计定值 330 已在第二份增补生效，但程序 PATTERN_PARAMS 仍为 360 且 content-f1.json 按冻结约定无此键，核对文档与 #12 卡面易误读

- **类别**：规格一致但下游口径已过期
- **所属维度**：数值、键名、公式引用
- **是否阻断 #12 或 #15**：**需先裁定**
- **阻断判定理由**：这是 lead 点名的 #12 前置核对项：若 #12 接入后实测 `swordWaveSpeedPx` 仍为 360，#15 剑气波飞行距离/存活期/命中窗口全部偏差（330 时存活 0.3333 s，360 时存活约 0.3056 s，单 tick 位移 6.0 px vs 5.5 px）。
- **核查补充说明**：重要更正与澄清（本卡 `python -B` 实测）：先前简报曾口头说「content-f1 已写入速度」，经全文检索核实 `content-f1.json` 中 `swordWaveSpeedPx` 出现 **0 次**，`r_sword_wave.effects[0]` 只有 `rangePx: 110 / widthPx: 18 / pierce: 1 / damageRatioByStar` 无 `speedPx`——这**与增补二并不矛盾**，因为增补二 `entryUsage` 与 `.md` 已明确说明「tuning 与 content-f1 已冻结不能改，因此另起只增不改的增补二给出 330」。真正处于旧口径（360）的是当前 `game/src/game/tuning.ts`（实测 `swordWaveSpeedPx: 360`）与 #12 卡面旧文字，故归类为「第二类：规格之间不矛盾、下游程序与卡面口径过期」。
- **可复现核对方法**：`python -B` —— python -B 读取 tuning-v0.1-addendum-2.json["addendum2Entries"][0]（entryKey="swordWaveSpeedPx"，设计值 330 px/s），再用正则 swordWaveSpeedPx:\s*([0-9]+) 读取 game/src/game/tuning.ts 的 PATTERN_PARAMS 赋值（实测仍为 360）；同时检索 content-f1.json 中 swordWaveSpeedPx 出现次数（0 次）。

**引文 A（左侧）** —— `docs/design/tuning-playtest-criteria-v1.md`，定位：`## 1. 通用测量口径与使用前提`

> 5. **`swordWaveSpeedPx` 的前置核对**：第二份增补的设计值是 330 px/s，而本卡核查时 `game/src/game/tuning.ts` 源码里仍写着 `swordWaveSpeedPx: 360,`（任务 #12 接入工作与本卡并行）。#15 测这项之前先读 `getState().patternParams.swordWaveSpeedPx`：若为 360 则记录「程序未接入 330」，按本表「需调值（下调至 330）」记录并附上该加载值，不要误判成设计值本身错误。

**引文 B（右侧）** —— `docs/design/tuning-v0.1-addendum-2.json`，定位：`addendum2Entries[0]`

> {
>       "entryKey": "swordWaveSpeedPx",
>       "entryName": "剑气波飞行速度",
>       "entryGroup": "blessing.spawnWaveProjectile",
>       "entryValue": 330,
>       "entryUnit": "px/s",
>       "entryValueLabel": "330 px/s",
>       "entryDataType": "number",
>       "entryTunability": "T",
>       "entryKind": "derived_design_value",
>       "entryRelation": "new_field",
>       "entryRelationNote": "新增字段：content-f1.json 的 r_sword_wave.effects[0]（op=spawnWaveProjectile）只有 rangePx=110、widthPx=18、pierce=1、damageRatioByStar=[0.65, 1.0]，没有速度字段；本项补在剑气的效果参数里，与 rangePx 一起决定存活期 = rangePx ÷ speed = 110 ÷ 330 = 0.3333 s（20 tick）。射程仍严格由 rangePx 给定的 110 px 决定，不改任何现有字段。",
>       "entryLinkedKeys": [
>         "r_sword_wave",
>         "rangePx",
>         "widthPx",
>         "pierce",
>         "damageRatioByStar"
>       ],
>       "entryBasis": "已验收原文的约束推导：docs/design/core-loop-and-numbers.md:227 给 r_sword_wave 的射程 **110 px**、宽 **18 px**、穿透 **1** 个敌人；:27 的 C 级结构约束「最快移动体单步位移 `< 6 px`」与固定时间步 dt = 1/60 s；:341 长剑攻击间隔 **0.42 s**；:342 短弓箭速 **320 px/s**、:343 法杖弹速 **240 px/s** 作为档位参照。设计定值 330 px/s 取在上下界之间（<6 px × 60 Hz = 360 px/s 的硬上限，110 px ÷ 0.42 s ≈ 261.9 px/s 的节奏下界），恰为 20 tick 飞完 110 px。原文没有直接写出剑气波速度这个数字，330 是推导出的建议初值，不是原文引文。",
>       "entryUsage": "用于 r_sword_wave 的 spawnWaveProjectile 效果：每次近战挥砍生成一道剑气波，飞行速度取本值 330 px/s，存活期 = rangePx ÷ speed = 110 ÷ 330 = 0.3333 s（20 tick），射程仍严格是 rangePx 的 110 px。程序当前在 game/src/game/tuning.ts:150 用 PATTERN_PARAMS.swordWaveSpeedPx = 360，并在 game/src/game/scene.ts:1131 读取、:1141 以 range / speed 算存活期；本卡不改程序，改读与改值由后续卡决定。",
>       "entryCodeSpot": "game/src/game/tuning.ts:150（PATTERN_PARAMS.swordWaveSpeedPx，当前 360）；读取处 game/src/game/scene.ts:1131，存活期 game/src/game/scene.ts:1141",
>       "entryReadmeSpot": "game/README.md:154（§8.2 表新增行）、game/README.md:240（§9.3 缺口清单）",
>       "entryLegacyProgramValue": 360,
>       "entryIsSuggested": true,
>       "entryNeedsPlaytest": true,
>       "entrySuggestedBounds": {
>         "entryMinInclusive": 262,
>         "entryMaxExclusive": 360,
>         "entryBoundsNote": "下界 110 ÷ 0.42 ≈ 261.9 px/s（长剑一刀的 0.42 s 内飞完射程）；上界 6 px × 60 Hz = 360 px/s 且必须严格小于。建议定值 330 px/s，可在此区间内按实机手感微调。"
>       },
>       "entryDerived": {
>         "derivedStepPxAt60Hz": 5.5,
>         "derivedLifetimeSec": 0.333333,
>         "derivedLifetimeTicks": 20,
>         "derivedWidthSweepSec": 0.054545
>       },
>       "entryDerivation": [
>         "上界（来自 C 级结构约束 core-loop-and-numbers.md:27）：单步位移 < 6 px，dt = 1/60 s → 速度 < 6 × 60 = 360 px/s。程序现值 360 px/s 的单步位移正好 6.0 px，不满足「小于 6 px」，所以 360 不能作为设计定值。",
>         "下界（来自长剑攻击节奏 core-loop-and-numbers.md:341 与 :227 的射程 110 px）：长剑 intervalSec = 0.42 s → 速度 ≥ 110 ÷ 0.42 ≈ 261.9 px/s，才能在一刀间隔内飞完整个射程。",
>         "取 330 px/s：单步位移 330 ÷ 60 = 5.5 px < 6 px；存活期 110 ÷ 330 = 0.3333 s = 20 tick < 0.42 s；扫过自身宽度 18 ÷ 330 ≈ 0.0545 s。",
>         "速度档位参照：短弓 320 px/s（:342）、法杖 240 px/s（:343）、长剑击退 80 px/s（:341）；330 px/s 比短弓快 3.125%，低于硬上限 360 px/s。",
>         "取整理由：330 px/s 在 60 Hz 下每 tick 恒为 5.5 px、20 tick 恰好飞完 110 px，便于读数和调参；调参区间 262–359 px/s（entryMinInclusive=262，entryMaxExclusive=360）。"
>       ],
>       "entryEvidence": [
>         {
>           "evidencePath": "docs/design/core-loop-and-numbers.md",
>           "evidenceLine": 227,
>           "evidenceQuote": "飞行距离 **110 px**、宽 **18 px**、穿透 **1** 个敌人"
>         },
>         {
>           "evidencePath": "docs/design/core-loop-and-numbers.md",
>           "evidenceLine": 227,
>           "evidenceQuote": "每次近战挥砍额外向前发射 1 道剑气波"
>         },
>         {
>           "evidencePath": "docs/design/core-loop-and-numbers.md",
>           "evidenceLine": 27,
>           "evidenceQuote": "最快移动体单步位移 `< 6 px`"
>         },
>         {
>           "evidencePath": "docs/design/core-loop-and-numbers.md",
>           "evidenceLine": 27,
>           "evidenceQuote": "固定时间步 **`dt = 1/60 s`**（60 Hz）"
>         },
>         {
>           "evidencePath": "docs/design/core-loop-and-numbers.md",
>           "evidenceLine": 341,
>           "evidenceQuote": "**0.42 s**"
>         },
>         {
>           "evidencePath": "docs/design/core-loop-and-numbers.md",
>           "evidenceLine": 342,
>           "evidenceQuote": "箭速 **320 px/s**，最大射程 **260 px**"
>         },
>         {
>           "evidencePath": "docs/design/core-loop-and-numbers.md",
>           "evidenceLine": 343,
>           "evidenceQuote": "弹速 **240 px/s**，最大射程 **240 px**"
>         },
>         {
>           "evidencePath": "docs/design/content-f1.md",
>           "evidenceLine": 425,
>           "evidenceQuote": "近战挥砍额外射出剑气波"
>         },
>         {
>           "evidencePath": "docs/design/content-f1.md",
>           "evidenceLine": 453,
>           "evidenceQuote": "\"op\":\"spawnWaveProjectile\",\"rangePx\":110,\"widthPx\":18,\"pierce\":1"
>         },
>         {
>           "evidencePath": "game/README.md",
>           "evidenceLine": 154,
>           "evidenceQuote": "`swordWaveSpeedPx` | 360 px/s"
>         },
>         {
>           "evidencePath": "game/README.md",
>           "evidenceLine": 154,
>           "evidenceQuote": "无（纯程序占位，需实机确认）"
>         },
>         {
>           "evidencePath": "game/README.md",
>           "evidenceLine": 240,
>           "evidenceQuote": "`swordWaveSpeedPx = 360`"
>         },
>         {
>           "evidencePath": "game/README.md",
>           "evidenceLine": 240,
>           "evidenceQuote": "没有剑气飞行速度字段"
>         },
>         {
>           "evidencePath": "game/README.md",
>           "evidenceLine": 142,
>           "evidenceQuote": "**除下表 12 项外，战斗与内容数值没有第二份来源。**"
>         },
>         {
>           "evidencePath": "game/README.md",
>           "evidenceLine": 240,
>           "evidenceQuote": "#6 新增的无设计依据数值（仅 1 项，供 #13 建第二份增补时逐条覆盖）"
>         },
>         {
>           "evidencePath": "game/src/game/tuning.ts",
>           "evidenceLine": 150,
>           "evidenceQuote": "swordWaveSpeedPx: 360,"
>         },
>         {
>           "evidencePath": "game/src/game/scene.ts",
>           "evidenceLine": 1131,
>           "evidenceQuote": "const speed = PATTERN_PARAMS.swordWaveSpeedPx;"
>         },
>         {
>           "evidencePath": "game/src/game/scene.ts",
>           "evidenceLine": 1141,
>           "evidenceQuote": "life: 0, maxLife: range / speed, hostile: false, pierceLeft: pierce, hitIds: [], isCrit: false,"
>         }
>       ]
>     }

**补充佐证引文**（全部为源文件逐字原文）：

- 佐证 1：`docs/design/content-f1.json`，定位 `blessings[13].effects[0]`：
> {
>           "timing": "onMeleeSwing",
>           "op": "spawnWaveProjectile",
>           "rangePx": 110,
>           "widthPx": 18,
>           "pierce": 1,
>           "damageRatioByStar": [
>             0.65,
>             1.0
>           ],
>           "reqWeaponType": "melee"
>         }

**缺席断言（经脚本实测成立）**：
- `docs/design/content-f1.json` 全文不含 `swordWaveSpeedPx` —— content-f1.json 全文确实没有 swordWaveSpeedPx 键（增补二说明其因冻结不能改，故意只把 330 写进增补二）
- `docs/design/tuning-v0.1.json` 全文不含 `swordWaveSpeedPx` —— tuning-v0.1.json 主表也不含 swordWaveSpeedPx（只增不改原则）

**两栏核对（是否阻断 #12 或 #15 / 建议改法）**：

| 是否阻断 #12 或 #15 | 建议改法（改哪个文件哪个字段、改成什么） |
| --- | --- |
| 需先裁定：这是 lead 点名的 #12 前置核对项：若 #12 接入后实测 `swordWaveSpeedPx` 仍为 360，#15 剑气波飞行距离/存活期/命中窗口全部偏差（330 时存活 0.3333 s，360 时存活约 0.3056 s，单 tick 位移 6.0 px vs 5.5 px）。 | 无需改已验收设计文件；建议织码在 #12 中把 game/src/game/tuning.ts 的 `PATTERN_PARAMS.swordWaveSpeedPx` 从 `360` 改为 `330`（或在 `tuning.ts` 加载增补二覆盖该常量），并在 #15 开测前由测试脚本读取 `getState().patternParams.swordWaveSpeedPx` 断言 `=== 330`。若主理人要求把速度也写进内容表，须另开卡改 `r_sword_wave.effects[0]` 增加 `speedPx: 330`（会改变已验收 content-f1 哈希，非 #23 范围）。 |

- **建议以哪侧为准（preferred）**：数值以 docs/design/tuning-v0.1-addendum-2.json 的 330 px/s 为准（已验收增补，高于旧程序占位 360）
- **对下游卡的具体影响**：直接影响 #12 收口（`swordWaveSpeedPx` 加载值）与 #15 剑气波飞行距离 110 px、存活时间 0.3333 s、每 tick 位移 5.5 px、穿透与伤害比验收；若 #12 不改程序，#15 应记录「程序未接入 330」并判该加载项不通过而非判设计值错误。
- **结论/裁定状态（verdict）**：设计值已一致（330），过期的是程序常量与 #12 卡面旧描述；由 #12 程序接入收口
- **下游影响一句话总结**：#12 将 `PATTERN_PARAMS.swordWaveSpeedPx` 接为 330；#15 以 `getState().patternParams.swordWaveSpeedPx === 330` 为开测前置。

#### C-02（严重度：阻断）assets/pixel/manifest.json 哈希在 5 份已验收规格文件中登记为旧值（37 项清单时期），当前 70 项清单实测哈希已变化

- **类别**：规格一致但下游口径已过期
- **所属维度**：键名、数值
- **是否阻断 #12 或 #15**：**阻断**
- **阻断判定理由**：若 #12 或 #15 的任何门禁脚本直接拿这 5 份规格里登记的旧 manifest 哈希（00e66d9e…）做相等断言，会因 #9 合法追加 33 个 PNG 后文件哈希变为 53168cd4… 而假失败。
- **核查补充说明**：lead 在 #20 Thread seq=3 起初说 2 处，seq=5 确认是 5 处并裁定全部归入第二类；下方第 3 节「manifest 哈希登记过期专节」给出全部 5 处的字段路径、旧哈希、当前实测哈希与风险。#9 追加了 33 个 PNG（从 37 项到 70 项），当前 manifest 的 70 项是合法已验收状态。
- **可复现核对方法**：`python -B` —— python -B -c "import hashlib,pathlib; b=pathlib.Path('assets/pixel/manifest.json').read_bytes(); print(len(b), hashlib.sha256(b).hexdigest())"，得到当前字节数 24137 与实测哈希 53168cd48b2da3a91bc4493e1b37714b5d90711432cf4fc46e0514bd3ecb12a0；再检索 flow-ui-f1.json、tuning-v0.1-addendum.json/.md、art-requests-f1.json/.md 中的旧值 00e66d9e186adbdb6fb35cc199ff3f1c610631889f4085b455d3b1b0544ef353（各 1 处，共 5 处）。

**引文 A（左侧）** —— `docs/design/flow-ui-f1.json`，定位：`sources.sha256`

> {
>       "docs/design/core-loop-and-numbers.md": "85e6b6c6061524767e70acb61ef21d9591faba36db1d4f642b3826faabbd402e",
>       "docs/design/tuning-v0.1.json": "9afa735b385ab7affe2db6d19697b4fa1c681c465d349ed8457603edf339229d",
>       "docs/design/content-f1.json": "9cb3152d50a9091516fb4d64ee23984f8307ac5f21538b54dd5924d1753d01ec",
>       "docs/design/content-f1.md": "09effcf4251b033dca489dca07aadbc0563da7c9ea8083c5029d49c75a19cf51",
>       "assets/pixel/manifest.json": "00e66d9e186adbdb6fb35cc199ff3f1c610631889f4085b455d3b1b0544ef353"
>     }

**引文 B（右侧）** —— `docs/design/tuning-v0.1-addendum.json`，定位：`baselineHashes`

> {
>     "docs/design/tuning-v0.1.json": "9afa735b385ab7affe2db6d19697b4fa1c681c465d349ed8457603edf339229d",
>     "docs/design/core-loop-and-numbers.md": "85e6b6c6061524767e70acb61ef21d9591faba36db1d4f642b3826faabbd402e",
>     "docs/design/content-f1.json": "9cb3152d50a9091516fb4d64ee23984f8307ac5f21538b54dd5924d1753d01ec",
>     "docs/design/content-f1.md": "09effcf4251b033dca489dca07aadbc0563da7c9ea8083c5029d49c75a19cf51",
>     "docs/design/flow-ui-f1.json": "a4149722cb3bcecabffffab2a4c05ca612b68f556e37b0032058990d06426daa",
>     "docs/design/flow-ui-f1.md": "0c00b09ea2b0a4e977c44edda596c77446a4b41d58a8702d8911a1c42520d37f",
>     "docs/design/art-requests-f1.json": "b4fec98d84066ae780cf2a6563797e33c7f8997da8a73930f36d33750cc4e849",
>     "docs/design/art-requests-f1.md": "b8234eca1342cbb4a5b5bd0045448d68c5e45d903a67cf11beb5b880310b1f87",
>     "assets/pixel/manifest.json": "00e66d9e186adbdb6fb35cc199ff3f1c610631889f4085b455d3b1b0544ef353",
>     "docs/art/pixel-art-spec.md": "99538512f6d681ac95f22a7172bc8c2aaa6ee8ec5b0c04cf685664e8a9c26d05"
>   }

**补充佐证引文**（全部为源文件逐字原文）：

- 佐证 1：`docs/design/art-requests-f1.json`，定位 `sources[3]`：
> {
>       "path": "assets/pixel/manifest.json",
>       "role": "现有素材清单（只读）：已有 37 条素材的路径与尺寸",
>       "bytes": 9073,
>       "sha256": "00e66d9e186adbdb6fb35cc199ff3f1c610631889f4085b455d3b1b0544ef353"
>     }
- 佐证 2：`docs/design/tuning-v0.1-addendum.md`，定位 `## 8. 同源来源与基线哈希`：
> | `assets/pixel/manifest.json` | 9,073 | `00e66d9e186adbdb6fb35cc199ff3f1c610631889f4085b455d3b1b0544ef353` | 现有素材清单（只读基线） |
- 佐证 3：`docs/design/art-requests-f1.md`，定位 `## 7. 同源来源与只读基线`：
> | `assets/pixel/manifest.json` | 现有素材清单（只读）：已有 37 条素材的路径与尺寸 | 9073 | `00e66d9e186adbdb6fb35cc199ff3f1c610631889f4085b455d3b1b0544ef353` |

**两栏核对（是否阻断 #12 或 #15 / 建议改法）**：

| 是否阻断 #12 或 #15 | 建议改法（改哪个文件哪个字段、改成什么） |
| --- | --- |
| 阻断：若 #12 或 #15 的任何门禁脚本直接拿这 5 份规格里登记的旧 manifest 哈希（00e66d9e…）做相等断言，会因 #9 合法追加 33 个 PNG 后文件哈希变为 53168cd4… 而假失败。 | 本卡 #20 按 lead 裁定不改这 5 个文件。建议由 #23 在 #16（素材补齐）验收通过后，把以下 5 处登记刷新为届时实测哈希（除这 5 处哈希字段外不改任何字符）：① docs/design/flow-ui-f1.json → `sources.sha256["assets/pixel/manifest.json"]`；② docs/design/tuning-v0.1-addendum.json → `baselineHashes["assets/pixel/manifest.json"]`；③ docs/design/tuning-v0.1-addendum.md → 含旧哈希的表格行；④ docs/design/art-requests-f1.json → `sources` 中 path 为 assets/pixel/manifest.json 的元素的 `sha256` 字段；⑤ docs/design/art-requests-f1.md → 含旧哈希的表格行。同时注意现有 tools/verify_tuning_addendum.py 与 tools/verify_art_requests_f1.py 内也硬编码了该旧哈希，若后续跑这两个旧脚本需先核对其门禁是否引用该常量（本次未改它们）。 |

- **建议以哪侧为准（preferred）**：以 #9 追加素材后的当前磁盘 `assets/pixel/manifest.json` 实测哈希为准（并随 #23 在 #16 完成后统一刷新）
- **对下游卡的具体影响**：直接解除 #12 与 #15 门禁假失败风险；#23 刷新后需 QA 复核「除 5 处哈希外逐字不变」。若 #16 再追加 PNG，manifest 项数与哈希还会再变，因此刷新必须放在 #16 之后。
- **结论/裁定状态（verdict）**：归入第二类（已验收合法追加素材导致的下游哈希登记过期），移交 #23 执行刷新
- **下游影响一句话总结**：门禁若用旧 manifest 哈希断言会假失败（阻断 #12/#15 门禁稳定性）；#23 专门负责在 #16 后刷新 5 处登记。

#### C-03（严重度：一般）flow 中 Boss 世界对象仍写 asset:null「无 Boss 素材、用 32×32 占位色块」，但 #9 追加后的 manifest 已有 abyss_warden idle 两张贴图

- **类别**：规格一致但下游口径已过期
- **所属维度**：界面元素与rect、键名
- **是否阻断 #12 或 #15**：**不阻断**
- **阻断判定理由**：Boss 数值、碰撞半径与技能循环在 content/tuning 中齐全，使用占位色块不影响逻辑可测性；但若 #12 想让首玩画面呈现 Boss 本体，需改读已有的 idle 素材，QA 不能把占位外观误判为素材缺失。
- **可复现核对方法**：`python -B` —— python -B 读取 flow-ui-f1.json["worldObjects"]["boss"] 得 asset 为 null；检查磁盘文件 assets/pixel/boss/abyss_warden_idle_0.png 与 abyss_warden_idle_1.png 是否存在，并在 assets/pixel/manifest.json 的 assets 列表中检索这两个 path（均存在）。

**引文 A（左侧）** —— `docs/design/flow-ui-f1.json`，定位：`worldObjects.boss`

> { "asset": null, "note": "无 Boss 素材：用 32×32 占位色块（#8a6be0），见限制说明" }

**引文 B（右侧）** —— `docs/design/art-requests-f1.json`，定位：`items[0].suggestedFiles`

> [
>         {
>           "path": "assets/pixel/boss/abyss_warden_idle_0.png",
>           "frame": 0,
>           "relation": "base"
>         },
>         {
>           "path": "assets/pixel/boss/abyss_warden_idle_1.png",
>           "frame": 1,
>           "relation": "displacement"
>         }
>       ]

**补充佐证引文**（全部为源文件逐字原文）：

- 佐证 1：`docs/design/content-f1.json`，定位 `bossF1.spawnTile`：
> [
>       10,
>       4
>     ]

**两栏核对（是否阻断 #12 或 #15 / 建议改法）**：

| 是否阻断 #12 或 #15 | 建议改法（改哪个文件哪个字段、改成什么） |
| --- | --- |
| 不阻断：Boss 数值、碰撞半径与技能循环在 content/tuning 中齐全，使用占位色块不影响逻辑可测性；但若 #12 想让首玩画面呈现 Boss 本体，需改读已有的 idle 素材，QA 不能把占位外观误判为素材缺失。 | 建议后续内容/界面补丁（不在 #23 哈希刷新范围内）把 docs/design/flow-ui-f1.json 中 `worldObjects.boss` 的 `asset` 从 `null` 改为 `"assets/pixel/boss/abyss_warden_idle_0.png"`（并新增 `idleFrames` 指向 idle_0 与 idle_1、`asset` note 改为说明 cast 施法帧素材仍待 #16/后续补齐），同步改 flow-ui-f1.md。 |

- **建议以哪侧为准（preferred）**：以当前已入库素材（manifest 70 项中的 abyss_warden_idle_0/1.png）为准
- **对下游卡的具体影响**：织码 #12 若已用色块占位不阻断本版逻辑验收，但美术完成度展示与试炼 #15 对 Boss 贴图加载的检查会受影响；明确区分「有 idle 贴图」与「无施法动作帧」。
- **结论/裁定状态（verdict）**：过期的原因是 #9 后补了 Boss idle 素材而 flow 未刷新；建议小卡补字段
- **下游影响一句话总结**：#12 Boss 贴图引用（可用 idle_0/idle_1 替代紫色色块）；#15 外观描述以报告实测为准。

### 4.3 第三类：规格留白未定义（6 条，只登记不裁定）

#### S-01（严重度：一般）深渊祭坛面板与参数在 flow 中完全留白：缺 altar 面板定义、rankCosts、maxRank 与面板 rect/返回目标（lead 裁定归第三类）

- **类别**：规格留白未定义
- **所属维度**：奖励与祭坛参数、状态机状态名、界面元素与rect、键名
- **是否阻断 #12 或 #15**：**不阻断**
- **阻断判定理由**：lead 已在 #20 Thread seq=5 裁定：第一版祭坛界面位置按程序占位处理（#10 已把祭坛面板 `ALTAR_BUTTONS` 手写 rect 标为程序占位），#15 不因「祭坛面板位置无规格」判阻断；程序数值来源是 tuning 的 `deathAndRestart.metaUpgrades`。
- **可复现核对方法**：`python -B` —— python -B 统计 flow-ui-f1.json 文本中子串 "rankCosts"、"maxRank"、'"altar"' 出现次数（均为 0）；对照 tuning-v0.1.json["deathAndRestart"]["metaUpgrades"] 中三条记录的 rankCosts（[20,40,60]/[25,50,75]/[20,40,60]）与 maxRank（均为 3），并只读查看 game/src/game/flowUi.ts 中 ALTAR_BUTTONS 注释。

**引文 A（左侧）** —— `docs/design/core-loop-and-numbers.md`，定位：`### 5.2 保留项与不保留项（严格清单）`

> | 深渊祭坛永久强化等级 | 共 3 条线、每条最多 3 级（`rank ∈ 0..3`），按当前等级付下 1 级价格：① **生命锤炼**：每级最大生命 +6（满级 +18），价格 **20 / 40 / 60** 印记；② **利刃锤炼**：每级固定伤害 `damagePctTotal` +4%（满级 +12%），价格 **25 / 50 / 75** 印记；③ **疾风步**：每级冲刺冷却减免 +4%（满级 12%，与局内风步共享 40% 减免上限），价格 **20 / 40 / 60** 印记。<br>满级总花费 = `120 + 150 + 120 = 390` 印记（按每局平均 25–35 印记估算，约 12–15 局点满，属长线目标；单局内不即时生效到本局因为本局已结束，下局开局生效）。 | `metaRanks: {hp:0, dmg:0, dash:0}` |

**引文 B（右侧）** —— `docs/design/flow-ui-f1.json`，定位：`flow.title.buttons`

> [
>         { "id": "title_start_btn", "label": "开始游戏", "action": "state = weapon_select", "pcKey": "Enter" },
>         { "id": "title_altar_btn", "label": "深渊祭坛", "action": "open_altar", "pcKey": "A" },
>         { "id": "title_settings_btn", "label": "设置", "action": "open_settings", "pcKey": "S" }
>       ]

**补充佐证引文**（全部为源文件逐字原文）：

- 佐证 1：`docs/design/tuning-v0.1.json`，定位 `deathAndRestart.metaUpgrades`：
> [
>       { "id": "meta_hp", "name": "生命锤炼", "maxRank": 3, "bonusPerRank": "+6 最大生命（满级+18）", "rankCosts": [20, 40, 60] },
>       { "id": "meta_dmg", "name": "利刃锤炼", "maxRank": 3, "bonusPerRank": "+4% 固定伤害加成（加法计入damagePctTotal，满级+12%）", "rankCosts": [25, 50, 75] },
>       { "id": "meta_dash", "name": "疾风步", "maxRank": 3, "bonusPerRank": "-4% 冲刺冷却（满级-12%，与风步加法合计后受总上限40%约束）", "rankCosts": [20, 40, 60] }
>     ]
- 佐证 2：`docs/design/flow-ui-f1.json`，定位 `flow.death.buttons`：
> [
>         { "id": "death_restart_btn", "label": "再来一局", "action": "restart", "pcKey": "R / Enter" },
>         { "id": "death_altar_btn", "label": "深渊祭坛", "action": "open_altar", "pcKey": "A" },
>         { "id": "death_title_btn", "label": "返回标题", "action": "state = title", "pcKey": "Esc" }
>       ]

**缺席断言（经脚本实测成立）**：
- `docs/design/flow-ui-f1.json` 全文不含 `"altar"` —— flow 中没有作为独立键名的 "altar" 界面或状态（只有按钮 id/action 里含 open_altar 字符串）
- `docs/design/flow-ui-f1.json` 全文不含 `rankCosts` —— flow 全文 rankCosts 出现 0 次，祭坛价格未在界面规格中登记
- `docs/design/flow-ui-f1.json` 全文不含 `maxRank` —— flow 全文 maxRank 出现 0 次，祭坛满级等级上限未在界面规格中登记

**两栏核对（是否阻断 #12 或 #15 / 建议改法）**：

| 是否阻断 #12 或 #15 | 建议改法（改哪个文件哪个字段、改成什么） |
| --- | --- |
| 不阻断：lead 已在 #20 Thread seq=5 裁定：第一版祭坛界面位置按程序占位处理（#10 已把祭坛面板 `ALTAR_BUTTONS` 手写 rect 标为程序占位），#15 不因「祭坛面板位置无规格」判阻断；程序数值来源是 tuning 的 `deathAndRestart.metaUpgrades`。 | 按 lead 裁定本条只登记不裁定，写明边界：程序数值来源是 tuning 的 metaUpgrades，界面位置无规格、属占位（#10 的 ALTAR_BUTTONS 手写 rect 已声明为程序占位）。仅记录可选补规格方向供主理人日后参考：若日后要收编界面规格，可考虑新增 altar 面板元素表（3 条升级按钮 rect、当前 rank/下 1 级价格 rankCosts[rank] 文案、满级 maxRank 提示、印记余额文本、返回来源界面按钮）并明确从 title 或 death 进入后的返回目标；本报告不决定是否补或字段怎么写。 |

- **建议以哪侧为准（preferred）**：（留白不裁定：由主理人决定是否补充及如何补充）
- **对下游卡的具体影响**：#12 继续沿用程序占位的 `ALTAR_BUTTONS` rect 与 tuning `metaUpgrades` 数值；#15 对祭坛数值（等级上限 3、价格、满级加成 +18HP/+12%伤害/-12%CD）按 tuning 断言，对祭坛界面坐标不判失败。
- **结论/裁定状态（verdict）**：留白未定义，仅登记不裁定
- **下游影响一句话总结**：#12 祭坛数值来源已确认为 tuning metaUpgrades，界面坐标为声明过的程序占位；#15 不因祭坛界面 rect 无规格判阻断。

#### S-02（严重度：一般）Boss 环形弹幕与扇形弹幕的弹体碰撞半径无统一机读键：add1 的 projectileRadiusPx=3 声明只给骸骨射手箭用，content bossF1 招式无弹半径字段

- **类别**：规格留白未定义
- **所属维度**：数值、敌人字段、键名
- **是否阻断 #12 或 #15**：**不阻断**
- **阻断判定理由**：碰撞半径小改不影响房间流程连通，但若程序对 fan/ring 弹体用了 3 px 而非 core 文字提到的 4 px（或反之），#15 对弹幕擦边判定的手测结果会有像素级差异。
- **可复现核对方法**：`python -B` —— python -B 读取 content-f1.json["bossF1"]["phase1Loop"] 各招式对象键名与 tuning-v0.1-addendum.json["params"] 中 key=="projectileRadiusPx" 的条目（amount=3，relationText 说明目前只被骸骨射手的箭使用），再核对 core 第 6.5 节弹幕描述文字。

**引文 A（左侧）** —— `docs/design/content-f1.json`，定位：`bossF1.phase1Loop[0]`

> {
>         "op": "fan",
>         "count": 5,
>         "angleDeg": 50,
>         "speed": 120,
>         "damage": 12,
>         "restSec": 1.3
>       }

**引文 B（右侧）** —— `docs/design/tuning-v0.1-addendum.json`，定位：`params[7]`

> {
>       "key": "projectileRadiusPx",
>       "plainName": "投射物碰撞半径",
>       "category": "projectile",
>       "amount": 3,
>       "unit": "px",
>       "tunability": "t",
>       "relation": "new_field",
>       "relationText": "新增字段：tuning 的 enemies[].attack 有 projectileSpeedPx、projectileCount，但没有碰撞半径；本项是投射物碰撞半径的基准值，目前只被骸骨射手的箭使用。",
>       "relatedExisting": [
>         "enemies[id=skeleton_archer].attack.projectileSpeedPx",
>         "enemies[id=skeleton_archer].attack.projectileCount"
>       ],
>       "basis": "没有设计依据：core-loop-and-numbers.md §6.4 只给了骸骨射手箭速 165 px/s 与伤害 10，没有给投射物碰撞半径；game/README.md:149 写明「设计文档未给数值，纯程序占位」。本卡沿用程序现值 3 px 登记，属于建议值，需设计确认或实机调校。",
>       "usage": "scene.ts:870 骸骨射手箭矢的碰撞半径；命中判定 = 箭半径 + 玩家半径。",
>       "provisional": true,
>       "needsRuntimeTuning": true,
>       "codeRef": "game/src/game/scene.ts:870",
>       "readmeRef": "game/README.md:149",
>       "sourceRefs": [
>         {
>           "file": "game/README.md",
>           "line": 149,
>           "quote": "设计文档未给数值，纯程序占位"
>         }
>       ],
>       "programKey": "PATTERN_PARAMS.projectileRadiusPx",
>       "dataType": "number",
>       "valueText": "3 px"
>     }

**补充佐证引文**（全部为源文件逐字原文）：

- 佐证 1：`docs/design/content-f1.json`，定位 `bossF1.phase1Loop`：
> [
>       {
>         "op": "fan",
>         "count": 5,
>         "angleDeg": 50,
>         "speed": 120,
>         "damage": 12,
>         "restSec": 1.3
>       },
>       {
>         "op": "charge",
>         "telegraphSec": 0.75,
>         "speed": 230,
>         "durationSec": 0.45,
>         "widthPx": 26,
>         "damage": 16,
>         "restSec": 1.3
>       },
>       {
>         "op": "ring",
>         "count": 12,
>         "speed": 110,
>         "damage": 12,
>         "restSec": 1.3
>       },
>       {
>         "op": "summon",
>         "enemyId": "bat",
>         "count": 3,
>         "maxAliveSummons": 4,
>         "restSec": 1.3
>       }
>     ]

**缺席断言（经脚本实测成立）**：
- 对应引文段 `left` 内不含 `projectileRadiusPx` —— content bossF1.phase1Loop 首个招式参数对象中无 projectileRadiusPx 字段
- 对应引文段 `left` 内不含 `radiusPx` —— content bossF1.phase1Loop 首个招式参数对象中无 radiusPx 弹半径字段（除非招式内含其他半径键，见生成断言）

**两栏核对（是否阻断 #12 或 #15 / 建议改法）**：

| 是否阻断 #12 或 #15 | 建议改法（改哪个文件哪个字段、改成什么） |
| --- | --- |
| 不阻断：碰撞半径小改不影响房间流程连通，但若程序对 fan/ring 弹体用了 3 px 而非 core 文字提到的 4 px（或反之），#15 对弹幕擦边判定的手测结果会有像素级差异。 | 仅登记未定义点，不裁定取值：fan（扇形弹幕）与 ring（环形弹幕）弹体的碰撞半径在 content-f1 `bossF1.phase1Loop`/`phase2Loop` 和 `tuning.bosses` 中均无独立机读字段；add1 的 `projectileRadiusPx=3` 明确「只被骸骨射手的箭使用」，core 文字中扇形圆弹直径/半径表述与机读键之间没有映射字段。是否将 add1 的 `projectileRadiusPx` 扩展到 Boss 弹幕，或另设 `bossBulletRadiusPx`，由主理人决定。 |

- **建议以哪侧为准（preferred）**：（留白不裁定：由主理人决定是否补充及如何补充）
- **对下游卡的具体影响**：织码 #12 若把通用弹体半径统一设 3 px 或 fan 写 4 px 均属程序自定选择；试炼 #15 不宜用未定义的弹半径对 Boss 弹幕做像素级擦边硬判。
- **结论/裁定状态（verdict）**：留白未定义，仅登记不裁定
- **下游影响一句话总结**：#12 弹体碰撞半径读取来源不统一（箭用 add1 的 3，Boss 弹靠常量）；#15 对 Boss 弹擦边命中测试需注意实测判定半径。

#### S-03（严重度：建议）core 提到设置面板「重置本地存档」按钮，flow 未收录该按钮，其二次确认交互、清理范围与跳转目标均未定义

- **类别**：规格留白未定义
- **所属维度**：界面元素与rect、状态机状态名、键名
- **是否阻断 #12 或 #15**：**不阻断**
- **阻断判定理由**：存档重置是低频运维向操作，主流程战斗、结算、重开不依赖它；程序按 #10 当前实现不展示该按钮即可正常运行。
- **可复现核对方法**：`python -B` —— python -B 检索 flow-ui-f1.json 中子串「重置本地存档」（0 次），并列出 ui.screens.pauseSettings.elements 的 id 列表（settings_title、music、sfx、shake、aim、back 共 6 项）；对照 core 第 8.2 节「重置本地存档」一句。

**引文 A（左侧）** —— `docs/design/core-loop-and-numbers.md`，定位：`### 8.2 范围锁定（明确不做清单，验收红线）`

> | **账号系统** | **不包含** | 无注册、无登录、无第三方 OAuth、无云端存档、无跨设备同步。存档只用浏览器本地 `localStorage`，清空浏览器数据即重置，提供本地设置面板里的「重置本地存档」按钮即可 |

**引文 B（右侧）** —— `docs/design/flow-ui-f1.json`，定位：`ui.screens.pauseSettings.elements`

> [
>           { "id": "settings_title", "kind": "text", "rect": [136, 34, 48, 8], "text": "设置", "font": "8px pixel", "align": "center" },
>           { "id": "settings_music_btn", "kind": "button", "rect": [100, 50, 120, 16], "label": "音乐：{开|关}" },
>           { "id": "settings_sfx_btn", "kind": "button", "rect": [100, 70, 120, 16], "label": "音效：{开|关}" },
>           { "id": "settings_shake_btn", "kind": "button", "rect": [100, 90, 120, 16], "label": "屏幕震动：{开|关}" },
>           { "id": "settings_aim_btn", "kind": "button", "rect": [100, 110, 120, 16], "label": "辅助瞄准：{开|关}" },
>           { "id": "settings_back_btn", "kind": "button", "rect": [100, 132, 120, 16], "label": "返回暂停" }
>         ]


**缺席断言（经脚本实测成立）**：
- `docs/design/flow-ui-f1.json` 全文不含 `重置本地存档` —— flow 全文不存在「重置本地存档」文案或按钮
- 对应引文段 `right` 内不含 `settings_reset` —— pauseSettings 的 6 个元素 id 中没有重置存档按钮

**两栏核对（是否阻断 #12 或 #15 / 建议改法）**：

| 是否阻断 #12 或 #15 | 建议改法（改哪个文件哪个字段、改成什么） |
| --- | --- |
| 不阻断：存档重置是低频运维向操作，主流程战斗、结算、重开不依赖它；程序按 #10 当前实现不展示该按钮即可正常运行。 | 只登记未定义点，不裁定是否补做：core 仅在第 8.2 节一句话提出提供该按钮，未给按钮 id/rect/文案与二次确认文案，flow 的 `ui.screens.pauseSettings.elements` 完全未包含它；同时未定义点击后清理 `localStorage` 键 `eota_save_v1` 的范围（全清印记/纪录/设置还是保留设置）以及重置后回到 `title` 还是停留原界面。 |

- **建议以哪侧为准（preferred）**：（留白不裁定：由主理人决定是否补充及如何补充）
- **对下游卡的具体影响**：不影响 #12/#15 主流程；若未来补做，需明确 `eota_save_v1` 重置范围（涉及 players 纪录、metaRanks 与 settings 是否保留）后再开卡。
- **结论/裁定状态（verdict）**：留白未定义，仅登记不裁定
- **下游影响一句话总结**：当前不阻断 #12/#15；未来若要加按钮需先补交互规格。

#### S-04（严重度：建议）手机触屏「交互」按钮无像素素材：core 要求手掌/感叹号像素图标，flow 声明用 CSS 圆钮加文字代替，是否补素材未定义

- **类别**：规格留白未定义
- **所属维度**：界面元素与rect、键名
- **是否阻断 #12 或 #15**：**不阻断**
- **阻断判定理由**：flow 已明确用 CSS 圆钮 + 「交互」文字替代，功能与 32 px 触发半径均可测试；不影响 #12 交互逻辑与 #15 功能验收。
- **可复现核对方法**：`python -B` —— python -B 读取 flow-ui-f1.json["touchLayout"]["controls"] 中 id=="btn_interact" 的元素（asset 为 null，note 说明用 CSS 圆钮绘制），对照 core 第 7.2 节「交互情境圆钮」行（要求手掌/感叹号像素图标）。

**引文 A（左侧）** —— `docs/design/core-loop-and-numbers.md`，定位：`### 7.2 手机触控布局精确定位表（供织码与丹青直接落地，试炼可量尺寸核对）`

> | **「交互」情境圆钮** | `(0.94W, 0.56H)`（攻击钮右上方斜向错开，已用几何脚本验证最小屏不重叠） | 半径 `0.04W`（最小 22 px） | 手掌/感叹号像素图标；**仅当角色进入可交互物 32 px 内显示**；按钮上方浮出最多 8 字商品名/价格标签（字号 10–12 CSS px 清晰缩放） |

**引文 B（右侧）** —— `docs/design/flow-ui-f1.json`，定位：`touchLayout.controls[4]`

> {
>         "id": "btn_interact", "asset": null, "assetSizePx": null,
>         "displayPx": { "1x": [48, 48], "2x": [96, 96] },
>         "centerRatio": [0.94, 0.56],
>         "action": "情境显示（32 px 内有可交互物时出现）；点击交互",
>         "note": "无专用素材（美术规范第 10 节已声明未做）；本版用 CSS 圆形按钮 + 文字「交互」绘制，尺寸 48 / 96 与其它 1× / 2× 档对齐"
>       }


**缺席断言（经脚本实测成立）**：
- 对应引文段 `right` 内不含 `assets/pixel/touch/btn_interact.png` —— flow 的 btn_interact asset 为 null，未引用专用像素图标素材

**两栏核对（是否阻断 #12 或 #15 / 建议改法）**：

| 是否阻断 #12 或 #15 | 建议改法（改哪个文件哪个字段、改成什么） |
| --- | --- |
| 不阻断：flow 已明确用 CSS 圆钮 + 「交互」文字替代，功能与 32 px 触发半径均可测试；不影响 #12 交互逻辑与 #15 功能验收。 | 只登记留白，不裁定是否补素材：core 第 7.2 节期望手掌/感叹号像素图标，flow 声明首版用 CSS 圆钮与文字「交互」替代且尺寸 48/96 px，美术规范第 10 节声明未做专用素材；未定义后续是否补 `btn_interact.png` 及补做后 `asset` 字段与锚点写法。 |

- **建议以哪侧为准（preferred）**：（留白不裁定：由主理人决定是否补充及如何补充）
- **对下游卡的具体影响**：#12 继续用 CSS 圆钮即可；#15 对手游 UI 按「交互按钮可见、热区 ≥44 dp、32 px 内可交互时出现」功能口径验收，不因缺专用 PNG 判阻断。
- **结论/裁定状态（verdict）**：留白未定义，仅登记不裁定
- **下游影响一句话总结**：#12 交互按钮绘制方式（CSS 圆钮）；#15 手机交互按钮功能与热区尺寸验收。

#### S-05（严重度：建议）商店商品同时存在 tuning.lootAndShop.shopItems（id 键）与 content.shopItems（itemId 键）两份机读表，价格虽同为 25/40/50 但未定义扣费/渲染的唯一来源

- **类别**：规格留白未定义
- **所属维度**：奖励与祭坛参数、数值、键名
- **是否阻断 #12 或 #15**：**不阻断**
- **阻断判定理由**：两处当前价格完全一致（25/40/50），无论程序读哪一份扣费结果都相同；仅在未来调参只改一处时才会产生价签与扣费分裂。
- **可复现核对方法**：`python -B` —— python -B 分别读取 tuning-v0.1.json["lootAndShop"]["shopItems"]（每项键 id/name/price/effect/perShopLimit）与 content-f1.json["templates"][13]["shopItems"]（每项键 slotTile/itemId/price），对比商品标识键名 id 与 itemId 及是否含 perShopLimit。

**引文 A（左侧）** —— `docs/design/tuning-v0.1.json`，定位：`lootAndShop.shopItems`

> [
>       { "id": "shop_heal", "name": "回血药剂", "price": 25, "effect": "回复40 HP（满血不可购买）", "perShopLimit": 1 },
>       { "id": "shop_weapon", "name": "武器箱", "price": 40, "effect": "随机掉落1把非当前手持武器，靠近按交互交换", "perShopLimit": 1 },
>       { "id": "shop_charm", "name": "生命护符", "price": 50, "effect": "+15最大生命并立即回复15 HP", "perShopLimit": 1 }
>     ]

**引文 B（右侧）** —— `docs/design/content-f1.json`，定位：`templates[13].shopItems`

> [
>         {
>           "slotTile": [
>             6,
>             2
>           ],
>           "itemId": "shop_heal",
>           "price": 25
>         },
>         {
>           "slotTile": [
>             10,
>             2
>           ],
>           "itemId": "shop_weapon",
>           "price": 40
>         },
>         {
>           "slotTile": [
>             14,
>             2
>           ],
>           "itemId": "shop_charm",
>           "price": 50
>         }
>       ]

**补充佐证引文**（全部为源文件逐字原文）：

- 佐证 1：`docs/design/content-f1.json`，定位 `templates[12].chestReward`：
> {
>         "chestTile": [
>           9,
>           4
>         ],
>         "draftsOnOpen": 1,
>         "draftPool": "rare",
>         "openInteractionRadiusPx": 32
>       }
- 佐证 2：`docs/design/core-loop-and-numbers.md`，定位 `### 3.1 层数、每层房间数与房型配额（全部为固定整数，可直接断言）`：
> | `shop` | 商店房 | 固定 3 个商品位：① **回血药剂 25 金币**（回 40 HP，满血时商品显示「生命已满」不可买）；② **武器箱 40 金币**（掉出 1 把非当前手持武器，靠近按交互交换，旧武器原地可换回）；③ **生命护符 50 金币**（+15 最大生命并立即回 15 HP）。每件商品本店限购 1 次，售出后牌子显示「已售罄」；不支持刷新商品 | 否（买完即空） |

**缺席断言（经脚本实测成立）**：
- 对应引文段 `right` 内不含 `perShopLimit` —— content 的 shopItems 项只写 slotTile/itemId/price，不写限购次数字段（限购在 tuning 的 perShopLimit 字段）

**两栏核对（是否阻断 #12 或 #15 / 建议改法）**：

| 是否阻断 #12 或 #15 | 建议改法（改哪个文件哪个字段、改成什么） |
| --- | --- |
| 不阻断：两处当前价格完全一致（25/40/50），无论程序读哪一份扣费结果都相同；仅在未来调参只改一处时才会产生价签与扣费分裂。 | 只登记不裁定：tuning 的 `lootAndShop.shopItems`（键 `id`、`perShopLimit`）与 content 的 `shop_01.shopItems`（键 `itemId`、`slotTile`）数值当前一致（25/40/50），但限购次数只在 tuning、货架格子只在 content，未定义程序扣费时应以哪一份为唯一权威源及价格变动时如何同步；同理 `chestReward` 只在 content 有 `draftsOnOpen`/`draftPool` 机读对象，tuning 无对应独立键。是否统一以其中一处为准由主理人决定。 |

- **建议以哪侧为准（preferred）**：（留白不裁定：由主理人决定是否补充及如何补充）
- **对下游卡的具体影响**：#12 建议扣费限购读 tuning `lootAndShop.shopItems` 与货架位置读 content `shopItems`（或反之，但需程序内部固定映射）；#15 当前按 25/40/50 与限购 1 次验收两端均不会分歧。
- **结论/裁定状态（verdict）**：留白未定义，仅登记不裁定
- **下游影响一句话总结**：#12 商店限购与扣费的字段映射（id 与 itemId 键名不同）；#15 当前按一致价格验收。

#### S-06（严重度：一般）display_scale 缩放字段只出现在素材 manifest（38/70 项声明，32 项未声明），八份核心规格均未定义其含义、缺省值及与 eliteVariant.radiusMult 是否叠乘

- **类别**：规格留白未定义
- **所属维度**：数值、敌人字段、键名
- **是否阻断 #12 或 #15**：**需先裁定**
- **阻断判定理由**：对 #15 不直接阻断战斗通关，但若 #12 同时按 manifest 的 `display_scale: 1.25` 和 core/content 的 `eliteVariant.visualRule`（精灵绘制放大 radiusMult=1.25 倍）做绘制缩放，精英精灵会被放大 1.25×1.25=1.5625 倍而碰撞半径只放大 1.25 倍（视觉大于碰撞体约 0.25 倍基础半径）。
- **可复现核对方法**：`python -B` —— python -B 读取 assets/pixel/manifest.json 的 assets 数组，统计含 display_scale 的项数（38/70）与分布（1→13 项、1.25→4 项、2→21 项），查看 display_scale=1.25 的 4 个 path（slime_elite 与 skeleton_archer_elite 的 0/1 帧）；再检索八份核心规格文件中 display_scale 出现次数（均为 0），对照 content-f1.json eliteVariant.visualRule。

**引文 A（左侧）** —— `docs/design/content-f1.json`，定位：`eliteVariant`

> {
>     "hpMult": 3.0,
>     "damageMult": 1.3,
>     "radiusMult": 1.25,
>     "speedMult": 1.05,
>     "xp": 25,
>     "bonusGold": 15,
>     "guaranteedHealOrb": 1,
>     "sameKindMaxPerWave": 3,
>     "maxAliveEnemies": 12,
>     "applicableBaseEnemiesF1": [
>       "slime",
>       "skeleton_archer"
>     ],
>     "hpFormula": "round(baseHp * hpMult * floorHpMult(floor))",
>     "damageFormula": "round(baseAttackDamage * damageMult * floorDmgMult(floor))",
>     "floorHpMult": "1 + 0.30 * (floor - 1)（F1 = 1.0）",
>     "floorDmgMult": "1 + 0.12 * (floor - 1)（F1 = 1.0）",
>     "radiusPxFormula": "baseRadiusPx * radiusMult",
>     "speedPxFormula": "baseSpeedPx * speedMult",
>     "xpRule": "精英自身经验固定为 xp(25)，替代原基础经验；附随小怪按各自基础经验",
>     "visualRule": "精灵绘制放大 radiusMult 倍并切换精英调色板，AI 状态机复用原普通敌人"
>   }

**引文 B（右侧）** —— `docs/design/flow-ui-f1.json`，定位：`enemySprites`

> {
>     "slime": { "idle": ["assets/pixel/enemies/slime_0.png", "assets/pixel/enemies/slime_1.png"], "frameMs": 300 },
>     "bat": { "idle": ["assets/pixel/enemies/bat_0.png", "assets/pixel/enemies/bat_1.png"], "frameMs": 300 },
>     "skeleton_archer": { "idle": ["assets/pixel/enemies/skeleton_0.png", "assets/pixel/enemies/skeleton_1.png"], "frameMs": 300, "note": "美术素材 enemy 字段为 skeleton，对应 tuning 的 skeleton_archer" }
>   }

**补充佐证引文**（全部为源文件逐字原文）：

- 佐证 1：`docs/design/tuning-v0.1.json`，定位 `eliteVariant`：
> {
>     "hpMult": 3.0,
>     "damageMult": 1.3,
>     "radiusMult": 1.25,
>     "speedMult": 1.05,
>     "xp": 25,
>     "bonusGold": 15,
>     "guaranteedHealOrb": 1,
>     "sameKindMaxPerWave": 3,
>     "maxAliveEnemies": 12
>   }

**缺席断言（经脚本实测成立）**：
- `docs/design/flow-ui-f1.json` 全文不含 `display_scale` —— flow-ui-f1.json 全文未出现 display_scale 字段
- `docs/design/tuning-v0.1.json` 全文不含 `display_scale` —— tuning-v0.1.json 全文未出现 display_scale 字段
- 对应引文段 `right` 内不含 `display_scale` —— flow 的 enemySprites 字典只给 idle 帧路径和 frameMs，不引用素材的 display_scale

**两栏核对（是否阻断 #12 或 #15 / 建议改法）**：

| 是否阻断 #12 或 #15 | 建议改法（改哪个文件哪个字段、改成什么） |
| --- | --- |
| 需先裁定：对 #15 不直接阻断战斗通关，但若 #12 同时按 manifest 的 `display_scale: 1.25` 和 core/content 的 `eliteVariant.visualRule`（精灵绘制放大 radiusMult=1.25 倍）做绘制缩放，精英精灵会被放大 1.25×1.25=1.5625 倍而碰撞半径只放大 1.25 倍（视觉大于碰撞体约 0.25 倍基础半径）。 | 只登记不裁定：需由主理人明确两点后再开卡（本卡不改文件）：(1) 程序绘制精灵时是否读取 manifest 的 `display_scale`，缺省值是 1 还是按素材 width/基础精灵 16 px 换算；(2) 若读取 `display_scale`，content-f1 `eliteVariant.visualRule` 的「精灵绘制放大 radiusMult 倍」是否仍然执行，还是规定「碰撞半径乘 radiusMult，精灵绘制只取 manifest 的 display_scale（不叠乘）」。 |

- **建议以哪侧为准（preferred）**：（留白不裁定：由主理人决定是否补充及如何补充）
- **对下游卡的具体影响**：影响 #12 精灵绘制缩放来源（`drawImage` 目标宽高计算）与精英视觉/碰撞体一致性；#15 若测量精英像素包围盒（预期宽 = 基础宽 × 1.25 而非 ×1.5625）需要以裁定口径为准。
- **结论/裁定状态（verdict）**：留白未定义，仅登记不裁定
- **下游影响一句话总结**：#12 绘制精灵缩放因子是否双乘 display_scale×radiusMult；#15 精灵显示尺寸与碰撞半径比例核对。

## 5. 未覆盖与限制

本报告严格区分**已核实事实**、**推断**与**需实机或程序侧确认项**。以下为未覆盖范围与限制：

### 推断（由静态规格字段推导，未做实机统计验证）
- D-06 推断：若程序直接按 content 的 elite_01/elite_02 固定 spawns 实例化精英，则 F1 不会出现 bat 精英（推断自静态模板配置，未运行游戏生成 1000 次精英房统计 bat 精英实际出现率）。
- S-06 推断：若程序绘制精灵时同时乘 manifest 的 display_scale 与 eliteVariant.radiusMult，视觉尺寸会变成 1.5625 倍基础宽（推断自两份文件字段语义叠乘，未截取实机渲染像素图验证 drawImage 的实际缩放代码路径）。
- D-03 推断：若程序 settings 结构按 flow 的 4 个布尔键存储，则 core 的 0–100% 音量调节无法生效（推断自字段类型，未读取 WebAudio/音量增益节点的实时绑定代码验证）。

### 需实机或程序侧确认项
- 程序对 `open_settings` 与 `open_altar` 两个按钮 action 的实际处理分支（是否已在 scene.ts / flowUi.ts 映射到 pause_settings 与程序自绘 ALTAR_BUTTONS，返回按钮是否硬编码返回 pause）需由织码或试炼实机点击确认。
- 暂停面板「返回标题」（pause_title_btn）在程序当前实现里到底是直接 `state=title` 丢弃，还是已经过 `settleDeath('abandoned')` 结算了印记，需读程序结算调用或实机断点确认（本卡只读核对规格，不运行游戏）。
- game/src/game/tuning.ts 的 swordWaveSpeedPx 当前实测为 360；#12 是否在本报告提交后完成接入改为 330，需试炼在 #15 前用 `getState().patternParams.swordWaveSpeedPx` 实测确认。
- Boss fan 与 ring 弹体在程序 scene.ts 中实际使用的碰撞半径（是否读 PATTERN_PARAMS.projectileRadiusPx=3 还是 Boss 专用常量 4）需程序侧或碰撞测试确认。

### 本次未覆盖的范围
- 未核对美术像素文件的逐像素视觉质量、调色板色值与锚点 anchor 坐标是否画偏（只核对了 manifest 字段值、文件存在性、项数、字节数与哈希）。
- 未复核 F2–F5 的敌人、层主（熔核巨像、终 Boss 6500 HP）与 F5 补给房的专项数值平衡（flow 与 content-f1 本版范围聚焦 F1）。
- 未执行性能基准（移动端帧率、32×32 弹体同屏耗时）与真实触屏多点触控手势延迟测试（属 #15 实机范畴）。
- 未逐条核对 `docs/art/` 下美术规范文档正文（#3 规格 384×216 冲突已由 lead 另行裁定不跟随；本报告只用 manifest.json 的 display_scale 与 art-requests-f1 字段作旁证）。

## 6. 只读校验脚本实跑与幂等验证

运行命令（仓库根目录 `C:\Users\29221\works`）：

```
python -B docs/design/tools/verify_spec_consistency.py
```

脚本说明：只读校验器，AST 自检确认无任何写文件/建目录/删除/子进程调用；硬锁 `docs/design` 下全部 21 个既有文件 SHA256 不变、目录下仅多出本卡两个交付文件且无 `__pycache__`；解析本报告机器可读 JSON 块，校验全部引文的逐字原文切片、JSON 字段路径可解析、Markdown 标题与整行存在、`locator` 无行号、缺席断言全部成立、7 个维度全覆盖、5 个点名键有专节与关联、严重度三档合法、第三类全部标明不裁定、未覆盖/推断/待确认三类各 ≥2 项。

连续运行三次（第一次用于回填下方真实 stdout，随后再连跑两次核对幂等），三次退出码均为 0，三次标准输出逐字一致。实跑 stdout 原文如下：

```
[1] read-only self AST audit OK (no write/mkdir/remove/subprocess calls)
[2] baseline unchanged for 21 pre-existing docs/design files; only the 2 deliverables added; no __pycache__
[info] game/ and assets/ scope verified by writeScopes ownership per team rule ref-scope-gate-concurrent-writes (concurrent #10/#16 writes in those trees belong to their owners)
[3] report sections and 5 named-key special sections present (radiusMult, display_scale, shopItems, chestReward, swordWaveSpeedPx)
[4] cross-check matrix covers all 7 required dimensions (rows=24), 8 core spec files listed
[5] 15 difference entries checked (6 conflicts, 3 outdated-downstream, 6 undefined-blanks)
[6] verbatim quote span & locator checks passed: 53 quotes; absence assertions passed: 28; severity/locator-line-number rules OK
[7] ruling boundary OK: category1/2 specify preferred source/change/downstream cards; category3 all marked undefined-and-not-ruled (C3=6)
[8] limitations recorded: inferences=3, runtimeOrProgramConfirm=4, uncovered=4
GATE_SPEC_READONLY_SCRIPT=PASS
GATE_SPEC_BASELINE_UNCHANGED=PASS
GATE_SPEC_QUOTES_VERBATIM=PASS
GATE_SPEC_COVERAGE_7_DIMS=PASS
GATE_SPEC_DIFF_FORMAT_SEVERITY=PASS
GATE_SPEC_RULING_BOUNDARY_C3=PASS
GATE_SPEC_LIMITATIONS_STATED=PASS
OVERALL=PASS
```

## 7. 机器可读核对数据（供校验脚本与后续卡片解析）

```json
{
  "schemaVersion": "spec-consistency-review/v1",
  "taskId": "tsk_01MARX80YFPT7N77CG1ARH",
  "coreFiles": [
    "docs/design/core-loop-and-numbers.md",
    "docs/design/tuning-v0.1.json",
    "docs/design/tuning-v0.1-addendum.json",
    "docs/design/tuning-v0.1-addendum-2.json",
    "docs/design/content-f1.json",
    "docs/design/content-f1.md",
    "docs/design/flow-ui-f1.json",
    "docs/design/flow-ui-f1.md"
  ],
  "coreFileHashes": [
    {
      "file": "docs/design/core-loop-and-numbers.md",
      "bytes": 83598,
      "sha256": "85e6b6c6061524767e70acb61ef21d9591faba36db1d4f642b3826faabbd402e"
    },
    {
      "file": "docs/design/tuning-v0.1.json",
      "bytes": 19186,
      "sha256": "9afa735b385ab7affe2db6d19697b4fa1c681c465d349ed8457603edf339229d"
    },
    {
      "file": "docs/design/tuning-v0.1-addendum.json",
      "bytes": 20419,
      "sha256": "afe1537a4ebf8ae5142ac8a2731ab93f3f97de698030c28f1648541a1583ede3"
    },
    {
      "file": "docs/design/tuning-v0.1-addendum-2.json",
      "bytes": 13809,
      "sha256": "6b76dd1a0d591d93984051fcf6add8adde71d96d4f8bd10c92f3c15bb1571eec"
    },
    {
      "file": "docs/design/content-f1.json",
      "bytes": 49864,
      "sha256": "9cb3152d50a9091516fb4d64ee23984f8307ac5f21538b54dd5924d1753d01ec"
    },
    {
      "file": "docs/design/content-f1.md",
      "bytes": 42615,
      "sha256": "09effcf4251b033dca489dca07aadbc0563da7c9ea8083c5029d49c75a19cf51"
    },
    {
      "file": "docs/design/flow-ui-f1.json",
      "bytes": 40803,
      "sha256": "a4149722cb3bcecabffffab2a4c05ca612b68f556e37b0032058990d06426daa"
    },
    {
      "file": "docs/design/flow-ui-f1.md",
      "bytes": 45747,
      "sha256": "0c00b09ea2b0a4e977c44edda596c77446a4b41d58a8702d8911a1c42520d37f"
    }
  ],
  "matrix": [
    {
      "id": "M-01",
      "dimension": "数值",
      "items": "逻辑画布 320×180、HUD 高 20、房间区 320×160、20×10 格、tile 16×16、内空 18×8",
      "method": "python -B 比对 core 第 2 节、content gridSpec、flow gridSpec 数值",
      "conclusion": "一致：三处均为 320×180 / 16×16 / HUD 20 px / 20×10 格（无其它画布口径混入）"
    },
    {
      "id": "M-02",
      "dimension": "数值",
      "items": "玩家基础生命 100、速度 105 px/s、碰撞半径 5 px、冲刺冷却 1.1 s、最短冷却 0.66 s、无敌帧 0.2 s、1 段充能",
      "method": "读取 tuning.player 各字段 value 并与 core 第 6.1 节玩家表逐项比对",
      "conclusion": "一致：100/105/5/1.1/0.66/0.2/1 全部相同"
    },
    {
      "id": "M-03",
      "dimension": "数值",
      "items": "swordWaveSpeedPx 剑气飞行速度（设计 330 px/s vs 程序常量 360）",
      "method": "读 add2 addendum2Entries[0]、tuning-playtest-criteria 提示句、正则读 game/src/game/tuning.ts",
      "conclusion": "下游程序常量过期：设计增补已定 330，程序仍 360，content-f1 按冻结约定不含该键（见 C-01）"
    },
    {
      "id": "M-04",
      "dimension": "数值",
      "items": "三选一放弃奖励 +10 金币（flow 独有）",
      "method": "读 flow blessingDraft.decline.rewardGold，检索 core/tuning 的 decline 与 rewardGold",
      "conclusion": "不一致：flow 有 10 金建议奖励，core/tuning 无此规则（见 D-01）"
    },
    {
      "id": "M-05",
      "dimension": "数值",
      "items": "祭坛三条线 maxRank=3 与 rankCosts（20/40/60、25/50/75、20/40/60）与每级加成",
      "method": "比对 core 第 5.2 节、tuning deathAndRestart.metaUpgrades 与 flow 字段",
      "conclusion": "core 与 tuning 数值完全一致；flow 完全缺 rankCosts/maxRank 字段（归留白 S-01）"
    },
    {
      "id": "M-06",
      "dimension": "数值",
      "items": "商店三商品 25/40/50 金币、宝箱 rare 三选一、interactRadius 32 px",
      "method": "比对 core 3.1 行、content templates[13].shopItems 与 templates[12].chestReward、flow worldObjects.chest",
      "conclusion": "core、content、flow（宝箱部分）数值一致；商店 UI 在 flow 缺失（见 D-05），tuning 未收录（见 S-05）"
    },
    {
      "id": "M-07",
      "dimension": "数值",
      "items": "弹体碰撞半径（玩家箭 3 px、Boss fan/ring 弹半径）",
      "method": "读 add1 params 中 projectileRadiusPx（amount 3，relationText 只给骸骨箭）与 content bossF1.phase1Loop",
      "conclusion": "部分留白：add1 只定义箭半径 3 px，Boss fan/ring 无统一机读弹半径字段（见 S-02）"
    },
    {
      "id": "M-08",
      "dimension": "数值",
      "items": "精英碰撞半径系数 radiusMult=1.25 与素材 display_scale=1.25（4 项）",
      "method": "比对 tuning/content eliteVariant.radiusMult、visualRule 与 manifest display_scale 统计",
      "conclusion": "数值同为 1.25 但缩放职责留白：若同时作用会叠乘成 1.5625 倍视觉（见 S-06）"
    },
    {
      "id": "M-09",
      "dimension": "键名",
      "items": "manifest.json 的 SHA256 登记键（5 份规格文件 5 处）",
      "method": "计算当前 manifest 实测 SHA256，与 flow.sources.sha256、add1.baselineHashes 及 3 处 md/json 记录比对",
      "conclusion": "规格内登记过期：core/tuning/content 4 个 sha 仍匹配，唯独 manifest 5 处均为旧哈希 00e66d9e…（见 C-02）"
    },
    {
      "id": "M-10",
      "dimension": "键名",
      "items": "content 波次生成列表字段名 `spawns`（含 enemyId/isElite/count/positions）",
      "method": "python -B 遍历 content templates[].waves[].spawns 并与 tuning.enemies 的 id 集合核对",
      "conclusion": "键名一致合法：所有 spawns.enemyId 均属于 tuning.enemies，F1 波次只用 slime/bat/skeleton_archer"
    },
    {
      "id": "M-11",
      "dimension": "键名",
      "items": "祝福字段（tags、exclusiveGroup、reqWeaponType、baseWeight、maxStar、effects[].op）",
      "method": "比对 content.blessings 21 张与 tuning.blessings 的 ID 顺序、稀有度（12/8/1）与标签/互斥组",
      "conclusion": "一致：21 张 ID 顺序完全一致，互斥组仅 element_core，稀有度配额 12 common / 8 rare / 1 fallback 一致"
    },
    {
      "id": "M-12",
      "dimension": "状态机状态名",
      "items": "主状态 states 6 个与 overlays 3 个（blessing_draft、pause、pause_settings）",
      "method": "读取 flow.flow.stateMachine.states/overlays，并对照 core 第 4、5、8 节流程描述与 overlay 触发条件",
      "conclusion": "主状态基本一致（core 未用英文枚举名但语义对应），但 overlays 内部存在 open_settings 未登记问题（见 D-04）"
    },
    {
      "id": "M-13",
      "dimension": "状态机状态名",
      "items": "title `open_settings` / death 与 title `open_altar` 动作名与返回落点",
      "method": "检索 flow 所有按钮 action 字段并与 stateMachine 状态/overlay 字面量求差集",
      "conclusion": "不一致/留白：open_settings 不在 states/overlays 中（D-04）；open_altar 无对应 altar 状态（S-01，按 lead 裁定留白）"
    },
    {
      "id": "M-14",
      "dimension": "状态机状态名",
      "items": "暂停中途结束本局的分支（pause_restart_btn vs pause_title_btn 与 causeAbandoned）",
      "method": "比对 flow.pause.buttons 两个结束本局按钮的 action 与 flow.death.causeAbandoned 文本",
      "conclusion": "同一 flow 内部口径冲突且与 core 印记规则不一致：一个按 abandoned 结算、一个不结算直接丢（见 D-02）"
    },
    {
      "id": "M-15",
      "dimension": "界面元素与rect",
      "items": "祝福三选一卡片 rect [30,32,80,104]/[120,32,80,104]/[210,32,80,104] 与 core 比例 0.22/0.50/0.78W、0.25W×0.58H",
      "method": "计算卡片中心比例（70/320=0.21875，160/320=0.5，250/320=0.78125）与高比（104/180≈0.578）",
      "conclusion": "一致：整数像素 rect 与 core 比例四舍五入吻合；但 flow 比 core 多一个放弃按钮（D-01）"
    },
    {
      "id": "M-16",
      "dimension": "界面元素与rect",
      "items": "pauseSettings 6 个元素与设置项（音乐/音效/震动/辅助瞄准）",
      "method": "列出 pauseSettings.elements 的 id/rect/label 并对照 core 5.2 与 7.1 设置描述",
      "conclusion": "设置项粒度不一致（音量百分比 vs 开关、辅助瞄准 1 个 vs 2 个），重置存档按钮留白（见 D-03、S-03）"
    },
    {
      "id": "M-17",
      "dimension": "界面元素与rect",
      "items": "Boss 血条 bossHud 与 HUD 暂停图标 rect [300,4,12,12]、热区 [294,0,24,20] 及触屏 btn_pause",
      "method": "核对 flow.ui.screens.hud、bossHud 与 touchLayout.controls 中 btn_pause 的中心比例 0.95W/0.07H",
      "conclusion": "逻辑坐标内一致：触控暂停中心 (0.95W,0.07H) 对应右上角，热区 ≥44 px 声明满足；Boss 血条在顶部 HUD 下方（y=30–38）不与 HUD（0–20）重叠"
    },
    {
      "id": "M-18",
      "dimension": "界面元素与rect",
      "items": "Boss 绘制素材（asset null 色块 vs manifest 中 abyss_warden idle 素材）与交互圆钮 asset null",
      "method": "核对 flow.worldObjects.boss、touchLayout btn_interact 与磁盘/art-requests 中 Boss idle 文件",
      "conclusion": "Boss idle 素材已入库但 flow 写「无素材」属口径过期（C-03）；交互钮无像素素材属留白（S-04）"
    },
    {
      "id": "M-19",
      "dimension": "公式引用",
      "items": "灼烧公式 baseBurn 与 burnDps（灼烧星数或烈焰核心 6 基础、核心翻倍）",
      "method": "提取 core 灼烧公式行与 tuning.formulas.burnRule 文本，比对 baseBurn 条件分支与持续 3 s 不叠 DPS 规则",
      "conclusion": "语义一致：core 分段式与 tuning `burnRule` 数学等价（burnStar>0 取 4*star，否则 pyroCore 取 6，有核心再 ×2）"
    },
    {
      "id": "M-20",
      "dimension": "公式引用",
      "items": "升级经验 xpToNext(level)=30+18*(level-1)、Lv10 封顶与首普通房 30 XP 保底升 Lv2",
      "method": "重算 tuning 公式参数，并统计 content 6 个普通模板两波 waveXp 总和",
      "conclusion": "一致：首房两波 XP 实测在 34–37 之间，全部 ≥30 保底，与 core 首分钟升 Lv2 目标吻合"
    },
    {
      "id": "M-21",
      "dimension": "奖励与祭坛参数",
      "items": "精英房奖励（必掉 1 血珠回 10 HP、额外 15 金、1 次 rare 三选一）与 Boss 奖励（25 金、20 HP、rare 三选一）",
      "method": "比对 core 3.1/3.4、content eliteVariant/bossF1.bossDeathReward 与 flow.flow.boss.bossDeathReward",
      "conclusion": "奖励数值一致：gold 25、healHp 20、drafts 1、draftPool rare、activatePortal true；flow 额外写明 portalActivationDelaySec 1.0 与 core 1.0 s 激活一致"
    },
    {
      "id": "M-22",
      "dimension": "奖励与祭坛参数",
      "items": "深渊印记公式（层×5 + 精英×3 + 层主×10 + 通关×20）与保留/清零项",
      "method": "比对 core 5.2 与 flow.flow.death / flow.flow.restart.steps",
      "conclusion": "公式与重开保留项一致（重开回 weapon_select 且保留 metaRanks 一致）；但中途「返回标题」分支冲突（见 D-02）"
    },
    {
      "id": "M-23",
      "dimension": "敌人字段",
      "items": "F1 敌人字段（hp、radiusPx、moveSpeedPx、cost、xp、unlockFloor）与层缩放公式",
      "method": "提取 tuning.enemies 中 unlockFloor==1 的字段与 content 波次 enemyId、core 6.4 表核对",
      "conclusion": "字段与数值一致：slime 30HP/cost1/xp4、bat 16HP/cost0.8/xp3、skeleton_archer 24HP/cost1.5/xp5 与 core 相符"
    },
    {
      "id": "M-24",
      "dimension": "敌人字段",
      "items": "精英基础怪来源（core 池随机 vs content 固定模板 slime / skeleton_archer）",
      "method": "比对 core 3.4 精英组成句与 content elite_01、elite_02 中 isElite=true 的 enemyId 与 roomTypePlanF1.elite",
      "conclusion": "规则不一致：F1 池含 bat，但 content 两个精英模板固定为 slime 与 skeleton_archer（见 D-06）"
    }
  ],
  "namedKeyConclusions": [
    {
      "key": "radiusMult",
      "status": "数值一致，但绘制缩放职责留白（见 S-06）",
      "conclusion": "tuning 与 content 的 eliteVariant.radiusMult 均为 1.25，半径公式 baseRadiusPx*radiusMult 与 hpMult 3.0、damageMult 1.3、xp 25、bonusGold 15 一致；但 content.visualRule 要求精灵绘制也放大 radiusMult 倍，而 manifest 中 slime_elite 与 skeleton_archer_elite 的 4 张贴图已声明 display_scale=1.25，规格未说明是否叠乘，存在放大 1.5625 倍风险。"
    },
    {
      "key": "display_scale",
      "status": "核心规格留白（0 次定义），素材清单内可选字段",
      "conclusion": "display_scale 在八份核心规格文件中出现 0 次，只存在于 assets/pixel/manifest.json：70 项素材中 38 项声明（分布 1:13、1.25:4、2:21），32 项未声明。规格未定义缺省值、读取主体及与 eliteVariant.radiusMult 的关系（见 S-06）。"
    },
    {
      "key": "shopItems",
      "status": "content 机读数据完整且与 core 数值一致；flow 与 tuning 侧不全",
      "conclusion": "content-f1.json templates[13]（shop_01）的 shopItems 完整列出 slotTile [6,2]/[10,2]/[14,2]、itemId shop_heal/shop_weapon/shop_charm、price 25/40/50；tuning-v0.1.json 的 lootAndShop.shopItems 与 core 3.1 价格同为 25/40/50（三处价格一致）。留白点：tuning 用键 id 含 perShopLimit，content 用键 itemId 含 slotTile，未定义唯一扣费源（S-05）；flow 侧无商店货架 worldObjects 与商店 UI 面板（D-05）。"
    },
    {
      "key": "chestReward",
      "status": "一致（content 与 flow 引用吻合，与 core 规则一致）",
      "conclusion": "content-f1.json templates[12]（chest_01）的 chestReward 为 chestTile [9,4]、draftsOnOpen 1、draftPool rare、openInteractionRadiusPx 32；flow.worldObjects.chest 的 tile 同为 [9,4]、tileSource 指向 content-f1 chest_01.chestReward.chestTile、interactRadiusPx 同为 32，与 core 宝箱房稀有池三选一并置为已开（不消失）的描述一致。"
    },
    {
      "key": "swordWaveSpeedPx",
      "status": "设计增补已定 330；程序常量仍为 360（第二类，见 C-01）",
      "conclusion": "tuning-v0.1-addendum-2.json addendum2Entries[0] 给出设计定值 330 px/s（range 110 / speed 330 = 0.3333 s 存活）；content-f1.json 与 tuning-v0.1.json 中均无该键（冻结只增不改约定，非矛盾）；当前 game/src/game/tuning.ts 实测仍为 360，tuning-playtest-criteria-v1.md 与 #12 卡面提示属于旧口径，需 #12 程序接入收口。"
    }
  ],
  "manifestHashRegistry5": [
    {
      "index": 1,
      "file": "docs/design/flow-ui-f1.json",
      "locator": "sources.sha256",
      "fieldDesc": "sources.sha256 下键 \"assets/pixel/manifest.json\"",
      "oldSha256": "00e66d9e186adbdb6fb35cc199ff3f1c610631889f4085b455d3b1b0544ef353",
      "actualSha256": "53168cd48b2da3a91bc4493e1b37714b5d90711432cf4fc46e0514bd3ecb12a0",
      "mismatch": true
    },
    {
      "index": 2,
      "file": "docs/design/tuning-v0.1-addendum.json",
      "locator": "baselineHashes",
      "fieldDesc": "baselineHashes 下键 \"assets/pixel/manifest.json\"",
      "oldSha256": "00e66d9e186adbdb6fb35cc199ff3f1c610631889f4085b455d3b1b0544ef353",
      "actualSha256": "53168cd48b2da3a91bc4493e1b37714b5d90711432cf4fc46e0514bd3ecb12a0",
      "mismatch": true
    },
    {
      "index": 3,
      "file": "docs/design/tuning-v0.1-addendum.md",
      "locator": "## 8. 同源来源与基线哈希",
      "fieldDesc": "基线哈希表中含旧哈希的行",
      "oldSha256": "00e66d9e186adbdb6fb35cc199ff3f1c610631889f4085b455d3b1b0544ef353",
      "actualSha256": "53168cd48b2da3a91bc4493e1b37714b5d90711432cf4fc46e0514bd3ecb12a0",
      "mismatch": true
    },
    {
      "index": 4,
      "file": "docs/design/art-requests-f1.json",
      "locator": "sources[3]",
      "fieldDesc": "sources 数组中 manifest 条目对象（含 sha256 字段）",
      "oldSha256": "00e66d9e186adbdb6fb35cc199ff3f1c610631889f4085b455d3b1b0544ef353",
      "actualSha256": "53168cd48b2da3a91bc4493e1b37714b5d90711432cf4fc46e0514bd3ecb12a0",
      "mismatch": true
    },
    {
      "index": 5,
      "file": "docs/design/art-requests-f1.md",
      "locator": "## 7. 同源来源与只读基线",
      "fieldDesc": "基线哈希表中含旧哈希与 37 条素材的行",
      "oldSha256": "00e66d9e186adbdb6fb35cc199ff3f1c610631889f4085b455d3b1b0544ef353",
      "actualSha256": "53168cd48b2da3a91bc4493e1b37714b5d90711432cf4fc46e0514bd3ecb12a0",
      "mismatch": true
    }
  ],
  "entries": [
    {
      "id": "D-01",
      "category": "规格之间确实矛盾",
      "severity": "一般",
      "title": "三选一「放弃换 10 金币」与 X 快捷键只出现在 flow，core 与 tuning 均无此规则与参数",
      "dimension": "键名",
      "relatedDimensions": [
        "数值",
        "公式引用"
      ],
      "blocks12or15": "需先裁定",
      "blocks12or15Reason": "织码若按 flow 实现 `draft_decline_btn` 与 X 键，QA 对照 core 操作表与 tuning 参数表会判多出未定义玩法（并凭空多发 10 金影响商店经济）；反之若程序不实现，又会违反 flow 界面元素与 hotkey。",
      "left": {
        "file": "docs/design/core-loop-and-numbers.md",
        "locator": "### 7.1 双端动作映射对照表（两端都能独立完成全部操作，无缺一端功能）",
        "quote": "| **三选一刷新（1 次免费）** | 按 **`R`** 或鼠标点击卡片下方「刷新 (1/1)」按钮 | 按 **`R`** | 点击 3 张卡正下方居中的 **「刷新」按钮**（按钮文字显示「刷新 1/1」，用掉后变为灰色「已刷新」） | 共用同一套 `reroll()` 重抽逻辑与次数限制 |"
      },
      "right": {
        "file": "docs/design/flow-ui-f1.json",
        "locator": "blessingDraft.decline",
        "quote": "{\n      \"allowed\": true,\n      \"hotkey\": \"X\",\n      \"buttonId\": \"draft_decline_btn\",\n      \"label\": \"放弃 (+10金)\",\n      \"rule\": \"放弃本次祝福：不获得卡牌，立即获得 10 金币，pendingDrafts 出队并继续（下一条或恢复游戏）；不返还刷新次数；不可撤销\",\n      \"rewardGold\": 10,\n      \"rewardGoldIsSuggested\": true\n    }"
      },
      "extraRefs": [
        {
          "file": "docs/design/core-loop-and-numbers.md",
          "locator": "### 7.1 双端动作映射对照表（两端都能独立完成全部操作，无缺一端功能）",
          "quote": "| **祝福三选一选卡** | 按 **`1` / `2` / `3`** 直选第 1/2/3 张卡，或鼠标单击对应卡片（防误触延迟 0.25 s 后生效） | 按 **`1` / `2` / `3`** | 手指**轻点对应卡片**即选中（卡片本身印完整效果数值，无需悬停 tooltip；防误触延迟 0.25 s 同样生效） | 3 张卡按相同种子顺序排列，两端选择结果一致 |"
        },
        {
          "file": "docs/design/flow-ui-f1.json",
          "locator": "ui.screens.blessingDraft.elements[5]",
          "quote": "{ \"id\": \"draft_decline_btn\", \"kind\": \"button\", \"rect\": [172, 142, 72, 20], \"label\": \"放弃 (+10金)\", \"hotkey\": \"X\", \"enabledWhen\": \"elapsedSinceOpen >= 0.25 s\" }"
        }
      ],
      "absentChecks": [
        {
          "file": "docs/design/core-loop-and-numbers.md",
          "needle": "decline",
          "meaning": "core 全文未定义任何 decline/放弃换金规则"
        },
        {
          "file": "docs/design/tuning-v0.1.json",
          "needle": "decline",
          "meaning": "tuning 无 decline 或放弃奖励配置字段"
        },
        {
          "file": "docs/design/tuning-v0.1.json",
          "needle": "rewardGold",
          "meaning": "tuning 无 rewardGold 字段"
        }
      ],
      "absentInQuote": [
        {
          "refKey": "left",
          "needle": "放弃",
          "meaning": "core 三选一刷新规则引文中不存在「放弃」选项"
        }
      ],
      "reproduce": "python -B -c 读取 flow-ui-f1.json[\"blessingDraft\"][\"decline\"] 与 [\"ui\"][\"screens\"][\"blessingDraft\"][\"elements\"] 中 id=\"draft_decline_btn\" 项；再对 core-loop-and-numbers.md 和 tuning-v0.1.json 全文检索子串 \"decline\" 与 \"放弃 (+10金)\"，计数均为 0。",
      "suggestion": {
        "preferred": "以 core-loop-and-numbers.md（已验收玩法规则母本）与 tuning-v0.1.json（参数母本）为准",
        "change": "建议主理人二选一裁定：方案A（推荐，保持首版精简）在 docs/design/flow-ui-f1.json 的 `blessingDraft.decline` 字段改为 `{\"allowed\": false}` 或删除该字段，并同步从 `ui.screens.blessingDraft.elements` 移除 `draft_decline_btn`（同步改 flow-ui-f1.md 对应表）；方案B若保留放弃玩法，则需在 docs/design/core-loop-and-numbers.md 第 4.5 节操作表与 tuning-v0.1.json 增补参数 `blessingDraftDeclineRewardGold` 后两端再同步。",
        "downstreamImpact": "影响织码 #12 的三选一输入处理（`blessingDraft.decline`、`X` 快捷键与 `rewardGold` 入账）与试炼 #15 对三选一界面元素数（7 个还是 6 个）、按钮文案和金币收支的验收。",
        "verdict": "建议裁定保留或移除；移除对首版收口成本最低"
      },
      "downstreamImpactSummary": "#12 三选一按键/按钮与金币入账分支；#15 界面元素数量与文案核对；任务 #20 不改文件仅建议。",
      "narrativeNote": "",
      "measuredNow": {
        "flowRewardGold": 10,
        "coreDeclineCount": 0
      }
    },
    {
      "id": "D-02",
      "category": "规格之间确实矛盾",
      "severity": "一般",
      "title": "暂停面板「返回标题」在 flow 中直接丢弃不结算印记，与同一 flow 的主动放弃结算口径及 core 印记公式冲突",
      "dimension": "数值",
      "relatedDimensions": [
        "状态机状态名",
        "公式引用"
      ],
      "blocks12or15": "需先裁定",
      "blocks12or15Reason": "两个暂停按钮（「重新开始本局」与「返回标题」）都可能中途结束本局，一个给印记一个不给，直接决定玩家可刷/可损失的永久货币与 #15 结算断言。",
      "left": {
        "file": "docs/design/core-loop-and-numbers.md",
        "locator": "### 5.2 保留项与不保留项（严格清单）",
        "quote": "| 永久货币「深渊印记」 | 死亡或通关结算时按公式一次性发放并累加，**不清零、不消耗额外手续费**：<br>`获得印记 = 到达层数 * 5 + 本局击杀精英数 * 3 + 本局击败层主数 * 10 + (通关 ? 20 : 0)`（所有项 `T`）。<br>例：死在 F3、途中杀了 2 只精英、1 个 F2 层主：`3*5 + 2*3 + 1*10 = 31` 印记。正常首局死在 F1–F2 可得约 **10–25 印记**，足够第一次买 1 级祭坛。 | `shards`（整数） |"
      },
      "right": {
        "file": "docs/design/flow-ui-f1.json",
        "locator": "flow.pause.buttons[3]",
        "quote": "{ \"id\": \"pause_title_btn\", \"label\": \"返回标题\", \"action\": \"返回 title（当前局不结算印记，直接丢弃）\" }"
      },
      "extraRefs": [
        {
          "file": "docs/design/flow-ui-f1.json",
          "locator": "flow.pause.buttons[1]",
          "quote": "{ \"id\": \"pause_restart_btn\", \"label\": \"重新开始本局\", \"action\": \"按主动放弃处理：进入 death 结算（cause='abandoned'，按印记公式结算，无通关 +20）\" }"
        },
        {
          "file": "docs/design/flow-ui-f1.json",
          "locator": "flow.death.causeAbandoned",
          "quote": "\"暂停面板「重新开始本局」→ 直接进入 state = death，cause = 'abandoned'，按同一印记公式结算（victory=false，无通关 +20）\""
        },
        {
          "file": "docs/design/core-loop-and-numbers.md",
          "locator": "### 7.1 双端动作映射对照表（两端都能独立完成全部操作，无缺一端功能）",
          "quote": "| **暂停 / 继续与设置** | **`Esc`** 或 **`P`**：弹出暂停面板（继续游戏、重开本局回死亡流程、音量/震动/辅助瞄准开关） | **`Esc`** 或 **`P`** | 点击屏幕**右上角「Ⅱ」暂停图标**（触控热区 ≥ 44×44 dp，位于 HUD 安全区内）：弹出同一套暂停面板 | 暂停时两端均 `worldPaused = true`（或暂停界面直接冻结主循环更新） |"
        }
      ],
      "absentChecks": [],
      "absentInQuote": [
        {
          "refKey": "right",
          "needle": "按同一印记公式结算",
          "meaning": "flow 的「返回标题」按钮 action 不含按印记公式结算"
        }
      ],
      "reproduce": "python -B 读取 flow-ui-f1.json 的 flow.pause.buttons 数组，对比索引 1（pause_restart_btn）与索引 3（pause_title_btn）的 action 字段字符串，并用 core-loop-and-numbers.md 第 5.2 节印记公式行核对。",
      "suggestion": {
        "preferred": "以「主动放弃也应按印记公式结算」口径为准（与 flow 自身 causeAbandoned 及 pause_restart_btn 保持一致）",
        "change": "建议修改 docs/design/flow-ui-f1.json 中 `flow.pause.buttons[3]`（`id == \"pause_title_btn\"`）的 `action` 字段为 `\"按主动放弃处理：进入 death 结算（cause='abandoned'，按印记公式结算，无通关 +20），随后从 death 返回 title\"`（或在 flow.death 增加从 title 直达但同样先执行印记结算的明确分支），同步修改 flow-ui-f1.md；若坚持「返回标题=逃离深渊无印记」，则需在 core 第 5.1/5.2 节显式增加该例外规则，不能两份并存。",
        "downstreamImpact": "影响织码 #12 暂停菜单返回标题按钮的状态迁移与 `metaUpgrades`/印记入账时机（避免重开/返回刷印记或误吞玩家印记），以及试炼 #15 对暂停流程、死亡原因 `cause` 和 `shards` 数值的测试断言。",
        "verdict": "建议统一为「主动放弃均走 abandoned 结算再返回 title」，防刷防丢"
      },
      "downstreamImpactSummary": "#12 暂停返回标题的状态机分支与印记发放；#15 对 `shards` 增量与 `cause='abandoned'` 的断言。",
      "narrativeNote": "",
      "measuredNow": {
        "pauseButtonsCount": 4,
        "coreShardFormulaPresent": true
      }
    },
    {
      "id": "D-03",
      "category": "规格之间确实矛盾",
      "severity": "一般",
      "title": "设置面板音乐/音效用 0–100% 音量还是开/关、辅助瞄准是 1 个开关还是手机与纯键盘 2 个独立开关，core 与 flow 不一致",
      "dimension": "界面元素与rect",
      "relatedDimensions": [
        "数值",
        "键名"
      ],
      "blocks12or15": "需先裁定",
      "blocks12or15Reason": "设置项数量与数据结构（布尔 vs 0–100 整数、1 个辅助瞄准布尔 vs 2 个独立布尔）直接决定 `localStorage` 存档 `settings` 结构与界面按钮列表；#12 若按 flow 实现则无法通过 #15 对照 core 的设置项断言。",
      "left": {
        "file": "docs/design/core-loop-and-numbers.md",
        "locator": "### 5.2 保留项与不保留项（严格清单）",
        "quote": "| 玩家设置项 | 音乐/音效音量（0–100%）、屏幕震动开关（默认开）、手机自动瞄准辅助开关（默认开）、纯键盘攻击辅助瞄准开关（默认开）。改完立即写入 `localStorage`，重开与重启浏览器都保留。 | `settings: {...}` |"
      },
      "right": {
        "file": "docs/design/flow-ui-f1.json",
        "locator": "flow.pause.settings",
        "quote": "[\"音乐：开/关\", \"音效：开/关\", \"屏幕震动：开/关\", \"辅助瞄准：开/关\"]"
      },
      "extraRefs": [
        {
          "file": "docs/design/flow-ui-f1.json",
          "locator": "ui.screens.pauseSettings.elements",
          "quote": "[\n          { \"id\": \"settings_title\", \"kind\": \"text\", \"rect\": [136, 34, 48, 8], \"text\": \"设置\", \"font\": \"8px pixel\", \"align\": \"center\" },\n          { \"id\": \"settings_music_btn\", \"kind\": \"button\", \"rect\": [100, 50, 120, 16], \"label\": \"音乐：{开|关}\" },\n          { \"id\": \"settings_sfx_btn\", \"kind\": \"button\", \"rect\": [100, 70, 120, 16], \"label\": \"音效：{开|关}\" },\n          { \"id\": \"settings_shake_btn\", \"kind\": \"button\", \"rect\": [100, 90, 120, 16], \"label\": \"屏幕震动：{开|关}\" },\n          { \"id\": \"settings_aim_btn\", \"kind\": \"button\", \"rect\": [100, 110, 120, 16], \"label\": \"辅助瞄准：{开|关}\" },\n          { \"id\": \"settings_back_btn\", \"kind\": \"button\", \"rect\": [100, 132, 120, 16], \"label\": \"返回暂停\" }\n        ]"
        }
      ],
      "absentChecks": [],
      "absentInQuote": [
        {
          "refKey": "right",
          "needle": "0–100%",
          "meaning": "flow 的暂停设置项列表不含音量 0–100% 百分比概念"
        },
        {
          "refKey": "right",
          "needle": "纯键盘",
          "meaning": "flow 设置项未区分手机自动瞄准与纯键盘攻击辅助瞄准"
        }
      ],
      "reproduce": "python -B 读取 flow-ui-f1.json[\"flow\"][\"pause\"][\"settings\"] 与 [\"ui\"][\"screens\"][\"pauseSettings\"][\"elements\"]（共 6 个元素，其中按钮 5 个）；对照 core-loop-and-numbers.md 中「音乐/音效音量（0–100%）…纯键盘攻击辅助瞄准开关」那一行。",
      "suggestion": {
        "preferred": "界面布局与按钮清单以 flow-ui-f1.json 为准（设置项仅 4 行开关，适合 320×180 面板），但默认值与纯键盘开关语义需与 core 对齐",
        "change": "建议修改 docs/design/core-loop-and-numbers.md 第 5.2 节 `玩家设置项` 行的文字为 `音乐音效分别开关、屏幕震动开关（默认开）、辅助瞄准开关（默认开；兼容手机自动瞄准与纯键盘攻击辅助瞄准）`，将「音量 0–100%」降级为后续可选增强；反之若要保 0–100% 音量，则需修改 flow-ui-f1.json 的 `flow.pause.settings` 与 `ui.screens.pauseSettings.elements` 增加音量滑条控件及 rect（涉及 320×180 面板重排）。",
        "downstreamImpact": "影响织码 #12 的 `settings` 存档字段（布尔与数值 schema）、`flow.pause.settings` 渲染以及试炼 #15 对设置开关数量、默认值、重开保留的检查。",
        "verdict": "建议首版以 flow 的 4 个布尔开关收敛，core 同步修订描述，避免为重做面板重排 rect"
      },
      "downstreamImpactSummary": "#12 `settings` 对象字段结构（布尔/整数）与 5 个设置按钮事件；#15 设置项默认开关与持久化核对。",
      "narrativeNote": "",
      "measuredNow": {
        "flowPauseSettingsLabels": [
          "音乐：开/关",
          "音效：开/关",
          "屏幕震动：开/关",
          "辅助瞄准：开/关"
        ],
        "pauseSettingsElementCount": 6
      }
    },
    {
      "id": "D-04",
      "category": "规格之间确实矛盾",
      "severity": "一般",
      "title": "标题界面「设置」按钮动作写 open_settings，但 flow 状态机与覆盖层枚举只有 pause_settings，返回目标写成「返回暂停」",
      "dimension": "状态机状态名",
      "relatedDimensions": [
        "界面元素与rect"
      ],
      "blocks12or15": "需先裁定",
      "blocks12or15Reason": "`open_settings` 不是状态机 `states` 或 `overlays` 中任何合法字面量，程序若按 action 字符串分发会出现未处理事件；若映射到 `pause_settings`，玩家在标题界面点「返回暂停」会跳去一个不存在的暂停面板。",
      "left": {
        "file": "docs/design/flow-ui-f1.json",
        "locator": "flow.title.buttons[2]",
        "quote": "{ \"id\": \"title_settings_btn\", \"label\": \"设置\", \"action\": \"open_settings\", \"pcKey\": \"S\" }"
      },
      "right": {
        "file": "docs/design/flow-ui-f1.json",
        "locator": "flow.stateMachine.overlays",
        "quote": "[\"blessing_draft\", \"pause\", \"pause_settings\"]"
      },
      "extraRefs": [
        {
          "file": "docs/design/flow-ui-f1.json",
          "locator": "flow.stateMachine.states",
          "quote": "[\"title\", \"weapon_select\", \"playing\", \"dying\", \"death\", \"victory\"]"
        },
        {
          "file": "docs/design/flow-ui-f1.json",
          "locator": "ui.screens.pauseSettings.elements[5]",
          "quote": "{ \"id\": \"settings_back_btn\", \"kind\": \"button\", \"rect\": [100, 132, 120, 16], \"label\": \"返回暂停\" }"
        }
      ],
      "absentChecks": [],
      "absentInQuote": [
        {
          "refKey": "right",
          "needle": "open_settings",
          "meaning": "overlays 枚举中不存在 open_settings"
        },
        {
          "refKey": "right",
          "needle": "title_settings",
          "meaning": "overlays 枚举中不存在 title_settings"
        }
      ],
      "reproduce": "python -B 读取 flow-ui-f1.json[\"flow\"][\"title\"][\"buttons\"]（action 值为 open_settings），与 [\"flow\"][\"stateMachine\"][\"overlays\"]（仅含 blessing_draft / pause / pause_settings）及 ui.screens.pauseSettings.elements 中 settings_back_btn 的 label「返回暂停」交叉比对。",
      "suggestion": {
        "preferred": "以 flow 自身状态机枚举（overlays 只有 pause_settings）为基础，明确参数化返回目标",
        "change": "建议修改 docs/design/flow-ui-f1.json：① `flow.title.buttons` 中 `title_settings_btn` 的 `action` 改为 `\"打开 pause_settings 覆盖层（returnTo='title'）\"`；② 在 `ui.screens.pauseSettings` 的返回按钮 `action`/`label` 增加按 `returnTo` 显示「返回标题」或「返回暂停」的规则（同步改 flow-ui-f1.md）。无需新增 overlay 状态名。",
        "downstreamImpact": "影响织码 #12 标题设置按钮的路由与 overlay 栈（`overlayHistory`/`returnTo`）以及试炼 #15 从标题打开设置再返回时的落点断言（应回到 `title` 而非 `pause`）。",
        "verdict": "建议复用 pause_settings 覆盖层并记录 returnTo，不必新增第 4 个 overlay"
      },
      "downstreamImpactSummary": "#12 `open_settings` 路由与 `settings_back_btn` 返回目标；#15 标题进入设置返回路径断言。",
      "narrativeNote": "",
      "measuredNow": {
        "overlays": [
          "blessing_draft",
          "pause",
          "pause_settings"
        ]
      }
    },
    {
      "id": "D-05",
      "category": "规格之间确实矛盾",
      "severity": "一般",
      "title": "core 规定商店 3 件商品及「生命已满」「已售罄」UI 状态，flow 界面屏与 worldObjects 均未定义商店面板或货架元素",
      "dimension": "界面元素与rect",
      "relatedDimensions": [
        "状态机状态名",
        "键名"
      ],
      "blocks12or15": "需先裁定",
      "blocks12or15Reason": "flow 把自身定位为 F1 UI/界面元素全集，却没有商店界面或货架交互提示 rect，织码只能自绘占位；QA 若严格按 flow 核对界面元素表，无法为商店购买、满血不可买、售罄状态找到规格依据（目前依赖 #10 程序占位）。",
      "left": {
        "file": "docs/design/core-loop-and-numbers.md",
        "locator": "### 3.1 层数、每层房间数与房型配额（全部为固定整数，可直接断言）",
        "quote": "| `shop` | 商店房 | 固定 3 个商品位：① **回血药剂 25 金币**（回 40 HP，满血时商品显示「生命已满」不可买）；② **武器箱 40 金币**（掉出 1 把非当前手持武器，靠近按交互交换，旧武器原地可换回）；③ **生命护符 50 金币**（+15 最大生命并立即回 15 HP）。每件商品本店限购 1 次，售出后牌子显示「已售罄」；不支持刷新商品 | 否（买完即空） |"
      },
      "right": {
        "file": "docs/design/flow-ui-f1.json",
        "locator": "worldObjects",
        "quote": "{\n    \"chest\": { \"asset\": \"assets/pixel/pickups/chest.png\", \"tile\": [9, 4], \"tileSource\": \"content-f1.json chest_01.chestReward.chestTile\", \"interactRadiusPx\": 32, \"onInteract\": \"开箱：入队 1 次 rare 三选一并立即弹出；开箱后宝箱置为已开（不再可交互）\" },\n    \"coin\": { \"asset\": \"assets/pixel/pickups/coin.png\" },\n    \"heart\": { \"asset\": \"assets/pixel/pickups/heart.png\" },\n    \"boss\": { \"asset\": null, \"note\": \"无 Boss 素材：用 32×32 占位色块（#8a6be0），见限制说明\" }\n  }"
      },
      "extraRefs": [
        {
          "file": "docs/design/flow-ui-f1.json",
          "locator": "flow.roomGraphF1.roomTypeCounts",
          "quote": "{ \"start\": 1, \"normal\": 3, \"elite\": 1, \"chest\": 1, \"shop\": 1, \"boss\": 1 }"
        },
        {
          "file": "docs/design/content-f1.json",
          "locator": "templates[13].shopItems",
          "quote": "[\n        {\n          \"slotTile\": [\n            6,\n            2\n          ],\n          \"itemId\": \"shop_heal\",\n          \"price\": 25\n        },\n        {\n          \"slotTile\": [\n            10,\n            2\n          ],\n          \"itemId\": \"shop_weapon\",\n          \"price\": 40\n        },\n        {\n          \"slotTile\": [\n            14,\n            2\n          ],\n          \"itemId\": \"shop_charm\",\n          \"price\": 50\n        }\n      ]"
        }
      ],
      "absentChecks": [
        {
          "file": "docs/design/flow-ui-f1.json",
          "needle": "shop_heal",
          "meaning": "flow 全文未引用任何商店商品 ID（shop_heal 为 0 次）"
        },
        {
          "file": "docs/design/flow-ui-f1.json",
          "needle": "已售罄",
          "meaning": "flow 全文没有 core 规定的「已售罄」商品状态文案"
        },
        {
          "file": "docs/design/flow-ui-f1.json",
          "needle": "生命已满",
          "meaning": "flow 全文没有 core 规定的「生命已满」状态文案"
        }
      ],
      "absentInQuote": [
        {
          "refKey": "right",
          "needle": "shop",
          "meaning": "flow 的 worldObjects 可交互世界对象里只有 chest/coin/heart/boss，没有 shop/货架对象"
        }
      ],
      "reproduce": "python -B 读取 flow-ui-f1.json[\"worldObjects\"] 的键集合（chest、coin、heart、boss）与 ui.screens 的 9 个屏名；对照 content-f1.json[\"templates\"][13][\"shopItems\"] 的 3 个商品与 core-loop-and-numbers.md 商店房行中的「已售罄」「生命已满」文案。",
      "suggestion": {
        "preferred": "商品数值以 core-loop-and-numbers.md 与 content-f1.json 为准；商店界面呈现方式需补规格",
        "change": "建议主理人在后续补规格卡中（非 #23）给 docs/design/flow-ui-f1.json 的 `worldObjects` 增补 `shopItem` 对象定义（或新增 `shop` 覆盖层/`shopHints` 元素组，包含 3 个货架头顶价格标签、`interactRadiusPx: 32`、「生命已满」「已售罄」文案映射与按钮 rect），并同步 flow-ui-f1.md；在补齐前，#15 应将商店 UI 布局按「程序占位、数值按 content-f1.shopItems 断言」处理。",
        "downstreamImpact": "影响织码 #12 商店交互提示/货架头顶标签是否自绘占位，以及试炼 #15 对满血不可买（HP 不变、金币不扣）、买后显示「已售罄」并限购 1 次的验收口径。",
        "verdict": "建议先明确「商店数值按 content-f1 断言、UI 暂按程序占位」，另开补规格卡收编"
      },
      "downstreamImpactSummary": "#12 商店货架绘制与提示文案来源；#15 满血拒绝购买与售罄限购的断言依据。",
      "narrativeNote": "",
      "measuredNow": {
        "shopItemsInContent": [
          {
            "slotTile": [
              6,
              2
            ],
            "itemId": "shop_heal",
            "price": 25
          },
          {
            "slotTile": [
              10,
              2
            ],
            "itemId": "shop_weapon",
            "price": 40
          },
          {
            "slotTile": [
              14,
              2
            ],
            "itemId": "shop_charm",
            "price": 50
          }
        ],
        "flowWorldObjectKeys": [
          "chest",
          "coin",
          "heart",
          "boss"
        ]
      }
    },
    {
      "id": "D-06",
      "category": "规格之间确实矛盾",
      "severity": "一般",
      "title": "精英基础怪：core 规定从本层已解锁敌人池随机抽 1 种（F1 含 bat），content-f1 只提供 slime 与 skeleton_archer 两个固定精英模板",
      "dimension": "敌人字段",
      "relatedDimensions": [
        "数值",
        "键名"
      ],
      "blocks12or15": "需先裁定",
      "blocks12or15Reason": "若织码按 content 模板实例化精英，F1 永远刷不出蝙蝠 `bat` 精英；若按 core 从 3 种池随机抽敌人替换模板里的 `enemyId`，`elite_01`/`elite_02` 模板内的波次配置与血量经验预估值又会部分失效。",
      "left": {
        "file": "docs/design/core-loop-and-numbers.md",
        "locator": "### 3.4 普通房/精英房刷怪预算与波次规则（可直接照写的伪代码）",
        "quote": "- 精英房固定组成：**1 只精英变体**（从当前层已解锁普通敌人池随机抽 1 种）+ **4 只小怪**（史莱姆与蝙蝠随机搭配）+ 若场上存活 <4 不卡上限（精英房固定 5 只，上限 12 足够）。"
      },
      "right": {
        "file": "docs/design/content-f1.json",
        "locator": "roomTypePlanF1.elite",
        "quote": "{\n      \"name\": \"精英战斗房\",\n      \"roomsPerFloor\": 1,\n      \"hasCombat\": true,\n      \"templateIds\": [\n        \"elite_01\",\n        \"elite_02\"\n      ],\n      \"waveSource\": \"从 2 个精英模板中选 1 个，其 waves（单波 1 精英+4 小怪）\"\n    }"
      },
      "extraRefs": [
        {
          "file": "docs/design/content-f1.json",
          "locator": "templates[6].waves[0].spawns[0]",
          "quote": "{\n              \"enemyId\": \"slime\",\n              \"isElite\": true,\n              \"count\": 1,\n              \"positions\": [\n                [\n                  7,\n                  1\n                ]\n              ]\n            }"
        },
        {
          "file": "docs/design/content-f1.json",
          "locator": "templates[7].waves[0].spawns[0]",
          "quote": "{\n              \"enemyId\": \"skeleton_archer\",\n              \"isElite\": true,\n              \"count\": 1,\n              \"positions\": [\n                [\n                  5,\n                  1\n                ]\n              ]\n            }"
        }
      ],
      "absentChecks": [],
      "absentInQuote": [
        {
          "refKey": "right",
          "needle": "随机抽",
          "meaning": "content 的精英房生成规则是固定二选一模板，不含从已解锁敌人池随机抽基础怪"
        }
      ],
      "reproduce": "python -B 从 tuning-v0.1.json 过滤 unlockFloor==1 得敌人 id 列表（slime、bat、skeleton_archer），再遍历 content-f1.json templates 中 roomType==\"elite\" 的 waves[].spawns[] 找出 isElite==true 的 enemyId（实测仅 slime 与 skeleton_archer），并与 core 的「从当前层已解锁普通敌人池随机抽 1 种」比对。",
      "suggestion": {
        "preferred": "优先以 content-f1.json 已验收的静态模板为准收敛首版（可验收、可复现），或统一改为 core 池随机并同步扩模板",
        "change": "建议首版修改 docs/design/core-loop-and-numbers.md 第 3.4 节精英房固定组成那句中的 `（从当前层已解锁普通敌人池随机抽 1 种）` 为 `（首版由 content-f1.json 的精英模板预设：slime 或 skeleton_archer，从 2 个精英模板中随机选 1 个）`；若主理人坚持 bat 也要出精英，则需在 docs/design/content-f1.json `templates` 增补 `elite_03`（bat 精英）并同步扩大 `roomTypePlanF1.elite.templateIds`。",
        "downstreamImpact": "影响织码 #12 精英房生成器（读模板 `isElite` 行还是运行时重抽敌人 id）、精英调色板贴图（manifest 有 slime/skeleton 的 `display_scale=1.25` 素材）以及试炼 #15 对精英种类与固定 1 精英+4 小怪组成的断言。",
        "verdict": "建议首版以 content 的 2 个预设模板收敛（不新增模板，减少重排坐标风险）"
      },
      "downstreamImpactSummary": "#12 精英基础怪选取与精灵映射（bat 精英素材是否在 manifest 需一并核对）；#15 精英房型敌人组成断言。",
      "narrativeNote": "",
      "measuredNow": {
        "f1Pool": [
          "slime",
          "bat",
          "skeleton_archer"
        ],
        "contentEliteBaseIds": [
          "slime",
          "skeleton_archer"
        ]
      }
    },
    {
      "id": "C-01",
      "category": "规格一致但下游口径已过期",
      "severity": "阻断",
      "title": "swordWaveSpeedPx 设计定值 330 已在第二份增补生效，但程序 PATTERN_PARAMS 仍为 360 且 content-f1.json 按冻结约定无此键，核对文档与 #12 卡面易误读",
      "dimension": "数值",
      "relatedDimensions": [
        "键名",
        "公式引用"
      ],
      "blocks12or15": "需先裁定",
      "blocks12or15Reason": "这是 lead 点名的 #12 前置核对项：若 #12 接入后实测 `swordWaveSpeedPx` 仍为 360，#15 剑气波飞行距离/存活期/命中窗口全部偏差（330 时存活 0.3333 s，360 时存活约 0.3056 s，单 tick 位移 6.0 px vs 5.5 px）。",
      "left": {
        "file": "docs/design/tuning-playtest-criteria-v1.md",
        "locator": "## 1. 通用测量口径与使用前提",
        "quote": "5. **`swordWaveSpeedPx` 的前置核对**：第二份增补的设计值是 330 px/s，而本卡核查时 `game/src/game/tuning.ts` 源码里仍写着 `swordWaveSpeedPx: 360,`（任务 #12 接入工作与本卡并行）。#15 测这项之前先读 `getState().patternParams.swordWaveSpeedPx`：若为 360 则记录「程序未接入 330」，按本表「需调值（下调至 330）」记录并附上该加载值，不要误判成设计值本身错误。"
      },
      "right": {
        "file": "docs/design/tuning-v0.1-addendum-2.json",
        "locator": "addendum2Entries[0]",
        "quote": "{\n      \"entryKey\": \"swordWaveSpeedPx\",\n      \"entryName\": \"剑气波飞行速度\",\n      \"entryGroup\": \"blessing.spawnWaveProjectile\",\n      \"entryValue\": 330,\n      \"entryUnit\": \"px/s\",\n      \"entryValueLabel\": \"330 px/s\",\n      \"entryDataType\": \"number\",\n      \"entryTunability\": \"T\",\n      \"entryKind\": \"derived_design_value\",\n      \"entryRelation\": \"new_field\",\n      \"entryRelationNote\": \"新增字段：content-f1.json 的 r_sword_wave.effects[0]（op=spawnWaveProjectile）只有 rangePx=110、widthPx=18、pierce=1、damageRatioByStar=[0.65, 1.0]，没有速度字段；本项补在剑气的效果参数里，与 rangePx 一起决定存活期 = rangePx ÷ speed = 110 ÷ 330 = 0.3333 s（20 tick）。射程仍严格由 rangePx 给定的 110 px 决定，不改任何现有字段。\",\n      \"entryLinkedKeys\": [\n        \"r_sword_wave\",\n        \"rangePx\",\n        \"widthPx\",\n        \"pierce\",\n        \"damageRatioByStar\"\n      ],\n      \"entryBasis\": \"已验收原文的约束推导：docs/design/core-loop-and-numbers.md:227 给 r_sword_wave 的射程 **110 px**、宽 **18 px**、穿透 **1** 个敌人；:27 的 C 级结构约束「最快移动体单步位移 `< 6 px`」与固定时间步 dt = 1/60 s；:341 长剑攻击间隔 **0.42 s**；:342 短弓箭速 **320 px/s**、:343 法杖弹速 **240 px/s** 作为档位参照。设计定值 330 px/s 取在上下界之间（<6 px × 60 Hz = 360 px/s 的硬上限，110 px ÷ 0.42 s ≈ 261.9 px/s 的节奏下界），恰为 20 tick 飞完 110 px。原文没有直接写出剑气波速度这个数字，330 是推导出的建议初值，不是原文引文。\",\n      \"entryUsage\": \"用于 r_sword_wave 的 spawnWaveProjectile 效果：每次近战挥砍生成一道剑气波，飞行速度取本值 330 px/s，存活期 = rangePx ÷ speed = 110 ÷ 330 = 0.3333 s（20 tick），射程仍严格是 rangePx 的 110 px。程序当前在 game/src/game/tuning.ts:150 用 PATTERN_PARAMS.swordWaveSpeedPx = 360，并在 game/src/game/scene.ts:1131 读取、:1141 以 range / speed 算存活期；本卡不改程序，改读与改值由后续卡决定。\",\n      \"entryCodeSpot\": \"game/src/game/tuning.ts:150（PATTERN_PARAMS.swordWaveSpeedPx，当前 360）；读取处 game/src/game/scene.ts:1131，存活期 game/src/game/scene.ts:1141\",\n      \"entryReadmeSpot\": \"game/README.md:154（§8.2 表新增行）、game/README.md:240（§9.3 缺口清单）\",\n      \"entryLegacyProgramValue\": 360,\n      \"entryIsSuggested\": true,\n      \"entryNeedsPlaytest\": true,\n      \"entrySuggestedBounds\": {\n        \"entryMinInclusive\": 262,\n        \"entryMaxExclusive\": 360,\n        \"entryBoundsNote\": \"下界 110 ÷ 0.42 ≈ 261.9 px/s（长剑一刀的 0.42 s 内飞完射程）；上界 6 px × 60 Hz = 360 px/s 且必须严格小于。建议定值 330 px/s，可在此区间内按实机手感微调。\"\n      },\n      \"entryDerived\": {\n        \"derivedStepPxAt60Hz\": 5.5,\n        \"derivedLifetimeSec\": 0.333333,\n        \"derivedLifetimeTicks\": 20,\n        \"derivedWidthSweepSec\": 0.054545\n      },\n      \"entryDerivation\": [\n        \"上界（来自 C 级结构约束 core-loop-and-numbers.md:27）：单步位移 < 6 px，dt = 1/60 s → 速度 < 6 × 60 = 360 px/s。程序现值 360 px/s 的单步位移正好 6.0 px，不满足「小于 6 px」，所以 360 不能作为设计定值。\",\n        \"下界（来自长剑攻击节奏 core-loop-and-numbers.md:341 与 :227 的射程 110 px）：长剑 intervalSec = 0.42 s → 速度 ≥ 110 ÷ 0.42 ≈ 261.9 px/s，才能在一刀间隔内飞完整个射程。\",\n        \"取 330 px/s：单步位移 330 ÷ 60 = 5.5 px < 6 px；存活期 110 ÷ 330 = 0.3333 s = 20 tick < 0.42 s；扫过自身宽度 18 ÷ 330 ≈ 0.0545 s。\",\n        \"速度档位参照：短弓 320 px/s（:342）、法杖 240 px/s（:343）、长剑击退 80 px/s（:341）；330 px/s 比短弓快 3.125%，低于硬上限 360 px/s。\",\n        \"取整理由：330 px/s 在 60 Hz 下每 tick 恒为 5.5 px、20 tick 恰好飞完 110 px，便于读数和调参；调参区间 262–359 px/s（entryMinInclusive=262，entryMaxExclusive=360）。\"\n      ],\n      \"entryEvidence\": [\n        {\n          \"evidencePath\": \"docs/design/core-loop-and-numbers.md\",\n          \"evidenceLine\": 227,\n          \"evidenceQuote\": \"飞行距离 **110 px**、宽 **18 px**、穿透 **1** 个敌人\"\n        },\n        {\n          \"evidencePath\": \"docs/design/core-loop-and-numbers.md\",\n          \"evidenceLine\": 227,\n          \"evidenceQuote\": \"每次近战挥砍额外向前发射 1 道剑气波\"\n        },\n        {\n          \"evidencePath\": \"docs/design/core-loop-and-numbers.md\",\n          \"evidenceLine\": 27,\n          \"evidenceQuote\": \"最快移动体单步位移 `< 6 px`\"\n        },\n        {\n          \"evidencePath\": \"docs/design/core-loop-and-numbers.md\",\n          \"evidenceLine\": 27,\n          \"evidenceQuote\": \"固定时间步 **`dt = 1/60 s`**（60 Hz）\"\n        },\n        {\n          \"evidencePath\": \"docs/design/core-loop-and-numbers.md\",\n          \"evidenceLine\": 341,\n          \"evidenceQuote\": \"**0.42 s**\"\n        },\n        {\n          \"evidencePath\": \"docs/design/core-loop-and-numbers.md\",\n          \"evidenceLine\": 342,\n          \"evidenceQuote\": \"箭速 **320 px/s**，最大射程 **260 px**\"\n        },\n        {\n          \"evidencePath\": \"docs/design/core-loop-and-numbers.md\",\n          \"evidenceLine\": 343,\n          \"evidenceQuote\": \"弹速 **240 px/s**，最大射程 **240 px**\"\n        },\n        {\n          \"evidencePath\": \"docs/design/content-f1.md\",\n          \"evidenceLine\": 425,\n          \"evidenceQuote\": \"近战挥砍额外射出剑气波\"\n        },\n        {\n          \"evidencePath\": \"docs/design/content-f1.md\",\n          \"evidenceLine\": 453,\n          \"evidenceQuote\": \"\\\"op\\\":\\\"spawnWaveProjectile\\\",\\\"rangePx\\\":110,\\\"widthPx\\\":18,\\\"pierce\\\":1\"\n        },\n        {\n          \"evidencePath\": \"game/README.md\",\n          \"evidenceLine\": 154,\n          \"evidenceQuote\": \"`swordWaveSpeedPx` | 360 px/s\"\n        },\n        {\n          \"evidencePath\": \"game/README.md\",\n          \"evidenceLine\": 154,\n          \"evidenceQuote\": \"无（纯程序占位，需实机确认）\"\n        },\n        {\n          \"evidencePath\": \"game/README.md\",\n          \"evidenceLine\": 240,\n          \"evidenceQuote\": \"`swordWaveSpeedPx = 360`\"\n        },\n        {\n          \"evidencePath\": \"game/README.md\",\n          \"evidenceLine\": 240,\n          \"evidenceQuote\": \"没有剑气飞行速度字段\"\n        },\n        {\n          \"evidencePath\": \"game/README.md\",\n          \"evidenceLine\": 142,\n          \"evidenceQuote\": \"**除下表 12 项外，战斗与内容数值没有第二份来源。**\"\n        },\n        {\n          \"evidencePath\": \"game/README.md\",\n          \"evidenceLine\": 240,\n          \"evidenceQuote\": \"#6 新增的无设计依据数值（仅 1 项，供 #13 建第二份增补时逐条覆盖）\"\n        },\n        {\n          \"evidencePath\": \"game/src/game/tuning.ts\",\n          \"evidenceLine\": 150,\n          \"evidenceQuote\": \"swordWaveSpeedPx: 360,\"\n        },\n        {\n          \"evidencePath\": \"game/src/game/scene.ts\",\n          \"evidenceLine\": 1131,\n          \"evidenceQuote\": \"const speed = PATTERN_PARAMS.swordWaveSpeedPx;\"\n        },\n        {\n          \"evidencePath\": \"game/src/game/scene.ts\",\n          \"evidenceLine\": 1141,\n          \"evidenceQuote\": \"life: 0, maxLife: range / speed, hostile: false, pierceLeft: pierce, hitIds: [], isCrit: false,\"\n        }\n      ]\n    }"
      },
      "extraRefs": [
        {
          "file": "docs/design/content-f1.json",
          "locator": "blessings[13].effects[0]",
          "quote": "{\n          \"timing\": \"onMeleeSwing\",\n          \"op\": \"spawnWaveProjectile\",\n          \"rangePx\": 110,\n          \"widthPx\": 18,\n          \"pierce\": 1,\n          \"damageRatioByStar\": [\n            0.65,\n            1.0\n          ],\n          \"reqWeaponType\": \"melee\"\n        }"
        }
      ],
      "absentChecks": [
        {
          "file": "docs/design/content-f1.json",
          "needle": "swordWaveSpeedPx",
          "meaning": "content-f1.json 全文确实没有 swordWaveSpeedPx 键（增补二说明其因冻结不能改，故意只把 330 写进增补二）"
        },
        {
          "file": "docs/design/tuning-v0.1.json",
          "needle": "swordWaveSpeedPx",
          "meaning": "tuning-v0.1.json 主表也不含 swordWaveSpeedPx（只增不改原则）"
        }
      ],
      "absentInQuote": [],
      "reproduce": "python -B 读取 tuning-v0.1-addendum-2.json[\"addendum2Entries\"][0]（entryKey=\"swordWaveSpeedPx\"，设计值 330 px/s），再用正则 swordWaveSpeedPx:\\s*([0-9]+) 读取 game/src/game/tuning.ts 的 PATTERN_PARAMS 赋值（实测仍为 360）；同时检索 content-f1.json 中 swordWaveSpeedPx 出现次数（0 次）。",
      "suggestion": {
        "preferred": "数值以 docs/design/tuning-v0.1-addendum-2.json 的 330 px/s 为准（已验收增补，高于旧程序占位 360）",
        "change": "无需改已验收设计文件；建议织码在 #12 中把 game/src/game/tuning.ts 的 `PATTERN_PARAMS.swordWaveSpeedPx` 从 `360` 改为 `330`（或在 `tuning.ts` 加载增补二覆盖该常量），并在 #15 开测前由测试脚本读取 `getState().patternParams.swordWaveSpeedPx` 断言 `=== 330`。若主理人要求把速度也写进内容表，须另开卡改 `r_sword_wave.effects[0]` 增加 `speedPx: 330`（会改变已验收 content-f1 哈希，非 #23 范围）。",
        "downstreamImpact": "直接影响 #12 收口（`swordWaveSpeedPx` 加载值）与 #15 剑气波飞行距离 110 px、存活时间 0.3333 s、每 tick 位移 5.5 px、穿透与伤害比验收；若 #12 不改程序，#15 应记录「程序未接入 330」并判该加载项不通过而非判设计值错误。",
        "verdict": "设计值已一致（330），过期的是程序常量与 #12 卡面旧描述；由 #12 程序接入收口"
      },
      "downstreamImpactSummary": "#12 将 `PATTERN_PARAMS.swordWaveSpeedPx` 接为 330；#15 以 `getState().patternParams.swordWaveSpeedPx === 330` 为开测前置。",
      "narrativeNote": "重要更正与澄清（本卡 `python -B` 实测）：先前简报曾口头说「content-f1 已写入速度」，经全文检索核实 `content-f1.json` 中 `swordWaveSpeedPx` 出现 **0 次**，`r_sword_wave.effects[0]` 只有 `rangePx: 110 / widthPx: 18 / pierce: 1 / damageRatioByStar` 无 `speedPx`——这**与增补二并不矛盾**，因为增补二 `entryUsage` 与 `.md` 已明确说明「tuning 与 content-f1 已冻结不能改，因此另起只增不改的增补二给出 330」。真正处于旧口径（360）的是当前 `game/src/game/tuning.ts`（实测 `swordWaveSpeedPx: 360`）与 #12 卡面旧文字，故归类为「第二类：规格之间不矛盾、下游程序与卡面口径过期」。",
      "measuredNow": {
        "programTuningTsSwordWaveSpeedPx": 360,
        "contentF1SwordWaveSpeedPxCount": 0,
        "addendum2ValueFields": {
          "entryValue": 330,
          "entryLegacyProgramValue": 360,
          "entryIsSuggested": true,
          "entryNeedsPlaytest": true
        }
      }
    },
    {
      "id": "C-02",
      "category": "规格一致但下游口径已过期",
      "severity": "阻断",
      "title": "assets/pixel/manifest.json 哈希在 5 份已验收规格文件中登记为旧值（37 项清单时期），当前 70 项清单实测哈希已变化",
      "dimension": "键名",
      "relatedDimensions": [
        "数值"
      ],
      "blocks12or15": "阻断",
      "blocks12or15Reason": "若 #12 或 #15 的任何门禁脚本直接拿这 5 份规格里登记的旧 manifest 哈希（00e66d9e…）做相等断言，会因 #9 合法追加 33 个 PNG 后文件哈希变为 53168cd4… 而假失败。",
      "left": {
        "file": "docs/design/flow-ui-f1.json",
        "locator": "sources.sha256",
        "quote": "{\n      \"docs/design/core-loop-and-numbers.md\": \"85e6b6c6061524767e70acb61ef21d9591faba36db1d4f642b3826faabbd402e\",\n      \"docs/design/tuning-v0.1.json\": \"9afa735b385ab7affe2db6d19697b4fa1c681c465d349ed8457603edf339229d\",\n      \"docs/design/content-f1.json\": \"9cb3152d50a9091516fb4d64ee23984f8307ac5f21538b54dd5924d1753d01ec\",\n      \"docs/design/content-f1.md\": \"09effcf4251b033dca489dca07aadbc0563da7c9ea8083c5029d49c75a19cf51\",\n      \"assets/pixel/manifest.json\": \"00e66d9e186adbdb6fb35cc199ff3f1c610631889f4085b455d3b1b0544ef353\"\n    }"
      },
      "right": {
        "file": "docs/design/tuning-v0.1-addendum.json",
        "locator": "baselineHashes",
        "quote": "{\n    \"docs/design/tuning-v0.1.json\": \"9afa735b385ab7affe2db6d19697b4fa1c681c465d349ed8457603edf339229d\",\n    \"docs/design/core-loop-and-numbers.md\": \"85e6b6c6061524767e70acb61ef21d9591faba36db1d4f642b3826faabbd402e\",\n    \"docs/design/content-f1.json\": \"9cb3152d50a9091516fb4d64ee23984f8307ac5f21538b54dd5924d1753d01ec\",\n    \"docs/design/content-f1.md\": \"09effcf4251b033dca489dca07aadbc0563da7c9ea8083c5029d49c75a19cf51\",\n    \"docs/design/flow-ui-f1.json\": \"a4149722cb3bcecabffffab2a4c05ca612b68f556e37b0032058990d06426daa\",\n    \"docs/design/flow-ui-f1.md\": \"0c00b09ea2b0a4e977c44edda596c77446a4b41d58a8702d8911a1c42520d37f\",\n    \"docs/design/art-requests-f1.json\": \"b4fec98d84066ae780cf2a6563797e33c7f8997da8a73930f36d33750cc4e849\",\n    \"docs/design/art-requests-f1.md\": \"b8234eca1342cbb4a5b5bd0045448d68c5e45d903a67cf11beb5b880310b1f87\",\n    \"assets/pixel/manifest.json\": \"00e66d9e186adbdb6fb35cc199ff3f1c610631889f4085b455d3b1b0544ef353\",\n    \"docs/art/pixel-art-spec.md\": \"99538512f6d681ac95f22a7172bc8c2aaa6ee8ec5b0c04cf685664e8a9c26d05\"\n  }"
      },
      "extraRefs": [
        {
          "file": "docs/design/art-requests-f1.json",
          "locator": "sources[3]",
          "quote": "{\n      \"path\": \"assets/pixel/manifest.json\",\n      \"role\": \"现有素材清单（只读）：已有 37 条素材的路径与尺寸\",\n      \"bytes\": 9073,\n      \"sha256\": \"00e66d9e186adbdb6fb35cc199ff3f1c610631889f4085b455d3b1b0544ef353\"\n    }"
        },
        {
          "file": "docs/design/tuning-v0.1-addendum.md",
          "locator": "## 8. 同源来源与基线哈希",
          "quote": "| `assets/pixel/manifest.json` | 9,073 | `00e66d9e186adbdb6fb35cc199ff3f1c610631889f4085b455d3b1b0544ef353` | 现有素材清单（只读基线） |"
        },
        {
          "file": "docs/design/art-requests-f1.md",
          "locator": "## 7. 同源来源与只读基线",
          "quote": "| `assets/pixel/manifest.json` | 现有素材清单（只读）：已有 37 条素材的路径与尺寸 | 9073 | `00e66d9e186adbdb6fb35cc199ff3f1c610631889f4085b455d3b1b0544ef353` |"
        }
      ],
      "absentChecks": [],
      "absentInQuote": [],
      "reproduce": "python -B -c \"import hashlib,pathlib; b=pathlib.Path('assets/pixel/manifest.json').read_bytes(); print(len(b), hashlib.sha256(b).hexdigest())\"，得到当前字节数 24137 与实测哈希 53168cd48b2da3a91bc4493e1b37714b5d90711432cf4fc46e0514bd3ecb12a0；再检索 flow-ui-f1.json、tuning-v0.1-addendum.json/.md、art-requests-f1.json/.md 中的旧值 00e66d9e186adbdb6fb35cc199ff3f1c610631889f4085b455d3b1b0544ef353（各 1 处，共 5 处）。",
      "suggestion": {
        "preferred": "以 #9 追加素材后的当前磁盘 `assets/pixel/manifest.json` 实测哈希为准（并随 #23 在 #16 完成后统一刷新）",
        "change": "本卡 #20 按 lead 裁定不改这 5 个文件。建议由 #23 在 #16（素材补齐）验收通过后，把以下 5 处登记刷新为届时实测哈希（除这 5 处哈希字段外不改任何字符）：① docs/design/flow-ui-f1.json → `sources.sha256[\"assets/pixel/manifest.json\"]`；② docs/design/tuning-v0.1-addendum.json → `baselineHashes[\"assets/pixel/manifest.json\"]`；③ docs/design/tuning-v0.1-addendum.md → 含旧哈希的表格行；④ docs/design/art-requests-f1.json → `sources` 中 path 为 assets/pixel/manifest.json 的元素的 `sha256` 字段；⑤ docs/design/art-requests-f1.md → 含旧哈希的表格行。同时注意现有 tools/verify_tuning_addendum.py 与 tools/verify_art_requests_f1.py 内也硬编码了该旧哈希，若后续跑这两个旧脚本需先核对其门禁是否引用该常量（本次未改它们）。",
        "downstreamImpact": "直接解除 #12 与 #15 门禁假失败风险；#23 刷新后需 QA 复核「除 5 处哈希外逐字不变」。若 #16 再追加 PNG，manifest 项数与哈希还会再变，因此刷新必须放在 #16 之后。",
        "verdict": "归入第二类（已验收合法追加素材导致的下游哈希登记过期），移交 #23 执行刷新"
      },
      "downstreamImpactSummary": "门禁若用旧 manifest 哈希断言会假失败（阻断 #12/#15 门禁稳定性）；#23 专门负责在 #16 后刷新 5 处登记。",
      "narrativeNote": "lead 在 #20 Thread seq=3 起初说 2 处，seq=5 确认是 5 处并裁定全部归入第二类；下方第 3 节「manifest 哈希登记过期专节」给出全部 5 处的字段路径、旧哈希、当前实测哈希与风险。#9 追加了 33 个 PNG（从 37 项到 70 项），当前 manifest 的 70 项是合法已验收状态。",
      "measuredNow": {
        "manifestCurrentSha256": "53168cd48b2da3a91bc4493e1b37714b5d90711432cf4fc46e0514bd3ecb12a0",
        "manifestCurrentBytes": 24137,
        "manifestCurrentItemCount": 70,
        "oldSha256InAll5": "00e66d9e186adbdb6fb35cc199ff3f1c610631889f4085b455d3b1b0544ef353",
        "flowSourcesSha256OtherEntriesCheck": {
          "docs/design/core-loop-and-numbers.md": {
            "recorded": "85e6b6c6061524767e70acb61ef21d9591faba36db1d4f642b3826faabbd402e",
            "actual": "85e6b6c6061524767e70acb61ef21d9591faba36db1d4f642b3826faabbd402e",
            "match": true
          },
          "docs/design/tuning-v0.1.json": {
            "recorded": "9afa735b385ab7affe2db6d19697b4fa1c681c465d349ed8457603edf339229d",
            "actual": "9afa735b385ab7affe2db6d19697b4fa1c681c465d349ed8457603edf339229d",
            "match": true
          },
          "docs/design/content-f1.json": {
            "recorded": "9cb3152d50a9091516fb4d64ee23984f8307ac5f21538b54dd5924d1753d01ec",
            "actual": "9cb3152d50a9091516fb4d64ee23984f8307ac5f21538b54dd5924d1753d01ec",
            "match": true
          },
          "docs/design/content-f1.md": {
            "recorded": "09effcf4251b033dca489dca07aadbc0563da7c9ea8083c5029d49c75a19cf51",
            "actual": "09effcf4251b033dca489dca07aadbc0563da7c9ea8083c5029d49c75a19cf51",
            "match": true
          },
          "assets/pixel/manifest.json": {
            "recorded": "00e66d9e186adbdb6fb35cc199ff3f1c610631889f4085b455d3b1b0544ef353",
            "actual": "53168cd48b2da3a91bc4493e1b37714b5d90711432cf4fc46e0514bd3ecb12a0",
            "match": false
          }
        }
      }
    },
    {
      "id": "C-03",
      "category": "规格一致但下游口径已过期",
      "severity": "一般",
      "title": "flow 中 Boss 世界对象仍写 asset:null「无 Boss 素材、用 32×32 占位色块」，但 #9 追加后的 manifest 已有 abyss_warden idle 两张贴图",
      "dimension": "界面元素与rect",
      "relatedDimensions": [
        "键名"
      ],
      "blocks12or15": "不阻断",
      "blocks12or15Reason": "Boss 数值、碰撞半径与技能循环在 content/tuning 中齐全，使用占位色块不影响逻辑可测性；但若 #12 想让首玩画面呈现 Boss 本体，需改读已有的 idle 素材，QA 不能把占位外观误判为素材缺失。",
      "left": {
        "file": "docs/design/flow-ui-f1.json",
        "locator": "worldObjects.boss",
        "quote": "{ \"asset\": null, \"note\": \"无 Boss 素材：用 32×32 占位色块（#8a6be0），见限制说明\" }"
      },
      "right": {
        "file": "docs/design/art-requests-f1.json",
        "locator": "items[0].suggestedFiles",
        "quote": "[\n        {\n          \"path\": \"assets/pixel/boss/abyss_warden_idle_0.png\",\n          \"frame\": 0,\n          \"relation\": \"base\"\n        },\n        {\n          \"path\": \"assets/pixel/boss/abyss_warden_idle_1.png\",\n          \"frame\": 1,\n          \"relation\": \"displacement\"\n        }\n      ]"
      },
      "extraRefs": [
        {
          "file": "docs/design/content-f1.json",
          "locator": "bossF1.spawnTile",
          "quote": "[\n      10,\n      4\n    ]"
        }
      ],
      "absentChecks": [],
      "absentInQuote": [],
      "reproduce": "python -B 读取 flow-ui-f1.json[\"worldObjects\"][\"boss\"] 得 asset 为 null；检查磁盘文件 assets/pixel/boss/abyss_warden_idle_0.png 与 abyss_warden_idle_1.png 是否存在，并在 assets/pixel/manifest.json 的 assets 列表中检索这两个 path（均存在）。",
      "suggestion": {
        "preferred": "以当前已入库素材（manifest 70 项中的 abyss_warden_idle_0/1.png）为准",
        "change": "建议后续内容/界面补丁（不在 #23 哈希刷新范围内）把 docs/design/flow-ui-f1.json 中 `worldObjects.boss` 的 `asset` 从 `null` 改为 `\"assets/pixel/boss/abyss_warden_idle_0.png\"`（并新增 `idleFrames` 指向 idle_0 与 idle_1、`asset` note 改为说明 cast 施法帧素材仍待 #16/后续补齐），同步改 flow-ui-f1.md。",
        "downstreamImpact": "织码 #12 若已用色块占位不阻断本版逻辑验收，但美术完成度展示与试炼 #15 对 Boss 贴图加载的检查会受影响；明确区分「有 idle 贴图」与「无施法动作帧」。",
        "verdict": "过期的原因是 #9 后补了 Boss idle 素材而 flow 未刷新；建议小卡补字段"
      },
      "downstreamImpactSummary": "#12 Boss 贴图引用（可用 idle_0/idle_1 替代紫色色块）；#15 外观描述以报告实测为准。",
      "narrativeNote": "",
      "measuredNow": {
        "idle0Exists": true,
        "idle1Exists": true,
        "castFileInManifest": false,
        "manifestItemCount": 70
      }
    },
    {
      "id": "S-01",
      "category": "规格留白未定义",
      "severity": "一般",
      "title": "深渊祭坛面板与参数在 flow 中完全留白：缺 altar 面板定义、rankCosts、maxRank 与面板 rect/返回目标（lead 裁定归第三类）",
      "dimension": "奖励与祭坛参数",
      "relatedDimensions": [
        "状态机状态名",
        "界面元素与rect",
        "键名"
      ],
      "blocks12or15": "不阻断",
      "blocks12or15Reason": "lead 已在 #20 Thread seq=5 裁定：第一版祭坛界面位置按程序占位处理（#10 已把祭坛面板 `ALTAR_BUTTONS` 手写 rect 标为程序占位），#15 不因「祭坛面板位置无规格」判阻断；程序数值来源是 tuning 的 `deathAndRestart.metaUpgrades`。",
      "left": {
        "file": "docs/design/core-loop-and-numbers.md",
        "locator": "### 5.2 保留项与不保留项（严格清单）",
        "quote": "| 深渊祭坛永久强化等级 | 共 3 条线、每条最多 3 级（`rank ∈ 0..3`），按当前等级付下 1 级价格：① **生命锤炼**：每级最大生命 +6（满级 +18），价格 **20 / 40 / 60** 印记；② **利刃锤炼**：每级固定伤害 `damagePctTotal` +4%（满级 +12%），价格 **25 / 50 / 75** 印记；③ **疾风步**：每级冲刺冷却减免 +4%（满级 12%，与局内风步共享 40% 减免上限），价格 **20 / 40 / 60** 印记。<br>满级总花费 = `120 + 150 + 120 = 390` 印记（按每局平均 25–35 印记估算，约 12–15 局点满，属长线目标；单局内不即时生效到本局因为本局已结束，下局开局生效）。 | `metaRanks: {hp:0, dmg:0, dash:0}` |"
      },
      "right": {
        "file": "docs/design/flow-ui-f1.json",
        "locator": "flow.title.buttons",
        "quote": "[\n        { \"id\": \"title_start_btn\", \"label\": \"开始游戏\", \"action\": \"state = weapon_select\", \"pcKey\": \"Enter\" },\n        { \"id\": \"title_altar_btn\", \"label\": \"深渊祭坛\", \"action\": \"open_altar\", \"pcKey\": \"A\" },\n        { \"id\": \"title_settings_btn\", \"label\": \"设置\", \"action\": \"open_settings\", \"pcKey\": \"S\" }\n      ]"
      },
      "extraRefs": [
        {
          "file": "docs/design/tuning-v0.1.json",
          "locator": "deathAndRestart.metaUpgrades",
          "quote": "[\n      { \"id\": \"meta_hp\", \"name\": \"生命锤炼\", \"maxRank\": 3, \"bonusPerRank\": \"+6 最大生命（满级+18）\", \"rankCosts\": [20, 40, 60] },\n      { \"id\": \"meta_dmg\", \"name\": \"利刃锤炼\", \"maxRank\": 3, \"bonusPerRank\": \"+4% 固定伤害加成（加法计入damagePctTotal，满级+12%）\", \"rankCosts\": [25, 50, 75] },\n      { \"id\": \"meta_dash\", \"name\": \"疾风步\", \"maxRank\": 3, \"bonusPerRank\": \"-4% 冲刺冷却（满级-12%，与风步加法合计后受总上限40%约束）\", \"rankCosts\": [20, 40, 60] }\n    ]"
        },
        {
          "file": "docs/design/flow-ui-f1.json",
          "locator": "flow.death.buttons",
          "quote": "[\n        { \"id\": \"death_restart_btn\", \"label\": \"再来一局\", \"action\": \"restart\", \"pcKey\": \"R / Enter\" },\n        { \"id\": \"death_altar_btn\", \"label\": \"深渊祭坛\", \"action\": \"open_altar\", \"pcKey\": \"A\" },\n        { \"id\": \"death_title_btn\", \"label\": \"返回标题\", \"action\": \"state = title\", \"pcKey\": \"Esc\" }\n      ]"
        }
      ],
      "absentChecks": [
        {
          "file": "docs/design/flow-ui-f1.json",
          "needle": "\"altar\"",
          "meaning": "flow 中没有作为独立键名的 \"altar\" 界面或状态（只有按钮 id/action 里含 open_altar 字符串）"
        },
        {
          "file": "docs/design/flow-ui-f1.json",
          "needle": "rankCosts",
          "meaning": "flow 全文 rankCosts 出现 0 次，祭坛价格未在界面规格中登记"
        },
        {
          "file": "docs/design/flow-ui-f1.json",
          "needle": "maxRank",
          "meaning": "flow 全文 maxRank 出现 0 次，祭坛满级等级上限未在界面规格中登记"
        }
      ],
      "absentInQuote": [],
      "reproduce": "python -B 统计 flow-ui-f1.json 文本中子串 \"rankCosts\"、\"maxRank\"、'\"altar\"' 出现次数（均为 0）；对照 tuning-v0.1.json[\"deathAndRestart\"][\"metaUpgrades\"] 中三条记录的 rankCosts（[20,40,60]/[25,50,75]/[20,40,60]）与 maxRank（均为 3），并只读查看 game/src/game/flowUi.ts 中 ALTAR_BUTTONS 注释。",
      "suggestion": {
        "preferred": "（留白不裁定：由主理人决定是否补充及如何补充）",
        "change": "按 lead 裁定本条只登记不裁定，写明边界：程序数值来源是 tuning 的 metaUpgrades，界面位置无规格、属占位（#10 的 ALTAR_BUTTONS 手写 rect 已声明为程序占位）。仅记录可选补规格方向供主理人日后参考：若日后要收编界面规格，可考虑新增 altar 面板元素表（3 条升级按钮 rect、当前 rank/下 1 级价格 rankCosts[rank] 文案、满级 maxRank 提示、印记余额文本、返回来源界面按钮）并明确从 title 或 death 进入后的返回目标；本报告不决定是否补或字段怎么写。",
        "downstreamImpact": "#12 继续沿用程序占位的 `ALTAR_BUTTONS` rect 与 tuning `metaUpgrades` 数值；#15 对祭坛数值（等级上限 3、价格、满级加成 +18HP/+12%伤害/-12%CD）按 tuning 断言，对祭坛界面坐标不判失败。",
        "verdict": "留白未定义，仅登记不裁定"
      },
      "downstreamImpactSummary": "#12 祭坛数值来源已确认为 tuning metaUpgrades，界面坐标为声明过的程序占位；#15 不因祭坛界面 rect 无规格判阻断。",
      "narrativeNote": "",
      "measuredNow": {
        "flowAltarLiteralCount": 0,
        "flowRankCostsCount": 0,
        "flowMaxRankCount": 0,
        "tuningMetaUpgrades": [
          {
            "id": "meta_hp",
            "name": "生命锤炼",
            "maxRank": 3,
            "bonusPerRank": "+6 最大生命（满级+18）",
            "rankCosts": [
              20,
              40,
              60
            ]
          },
          {
            "id": "meta_dmg",
            "name": "利刃锤炼",
            "maxRank": 3,
            "bonusPerRank": "+4% 固定伤害加成（加法计入damagePctTotal，满级+12%）",
            "rankCosts": [
              25,
              50,
              75
            ]
          },
          {
            "id": "meta_dash",
            "name": "疾风步",
            "maxRank": 3,
            "bonusPerRank": "-4% 冲刺冷却（满级-12%，与风步加法合计后受总上限40%约束）",
            "rankCosts": [
              20,
              40,
              60
            ]
          }
        ]
      }
    },
    {
      "id": "S-02",
      "category": "规格留白未定义",
      "severity": "一般",
      "title": "Boss 环形弹幕与扇形弹幕的弹体碰撞半径无统一机读键：add1 的 projectileRadiusPx=3 声明只给骸骨射手箭用，content bossF1 招式无弹半径字段",
      "dimension": "数值",
      "relatedDimensions": [
        "敌人字段",
        "键名"
      ],
      "blocks12or15": "不阻断",
      "blocks12or15Reason": "碰撞半径小改不影响房间流程连通，但若程序对 fan/ring 弹体用了 3 px 而非 core 文字提到的 4 px（或反之），#15 对弹幕擦边判定的手测结果会有像素级差异。",
      "left": {
        "file": "docs/design/content-f1.json",
        "locator": "bossF1.phase1Loop[0]",
        "quote": "{\n        \"op\": \"fan\",\n        \"count\": 5,\n        \"angleDeg\": 50,\n        \"speed\": 120,\n        \"damage\": 12,\n        \"restSec\": 1.3\n      }"
      },
      "right": {
        "file": "docs/design/tuning-v0.1-addendum.json",
        "locator": "params[7]",
        "quote": "{\n      \"key\": \"projectileRadiusPx\",\n      \"plainName\": \"投射物碰撞半径\",\n      \"category\": \"projectile\",\n      \"amount\": 3,\n      \"unit\": \"px\",\n      \"tunability\": \"t\",\n      \"relation\": \"new_field\",\n      \"relationText\": \"新增字段：tuning 的 enemies[].attack 有 projectileSpeedPx、projectileCount，但没有碰撞半径；本项是投射物碰撞半径的基准值，目前只被骸骨射手的箭使用。\",\n      \"relatedExisting\": [\n        \"enemies[id=skeleton_archer].attack.projectileSpeedPx\",\n        \"enemies[id=skeleton_archer].attack.projectileCount\"\n      ],\n      \"basis\": \"没有设计依据：core-loop-and-numbers.md §6.4 只给了骸骨射手箭速 165 px/s 与伤害 10，没有给投射物碰撞半径；game/README.md:149 写明「设计文档未给数值，纯程序占位」。本卡沿用程序现值 3 px 登记，属于建议值，需设计确认或实机调校。\",\n      \"usage\": \"scene.ts:870 骸骨射手箭矢的碰撞半径；命中判定 = 箭半径 + 玩家半径。\",\n      \"provisional\": true,\n      \"needsRuntimeTuning\": true,\n      \"codeRef\": \"game/src/game/scene.ts:870\",\n      \"readmeRef\": \"game/README.md:149\",\n      \"sourceRefs\": [\n        {\n          \"file\": \"game/README.md\",\n          \"line\": 149,\n          \"quote\": \"设计文档未给数值，纯程序占位\"\n        }\n      ],\n      \"programKey\": \"PATTERN_PARAMS.projectileRadiusPx\",\n      \"dataType\": \"number\",\n      \"valueText\": \"3 px\"\n    }"
      },
      "extraRefs": [
        {
          "file": "docs/design/content-f1.json",
          "locator": "bossF1.phase1Loop",
          "quote": "[\n      {\n        \"op\": \"fan\",\n        \"count\": 5,\n        \"angleDeg\": 50,\n        \"speed\": 120,\n        \"damage\": 12,\n        \"restSec\": 1.3\n      },\n      {\n        \"op\": \"charge\",\n        \"telegraphSec\": 0.75,\n        \"speed\": 230,\n        \"durationSec\": 0.45,\n        \"widthPx\": 26,\n        \"damage\": 16,\n        \"restSec\": 1.3\n      },\n      {\n        \"op\": \"ring\",\n        \"count\": 12,\n        \"speed\": 110,\n        \"damage\": 12,\n        \"restSec\": 1.3\n      },\n      {\n        \"op\": \"summon\",\n        \"enemyId\": \"bat\",\n        \"count\": 3,\n        \"maxAliveSummons\": 4,\n        \"restSec\": 1.3\n      }\n    ]"
        }
      ],
      "absentChecks": [],
      "absentInQuote": [
        {
          "refKey": "left",
          "needle": "projectileRadiusPx",
          "meaning": "content bossF1.phase1Loop 首个招式参数对象中无 projectileRadiusPx 字段"
        },
        {
          "refKey": "left",
          "needle": "radiusPx",
          "meaning": "content bossF1.phase1Loop 首个招式参数对象中无 radiusPx 弹半径字段（除非招式内含其他半径键，见生成断言）"
        }
      ],
      "reproduce": "python -B 读取 content-f1.json[\"bossF1\"][\"phase1Loop\"] 各招式对象键名与 tuning-v0.1-addendum.json[\"params\"] 中 key==\"projectileRadiusPx\" 的条目（amount=3，relationText 说明目前只被骸骨射手的箭使用），再核对 core 第 6.5 节弹幕描述文字。",
      "suggestion": {
        "preferred": "（留白不裁定：由主理人决定是否补充及如何补充）",
        "change": "仅登记未定义点，不裁定取值：fan（扇形弹幕）与 ring（环形弹幕）弹体的碰撞半径在 content-f1 `bossF1.phase1Loop`/`phase2Loop` 和 `tuning.bosses` 中均无独立机读字段；add1 的 `projectileRadiusPx=3` 明确「只被骸骨射手的箭使用」，core 文字中扇形圆弹直径/半径表述与机读键之间没有映射字段。是否将 add1 的 `projectileRadiusPx` 扩展到 Boss 弹幕，或另设 `bossBulletRadiusPx`，由主理人决定。",
        "downstreamImpact": "织码 #12 若把通用弹体半径统一设 3 px 或 fan 写 4 px 均属程序自定选择；试炼 #15 不宜用未定义的弹半径对 Boss 弹幕做像素级擦边硬判。",
        "verdict": "留白未定义，仅登记不裁定"
      },
      "downstreamImpactSummary": "#12 弹体碰撞半径读取来源不统一（箭用 add1 的 3，Boss 弹靠常量）；#15 对 Boss 弹擦边命中测试需注意实测判定半径。",
      "narrativeNote": "",
      "measuredNow": {
        "fan0Keys": [
          "op",
          "count",
          "angleDeg",
          "speed",
          "damage",
          "restSec"
        ],
        "add1ProjectileRadiusPx": 3
      }
    },
    {
      "id": "S-03",
      "category": "规格留白未定义",
      "severity": "建议",
      "title": "core 提到设置面板「重置本地存档」按钮，flow 未收录该按钮，其二次确认交互、清理范围与跳转目标均未定义",
      "dimension": "界面元素与rect",
      "relatedDimensions": [
        "状态机状态名",
        "键名"
      ],
      "blocks12or15": "不阻断",
      "blocks12or15Reason": "存档重置是低频运维向操作，主流程战斗、结算、重开不依赖它；程序按 #10 当前实现不展示该按钮即可正常运行。",
      "left": {
        "file": "docs/design/core-loop-and-numbers.md",
        "locator": "### 8.2 范围锁定（明确不做清单，验收红线）",
        "quote": "| **账号系统** | **不包含** | 无注册、无登录、无第三方 OAuth、无云端存档、无跨设备同步。存档只用浏览器本地 `localStorage`，清空浏览器数据即重置，提供本地设置面板里的「重置本地存档」按钮即可 |"
      },
      "right": {
        "file": "docs/design/flow-ui-f1.json",
        "locator": "ui.screens.pauseSettings.elements",
        "quote": "[\n          { \"id\": \"settings_title\", \"kind\": \"text\", \"rect\": [136, 34, 48, 8], \"text\": \"设置\", \"font\": \"8px pixel\", \"align\": \"center\" },\n          { \"id\": \"settings_music_btn\", \"kind\": \"button\", \"rect\": [100, 50, 120, 16], \"label\": \"音乐：{开|关}\" },\n          { \"id\": \"settings_sfx_btn\", \"kind\": \"button\", \"rect\": [100, 70, 120, 16], \"label\": \"音效：{开|关}\" },\n          { \"id\": \"settings_shake_btn\", \"kind\": \"button\", \"rect\": [100, 90, 120, 16], \"label\": \"屏幕震动：{开|关}\" },\n          { \"id\": \"settings_aim_btn\", \"kind\": \"button\", \"rect\": [100, 110, 120, 16], \"label\": \"辅助瞄准：{开|关}\" },\n          { \"id\": \"settings_back_btn\", \"kind\": \"button\", \"rect\": [100, 132, 120, 16], \"label\": \"返回暂停\" }\n        ]"
      },
      "extraRefs": [],
      "absentChecks": [
        {
          "file": "docs/design/flow-ui-f1.json",
          "needle": "重置本地存档",
          "meaning": "flow 全文不存在「重置本地存档」文案或按钮"
        }
      ],
      "absentInQuote": [
        {
          "refKey": "right",
          "needle": "settings_reset",
          "meaning": "pauseSettings 的 6 个元素 id 中没有重置存档按钮"
        }
      ],
      "reproduce": "python -B 检索 flow-ui-f1.json 中子串「重置本地存档」（0 次），并列出 ui.screens.pauseSettings.elements 的 id 列表（settings_title、music、sfx、shake、aim、back 共 6 项）；对照 core 第 8.2 节「重置本地存档」一句。",
      "suggestion": {
        "preferred": "（留白不裁定：由主理人决定是否补充及如何补充）",
        "change": "只登记未定义点，不裁定是否补做：core 仅在第 8.2 节一句话提出提供该按钮，未给按钮 id/rect/文案与二次确认文案，flow 的 `ui.screens.pauseSettings.elements` 完全未包含它；同时未定义点击后清理 `localStorage` 键 `eota_save_v1` 的范围（全清印记/纪录/设置还是保留设置）以及重置后回到 `title` 还是停留原界面。",
        "downstreamImpact": "不影响 #12/#15 主流程；若未来补做，需明确 `eota_save_v1` 重置范围（涉及 players 纪录、metaRanks 与 settings 是否保留）后再开卡。",
        "verdict": "留白未定义，仅登记不裁定"
      },
      "downstreamImpactSummary": "当前不阻断 #12/#15；未来若要加按钮需先补交互规格。",
      "narrativeNote": "",
      "measuredNow": null
    },
    {
      "id": "S-04",
      "category": "规格留白未定义",
      "severity": "建议",
      "title": "手机触屏「交互」按钮无像素素材：core 要求手掌/感叹号像素图标，flow 声明用 CSS 圆钮加文字代替，是否补素材未定义",
      "dimension": "界面元素与rect",
      "relatedDimensions": [
        "键名"
      ],
      "blocks12or15": "不阻断",
      "blocks12or15Reason": "flow 已明确用 CSS 圆钮 + 「交互」文字替代，功能与 32 px 触发半径均可测试；不影响 #12 交互逻辑与 #15 功能验收。",
      "left": {
        "file": "docs/design/core-loop-and-numbers.md",
        "locator": "### 7.2 手机触控布局精确定位表（供织码与丹青直接落地，试炼可量尺寸核对）",
        "quote": "| **「交互」情境圆钮** | `(0.94W, 0.56H)`（攻击钮右上方斜向错开，已用几何脚本验证最小屏不重叠） | 半径 `0.04W`（最小 22 px） | 手掌/感叹号像素图标；**仅当角色进入可交互物 32 px 内显示**；按钮上方浮出最多 8 字商品名/价格标签（字号 10–12 CSS px 清晰缩放） |"
      },
      "right": {
        "file": "docs/design/flow-ui-f1.json",
        "locator": "touchLayout.controls[4]",
        "quote": "{\n        \"id\": \"btn_interact\", \"asset\": null, \"assetSizePx\": null,\n        \"displayPx\": { \"1x\": [48, 48], \"2x\": [96, 96] },\n        \"centerRatio\": [0.94, 0.56],\n        \"action\": \"情境显示（32 px 内有可交互物时出现）；点击交互\",\n        \"note\": \"无专用素材（美术规范第 10 节已声明未做）；本版用 CSS 圆形按钮 + 文字「交互」绘制，尺寸 48 / 96 与其它 1× / 2× 档对齐\"\n      }"
      },
      "extraRefs": [],
      "absentChecks": [],
      "absentInQuote": [
        {
          "refKey": "right",
          "needle": "assets/pixel/touch/btn_interact.png",
          "meaning": "flow 的 btn_interact asset 为 null，未引用专用像素图标素材"
        }
      ],
      "reproduce": "python -B 读取 flow-ui-f1.json[\"touchLayout\"][\"controls\"] 中 id==\"btn_interact\" 的元素（asset 为 null，note 说明用 CSS 圆钮绘制），对照 core 第 7.2 节「交互情境圆钮」行（要求手掌/感叹号像素图标）。",
      "suggestion": {
        "preferred": "（留白不裁定：由主理人决定是否补充及如何补充）",
        "change": "只登记留白，不裁定是否补素材：core 第 7.2 节期望手掌/感叹号像素图标，flow 声明首版用 CSS 圆钮与文字「交互」替代且尺寸 48/96 px，美术规范第 10 节声明未做专用素材；未定义后续是否补 `btn_interact.png` 及补做后 `asset` 字段与锚点写法。",
        "downstreamImpact": "#12 继续用 CSS 圆钮即可；#15 对手游 UI 按「交互按钮可见、热区 ≥44 dp、32 px 内可交互时出现」功能口径验收，不因缺专用 PNG 判阻断。",
        "verdict": "留白未定义，仅登记不裁定"
      },
      "downstreamImpactSummary": "#12 交互按钮绘制方式（CSS 圆钮）；#15 手机交互按钮功能与热区尺寸验收。",
      "narrativeNote": "",
      "measuredNow": null
    },
    {
      "id": "S-05",
      "category": "规格留白未定义",
      "severity": "建议",
      "title": "商店商品同时存在 tuning.lootAndShop.shopItems（id 键）与 content.shopItems（itemId 键）两份机读表，价格虽同为 25/40/50 但未定义扣费/渲染的唯一来源",
      "dimension": "奖励与祭坛参数",
      "relatedDimensions": [
        "数值",
        "键名"
      ],
      "blocks12or15": "不阻断",
      "blocks12or15Reason": "两处当前价格完全一致（25/40/50），无论程序读哪一份扣费结果都相同；仅在未来调参只改一处时才会产生价签与扣费分裂。",
      "left": {
        "file": "docs/design/tuning-v0.1.json",
        "locator": "lootAndShop.shopItems",
        "quote": "[\n      { \"id\": \"shop_heal\", \"name\": \"回血药剂\", \"price\": 25, \"effect\": \"回复40 HP（满血不可购买）\", \"perShopLimit\": 1 },\n      { \"id\": \"shop_weapon\", \"name\": \"武器箱\", \"price\": 40, \"effect\": \"随机掉落1把非当前手持武器，靠近按交互交换\", \"perShopLimit\": 1 },\n      { \"id\": \"shop_charm\", \"name\": \"生命护符\", \"price\": 50, \"effect\": \"+15最大生命并立即回复15 HP\", \"perShopLimit\": 1 }\n    ]"
      },
      "right": {
        "file": "docs/design/content-f1.json",
        "locator": "templates[13].shopItems",
        "quote": "[\n        {\n          \"slotTile\": [\n            6,\n            2\n          ],\n          \"itemId\": \"shop_heal\",\n          \"price\": 25\n        },\n        {\n          \"slotTile\": [\n            10,\n            2\n          ],\n          \"itemId\": \"shop_weapon\",\n          \"price\": 40\n        },\n        {\n          \"slotTile\": [\n            14,\n            2\n          ],\n          \"itemId\": \"shop_charm\",\n          \"price\": 50\n        }\n      ]"
      },
      "extraRefs": [
        {
          "file": "docs/design/content-f1.json",
          "locator": "templates[12].chestReward",
          "quote": "{\n        \"chestTile\": [\n          9,\n          4\n        ],\n        \"draftsOnOpen\": 1,\n        \"draftPool\": \"rare\",\n        \"openInteractionRadiusPx\": 32\n      }"
        },
        {
          "file": "docs/design/core-loop-and-numbers.md",
          "locator": "### 3.1 层数、每层房间数与房型配额（全部为固定整数，可直接断言）",
          "quote": "| `shop` | 商店房 | 固定 3 个商品位：① **回血药剂 25 金币**（回 40 HP，满血时商品显示「生命已满」不可买）；② **武器箱 40 金币**（掉出 1 把非当前手持武器，靠近按交互交换，旧武器原地可换回）；③ **生命护符 50 金币**（+15 最大生命并立即回 15 HP）。每件商品本店限购 1 次，售出后牌子显示「已售罄」；不支持刷新商品 | 否（买完即空） |"
        }
      ],
      "absentChecks": [],
      "absentInQuote": [
        {
          "refKey": "right",
          "needle": "perShopLimit",
          "meaning": "content 的 shopItems 项只写 slotTile/itemId/price，不写限购次数字段（限购在 tuning 的 perShopLimit 字段）"
        }
      ],
      "reproduce": "python -B 分别读取 tuning-v0.1.json[\"lootAndShop\"][\"shopItems\"]（每项键 id/name/price/effect/perShopLimit）与 content-f1.json[\"templates\"][13][\"shopItems\"]（每项键 slotTile/itemId/price），对比商品标识键名 id 与 itemId 及是否含 perShopLimit。",
      "suggestion": {
        "preferred": "（留白不裁定：由主理人决定是否补充及如何补充）",
        "change": "只登记不裁定：tuning 的 `lootAndShop.shopItems`（键 `id`、`perShopLimit`）与 content 的 `shop_01.shopItems`（键 `itemId`、`slotTile`）数值当前一致（25/40/50），但限购次数只在 tuning、货架格子只在 content，未定义程序扣费时应以哪一份为唯一权威源及价格变动时如何同步；同理 `chestReward` 只在 content 有 `draftsOnOpen`/`draftPool` 机读对象，tuning 无对应独立键。是否统一以其中一处为准由主理人决定。",
        "downstreamImpact": "#12 建议扣费限购读 tuning `lootAndShop.shopItems` 与货架位置读 content `shopItems`（或反之，但需程序内部固定映射）；#15 当前按 25/40/50 与限购 1 次验收两端均不会分歧。",
        "verdict": "留白未定义，仅登记不裁定"
      },
      "downstreamImpactSummary": "#12 商店限购与扣费的字段映射（id 与 itemId 键名不同）；#15 当前按一致价格验收。",
      "narrativeNote": "",
      "measuredNow": {
        "tuningShopItems": [
          {
            "id": "shop_heal",
            "name": "回血药剂",
            "price": 25,
            "effect": "回复40 HP（满血不可购买）",
            "perShopLimit": 1
          },
          {
            "id": "shop_weapon",
            "name": "武器箱",
            "price": 40,
            "effect": "随机掉落1把非当前手持武器，靠近按交互交换",
            "perShopLimit": 1
          },
          {
            "id": "shop_charm",
            "name": "生命护符",
            "price": 50,
            "effect": "+15最大生命并立即回复15 HP",
            "perShopLimit": 1
          }
        ],
        "contentShopItems": [
          {
            "slotTile": [
              6,
              2
            ],
            "itemId": "shop_heal",
            "price": 25
          },
          {
            "slotTile": [
              10,
              2
            ],
            "itemId": "shop_weapon",
            "price": 40
          },
          {
            "slotTile": [
              14,
              2
            ],
            "itemId": "shop_charm",
            "price": 50
          }
        ],
        "chestReward": {
          "chestTile": [
            9,
            4
          ],
          "draftsOnOpen": 1,
          "draftPool": "rare",
          "openInteractionRadiusPx": 32
        }
      }
    },
    {
      "id": "S-06",
      "category": "规格留白未定义",
      "severity": "一般",
      "title": "display_scale 缩放字段只出现在素材 manifest（38/70 项声明，32 项未声明），八份核心规格均未定义其含义、缺省值及与 eliteVariant.radiusMult 是否叠乘",
      "dimension": "数值",
      "relatedDimensions": [
        "敌人字段",
        "键名"
      ],
      "blocks12or15": "需先裁定",
      "blocks12or15Reason": "对 #15 不直接阻断战斗通关，但若 #12 同时按 manifest 的 `display_scale: 1.25` 和 core/content 的 `eliteVariant.visualRule`（精灵绘制放大 radiusMult=1.25 倍）做绘制缩放，精英精灵会被放大 1.25×1.25=1.5625 倍而碰撞半径只放大 1.25 倍（视觉大于碰撞体约 0.25 倍基础半径）。",
      "left": {
        "file": "docs/design/content-f1.json",
        "locator": "eliteVariant",
        "quote": "{\n    \"hpMult\": 3.0,\n    \"damageMult\": 1.3,\n    \"radiusMult\": 1.25,\n    \"speedMult\": 1.05,\n    \"xp\": 25,\n    \"bonusGold\": 15,\n    \"guaranteedHealOrb\": 1,\n    \"sameKindMaxPerWave\": 3,\n    \"maxAliveEnemies\": 12,\n    \"applicableBaseEnemiesF1\": [\n      \"slime\",\n      \"skeleton_archer\"\n    ],\n    \"hpFormula\": \"round(baseHp * hpMult * floorHpMult(floor))\",\n    \"damageFormula\": \"round(baseAttackDamage * damageMult * floorDmgMult(floor))\",\n    \"floorHpMult\": \"1 + 0.30 * (floor - 1)（F1 = 1.0）\",\n    \"floorDmgMult\": \"1 + 0.12 * (floor - 1)（F1 = 1.0）\",\n    \"radiusPxFormula\": \"baseRadiusPx * radiusMult\",\n    \"speedPxFormula\": \"baseSpeedPx * speedMult\",\n    \"xpRule\": \"精英自身经验固定为 xp(25)，替代原基础经验；附随小怪按各自基础经验\",\n    \"visualRule\": \"精灵绘制放大 radiusMult 倍并切换精英调色板，AI 状态机复用原普通敌人\"\n  }"
      },
      "right": {
        "file": "docs/design/flow-ui-f1.json",
        "locator": "enemySprites",
        "quote": "{\n    \"slime\": { \"idle\": [\"assets/pixel/enemies/slime_0.png\", \"assets/pixel/enemies/slime_1.png\"], \"frameMs\": 300 },\n    \"bat\": { \"idle\": [\"assets/pixel/enemies/bat_0.png\", \"assets/pixel/enemies/bat_1.png\"], \"frameMs\": 300 },\n    \"skeleton_archer\": { \"idle\": [\"assets/pixel/enemies/skeleton_0.png\", \"assets/pixel/enemies/skeleton_1.png\"], \"frameMs\": 300, \"note\": \"美术素材 enemy 字段为 skeleton，对应 tuning 的 skeleton_archer\" }\n  }"
      },
      "extraRefs": [
        {
          "file": "docs/design/tuning-v0.1.json",
          "locator": "eliteVariant",
          "quote": "{\n    \"hpMult\": 3.0,\n    \"damageMult\": 1.3,\n    \"radiusMult\": 1.25,\n    \"speedMult\": 1.05,\n    \"xp\": 25,\n    \"bonusGold\": 15,\n    \"guaranteedHealOrb\": 1,\n    \"sameKindMaxPerWave\": 3,\n    \"maxAliveEnemies\": 12\n  }"
        }
      ],
      "absentChecks": [
        {
          "file": "docs/design/flow-ui-f1.json",
          "needle": "display_scale",
          "meaning": "flow-ui-f1.json 全文未出现 display_scale 字段"
        },
        {
          "file": "docs/design/tuning-v0.1.json",
          "needle": "display_scale",
          "meaning": "tuning-v0.1.json 全文未出现 display_scale 字段"
        }
      ],
      "absentInQuote": [
        {
          "refKey": "right",
          "needle": "display_scale",
          "meaning": "flow 的 enemySprites 字典只给 idle 帧路径和 frameMs，不引用素材的 display_scale"
        }
      ],
      "reproduce": "python -B 读取 assets/pixel/manifest.json 的 assets 数组，统计含 display_scale 的项数（38/70）与分布（1→13 项、1.25→4 项、2→21 项），查看 display_scale=1.25 的 4 个 path（slime_elite 与 skeleton_archer_elite 的 0/1 帧）；再检索八份核心规格文件中 display_scale 出现次数（均为 0），对照 content-f1.json eliteVariant.visualRule。",
      "suggestion": {
        "preferred": "（留白不裁定：由主理人决定是否补充及如何补充）",
        "change": "只登记不裁定：需由主理人明确两点后再开卡（本卡不改文件）：(1) 程序绘制精灵时是否读取 manifest 的 `display_scale`，缺省值是 1 还是按素材 width/基础精灵 16 px 换算；(2) 若读取 `display_scale`，content-f1 `eliteVariant.visualRule` 的「精灵绘制放大 radiusMult 倍」是否仍然执行，还是规定「碰撞半径乘 radiusMult，精灵绘制只取 manifest 的 display_scale（不叠乘）」。",
        "downstreamImpact": "影响 #12 精灵绘制缩放来源（`drawImage` 目标宽高计算）与精英视觉/碰撞体一致性；#15 若测量精英像素包围盒（预期宽 = 基础宽 × 1.25 而非 ×1.5625）需要以裁定口径为准。",
        "verdict": "留白未定义，仅登记不裁定"
      },
      "downstreamImpactSummary": "#12 绘制精灵缩放因子是否双乘 display_scale×radiusMult；#15 精灵显示尺寸与碰撞半径比例核对。",
      "narrativeNote": "",
      "measuredNow": {
        "displayScalePresentCount": 38,
        "displayScaleMissingCount": 32,
        "displayScaleDistribution": {
          "1": 13,
          "None": 32,
          "1.25": 4,
          "2": 21
        },
        "displayScale125Paths": [
          "assets/pixel/enemies/skeleton_archer_elite_0.png",
          "assets/pixel/enemies/skeleton_archer_elite_1.png",
          "assets/pixel/enemies/slime_elite_0.png",
          "assets/pixel/enemies/slime_elite_1.png"
        ],
        "eliteRadiusMult": 1.25
      }
    }
  ],
  "limitations": {
    "inferences": [
      "D-06 推断：若程序直接按 content 的 elite_01/elite_02 固定 spawns 实例化精英，则 F1 不会出现 bat 精英（推断自静态模板配置，未运行游戏生成 1000 次精英房统计 bat 精英实际出现率）。",
      "S-06 推断：若程序绘制精灵时同时乘 manifest 的 display_scale 与 eliteVariant.radiusMult，视觉尺寸会变成 1.5625 倍基础宽（推断自两份文件字段语义叠乘，未截取实机渲染像素图验证 drawImage 的实际缩放代码路径）。",
      "D-03 推断：若程序 settings 结构按 flow 的 4 个布尔键存储，则 core 的 0–100% 音量调节无法生效（推断自字段类型，未读取 WebAudio/音量增益节点的实时绑定代码验证）。"
    ],
    "needsRuntimeOrProgramConfirm": [
      "程序对 `open_settings` 与 `open_altar` 两个按钮 action 的实际处理分支（是否已在 scene.ts / flowUi.ts 映射到 pause_settings 与程序自绘 ALTAR_BUTTONS，返回按钮是否硬编码返回 pause）需由织码或试炼实机点击确认。",
      "暂停面板「返回标题」（pause_title_btn）在程序当前实现里到底是直接 `state=title` 丢弃，还是已经过 `settleDeath('abandoned')` 结算了印记，需读程序结算调用或实机断点确认（本卡只读核对规格，不运行游戏）。",
      "game/src/game/tuning.ts 的 swordWaveSpeedPx 当前实测为 360；#12 是否在本报告提交后完成接入改为 330，需试炼在 #15 前用 `getState().patternParams.swordWaveSpeedPx` 实测确认。",
      "Boss fan 与 ring 弹体在程序 scene.ts 中实际使用的碰撞半径（是否读 PATTERN_PARAMS.projectileRadiusPx=3 还是 Boss 专用常量 4）需程序侧或碰撞测试确认。"
    ],
    "uncovered": [
      "未核对美术像素文件的逐像素视觉质量、调色板色值与锚点 anchor 坐标是否画偏（只核对了 manifest 字段值、文件存在性、项数、字节数与哈希）。",
      "未复核 F2–F5 的敌人、层主（熔核巨像、终 Boss 6500 HP）与 F5 补给房的专项数值平衡（flow 与 content-f1 本版范围聚焦 F1）。",
      "未执行性能基准（移动端帧率、32×32 弹体同屏耗时）与真实触屏多点触控手势延迟测试（属 #15 实机范畴）。",
      "未逐条核对 `docs/art/` 下美术规范文档正文（#3 规格 384×216 冲突已由 lead 另行裁定不跟随；本报告只用 manifest.json 的 display_scale 与 art-requests-f1 字段作旁证）。"
    ]
  }
}
```
