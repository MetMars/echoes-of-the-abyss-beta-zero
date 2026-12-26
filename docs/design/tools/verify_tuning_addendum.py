#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
只读校验脚本：docs/design/tuning-v0.1-addendum.json 与 docs/design/tuning-v0.1-addendum.md

检查内容：
  [0] 只读加载两个交付文件
  [1] JSON 结构：顶层字段、11 条 params、每条必填字段非空、类型与枚举合法
  [2] 11 项齐全：与 game/README.md §8.2 表格、game/src/game/tuning.ts 的 PATTERN_PARAMS 逐项一致
  [3] 键名无冲突：增补文件的键名（递归）与 tuning-v0.1.json 现有键名集合无交集
  [4] 关系自洽：relatedExisting 末段是 tuning 现有键；细化 4 项 / 新增 7 项
  [5] 来源引用：sourceRefs 的 file/line/quote 逐条命中原文；派生数字复算
  [6] MD 一致：章节、11 个键与取值文本都在 MD 中；实际运行输出块状态
  [7] 只读基线：tuning-v0.1.json 等 10 个已验收文件字节与 SHA256 未变
  [8] 运行前后只读哈希不变；门禁汇总

本脚本只读，不写任何文件。
"""
import hashlib
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
ADD_JSON = os.path.join(ROOT, "docs", "design", "tuning-v0.1-addendum.json")
ADD_MD = os.path.join(ROOT, "docs", "design", "tuning-v0.1-addendum.md")
TUNING = os.path.join(ROOT, "docs", "design", "tuning-v0.1.json")
README = os.path.join(ROOT, "game", "README.md")
TS = os.path.join(ROOT, "game", "src", "game", "tuning.ts")

TUNING_SHA = "9afa735b385ab7affe2db6d19697b4fa1c681c465d349ed8457603edf339229d"
TUNING_BYTES = 19186

# 已验收文件基线（字节数, SHA256）：本卡只读，不得改变
FROZEN = {
    "docs/design/tuning-v0.1.json": (19186, "9afa735b385ab7affe2db6d19697b4fa1c681c465d349ed8457603edf339229d"),
    "docs/design/core-loop-and-numbers.md": (83598, "85e6b6c6061524767e70acb61ef21d9591faba36db1d4f642b3826faabbd402e"),
    "docs/design/content-f1.json": (49864, "9cb3152d50a9091516fb4d64ee23984f8307ac5f21538b54dd5924d1753d01ec"),
    "docs/design/content-f1.md": (42615, "09effcf4251b033dca489dca07aadbc0563da7c9ea8083c5029d49c75a19cf51"),
    "docs/design/flow-ui-f1.json": (40803, "a4149722cb3bcecabffffab2a4c05ca612b68f556e37b0032058990d06426daa"),
    "docs/design/flow-ui-f1.md": (45747, "0c00b09ea2b0a4e977c44edda596c77446a4b41d58a8702d8911a1c42520d37f"),
    "docs/design/art-requests-f1.json": (138609, "b4fec98d84066ae780cf2a6563797e33c7f8997da8a73930f36d33750cc4e849"),
    "docs/design/art-requests-f1.md": (117662, "b8234eca1342cbb4a5b5bd0045448d68c5e45d903a67cf11beb5b880310b1f87"),
    "assets/pixel/manifest.json": (9073, "00e66d9e186adbdb6fb35cc199ff3f1c610631889f4085b455d3b1b0544ef353"),
    "docs/art/pixel-art-spec.md": (11513, "99538512f6d681ac95f22a7172bc8c2aaa6ee8ec5b0c04cf685664e8a9c26d05"),
}

# game/README.md §8.2 的 11 项（顺序即表格顺序）；值取自表格「当前值」列
EXPECTED = [
    ("slimeLungeTriggerPx", 48, "px"),
    ("batSineAmplitudePx", 12, "px"),
    ("batSineFreqHz", 3, "Hz"),
    ("meleeWindupSec", 0, "s"),
    ("meleeSlashEffectSec", 0.12, "s"),
    ("knockbackDurationSec", 0.12, "s"),
    ("meleeComboResetSec", 1.0, "s"),
    ("projectileRadiusPx", 3, "px"),
    ("heroIdleFrameSec", 0.5, "s"),
    ("heroWalkFrameSec", 0.12, "s"),
    ("enemyFrameSec", 0.3, "s"),
]
EXPECTED_KEYS = [k for k, _, _ in EXPECTED]

REFINES_KEYS = {"meleeWindupSec", "meleeSlashEffectSec", "knockbackDurationSec", "meleeComboResetSec"}

TOP_KEYS = ["addendumSchema", "title", "status", "purpose", "frozenTarget", "conventions",
            "params", "openQuestions", "boundaries", "baselineHashes"]

PARAM_FIELDS = ["key", "programKey", "plainName", "category", "amount", "unit", "valueText",
                "tunability", "relation", "relationText", "relatedExisting", "basis", "usage",
                "provisional", "needsRuntimeTuning", "codeRef", "readmeRef", "sourceRefs"]

CATEGORIES = {"enemy_ai", "melee_timing", "projectile", "animation"}
UNITS = {"px", "s", "Hz"}

MD_BEGIN = "<!-- VERIFY_OUTPUT_BEGIN -->"
MD_END = "<!-- VERIFY_OUTPUT_END -->"

FAILS = []


def check(cond, msg):
    if not cond:
        FAILS.append(msg)
        print("  FAIL: " + msg)
    return bool(cond)


def approx(a, b):
    return isinstance(a, (int, float)) and not isinstance(a, bool) and abs(float(a) - float(b)) < 1e-9


def sha_bytes(p):
    with open(p, "rb") as fh:
        return fh.read()


def all_keys(obj, acc):
    if isinstance(obj, dict):
        for k, v in obj.items():
            acc.add(k)
            all_keys(v, acc)
    elif isinstance(obj, list):
        for v in obj:
            all_keys(v, acc)
    return acc


def main():
    # ---------- [0] 只读加载 ----------
    for p in (ADD_JSON, ADD_MD, TUNING, README, TS):
        if not os.path.isfile(p):
            print("FAIL: 缺少文件 " + p)
            sys.exit(1)
    add_raw = sha_bytes(ADD_JSON)
    md_raw = sha_bytes(ADD_MD)
    add = json.loads(add_raw.decode("utf-8"))
    md = md_raw.decode("utf-8")
    tuning_raw = sha_bytes(TUNING)
    tuning = json.loads(tuning_raw.decode("utf-8"))
    params = add.get("params", []) if isinstance(add, dict) else []
    print("[0] 只读加载成功：tuning-v0.1-addendum.json（%d 字节，params %d 条）；tuning-v0.1-addendum.md（%d 字节）"
          % (len(add_raw), len(params) if isinstance(params, list) else -1, len(md_raw)))
    initial_frozen = {}
    for rel in FROZEN:
        p = os.path.join(ROOT, rel)
        initial_frozen[rel] = hashlib.sha256(sha_bytes(p)).hexdigest() if os.path.isfile(p) else None

    # ---------- [1] JSON 结构 ----------
    mark = len(FAILS)
    check(isinstance(add, dict), "顶层不是对象")
    check(set(add.keys()) == set(TOP_KEYS), "顶层字段集合不符：%s" % sorted(set(add.keys()) ^ set(TOP_KEYS)))
    check(add.get("addendumSchema") == "eota.tuning-addendum/1.0", "addendumSchema 值不符")
    check(add.get("status") == "pending_acceptance", "status 应为 pending_acceptance")
    check(isinstance(add.get("conventions"), list) and len(add["conventions"]) >= 5, "conventions 应为不少于 5 条的字符串数组")
    check(isinstance(add.get("openQuestions"), list) and len(add["openQuestions"]) >= 3, "openQuestions 应不少于 3 条")
    ft = add.get("frozenTarget", {})
    check(isinstance(ft, dict) and ft.get("path") == "docs/design/tuning-v0.1.json", "frozenTarget.path 不符")
    check(ft.get("bytes") == TUNING_BYTES and ft.get("sha256") == TUNING_SHA, "frozenTarget 的字节数或 SHA256 与 tuning 基线不符")
    check(ft.get("readOnly") is True, "frozenTarget.readOnly 应为 true")
    check(isinstance(params, list) and len(params) == 11, "params 应恰好 11 条，实际 %d" % (len(params) if isinstance(params, list) else -1))
    if isinstance(params, list):
        for it in params:
            k = it.get("key", "?") if isinstance(it, dict) else "?"
            check(isinstance(it, dict), "params 条目不是对象")
            if not isinstance(it, dict):
                continue
            for f in PARAM_FIELDS:
                check(f in it, "%s: 缺少字段 %s" % (k, f))
            for f in ["key", "programKey", "plainName", "category", "unit", "valueText", "tunability",
                      "relation", "relationText", "basis", "usage", "codeRef", "readmeRef"]:
                check(isinstance(it.get(f), str) and it.get(f, "").strip() != "", "%s: 字段 %s 应为非空字符串" % (k, f))
            check(isinstance(it.get("amount"), (int, float)) and not isinstance(it.get("amount"), bool)
                  and float(it.get("amount", float("nan"))) == float(it.get("amount", float("nan"))), "%s: amount 应为有限数字" % k)
            check(it.get("unit") in UNITS, "%s: unit 不在 %s" % (k, sorted(UNITS)))
            check(it.get("dataType") == "number", "%s: dataType 应为 number" % k)
            check(it.get("tunability") in ("T", "t", "C"), "%s: tunability 应为 T/t/C" % k)
            check(it.get("category") in CATEGORIES, "%s: category 不在允许集合" % k)
            check(it.get("relation") in ("new_field", "refines_existing"), "%s: relation 取值非法" % k)
            check(it.get("programKey") == "PATTERN_PARAMS." + str(it.get("key")), "%s: programKey 应为 PATTERN_PARAMS.<key>" % k)
            check(it.get("valueText") == "%s %s" % (it.get("amount"), it.get("unit")), "%s: valueText 应等于 '<amount> <unit>'" % k)
            check(isinstance(it.get("relatedExisting"), list) and len(it["relatedExisting"]) >= 1
                  and all(isinstance(x, str) and x.strip() for x in it["relatedExisting"]), "%s: relatedExisting 应为非空字符串数组" % k)
            check(isinstance(it.get("sourceRefs"), list) and len(it["sourceRefs"]) >= 1, "%s: sourceRefs 应非空" % k)
            check(isinstance(it.get("provisional"), bool), "%s: provisional 应为布尔" % k)
            check(isinstance(it.get("needsRuntimeTuning"), bool), "%s: needsRuntimeTuning 应为布尔" % k)
            check(len(it.get("basis", "")) >= 15, "%s: basis 过短，需写明依据" % k)
            check(len(it.get("relationText", "")) >= 15, "%s: relationText 过短，需写明与现有字段的关系" % k)
    if len(FAILS) == mark:
        print("[1] JSON 结构通过：顶层 %d 个字段齐全；params 11 条；每条 18 个字段非空、类型与枚举合法"
              % len(TOP_KEYS))

    # ---------- [2] 11 项齐全且与两处来源一致 ----------
    mark = len(FAILS)
    readme = sha_bytes(README).decode("utf-8")
    m = re.search(r"### 8\.2(.*?)### 8\.3", readme, re.S)
    check(m is not None, "game/README.md 中找不到 §8.2 到 §8.3 的区段")
    sec = m.group(1) if m else ""
    rows = re.findall(r"^\|\s*`([A-Za-z0-9_]+)`\s*\|\s*([0-9]+(?:\.[0-9]+)?)\s*(px|s|Hz)\s*\|", sec, re.M)
    check(len(rows) == 11, "game/README.md §8.2 表格应解析出 11 行，实际 %d" % len(rows))
    check([r[0] for r in rows] == EXPECTED_KEYS, "§8.2 表格的键与预期 11 项不一致")
    for (rk, rv, ru), (ek, ev, eu) in zip(rows, EXPECTED):
        check(approx(float(rv), ev) and ru == eu, "§8.2 第 %s 行取值 %s %s 与预期 %s %s 不符" % (rk, rv, ru, ev, eu))
    check(len(set(r[0] for r in rows)) == 11, "§8.2 表格有重复键")

    ts = sha_bytes(TS).decode("utf-8")
    check("export const PATTERN_PARAMS = {" in ts, "tuning.ts 找不到 PATTERN_PARAMS")
    blk = ts.split("export const PATTERN_PARAMS = {", 1)[1].split("} as const", 1)[0] if "export const PATTERN_PARAMS = {" in ts else ""
    pairs = re.findall(r"^\s*([A-Za-z0-9_]+):\s*([0-9]+(?:\.[0-9]+)?)\s*,", blk, re.M)
    pmap = dict(pairs)
    check(len(pmap) == len(pairs), "PATTERN_PARAMS 解析出重名键")
    # 程序侧在卡执行期间可能新增键（本卡巡行时多出 swordWaveSpeedPx=360，不在 §8.2 清单）：
    # 规则 = §8.2 的 11 个键必须都在 PATTERN_PARAMS 且取值一致；多出来的键只报告、不判失败。
    check([p[0] for p in pairs if p[0] in EXPECTED_KEYS] == EXPECTED_KEYS,
          "PATTERN_PARAMS 中 §8.2 的 11 个键不齐全或顺序不一致")
    for ek, ev, eu in EXPECTED:
        check(ek in pmap, "PATTERN_PARAMS 缺少 §8.2 的键 %s" % ek)
        check(ek not in pmap or approx(float(pmap[ek]), ev), "PATTERN_PARAMS.%s=%s 与预期 %s 不符" % (ek, pmap.get(ek), ev))
    extra = [(k, v) for (k, v) in pairs if k not in EXPECTED_KEYS]

    add_keys = [it.get("key") for it in params] if isinstance(params, list) else []
    check(add_keys == EXPECTED_KEYS, "增补文件的 11 个 key 与 §8.2 清单不一致（或顺序不同）")
    check(len(set(add_keys)) == 11, "增补文件有重复 key")
    for it in params:
        exp = dict((k, (v, u)) for k, v, u in EXPECTED).get(it.get("key"))
        if exp is None:
            check(False, "增补文件多出未知 key: %s" % it.get("key"))
            continue
        check(approx(it.get("amount"), exp[0]), "%s: amount=%s 与来源 %s 不符" % (it.get("key"), it.get("amount"), exp[0]))
        check(it.get("unit") == exp[1], "%s: unit=%s 与来源 %s 不符" % (it.get("key"), it.get("unit"), exp[1]))
    if len(FAILS) == mark:
        extra_note = ""
        if extra:
            extra_note = "；另：程序 PATTERN_PARAMS 多出 %d 个不在 §8.2 清单的键（%s），不在本卡 11 项范围、未纳入增补，见 MD 第 7 节" % (
                len(extra), "、".join("%s=%s" % (k, v) for k, v in extra))
        print("[2] 11 项齐全且同源：game/README.md §8.2 解析 11 行、game/src/game/tuning.ts PATTERN_PARAMS 中对应的 11 键、增补 params 11 条，键名/顺序/取值/单位逐一相等" + extra_note)

    # ---------- [3] 键名无冲突 ----------
    mark = len(FAILS)
    tkeys = all_keys(tuning, set())
    akeys = all_keys(add, set())
    inter = sorted(tkeys & akeys)
    check(len(inter) == 0, "增补文件与 tuning-v0.1.json 有重复键名：%s" % inter)
    for k in add_keys:
        check(k not in tkeys, "增补 key %s 与 tuning 现有键重名" % k)
    check(set(add.keys()).isdisjoint(set(tuning.keys())), "增补顶层键与 tuning 顶层键重名")
    if len(FAILS) == mark:
        print("[3] 键名无冲突：增补文件递归键名 %d 个，与 tuning-v0.1.json 现有键名 %d 个交集为空；11 个 key 均不在 tuning 现有键中"
              % (len(akeys), len(tkeys)))

    # ---------- [4] 关系自洽 ----------
    mark = len(FAILS)
    n_refine = 0
    n_new = 0
    for it in params:
        k = it.get("key")
        rel = it.get("relation")
        if rel == "refines_existing":
            n_refine += 1
        elif rel == "new_field":
            n_new += 1
        check((k in REFINES_KEYS) == (rel == "refines_existing"), "%s: relation=%s 与预期分类不符" % (k, rel))
        for r in it.get("relatedExisting", []):
            last = r.split(".")[-1]
            check(last in tkeys, "%s: relatedExisting 末段 %s 不是 tuning 现有键（%s）" % (k, last, r))
    check(n_refine == 4 and n_new == 7, "关系分类应为细化 4 项 + 新增 7 项，实际 %d + %d" % (n_refine, n_new))
    if len(FAILS) == mark:
        print("[4] 关系自洽：细化现有字段 4 项（meleeWindupSec/meleeSlashEffectSec/knockbackDurationSec/meleeComboResetSec），新增字段 7 项；每条 relatedExisting 的末段都是 tuning 现有键")

    # ---------- [5] 来源引用与派生数字 ----------
    mark = len(FAILS)
    total_refs = 0
    cache = {}
    for it in params:
        k = it.get("key")
        for ref in it.get("sourceRefs", []):
            check(isinstance(ref, dict) and set(ref.keys()) == {"file", "line", "quote"}, "%s: sourceRefs 条目字段应为 file/line/quote" % k)
            if not isinstance(ref, dict):
                continue
            f = ref.get("file", "")
            ln = ref.get("line")
            q = ref.get("quote", "")
            p = os.path.join(ROOT, f)
            if not check(os.path.isfile(p), "%s: 来源文件不存在 %s" % (k, f)):
                continue
            if f not in cache:
                cache[f] = sha_bytes(p).decode("utf-8").splitlines()
            lines = cache[f]
            check(isinstance(ln, int) and 1 <= ln <= len(lines), "%s: 行号 %s 越界（%s 共 %d 行）" % (k, ln, f, len(lines)))
            if isinstance(ln, int) and 1 <= ln <= len(lines):
                check(isinstance(q, str) and len(q) >= 4 and q in lines[ln - 1], "%s: quote 未命中 %s:%s → %r" % (k, f, ln, q))
            total_refs += 1
    # 派生数字复算
    t = 0.12
    frames = [t * 1 / 4, t * 1 / 4, t * 2 / 4]
    check(abs(sum(frames) - t) < 1e-12 and abs(frames[0] - 0.03) < 1e-12 and abs(frames[2] - 0.06) < 1e-12,
          "派生复算：0.12 s 按 1:1:2 应为 0.03/0.03/0.06")
    kb_long = 0.5 * 80 * 0.12
    kb_dual = 0.5 * 55 * 0.12
    check(abs(kb_long - 4.8) < 1e-9 and abs(kb_dual - 3.3) < 1e-9, "派生复算：击退线性衰减位移应为 4.8 px / 3.3 px")
    ticks = [0.5 * 60, 0.12 * 60, 0.3 * 60]
    check(abs(ticks[0] - 30) < 1e-9 and abs(ticks[1] - 7.2) < 1e-9 and abs(ticks[2] - 18) < 1e-9,
          "派生复算：帧间隔折合 tick 应为 30 / 7.2 / 18")
    if len(FAILS) == mark:
        print("[5] 来源引用通过：%d 条 sourceRefs 的 file/line/quote 全部命中原文；派生复算通过：攻击三帧 0.03/0.03/0.06 s，击退位移 4.8 px（长剑）/ 3.3 px（双刃），帧间隔折合 30 / 7.2 / 18 tick" % total_refs)

    # ---------- [6] MD 一致 ----------
    mark = len(FAILS)
    for i in range(1, 11):
        check(re.search(r"^## %d\. " % i, md, re.M) is not None, "MD 缺少第 %d 节标题" % i)
    for it in params:
        check("`%s`" % it.get("key") in md, "MD 未出现键名 %s" % it.get("key"))
        check(it.get("valueText", "") in md, "MD 未出现取值文本 %s" % it.get("valueText"))
    for token in ["0.03", "0.06", "4.8 px", "3.3 px", "7.2", "provisional", "needsRuntimeTuning", "PATTERN_PARAMS"]:
        check(token in md, "MD 缺少说明要点：%s" % token)
    check(md.count(MD_BEGIN) == 1 and md.count(MD_END) == 1, "MD 实际运行输出块的起止标记应各出现一次")
    filled = False
    if md.count(MD_BEGIN) == 1 and md.count(MD_END) == 1:
        block = md.split(MD_BEGIN, 1)[1].split(MD_END, 1)[0].strip()
        filled = "ALL CHECKS PASSED: " in block
    if len(FAILS) == mark:
        if filled:
            print("[6] MD 一致：10 节标题齐全，11 个键与取值文本都在 MD；实际运行输出块已回填真实输出")
        else:
            print("[6] MD 一致：10 节标题齐全，11 个键与取值文本都在 MD；实际运行输出块为占位态（本次输出将用于回填）")

    # ---------- [7] 只读基线 ----------
    mark = len(FAILS)
    for rel, (nb, h) in FROZEN.items():
        p = os.path.join(ROOT, rel)
        if not check(os.path.isfile(p), "基线文件不存在 " + rel):
            continue
        b = sha_bytes(p)
        check(len(b) == nb, "%s: 字节数 %d 与基线 %d 不符" % (rel, len(b), nb))
        check(hashlib.sha256(b).hexdigest() == h, "%s: SHA256 与基线不符" % rel)
    if len(FAILS) == mark:
        print("[7] 只读基线通过：%d 个已验收文件字节数与 SHA256 均未变；tuning-v0.1.json %d 字节 SHA256 %s"
              % (len(FROZEN), TUNING_BYTES, TUNING_SHA))

    # ---------- [8] 运行前后只读哈希不变 + 门禁 ----------
    mark = len(FAILS)
    same = 0
    for rel in FROZEN:
        p = os.path.join(ROOT, rel)
        now = hashlib.sha256(sha_bytes(p)).hexdigest() if os.path.isfile(p) else None
        if now == initial_frozen[rel]:
            same += 1
        else:
            check(False, "%s: 运行期间哈希发生变化" % rel)
    check(same == len(FROZEN), "运行前后只读文件哈希一致数 %d/%d" % (same, len(FROZEN)))
    if len(FAILS) == mark:
        print("[8] 运行前后只读哈希不变：%d/%d；范围检查通过（本脚本只读，未写任何文件）" % (same, len(FROZEN)))

    if FAILS:
        print("FAILED: %d 项检查未通过，退出码 1" % len(FAILS))
        sys.exit(1)
    for g in ["TUNING_ADDENDUM_JSON", "TUNING_ADDENDUM_STRUCTURE", "TUNING_ADDENDUM_COVERAGE",
              "TUNING_ADDENDUM_NO_KEY_COLLISION", "TUNING_ADDENDUM_RELATIONS", "TUNING_ADDENDUM_SOURCE_QUOTES",
              "TUNING_ADDENDUM_MD", "TUNING_ADDENDUM_BASELINE", "TUNING_ADDENDUM_READONLY"]:
        print(g + "=PASS")
    print("ALL CHECKS PASSED: tuning-v0.1-addendum.json 与 tuning-v0.1-addendum.md 校验全部通过，退出码 0")


if __name__ == "__main__":
    main()
