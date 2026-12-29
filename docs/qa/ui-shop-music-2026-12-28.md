# 《深渊回响》本轮交付 QA 报告：UI 翻新 + 商店 + 空房间音乐

- 日期：2026-12-28
- 请求：「更新UI设计 添加商店 在每一层的空房间 添加音乐」
- 已确认口径：① 商店面板 + 全界面视觉翻新（9 屏 68 元素坐标/热区与门禁钉死的 DOM 样式不变）；② 走近货架按 E 弹出商店面板（世界暂停），面板内点击购买/关闭；③ 每个大层一套空房间专属曲（3 首）+ 商店房独立变奏（3 首），进战斗房切回该大层战斗 BGM。
- 交付物：`deliverables/eota-v2-single-optimized.html`（单文件离线版，397,468 B，SHA-256 `c8809700ac98112429e93641346356d8c99889f1a7d64a6754b885f6dd80976f`）
- 本报告与截图：`docs/qa/ui-shop-music-2026-12-28.md`、`docs/qa/ui-shop-music-2026-12-28/`（24 张）；探针报告 `game/artifacts/health/p14-report.json`、`game/artifacts/health/p15-report.json`（最终成功日志 `game/artifacts/health/p14-probe.log`、`p15-probe.log`）

## 一、变更文件

| 文件 | 变更 |
| --- | --- |
| `game/src/game/tuning.ts` | 新增 `ShopItemTuning` 接口、`TuningData.lootAndShop.shopItems` 类型、`getShopItemTuning(id)`（价格/名称/效果一律读 `docs/design/tuning-v0.1.json`，代码不抄数值） |
| `game/src/game/flowSpec.ts` | `OverlayKind` 增加 `'shop'`（`FLOW_OVERLAYS` 运行时校验仍为 3 项） |
| `game/src/core/input.ts` | 新增 `clearInteractLatch()`（E 键关面板时防同帧重开） |
| `game/src/game/scene.ts` | 商店状态字段（`shopSold` / `shopGroundWeapon` / `shopBuyCount`，`enterStage` / `enterSupplyRoom` / `restart` 重置）；商店房交互（地面武器优先交换，其次靠近货架 `openShop`）；`shopView()` 只读视图；`buyShopItem(index)`（heal / weapon / charm，每件每店限购 1 次）；`swapGroundWeapon()`；效果数值用正则从 tuning 文案解析（「回复40 HP」「+15最大生命并立即回复15 HP」） |
| `game/src/game/renderer.ts` | `drawShop(scene)`：三座货架（按大层配色）、商品像素图标、价签与 `SOLD`、靠近货架的选中金框 + `E` 气泡、地面武器金框 + `E` 气泡、`drawWeaponGlyph()` |
| `game/src/ui/flowOverlay.ts` | 商店 DOM 面板 `.dom-shop-panel[data-screen="shop"]`（`.shop-dialog` / `.shop-header` / 三张 `button.shop-item[data-slot]` / `.shop-hint` / `#shop_close_btn`）；商品图标 `pickups/heart.png`、`pickups/chest.png`、`icons/blessing_c_vitality.png` 与金币 `pickups/coin.png` 均取自既有素材，不新增 SpriteKey（SpriteBank 仍 80 键） |
| `game/src/style.css` | 追加商店面板样式 + 武器选择/三选一氛围光与卡片阴影（不改被 `verify-v2-02` 钉死的 radius/border/bg/字号/行高/遮罩）+ 顶栏按钮渐变（不改 padding/字号/边框宽度） |
| `game/src/game/flowUi.ts` | 全界面视觉翻新：HUD 顶栏渐变与底部分隔线、血条高光/低血脉冲、Boss 条渐变/分段刻度/角标、面板渐变+内衬+四角角标、标题光晕与法阵圆环/星尘/远山、按钮色调（primary/normal/ghost/on/off/danger）、设置开关 LED 与行分隔、死亡/胜利统计区底板与斑马纹、祭坛金框主题；`hud_floor_text` 的 `drawText` 调用原样保留 |
| `game/src/audio/gameAudio.ts` | 新增 `safe1/2/3`、`shop1/2/3` 模式与 `stepSafe()` 合成曲；`resolveMode` 按房间类型切曲（shop→`shopN`、非战斗→`safeN`、战斗→`layerN`）；切歌短淡出 0.07s + 淡入 0.28s；新增 `shop_open` / `buy` 音效 |
| `game/src/main.ts` | 商店覆盖层键盘分支（Esc/P 关闭；E/Enter 清 latch 关闭；1/2/3 购买）；`triggerActionById` 增 `shop_buy_1..3` / `shop_close_btn`；`getState()` 增 `shop`、`shopBuyCount` |

未改动：`docs/design/*.json`、`docs/design/*.md` 等冻结设计文档；`deploy/`；历史交付物 `eota-v2-single.html`、`eota-v2-single-stairsfix.html`、`eota-v1-single.html`。

## 二、商店

### 2.1 数据来源（不硬编码）
- 房间与货架：`docs/design/content-f1.json` 的 `shop_01`（名「地精商铺」，`shopItems` 3 条；九关主路径 R5 均为 `shop_01`）。
- 名称/价格/效果：`tuning-v0.1.json` 的 `lootAndShop.shopItems`：

| 槽位 | itemId | 名称 | 价格 | tuning 效果文案 | 实现行为 |
| --- | --- | --- | --- | --- | --- |
| 0 | `shop_heal` | 回血药剂 | 25 | 回复40 HP（满血不可购买） | 回复 40 HP（不超过上限）；满血时 `reason='fullhp'`「生命已满」不可买 |
| 1 | `shop_weapon` | 武器箱 | 40 | 随机掉落1把非当前手持武器，靠近按交互交换 | 在其余 3 把武器中随机 1 把掉到商店地面（中间货架下方 (168,92)）；手持不变；靠近按 E 交换（旧武器留在原地可再换回） |
| 2 | `shop_charm` | 生命护符 | 50 | +15最大生命并立即回复15 HP | `bonusMaxHpFlat += 15`，重算 `maxHp`，并回复 15 HP |

- 每店每件限购 1 次（`perShopLimit=1`），售出后显示「已售罄」并禁用，不刷新；换小关（`enterStage`）/ 进补给房 / 重开本局时重置。

### 2.2 交互流
1. 进入商店房不自动弹面板（`FLOW10_SHOP_FLOOR_NO_PURCHASE_UI` 保持通过）。
2. 走近任一货架（半径 32 px）或地面武器，世界出现金框 + `E` 气泡；手机端显示触控交互键 `#btn-interact`（「交互」）。
3. 按 E（桌面）/ 点交互键（手机）打开商店面板：`overlay='shop'`，`activeScreens()=['shop']`，世界暂停，DOM 面板显示、`body.flow-overlay-open` 隐藏顶栏与触控层。
4. 面板内点击商品（或按 1/2/3）购买；点击「离开商店」/ Esc / E / Enter 关闭；地面武器交互优先于开店。
5. 音效：开面板 `shop_open`、购买 `buy`、关闭 `click`。

### 2.3 面板（DOM 覆盖层，不参与 flow-ui-f1.json 68 元素计数）
- 桌面 1280×800：`.shop-dialog` 720px 上限居中，3 列商品卡；手机 390×844：单列堆叠，面板 370×527 落在视口内（left 10 / right 380 / top 158.28 / bottom 685.72，`scrollWidth=390`）。
- 每张卡：32×32 像素图标、名称、效果文案、金币图标 + 价格、状态徽标（可购买 / 已售罄 / 生命已满 / 金币不足）；售罄/不可买时 `disabled`。
- 顶部：标题「地精商铺」+ 金框金币数；底部：提示（地面有武器时提示「地面有武器可交换：XX（靠近后按 E）」）+「离开商店 (Esc)」。

## 三、UI 视觉翻新（几何/热区不变）

- 画布 7 屏（标题 / HUD / Boss 条 / 暂停 / 设置 / 死亡 / 胜利）+ 深渊祭坛：全部绘制仍在 `flow-ui-f1.json` 规格 rect 内；命中仍走原 `clickableTargets()`。
- 统一视觉语言：深蓝渐变面板 + 1px 规格描边 + 内衬细线 + 主题色顶亮线 + 四角角标；金色主按钮 / 蓝灰次按钮 / 青色开启态 / 暗色关闭态 / 红色警示态；标题光晕与菱形饰线。
- 标题屏：夜空径向辉光、呼吸星尘（确定性分布，避开标题/按钮区）、两侧立柱、远山剪影与地平线、法阵圆环、金框主按钮。
- HUD：渐变顶栏 + 底部分隔渐变线 + 区块菱形分隔（位于元素间隙 x=133 / 279）；血条内高光/内阴影、≤30% 血量脉冲外环；经验条顶部高光与末端亮点；暂停键圆形底衬。**`hud_floor_text` 调用、颜色 #c8d4e6 与 [200,6,20,8] 采样区像素掩码与旧版逐位一致（verify-v2-14 通过）**。
- 暂停 / 设置 / 死亡 / 胜利 / 祭坛：面板重绘；设置开关按 开/关 着色并带右侧 LED + 行分隔线；死亡（余烬红）与胜利（金）统计区加底板、左侧色条与斑马纹；祭坛复用 `pause.panel` rect，金框 + 角标，按钮按 可买/不可买/满级 着色。
- DOM 两屏（武器选择 / 三选一）：只加 `::before` 氛围光与 `box-shadow`，被 `verify-v2-02` 钉死的 8 项计算样式在 8 轮（4 视口 × PC/触控）全部通过。
- 顶栏按钮：只改渐变/描边/阴影；`dual-end-smoke` 20/20 通过（无重叠、无越界）。

## 四、空房间音乐（每大层专属 + 商店变奏）

- 模式判定（`gameAudio.resolveMode`）：`title/weapon_select→title`；`death/victory→outro`；`music=off→silent`；否则按当前房间类型：`shop→shopN`；非战斗（起点 / 宝箱 / 补给 / 商店）→ `safeN`；战斗（normal/elite/double_elite/boss）→ `layerN`（N 为大层 1/2/3）。
- 曲目：`SAFE_ROOT` 三套根音（1 层 130.81Hz / 2 层 98.0Hz / 3 层 110.0Hz）+ 每大层 8 音分解旋律 `SAFE_ARP` + 长音五度垫音；2 层柔方波垫、3 层稀疏雨滴点缀；商店变奏在同一套空房间曲上加入铜铃 `SAFE_BELL`（s%8=2/5）与高八度三角波点缀（s%4=1），节拍更快（0.34s vs 0.24s）。
- 切换：模式变化时重置步进并短淡出 0.07s → 淡入 0.28s（从战斗曲 ↔ 空房间曲 ↔ 商店变奏）；暂停覆盖层时音乐增益降至 0.4 倍（`paused=true`）。
- 实测（`__EOTA_AUDIO__.state()`）：1-1 起点 `safe1`（gain≈0.49，step 4→5 推进）→ 战斗房 R1 `layer1` → 商店房 R5 `shop1`；2-1：`safe2` / `layer2` / `shop2`；3-1：`safe3` / `layer3` / `shop3`；1-3 Boss 房 `layer1`，Boss 传送门 → 补给房（SUPPLY）`safe1`；**宝箱房 R6（`chest_01`）实测：1-1 `layer1→safe1`、2-1 `layer2→safe2`、3-1 `layer3→safe3`（`p15.mjs` 9/9 PASS，截图 21/23/24）**；暂停 `paused=true`；死亡 / 胜利 `outro`。

## 五、验证证据

| 项目 | 结果 |
| --- | --- |
| `npm run verify`（最终代码） | **243 PASS / 0 FAIL**，`VERIFY=PASS`（日志 `game/artifacts/health/verify-final.log`），含 `FLOW10_SHOP_FLOOR_NO_PURCHASE_UI`、`TUNING_KEYSET_CONSISTENCY`、`V2_14` 系列、`V2_02` 系列、手机端 4 视口布局与触控 |
| 12 个独立门禁（最终代码） | 全部 exit 0、fail 0（详见下表） |
| 单文件离线校验 | **44 PASS / 1 FAIL**；唯一 FAIL 为既有的 `SH_MANIFEST_COUNTS_AGREE`：`deploy/manifest.json` 仍登记 84 张 PNG 而 `assets/pixel/manifest.json` 为 122 张（本轮不改 `deploy/`） |
| `scripts/verify-dist-assets.mjs` | 8 / 8 PASS（dist 122 PNG 与 manifest 逐字节一致） |
| `verify_pixel_assets.py` | 122 个 PNG，失败 0 项 |
| `check_baseline.py` | 37 项基线，差异 0 项 |
| 实机探针 `p14.mjs` | **45 / 45 PASS**（桌面 1280×800 + 手机 390×844 触控，真实键盘/鼠标/触控输入），桌面与手机 `pageerror/console.error` 均为 0（最终成功日志 `p14-probe.log`） |
| 补充探针 `p15.mjs` | **9 / 9 PASS**：三关宝箱房音乐 safe1/safe2/safe3、真实按 E 开箱 → 三选一 DOM、防误触后真实鼠标点击确认（`p15-probe.log`） |
| 截图 | 24 张，`docs/qa/ui-shop-music-2026-12-28/`（清单见下） |

### 5.1 12 个独立门禁
| 门禁 | PASS | FAIL |
| --- | --- | --- |
| verify-v2-02（两屏 DOM 布局/样式 8 轮） | 11 | 0 |
| verify-v2-04 | 17 | 0 |
| verify-v2-05（追踪弹） | 17 | 0 |
| verify-v2-06（弹体旋转） | 12 | 0 |
| verify-v2-08（氛围层） | 41 | 0 |
| verify-v2-13 | 23 | 0 |
| verify-v2-14（存档点 + HUD 楼层位图掩码） | 20 | 0 |
| verify-v2-15-shard-runtime | 8 | 0 |
| verify-v2-16-weapon-icons | 22 | 0 |
| verify-v2-17-stairs-interact | 57 | 0 |
| dual-end-smoke（双端冒烟） | 20 | 0 |
| self-verify-fixes | 6 | 0 |
| 合计 | 254 | 0 |

### 5.2 探针 45 项检查（全部 PASS）
- 桌面：TITLE_SCREEN_AND_SHOT；ENTER_TO_WEAPON_SELECT_AND_AUDIO_UNLOCKED；START_ROOM_SAFE1_MUSIC；COMBAT_ROOM_LAYER1_MUSIC；SHOP_ROOM_NO_AUTO_POPUP_AND_SHOP1_MUSIC；SHOP_ITEMS_FROM_SPEC_TUNING；FARM_GOLD_FOR_SHOP；SHELF_PROMPT_WITHOUT_OPENING；E_OPENS_SHOP_PANEL_PAUSES_WORLD；SHOP_PANEL_CONTENT_MATCHES_SPEC；SHOP_PANEL_FITS_DESKTOP_VIEWPORT；BUY_HEAL_40HP_25GOLD_SOLD_OUT；BUY_WEAPON_BOX_DROPS_NON_CURRENT_WEAPON_40GOLD；BUY_CHARM_MAXHP15_HEAL15_50GOLD；ALL_SOLD_CARDS_DISABLED；ESCAPE_CLOSES_SHOP；GROUND_WEAPON_SWAP_AND_SWAP_BACK；REOPEN_ALL_SOLD_AND_CLICK_IGNORED；E_KEY_CLOSES_WITHOUT_REOPENING；LAYER2_SAFE2_LAYER2_SHOP2_MUSIC；FULLHP_HEAL_BLOCKED_AND_DISABLED；HURT_HEAL_BECOMES_BUYABLE_AND_BUYS；NO_GOLD_STATE_AND_CLICK_IGNORED；LAYER3_SAFE3_LAYER3_SHOP3_MUSIC；PAUSE_SCREEN_AND_MUSIC_PAUSED；PAUSE_TO_SETTINGS_BY_REAL_CLICK；SETTINGS_TOGGLE_BY_REAL_CLICK；SETTINGS_BACK_TO_PAUSE；PAUSE_RESUME_BY_ESC；DEATH_SCREEN_AND_OUTRO_MUSIC；DEATH_ALTAR_BY_REAL_CLICK；ESC_CLOSES_ALTAR；RESTART_TO_WEAPON_SELECT；BOSS_FIGHT_HUD_SHOT_AND_LAYER1_MUSIC；SUPPLY_ROOM_SAFE1_MUSIC；VICTORY_SCREEN_AND_SHOT；DESKTOP_NO_PAGE_ERRORS。
- 手机：MOBILE_TITLE_SCREEN；MOBILE_TAP_START_TO_WEAPON_SELECT；MOBILE_TAP_CARD_TO_PLAYING；MOBILE_TOUCH_INTERACT_OPENS_SHOP；MOBILE_SHOP_PANEL_FITS_VIEWPORT_STACKED；MOBILE_SHOP_PANEL_CONTENT；MOBILE_TAP_CLOSE_SHOP；MOBILE_NO_PAGE_ERRORS。
- `p15.mjs` 9 项：S1_COMBAT_LAYER1_BEFORE_CHEST；S1_CHEST_ROOM_SAFE1_MUSIC；CHEST_E_OPENS_BLESSING_DRAFT_DOM；BLESSING_DRAFT_REAL_CLICK_CONFIRMS；S2_COMBAT_LAYER2_BEFORE_CHEST；S2_CHEST_ROOM_SAFE2_MUSIC；S3_COMBAT_LAYER3_BEFORE_CHEST；S3_CHEST_ROOM_SAFE3_MUSIC；P15_NO_RUNTIME_ERRORS。

关键实测数值（`p14-report.json`）：
- 打开商店：`shop_open` 音效计数 1；`overlay='shop'`、`activeScreens=['shop']`、面板 `display` 非 none、`aria-hidden=false`、根 `data-active-screen='shop'`、3 张卡 图标 16×16 全部 `complete`。
- 回血药剂：hp 68→108（+40）、金币 126→101（-25）、`shopBuyCount 0→1`、`buy` 音效 1、卡片变「已售罄」禁用。
- 武器箱：金币 101→61（-40）、手持仍 `longsword`、地面出现 `dualblades`（双刃，位于 (168,92)）、提示含「地面有武器可交换」。
- 生命护符：`maxHp 118→133`（+15）、hp 108→123（+15）、`bonusMaxHpFlat 0→15`、金币 61→11（-50）。
- 地面武器交换：按 E 手持变 `dualblades`、地面变 `longsword`；再按 E 还原；`shopBuyCount` 不变（3）。
- 二次进店：三张卡全部 `sold` + `disabled`，点击无效；E 关闭后 12 帧不重开。
- 2-1 商店：满血时回血药剂 `reason='fullhp'`「生命已满」禁用，按 1 无效（金币 55、计数 3 不变）；受伤 30 后变为可购买并真实点击购买（hp 回满，金币 55→30，计数 4）；武器箱（40）因金币 30 显示「金币不足」禁用，点击无效。
- 1-3 传送门 → 补给房 `inSupplyRoom=true`、`roomType='supply'`、音乐 `safe1`；3-3 击杀 `lord_of_abyss` → 传送门按 E → `flowState='victory'`、`activeScreens=['victory']`、音乐 `outro`。
- 手机商店面板：`.shop-dialog` 370×527（left 10 / right 380 ≤ 390；top 158.28 / bottom 685.72 ≤ 844），3 张卡单列从上到下，均在面板内；`docScrollW=390` 无横向滚动；点「离开商店」关闭回到 HUD。
- 宝箱房（`p15-report.json`）：1-1 宝箱 R6 `chest_01` 从战斗房 `layer1` 切入后 `mode/lastMode=safe1`（gain>0）；2-1 `layer2→safe2`；3-1 `layer3→safe3`。真实走到宝箱 (152,92) 按 E：`chestInfo.opened=true`、`overlay='blessing_draft'`、`activeScreens=['blessingDraft']`、DOM 面板 `display` 非 none、3 张卡 图标 16×16 全部 `complete`、卡片计算样式 `borderRadius 8px / borderWidth 1px` 等被门禁钉死项不变；防误触计时后真实鼠标点击第 1 张卡 → `overlay=null`、获得 1 个祝福。

### 5.3 截图清单（`docs/qa/ui-shop-music-2026-12-28/`）
`01-title-desktop.png`、`02-weapon-select-desktop.png`、`03-hud-safe1-desktop.png`、`04-shop-room-shelf-prompt-desktop.png`、`05-shop-panel-desktop.png`、`06-shop-panel-soldout-desktop.png`、`07-shop-ground-weapon-desktop.png`、`08-shop-panel-fullhp-desktop.png`、`09-shop-panel-nogold-desktop.png`、`10-pause-desktop.png`、`11-settings-desktop.png`、`12-death-desktop.png`、`13-altar-desktop.png`、`14-boss-hud-desktop.png`、`15-supply-room-safe1-desktop.png`、`16-victory-desktop.png`、`17-title-mobile.png`、`18-weapon-select-mobile.png`、`19-shop-panel-mobile.png`、`20-hud-mobile-shoproom.png`、`21-chest-room-safe1-desktop.png`、`22-blessing-draft-desktop.png`、`23-chest-room-safe2-desktop.png`、`24-chest-room-safe3-desktop.png`

## 六、已知限制 / 未改动项
1. `deploy/manifest.json` 仍为历史 84 张 PNG，单文件校验唯一 FAIL `SH_MANIFEST_COUNTS_AGREE` 属既有问题，本轮按约定不改 `deploy/`。
2. 冻结设计文档（`docs/design/*.json`、`*.md`）未改动；`flow-ui-f1.json` 仍为 9 屏 68 元素，商店面板为独立 DOM 覆盖层不进入该计数。
3. 未新增 SpriteKey（SpriteBank 仍 80 键）；商店图标复用既有 `pickups/heart.png`、`pickups/chest.png`、`icons/blessing_c_vitality.png`、`pickups/coin.png`。
4. 画布文字仍为 320×180 低分辨率渲染后整数倍放大（与既有画布 UI 一致）；DOM 两屏与商店面板为高清 SVG/文本渲染。
5. 音乐为 WebAudio 实时合成；探针在无头浏览器中验证了模式切换、增益与步进推进、暂停与音效计数，未做人耳听感验收。
6. 历史交付物（`eota-v2-single.html`、`eota-v2-single-stairsfix.html`、`eota-v1-single.html`）未覆盖，仅更新 `deliverables/eota-v2-single-optimized.html`。

## 七、复现
```powershell
# 构建 + 全量回归
Set-Location C:\Users\29221\works\game; npm run build; npm run verify
# 12 个独立门禁
node artifacts\health\run-gates.mjs verify-v2-02.mjs verify-v2-04.mjs verify-v2-05.mjs verify-v2-06.mjs verify-v2-08.mjs verify-v2-13.mjs verify-v2-14.mjs verify-v2-15-shard-runtime.mjs verify-v2-16-weapon-icons.mjs verify-v2-17-stairs-interact.mjs dual-end-smoke.mjs self-verify-fixes.mjs
# 单文件重建与离线校验
node tools\build_single_html_v2_stairsfix.mjs --out C:\Users\29221\works\deliverables\eota-v2-single-optimized.html
Set-Location C:\Users\29221\works; node docs\qa\v2-single-html\verify_single_html_v2.mjs --file deliverables\eota-v2-single-optimized.html
# 实机探针（截图 + 断言）
Set-Location C:\Users\29221\works\game; node artifacts\health\p14.mjs; node artifacts\health\p15.mjs
```
