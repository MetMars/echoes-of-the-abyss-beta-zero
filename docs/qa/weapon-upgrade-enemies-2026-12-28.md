# 《深渊回响》武器强化 + 铁匠 + 武器皮肤 + 新怪 + Boss 名 + 主角外观 QA 报告（2026-12-28）

交付物：`deliverables/eota-v2-single-optimized.html`（439,714 B，sha256 `d572f7f1ab7b1db2f2e8e13e4fd46a09d89070c0ba04b4552a0943bc71969dae`，160 张 PNG 全内联）
dist：`game/dist/index.html`（2,083 B）+ `assets/index-DOFJfE5m.js`（363,335 B，sha256 `59141cd71f6811197e775feae52dab3d702c0d1e36db80a5369cb535b3bfbed5`）+ `assets/index-2ekUAx3x.css`（17,252 B，sha256 `8cc3011a809664b253beb5faa935878fe8cc99953c08486b20a89357e5fa3381`）+ `manifest.json`（65,495 B，sha256 `218cde7685df9baee352cd7fad1c690ac9aafed8b403d99d65177118e5729b08`）

## 1. 需求 → 实现对照

| 用户需求 | 实现 |
| --- | --- |
| 新增武器升级机制 | 新模块 `game/src/game/weaponUpgrade.ts`：Lv.0~Lv.4 共 5 档；费用 25/45/70/100；伤害倍率 1.00/1.15/1.30/1.50/1.75。每把武器独立等级表 `scene.weaponLevels`，局内保留、`restart()` 清零；倍率只乘在武器本体伤害（近战 baseDmg、远程弹伤害、武器命中追加、剑波、法杖溅射），`dash_blast`/`dash_slash` 不乘。Lv.0 逐值等于旧版（倍率 1、斩击配色沿用 `#f4f6fb`/`#c8d4e6`），旧门禁与旧探针不受影响 |
| 商店里添加工匠 | shop_01 固定格 `BLACKSMITH_TILE=[15,5]` → 世界像素 (248,108)：距出生 S(72,108) 176px、地面武器位 (168,92) 82px、最近货架 (232,60) 50.6px，均在 32px 交互半径外。NPC 用新素材 `npcs/blacksmith.png`，呼吸浮动 + 底部招牌 + 靠近金框/E 气泡。商店面板新增标签页「货架 · 补给 / 铁匠 · 强化」（`.shop-tabs/.shop-tab`）；靠近铁匠按 E 默认打开 forge 标签、靠近货架默认 goods。键盘：`F` 强化、`Q`/`Tab` 切标签、`1/2/3` 买货、`Esc/E` 关闭。`overlay` 仍只有 `'shop'`，面板内切换 tab |
| 每升一级武器皮肤改变（参考泰拉瑞亚） | 4 把武器 × 5 档 = 20 张手持皮肤 `weapons/<id>_t0..4.png`（manifest kind=weapon，role `wskin_<id>_<tier>`）；铁匠面板 5 格皮肤条（current/owned/locked），图标与手持渲染取 `weaponSkinKey(weaponId, level)`；主角手持武器用该皮肤绘制（攻击 3 帧推进 +2/+7/+3px），地面待交换武器按其自身等级绘制，近战斩击配色随档位变化（Lv1 冰蓝 / Lv2 星青 / Lv3 赤金 / Lv4 深渊紫）。截图 `hero-lv0..lv4-idle.png`、`hero-lv0/lv4-attack.png` 可见逐档换皮 |
| 更新小怪种类 | 新怪 3 种（素材、AI、预警、弹幕、命中文案均新增）：`charger` 裂隙兽（大层 2）、`shaman` 暗语祭司（大层 3）、`turret` 晶石守卫（大层 3）。AI 仅对 `fromRoster=true` 的名册怪启用，`debug.spawnEnemy` 生成的旧占位怪仍走旧逻辑（门禁夹具安全） |
| Boss 名称标注对 | `createBoss` 改为取 tuning 的 `def.name`；HUD `drawBossHud` 改为 `drawUiText(ctx, b.name, ...)`。1-3 深渊守卫（abyss_warden）、2-3 熔核巨像（magma_colossus）、3-3 深渊之主（lord_of_abyss），实机截图见 `boss-1-3/2-3/3-3-hud-desktop.png`。Boss 房横幅浮字改 ASCII `BOSS` |
| 角色小人外观优化（参考元气骑士） | 新主角素材 `hero2_*` 9 张（idle_v2 / walk_v2 / attack_v2，攻击帧 24×16），运行时优先 `hero2_*`、缺失时逐帧回退旧 `hero_*`；旧 `hero_*` 素材不覆盖（基线哈希不变） |

## 2. 新玩法数值来源（均写入新模块 / 注释，不改冻结设计文档）

- `weaponUpgrade.ts`（单一来源）：
  - Lv.0 粗制：费用 25，倍率 ×1.00
  - Lv.1 精锻：费用 45，倍率 ×1.15
  - Lv.2 星纹：费用 70，倍率 ×1.30
  - Lv.3 赤金：费用 100，倍率 ×1.50
  - Lv.4 深渊：满级，倍率 ×1.75（总花费 240 金币）
- `scene.ts` 自定常量：`TURRET_RANGE_PX = 168`（tuning 的 `burst_shot` 无射程字段）；shaman 起手判定 `dist <= maxPref + 15`（170+15=185px）；shaman 扇形角步长 `spreadDeg/(n-1)`（3 发 = −20°/0°/+20°）；turret 弹伤取 `e.attackDamage`。
- 名册替换规则（确定性，仅非精英）：大层 2：`typeId==='slime' && (spawnIndex + positions.length) % 3 === 0` → `charger`；大层 3：`(waveIndex*3 + spawnIndex) % 2 === 1` 时 `slime→shaman`、`skeleton_archer→turret`；大层 1 不替换。已离线覆盖校验：大层 2/3 全部 8 个战斗模板均至少 1 组新怪；实机：2-1 R1 w0 = charger×2；3-1 R1 w0 = turret×1，w1 = shaman×3；1-1 R1 w0/w1 无新怪（回归项）。
- 敌人攻击力沿用 `scene.ts createEnemy` 既有规则 `attackDamage = max(1, round(atk.damage * stage.dmgMult))`（`stage.dmgMult` 来自冻结的 floors-v2-content，非本轮新增）：tuning 的 charger 16 / shaman 9 / turret 11 经既有小关缩放后，实机 2-1 charger 为 19、3-1 shaman 为 12、3-1 turret 为 15；探针按实际 `attackDamage` 断言（不硬编码 tuning 原值）。

## 3. 素材

- `assets/pixel/manifest.json` 160 条 = 原 122 + 新 38：4 武器×5 档 20、hero2 9、新怪 `charger_neon/shaman_rain/turret_rain`（各 2 帧）6、弹 `orb_shaman/bolt_turret` 2、铁匠 1。
- `check_baseline.py` 37 张旧 PNG 哈希差异 0；`verify_pixel_assets.py` 160 张通过；`scripts/verify-dist-assets.mjs` 8/8 PASS（dist 160 PNG === manifest 160，逐文件哈希一致）。
- 运行时 SpriteBank 按 `entryToKeySpec()` 注册并预载 118 键（`getStatus().total = specs.length = 118`），loaded 118 / failed 0 / missingInManifest 空；manifest 160 条中其余 42 条不建 SpriteBank 键，仅经 `spriteUrl` 直链给 DOM `<img>` 与单文件内联表使用（单文件静态检查 inline map = 160）。门禁 flow10 另行钉死的 10 个延后键（`boss_cast_0`、`proj_wave_sword`、`vfx_burn_0/1`、`vfx_frost_mark`、`vfx_explosion_0/1/2`、`vfx_shatter_0/1`）已全部登记在 `assets.ts` 并通过 `FLOW10_DEFERRED_PNGS_NOT_FAKED`。

## 4. 顺带修复的引擎问题（实机探针暴露）

`scene.ts` `updateProjectiles`：玩家被敌弹打死后 `damagePlayer→beginDying()` 以及房间清场 / Boss 阶段切换 / Boss 击杀会把 `this.projectiles` 过滤后重新赋值，旧代码继续按原下标 `this.projectiles[i]` 取值会在 `steerHomingProjectile` 抛 `TypeError: Cannot read properties of undefined (reading 'homingActive')`。新怪 shaman 的 3 发扇形弹幕显著提高了触发概率。修复：改为对 `this.projectiles.slice()` 快照倒序遍历 + 按对象身份 `indexOf/splice` 移除，语义等价、对数组重排免疫。p17 新增回归项 `DEATH_BY_PROJECTILE_NO_EXCEPTION`：3-1 波 1 三名 shaman 同屏，致死帧前有 9 发敌弹在飞，玩家被 shaman 弹（12 伤害）打死 → 无异常、正常 dying→death（48 帧）。

## 5. 校验结果（全部在最终代码 / 最终 dist / 最终单文件上重跑）

| 套件 | 结果 |
| --- | --- |
| `npm run verify`（`artifacts/health/verify-final2.log`） | **243 PASS / 0 FAIL，VERIFY=PASS** |
| 12 门禁 `run-gates.mjs`（`gates-upgrade2.log`，场景修复后） | **ALL_DONE 12**，12 脚本全部 exit 0 / fail 0（合计 254 项 PASS）：v2-02 11、v2-04 17、v2-05 17、v2-06 12、v2-08 41、v2-13 23、v2-14 20、v2-15 8、v2-16 22、v2-17 57、dual-end-smoke 20、self-verify-fixes 6 |
| `scripts/verify-dist-assets.mjs` | **VERIFY_DIST_ASSETS=PASS**，8/8 |
| 单文件离线校验 `verify_single_html_v2.mjs`（`single-verify-final.log`） | **44 PASS / 1 FAIL**；唯一 FAIL 为既有项 `SH_MANIFEST_COUNTS_AGREE`（dist 160 PNG / assets manifest 160 / inline map 160，但冻结的 `deploy/manifest.json` 仍是 84 张旧 PNG；`deploy/` 按要求不可改）。桌面 1280×720 与手机 390×844 的标题、选武器、进战斗、攻击、暂停、设置、结算、重开、仅自身请求、0 运行时错误均 PASS |
| 实机探针 `p17.mjs`（本轮新增，`p17-report.json`） | **51 PASS / 0 FAIL**，26 张截图 |
| 旧探针 `p14.mjs`（商店/UI 翻新/音乐） | **45 PASS / 0 FAIL** |
| 旧探针 `p15.mjs` | **9 PASS / 0 FAIL** |

### p17 覆盖要点（51 项）

- 素材：118/118 loaded、failed 0、missingInManifest 空；无 pageerror / console.error。
- 铁匠与强化：出生点 (160,90) 不自动弹窗；铁匠 (248,108) 位置正确且出生点不在其范围；靠近 (232,108) 只提示不弹窗（`canInteractNow=true, overlay=null, nearIndex=null, nearGround=false`）；真实按 E 打开 forge 标签；面板 Lv.0 内容逐项校验（tier `Lv.0 · 粗制（0/4）`、伤害 `×1.00（+0%） → ×1.15（+15%）`、下一档文案、按钮 `强化 · 25`、5 格皮肤图 complete 且互不相同）；真实点击标签与铁匠标签互切。
- 逐级强化（点击 / `F` 键交替）：Lv1 精锻 −25、Lv2 星纹 −45、Lv3 赤金 −70、Lv4 深渊 −100；每级校验 `weaponLevel`、`weaponLevels.longsword`、`shopBuyCount+1`、`shop.forge` 档名/倍率/下一档费用/按钮文案与禁用态、5 格皮肤状态（current 逐级右移、低位 owned）、关闭-重开默认回 forge；每级关闭面板在空地截取主角手持皮肤（`hero-lv1..4-idle.png`）。
- 满级：按钮 disabled=「已满级」、`data-state=max`、状态文案「已满级」、下一档文案「已达最高档「深渊」：伤害倍率 ×1.75」；点击 / `F` / `debug.upgradeWeapon()` 均被拒，金币与 `shopBuyCount` 不变。
- 伤害倍率：同局同祝福下对史莱姆假人非暴击近战命中，归一化连击倍率与祝福 `damagePct` 后 Lv0 = 22.00、Lv4 = 38.50，**比值 1.75**（±0.015）。
- 等级独立：货架买武器箱（40 金）→ 地面武器出现在 (168,92) → 关闭后按 E 交换 → `weaponLevels.longsword===4` 保留，新武器在铁匠面板为 `Lv.0 · 粗制（0/4）`；靠近货架按 E 默认 goods 标签。
- 金币不足（新开局短弓 0 金）：按钮禁用「金币不足」、`data-state=gold`、状态「金币不足（还差 25 金币）」；点击 / `F` / debug 均不改金币与等级；`Q` 键切标签 goods↔forge。
- Boss 名：1-3 深渊守卫、2-3 熔核巨像、3-3 深渊之主（状态与截图 HUD 均一致）。
- 新怪：2-1 R1 w0 名册 charger×2（裂隙兽，角色名册只含 slime/bat/skeleton_archer/charger）；charger 实测状态序列 windup→charge→chase→windup→charge→stun→chase→windup→charge，冲锋位移实测 240px/s（5 帧 240±1.5，另 1 帧 259.2 为首帧含脱锁位移），命中玩家 `sourceKind=charge`、伤害 = 该层 attackDamage(19)，撞墙进 stun；预警与冲锋截图各 1 张。3-1 R1 w0 名册 turret×1（晶石守卫），实测 windup→burst，最多同时 2 发 turret 弹，弹速 190、伤害 = attackDamage(15)，命中 `sourceType=turret`；w1 名册 shaman×3（暗语祭司），一次开火实测 3 发同帧出现、速度 110、角度 −28.55°/−8.55°/11.45°（间隔 20°，总张角 40°）、伤害 = attackDamage(12)，命中 `sourceType=shaman`；截图见 07~10。
- 大层 1 回归：1-1 R1 w0/w1 全部 `fromRoster=true` 且无 charger/shaman/turret。
- 被敌弹打死不崩（见第 4 节）。
- 手机 390×844 触控（dpr 2）：点标题开始 → 点武器卡 → 传送到铁匠旁出现 `#btn-interact` → 触控打开 forge 面板（tab=forge，`Lv.0 · 粗制（0/4）`）；面板在视口内、`docScrollW<=390`、5 格皮肤与强化按钮都在 dialog 内、按钮高 ≥44px；触控点「强化 · 25」→ Lv.1 精锻、金币 80→55、按钮变「强化 · 45」、皮肤条 current 移到 Lv.1；触控切「货架 · 补给」显示 3 张卡竖排，再切回铁匠（仍为 Lv.1），点关闭回 HUD；0 运行时错误。

## 6. 截图清单（`docs/qa/weapon-upgrade-enemies-2026-12-28/`，26 张）

桌面：`01-title-desktop.png`、`02-shop-blacksmith-prompt-desktop.png`、`hero-lv0-idle.png`、`hero-lv0-attack.png`、`03-shop-forge-lv0-desktop.png`、`04-shop-forge-lv1-desktop.png`、`hero-lv1-idle.png`、`hero-lv2-idle.png`、`hero-lv3-idle.png`、`04-shop-forge-lv4-desktop.png`、`hero-lv4-idle.png`、`hero-lv4-attack.png`、`05-shop-forge-lv4-maxed-desktop.png`、`06-shop-forge-nogold-desktop.png`、`boss-1-3-hud-desktop.png`、`boss-2-3-hud-desktop.png`、`boss-3-3-hud-desktop.png`、`07-enemy-charger-windup-desktop.png`、`08-enemy-charger-charge-desktop.png`、`09-enemy-turret-burst-desktop.png`、`10-enemy-shaman-fan-desktop.png`；手机：`20-mobile-title.png`、`21-mobile-shop-forge-lv0.png`、`22-mobile-shop-forge-lv1.png`、`23-mobile-shop-goods-tab.png`、`24-mobile-hud-after-forge.png`。

已目检：铁匠面板 Lv0/Lv4/金币不足/手机版布局与文案、货架标签、主角 lv0~lv4 五档手持皮肤（Lv0 灰白 / Lv1 银白精锻 / Lv2 青蓝星纹 / Lv3 金黄赤金 / Lv4 紫红深渊）与 lv0/lv4 攻击帧、铁匠 NPC（16px 放大：深色帽 + 络腮胡 + 绿色围裙，金框与 E 气泡）以及 02 世界提示图、Boss 1-3/2-3/3-3 血条名称（深渊守卫 / 熔核巨像 / 深渊之主）、charger 红色虚线预警与冲锋命中（HP 92/100）、turret 枪口闪光与 −15 受击、shaman 紫色扇形弹幕、手机端战后 HUD（`UPGRADE LV1` 浮字、金币 55、触控层）。

## 7. 说明与未做项

- 未改动冻结设计文档（`docs/design/*.json|*.md`）与 `deploy/`；旧交付物 `eota-v2-single.html` / `eota-v2-single-stairsfix.html` / `eota-v1-single.html` 未覆盖。
- 用户消息里的 `@浏览器扩展 @自由画布` 标签未使用：本轮是游戏代码与素材改造，未创建 Canvas 文档，也未借用外部浏览器（探针用 Playwright + 本机 Edge/Chrome headless）。
- 已知遗留：单文件离线校验的 `SH_MANIFEST_COUNTS_AGREE` 因 `deploy/manifest.json` 冻结在 84 张而持续 FAIL（dist / assets manifest / 单文件内联 map 均为 160，互相一致）。
- 铁匠为 16px 像素小人，无独立铁砧/锤子像素；其身份由「帽 + 络腮胡 + 围裙」造型、脚下金字招牌、金框选中态、E 气泡与「铁匠 · 强化」面板共同表达，放大图见 `game/artifacts/health/_smith_zoom.png`。
- 新怪 AI 与掉落数值沿用 tuning；`charger` 撞墙 stun 后与 `shaman`/`turret` 的交互（互相分离、软排斥）在 p17 与 verify 中无异常。
- `scene.ts`/`renderer.ts`/`main.ts` 未新增 `?? <数字>` 兜底（TUNING_SINGLE_SOURCE 通过）。
