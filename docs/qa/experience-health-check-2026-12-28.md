# 《深渊回响》体验体检与优化记录（2026-12-28）

- 范围：用户指令「优化游戏」→ 选定方向「全面体检后按优先级优化」。先实机跑桌面与手机流程，列出影响体验的问题，再按收益排序修复并回归。
- 被测基线：`deliverables/eota-v2-single-stairsfix.html`（2026-12-28 20:08，SHA-256 与当日 dist 对应）；优化后新交付物：`deliverables/eota-v2-single-optimized.html`（345,070 B，SHA-256 `987704c23f60e273c008c25afa8c3286e6ecdea9fe00c30d51744325abe5d55e`）。
- 探针：`game/artifacts/health/*.mjs`（临时体检脚本，Playwright + Edge 无头，真实键鼠/触摸事件驱动；不属于门禁，也未接入 `verify.mjs`）。截图对比见 `docs/qa/experience-health-2026-12-28/`。
- 未改动任何已冻结的数值/设计文档（`tuning-v0.1*.json`、`weapons-v2.json`、`flow-ui-f1.json` 等），`game/src/game/scene.ts` 与 `tuning.ts` 一行未动——本次全部是表现层/界面层/音频层优化。

## 1. 体检发现问题（按优先级）

| # | 优先级 | 问题 | 实测证据（优化前） | 处理 |
|---|---|---|---|---|
| 1 | P0 | HUD 血条永远是空槽：`hp_bar_frame.png` 是不透明底框（内部 #2c3252），旧顺序「先 fill 后 frame」把红色填充整块盖住 | 100/100 时血条像素 (44,50,82)，见 `before-desktop-playing-empty-hpbar.png`、`before-mobile-375-hpbar` 对应 `after-mobile-375-hpbar.png` 对照 | 已修复：先画外框、再把填充叠在框内（`flowUi.ts` drawHudBar） |
| 2 | P0 | 画布内小字号中文全是彩色描边/发虚：不透明画布上 Chromium 启用 RGB 子像素抗锯齿，320×180 放大 3× 后标题、暂停、设置、结算文字难读 | `before-desktop-settings-fringed-text.png`、`before-desktop-pause-banner-overlap.png` | 已修复：画布上下文改默认 alpha（灰度抗锯齿），并按规格字号放大（按钮 7→9px、正文 7→8px、标题 9px、标题 Logo 11→16px，对齐规格「16px pixel」） |
| 3 | P1 | 手机竖屏武器选择 4 张卡重叠、文字被裁：4 连排间距 = 0.21W − max(0.19W,96)，375 宽时为 −17px | 375×667：卡宽 96、x=21/100/179/258，`间隔 0.42` 被裁；`before-mobile-375-weapon-overlap.png` | 已修复：间距 < 8px 时改 2×2 网格（375：166×283、间距 12）；≥568 宽的规格门禁视口仍走原公式，逐像素不变 |
| 4 | P1 | 全游戏零音频，但设置里「音乐：开/关」「音效：开/关」两个开关都在——点了没任何变化 | 源码无 AudioContext / Audio 引用（仅标签与持久化） | 已修复：新增 `src/audio/gameAudio.ts`，WebAudio 合成 24 种音效 + 三大层主题 BGM，开关实时生效，零素材零请求 |
| 5 | P2 | 暂停/设置/死亡界面被「ROOM R0」重开横幅穿透，压在「暂停」标题上 | `before-desktop-pause-banner-overlap.png` | 已修复：重开横幅条件补 `overlay === null`（`renderer.ts` drawHud） |
| 6 | P2 | 祝福三选一半透明遮罩下，顶栏、暂停键、摇杆与攻击按钮和卡片按钮叠影；手机上「选择祝福 (1/1)」标题与顶栏按钮相撞 | `before-mobile-375-draft-clutter.png` | 已修复：覆盖层打开时给 body 加 `flow-overlay-open`，隐藏顶栏与触控层；覆盖层关闭即恢复 |
| 7 | P3 | 三选一 3 连排在 <371px 的极窄屏会重叠（360 宽时间距 4.8px） | 推算 + 320 宽实测 | 已修复：间距 < 8px 时把卡宽收到 0.28W−8（320 宽：82px、间隙 7~8px） |
| 8 | 遗留 | 设置「辅助瞄准：开/关」仍未接线（默认开也无任何效果） | 全仓仅标签与持久化引用 | 未改：接线会改变默认战斗朝向判定，直接冲击 243 条确定性门禁；留作后续设计卡 |
| 9 | 遗留 | 手机竖屏画布内界面（标题/暂停/设置/结算）仍为 320×180 的 1× 缩放，按钮热区约 100×18 CSS px | 375×667 实测 | 未改：画布整数缩放与 spec rect 都被门禁钉死（`canvas.scaleMode === 'integer'`、热区=spec rect），改善需另开设计卡（例如这五屏也改 DOM 覆盖层） |
| 10 | 遗留 | 攻击无输入缓冲：冷却中按下的攻击被丢弃（160ms 连点 4 次只出 2 刀；按住可连续攻击） | 探针 counts：4 次 KeyJ → slash=2 | 未改：缓冲窗口会改变确定性测试里「冷却中按下不出刀」的断言，风险大于收益 |
| 11 | 遗留 | `deploy/site`、`deploy/manifest.json` 停留在 14:17 版本（84 张 PNG，dist 现为 96 张） | 单文件校验 `SH_MANIFEST_COUNTS_AGREE` 唯一失败项 | 未改：部署/发布不在本次范围，未执行任何上线操作 |

## 2. 改动文件

| 文件 | 改动 |
|---|---|
| `game/src/game/flowUi.ts` | `drawHudBar` 先 frame 后 fill（L328–332）；`drawUiText` 字号上限放开到 rect 高度（L175）；按钮 9px（L204）、结算标题 9px/正文 8px、设置标题 9px（L401）、标题 Logo 16px/副标题 8px（L410）、祭坛标题 9px（L426） |
| `game/src/main.ts` | `getContext('2d')` 去掉 alpha:false（L240）；引入并实例化 `GameAudio`（L27/L303–304）；渲染回调每帧 `audio.update(scene, settings)`（L720） |
| `game/src/game/renderer.ts` | 重开横幅加 `scene.overlay === null`（L740） |
| `game/src/ui/flowOverlay.ts` | 武器卡窄屏 2×2 网格（L296–316）、祝福卡窄屏收宽（L318–325）；`body.flow-overlay-open` 开关（L346–348） |
| `game/src/style.css` | `body.flow-overlay-open #top-bar, body.flow-overlay-open #touch-controls { display: none; }` |
| `game/src/audio/gameAudio.ts` | 新增：WebAudio 程序化音效 + 分层 BGM（零素材；遵守 `settings.music/sfx`；真实手势后才创建 AudioContext） |

音频触发口径（全部靠 `scene.stats`/`flowState`/`overlay`/房间状态差，不改场景逻辑）：起手/连击/远程射击、命中/暴击、击杀、受伤、冲刺、经验/金币拾取、升级、三选一打开与选择、关门警告、清房、宝箱、传送门激活、Boss 出场、死亡、通关、重开、界面点击/返回。BGM 按大层切换音色与节奏（1 层地牢三角波琶音、2 层霓虹方波脉冲、3 层数字雨高音雨滴；标题同 1 层主题），暂停时压低音量，死亡/通关淡出。验证探针：`window.__EOTA_AUDIO__.state()`（只读调试，不进门禁）。

## 3. 回归验证

| 项 | 结果 | 证据 |
|---|---|---|
| `npm run verify`（全量） | **243 PASS / 0 FAIL / VERIFY=PASS**，退出码 0 | `game/artifacts/health/verify-after.log` |
| `verify-v2-02`（UI 44px/公式） | 11 PASS / 0 FAIL | `game/artifacts/health/gate-verify-v2-02.log` |
| `verify-v2-04` | 17 PASS / 0 FAIL | `gate-verify-v2-04.log` |
| `verify-v2-05` | 17 PASS / 0 FAIL | `gate-verify-v2-05.log` |
| `verify-v2-06`（投射物旋转） | 12 PASS / 0 FAIL | `gate-verify-v2-06.log` |
| `verify-v2-08`（界面/氛围 41 项） | 41 PASS / 0 FAIL | `gate-verify-v2-08.log` |
| `verify-v2-13`（九关/Boss 流程） | 23 PASS / 0 FAIL | `gate-verify-v2-13.log` |
| `verify-v2-14`（存档点） | 20 PASS / 0 FAIL | `gate-verify-v2-14.log` |
| `verify-v2-15-shard-runtime` | 8 PASS / 0 FAIL | `gate-verify-v2-15-shard-runtime.log` |
| `verify-v2-16-weapon-icons` | 22 PASS / 0 FAIL | `gate-verify-v2-16-weapon-icons.log` |
| `verify-v2-17-stairs-interact` | 57 PASS / 0 FAIL | `gate-verify-v2-17-stairs-interact.log` |
| `dual-end-smoke` | 20 PASS / 0 FAIL | `gate-dual-end-smoke.log` |
| `self-verify-fixes` | 6 PASS / 0 FAIL | `gate-self-verify-fixes.log` |
| 离线单文件校验（`docs/qa/v2-single-html/verify_single_html_v2.mjs --file 新交付物`） | 45 项中 **44 PASS / 1 FAIL**；唯一 FAIL=`SH_MANIFEST_COUNTS_AGREE`（`deploy/manifest.json` 仍是 84 PNG 的陈值，dist/内联表为 96，与本改动无关）；桌面 1280×720 与手机 390×844 断网 file:// 全流程运行期检查全部 PASS | `game/artifacts/health/single-verify-report.json`、`single-shots/` |

### 3.1 优化后探针读数（对最终交付物 `eota-v2-single-optimized.html` 实跑）

- 血条像素：满血时画布逻辑 (20,9)/(50,9) 均 `(217,79,79)`（红）；`setPlayerHp(50)` 后 (20,9) 仍红、(40,9)=`(44,50,82)`（空槽），按比例截断正确。
- 音频（桌面 1280×800）：`unlocked=true, contextState='running'`；开始→`start:1`，4 次攻击→`slash:2`（冷却丢弃策略未变），冲刺→`dash:1`；`music.mode='layer1', gain≈0.50`；暂停→`gain≈0.245, paused=true, click:1`；关音效→`sfxGain=0` 且后续攻击无新增计数；关音乐→`mode='silent', gain→0.018`（淡出中）；console error/pageerror = 0。
- 手机竖屏 390×844：武器卡 2×2（173×371，x=16/201、y=48/431，无内容溢出/裁切）；祝福卡 98×490（x=37/146/255，间隙 11）；三选一打开时 `#top-bar`/`#touch-controls` 计算样式为 `none`，关闭后恢复 `flex`/`block`；触摸选武器后音频 `running, mode=layer1`；console error = 0。
- 窄屏附加实测：375×667（武器 166×283，y=48/343）、360×640（158×269；祝福卡 93 宽间隙 8）、320×568（武器 138×233；祝福卡 82 宽间隙 7~8）均无重叠、无裁切。
- 覆盖层交错回归（探针 `game/artifacts/health/p8.mjs`，对最终交付物实跑 844×390 / 568×320 / 390×844）：三档视口下武器卡 4 列（844×390：160×218；568×320：108×179）与祝福卡 3 列均无两两重叠、无越界；`flow-overlay-open` 在选完武器、三选一结束、点暂停后都会清除，顶栏/触控层恢复 `flex`/`block`；三选一打开时按 Esc 不会叠加暂停界面（`overlay` 仍为 `blessing_draft`，类名保持）；console error/pageerror = 0。

## 4. 未验证与遗留

1. 音频只做了「触发次数 / AudioContext 状态 / 增益目标」的数值验证，**没有人工试听**（音色、响度平衡、BGM 是否耐听仍需真人在桌面与手机上听一遍）；无头环境无法证明听感。
2. 触屏仍只做无头触摸模拟，未在真机 iOS/Android 上验证；画布内五屏在手机竖屏仍偏小（见问题 9）。
3. 未修改 `deploy/`、未重新发布网站；`deploy/site` 与 `deploy/manifest.json` 仍是 14:17 的旧包。
4. 历史遗留的旧设计门禁（`docs/design/tools/verify_*.py`）按 `docs/qa/legacy-gate-defects-register.md` 原样未动，本次不以它们为证据。
5. 旧交付物 `deliverables/eota-v2-single.html`、`eota-v2-single-stairsfix.html`、`eota-v1-single.html` 未改写；新版另存为 `deliverables/eota-v2-single-optimized.html`。
