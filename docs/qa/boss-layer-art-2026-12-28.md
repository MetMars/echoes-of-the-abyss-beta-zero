# 《深渊回响》大层主题 Boss 贴图与大层小怪重绘记录（2026-12-28）

- 范围：用户指令「查看素材有没有完全用上 2-3 与 3-3 的 boss」→「那请添加对应的 boss 的贴图，对应的大层要换成对应的小怪（重绘制）」。
- 上轮审计结论：2-3（`magma_colossus`，关卡显示名「霓虹主母」）与 3-3（`lord_of_abyss`，关卡显示名「主脑」）没有专属素材，`drawBoss` 固定画 1-3 的 `abyss_warden` 精灵；第 2/3 大层小怪与第 1 大层共用同一套精灵；`boss_cast_0` 从未被绘制。
- 本轮交付物：`deliverables/eota-v2-single-optimized.html`（366,809 B，SHA-256 `16377e9bad33d088d0ff60e11efea085d5169aa6808389faf1c29906d48baa27`；上一轮为 345,070 B / `987704c2…`）。历史交付物 `eota-v2-single.html`、`eota-v2-single-stairsfix.html`、`eota-v1-single.html` 未改动。
- 未改动任何冻结的数值/设计文档（`docs/design/*.json`、`tuning*.ts`、`scene.ts`、`main.ts` 均未动）——本次只改素材、素材清单、素材注册表、渲染器与美术规格文档。
- 证据截图：`docs/qa/boss-layer-art-2026-12-28/`（实机截图 8 张 + 新素材放大总览 3 张）。

## 1. 变更说明

### 1.1 Boss 贴图（3 帧/个，32×32，四周 ≥1px 透明边）

| 关卡 | 关卡显示名 | 数值 Boss ID | 新素材文件名 | role / anim（manifest） | 造型 |
|---|---|---|---|---|---|
| 2-3 | 霓虹主母 | `magma_colossus`（含 `magma_colossus_overload` 同线） | `boss/magma_colossus_idle_0.png`、`_idle_1.png`、`_cast_0.png` | `magma_colossus` / `idle` 0–1、`cast` 0 | 紫色装甲（purple2/purple1）+ cyan 护目镜与肩线 + gold 熔核拳套；cast 帧双臂上举 |
| 3-3 | 主脑 | `lord_of_abyss` | `boss/lord_of_abyss_idle_0.png`、`_idle_1.png`、`_cast_0.png` | `lord_of_abyss` / `idle` 0–1、`cast` 0 | 绿色脑体（green2/green1）+ 白眼白/cyan 虹膜 + 紫色触须带 cyan 滴尖；cast 帧触须外展 |
| 1-3 | 深渊守卫 | `abyss_warden` | 沿用旧 3 张（未改） | `abyss_warden` / `idle` 0–1、`cast` 0 | 不变 |

帧关系：位移帧沿用 `abyss_warden` 约定——`idle_1` = `idle_0` 整体上移 1px；`cast_0` 是独立姿态帧。`anchor` (16,16)、`display_scale` 1。

### 1.2 大层主题小怪（16×16，2 帧/个，共 20 张）

保留 `typeId`（`slime`、`bat`、`skeleton_archer`）及其行为、数值不变，只按大层主题更换重绘精灵：

| 大层 | 主题 `theme` | 普通（5 种） | 精英（5 种） | 造型方向 |
|---|---|---|---|---|
| 第 1 大层 | 无（旧素材） | `slime_0/1`、`bat_0/1`、`skeleton_0/1` | `slime_elite_0/1`、`skeleton_elite_0/1` | 原样不变 |
| 第 2 大层 | `neon` | `slime_neon_0/1`、`bat_neon_0/1`、`skeleton_neon_0/1` | `slime_neon_elite_0/1`、`skeleton_neon_elite_0/1` | 霓虹配色：青凝胶、钢翼蝠、合金骷髅、紫金冠精英 |
| 第 3 大层 | `rain` | `slime_rain_0/1`、`bat_rain_0/1`、`skeleton_rain_0/1` | `slime_rain_elite_0/1`、`skeleton_rain_elite_0/1` | 雨/代码流配色：绿码流凝胶、绿蝠、绿幽灵、青绿精英 |

清单字段：`kind:"enemy"`、`enemy:"slime"|"bat"|"skeleton_archer"`、`theme:"neon"|"rain"`、精英 `variant:"elite"`、`display_scale` 普通 1 / 精英 1.25、`anchor` (0,0)（canvas_px）。命名用 `slime_neon_elite_0` 形式，避开旧谓词 `path.includes('slime_elite_')` 的子串碰撞。

### 1.3 程序接入

- 生成器唯一入口 `docs/art/tools/gen_pixel_assets.py`：新增 ASCII 美术数据（`MAGMA_IDLE_HALF`/`MAGMA_CAST_HALF`/`LORD_IDLE_HALF`/`LORD_CAST_HALF` 及 12 组敌人图案，约 L1784 起）与 `build_layer_art()`（L2155），在 `build()` 里 `build_defer()` 之后调用（L2329）。正式写入前先 `--out-root game/artifacts/health/gen-test` 试生成，确认旧 96 张 0 变化、新 26 张 0 违规。
- 注册表 `game/src/game/assets.ts`：`ManifestEntry.theme?`（L20）；`SpriteKey` 新增 26 键（Boss 6 键 L59–60，主题敌人 20 键）；`enemy()/eliteEnemy()` 增加 `!e.theme` 排除；新增 `themeEnemy(theme, enemyId, elite, frame)`（L83）；`bossFrame(role, frame)` / `bossCast(role)` 参数化（L90–91）；循环注册 17 个主题敌人键（L109–115）与 4 个新 Boss 键（L104–106、L142–144）。SpriteBank 键数 54 → 80（`boss_cast_0` 仍保留，`flow10` 断言 10 个延后键都存在）。
- 渲染器 `game/src/game/renderer.ts`：模块级 `LAYER_ENEMY_KEYS`（L14，neon/rain × slime/slime_elite/bat/skeleton/skeleton_elite → [帧0,帧1]）；`drawEnemies`（L419）按 `scene.currentBigLayer`（2→neon、3→rain、1→原精灵）选 key（L470–476），主题键缺失时回退第 1 大层原 key；`drawBoss`（L533）按 `e.bossTuningId` 选线（`magma_colossus`/`magma_colossus_overload`→magma、`lord_of_abyss`→lord、其余→warden），`e.bossOp === 'telegraph'` 或 `scene.bossAoes` 有未爆预警时切各自 `cast_0`（L543），其余按 0.45s 切 idle 两帧；缺失时 `cast_0`→`idle_0/1`→色块逐级回退；受击闪白逻辑保留。
- 文档：`docs/art/pixel-art-spec.md` 追加 §16（L362，记录文件名、帧关系、配色、清单字段与程序接入），旧章节未改；`docs/art/asset-list.md`、`docs/art/preview-sheet.png` 由工具重新生成（asset-list 现记「共 122 个 PNG」）。
- 对 1-3 的有意外观改动：前摇期间 1-3 也会显示 `abyss_warden_cast_0`（落实 spec §13.6 记载的 cast 帧意图，此前该帧从未被绘制）。

## 2. 素材合规数据

| 检查 | 命令 | 结果 |
|---|---|---|
| 像素规格 | `python docs/art/tools/verify_pixel_assets.py` | 122 个 PNG，失败 0（27 色、alpha 仅 0/255、尺寸、透明边、新条目 anchor/display_scale 等全部通过） |
| 已验收基线 | `python docs/art/tools/check_baseline.py` | 37 张已验收 PNG 差异 0（逐字节不变） |
| 旧素材未变 | 试生成目录与正式树对比 | 原 96 张字节未变，新增 26 张 |
| 清单 | `assets/pixel/manifest.json` | 122 条，47,951 B（新条目追加在末尾） |

## 3. 回归验证（全部实跑）

| 检查 | 结果 |
|---|---|
| `npm run verify`（日志 `game/artifacts/health/verify-art.log`） | 243 PASS / 0 FAIL，`VERIFY=PASS`，EXIT=0；`FLOW10_FORMAL_SPRITES_ALL_LOADED — SpriteBank total=80, loaded=80, failed=0, missingInManifest=[]` |
| 12 个独立门禁（`run-gates.mjs`：verify-v2-02/04/05/06/08/13/14/15-shard-runtime/16-weapon-icons/17-stairs-interact、dual-end-smoke、self-verify-fixes） | 全部 exit 0、0 FAIL，`ALL_DONE 12` |
| `node scripts/verify-dist-assets.mjs` | 8/8 PASS；dist 122 PNG = manifest 122；`dist/manifest.json` 47,951 B 与源一致 |
| `npm run build` | tsc + vite 成功（`dist/assets/index-CWvUJrKD.js`、`index-DSPSExrJ.css`） |
| 单文件构建 `tools/build_single_html_v2_stairsfix.mjs` | `SINGLE_HTML_V2_BUILD=PASS`，inline 122 PNG |
| 单文件离线校验（`docs/qa/v2-single-html/verify_single_html_v2.mjs`，报告 `game/artifacts/health/single-verify-report-art.json`） | 44 PASS / 1 FAIL；唯一 FAIL 为 `SH_MANIFEST_COUNTS_AGREE`（dist PNG=122 / `assets/pixel/manifest.json`=122 / `deploy/manifest.json` PNG=84 / inline map=122——陈旧部署清单，与本次无关）；桌面 1280×720 与手机 390×844 运行期检查全部 PASS |

## 4. 实机探针（对最终单文件，Playwright + Edge 无头）

| 探针 | 检查 | 结果 |
|---|---|---|
| `p11.mjs` | 素材加载 + 三 Boss cast 触发 + 1-1/2-1/3-1 普通敌人生成 | `assets {total:80, loaded:80, failedCount:0, missing:[]}`；1-3 telegraph、2-3 aoe、3-3 telegraph 均触发 cast；console error 0 |
| `p12.mjs` | `R3` 精英房（1-1 / 2-1 / 3-1）精英生成 | 1-1 精英史莱姆、2-1 精英骸骨射手、3-1 精英史莱姆均生成 |
| `p13.mjs` | 最终截图 + cast 断言 | `cast_2-3 {ok:true, k:42, bossOp:'rest', aoe:true}`、`cast_3-3 {ok:true, k:36, bossOp:'telegraph'}` |

目视确认（截图见 `docs/qa/boss-layer-art-2026-12-28/`）：

- `final-boss-2-3-idle.png` / `final-boss-2-3-cast.png`：2-3 为紫色金核霓虹巨像，cast 帧双臂举起。
- `final-boss-3-3-idle.png` / `final-boss-3-3-cast.png`：3-3 为绿色主脑，cast 帧触须外展、带青色滴尖。
- `final-enemies-2-1.png`：2-1 为青凝胶、钢翼蝠、合金骷髅；`final-enemies-3-1.png`：3-1 为绿码流凝胶、绿蝠、绿幽灵。
- `final-elites-2-1.png` / `final-elites-3-1.png`：2-1 精英为紫金冠骷髅，3-1 精英为青绿造型；1-1 精英与旧版一致。
- `newart-final.png` / `newart-bosses.png` / `newart-enemies.png`：26 张新素材 7×/14× 放大总览。
- 另确认 1-3 前摇截图 `docs/qa/boss-layer-art-2026-12-28/art-boss-1-3-cast.png` 切到 `abyss_warden_cast_0` 姿态（白闪）。

## 5. 遗留与边界

1. 只做了无头浏览器实机渲染验证与截图/放大预览目视检查，未做真机或人工美术评审；新 Boss/怪物像素画为生成器内手绘 ASCII + 镜像，符合 `pixel-art-spec.md` 约束，但尚未获美术人工验收。
2. 「大层小怪」为换皮（保持 `typeId`、行为、数值不变），未新增 wisp/charger/shaman 等新怪种，以免破坏冻结设计与 `verify-v2-13` 等门禁。
3. `deploy/` 未更新（`deploy/site` 与 `deploy/manifest.json` 仍为 84 PNG 陈旧版本）；单文件校验唯一 FAIL 即由此产生。本轮未发布、未部署。
4. 旧门禁 `verify_manifest_hash_registry.py` 在 96 素材时已预存 2 项 FAIL，本轮又改了 manifest 与 spec，该旧脚本不作为证据。
5. 仍未接入渲染的旧素材：`vfx_*` 8 张、`wisp_*` 2 张、`key_*` 1 张、`hud_heart_*` 2 张（本轮范围外；仅把此前从未绘制的 `boss_cast_0` 用于三 Boss 前摇）。
6. `bossAuraColor`（`game/src/data/floorsV2.ts:88`）仍只有类型声明，未在渲染器使用。
