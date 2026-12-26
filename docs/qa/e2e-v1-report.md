# 第一版实机验收报告（#15）

验收时间：2026-12-26 19:55–20:14（Asia/Shanghai）。
验收对象：`game/dist` 第一版构建产物（#14 交付，75 个文件、678845 字节），由 `cd C:\Users\29221\works\game` 后 `npm run preview` 提供，实测访问地址 `http://127.0.0.1:4173/`。
验收浏览器：本机 Edge 159.0.4402.78（playwright-core 驱动）。验收期间 Human 正在试玩 4173，本验收不停止该服务、不重建、不改动 `game/dist`，只在 `docs/qa` 下写入验收证据与报告。

本报告只记录本机实际运行所得。凡未实际验证的维度都在第 6 节单列，不写成通过。

## 1. 验收范围与口径

- 判定依据：`docs/qa/e2e-v1-execution-checklist.md`（预备版清单）、`docs/design/tuning-playtest-criteria-v1.md`（12 项建议值的判据）、主理人 6 条裁定（D-01～D-06）、#19/#20/#27/#28 复核报告。
- 验收目标：从标题到死亡结算并重开的完整双端流程、6 条裁定核对、12 项数值建议值实测、已知修复项（祭坛重开）复测。
- 缺陷分级：阻断级＝不能完成核心循环或真实流程与裁定明确冲突；非阻塞级＝已登记的设计偏差或延后素材占位，有明确后续卡收口；未验证＝本轮没有实测数据或需要人眼/人耳主观判断。

## 2. 桌面与手机完整流程实测

执行脚本：`docs/qa/e2e-v1-probe.mjs`；原始记录：`docs/qa/e2e-v1-shots/desktop/console.json` 与 `docs/qa/e2e-v1-shots/mobile/console.json`。两轮均 0 条页面 console error，44/44 个已上线素材全部加载成功。

每一步的输入、关键状态与截图如下（截图路径相对工作区根）：

| 步 | 桌面 1280×720（`docs/qa/e2e-v1-shots/desktop/`） | 手机 390×844（`docs/qa/e2e-v1-shots/mobile/`） |
|---|---|---|
| 1 标题 | `D1_title.png`：flow=title，HP 100，金币 0，触控隐藏 | `M1_title.png`：flow=title，touchVisible=true |
| 2 选武器 | `D2_weapon_select.png`：Enter 进入，flow=weapon_select | `M2_weapon_select.png`：点触进入，flow=weapon_select |
| 3 起始房 R0 | `D3_room_R0.png`：选第 1 把武器，flow=playing，R0/start，玩家 (152,92) | `M3_room_R0.png`：点触选武器，flow=playing，R0/start，touchVisible=true |
| 4 进入 R1 并战斗 | `D4_room_R1.png`：R1/normal，移动与攻击进入战斗 | `M4_room_R1.png`：R1/normal，4 敌存活、随后攻击 |
| 5 R1 清场 | `D5_after_fight_R1.png`：10 杀、12 次攻击、3 次拾取，HP 64/100、金币 9、Lv2、XP3，overlay=blessing_draft | `M5_after_fight_R1.png`：10 杀、11 次攻击、3 次拾取，HP 76/100、金币 9、Lv2、XP4，overlay=blessing_draft |
| 6 拾取 | `D6_pickups.png`：拾取推进，金币 9、3 次拾取 | `M6_pickups.png`：拾取推进，金币 9、3 次拾取 |
| 7 选祝福 | `D7_draft_chosen.png`：祝福 1、金币 10、HP 82/118，overlay 关闭 | `M7_draft_chosen.png`：祝福 1、金币 10、HP 76/100，overlay 关闭 |
| 8 进入 R2 | `D8_room_R2.png`：R2/normal，3 敌存活、HP 82/118 | `M8_room_R2.png`：R2/normal，3 敌存活、HP 76/100 |
| 9 暂停 | `D9_pause.png`：Esc→overlay=pause | `M9_pause.png`：点触暂停按钮→overlay=pause |
| 10 设置 | `D10_settings.png`：overlay=pause_settings | `M10_settings.png`：overlay=pause_settings |
| 11 死亡结算 | `D11_settlement.png`：真实受击死亡，flow=death，HP 0、印记 5、金币 10、祝福 1、Lv2 | `M11_settlement.png`：flow=death，HP 0、印记 5、金币 10、祝福 1、Lv2 |
| 12 重开 | `D12_restart_weapon_select.png`：按 R→flow=weapon_select | `M12_restart_weapon_select.png`：点触重开→flow=weapon_select |

两轮都从标题正常进入战斗、打完 R1、选祝福、进 R2、暂停与设置、真实受击死亡结算、再回到选武器，核心循环闭环可玩；手机端虚拟摇杆、攻击键、暂停键、祝福卡、重开键全部通过真实点触完成，未出现点不到或无响应的控件。

手机端「不遮挡关键信息」的几何核对（390×844，真实 DOM 矩形实测）：游戏画布矩形为 `x=35, y=332, w=320, h=180`；可见触控按钮为 `btn-pause [338,35,48,48]`、`btn-dash [250,677,64,64]`、`btn-attack [322,626,64,64]`，三者与画布矩形的交集面积均为 0。所有 HUD 关键信息（血条、等级、经验、金币、层数、房间进度、小地图、暂停图标）都绘制在画布内 `rect` 区域（见 `docs/design/flow-ui-f1.json` 的 `screens.hud.elements`），因此触控按钮在布局上不会压住 HUD 或画面。这是对布局位置的客观核对；画面像素层面的视觉观感另见第 6 节。

## 3. 六条裁定核对

执行脚本：`docs/qa/e2e-v1-rulings.mjs`；原始记录：`docs/qa/e2e-v1-rulings.json`，6/6 通过、0 页面错误；截图在 `docs/qa/e2e-v1-shots/rulings/`。

| 裁定 | 实测结果 | 判定 |
|---|---|---|
| D-01 放弃三选一换 10 金 | 操作前金币 0、祝福 0；放弃后金币 10、祝福 0、draftsDeclined=1、overlay=null | 通过 |
| D-02 暂停中返回标题不结算印记 | 操作前金币 10、印记 0、runs 0、playing；返回后印记 0、runs 0、flow=title、overlay=null | 通过（符合裁定：该路径不结算印记入账） |
| D-03 暂停设置 4 个开关 | music/sfx/shake/aim 四项均可切换并写回，changedKeys 四项齐全 | 通过（字段层面；音频是否实际生效见第 6 节） |
| D-04 标题设置返回落回标题 | 从 returnTo=title 的设置点「返回标题」→flow=title | 通过 |
| D-05 商店程序占位 | R5 为 shop、templateId=shop_01、roomClear=true、3 件商品（25/40/50 金）与规格一致，无独立商店界面 | 通过（符合占位裁定；实际购买见第 6 节） |
| D-06 精英两模板 | R3 为 elite，存活 5 敌，怪物类型仅 slime 与 bat，精英为 slime；规格模板为 slime 与 skeleton_archer | 通过（跑通 1 个精英模板，另一个由 #28 静态核对确认为 skeleton_archer） |

## 4. 12 项建议值实测判定

10 项自动判据执行 `docs/qa/e2e-v1-criteria.mjs`，原始记录 `docs/qa/e2e-v1-criteria.json`；2 项人工判据由逐帧模板匹配实测，原始记录 `docs/qa/e2e-v1-manual-verdict.json` 与 `docs/qa/e2e-v1-shots/manual/`（76 个逐帧文件）。判定档位按 `docs/design/tuning-playtest-criteria-v1.md`：通过／需调值／需改设计。

| 键 | 依据条目 | 设计建议 | 实测值 | 单位 | 通过带 | 实测档位 |
|---|---|---|---|---|---|---|
| slimeLungeTriggerPx | §3.1 | 48 | 47.9531 | px | 47.5–48.5 | 通过 |
| batSineAmplitudePx | §3.2 | 12 | 11.9798 | px | 10.5–13.5 | 通过 |
| batSineFreqHz | §3.3 | 3 | 3.1715 | Hz | 2.6–3.4 | 通过 |
| meleeWindupSec | §3.4 | 0 | 0 | s | 0–0 | 通过 |
| meleeSlashEffectSec | §3.5 | 0.12 | 0.12 | s | 0.119999–0.120001 | 通过 |
| knockbackDurationSec | §3.6 | 0.12 | 0.1 | s | 0.1–0.15 | 通过（配置 0.12，实测有效击退持续 0.10 s，落在通过带；原因见下） |
| meleeComboResetSec | §3.7 | 1 | 0.9917 | s | 0.9667–1.0333 | 通过 |
| projectileRadiusPx | §3.8 | 3 | 2.875 | px | 2.75–3.25 | 通过 |
| swordWaveSpeedPx | §3.9 | 330 | 330 | px/s | 324–336 | 通过 |
| heroIdleFrameSec | §3.10 | 0.5 | 0.5 | s | 0.4833–0.5167 | 通过 |
| heroWalkFrameSec | §3.11 | 0.12 | 0.11929 | s | 0.115–0.125 | 通过（人工观察，见下） |
| enemyFrameSec | §3.12 | 0.3 | 0.29935 | s | 0.2833–0.3167 | 通过（人工观察，见下） |

12/12 全部「通过」，0 项需调值、0 项需改设计。

两项人工观察的方法与结果（按 #17 判据允许的回退口径：无头实机逐帧取 20×20 逻辑像素，用 `assets/pixel/hero/hero_walk_0..3.png` 与 `assets/pixel/enemies/slime_0..1.png` 原图做不透明像素模板匹配，err=0 视为姿态精确命中，并用每帧真实时间戳换算秒数）：

- 英雄行走 `heroWalkFrameSec`：长按 D 穿过开阔行，捕获 21 次连续 P0→P1→P2→P3→P0 切换；剔除松键后的待机切换，19 个切换间隔为 [7,8,6,7,8,7,7,7,7,8,8,6,7,7,8,7,7,7,7] tick，均值 7.158 tick、119.29 ms，89.5% 落在判据要求的 7–8 帧内，加载配置 0.12。
- 敌人动画 `enemyFrameSec`：只取史莱姆 chase 段且 err<10 的帧，剔除蓄力白闪与扑击段，6 个间隔 [17,18,18,18,18,18] tick，中位数 18 tick、299.35 ms，100% 落在判据要求的 17–19 帧内，加载配置 0.3。

注：`knockbackDurationSec` 配置值 0.12 s 与有效击退 0.10 s 的差异来自固定步长离散化（第 6 帧后再无位移），判据按有效持续时间定为 0.10 s，因此判通过；这属于已判定的通过范围，不是新缺陷。

## 5. 祭坛重开缺陷复测与缺陷清单

### 5.1 祭坛重开缺陷已修复（非阻塞）

按 `game/scripts/flow10.mjs` 原复现路径实测（`docs/qa/e2e-v1-altar-restart.mjs`，`docs/qa/e2e-v1-shots/desktop/altar_restart.json` 与 `ALTAR_1..4.png`）：真实受击死亡后按 A 打开祭坛→Esc 关闭→按 R，flowState 从 death 进入 weapon_select，0 条页面错误。此前 #10 记录的「开祭坛→Esc→R 不进 weapon_select」在第一版构建中已不复现，不构成本轮阻塞项。

### 5.2 阻塞级缺陷

本轮双端实测未发现阻断核心循环的缺陷：0 项。

### 5.3 非阻塞级缺陷与已知偏差（有后续卡收口，不判 #15 不通过）

以下均来自 #19/#27/#28 已登记的规格与程序偏差，本轮实测中未造成卡关，按主理人口径列入非阻塞清单：

1. 10 个延后像素素材按占位渲染（#16 范围），影响视觉完整度，不影响流程。
2. 商店为程序占位、无独立商店界面（D-05 裁定范围）。
3. 设置中音乐开关仅写字段、未确认驱动实际 BGM（#28 F-10）。
4. 暂停「返回标题」不结算印记入账（D-02 裁定范围；如主理人希望该路径也结算，属规格调整而非本轮实测缺陷）。
5. #27/#28 登记的其余战斗与界面侧偏差（如祭坛买入前未结算、三选一取消入口、精英前摇、死亡结算后慢动作与 1.0 s 楼梯延迟等）已在各自复核报告中列明必修/可延后项，由后续修复卡收口。

上述各项的可复现步骤、代码引用与修复建议见 `docs/review-combat/round2-findings.md` 与 `docs/review-flow/round2-findings.md`。

## 6. 未覆盖项与限制声明

以下维度本轮没有实测证据，明确标为未验证，不计入通过：

1. 人工视觉审阅与主观手感：当前执行模型不支持图像输入，未逐张肉眼审阅 108 张截图。按 #15 Thread seq=4 第 3 条口径，以下三项记为**未验证**：① 精英怪 1.25 倍放大是否在截图里明显可辨；② 精英边缘是否无糊边；③ 投射物朝向与飞行方向是否一致。手机触控按钮是否遮挡关键信息已由第 2 节 DOM 几何交集为 0 客观核对，但像素层面的观感仍待人眼确认。本轮确认按钮可点、流程可通、素材 44/44 加载成功。
2. 音频：未接入音频录制与听音判断，仅核对设置字段写回。
3. 胜利结算路径：两轮完整流程均以死亡结算收口，未走通通关胜利结算；商店实际购买、祭坛内购买与升级也未执行。
4. 持久化存档跨浏览器重开：未做关闭浏览器后重新打开的持久性复测。
5. 长时间性能与压力场景：未做帧率稳定性、高敌数或连续多局压测。

## 7. 结论

第一版双端核心循环可从标题走到死亡结算并重开，6 条裁定全部符合，12 项实机数值建议值全部落入通过带，祭坛重开缺陷已修复。本轮**无阻塞级缺陷，验收通过**；第 5.3 节的已知偏差按既有修复卡收口，第 6 节未覆盖项如实保留，不作已验证声明。
