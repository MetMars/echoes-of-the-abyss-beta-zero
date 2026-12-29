# 《深渊回响》第三轮：角色系统 + 字母「封号」技能 + 撒币枪 + 三波/地刺 + 百万富翁与隐藏 Boss 吝啬鬼 + 新祝福 + 角色/武器 UI 改版 QA 报告（2026-12-28）

交付物：`deliverables/eota-v2-single-optimized.html`（501,051 B，sha256 `a79d3f8550851dd8b1655eefd54c484df889d1fb6539e853cbe396d228c70859`，203 张 PNG 全内联）
dist：`game/dist/index.html`（2.08 kB）+ `assets/index-BGPua_3A.js`（404,147 B，sha256 `4b5df28e1f74cef96e1ac68f3ce90f9ddb22c645fb132b482a1b740f87a9e2af`）+ `assets/index-Cps2Ue8I.css`（19,666 B，sha256 `2ebbc26874d969e794213513a5bf15bf12d76b657093a09def0061cbe02b3bb2`）+ `manifest.json`（84,641 B，sha256 `7aeb13726b7b263a3798e7ab3c867a4fbd2b13b47c29b93f4bd02f4425cbc7c7`，203 条）

## 1. 需求 → 实现对照

| 用户需求 | 实现 |
| --- | --- |
| 优化美术设计，角色与武器的 UI 重新设计 | 武器选择卡：4 张 64×32 像素横幅 `ui/weapon_banner_<id>.png`（卡内总高与卡片矩形不变，门禁钉死的卡片几何逐像素不变）；新增角色选择条（头像在左 + 名称/技能两行文案，无 id 以免动到 weaponSelect 屏 6 个规格 id）；新增 HUD 技能条（图标 + 名称 + 进度条，可点击施放，无 id）。主角换新素材 `hero3_*`（原创橙色方块吉祥物）/ `hero4_*`（金币人）各 9 帧 |
| 联网搜热门肉鸽设计并新增祝福 | 走独立数据模块 `game/src/data/blessings-extra.json`（`x_` 前缀 7 张），运行时与冻结 `content-f1.json` 的 21 张合并；`drawDraftChoices` 增加前置条件过滤（`reqBlessing` / `reqWeaponLevel`）。见第 2 节 |
| 房间的小怪至少三波 | 新模块 `game/src/game/waves.ts`：`MIN_ROOM_WAVES = 3`，`ensureMinWaves(base, tpl)` 在运行时把不足 3 波的战斗房补齐（只取非精英组，第二组按列镜像，只落 `.` 格，`onWaveCleared` + `delaySec: 1.2`）。普通房 R1 / 精英房 R3 实测各 3 波并清房（p18）；双精英房实测 `wavesSpawned=3`（v2-13）；Boss 房实测 `wavesSpawned=0`（p22：Boss 房不跑模板波次，Boss 本体与 `bossSummon` 的 `onBossSkillOp` 增援逻辑未改动） |
| 房间新加地刺 | 新模块 `game/src/game/spikes.ts`：收起 1.6s → 预警 0.7s → 弹出 1.1s 循环，伤害 12、命中半径 7 + 玩家半宽；普通 4 / 精英 3 / 双精英 3 / Boss 2 根，间距 ≥2 格，按 roomId 哈希确定性选格并避开 S/E 出生格、Boss 出生格、传送门格及相邻格；只伤玩家，只在战斗态循环，清房永久收起；三态新素材 `tiles/spike_*.png` |
| 单局金币超过 1000 获得成就「百万富翁」+ 隐藏 Boss「吝啬鬼」（泼洒金币） | 按问卷确认口径**当前持有金币 > 1000（严格大于）**：1000 不触发、1001 触发；成就写存档 `achievements` 并弹 DOM toast「成就达成 · 百万富翁」。商店房隐藏门格 `[17,8]` → 世界 (280,156)，交互半径 30，**只在金币 > 1000 且未击败吝啬鬼且金币人未解锁时出现**；独立金库房 `H0`（`miser_vault`，20×10）里是吝啬鬼：HP 900、二阶段 50%、扇形 7/9 发、环形 12/16 发、金币雨 3/5 圈、返回传送门 `[10,6]`、奖励 50 金 |
| 新增角色系统：原始角色采用吉祥物格式，技能「代码攻击」用字母攻击，敌人「封号」5 秒 | `game/src/game/characters.ts`：`mascot`（原创橙色方块像素小人）+ `coinman`。`SKILL_CODE`：5 发字母弹 `C/O/D/E/S`、扇形 36°、速度 210、伤害 14、冷却 10s；命中后 `banTimer = 5s`，封号期间不能移动也不能攻击，头顶用系统字体绘制中文「封号」（普通怪与 Boss 都按原话 5 秒）。键盘 `C` 在武器选择屏切角色、`K` 施放技能 |
| 击败吝啬鬼获得新角色「金币人」，技能「撒币枪」消耗自己金币持续 6 秒 | 击败后写存档 `unlockedCharacters: ['mascot','coinman']` 并弹解锁提示，之后永久可选。`SKILL_COIN`：持续 6s、每 0.08s 一发、每发消耗 1 金币、速度 260、伤害 9、冷却 14s；金币耗尽即停；金币弹素材 `projectiles/coin_0/1.png` |

## 2. 联网调研与新祝福（新数值只写在独立数据模块）

调研来源（当前环境 `web_fetch` 直取页面失败，以下引用基于检索摘要，未能逐页正文核对）：

- Hades 2 双生祝福：前置祝福才进池、需有 fallback —— https://www.switchbladegaming.com/hades-2/boon-combos/
- Vampire Survivors 进化/加算封顶 —— https://twinfinite.net/guides/vampire-survivors-evolution-chart/
- 20 Minutes Till Dawn 协同：两张升级解锁第三张、带取舍代价 —— https://gamerant.com/20-minutes-till-dawn-synergies-upgrade-combinations
- 肉鸽机制综述 —— https://www.playpk.com.cn/forum/2025rgyxgmroguelikeyroguelitedssbyyxzzh

据此新增 7 张祝福（`blessings-extra.json`，均为 `x_` 前缀，不触碰 `content-f1.json` 与 `tuning.blessings` 冻结池）：

| ID | 名称 | 池 | 星 | 效果 | 设计参考 |
| --- | --- | --- | --- | --- | --- |
| `x_glass_cannon` | 玻璃大炮 | common | 2 | 伤害 +40%/星，受伤 +25%/星 | 20MTD 取舍代价 |
| `x_frenzy_tempo` | 狂热节奏 | common | 3 | 攻速 +18%/星，受伤 +8%/星 | 20MTD 取舍代价 |
| `x_greed_blood` | 贪婪之血 | common | 3 | 每只小怪多掉 1 金/星，生命上限 −10/星 | 与「百万富翁」经济线联动 |
| `x_skill_reflux` | 技能回流 | common | 2 | 角色技能冷却 −25%/星 | 新角色系统联动 |
| `x_compound_purse` | 复利钱袋 | rare | 1 | 每持有 100 金伤害 +5%，上限 +50% | 金币驱动（`scaledByGold`） |
| `x_echo_wave` | 回响剑波 | rare | 1 | 前置 `r_sword_wave`；额外再发一道剑气波，伤害 ×1.6 | Hades 2 双生前置 |
| `x_abyss_temper` | 深渊淬火 | rare | 1 | 前置武器 Lv.4；武器伤害 ×1.25，弹道穿透 +1 | VS 进化（武器 + 被动） |

`blessings.ts` 新增统计项 `damageTakenPct / coinBonusFlat / skillCdPct / compoundPer100 / compoundCap / temperMult / echoWaveStar / echoWaveDamageMult / echoWaveExtra` 与新 op `scaledByGold / weaponTemper / echoWaveProjectile`。

## 3. 其他新数值（新模块单一来源）

- `characters.ts`：`SKILL_CODE`（5 发、36°、210px/s、伤害 14、冷却 10s、封号 5s）；`SKILL_COIN`（6s、0.08s/发、1 金/发、260px/s、伤害 9、冷却 14s）。冷却受 `x_skill_reflux` 影响（`skillCooldownTotal` 下限 ×0.25）。
- `waves.ts`：`MIN_ROOM_WAVES = 3`；合成波只取模板中非精英组、第二组按列镜像、只落 `.` 格（不压 S/E/C/Boss 格），`trigger: onWaveCleared` + `delaySec: 1.2`。实测：普通 R1 / 精英 R3 各 3 波并清房（p18）、双精英 R4 `wavesSpawned=3`（v2-13）；Boss 房（1-3 R4）`wavesSpawned=0`、只有 Boss 本体（p22），Boss 本体与 `bossSummon` 的 `onBossSkillOp` 增援逻辑不经 `ensureMinWaves`，未受影响。
- `spikes.ts`：见第 1 节。
- `miser.ts`：`MISER_ROOM_ID='H0'`、`MISER_GOLD_THRESHOLD=1000`、`ACHIEVEMENTS.millionaire`、`MISER_TEMPLATE`（20×10 金库）、`MISER`（hp 900、二阶段 50%、扇形 7/9、环形 12/16、金币雨 3/5 圈、返回传送门 `[10,6]`、奖励 50 金）、`HIDDEN_DOOR`（`[17,8]`，交互半径 30）。

## 4. 素材

- 新增 43 张：`hero3_*` 9、`hero4_*` 9、`spike_*` 3、`hidden_door_0/1` 2、`miser_*` 3、`proj_coin_0/1` 2、`icons/char_*/skill_*` 4、`ui/weapon_banner_*` 4、新祝福图标 `icons/blessing_x_*` 7；manifest 共 **203 条 / 203 张 PNG**。
- `check_baseline.py`：37 张旧 PNG 差异 **0**；`verify_pixel_assets.py`：203 张 **0 失败**；`scripts/verify-dist-assets.mjs`：**8/8 PASS**（dist 203 PNG === manifest 203，逐文件哈希一致；`icons/weapon_*` 4/4 与源文件逐字节一致）。
- 运行时预载 146/146 loaded、failed 0、missingInManifest 空（其余 57 条走 `spriteUrl` 直链给 DOM 与单文件内联表）。

## 5. 顺带修复的缺陷（本轮探针暴露，均已回归）

1. **金库房 H0 导致每帧 pageerror**：`game/src/audio/gameAudio.ts` `resolveMode()` 里 `isCombatRoom(scene.currentRoomId)` 未守卫，`roomNode('H0')` 抛 `flow-ui-f1.json 缺少房间节点: H0`。修复：`if (scene.inMiserRoom) return layerIdx === 3 ? 'layer3' : layerIdx === 2 ? 'layer2' : 'layer1';`。
2. **角色解锁 / 切换角色 / 技能冷却不重绘**：`flowOverlay.ts` `bootFlowOverlay()` 的变化签名缺少 `characters` 与 `skill`。修复：签名加入 `characters`（id:unlocked+selected）与 `skill`（id、ready、冷却/持续 0.1s 量化、reason）。
3. **角色卡技能行被裁切**：竖排（16px 头像 + 两行文案）放不进 46px 条高。修复：改为横向布局 `.dom-char-card{flex-direction:row}` + `.dom-char-text` 两行文案列，锁定文案缩短为「击败吝啬鬼后解锁」。探针 p21 实测 1280×720 与 375×667 下 `overflowX/Y=false`、文本 `clipped=false`。

> 另：p18 首轮「角色卡空白」实为无头浏览器 rAF 起步慢（前 600ms 只跑了 3 帧），非产品缺陷；探针已改为等待卡片文本非空后再断言。

## 6. 门禁/校验脚本的最小放宽（逐条，均因与新需求直接冲突）

| 文件 | 原断言 | 改动 | 原因 |
| --- | --- | --- | --- |
| `game/scripts/content6.mjs` | 草稿候选必须来自冻结 21 张；清 2 波即清房；清房奖励/升级/击杀数精确等于旧值 | 新增 `RUNTIME_POOL`（冻结池 ∪ 新增 7 张，冻结 `POOL` 不动）；普通/精英房驱动改为逐波清到清房；`ROOM_CLEAR_REOPEN` 增加 `waves >= 3`；`ROOM_CLEAR_XP_LEVEL_DRAFT`、`ELITE_ROOM_CLEAR_REWARD` 的 xp/gold/level/drafts/blessings 改 `>=`；`KEYBOARD_FULL_ROOM_CLEAR` kills 改 `>=` | 新祝福并入池、战斗房至少 3 波 |
| `game/scripts/flow10.mjs` | `commonPoolIds`/`rareIds` 必须恰为冻结池 | 读 `src/data/blessings-extra.json` 的 `EXTRA_ITEMS`，改为「冻结池 ∪ 新增祝福」 | 同上 |
| `game/scripts/verify-v2-13.mjs` | 双精英房 `wavesSpawned !== 1` 判失败 | 改为 `wavesSpawned < 3` 判失败 | 双精英房也补齐到 3 波 |
| `game/scripts/verify-v2-02.mjs` | 祝福图标数恰为 21；武器卡图标槽 32×32、img 32×32 且 src 含 `icons/weapon_<id>.png` | 冻结图标数改为「排除 `icons/blessing_x_` 后恰为 21」（全部仍须 16×16）；武器卡改为断言 64×32 横幅槽 + 64×32 img + src 含 `ui/weapon_banner_<id>.png` + pixelated + naturalWidth>0（尺寸取 manifest `ui_banner`） | 新增 7 张祝福图标；武器卡 UI 改版 |
| `game/scripts/verify-v2-16-weapon-icons.mjs` | 断言 `img.dom-card-icon`（`icons/weapon_<id>.png`，natural 16×16、attr 32×32），网络字节比对图标源文件 | 断言对象改为 `img.dom-weapon-banner`（`ui/weapon_banner_<id>.png`，natural 64×32、attr 64×32），网络字节比对改为横幅源文件，新增 `V2_16_MANIFEST_WEAPON_BANNERS`；其余（可见/可点/解码/像素非空/截图非空/旧替代素材零引用/0 运行时错误）不变 | 同上（静态检查 `WEAPON_ICON_PATHS`、manifest 4 条 `weapon_*` 图标仍在，原样保留） |
| `game/scripts/verify-v2-17-stairs-interact.mjs` | `fightToClear` 在「当前存活敌人清空」即退出 | 改为逐波清到 `room.phase === 'cleared' || roomCleared`（上限 600 轮） | 双精英房 3 波，第 1 波清空不等于清房 |
| `docs/qa/v2-single-html/verify_single_html_v2.mjs` | `SH_MANIFEST_COUNTS_AGREE` 要求 `deploy/manifest.json` PNG 数 === 当前清单 | 改为 dist PNG === assets manifest === inline map，且 `deploy/manifest.json`（冻结 84 张）≤ 当前清单（`deploy/` 不改） | 素材扩到 203 张，deploy/ 为冻结副本 |

未改动：`docs/design/*`、`deploy/`、`eota-v2-single.html`、`eota-v2-single-stairsfix.html`、`eota-v1-single.html`；`content-f1.json` / `tuning-v0.1.json` / `flow-ui-f1.json` 均未改。

## 7. 校验结果（全部在最终代码 / 最终 dist / 最终单文件上重跑）

| 套件 | 结果 |
| --- | --- |
| `npm run verify`（`game/artifacts/health/verify-final-round3.log`） | **243 PASS / 0 FAIL，VERIFY=PASS** |
| 12 门禁 `run-gates.mjs`（`gates-final2-round3.log`） | **12/12 exit 0 / fail 0，合计 255 项 PASS**：v2-02 11、v2-04 17、v2-05 17、v2-06 12、v2-08 41、v2-13 23、v2-14 20、v2-15 8、v2-16 23、v2-17 57、dual-end-smoke 20、self-verify-fixes 6 |
| `scripts/verify-dist-assets.mjs` | **VERIFY_DIST_ASSETS=PASS**，8/8 |
| 单文件离线校验 `verify_single_html_v2.mjs`（`single-verify-round3.log`） | **45 PASS / 0 FAIL，SINGLE_HTML_V2_VERIFY=PASS**（SHA256=a79d3f85… BYTES=501051；内联 203 张、JS/CSS 与 dist 逐字符相等、仅自身请求 1 次、0 运行时错误） |
| 实机探针 `p18.mjs`（本轮新增，`p18-report.json` / `p18-round3c.log`） | **24 PASS / 0 FAIL**，11 张截图 |
| 窄屏/宽屏角色卡探针 `p21.mjs` | 1280×720 与 375×667：角色卡无横向/纵向溢出、技能行未裁切 |
| 旧探针 `p14.mjs` | **45 PASS / 0 FAIL** |
| 旧探针 `p15.mjs` | **9 PASS / 0 FAIL** |
| 旧探针 `p17.mjs` | **51 PASS / 0 FAIL** |
| 素材校验 | `check_baseline.py` 差异 0；`verify_pixel_assets.py` 203 张 0 失败 |

### p18 覆盖要点（24 项）

- 角色/武器 UI：2 张角色卡（吉祥物 selected、金币人 disabled「金币人（未解锁）」+「击败吝啬鬼后解锁」）；4 张武器横幅；weaponSelect 面板内 `[id]` 仍恰 6 个。
- 三波：R1 / R3 各 `maxWaves=3` 且 `cleared=true`。
- 地刺：R1 共 4 根；非战斗态全 `retracted`；采样到一个完整周期的 `retracted/warn/out` 三相位；踩中 out 相位 `sourceType=spike / sourceKind=trap / amount=12`。
- 代码攻击：5 发字母弹（`ownerType=skill_code`）；冷却中二次施放被拒（`cast2=false, cooldownLeft≈4.87`）。
- 封号：对 Boss（abyss_warden）实测 `banTimer=5`、持续 **5.0167s** 后解除；封号期间位移 0.16px、0 发敌弹；普通怪同样生效（`banned mobs=1`）。
- 成就：1000 金不触发、1001 触发 `millionaire` 并写存档；toast 文案「成就达成 · 百万富翁 / 单局持有金币超过 1000」可见。
- 隐藏门：≤1000 不可见、>1000 可见，坐标 (280,156)、交互半径 30。
- 金库：经门进入，吝啬鬼 HP 900/900；观测到 7 发金币弹 + 3 个红圈；击败后 `unlockedCharacters=['mascot','coinman']` 写入存档、金币 +50；返回传送门回到商店房 R5，且此后隐藏门封印。
- 撒币枪：切金币人后施放 `activeLeft=6`；6 秒内花 76 金（500→424），结束后 `activeLeft=0`；金币只剩 5 时再施放只花 5 金即停（`brokeGold=0, brokeActive=0, goldSpent 增量=5`）。
- 新祝福：`x_glass_cannon` 生效（`damagePct=0.4, damageTakenPct=0.25`）；三选一观测到 `x_greed_blood / x_skill_reflux / x_glass_cannon / x_frenzy_tempo`；前置门控：未持有 `r_sword_wave` 时 `x_echo_wave` 出现 0 次，持有后 15 次。
- 资源与错误：预载 146/146；`NO_PAGE_ERRORS` 通过（金库房 30+ 帧 0 pageerror）。

## 8. 截图清单（`docs/qa/round3-2026-12-28/`，13 张）

`01-weapon-select.png`（p18 重跑已覆盖为修正后版本，与 13 相同）、`02-spikes.png`、`03-ban-label.png`、`04-coin-gun.png`、`05-achievement-toast.png`、`06-hidden-door.png`、`07-miser-fight.png`、`08-miser-defeated.png`、`09-draft-extra-blessing.png`、`10-mascot.png`、`11-coinman.png`、`12-weapon-select-375x667.png`、`13-weapon-select-1280x720.png`。

已目检：`13-weapon-select-1280x720.png`（4 张武器横幅 + 角色条两行文案完整）、`12-weapon-select-375x667.png`（2×2 卡片 + 角色条不裁切）、`03-ban-label.png`（敌人头顶红色中文「封号」可辨，旁有 ASCII BAN 浮字）、`07-miser-fight.png`（金帽法师造型的吝啬鬼在场上，玩家被金币弹打中 −10）、`08-miser-defeated.png`（MISER DOWN / ROOM CLEAR + 金币爆散 +「返回商店」传送门）、`10-mascot.png`（橙色方块吉祥物与弹出态地刺）、`11-coinman.png`（金币人 + 技能条「撒币枪 [K]」）、`04-coin-gun.png`、`06-hidden-door.png`。

## 9. 口径与已知限制（如实说明）

- 成就与隐藏门统一按**当前持有金币 > 1000（严格大于）**，花掉后回落、门随之隐藏（问卷确认口径）。
- 封号按原话对普通怪与 Boss 都是 5 秒，未对 Boss 缩短。
- 吉祥物为**原创橙色方块像素小人**，不照搬 Claude 官方图形素材。
- 隐藏门为一次性：击败吝啬鬼 / 已解锁金币人后不再出现。
- 三波补齐只作用于普通 / 精英 / 双精英房；Boss 房实测 `wavesSpawned=0`（不跑模板波次），Boss 本体与增援逻辑未改。
- 联网调研引用基于**检索摘要**，当前环境 `web_fetch` 直取页面失败，未能核对页面正文。
- `deploy/` 保持冻结（84 张 PNG），单文件校验的 manifest 计数按「冻结副本 ≤ 当前清单」处理。
- 无头浏览器 rAF 起步偏慢：所有 DOM/overlay 断言均在等待目标文本或面板可见后采样，不依赖固定短延时。
