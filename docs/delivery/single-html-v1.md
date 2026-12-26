# 单文件 HTML 离线版 v1 交付说明

- 交付任务：#29 单文件 HTML 离线版：把第一版打包成一个打开就能玩的 .html
- 交付日期：2026-12-26
- 交付物：`deliverables/eota-v1-single.html`（1 个文件，236,905 字节）
- 生成来源：`game/dist/`（#14 已验收版本，75 个文件 / 678,845 字节，2026-12-26 19:43 实测）
- 工具：`game/tools/build_single_html.mjs`（构建）、`game/tools/verify_single_html.mjs`（校验）

## 1. 怎么用

### 电脑（桌面端）

1. 双击 `deliverables/eota-v1-single.html`，用 Edge / Chrome 打开（地址栏是 `file:///…/eota-v1-single.html`）。
2. 不用起服务器、不用 npm、不用联网。这个文件可以单独拷到任何目录或另一台电脑，不需要带其它文件。
3. 游戏玩法和操作与 dist 版完全一致（见 `game/DELIVERY-v1.md` §2）。

### 手机（触控端）

把 html 文件传到手机（数据线 / 聊天工具里「用其他应用打开」），用系统浏览器打开。
若界面没有出现触控按钮，在地址后面加 `?touch=1` 回车（例如 `file:///…/eota-v1-single.html?touch=1`），或点右上角「触控」按钮切换。

### 操作速查（同 dist 版）

| 动作 | 电脑键盘 / 鼠标 | 手机 / 触控屏 |
| --- | --- | --- |
| 移动 | `W A S D` 或方向键 | 左下角虚拟摇杆 |
| 攻击 | `J` 或 `Z` | 「攻击」大圆按钮 |
| 闪避 | `Space` / `K` / `Shift` | 「闪避」按钮 |
| 交互（开宝箱 / 走楼梯） | `E` 或 `Enter` | 「交互」按钮（可交互时才显示） |
| 暂停 | `Esc` 或 `P` | 右上角「暂停」按钮 |
| 三选一 | `1` `2` `3` 选卡、`R` 刷新、`X` 放弃 | 直接点卡与按钮 |
| 结算后 | `R`/`Enter` 再来一局、`A` 开祭坛 | 点结算界面按钮 |
| 标题页 | 点按钮；`Enter` 开始、`S` 设置 | 点按钮 |

### 存档

存档写在浏览器 `localStorage` 的 `eota_save_v1` 键（`file://` 下同样可用，实测已写入）。
它属于打开这个文件的这个浏览器；与 `http://127.0.0.1:4173` 的 dist 版存档不相通，换浏览器 / 换手机会读不到旧存档。

## 2. 单文件里装了什么

dist 的 75 个文件（`index.html` 2,024 字节、JS 205,905 字节、CSS 3,994 字节、`manifest.json` 24,137 字节、70 张 PNG 15,893 字节、JS sourcemap 426,892 字节）被收进一个 html：

| dist 里的东西 | 单文件里的位置 |
| --- | --- |
| `index.html` 的壳 | `<script type="module">` 1 个 + `<style>` 1 个内联；没有外链 script / link |
| `assets/index-BfSkvBGF.js` 205,905 字节 | 内联进 `<script type="module">`（内联表之外 192,202 字符，与 dist JS 逐字符等长） |
| `assets/index-CITMPDM9.css` 3,994 字节 | 内联进 `<style>`（逐字符相等） |
| 70 张 PNG（总 15,893 字节） | 内联表 `globalThis.__EOTA_INLINE_ASSETS__ = {"<相对路径>": "data:image/png;base64,…"}`，共 70 条 |
| `manifest.json`（70 项） | 已被 Vite 打成 JS 里的 JSON 常量，原样保留；不单独存在 |
| `assets/index-BfSkvBGF.js.map` 426,892 字节 | 不内联（调试用）；去掉 `//# sourceMappingURL=` 尾注释 |

- 资源地址解析函数 `spriteUrl` 改为先查内联表、未命中回退原相对路径。这样 `Image.src`、CSS `background-image`（触控控件）与祝福图标（`iconUrl`）全部走 `data:`。
- 去掉内联表、把 `spriteUrl` 补丁反向还原后，内联 JS 与 dist 的 JS 逐字符相等（192,202 字符）—— 除这一处地址解析外没有改动任何游戏代码和数据。
- 没有功能改动：游戏逻辑、数值、界面与 #14 验收版本完全相同；没改 `game/dist`、没改 game 里已有文件。

### 2.1 哈希（sha256）

| 文件 | 字节 | sha256 |
| --- | --- | --- |
| `deliverables/eota-v1-single.html` | 236,905 | `2a52cbb921cbf737712294898248ba49d568cc0a04c33603445ced3d5f5f6773` |
| `game/dist/index.html`（输入） | 2,024 | `bfd0fdd9c52a3db0a71c62eea15f3688f18e5b54da5f25ca2644f4472377922d` |
| `game/dist/assets/index-BfSkvBGF.js`（输入） | 205,905 | `1d82a9ae9534c0a7b33ced5e812ea74e619092a2541d261c0809a0c48035ee29` |
| `game/dist/assets/index-CITMPDM9.css`（输入） | 3,994 | `825bd3f3d7612f46037e59fdfc1538953cc4af10dffe7ae7349a5e0644c8c3f5` |
| `game/dist/manifest.json`（输入） | 24,137 | `53168cd48b2da3a91bc4493e1b37714b5d90711432cf4fc46e0514bd3ecb12a0` |

## 3. 构建与校验（实际命令、输出与退出码）

以下在 `C:\Users\29221\works` 下执行，一条命令一个会话。

### 3.1 构建

```
node game/tools/build_single_html.mjs
```

实际输出：

```
build_single_html inputs (read-only from dist):
  index.html	2024	sha256 bfd0fdd9c52a3db0a71c62eea15f3688f18e5b54da5f25ca2644f4472377922d
  assets/index-BfSkvBGF.js	205905	sha256 1d82a9ae9534c0a7b33ced5e812ea74e619092a2541d261c0809a0c48035ee29
  assets/index-CITMPDM9.css	3994	sha256 825bd3f3d7612f46037e59fdfc1538953cc4af10dffe7ae7349a5e0644c8c3f5
  manifest.json	24137	sha256 53168cd48b2da3a91bc4493e1b37714b5d90711432cf4fc46e0514bd3ecb12a0
  png files: 70  raw bytes: 15893  inline map chars: 24899
  spriteUrl function: function tt(i){const e=i.replace(/^\.\//,"");return e.startsWith(ut)?e.slice(ut.length):e.replace(/^\/+/,"")} -> function tt(i){const e=i.replace(/^\.\//,"");const r=e.startsWith(ut)?e.slice(ut.length):e...
output: C:\Users\29221\works\deliverables\eota-v1-single.html
  bytes 236905  sha256 2a52cbb921cbf737712294898248ba49d568cc0a04c33603445ced3d5f5f6773
SINGLE_HTML_BUILD=PASS
EXIT=0
```

（重跑同一条命令，字节数与 sha256 不变。）

### 3.2 校验

```
node game/tools/verify_single_html.mjs --report %TEMP%\eota-single\verify-report.json
```

实际输出（38 项检查，全部 PASS）：

```
PASS SH_FILE_PRESENT - 236905 字节 sha256=2a52cbb921cbf737712294898248ba49d568cc0a04c33603445ced3d5f5f6773
PASS SH_SINGLE_INLINE_SCRIPT_AND_STYLE - script 标签=1（外链 src=0） inline style=3994 字符，stylesheet link=0
PASS SH_ALL_ATTRS_INLINE_OR_ANCHOR - src/href 属性 1 个，非 data:/# 的=[]
PASS SH_NO_HTTP_EXTERNAL_REFERENCE - 去掉 data: 属性后的 http(s) 出现次数=0（原全文出现 1 次，均在 favicon 的 data:image/svg+xml 字符串内） js=0 css=0
PASS SH_NO_FETCH_IMPORT_PATH - import(=0 import 语句=0 css url(=0 @import=0
PASS SH_INLINE_ASSETS_70_MATCH_DIST - 内联表 70 条 / dist PNG 70 张；缺=0 多=0 字节/哈希不符=0；解码总字节=15893
PASS SH_DIST_MANIFEST_MATCHES_PNGS - manifest.assets=70 条，与 dist PNG 列表逐项相等
PASS SH_INLINE_CSS_EQUALS_DIST - inline CSS 3994 字符 vs dist index-CITMPDM9.css 3994 字符（逐字符相等=true）
PASS SH_INLINE_JS_EQUIVALENT_DIST - inline JS 去掉内联表后 192202 字符，spriteUrl 补丁 1 处，反向还原==dist(index-BfSkvBGF.js) => true
PASS SH_DESKTOP_1280x720_TITLE_AND_ASSETS - flowState=title screens=title overlay=null 素材 44/44 failed=0
PASS SH_DESKTOP_1280x720_TOUCH_AUTO - 触控层自动判定=false（期望 false）
PASS SH_DESKTOP_1280x720_TITLE_TO_WEAPON_SELECT - flowState=weapon_select screens=weaponSelect
PASS SH_DESKTOP_1280x720_WEAPON_SELECT_TO_PLAYING - flowState=playing screens=hud weaponId=longsword（期望 longsword）
PASS SH_DESKTOP_1280x720_PAUSE_AND_RESUME - pause 打开=true，恢复后 overlay=null screens=hud
PASS SH_DESKTOP_1280x720_REAL_INPUT_MOVE_AND_ATTACK - 位移=51.21px（152.0,92.0→203.2,92.0）joyX=null attackCount 0→1
PASS SH_DESKTOP_1280x720_LAYOUT_NO_OVERLAP - 视口 1280x720 可见控件=[btn-touch-toggle/btn-restart] 重叠=[] 越界=[]
PASS SH_DESKTOP_1280x720_DRAFT_PICK_BY_INPUT - 弹窗打开=true 选后 overlay=null draftsResolved 0→1 祝福数 0→1
PASS SH_DESKTOP_1280x720_REACH_SETTLEMENT - 步进 73 帧 flowState=death screens=death overlay=null 结算={"shardsGained":5,"victory":false,"cause":"hp_zero","floor":1,"eliteKills":0,"bossKills":0,"runTimeSec":1.4333333362} 印记入账增量=5（应=5）局数增量=1
PASS SH_DESKTOP_1280x720_FILE_ORIGIN_LOCALSTORAGE_SAVE - file:// 下 localStorage 里 eota_save_v1 已写入=true
PASS SH_DESKTOP_1280x720_SETTLEMENT_TO_TITLE - flowState=title screens=title overlay=null
PASS SH_DESKTOP_1280x720_RESTART_RUN_BY_INPUT - 重开后 flowState=playing screens=hud 血量=100 武器=longsword
PASS SH_DESKTOP_1280x720_ONLY_SELF_REQUEST - 请求总数=1 非自身=0 http(s)=0 失败=0 url=file:///C:/Users/29221/works/deliverables/eota-v1-single.html
PASS SH_DESKTOP_1280x720_NO_RUNTIME_ERRORS - 0 errors
PASS SH_PHONE_390x844_TITLE_AND_ASSETS - flowState=title screens=title overlay=null 素材 44/44 failed=0
PASS SH_PHONE_390x844_TOUCH_AUTO - 触控层自动判定=true（期望 true）
PASS SH_PHONE_390x844_INLINE_TOUCH_SPRITES - 6 个触控控件背景为 data:image/png: {"joystick-base":true,"joystick-knob":true,"btn-attack":true,"btn-dash":true,"btn-pause":true,"btn-interact":true}
PASS SH_PHONE_390x844_TITLE_TO_WEAPON_SELECT - flowState=weapon_select screens=weaponSelect
PASS SH_PHONE_390x844_WEAPON_SELECT_TO_PLAYING - flowState=playing screens=hud weaponId=longsword（期望 longsword）
PASS SH_PHONE_390x844_PAUSE_AND_RESUME - pause 打开=true，恢复后 overlay=null screens=hud
PASS SH_PHONE_390x844_REAL_INPUT_MOVE_AND_ATTACK - 位移=52.96px（152.0,92.0→205.0,92.0）joyX=1 attackCount 0→1
PASS SH_PHONE_390x844_LAYOUT_NO_OVERLAP - 视口 390x844 可见控件=[joystick-base/btn-attack/btn-dash/btn-pause/btn-touch-toggle/btn-restart] 重叠=[] 越界=[]
PASS SH_PHONE_390x844_DRAFT_PICK_BY_INPUT - 弹窗打开=true 选后 overlay=null draftsResolved 0→1 祝福数 0→1
PASS SH_PHONE_390x844_REACH_SETTLEMENT - 步进 73 帧 flowState=death screens=death overlay=null 结算={"shardsGained":5,"victory":false,"cause":"hp_zero","floor":1,"eliteKills":0,"bossKills":0,"runTimeSec":1.7000000034} 印记入账增量=5（应=5）局数增量=1
PASS SH_PHONE_390x844_FILE_ORIGIN_LOCALSTORAGE_SAVE - file:// 下 localStorage 里 eota_save_v1 已写入=true
PASS SH_PHONE_390x844_SETTLEMENT_TO_TITLE - flowState=title screens=title overlay=null
PASS SH_PHONE_390x844_RESTART_RUN_BY_INPUT - 重开后 flowState=playing screens=hud 血量=100 武器=longsword
PASS SH_PHONE_390x844_ONLY_SELF_REQUEST - 请求总数=1 非自身=0 http(s)=0 失败=0 url=file:///C:/Users/29221/works/deliverables/eota-v1-single.html
PASS SH_PHONE_390x844_NO_RUNTIME_ERRORS - 0 errors
报告：C:\Users\29221\AppData\Local\Temp\eota-single\verify-report.json
SHA256=2a52cbb921cbf737712294898248ba49d568cc0a04c33603445ced3d5f5f6773 BYTES=236905
SH_SUMMARY pass=38 fail=0
SINGLE_HTML_VERIFY=PASS
```

（退出码 0。完整 JSON 报告在 `%TEMP%\eota-single\verify-report.json`，是仓库外的临时文件。）

### 3.3 关键实测事实

- **断网**：桌面与手机两个浏览器上下文都先 `context.setOffline(true)` 再 `page.goto(file://…)`，页面照常加载并跑完整条流程。
- **零外部请求**：两端请求总数各 1 条，就是 `file:///…/eota-v1-single.html` 自己；`http(s)` 请求 0、失败 0。
- **素材**：两端 `sprites` 加载 44/44、failed 0；触控控件 6 个背景全部是 `data:image/png`；内联 70 条 PNG 解码后的字节与 sha256 与 dist 逐张相同。
- **桌面 1280×720**：真实键盘 `KeyD` 位移 51.21 px、`KeyJ` 使 attackCount 0→1；全程 标题→武器选择→战斗→暂停→三选一→步进 73 帧后死亡结算（`shardsGained:5`，印记入账 +5、局数 +1）→回标题→重开进入 playing 血 100。
- **手机 390×844**（`hasTouch:true, isMobile:true, deviceScaleFactor:3`）：触控层自动显示；用 CDP 真实触摸事件拖摇杆位移 52.96 px（joyX=1）、点攻击键 attackCount 0→1；6 个可见控件重叠 0、越界 0；同样走完 标题→武器选择→战斗→暂停→三选一→死亡结算→回标题→重开。
- **运行时错误**：两端 pageerror / console.error 均为 0。
- **负向测试**：把单文件副本里的 1 个 base64 字符改坏后跑同一个校验器，3 项变成不通过（内联素材哈希不符 1 张，两端加载 43/44 failed=1），退出码非 0；证明校验器确实会拦住坏产物。该副本已删除，原文件复跑仍 38/38 通过。

## 4. 校验器覆盖与不覆盖

- 覆盖（38 项）：单文件存在与字节/哈希；只有内联 script/style、无外链属性；无 http(s) 外链、无 `import(`、无 `fetch(`、CSS 无 `url(`；70 张内联图与 dist 逐张哈希一致；manifest 与 PNG 列表一致；内联 CSS 与 dist 逐字符相等；内联 JS 反向还原后与 dist 逐字符相等；两端各自的标题素材加载、触控自动判定、标题→武器选择→战斗、暂停恢复、真实输入移动与攻击、控件布局、三选一、结算、file:// 下存档写入、回标题、重开、仅 1 条自身请求、0 运行时错误。
- 不覆盖：真实手机硬件与真实触屏（手机端用 Edge 无头 + CDP 触摸事件模拟，与 #14 smoke 同一方法）；长时间手感/数值试玩；Safari / Firefox 等其它浏览器内核；`game/dist` 的 97 项 verify 与 20 项 smoke（本次没有改 dist 或既有源，未重跑、未覆盖 #15 验收工作树）。

## 5. 已知限制（与 #14 版本相同，原文见 `game/DELIVERY-v1.md` §7）

- 10 个延后素材 PNG 未落盘：剑气波用程序绘制占位，其余特效键不被引用（不在本文件内联，不加载）。
- 商店界面是程序占位，第一版不画界面、不接购买。
- 三选一「放弃换 10 金」是建议值：+10 金币、不返还刷新次数、不可撤销。
- 手感与数值尚未实机调校：全部按 JSON 表值接入并用无头浏览器固定 1/60 s 逐帧实测，没有真人长时间试玩。
- Boss 待机帧 0.45 s 为程序占位（`renderer.ts:359`，建议值 500 ms 未采纳，待 #15 实机确认）。
- `projectileRadiusPx = 3` 为 provisional；`swordWaveSpeedPx = 330` 为建议初值；祝福叠加手感与 Boss 四技能循环难度未做真人长时间试玩。
- 需人工试玩确认的 2 项帧时长：`heroWalkFrameSec`（0.12 s）、`enemyFrameSec`（0.3 s）；尚未在真实手机硬件浏览器上长时间试玩。
- 最小支持视口：`568×320`、`844×390`、`1100×600`、`1280×720`（CSS px）；超出参考视口为尽力而为。
- 存档：`file://` 下 localStorage 归属于「打开它的那个浏览器」的该文件，与 dist 版（http 4173）不相通；换浏览器 / 换设备 / 换路径可能读不到旧存档。
- 单文件不内联 sourcemap；`.js.map` 不随文件交付。
- `docs/review/round2-findings.md:87` 的 `hotkeyElements=35` 应为 14（沿用 #14 的登记更正；本次写范围未含 `docs/review/`）。

## 6. 独立复跑

在 `C:\Users\29221\works` 下：

```
node game/tools/build_single_html.mjs
node game/tools/verify_single_html.mjs
```

- 预期：两条命令退出码均为 0；构建末行打印 `SINGLE_HTML_BUILD=PASS` 与 `EXIT=0`，校验末行打印 `SINGLE_HTML_VERIFY=PASS` 与 `SH_SUMMARY pass=38 fail=0`。
- 构建会重写 `deliverables/eota-v1-single.html`，字节与 sha256 应保持 236,905 / `2a52cbb9…` 不变。
- 校验只读文件、不写仓库；`--report <文件>` 可把 JSON 报告写到仓库外临时位置。

## 7. 本次写范围（4 个路径，其余未动）

- `deliverables/eota-v1-single.html`（新）
- `game/tools/build_single_html.mjs`（新）
- `game/tools/verify_single_html.mjs`（新）
- `docs/delivery/single-html-v1.md`（新，本文件）

未改：`game/dist`、`game/src`、`game/scripts`、game 其它既有文件、`docs/design/**`、`assets/**`；未重启或占用 4173 preview。
