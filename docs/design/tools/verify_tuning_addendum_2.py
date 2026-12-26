#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""只读校验：docs/design/tuning-v0.1-addendum-2.json / tuning-v0.1-addendum-2.md

用法（在仓库根目录执行）：
    python -X utf8 docs/design/tools/verify_tuning_addendum_2.py

只读：本脚本不写任何文件。任一检查失败打印 FAIL 并以退出码 1 结束；
全部通过时最后一行打印 ALL CHECKS PASSED: ... 并以退出码 0 结束。
"""

from __future__ import annotations

import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
DOCS = ROOT / "docs" / "design"
JSON_PATH = DOCS / "tuning-v0.1-addendum-2.json"
MD_PATH = DOCS / "tuning-v0.1-addendum-2.md"
TUNING_PATH = DOCS / "tuning-v0.1.json"
ADD1_PATH = DOCS / "tuning-v0.1-addendum.json"
CONTENT_PATH = DOCS / "content-f1.json"

JSON_REL = "docs/design/tuning-v0.1-addendum-2.json"
MD_REL = "docs/design/tuning-v0.1-addendum-2.md"
SCRIPT_REL = "docs/design/tools/verify_tuning_addendum_2.py"

BASELINE = [
    ("docs/design/tuning-v0.1.json", 19186, "9afa735b385ab7affe2db6d19697b4fa1c681c465d349ed8457603edf339229d"),
    ("docs/design/core-loop-and-numbers.md", 83598, "85e6b6c6061524767e70acb61ef21d9591faba36db1d4f642b3826faabbd402e"),
    ("docs/design/content-f1.json", 49864, "9cb3152d50a9091516fb4d64ee23984f8307ac5f21538b54dd5924d1753d01ec"),
    ("docs/design/content-f1.md", 42615, "09effcf4251b033dca489dca07aadbc0563da7c9ea8083c5029d49c75a19cf51"),
    ("docs/design/flow-ui-f1.json", 40803, "a4149722cb3bcecabffffab2a4c05ca612b68f556e37b0032058990d06426daa"),
    ("docs/design/flow-ui-f1.md", 45747, "0c00b09ea2b0a4e977c44edda596c77446a4b41d58a8702d8911a1c42520d37f"),
    ("docs/design/art-requests-f1.json", 138609, "b4fec98d84066ae780cf2a6563797e33c7f8997da8a73930f36d33750cc4e849"),
    ("docs/design/art-requests-f1.md", 117662, "b8234eca1342cbb4a5b5bd0045448d68c5e45d903a67cf11beb5b880310b1f87"),
    ("docs/design/tuning-v0.1-addendum.json", 20419, "afe1537a4ebf8ae5142ac8a2731ab93f3f97de698030c28f1648541a1583ede3"),
    ("docs/design/tuning-v0.1-addendum.md", 26721, "231cd0153d96980e072479a526c632967f0917988b87c67991cfdb8b101c1b52"),
    ("docs/design/tools/verify_tuning_addendum.py", 19685, "e00ad48782ab8d879f4f3c89b43e7c36ed1ad54ca55df30ad0b16f9895cac1db"),
]

TOP_FIELDS = {
    "addendum2Schema",
    "addendum2Title",
    "addendum2Status",
    "addendum2Purpose",
    "addendum2FrozenTarget",
    "addendum2Conventions",
    "addendum2Triage",
    "addendum2Entries",
    "addendum2OpenQuestions",
    "addendum2Boundaries",
    "addendum2Baseline",
    "addendum2BaselineNote",
}

ENTRY_FIELDS = {
    "entryKey",
    "entryName",
    "entryGroup",
    "entryValue",
    "entryUnit",
    "entryValueLabel",
    "entryDataType",
    "entryTunability",
    "entryKind",
    "entryRelation",
    "entryRelationNote",
    "entryLinkedKeys",
    "entryBasis",
    "entryUsage",
    "entryCodeSpot",
    "entryReadmeSpot",
    "entryLegacyProgramValue",
    "entryIsSuggested",
    "entryNeedsPlaytest",
    "entrySuggestedBounds",
    "entryDerived",
    "entryDerivation",
    "entryEvidence",
}

BEGIN = "<!-- VERIFY_OUTPUT_BEGIN -->"
END = "<!-- VERIFY_OUTPUT_END -->"

FAILS: list[str] = []


def check(cond, msg: str) -> bool:
    if not cond:
        FAILS.append(msg)
        print("  FAIL: " + msg)
    return bool(cond)


def sha256_of(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def collect_keys(node, acc: set) -> set:
    """递归收集 JSON 中出现的所有键名（任意层级）。"""
    if isinstance(node, dict):
        for k, v in node.items():
            acc.add(k)
            collect_keys(v, acc)
    elif isinstance(node, list):
        for v in node:
            collect_keys(v, acc)
    return acc


def main() -> int:
    for p in (JSON_PATH, MD_PATH):
        check(p.is_file(), "缺少文件：%s" % p.relative_to(ROOT).as_posix())
    if FAILS:
        print("FAILED: %d 项检查未通过（前置文件缺失，后续检查跳过）" % len(FAILS))
        return 1

    raw = JSON_PATH.read_bytes()
    try:
        data = json.loads(raw.decode("utf-8"))
    except Exception as exc:  # noqa: BLE001
        print("FAIL: JSON 不能解析：%r" % (exc,))
        print("FAILED: 1 项检查未通过")
        return 1

    md = MD_PATH.read_text(encoding="utf-8")
    tuning = json.loads(TUNING_PATH.read_text(encoding="utf-8"))
    add1 = json.loads(ADD1_PATH.read_text(encoding="utf-8"))
    content = json.loads(CONTENT_PATH.read_text(encoding="utf-8"))

    print("[0] 加载：%s 可解析（%d 字节），%s 存在" % (JSON_REL, len(raw), MD_REL))

    # ---- [1] 顶层结构与固定约定 -------------------------------------------
    check(isinstance(data, dict), "顶层必须是 JSON 对象")
    check(set(data.keys()) == TOP_FIELDS,
          "顶层字段应恰为 %d 个约定字段，实际 %r" % (len(TOP_FIELDS), sorted(set(data.keys()) ^ TOP_FIELDS)))
    check(data.get("addendum2Schema") == "eota.tuning-addendum/2.0", "addendum2Schema 应为 eota.tuning-addendum/2.0")
    check(isinstance(data.get("addendum2Status"), str) and data["addendum2Status"], "addendum2Status 非空")
    check(isinstance(data.get("addendum2Triage"), dict), "addendum2Triage 应为对象")
    tri = data.get("addendum2Triage", {})
    check(tri.get("suggestedKeys") == ["swordWaveSpeedPx"], "triage.suggestedKeys 应为 [swordWaveSpeedPx]")
    check(tri.get("runtimeTuningKeys") == ["swordWaveSpeedPx"], "triage.runtimeTuningKeys 应为 [swordWaveSpeedPx]")
    check(tri.get("keptLegacyKeys") == [], "triage.keptLegacyKeys 应为空数组")
    check(isinstance(tri.get("triageNote"), str) and tri["triageNote"].strip(), "triageNote 非空")
    fz = data.get("addendum2FrozenTarget", {})
    check(fz.get("frozenPath") == "docs/design/tuning-v0.1.json" and fz.get("frozenBytes") == 19186
          and fz.get("frozenSha256") == BASELINE[0][2] and fz.get("frozenReadOnly") is True,
          "addendum2FrozenTarget 与 tuning-v0.1.json 基线不一致")
    conv = data.get("addendum2Conventions")
    check(isinstance(conv, list) and len(conv) >= 5 and all(isinstance(x, str) and x.strip() for x in conv),
          "addendum2Conventions 应为至少 5 条非空字符串")
    oqs = data.get("addendum2OpenQuestions")
    check(isinstance(oqs, list) and len(oqs) >= 1, "addendum2OpenQuestions 至少 1 条")
    oq_ok = True
    if isinstance(oqs, list):
        for i, q in enumerate(oqs):
            if not isinstance(q, dict) or set(q.keys()) != {"oqTopic", "oqQuestion", "oqSuggestion", "oqWhy"} \
                    or not all(isinstance(q.get(k), str) and q[k].strip() for k in q):
                oq_ok = False
    check(oq_ok, "openQuestions 每条需含 oqTopic/oqQuestion/oqSuggestion/oqWhy 且非空")
    entries = data.get("addendum2Entries")
    check(isinstance(entries, list) and len(entries) == 1, "addendum2Entries 应恰有 1 条")
    print("[1] 顶层结构：%d 个顶层字段与约定一致；addendum2Entries 共 %d 条；triage/openQuestions 齐全"
          % (len(TOP_FIELDS), len(entries) if isinstance(entries, list) else -1))

    # ---- [2] 条目齐全 -----------------------------------------------------
    if isinstance(entries, list) and len(entries) == 1 and isinstance(entries[0], dict):
        e = entries[0]
    else:
        e = {}
    check(set(e.keys()) == ENTRY_FIELDS, "entry 字段应恰为 %d 个约定字段，差异 %r"
          % (len(ENTRY_FIELDS), sorted(set(e.keys()) ^ ENTRY_FIELDS)))
    check(e.get("entryKey") == "swordWaveSpeedPx", "entryKey 应为 swordWaveSpeedPx")
    check(isinstance(e.get("entryValue"), (int, float)) and not isinstance(e.get("entryValue"), bool)
          and e.get("entryValue") == 330, "entryValue 应为 330")
    check(e.get("entryUnit") == "px/s", "entryUnit 应为 px/s")
    check(e.get("entryValueLabel") == "330 px/s", "entryValueLabel 应为 330 px/s")
    check(e.get("entryDataType") == "number", "entryDataType 应为 number")
    check(e.get("entryTunability") == "T", "entryTunability 应为 T")
    check(e.get("entryKind") == "derived_design_value", "entryKind 应为 derived_design_value")
    check(e.get("entryRelation") == "new_field", "entryRelation 应为 new_field")
    check(e.get("entryIsSuggested") is True, "entryIsSuggested 应为 true")
    check(e.get("entryNeedsPlaytest") is True, "entryNeedsPlaytest 应为 true")
    check(e.get("entryLegacyProgramValue") == 360, "entryLegacyProgramValue 应为 360")
    for k in ("entryName", "entryGroup", "entryRelationNote", "entryBasis", "entryUsage", "entryCodeSpot", "entryReadmeSpot"):
        check(isinstance(e.get(k), str) and e[k].strip(), "字段 %s 必须是非空字符串" % k)
    check(e.get("entryLinkedKeys") == ["r_sword_wave", "rangePx", "widthPx", "pierce", "damageRatioByStar"],
          "entryLinkedKeys 与约定的关联键不一致")
    b = e.get("entrySuggestedBounds", {})
    check(isinstance(b, dict) and set(b.keys()) == {"entryMinInclusive", "entryMaxExclusive", "entryBoundsNote"},
          "entrySuggestedBounds 字段不全")
    check(b.get("entryMinInclusive") == 262 and b.get("entryMaxExclusive") == 360,
          "entrySuggestedBounds 区间应为 [262, 360)")
    check(b.get("entryMinInclusive", 0) <= e.get("entryValue", 0) < b.get("entryMaxExclusive", 0),
          "entryValue 必须在建议区间内")
    check(isinstance(b.get("entryBoundsNote"), str) and b["entryBoundsNote"].strip(), "entryBoundsNote 非空")
    d = e.get("entryDerived", {})
    check(isinstance(d, dict) and set(d.keys()) == {"derivedStepPxAt60Hz", "derivedLifetimeSec",
                                                     "derivedLifetimeTicks", "derivedWidthSweepSec"},
          "entryDerived 字段不全")
    check(d.get("derivedStepPxAt60Hz") == 5.5 and d.get("derivedLifetimeSec") == 0.333333
          and d.get("derivedLifetimeTicks") == 20 and d.get("derivedWidthSweepSec") == 0.054545,
          "entryDerived 的派生数应为 5.5 / 0.333333 / 20 / 0.054545")
    der = e.get("entryDerivation")
    check(isinstance(der, list) and len(der) >= 4 and all(isinstance(x, str) and x.strip() for x in der),
          "entryDerivation 应为至少 4 条非空字符串")
    ev = e.get("entryEvidence")
    check(isinstance(ev, list) and len(ev) == 18, "entryEvidence 应为 18 条")
    print("[2] 条目齐全：%s = %s（%s）；可调类型 %s；entryIsSuggested=%s；entryNeedsPlaytest=%s；entryLegacyProgramValue=%s"
          % (e.get("entryKey"), e.get("entryValue"), e.get("entryUnit"), e.get("entryTunability"),
             e.get("entryIsSuggested"), e.get("entryNeedsPlaytest"), e.get("entryLegacyProgramValue")))

    # ---- [3] 设计依据：逐条行号 + 原文引文回读 -----------------------------
    # 冻结设计文档（core-loop / content-f1 / flow-ui）行号固定，按 行号+引文 严格校验。
    # game/ 下的现状引文（README、tuning.ts、scene.ts）正被并行任务改动，行号可能漂移：
    # 这类条目只要求引文在文件内仍然存在；行号偏了记为 drift 并照实打印，不判失败。
    DESIGN_DOCS = {"docs/design/core-loop-and-numbers.md", "docs/design/content-f1.md",
                   "docs/design/flow-ui-f1.md"}
    ev_files: set[str] = set()
    n_strict = n_live = 0
    drift: list[str] = []
    if isinstance(ev, list):
        for i, item in enumerate(ev):
            ok = isinstance(item, dict) and set(item.keys()) == {"evidencePath", "evidenceLine", "evidenceQuote"}
            if not ok:
                check(False, "entryEvidence[%d] 字段应为 evidencePath/evidenceLine/evidenceQuote" % i)
                continue
            p = ROOT / item["evidencePath"]
            ev_files.add(item["evidencePath"])
            if not p.is_file():
                check(False, "entryEvidence[%d] 文件不存在：%s" % (i, item["evidencePath"]))
                continue
            lines = p.read_text(encoding="utf-8").splitlines()
            ln = item["evidenceLine"]
            if not isinstance(ln, int) or not (1 <= ln <= len(lines)):
                check(False, "entryEvidence[%d] 行号越界：%s:%r" % (i, item["evidencePath"], ln))
                continue
            if not (isinstance(item["evidenceQuote"], str) and item["evidenceQuote"].strip()):
                check(False, "entryEvidence[%d] 引文为空" % i)
                continue
            if item["evidencePath"] in DESIGN_DOCS:
                n_strict += 1
                if item["evidenceQuote"] not in lines[ln - 1]:
                    check(False, "entryEvidence[%d] 引文未命中原文：%s:%d %r"
                          % (i, item["evidencePath"], ln, item["evidenceQuote"]))
            else:
                n_live += 1
                hits = [k + 1 for k, s in enumerate(lines) if item["evidenceQuote"] in s]
                if not hits:
                    check(False, "entryEvidence[%d] 引文在文件中找不到：%s %r"
                          % (i, item["evidencePath"], item["evidenceQuote"]))
                elif ln not in hits:
                    drift.append("%s 记录 :%d → 现在 :%s" % (item["evidencePath"], ln, hits[0]))
    check(len(ev_files) == 5, "引文应跨 5 个文件，实际 %d 个" % len(ev_files))
    print("[3] 设计依据：%d 条引文跨 %d 个文件；冻结设计文档 %d 条按 行号+引文 严格命中；"
          "game/ 现状引文 %d 条按文件内存在性校验（行号漂移 %d 条，不判失败，以引文为准）"
          % (len(ev) if isinstance(ev, list) else 0, len(ev_files), n_strict, n_live, len(drift)))
    for d in drift:
        print("  [3] 行号漂移：%s" % d)

    # ---- [4] 推导算术复算 -------------------------------------------------
    v = e.get("entryValue", 0)
    step = v / 60.0
    lifetime = 110.0 / v if v else 0.0
    ticks = lifetime * 60.0
    sweep = 18.0 / v if v else 0.0
    check(abs(step - 5.5) < 1e-9 and step < 6.0, "单步位移应在 60Hz 下 < 6 px（复算 %.4f）" % step)
    check(abs(lifetime - 1.0 / 3.0) < 1e-9, "存活期 110/330 应为 0.3333 s")
    check(abs(ticks - 20.0) < 1e-9, "存活期应恰为 20 tick")
    check(lifetime < 0.42, "存活期应小于长剑攻击间隔 0.42 s")
    check(abs(sweep - 18.0 / 330.0) < 1e-9, "扫过自身宽度应为 18/330 s")
    check(110.0 / 0.42 <= 262.0, "下界 110/0.42≈261.9 封顶取 262")
    check(6.0 * 60.0 == 360.0, "上界 6 px × 60 Hz = 360 px/s（必须严格小于）")
    check(v < 360, "entryValue 必须严格小于 360 px/s 上界")
    print("[4] 推导算术：%.1f px/s ÷ 60 = %.1f px < 6 px；110 ÷ %.0f = %.4f s = %d tick < 0.42 s；"
          "18 ÷ %.0f = %.4f s；区间 [262, 360)" % (v, step, v, lifetime, round(ticks), v, sweep))

    # ---- [5] 与现有字段的关系 ---------------------------------------------
    rsw = [x for x in content.get("blessings", []) if x.get("id") == "r_sword_wave"]
    check(len(rsw) == 1, "content-f1.json 应恰有 1 条 r_sword_wave")
    eff = {}
    if rsw:
        effs = [x for x in rsw[0].get("effects", []) if x.get("op") == "spawnWaveProjectile"]
        check(len(effs) == 1, "r_sword_wave 应恰有 1 条 spawnWaveProjectile 效果")
        if effs:
            eff = effs[0]
    check(eff.get("rangePx") == 110 and eff.get("widthPx") == 18 and eff.get("pierce") == 1,
          "content-f1 的 r_sword_wave 应有 rangePx=110 widthPx=18 pierce=1")
    check(eff.get("damageRatioByStar") == [0.65, 1.0], "damageRatioByStar 应为 [0.65, 1.0]")
    check(eff.get("timing") == "onMeleeSwing" and eff.get("reqWeaponType") == "melee",
          "r_sword_wave 的 timing/reqWeaponType 应与 content-f1 一致")
    check(not any("speed" in str(k).lower() for k in eff.keys()),
          "r_sword_wave 的效果里现在不应有速度字段（本增补是新增）")
    tuning_keys = collect_keys(tuning, set())
    check("swordWaveSpeedPx" not in tuning_keys, "tuning-v0.1.json 里不应已有 swordWaveSpeedPx 键")
    ls = [w for w in tuning.get("weapons", []) if w.get("id") == "longsword"]
    check(len(ls) == 1 and ls[0].get("intervalSec", {}).get("value") == 0.42,
          "tuning-v0.1.json 的长剑 intervalSec.value 应为 0.42")
    print("[5] 与现有字段的关系：content-f1.json r_sword_wave.effects[0] 有 rangePx=110 / widthPx=18 / pierce=1 / "
          "damageRatioByStar=[0.65, 1.0] / timing=onMeleeSwing，无速度字段；tuning 无 swordWaveSpeedPx 键；"
          "长剑 intervalSec.value=0.42")

    # ---- [6] 键名在任意层级不与既有文件递归重名 ----------------------------
    add1_keys = collect_keys(add1, set())
    mine_keys = collect_keys(data, set())
    clash = sorted(mine_keys & (tuning_keys | add1_keys))
    check(not clash, "本增补的键与 tuning/第一份增补递归重名：%r" % (clash,))
    print("[6] 键名不冲突：本增补递归键 %d 个；tuning %d 个、第一份增补 %d 个，交集 %d"
          % (len(mine_keys), len(tuning_keys), len(add1_keys), len(clash)))

    # ---- [7] 已验收基线 SHA256 / 字节复算 -----------------------------------
    base_ok = True
    for relp, bts, sh in BASELINE:
        p = ROOT / relp
        if not p.is_file():
            base_ok = False
            check(False, "基线文件缺失：%s" % relp)
            continue
        got_b = p.stat().st_size
        got_s = sha256_of(p)
        if got_b != bts or got_s != sh:
            base_ok = False
            check(False, "基线变动：%s 应为 %d/%s，实际 %d/%s" % (relp, bts, sh, got_b, got_s))
    bl = data.get("addendum2Baseline")
    check(isinstance(bl, list) and len(bl) == len(BASELINE), "addendum2Baseline 应含 %d 项" % len(BASELINE))
    if isinstance(bl, list):
        for i, item in enumerate(bl):
            exp = BASELINE[i] if i < len(BASELINE) else None
            if not isinstance(item, dict) or set(item.keys()) != {"baselineFile", "baselineBytes", "baselineSha256"}:
                check(False, "addendum2Baseline[%d] 字段不符合约定" % i)
                continue
            if exp is None or (item["baselineFile"], item["baselineBytes"], item["baselineSha256"]) != exp:
                check(False, "addendum2Baseline[%d] 与脚本内的基线清单不一致：%r" % (i, item.get("baselineFile")))
    print("[7] 基线未变：%d 个已验收文件 字节与 SHA256 全部与 addendum2Baseline 一致（含 tuning-v0.1.json 与第一份增补 json/md/verify）"
          % len(BASELINE))

    # ---- [8] 边界声明 ----------------------------------------------------
    bd = data.get("addendum2Boundaries", {})
    check(isinstance(bd, dict) and set(bd.keys()) == {"writtenPaths", "untouchedPaths", "notInScope"},
          "addendum2Boundaries 应有 writtenPaths/untouchedPaths/notInScope")
    w = bd.get("writtenPaths", [])
    check(w == [JSON_REL, MD_REL, SCRIPT_REL], "writtenPaths 应恰为三个本卡文件")
    check(all((ROOT / x).is_file() for x in w), "writtenPaths 中每个文件都应存在")
    check(bd.get("untouchedPaths") == [b[0] for b in BASELINE], "untouchedPaths 应等于 11 个基线文件")
    check(bd.get("notInScope") == ["game/（程序是否改读由后续卡决定）", "assets/", "docs/art/"],
          "notInScope 应含 game/、assets/、docs/art/")
    print("[8] 边界：writtenPaths 恰为 3 个本卡文件且都存在；untouchedPaths 等于 11 个基线；notInScope 含 game/、assets/、docs/art/")

    # ---- [9] 人读文档与输出块 ---------------------------------------------
    for token in ("swordWaveSpeedPx", "330 px/s", "## 3. JSON 字段含义", "## 5. 取值依据",
                  "## 7. 未覆盖与限制", "## 8. 同源来源与基线哈希", "## 9. 校验脚本与实际运行输出"):
        check(token in md, "MD 缺少应有内容：%r" % token)
    check(md.count(BEGIN) == 1, "MD 中 VERIFY_OUTPUT_BEGIN 应恰出现 1 次，实际 %d" % md.count(BEGIN))
    check(md.count(END) == 1, "MD 中 VERIFY_OUTPUT_END 应恰出现 1 次，实际 %d" % md.count(END))
    m = re.search(re.escape(BEGIN) + r"\n(.*?)\n" + re.escape(END), md, re.S)
    check(m is not None, "MD 中找不到 BEGIN...END 包住的 实际运行输出 块")
    if m is not None:
        check(m.group(1).strip() != "", "MD 的 实际运行输出 块为空")
        check(("待回填" in m.group(1)) or ("ALL CHECKS PASSED" in m.group(1)),
              "MD 的实际运行输出块应是占位或真实输出")
    print("[9] MD：字段含义、取值依据、限制、基线表齐全；实际运行输出 起止标记各 1 次且块非空")

    if FAILS:
        print("FAILED: %d 项检查未通过" % len(FAILS))
        return 1
    print("ALL CHECKS PASSED: tuning-v0.1-addendum-2.json 与 tuning-v0.1-addendum-2.md 校验通过（[0]–[9] 十段全部 PASS），退出码 0")
    # 交单门禁：仅当以上检查全部通过时才打印，供 team submit 的 verification.gates 核对。
    print("GATE_ADDENDUM2_STRUCTURE = PASS")
    print("GATE_ADDENDUM2_ENTRIES_COMPLETE = PASS")
    print("GATE_ADDENDUM2_KEYS_UNIQUE = PASS")
    print("GATE_ADDENDUM2_BASELINE_UNCHANGED = PASS")
    return 0


if __name__ == "__main__":
    sys.exit(main())
