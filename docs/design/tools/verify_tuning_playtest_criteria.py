#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""只读校验 docs/design/tuning-playtest-criteria-v1.md（任务 #17）。

校验内容：
  [G1] 12 键覆盖：与第一份增补（params）+ 第二份增补（addendum2Entries 中需实机调校项）双向差集为空，
       且与文档开头索引表一致；value / unit / tunability 与对应增补条目完全一致。
  [G2] 判据字段完整且可执行：必填字段非空、依据引文逐条在源文件中真实存在、game/ 引用按引文不带行号、
       无「手感/舒适」类不可判定措辞、三档结论齐全、自动化方式与人工观察项明确、
       非纯自动判定的键在「人工试玩与限制」章节被逐一点名列出。
  [G3] 区间自洽：value ∈ basisRange、tuneRange ⊆ basisRange、passBand ⊆ tuneRange、
       passBand ⊆ value、measureUnit == unit，并核对 swordWaveSpeedPx 单步位移硬约束与蝙蝠摆动合成速度约束。
  [G4] 已验收基线未变且脚本只读：14 个既有文件的 SHA256 与字节数与基线完全一致；用 AST 自检本脚本无写文件调用。

退出码：全部通过为 0，任一不通过为 1。门禁行统一在末尾打印 ASCII `GATE_... = PASS` 或 `GATE_... = FAIL`。
注意：标准输出不打印本判据文档自身的字节数或哈希，以便把真实输出原文回填到文档中后再重跑结果不变。
"""
from __future__ import annotations

import ast
import hashlib
import json
import math
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
MD_REL = "docs/design/tuning-playtest-criteria-v1.md"
ADD1_REL = "docs/design/tuning-v0.1-addendum.json"
ADD2_REAL_REL = "docs/design/tuning-v0.1-addendum-2.json"
TUNING_REL = "docs/design/tuning-v0.1.json"

GATE_NAMES = [
    "GATE_PC12_KEY_COVERAGE",
    "GATE_PC12_CRITERIA_FIELDS",
    "GATE_PC12_RANGE_SELFCONSIST",
    "GATE_PC12_BASELINE_FROZEN",
]

FROZEN_BASELINE = {
    "docs/design/tuning-v0.1.json": {
        "bytes": 19186,
        "sha256": "9afa735b385ab7affe2db6d19697b4fa1c681c465d349ed8457603edf339229d",
    },
    "docs/design/core-loop-and-numbers.md": {
        "bytes": 83598,
        "sha256": "85e6b6c6061524767e70acb61ef21d9591faba36db1d4f642b3826faabbd402e",
    },
    "docs/design/content-f1.json": {
        "bytes": 49864,
        "sha256": "9cb3152d50a9091516fb4d64ee23984f8307ac5f21538b54dd5924d1753d01ec",
    },
    "docs/design/content-f1.md": {
        "bytes": 42615,
        "sha256": "09effcf4251b033dca489dca07aadbc0563da7c9ea8083c5029d49c75a19cf51",
    },
    "docs/design/flow-ui-f1.json": {
        "bytes": 40803,
        "sha256": "a4149722cb3bcecabffffab2a4c05ca612b68f556e37b0032058990d06426daa",
    },
    "docs/design/flow-ui-f1.md": {
        "bytes": 45747,
        "sha256": "0c00b09ea2b0a4e977c44edda596c77446a4b41d58a8702d8911a1c42520d37f",
    },
    "docs/design/art-requests-f1.json": {
        "bytes": 138609,
        "sha256": "b4fec98d84066ae780cf2a6563797e33c7f8997da8a73930f36d33750cc4e849",
    },
    "docs/design/art-requests-f1.md": {
        "bytes": 117662,
        "sha256": "b8234eca1342cbb4a5b5bd0045448d68c5e45d903a67cf11beb5b880310b1f87",
    },
    "docs/design/tuning-v0.1-addendum.json": {
        "bytes": 20419,
        "sha256": "afe1537a4ebf8ae5142ac8a2731ab93f3f97de698030c28f1648541a1583ede3",
    },
    "docs/design/tuning-v0.1-addendum.md": {
        "bytes": 26721,
        "sha256": "231cd0153d96980e072479a526c632967f0917988b87c67991cfdb8b101c1b52",
    },
    "docs/design/tuning-v0.1-addendum-2.json": {
        "bytes": 13809,
        "sha256": "6b76dd1a0d591d93984051fcf6add8adde71d96d4f8bd10c92f3c15bb1571eec",
    },
    "docs/design/tuning-v0.1-addendum-2.md": {
        "bytes": 16940,
        "sha256": "a4e2b3f5cf152f2f3d803ab99eb4fd52eefb6abe65919a7c6629cfc086872b77",
    },
    "docs/design/tools/verify_tuning_addendum.py": {
        "bytes": 19685,
        "sha256": "e00ad48782ab8d879f4f3c89b43e7c36ed1ad54ca55df30ad0b16f9895cac1db",
    },
    "docs/design/tools/verify_tuning_addendum_2.py": {
        "bytes": 21426,
        "sha256": "bccc850b4ff0223136317f559dddf0cdec61f31f3b2fd6967a92794942aec5dd",
    },
}

BANNED_VAGUE = [
    "手感",
    "舒适",
    "体验良好",
    "感觉良好",
    "很顺滑",
    "比较流畅",
    "看着舒服",
    "体验很棒",
    "feels good",
]

REQUIRED_TEXT_FIELDS = [
    "plainName",
    "sourceAddendum",
    "basisSummary",
    "metricName",
    "measureMethod",
    "verdictPass",
    "verdictTune",
    "verdictRedesign",
    "tuneDirection",
    "evidenceStatus",
]

ALLOWED_AUTOMATION = {"auto_headless", "auto_plus_manual", "manual_playtest"}
EPS = 1e-6


def read_text_rel(rel: str) -> str:
    return (ROOT / rel).read_text(encoding="utf-8-sig")


def extract_json_blocks(md: str) -> list[dict]:
    blocks = []
    for m in re.finditer(r"```json\s*\n(.*?)\n```", md, flags=re.S):
        obj = json.loads(m.group(1))
        if isinstance(obj, dict) and "key" in obj:
            blocks.append(obj)
    return blocks


def extract_index_rows(md: str) -> dict[str, list[str]]:
    rows: dict[str, list[str]] = {}
    for line in md.splitlines():
        s = line.strip()
        if s.startswith("|") and s.endswith("|"):
            cells = [c.strip() for c in s.strip("|").split("|")]
            if cells and re.fullmatch(r"`[A-Za-z][A-Za-z0-9]*`", cells[0]):
                rows[cells[0].strip("`")] = cells[1:]
    return rows


def contains_point(rng: dict, x: float) -> bool:
    lo_ok = x >= rng["min"] - EPS if rng["minInclusive"] else x > rng["min"] + EPS
    hi_ok = x <= rng["max"] + EPS if rng["maxInclusive"] else x < rng["max"] - EPS
    return lo_ok and hi_ok


def contains_interval(outer: dict, inner: dict) -> bool:
    if not contains_point(outer, inner["min"]) or not contains_point(outer, inner["max"]):
        return False
    if abs(inner["min"] - outer["min"]) <= EPS and not outer["minInclusive"] and inner["minInclusive"]:
        return False
    if abs(inner["max"] - outer["max"]) <= EPS and not outer["maxInclusive"] and inner["maxInclusive"]:
        return False
    return True


def gate_key_coverage() -> list[str]:
    notes = []
    md = read_text_rel(MD_REL)
    add1 = json.loads(read_text_rel(ADD1_REL))
    add2 = json.loads(read_text_rel(ADD2_REAL_REL))

    src_map: dict[str, tuple[str, dict, str, str]] = {}
    for p in add1["params"]:
        src_map[p["key"]] = (ADD1_REL, p, p["amount"], p["unit"])  # type: ignore[assignment]
    for e in add2["addendum2Entries"]:
        if e.get("entryNeedsPlaytest"):
            src_map[e["entryKey"]] = (ADD2_REAL_REL, e, e["entryValue"], e["entryUnit"])  # type: ignore[assignment]

    expected_keys = set(src_map)
    assert len(src_map) == 12 and len(expected_keys) == 12, f"两份增补需实机调校键数不是 12: {len(src_map)}"

    criteria = extract_json_blocks(md)
    md_keys = [c["key"] for c in criteria]
    assert len(md_keys) == 12, f"文档中判据 JSON 块数量不是 12: {len(md_keys)}"
    assert len(set(md_keys)) == len(md_keys), f"文档中存在重复键名: {md_keys}"

    missing = sorted(expected_keys - set(md_keys))
    extra = sorted(set(md_keys) - expected_keys)
    assert not missing and not extra, f"键名双向差集非空: missing={missing}, extra={extra}"

    rows = extract_index_rows(md)
    assert set(rows.keys()) == expected_keys, (
        f"总览索引表键集合与 12 键不一致: 缺 {sorted(expected_keys - set(rows.keys()))}, "
        f"多 {sorted(set(rows.keys()) - expected_keys)}"
    )

    for c in criteria:
        k = c["key"]
        src_rel, entry, amt, unit = src_map[k]
        assert c.get("sourceAddendum") == src_rel, f"{k}: sourceAddendum 应为 {src_rel}，实为 {c.get('sourceAddendum')}"
        assert c.get("value") == amt, f"{k}: value={c.get('value')} 与增补值 {amt} 不一致"
        assert c.get("unit") == unit, f"{k}: unit={c.get('unit')} 与增补单位 {unit} 不一致"
        exp_tuna = entry.get("tunability", entry.get("entryTunability"))
        assert c.get("tunability") == exp_tuna, f"{k}: tunability 与增补不一致"
        row = rows[k]
        val_tokens = re.findall(r"\d+(?:\.\d+)?", row[0])
        assert val_tokens and abs(float(val_tokens[0]) - float(c["value"])) < 1e-9, (
            f"{k}: 索引表取值列与 value={c['value']} 不一致（行内容 {row}）"
        )
        assert c["unit"] in row[1], f"{k}: 索引表单位列不含 {c['unit']}（{row}）"
    notes.append(f"12 键与两份增补双向差集均为空；索引表 12 行、取值/单位/可调等级与增补逐项一致")
    return notes


def gate_criteria_fields() -> list[str]:
    notes = []
    md = read_text_rel(md_rel_norm(MD_REL))
    for bad in BANNED_VAGUE:
        assert bad not in md, f"文档含不可判定措辞: {bad}"

    forbidden_patterns = [
        r"game/[A-Za-z0-9_./-]+:\d+",
        r"(?:scene|tuning|renderer|main|input|verify|content6)\.(?:ts|mjs):\d+",
        r"README\.md:\d+",
    ]
    for pat in forbidden_patterns:
        m = re.search(pat, md)
        assert m is None, f"发现 game/ 按行号引用（须按引文）: {m.group(0) if m else pat}"

    criteria = extract_json_blocks(md)
    manual_keys: list[str] = []
    quote_checks = 0
    for c in criteria:
        k = c["key"]
        for f in REQUIRED_TEXT_FIELDS:
            v = c.get(f)
            assert isinstance(v, str) and v.strip(), f"{k}: 必填文本字段 {f} 为空或非字符串"
            assert len(v.strip()) >= 8, f"{k}: 字段 {f} 过短（{len(v.strip())} 字），不足以作为可执行判据"
        assert isinstance(c.get("measureUnit"), str) and c["measureUnit"], f"{k}: measureUnit 为空"
        assert c.get("measureUnit") == c.get("unit"), f"{k}: measureUnit 与 unit 不一致"

        refs = c.get("basisRefs")
        assert isinstance(refs, list) and len(refs) >= 1, f"{k}: basisRefs 为空"
        for r in refs:
            fp, q = r.get("file"), r.get("quote")
            assert isinstance(fp, str) and fp and isinstance(q, str) and len(q) >= 4, f"{k}: basisRefs 项格式错误 {r}"
            assert (ROOT / fp).is_file(), f"{k}: 引文来源文件不存在 {fp}"
            assert q in read_text_rel(fp), f"{k}: 引文未在 {fp} 中逐字出现: {q}"
            quote_checks += 1

        auto = c.get("automation")
        assert isinstance(auto, dict), f"{k}: automation 字段缺失"
        lvl = auto.get("level")
        assert lvl in ALLOWED_AUTOMATION, f"{k}: automation.level 非法 {lvl}"
        mo = auto.get("manualObservation")
        assert isinstance(mo, str) and len(mo.strip()) >= 20, f"{k}: manualObservation 为空或过短"
        hs = auto.get("headlessSteps")
        assert isinstance(hs, list) and len(hs) >= 2 and all(isinstance(s, str) and s.strip() for s in hs), (
            f"{k}: headlessSteps 必须为非空步骤列表"
        )
        if lvl != "auto_headless":
            manual_keys.append(k)
        for bad in BANNED_VAGUE:
            blob = json.dumps(c, ensure_ascii=False)
            assert bad not in blob, f"{k}: 判据内容含禁用词 {bad}"

    sec_idx = md.find("## 4. 人工试玩与限制")
    assert sec_idx >= 0, "缺少「## 4. 人工试玩与限制」章节"
    sec4 = md[sec_idx:]
    assert "推导" in sec4 and ("未经" in sec4 or "尚未" in sec4), "第 4 节未声明推导值未经实机验证"
    for mk in manual_keys:
        assert f"`{mk}`" in sec4, f"非纯自动判定键 {mk} 未在第 4 节被点名列出"
    notes.append(f"必填字段非空且最小长度达标；{quote_checks} 条依据引文逐字命中源文件；无禁用措辞与 game/ 行号引用")
    notes.append(f"自动化分级：纯无头可判定 {len(criteria) - len(manual_keys)} 项，需人工参与 {len(manual_keys)} 项（均已在第 4 节点名列出观察要求）")
    return notes


def md_rel_norm(p: str) -> str:
    return p


def gate_range_selfconsist() -> list[str]:
    notes = []
    md = read_text_rel(MD_REL)
    criteria = extract_json_blocks(md)
    tuning = json.loads(read_text_rel(TUNING_REL))
    add2 = json.loads(read_text_rel(ADD2_REAL_REL))
    add2_entry = next(e for e in add2["addendum2Entries"] if e["entryKey"] == "swordWaveSpeedPx")

    by_key = {c["key"]: c for c in criteria}
    for c in criteria:
        k = c["key"]
        for name in ("basisRange", "tuneRange", "passBand"):
            rng = c.get(name)
            assert isinstance(rng, dict), f"{k}: 缺少区间 {name}"
            assert isinstance(rng["min"], (int, float)) and isinstance(rng["max"], (int, float)), f"{k}: {name} 端点非数值"
            assert rng["min"] <= rng["max"], f"{k}: {name} 下界大于上界 {rng}"
            assert isinstance(rng["minInclusive"], bool) and isinstance(rng["maxInclusive"], bool), f"{k}: {name} 缺少端点开闭标志"
        val = c["value"]
        assert contains_point(c["basisRange"], val), f"{k}: 设计取值 {val} 不在依据范围 basisRange 内"
        assert contains_point(c["tuneRange"], val), f"{k}: 设计取值 {val} 不在允许调值区间 tuneRange 内"
        assert contains_point(c["passBand"], val), f"{k}: 设计取值 {val} 不在通过带 passBand 内"
        assert contains_interval(c["basisRange"], c["tuneRange"]), f"{k}: tuneRange 超出 basisRange: {c['tuneRange']} vs {c['basisRange']}"
        assert contains_interval(c["tuneRange"], c["passBand"]), f"{k}: passBand 超出 tuneRange: {c['passBand']} vs {c['tuneRange']}"
        assert ("上调" in c["tuneDirection"]) and ("下调" in c["tuneDirection"]), f"{k}: tuneDirection 须同时写明上调与下调的触发方向"

    sw = by_key["swordWaveSpeedPx"]
    dt = float(tuning["engine"]["fixedDtSec"])
    max_step = float(tuning["engine"]["maxSingleStepDisplacementPx"])
    speed_cap_exclusive = max_step / dt
    assert sw["tuneRange"]["max"] < speed_cap_exclusive - 1e-6, (
        f"swordWaveSpeedPx tuneRange 上界 {sw['tuneRange']['max']} 违反单步位移 < {max_step} px（速度须严格 < {speed_cap_exclusive}）"
    )
    sb = add2_entry["entrySuggestedBounds"]
    assert sw["tuneRange"]["min"] >= sb["entryMinInclusive"] - 1e-6, "swordWaveSpeedPx tuneRange 下界低于第二份增补推导下界"
    assert sw["tuneRange"]["max"] <= sb["entryMaxExclusive"] - 1e-6, "swordWaveSpeedPx tuneRange 上界未落在第二份增补开区间上界之内"

    bat_spd = next(e["speedPx"] for e in tuning["enemies"] if e["id"] == "bat")
    f_max = by_key["batSineFreqHz"]["tuneRange"]["max"]
    a_max = by_key["batSineAmplitudePx"]["tuneRange"]["max"]
    peak_lat_speed = 2 * math.pi * f_max * a_max
    combined_step = math.hypot(peak_lat_speed, bat_spd) * dt
    assert combined_step < max_step, f"蝙蝠调值区间角点合成单步位移 {combined_step:.3f} px 超过 {max_step} px"

    notes.append("12 条全部满足 value ∈ passBand ⊆ tuneRange ⊆ basisRange（端点开闭一致），且 tuneDirection 含上调/下调双向规则")
    notes.append(f"swordWaveSpeedPx 调值上界 {sw['tuneRange']['max']} px/s < 硬上限 {speed_cap_exclusive:.1f} px/s 且落在第二份增补建议区间内")
    notes.append(f"蝙蝠调值角点合成单步位移 {combined_step:.3f} px < {max_step} px（蝙蝠追击速度 {bat_spd} px/s）")
    return notes


class ReadOnlyAuditor(ast.NodeVisitor):
    def __init__(self) -> None:
        self.violations: list[str] = []

    def visit_Call(self, node: ast.Call) -> None:
        fn = node.func
        if isinstance(fn, ast.Name) and fn.id == "open":
            mode = "r"
            if len(node.args) >= 2 and isinstance(node.args[1], ast.Constant):
                mode = str(node.args[1].value)
            for kw in node.keywords:
                if kw.arg == "mode" and isinstance(kw.value, ast.Constant):
                    mode = str(kw.value.value)
            if any(ch in mode for ch in ("w", "a", "x", "+")):
                self.violations.append(f"open(..., mode={mode}) at line {node.lineno}")
        if isinstance(fn, ast.Attribute) and fn.attr in {
            "write_text", "write_bytes", "unlink", "remove", "rmtree", "mkdir", "rename", "replace",
        }:
            self.violations.append(f"call {fn.attr} at line {node.lineno}")
        self.generic_visit(node)


def gate_baseline_frozen() -> list[str]:
    notes = []
    mismatches = []
    for rel, meta in FROZEN_BASELINE.items():
        p = ROOT / rel
        if not p.is_file():
            mismatches.append(f"缺失 {rel}")
            continue
        b = p.read_bytes()
        if len(b) != meta["bytes"] or hashlib.sha256(b).hexdigest() != meta["sha256"]:
            mismatches.append(f"哈希/字节变化 {rel}（当前 {len(b)} 字节，sha256={hashlib.sha256(b).hexdigest()}）")
    assert not mismatches, "已验收基线发生变化: " + "; ".join(mismatches)

    self_src = Path(__file__).read_text(encoding="utf-8")
    auditor = ReadOnlyAuditor()
    auditor.visit(ast.parse(self_src))
    assert not auditor.violations, f"校验脚本含写操作调用: {auditor.violations}"

    notes.append(f"{len(FROZEN_BASELINE)} 个已验收/上游基线文件字节数与 SHA256 全部一致，差异 0")
    notes.append("AST 自检确认本脚本只读：无写模式 open、write_text/write_bytes/unlink/remove 等调用")
    return notes


def main() -> int:
    gates = [
        (GATE_NAMES[0], gate_key_coverage),
        (GATE_NAMES[1], gate_criteria_fields),
        (GATE_NAMES[2], gate_range_selfconsist),
        (GATE_NAMES[3], gate_baseline_frozen),
    ]
    results: list[tuple[str, bool]] = []
    for name, fn in gates:
        try:
            details = fn()
            results.append((name, True))
            for d in details:
                print(f"[detail] {d}")
        except Exception as exc:  # noqa: BLE001 - 需要完整报告失败项后统一打印门禁行
            results.append((name, False))
            print(f"[detail] {name} 失败: {exc}")

    print("=" * 64)
    all_ok = True
    for name, ok in results:
        if not re.fullmatch(r"[A-Za-z][A-Za-z0-9_-]{0,63}", name):
            print(f"invalid gate name: {name}")
            return 2
        print(f"{name} = {'PASS' if ok else 'FAIL'}")
        all_ok = all_ok and ok
    print(f"OVERALL = {'PASS' if all_ok else 'FAIL'}")
    return 0 if all_ok else 1


if __name__ == "__main__":
    sys.exit(main())
