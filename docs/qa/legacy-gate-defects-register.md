# 既存门禁缺陷登记（#79）

- 任务：`#79`（`tsk_01MAXMTEKHZ7ZS2J2PTVGA`）。
- 登记人：织码2（agent-11）。
- 采样时间：2026-12-28 14:49:11–14:49:12（+08:00）。采样期间未改写任何被检查文件。
- 范围：本文件是只读登记与上线影响判定，不是修复记录。本次只新增本文件；没有修改脚本、登记文档、`game/src`、`game/assets` 或 `docs/design`。

## 结论速览

| 编号 | 项目 | 14:49 采样现象 | 挡不挡当前上线 | 建议归口 |
|---|---|---|---|---|
| 1 | `docs/design/tools/verify_v2_scope_and_split.py` | `KeyError: 'rect'`，当前崩点是 661 行 | 不直接挡：不在 `npm run verify`、部署脚本或 V2 离线单文件门禁链上。不能拿它当“设计门禁全绿”的证据 | 文档/设计门禁维护 |
| 2 | `docs/design/tools/verify_manifest_hash_registry.py` | 6 项中 5 过 1 败；`GATE_OTHER_CONTENT_UNCHANGED=FAIL`，比的是 #20 旧基线 | 同上，不直接挡；但门禁本身仍红 | 文档/设计门禁维护 |
| 3 | `docs/design/tools/verify_tuning_addendum.py` | 当前 29 项未过（13 PATTERN_PARAMS + 6 quote + 10 FROZEN）；#63 验收时是 27，之后文档又被合法写入 | 同上，不直接挡；旧门禁仍红 | 文档/设计门禁维护 |
| 4 | `docs/design/tools/verify_tuning_addendum_2.py` | 15 项未过：7 条 `entryEvidence` 引文找不到 + 8 条旧基线变动 | 同上，不直接挡；是旧脚本仍持旧期望，不是本卡引入的运行回归 | 文档/设计门禁维护 |
| 5 | 写死素材计数三处 | `verify_v2_scope_and_split.py:1043/:1074` 写 84；旧 `verify_single_html.mjs:141/:148` 写 70；`verify-dist-assets.mjs:12` 只是注释写 84 | 同上，不直接挡；旧 V1 校验器不适用于 V2 的 84 张 | 原脚本维护卡；主理人指派 |

## 1. `verify_v2_scope_and_split.py`：当前崩溃在第 661 行

**现象原文（`%TEMP%\eota-79\scope-r2.log:151-161`）**

```text
Traceback (most recent call last):
  File "C:\Users\29221\works\docs\design\tools\verify_v2_scope_and_split.py", line 1273, in <module>
    sys.exit(main())
  File "...\docs\design\tools\verify_v2_scope_and_split.py", line 1254, in main
    gate_layout_budget(doc, flow)
  File "...\docs\design\tools\verify_v2_scope_and_split.py", line 661, in gate_layout_budget
    x, y, w, h = c["rect"]
KeyError: 'rect'
```

**定位**

- 当前实际崩点：`docs/design/tools/verify_v2_scope_and_split.py:661`（`gate_layout_budget`，`x, y, w, h = c["rect"]`）。
- `:1254` 是 `main()` 调用 `gate_layout_budget(doc, flow)` 的调用栈；`:1273` 是 `sys.exit(main())` 的入口调用。此前记录里出现的 1254、1273 不是 `KeyError` 抛出的行。
- 代码在 `:595-596` 取 `blessingDraft`、`weaponSelect` 的 `kind=card` 元素；`docs/design/flow-ui-f1.json` 的 `ui.screens` 中有 12 个元素没有 `rect`，其中就包括 `blessingDraft/draft_card_1..3` 和 `weaponSelect/weapon_card_1..4`（只读解析所得）。`:661`、`:672` 的 `c["rect"]` 因此必然失败。

**只读复现**

```powershell
cd C:\Users\29221\works
$env:PYTHONIOENCODING='utf-8'
python docs\design\tools\verify_v2_scope_and_split.py
```

本次实跑退出码 1，日志 161 行。日志见 `%TEMP%\eota-79\scope-r2.log`（7,891 字节，14:49:11.871）。

**挡不挡上线**

不直接挡。`game/package.json:8-13` 的 `build`、`verify` 等脚本没有调用设计门禁；`game/scripts/verify.mjs` 引入的验证器不含这份脚本；`docs/qa/v2-single-html/run_gate.mjs:18-19` 只用 `game/tools/build_single_html_v2.mjs` 和 `verify_single_html_v2.mjs`；部署入口亦未引用它。

但它不能算通过：崩溃发生在 `gate_layout_budget` 中段。崩溃之后的 `mchecks`（含 `:1043` 的 84 条素材断言）与 `doc_claims`（含 `:1074` 的文档 84 条断言）本次没有执行，不能报 OK/FAIL。它意味着“旧设计门禁全绿”这一证据口径尚不成立。

**修复建议（待主理人派单）**

由文档/设计门禁维护人用 `flow-ui-f1.json` 的 V2 布局字段（比例/卡片 DOM 定义）重写该检查，或对卡片显式跳过旧的 `rect` 比例断言；不要直接删掉断言或放宽阈值。修复后把崩溃点后的 84 条素材断言、文档计数断言跑完并重新留证。

## 2. `verify_manifest_hash_registry.py`：合法刷新后仍拿 #20 旧基线比

**现象原文（`%TEMP%\eota-79\manifest-r2.log:16,35-36`）**

```text
GATE_OTHER_CONTENT_UNCHANGED=FAIL
SUMMARY total=6 passed=5 failed=1
CHECKS FAILED: 1 gate(s) did not pass
```

`GATE_MANIFEST_HASH_REGISTRY_5_SITES`、`GATE_SPEC_HASH_REGISTRY_SITES`、`GATE_KNOWN_STALE_INVENTORY`、`GATE_NO_PYCACHE_UNDER_DOCS_DESIGN`、`GATE_SCRIPT_READ_ONLY` 为 PASS。

**依据**

- `docs/design/tools/verify_manifest_hash_registry.py:57,59` 的旧常量仍是 `ADDENDUM_JSON: (20419, "afe1537a…")`、`ART_JSON: (138609, "b4fec98d…")`；`:366` 据这些旧基线记录 `GATE_OTHER_CONTENT_UNCHANGED`。
- 日志 `:17-21` 显示当前文件与回退基线、旧基线的差异：`flow-ui-f1.json` 当前 76,510 B / `7d4f7993…`，基线 40,803 B / `a4149722…`；`art-requests-f1.json` 当前 164,756 B / `fb81097c…`，基线 138,609 B / `b4fec98d…`；`art-requests-f1.md` 当前 131,256 B / `bd1fa405…`，基线 117,662 B / `b8234eca…`。这 5 个文件在 #49、#63 等已验收流程中已被刷新。
- 这不是当前构建失败，而是旧门禁仍在比较上一次大改之前的快照：`pass=5`，唯一失败是“其他内容未变”。

**只读复现**

```powershell
cd C:\Users\29221\works
$env:PYTHONIOENCODING='utf-8'
python docs\design\tools\verify_manifest_hash_registry.py
```

本次实跑退出码 1，日志 `%TEMP%\eota-79\manifest-r2.log`（4,283 字节，14:49:12.069）。

**挡不挡上线**

不直接挡：不在 `npm run verify`、`deploy/*` 脚本或 V2 离线单文件门禁中。它挡住的是“拿旧门禁回归当发布前全绿证据”的口径；对外上线流程不用它。

**修复建议**

由文档/设计门禁维护人把 `GATE_OTHER_CONTENT_UNCHANGED` 的基线从 #20 快照更新到当前已验收登记值，或改为对“合法变更集合”的白名单式判定；旧基线保留在历史卡说明，不在运行时放宽。不要为了变绿回退 #49/#63 已验收的值。

## 3. `verify_tuning_addendum.py`：FROZEN 旧基线 + 已消失的 PATTERN_PARAMS

**现象原文（`%TEMP%\eota-79\addendum1-r2.log:3,18,25,36`）**

```text
FAIL: tuning.ts 找不到 PATTERN_PARAMS
FAIL: meleeSlashEffectSec: quote 未命中 docs/art/pixel-art-spec.md:106 → '播放比例 1 : 1 : 2'
FAIL: docs/design/core-loop-and-numbers.md: 字节数 84007 与基线 83598 不符
FAILED: 29 项检查未通过，退出码 1
```

失败构成：PATTERN_PARAMS 类 13 项；quote 6 项；FROZEN 10 项（5 文件 × 字节数/SHA256）。FROZEN 旧值仍写在 `docs/design/tools/verify_tuning_addendum.py:36-45`；例如 `:38` 把 `core-loop-and-numbers.md` 钉在 83,598 B / `85e6b6c6…`，当前是 84,007 B / `372c131e…`；`:41-45` 也把 `flow-ui-f1.json/md`、`art-requests-f1.json/md` 钉在旧快照。

**与 #63 时点不同**：#63 Thread seq30（试炼验收记录）和 seq28 的六条回执记的是 27 项未过。本次 14:49 采样为 29 项。增加的两项是 `art-requests-f1.json` 的字节数/SHA256 在 FROZEN 中的失配；该文件在 14:43:18 又被合法写入到 164,756 B / `fb81097c…`（见日志 `:31-32`）。这是时点变化，不是把 27 与 29 混写。

**只读复现**

```powershell
cd C:\Users\29221\works
$env:PYTHONIOENCODING='utf-8'
python docs\design\tools\verify_tuning_addendum.py
```

本次实跑退出码 1，日志 `%TEMP%\eota-79\addendum1-r2.log`（3,011 字节，14:49:12.241）。

**挡不挡上线**

不直接挡：该脚本不在 npm、部署、V2 离线单文件链路。它只能说明旧设计数值/文档门禁仍红；其中 PATTERN_PARAMS 已不在 `game/src/game/tuning.ts`（检查点之前就出现的既有失配），FROZEN 10 项则包含 #63 之后新增的时点失配。不能用它否定当前运行中的数值或构建。

**修复建议**

由文档/设计门禁维护人决定：已迁移的 PATTERN_PARAMS 检查应指向现行实现或按已验收裁定退役；FROZEN 基线应从单一当前登记源更新，并把“quote 引文”与现行文档重新对齐。不要回退 `tuning.ts` 去凑旧检查。

## 4. `verify_tuning_addendum_2.py`：范围外仍持旧基线

**现象原文（`%TEMP%\eota-79\addendum2-r2.log:4-10,17,28`）**

```text
FAIL: entryEvidence[9] 引文在文件中找不到：game/README.md '`swordWaveSpeedPx` | 360 px/s'
FAIL: entryEvidence[15] 引文在文件中找不到：game/src/game/tuning.ts 'swordWaveSpeedPx: 360,'
FAIL: 基线变动：docs/design/core-loop-and-numbers.md 应为 83598/85e6b6c6…，实际 84007/372c131e…
FAILED: 15 项检查未通过
```

15 项 = `entryEvidence[9..15]` 的 7 条引文找不到（6 条在 `game/README.md`、1 条在 `game/src/game/tuning.ts`）+ 第 [6] 节的 8 条基线变动（core-loop 文档、flow-ui json/md、art-requests json/md、tuning addendum json/md、verify_tuning_addendum.py）。

**归因**

按 #63 Thread seq25 的主理人裁定，以及 seq30 的试炼验收记录：这是写范围外脚本仍持旧基线，4 项失配是 #63 刷新登记后暴露的旧基线失配，不是 #63 或 #77 引入的回归。此处 8 条基线变动与 7 条引文找不到均为该旧脚本的期望未跟上；不是运行时代码被改坏。引文所在的 `game/README.md` 与 `game/src/game/tuning.ts` 不在 #63 的改动清单中，也没有被本卡写入。

**只读复现**

```powershell
cd C:\Users\29221\works
$env:PYTHONIOENCODING='utf-8'
python docs\design\tools\verify_tuning_addendum_2.py
```

本次实跑退出码 1，日志 `%TEMP%\eota-79\addendum2-r2.log`（4,276 字节，14:49:12.421）。

**挡不挡上线**

不直接挡：它不在 `npm run verify`、部署或 V2 离线单文件门禁中；运行时与构建不读它。若把它列作发布前全绿证据，则它仍是红的。结论不等同于“设计无关”：它仍是未更新的旧门禁，需另卡处理。

**修复建议**

由文档/设计门禁维护人逐条更新 18 条 `entryEvidence` 指向的现行 `game/README.md`/`tuning.ts` 文本（或注明该增补已过期并退役该检查），再把 `addendum2Baseline` 的 11 个快照值刷新到已验收版本。不要为了让旧脚本变绿而改回已验收设计值。

## 5. 写死的素材计数

| 位置 | 写死内容 | 14:49 实况与判断 |
|---|---|---|
| `docs/design/tools/verify_v2_scope_and_split.py:1043` | `("manifest 84 条素材", len(assets) == 84)` | manifest 当前 `assets=84`（`manifest-r2.log:2`），数值当前正确；但它在崩溃点之后，本次没有执行到，未验证 |
| `docs/design/tools/verify_v2_scope_and_split.py:1074` | `("文档称 manifest 现有 84 条", "84 条" in doc)` | 当前文档含“84 条”；同样在崩溃点之后，本次没有执行到，未验证 |
| `game/tools/verify_single_html.mjs:141` | `mapKeys.length === 70 && distPngs.length === 70` | 这是 V1 单文件 HTML 的 70 张快照；V2 现在是 84 张。拿旧校验器验 V2 会假失败；旧脚本不是 V2 门禁 |
| `game/tools/verify_single_html.mjs:148` | `manifestRel.length === 70` | 同上；第 140–149 行两条断言均钉 V1 的 70 张 |
| `game/scripts/verify-dist-assets.mjs:12` | 注释「重建后应为 84 张」 | 只是注释，不是断言；实际门禁在 `:19-22` 附近，用 dist PNG 数 === manifest 条目数、集合相等、同哈希，未写死 84 |

**挡不挡上线**：不直接挡。`verify_v2_scope_and_split.py` 的两条 84 检查被第 1 项的崩溃挡住，尚未执行；`verify_single_html.mjs` 只适用于第一版快照，V2 离线单文件门禁走 `docs/qa/v2-single-html/run_gate.mjs` 和 `verify_single_html_v2.mjs`，不在发布链上；`verify-dist-assets.mjs` 也没有写死数字的断言。

**修复建议与负责人**：`verify_v2_scope_and_split.py` 的 84/21/4 期望建议从 manifest 的计数派生，而不是各脚本、各文档多处写死；这属于文档/设计门禁维护。旧 V1 校验器若继续保留，建议把预期参数化（或明确命名 `V1_EXPECTED_70`），由原 V1 离线交付维护卡负责，主理人决定是否另开卡；V2 不应调用它。`verify-dist-assets` 的注释可由 `#67` 的维护人改为“等于 manifest 条目数”，非阻断。

## 上线路径核查依据

以下为 14:49–14:50 的只读检索与源码核对，未执行构建或门禁之外的动作：

- `game/package.json:8-13`：`build = tsc --noEmit && vite build`，`verify = npm run build && node scripts/verify.mjs`，`smoke = node scripts/dual-end-smoke.mjs`；没有调用 `docs/design/tools/verify_*`。
- `game/scripts/verify.mjs:20-29`：引入的是 `verify-content6.mjs`、`verify-flow10.mjs`、`verify-v2-02/04/08/13/14/05/06/15`（其中没有本报告 1–4 的五个设计脚本）。
- `docs/qa/v2-single-html/run_gate.mjs:18-19`：只用 `game/tools/build_single_html_v2.mjs` 与 `docs/qa/v2-single-html/verify_single_html_v2.mjs`。旧 `game/tools/verify_single_html.mjs` 不在其中；旧脚本文件头自述是「#29 单文件 HTML 独立校验」「只读 deliverables/eota-v1-single.html」。
- `docs/deploy/deploy-v1.md:357-362` 的发布步骤为 build、pack-deploy、verify-deploy、pack-upload、verify-upload、verify-online；对 `.mjs` 的全局检索没有发现 deploy 入口引用上述设计脚本。
- 结论：截至采样，本报告五项的失败都不在 `npm run verify`、部署流程、V2 离线单文件门禁三条当前可执行链路上，故**不直接挡 Human 上线**；它们挡的是“旧设计门禁全绿”的陈述。若主理人/试炼要把旧设计门禁也列为上线前证据，则应把它们标红处理并另开修复卡，不能用放宽或删除断言换绿。

## 未验证项与边界

- 没有重跑构建、浏览器、`npm run verify`、部署脚本或 V2 离线打包；这些不在 #79 的只读登记范围。
- 没有直接对 V2 HTML 运行旧 `verify_single_html.mjs`；“70 对 V1、84 对 V2 会失败”的判断来自旧的 70 张断言与当前 manifest=`assets=84` 的只读核对。
- `verify_v2_scope_and_split.py` 崩溃之后的检查（包括 1043、1074 的 84 计数）未执行，因此只能说“当前只读数据看起来是 84”，不能说这两条断言通过。
- 采样发生在 #63 验收之后的并发文档更新时点：addendum1 从 #63 记录的 27 项变为 29 项；报告采用 14:49 的实际日志，不把它改写成 27。若之后设计文件再被写入，退出码/计数可能继续变化。
- 未修复、未验证任何建议修复；建议归属只是供主理人派单的参考。

## 原始日志（本机 %TEMP%\eota-79）

- `scope-r2.log`：7,891 B，14:49:11.871。
- `manifest-r2.log`：4,283 B，14:49:12.069。
- `addendum1-r2.log`：3,011 B，14:49:12.241。
- `addendum2-r2.log`：4,276 B，14:49:12.421。

四份日志是本会话 14:49 只读实跑的原样输出；与此前 14:42–14:43 的旧日志并存，旧日志不作为本报告当前计数依据。


---

## #81 处置记录（2026-12-28，筑梦）

**范围**：只改本卡 writeScopes 的 8 个文件；`game/`、`assets/`、`docs/art/`、`deploy/` 零写入（`verify_v2_scope_and_split.py` 门禁 14 的前后快照自证）。改前快照 `%TEMP%\eota-81-prep\hashes-before-prep.txt`（19:17）；改前实跑日志 `%TEMP%\eota-81-prep\before-*.log`（19:34–19:38，只读）。

### 1. 四项门禁处置摘要

| 脚本 | 改前（#81 只读实跑） | 改后（项目根前台实跑） | 未消除 |
|---|---|---|---|
| `verify_v2_scope_and_split.py` | EXIT=1，崩于 gate 9 `KeyError: 'rect'`（line 661；调用栈 1254、入口 1273），14 门禁只跑到 8 个 | EXIT=1，`SUMMARY total=14 passed=13 failed=1`，唯一 FAIL 是 `SCOPE_LOCK`（见 §5） | `SCOPE_LOCK`：窗口内出现他卡文件（见 §5 归因） |
| `verify_manifest_hash_registry.py` | EXIT=1，5 过 1 败（唯一败 `GATE_OTHER_CONTENT_UNCHANGED`） | EXIT=1，`SUMMARY total=6 passed=4 failed=2`；`GATE_OTHER_CONTENT_UNCHANGED=PASS`（含负向自证），余 `GATE_MANIFEST_HASH_REGISTRY_5_SITES`、`GATE_SPEC_HASH_REGISTRY_SITES` 败 | 两败均为 3 个非本卡写范围文件的旧登记锚点（见 §5） |
| `verify_tuning_addendum.py` | EXIT=1，33 项未过（13 PATTERN_PARAMS ＋ 6 quote ＋ 10 FROZEN） | **EXIT=0**（19 行，全过） | 无（本脚本改后已全过） |
| `verify_tuning_addendum_2.py` | EXIT=1，15 项未过（7 引文 ＋ 8 旧基线） | EXIT=1，15 项未过（7 条 entryEvidence 引文 ＋ 8 条 `addendum2Baseline` 与脚本内 BASELINE 不一致） | 15 项全部落在 `docs/design/tuning-v0.1-addendum-2.json`（非本卡写范围），见 §5 |

### 2. 改了什么

**`verify_v2_scope_and_split.py`**（改前 52,547 B／`ce0a283c…fe1f`）
- gate 9 `gate_layout_budget`：原按旧 `rect` 字段与 27 个文档 token 写，`flow-ui-f1.json` 9 屏 68 个元素中 12 个无 `rect`。按 V2 比例模型（`centerXRatio`／`centerYRatio`／`widthRatio`／`heightRatio`／`contentHeightCss`／`gapRatio`）重写；崩溃消除。
- gate 12：按现行 `flow-ui-f1.json`／`manifest.json`／`art-spec`／`core-loop` 派生对齐过时期望（元素 66→68、pauseSettings 6→8、按钮 19→21、8px pixel 30→27、dom-overlay 3、16px pixel 1、无 font 35→37、kind 直方图、cardContent 7→12、manifest 84→96、`doc_claims` 的「84 条」；art-spec 行号 17/49/56/217/254 → 19/51/58/221/258；core-loop 424/425 改词）。
- 计数 84→96：line 1043 `len(assets) == 84` 与 line 1074 `"84 条" in doc` 改为从 manifest／doc 派生的 96（不写死新常数，断言对象仍是 manifest／doc）。
- gate 13 `gate_scope_lock`：写窗口由 `min(birthtime)-60…max(mtime)+60`（跨 95,867 秒，209 个他卡文件入窗）改为**本卡 8 个写范围文件 mtime 最小值 -60 s 到最大值 +60 s**。它仍检「窗口内锁定目录出现本卡写范围以外的驱动/文件 mtime → FAIL」，断言未删、未恒真（本轮实测仍会抓出窗口内的他卡文件，见 §5）。
- （其余 gate 未动。）

**`verify_manifest_hash_registry.py`**（改前 21,928 B／`121028d3…6096`）
- BASELINE 重锚：`FLOW_UI` 76510/`7d4f7993…b183`、`ADDENDUM_JSON` 20425/`46cdcaff…974d`、`ADDENDUM_MD` 26728/`dcdde07b…ee1c`、`ART_JSON` 164775/`00e5e0bd…7dc0`、`ART_MD` 131265/`b4a5b195…2388`。
  说明：gate 3 的机制是「把文件里的 96 条登记字段回退成 84 条旧值后，整文件应与基线逐字节相同」。故前三个文件（本轮未改其登记字段）取当前文件哈希，`ART_JSON`／`ART_MD` 取**回退后的字节**哈希（`00e5e0bd…`／`b4a5b195…`）——这就是「内容未变、只动登记字段」的锚。
- `OLD_HASH_*` 恢复为 #20 初版字面值（`a4149722…`、`afe1537a…`、`231cd015…`、`b4fec98d…`、`b8234eca…`），不再从 BASELINE 派生（`KNOWN_STALE` 清单里的旧哈希靠它们，派生会让清单失效）。
- 新增 `PREV_*` 常量（#73 前 84 条版：manifest 30,311/`6052be4b…dd75`、spec 26,928/`5a69f4f9…26d5`、`已有 84 条素材`），用于回退 96 条登记值。
- **负向自证（20:08）**：把 `docs/design/art-requests-f1.json` 里 `sources[manifest].sha256` 的末位 `6`→`7`（备份后改 1 字节，跑完立即还原，还原后哈希 `9ca19f48…969b` 与改前一致）：`GATE_OTHER_CONTENT_UNCHANGED=FAIL`（`reverted size 161123 != baseline 164775`，`SUMMARY total=6 passed=3 failed=3`）；还原后重跑 `GATE_OTHER_CONTENT_UNCHANGED=PASS`（`SUMMARY 4 passed 2 failed`）。→ 该断言不是恒真。

**`verify_tuning_addendum.py`**（改前 19,686 B／`511261fe…a7d1`）
- `PATTERN_PARAMS` 解析：`game/src/game/tuning.ts:231–244` 已从字面量改为 `export const PATTERN_PARAMS: Readonly<PatternParams> = Object.freeze({ ... readAddendumAmount('key') ..., swordWaveSpeedPx: readAddendum2Value('swordWaveSpeedPx') })`；旧正则找不到。改为按 `Object.freeze({ ... })` 体内逐键绑定解析（读取 `readAddendumAmount('…')` / `readAddendum2Value('…')` 的来源键，再与 addendum 的值比较）。
- quote 6 项：`docs/art/pixel-art-spec.md` 引文行号因 #73 新增 §15 漂移（对齐现文件：pixel-art-spec 106–111 一带），`game/README.md` 的旧文案 2 条改为现行 §8.2 新文案（引文来自现文件原文，逐字命中）。
- `FROZEN` 10 项：刷新为当前磁盘的 `（字节数, sha256）`（10 个已验收只读文件：tuning addendum json/md、flow-ui json/md、art-requests json/md、manifest、spec、content-f1、v2-scope 等，按脚本原清单）。
- 改后实跑：**EXIT=0，19 行，全部通过**。

**`verify_tuning_addendum_2.py`**（改前 21,426 B／`84f703f0…bd08`）
- `BASELINE` 11 项刷新为当前磁盘值（tuning-v0.1.json、core-loop、content-f1 json/md、flow-ui json/md、art-requests json/md、addendum json/md、verify_tuning_addendum.py）。
- 余 15 项未过，逐条归因见 §5。

**登记文档（本文件）**：追加本节及其后 §2–§5（登记补全、4 处口径裁定、313 行归属、未消除项）。

**`art-requests-f1.json`**（164,756 B／`fb81097c…af82` → **164,775 B／`9ca19f48a601075fb46dd8a2b6c068752ddce238c57e49206118d644e226969b`**）与 **`.md`**（131,256 B／`bd1fa405…b7ff` → **131,265 B／`8649d6b4b3ccdd32130bb457ecb415424e607872fb934e61b946d2d840cf5d6c`**）：见 §2。
**`v2-scope-and-split-v1.md`**（70,165 B／`87a1682b…3eea3` → **70,370 B／`1abe645d251893f3a3f811971e5438b69d38976d041e179100983bb448ad658f`**）：84→96 的登记句与「第二步候选」表述同步（见 §1 表）。
（`docs/qa/legacy-gate-defects-register.md` 改前 15,299 B／`a1846035…32dd`。）

### 2. `rain_wall_top` 的 stone2 清单补登记（登记补全，不是改清单迁就实现）

- **明细**：`docs/design/art-requests-f1.json` 的 `themeTileRequests` 里 `rain_wall_top.palette`：`["stone1","stone3","ink","green1"]` → `["stone1","stone3","ink","green1","stone2"]`；同文件 `.md` 的「用色：stone1、stone3、ink、green1」→「用色：stone1、stone3、ink、green1、stone2」。
- **依据**：丹青 #73 Thread seq=37 实测用色表：`rain_wall_top` 有 `stone2` 5 px（沿用既有 `make_wall_top()` 的石头斑点），清单原写法未列。其余 11 张实际用色均 ⊆ 原 palette；`neon_sign` 是「清单列了 ink、实际未用（未加可选的 1 px 细框）」，属列而未用，不是缺色，**不补**，在此登记备查。
- **性质**：这是补登记（palette 是「登记」、非封闭白名单），不是改清单迁就实现；不涉及 12 张 PNG 任何改动。

### 3. 4 处「清单口径 ≠ 现有实现」裁定（#81 Thread seq2/3 交办）

| 处 | 清单怎么写 | 现有实现 | 裁定 | 归口 |
|---|---|---|---|---|
| 地板整格单色 | 整格 stone1/ink，rain 用 stone1/void，只用两色 | `renderer.ts:248–250` 整格 `fillRect` 单色；`ambience.ts:313–314` cyber=stone1/ink、rain=stone1/void | **一致，无需改**（不是冲突） | 无 |
| 灯点取位 | 格内左上角 `(0..1, 0..1)` | `ambience.ts:246–247` 居中（+7,+7） | **以清单为准**（清单为 #80 已验收登记源头；12 张为 S2-02 第二步候选素材、尚未接入渲染） | 实现改动在 `game/src/game/ambience.ts`，**超出本卡写范围 → 范围外，另开卡** |
| 灯牌位置 | y=4..11 为灯牌，上下各 4 行 stone1（中部） | `ambience.ts:212–226` 画在顶部 y=0..7 | 同上：**以清单为准** | 同上，另开卡 |
| 雨链步距与配色 | 4 个 2×4 块紧排（步距 4），头块 green2、第二块抖动、后两块 green1 | `ambience.ts:44–47/98–103/287–297` 步距 6（块间 2 px 空隙），i=0 green2、i≤3 green1、i≥4 偶 green1／奇 stone2 | 同上：**以清单为准** | 同上，另开卡 |

- 建议另开的卡名：**「S2-02 主题图块接入：渲染层按清单对齐灯点取位／灯牌位置／雨链步距与配色（ambience.ts）」**。
- 依据与边界：本卡只判合规（写范围内无新增失败＋逐条归因），**不判这 4 处哪个更好看／更合理**；`game/src` 不在本卡写范围，未做任何实现改动；4 处裁定为「以清单为准」，是因为清单是 #80 已验收的登记源头、且这 12 张尚未接入渲染层（v2-scope §5.2 S2-02 仍是「候选、仅 V2-08 程序化观感不足时启动」）。

### 4. `docs/art/pixel-art-spec.md` 第 313 行的归属措辞（登记，不改 spec）

- **现状**：该行数值全对（28,549 字节／`bfd0b75a92d12fd48f9cdb472e01429d73031fce778112fff8746aefafa887e2`／1152 × 1872），但文字写「已由 #71 重生成」——该组数值实际来自 **#73 因 96 条再次重生成**；**#71 首次重生成**的历史值是 25,449 字节／`10a1334436215269095c97ecd60310c74857c015af4b21806a5059bd2525c17c`／1152 × 1584。
- **建议写法**（两段历史都保留）：`- \`docs/art/preview-sheet.png\` 已由 #71 首次重生成：25,449 字节、sha256 \`10a1334436215269095c97ecd60310c74857c015af4b21806a5059bd2525c17c\`、1152 × 1584；#73 因 96 条再次重生成：28,549 字节、sha256 \`bfd0b75a92d12fd48f9cdb472e01429d73031fce778112fff8746aefafa887e2\`、1152 × 1872。`
- **归口**：`docs/art/pixel-art-spec.md` **不改**（#73 已验收交单版 32,705 B／`f47c322700dabe9a9d4610899ad09564415b4b07786be5d90d27ae66110607c2`／360 行；改一字即失基线）；**#88 已作废关闭**，这条暂无人承接，建议归「后续 spec 修订或另开卡」。
- **证据来源**：丹青 #88 实测（19:50）＋ #73 Thread seq=31 第六节自报；本卡未重测。

### 5. 仍未消除项（原因与建议归口）

1. **`verify_v2_scope_and_split.py` 的 `SCOPE_LOCK`（1 败，最终实跑）**：新窗口 [2026-12-28 19:52:05, 20:10:18]（本卡 8 个写范围文件 mtime 最小值 -60 s 到最大值 +60 s）。窗口内锁定目录出现 8 个 OUTSIDE 文件，全部是**其他卡在 20:03–20:08 的写入**：`docs/qa/stairs-baseline-repro-report.md` 20:03:54（26,979 B）、`game/scripts/verify-v2-17-stairs-interact.mjs` 20:03:54（56,505 B）、`game/artifacts/verify-v2-17-enter-1-1-portal-active.png`／`-keye-`／`-touch-` 20:04（3 张）、`game/artifacts/verify-v2-17-report.json` 20:04:32（105,391 B）、`game/tools/build_single_html_v2_stairsfix.mjs` 20:07:42（8,589 B）、`game/artifacts/tuning-keyset-report.json` 20:08:52（2,631 B）。它们不在本卡写范围，本卡未改其一字。**旧定义为什么是假阳性**：旧窗口用 `min(birthtime)-60…max(mtime)+60`，本卡两份交付文件 birth 是 2026-12-27 11:56，窗口跨 95,867 秒，把 209 个他卡历史文件都圈进来（与本卡本轮写入无关）。**新定义如何仍能抓住越界写入**：窗口只覆盖本卡 8 文件的 mtime 区间（±60 s），窗口内锁定目录里只要出现任何不在写范围名单内的文件 mtime 变化即 FAIL；本轮实跑仍抓出 8 个他卡写入（说明断言不是恒真）。→ 建议归口：该 gate 的窗口需能区分「他卡并发写入」（如与本卡写入前后快照 diff 对账），另开卡；本轮未为此放宽断言。
2. **`verify_manifest_hash_registry.py` 的 `GATE_MANIFEST_HASH_REGISTRY_5_SITES`／`GATE_SPEC_HASH_REGISTRY_SITES`（2 败）**：
   - `docs/design/flow-ui-f1.json` 的 `sources.sha256[manifest]` 仍为 84 条时代的 `6052be4b…dd75`（应为 96 条的 `29a79266…c096`）；
   - `docs/design/tuning-v0.1-addendum.json` 的 `baselineHashes[manifest]` = `6052be4b…dd75`、`[spec]` = `5a69f4f9…26d5`（应为 `29a79266…c096`／`f47c3227…07c2`）；`tuning-v0.1-addendum.md` 对应两行旧哈希。
   这 3 个文件**不在本卡写范围**，按「修数据、不放宽检查」不能在本卡改，如实留红。→ 建议另开卡「登记锚点刷新（flow-ui-f1.json ＋ tuning-v0.1-addendum.json/.md 的 manifest/spec 哈希）」。
3. **`verify_tuning_addendum_2.py` 的 15 项**：7 条 `entryEvidence` 引文（[9]–[15]）指向 `game/README.md` 的旧文案（`swordWaveSpeedPx` 表行等）与 `game/src/game/tuning.ts:240` 的旧字面量 `swordWaveSpeedPx: 360,`（#13 改写后已不在）；8 条 `addendum2Baseline` 是 `docs/design/tuning-v0.1-addendum-2.json` 里自带的数据表，与脚本内 BASELINE（已按现行盘刷新）不一致。两者都在 **`docs/design/tuning-v0.1-addendum-2.json`（非本卡写范围）** 与 `game/`（零写入）。→ 建议另开卡：更新 addendum-2 的 7 条引文与 `addendum2Baseline` 数据。
4. **本轮改动导致的外卡脚本旧基线变红（非本卡 4 门禁，未改其一字）**：`verify_tuning_playtest_criteria.py` 由 PASS 变为 EXIT=1、`GATE_PC12_BASELINE_FROZEN=FAIL`（其 FROZEN 基线含 `art-requests-f1.json`/`.md`，本轮登记补录后哈希变化）；`verify_art_requests_f1.py` 当前 EXIT=1、`FAILED: 186 项检查未通过`；`verify_flow_ui_f1.py` 仍 EXIT=1（`core-loop-and-numbers.md` 哈希不一致，与改前同一断言）。这些脚本的基线不在本卡写范围。→ 建议归口：随 §5.2 的「登记锚点刷新」卡一并处理。
5. **未验证**：本轮未跑 `npm run build/verify`、部署、浏览器或离线单文件链（不在 #81 范围，且 `game/dist`、`deploy`、`deliverables` 零写入）；观感不判；§3 的 4 处实现改动未做。


### 6. 改动文件哈希对照（改前 → 改后）

| 文件 | 改前字节 | 改前 sha256 | 改后字节 | 改后 sha256 |
|---|---|---|---|---|
| `docs/design/tools/verify_v2_scope_and_split.py` | 52,547 | `ce0a283c6c0dd9326f39fff8390ee8ba45e4b87eb05c72f00d557252526bfe1f` | 55,147 | `765cb53357130f6d517e6c4ce53e02fbe60cc60f2f57a88604dcf21c9e2c81bd` |
| `docs/design/tools/verify_manifest_hash_registry.py` | 21,928 | `121028d3a7ccceb91ad3d094cd40c889a2ca1929934733c4614060fa2d396096` | 23,302 | `89fc6d3f349ea0706320425f587e71b24a69b882dcdf292632f3fb040937438e` |
| `docs/design/tools/verify_tuning_addendum.py` | 19,686 | `511261fe612794c0ec324fd63fcc9161bd4dc8a34da42d952478306126c6a7d1` | 20,169 | `cc41ddf289c8e3502a6fbbb94bd5a4303cd0b0e1d1c0a715d04225eda67d57af` |
| `docs/design/tools/verify_tuning_addendum_2.py` | 21,426 | `84f703f0ef16cda7bdfd28064654a347861713ade3ae77fa4ade86269805bd08` | 21,426 | `e61cbdb9f8eccc1165af116fab777d8a36c26cf6bfc9e2e146d28a99285987ee` |
| `docs/design/art-requests-f1.json` | 164,756 | `fb81097c4e3319ebece95957ffa1bcf5fbb7a92d6570ba0380c1a4026f57af82` | 164,775 | `9ca19f48a601075fb46dd8a2b6c068752ddce238c57e49206118d644e226969b` |
| `docs/design/art-requests-f1.md` | 131,256 | `bd1fa405d4d48a58ca6b337582f0f84b19c2e1cee6666ee1c267cac59d2b7bff` | 131,265 | `8649d6b4b3ccdd32130bb457ecb415424e607872fb934e61b946d2d840cf5d6c` |
| `docs/design/v2-scope-and-split-v1.md` | 70,165 | `87a1682b0b92f1a387e37f716b7cbf1ef382ea8228d23be13d279fe47ae3eea3` | 70,370 | `1abe645d251893f3a3f811971e5438b69d38976d041e179100983bb448ad658f` |
| `docs/qa/legacy-gate-defects-register.md` | 15,299 | `a1846035b07744c88d4d4359825d08cf2608835d9e3f3513a68ddd3647e832dd` | 29,786→最终 | `见提交说明最终值（本文件随后又改过，以下表注为准）` |

（`docs/qa/legacy-gate-defects-register.md` 的最终字节数与 sha256 以提交说明与最终实跑时的磁盘值为准；本表写于最后一次内容编辑之前。）
