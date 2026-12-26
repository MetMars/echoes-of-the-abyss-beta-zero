# -*- coding: utf-8 -*-
"""只读独立校验器：docs/design/art-requests-f1.json 与 docs/design/art-requests-f1.md

用法：python -X utf8 docs/design/tools/verify_art_requests_f1.py
只读：不写任何文件。退出码 0 = 全部通过；非 0 = 有检查失败并打印原因。
"""
import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
D = ROOT / "docs" / "design"
JSON_PATH = D / "art-requests-f1.json"
MD_PATH = D / "art-requests-f1.md"

# 本卡开始前记录的只读基线（执行前后都必须一致）
BASELINE = {
    "docs/design/tuning-v0.1.json": "9afa735b385ab7affe2db6d19697b4fa1c681c465d349ed8457603edf339229d",
    "docs/design/content-f1.json": "9cb3152d50a9091516fb4d64ee23984f8307ac5f21538b54dd5924d1753d01ec",
    "docs/design/content-f1.md": "09effcf4251b033dca489dca07aadbc0563da7c9ea8083c5029d49c75a19cf51",
    "docs/design/flow-ui-f1.json": "a4149722cb3bcecabffffab2a4c05ca612b68f556e37b0032058990d06426daa",
    "docs/design/flow-ui-f1.md": "0c00b09ea2b0a4e977c44edda596c77446a4b41d58a8702d8911a1c42520d37f",
    "assets/pixel/manifest.json": "00e66d9e186adbdb6fb35cc199ff3f1c610631889f4085b455d3b1b0544ef353",
    "docs/art/pixel-art-spec.md": "99538512f6d681ac95f22a7172bc8c2aaa6ee8ec5b0c04cf685664e8a9c26d05",
    "docs/design/core-loop-and-numbers.md": "85e6b6c6061524767e70acb61ef21d9591faba36db1d4f642b3826faabbd402e",
}

errors = []
checks = 0
MARK = 0


def mark():
    """记录本节开始时的失败数：本节 ok() 只有在没有新增 FAIL 时才计入通过。"""
    global MARK
    MARK = len(errors)


def ok(msg):
    global checks
    if len(errors) == MARK:
        checks += 1
        print(msg)
    else:
        print("NOT PASSED: " + msg + "（本节有 FAIL，见上方）")


def fail(msg):
    errors.append(msg)
    print("FAIL: " + msg)


def need(cond, msg):
    if not cond:
        fail(msg)
    return cond


def sha256_of(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def resolve_pointer(doc, pointer):
    """RFC 6901 JSON Pointer；返回 (found, value)。"""
    if pointer == "":
        return True, doc
    if not pointer.startswith("/"):
        return False, None
    cur = doc
    for raw in pointer[1:].split("/"):
        token = raw.replace("~1", "/").replace("~0", "~")
        if isinstance(cur, dict):
            if token not in cur:
                return False, None
            cur = cur[token]
        elif isinstance(cur, list):
            if not re.fullmatch(r"0|[1-9][0-9]*", token):
                return False, None
            idx = int(token)
            if idx >= len(cur):
                return False, None
            cur = cur[idx]
        else:
            return False, None
    return True, cur


def load_json(rel):
    return json.loads((ROOT / rel).read_text(encoding="utf-8"))


# ------------------------------------------------------------------ [0] 只读加载
print("[0] 只读加载")
mark()
if not JSON_PATH.is_file() or not MD_PATH.is_file():
    print("FAIL: 缺少 art-requests-f1.json 或 art-requests-f1.md")
    sys.exit(2)
try:
    doc = json.loads(JSON_PATH.read_text(encoding="utf-8"))
except Exception as exc:  # noqa: BLE001
    print("FAIL: JSON 解析失败: %r" % (exc,))
    sys.exit(2)
md_text = MD_PATH.read_text(encoding="utf-8")
tuning = load_json("docs/design/tuning-v0.1.json")
content = load_json("docs/design/content-f1.json")
flow = load_json("docs/design/flow-ui-f1.json")
manifest = load_json("assets/pixel/manifest.json")
ok("[0] 只读加载成功：art-requests-f1.json / art-requests-f1.md 存在并可解析（未写任何文件）")

# ------------------------------------------------------------------ [1] 顶层结构
print("[1] 顶层结构与字段非空")
mark()
top_required = ["schemaVersion", "taskId", "floor", "title", "purpose", "status", "sources", "gridSpec", "fieldLegend",
                "priorityLegend", "categoryLegend", "constraints", "items", "existingAssetsReferenced",
                "adjudicatedNoChange", "programDrawnNoAsset", "reuseExistingAssets", "notRequestedOutOfScope",
                "openQuestions", "scopeLock"]
for k in top_required:
    need(k in doc, "顶层缺字段: " + k)
need(doc.get("taskId") == "tsk_01MARRJRJ9MFFYKC6RNHJX", "taskId 不符: %r" % (doc.get("taskId"),))
need(doc.get("floor") == 1, "floor 应为 1")
need(isinstance(doc.get("items"), list) and len(doc["items"]) >= 30, "items 数量异常: %r" % (len(doc.get("items", [])),))
need(all(v is False for v in doc.get("scopeLock", {}).values()) and len(doc.get("scopeLock", {})) >= 4, "scopeLock 必须全 false 且至少 4 项")
for k in ["title", "purpose", "status"]:
    need(isinstance(doc.get(k), str) and len(doc[k]) > 0, "顶层 %s 为空" % k)
for k in ["constraints", "openQuestions", "sources", "existingAssetsReferenced", "programDrawnNoAsset", "reuseExistingAssets", "notRequestedOutOfScope", "adjudicatedNoChange"]:
    need(isinstance(doc.get(k), list) and len(doc[k]) > 0, "顶层 %s 为空" % k)
for k in ["logicalWidth", "logicalHeight", "baseTilePx", "roomCols", "roomRows", "hudHeightPx"]:
    need(k in doc.get("gridSpec", {}), "gridSpec 缺 %s" % k)
gs = doc.get("gridSpec", {})
need((gs.get("logicalWidth"), gs.get("logicalHeight"), gs.get("baseTilePx"), gs.get("roomCols"), gs.get("roomRows"), gs.get("hudHeightPx")) == (320, 180, 16, 20, 10, 20), "gridSpec 口径必须为 320×180 / 16 / 20×10 / HUD 20")
need(gs.get("logicalWidth") == flow["gridSpec"]["logicalWidth"] and gs.get("logicalHeight") == flow["gridSpec"]["logicalHeight"] and gs.get("hudHeightPx") == flow["gridSpec"]["hudHeight"], "gridSpec 与 flow-ui-f1.json 不一致")

items = doc.get("items", [])
item_required = ["id", "category", "title", "priority", "priorityLabel", "designIds", "sourceRefs", "suggestedFiles",
                 "pixelSize", "frameCount", "frameRelation", "frameRelationKinds", "frameMs", "loop", "facing", "anchor",
                 "placeholder", "brief", "needsRuntimeConfirm", "basis"]
ids = []
for it in items:
    for k in item_required:
        need(k in it, "item %r 缺字段 %s" % (it.get("id"), k))
    iid = it.get("id", "?")
    ids.append(iid)
    need(isinstance(iid, str) and re.fullmatch(r"[a-z0-9_]+", iid or ""), "item id 非小写下划线: %r" % (iid,))
    need(it.get("category") in ("boss", "elite", "projectile", "pickup", "blessing_icon", "touch_button", "vfx"), "item %s category 非法: %r" % (iid, it.get("category")))
    need(it.get("priority") in ("must_have", "defer"), "item %s priority 非法: %r" % (iid, it.get("priority")))
    need(it.get("priorityLabel") == ("首版必须有" if it.get("priority") == "must_have" else "可延后"), "item %s priorityLabel 与 priority 不一致" % iid)
    need(isinstance(it.get("title"), str) and it["title"], "item %s title 为空" % iid)
    need(isinstance(it.get("brief"), str) and len(it["brief"]) >= 20, "item %s brief 过短/为空" % iid)
    need(isinstance(it.get("basis"), str) and len(it["basis"]) >= 10, "item %s basis 为空" % iid)
    need(isinstance(it.get("frameRelation"), str) and len(it["frameRelation"]) >= 8, "item %s frameRelation 为空" % iid)
    need(isinstance(it.get("facing"), str) and it["facing"], "item %s facing 为空" % iid)
    need(isinstance(it.get("needsRuntimeConfirm"), bool), "item %s needsRuntimeConfirm 非 bool" % iid)
    need(isinstance(it.get("loop"), bool), "item %s loop 非 bool" % iid)
    ph = it.get("placeholder", {})
    need(isinstance(ph, dict) and isinstance(ph.get("summary"), str) and ph["summary"] and isinstance(ph.get("detail"), str) and len(ph["detail"]) >= 10, "item %s placeholder 不完整" % iid)
    an = it.get("anchor", {})
    need(isinstance(an, dict) and isinstance(an.get("x"), int) and isinstance(an.get("y"), int) and an.get("space") == "canvas_px" and isinstance(an.get("rule"), str) and an["rule"], "item %s anchor 不完整" % iid)
    need(isinstance(it.get("designIds"), dict) and len(it["designIds"]) > 0, "item %s designIds 为空" % iid)
need(len(ids) == len(set(ids)), "item id 有重复")
need(len(items) >= 30, "items 少于 30: %d" % len(items))
ok("[1] 顶层结构/字段非空通过：items=%d，id 唯一，scopeLock 全 false，gridSpec 与 flow-ui 一致（320×180/16/20×10/HUD20）" % len(items))

# ------------------------------------------------------------------ [2] 来源与基线
print("[2] 来源哈希与冻结文件只读基线")
mark()
src_by_path = {}
for s in doc.get("sources", []):
    p = ROOT / s.get("path", "")
    need(p.is_file(), "sources 路径不存在: %r" % (s.get("path"),))
    if p.is_file():
        need(p.stat().st_size == s.get("bytes"), "sources 字节数不符: %s" % s.get("path"))
        need(sha256_of(p) == s.get("sha256"), "sources SHA256 不符: %s" % s.get("path"))
        src_by_path[s["path"]] = s
for rel, h in BASELINE.items():
    p = ROOT / rel
    need(p.is_file(), "基线文件缺失: " + rel)
    if p.is_file():
        need(sha256_of(p) == h, "只读基线被改动: " + rel)
need("assets/pixel/manifest.json" in src_by_path, "sources 必须包含 manifest.json")
for must_src in ["docs/design/tuning-v0.1.json", "docs/design/content-f1.json", "docs/design/flow-ui-f1.json", "assets/pixel/manifest.json", "docs/art/pixel-art-spec.md"]:
    need(must_src in src_by_path, "sources 缺少同源文件: " + must_src)
ok("[2] 来源哈希与只读基线通过：%d 个来源文件字节数与 SHA256 全部匹配；8 个冻结文件哈希未变" % len(src_by_path))

# ------------------------------------------------------------------ [3] 命名冲突与路径规则
print("[3] 建议文件名与现有 manifest 不重名、路径合法")
mark()
manifest_paths = {a["path"] for a in manifest["assets"]}
manifest_names = {Path(p).name for p in manifest_paths}
manifest_dims = {a["path"]: (a["width"], a["height"]) for a in manifest["assets"]}
allowed_dirs = {"assets/pixel/boss/", "assets/pixel/enemies/", "assets/pixel/projectiles/", "assets/pixel/pickups/",
                "assets/pixel/icons/", "assets/pixel/touch/", "assets/pixel/vfx/"}
all_paths = []
for it in items:
    iid = it["id"]
    files = it.get("suggestedFiles", [])
    need(isinstance(files, list) and len(files) >= 1, "item %s suggestedFiles 为空" % iid)
    for f in files:
        path = f.get("path", "")
        all_paths.append(path)
        need(re.fullmatch(r"assets/pixel/[a-z0-9_/]+\.png", path or ""), "item %s 路径不合规（需全小写 png）: %r" % (iid, path))
        need(Path(path).name == Path(path).name.lower() and " " not in path, "item %s 路径含大写/空格: %r" % (iid, path))
        need(any(path.startswith(d) for d in allowed_dirs), "item %s 路径目录不在允许集合: %r" % (iid, path))
        need(path not in manifest_paths, "item %s 建议路径与 manifest 现有条目重名: %s" % (iid, path))
        need(Path(path).name not in manifest_names, "item %s 建议文件名与 manifest 现有 basename 重名: %s" % (iid, path))
        need(path != "assets/pixel/tiles/door_closed.png", "door_closed.png 不应列入需求")
        need(f.get("relation") in ("base", "displacement", "independent_pose", "single_frame"), "item %s frame relation 非法: %r" % (iid, f.get("relation")))
need(len(all_paths) == len(set(all_paths)), "建议文件路径有重复")
need("assets/pixel/tiles/door_closed.png" not in all_paths, "door_closed.png 出现在需求中")
ok("[3] 命名检查通过：%d 个建议文件路径全部为小写下划线、位于 assets/pixel/ 允许子目录、与 manifest %d 个现有条目无全路径或 basename 冲突；door_closed.png 未列入需求" % (len(all_paths), len(manifest_paths)))

# ------------------------------------------------------------------ [4] 帧数/尺寸一致
print("[4] 帧数、帧关系与像素尺寸一致")
mark()
for it in items:
    iid = it["id"]
    files = it["suggestedFiles"]
    need(it["frameCount"] == len(files), "item %s frameCount(%r) != 文件数(%d)" % (iid, it["frameCount"], len(files)))
    need([f["frame"] for f in files] == list(range(len(files))), "item %s 帧序号必须从 0 连续: %r" % (iid, [f["frame"] for f in files]))
    kinds = it["frameRelationKinds"]
    need(isinstance(kinds, list) and len(kinds) >= 1, "item %s frameRelationKinds 为空" % iid)
    need(set(kinds) <= {"displacement", "independent_pose", "single_frame"}, "item %s frameRelationKinds 含非法值" % iid)
    if len(files) == 1:
        need(kinds in (["single_frame"], ["independent_pose"]) and it["frameMs"] is None and it["loop"] is False, "item %s 单帧项必须 single_frame 或 independent_pose（单帧独立姿态）/ frameMs=null / loop=false" % iid)
        need(files[0]["relation"] == kinds[0], "item %s 单帧 relation 应与 frameRelationKinds 一致" % iid)
    else:
        need("single_frame" not in kinds, "item %s 多帧项不应含 single_frame" % iid)
        need(files[0]["relation"] == "base", "item %s 首帧 relation 应为 base" % iid)
        need(all(f["relation"] in ("displacement", "independent_pose") for f in files[1:]), "item %s 后续帧 relation 必须为 displacement 或 independent_pose" % iid)
        need(isinstance(it["frameMs"], int) and it["frameMs"] > 0, "item %s 多帧项 frameMs 应为正整数" % iid)
        need(set(f["relation"] for f in files[1:]) <= set(kinds), "item %s kinds 未覆盖实际帧关系" % iid)
    ps = it["pixelSize"]
    w, h = ps.get("width"), ps.get("height")
    need(isinstance(w, int) and isinstance(h, int) and w > 0 and h > 0, "item %s pixelSize 非法" % iid)
    need(w % 8 == 0 and h % 8 == 0, "item %s 尺寸应为 8 的倍数: %s×%s" % (iid, w, h))
    need(ps.get("tilesW") == round(w / 16, 2) and ps.get("tilesH") == round(h / 16, 2), "item %s tilesW/tilesH 与宽高不符" % iid)
    need(ps.get("largerThanBaseTile") == (w > 16 or h > 16), "item %s largerThanBaseTile 与尺寸不符" % iid)
    need(isinstance(ps.get("reason"), str) and len(ps["reason"]) >= 8, "item %s 缺少尺寸依据 reason" % iid)
    need(it["anchor"]["x"] <= w and it["anchor"]["y"] <= h, "item %s 锚点超出画布" % iid)
    if it["category"] == "blessing_icon":
        need((w, h) == (16, 16), "祝福图标 %s 应为 16×16" % iid)
    if it["category"] == "boss":
        need((w, h) == (32, 32), "Boss %s 应为 32×32" % iid)
    if iid == "touch_btn_interact":
        need((w, h) == (48, 48), "btn_interact 必须为 48×48（flow-ui 1× 显示 48 / 2× 显示 96）" % ())
        need(it["priority"] == "must_have", "btn_interact 应为 must_have")
need(sum(1 for it in items if it["category"] == "boss" and it["pixelSize"]["largerThanBaseTile"]), "Boss 需标明更大画布")
ok("[4] 帧数/尺寸一致通过：frameCount 与文件数一致、帧序号连续、单帧与多帧的帧关系/帧间隔规则成立；%d 个多帧项均写明位移帧或独立姿态" % sum(1 for it in items if it["frameCount"] > 1))

# ------------------------------------------------------------------ [5] designIds 同源
print("[5] designIds 同源存在性")
mark()
tuning_blessing_ids = [b["id"] for b in tuning["blessings"]]
tuning_blessing_names = {b["id"]: b["name"] for b in tuning["blessings"]}
tuning_enemy_ids = {e["id"] for e in tuning["enemies"]}
tuning_weapon_ids = {w["id"] for w in tuning["weapons"]}
tuning_boss_ids = {b["id"] for b in tuning["bosses"]}
content_boss = content["bossF1"]
boss_ops = {m["op"] for m in content_boss["phase1Loop"]} | {m["op"] for m in content_boss["phase2Loop"]}
content_ops = set()
for b in content["blessings"]:
    for e in b["effects"]:
        content_ops.add(e["op"])
control_ids = {c["id"] for c in flow["touchLayout"]["controls"]}
elite_base = set(content["eliteVariant"]["applicableBaseEnemiesF1"])
for it in items:
    iid = it["id"]
    d = it["designIds"]
    for k, v in d.items():
        if k == "bossId":
            need(v in tuning_boss_ids and v == content_boss["id"], "item %s bossId 不存在: %r" % (iid, v))
        elif k == "enemyId":
            need(v in tuning_enemy_ids, "item %s enemyId 不在 tuning.enemies: %r" % (iid, v))
            if it["category"] == "elite":
                need(v in elite_base, "item %s enemyId 不在 applicableBaseEnemiesF1: %r" % (iid, v))
        elif k == "weaponId":
            need(v in tuning_weapon_ids, "item %s weaponId 不在 tuning.weapons: %r" % (iid, v))
        elif k == "blessingId":
            need(v in tuning_blessing_ids, "item %s blessingId 不在 tuning.blessings: %r" % (iid, v))
        elif k == "blessingIds":
            need(isinstance(v, list) and v and all(x in tuning_blessing_ids for x in v), "item %s blessingIds 含不存在 ID" % iid)
        elif k == "controlId":
            need(v in control_ids, "item %s controlId 不在 flow touchLayout.controls: %r" % (iid, v))
        elif k == "bossMoves":
            need(isinstance(v, list) and all(x in boss_ops for x in v), "item %s bossMoves 不在 bossF1 招式: %r" % (iid, v))
        elif k == "effectOps":
            need(isinstance(v, list) and v and all(x in content_ops for x in v), "item %s effectOps 含 content-f1 不存在的 op" % iid)
        elif k == "pickupId":
            need(v == "xp", "item %s pickupId 非法: %r" % (iid, v))
        elif k == "variant":
            need(v == "elite", "item %s variant 非法: %r" % (iid, v))
        else:
            fail("item %s designIds 含未知键: %s" % (iid, k))
need(len({it["id"] for it in items if it["category"] == "boss" and it["priority"] == "must_have"}) >= 1, "缺少首版 Boss 素材")
ok("[5] designIds 同源通过：bossId/enemyId/weaponId/blessingId/controlId/bossMoves/effectOps 均可在 tuning-v0.1.json、content-f1.json、flow-ui-f1.json 查到")

# ------------------------------------------------------------------ [6] sourceRefs 指针与 quote
print("[6] sourceRefs 指针可解析且 quote 命中")
mark()
json_docs = {"docs/design/tuning-v0.1.json": tuning, "docs/design/content-f1.json": content, "docs/design/flow-ui-f1.json": flow}
nrefs = 0
for it in items:
    iid = it["id"]
    refs = it.get("sourceRefs", [])
    need(isinstance(refs, list) and len(refs) >= 1, "item %s 缺 sourceRefs" % iid)
    for r in refs:
        nrefs += 1
        fn = r.get("file")
        ptr = r.get("pointer")
        need(fn in json_docs, "item %s sourceRefs.file 非 JSON 同源: %r" % (iid, fn))
        if fn not in json_docs:
            continue
        found, val = resolve_pointer(json_docs[fn], ptr)
        need(found, "item %s sourceRefs 指针解析失败: %s%s" % (iid, fn, ptr))
        if found and "quote" in r:
            need(isinstance(val, str) and r["quote"] in val, "item %s quote 未命中 %s%s：quote=%r value=%r" % (iid, fn, ptr, r["quote"], val))
ok("[6] sourceRefs 同源通过：%d 条引用全部可在 tuning-v0.1.json / content-f1.json / flow-ui-f1.json 中解析，带 quote 的全部命中原文" % nrefs)

# ------------------------------------------------------------------ [7] 祝福图标 21 张全覆盖
print("[7] 21 张祝福图标全覆盖")
mark()
icon_items = [it for it in items if it["category"] == "blessing_icon"]
icon_ids = [it["designIds"]["blessingId"] for it in icon_items]
need(len(icon_items) == 21, "祝福图标项数应为 21: %d" % len(icon_items))
need(icon_ids == tuning_blessing_ids, "祝福图标覆盖顺序/集合必须与 tuning.blessings 完全一致")
for it in icon_items:
    bid = it["designIds"]["blessingId"]
    need(it["id"] == "icon_" + bid, "图标 id 应为 icon_<blessingId>: %s" % it["id"])
    need(it["suggestedFiles"][0]["path"] == "assets/pixel/icons/blessing_%s.png" % bid, "图标路径建议不一致: %s" % it["id"])
    need(tuning_blessing_names[bid] in it["title"], "图标标题未含 tuning 名称: %s" % it["id"])
    need(it["priority"] == "must_have", "21 张祝福图标均应首版必须有: %s" % it["id"])
ok("[7] 祝福图标覆盖通过：21 项 icon_<id> 与 tuning-v0.1.json blessings[0..20] 一一对应，全部 must_have，标题含 tuning 名称")

# ------------------------------------------------------------------ [8] 精英与 F1 必需缺口
print("[8] 精英变体与 F1 必需缺口覆盖")
mark()
elite_items = {it["designIds"]["enemyId"]: it for it in items if it["category"] == "elite"}
need(set(elite_items) == elite_base, "精英变体覆盖必须等于 applicableBaseEnemiesF1: %r vs %r" % (sorted(elite_items), sorted(elite_base)))
for eid, it in elite_items.items():
    need(it["priority"] == "must_have", "精英变体 %s 应为首版必须有" % eid)
    need(it["pixelSize"]["width"] == 16 and it["pixelSize"]["height"] == 16, "精英 %s 画布应 16×16（程序按 1.25× 放大）" % eid)
    need(it["suggestedFiles"][0]["path"] == "assets/pixel/enemies/%s_elite_0.png" % eid, "精英 %s 建议路径不一致" % eid)
need("bat" not in elite_items, "bat 不在 applicableBaseEnemiesF1，不应请求精英素材")
proj_items = [it for it in items if it["category"] == "projectile"]
proj_weapons = {it["designIds"].get("weaponId") for it in proj_items if "weaponId" in it["designIds"]}
for w in ["shortbow", "staff"]:
    need(w in proj_weapons, "缺少玩家武器投射物: " + w)
need(any(it["designIds"].get("enemyId") == "skeleton_archer" for it in proj_items), "缺少 skeleton_archer 敌方投射物")
need(any(it["designIds"].get("bossId") == "abyss_warden" and it["priority"] == "must_have" for it in proj_items), "缺少 abyss_warden 弹幕投射物")
for it in proj_items:
    if it["designIds"].get("bossId") == "abyss_warden":
        need(set(it["designIds"].get("bossMoves", [])) == {"fan", "ring"}, "Boss 弹幕应同时服务 fan 与 ring")
need(any(it["category"] == "pickup" and it["priority"] == "must_have" for it in items), "缺少经验珠拾取物")
need(any(it["id"] == "touch_btn_interact" and it["designIds"].get("controlId") == "btn_interact" for it in items), "缺少 btn_interact 需求")
need(any(it["category"] == "boss" and it["priority"] == "must_have" for it in items), "缺少首版 Boss 待机素材")
ok("[8] 必需缺口覆盖通过：Boss 待机×1、精英变体=%s（不含 bat）、投射物含 shortbow/staff/skeleton_archer/abyss_warden(fan+ring)、经验珠×1、btn_interact×1 全部列出" % sorted(elite_items))

# ------------------------------------------------------------------ [9] 现有素材不重复列入
print("[9] 现有素材不重复列入")
mark()
existing = doc.get("existingAssetsReferenced", [])
existing_paths = {e["path"] for e in existing}
need(len(existing) >= 10, "existingAssetsReferenced 过少: %d" % len(existing))
for e in existing:
    need(e["path"] in manifest_paths, "existingAssetsReferenced 含 manifest 不存在的路径: %r" % e.get("path"))
    need((e["width"], e["height"]) == manifest_dims.get(e["path"]), "existingAssetsReferenced 尺寸与 manifest 不符: %r" % e.get("path"))
for p in all_paths:
    need(p not in existing_paths, "需求路径与现有素材重复: " + p)
    need(p not in manifest_paths, "需求路径已在 manifest: " + p)
# 反向：flow-ui / content-f1 中所有 assets/ 引用都必须已在 manifest 或已列入需求
def walk_assets(node):
    out = []
    if isinstance(node, dict):
        for v in node.values():
            out.extend(walk_assets(v))
    elif isinstance(node, list):
        for v in node:
            out.extend(walk_assets(v))
    elif isinstance(node, str):
        if node.startswith("assets/") and node.lower().endswith(".png"):
            out.append(node)
    return out
ref_paths = sorted(set(walk_assets(flow) + walk_assets(content)))
for p in ref_paths:
    need(p in manifest_paths or p in set(all_paths), "来源引用的素材既不在 manifest 也不在需求清单: " + p)
need(len(ref_paths) >= 10, "来源引用的素材路径过少: %d" % len(ref_paths))
ok("[9] 现有素材不重复列入通过：来源共引用 %d 个现有 png 全部在 manifest；需求 %d 个路径与 manifest 无交集；反向核对无遗漏引用" % (len(ref_paths), len(all_paths)))

# ------------------------------------------------------------------ [10] 优先级与占位/待确认
print("[10] 优先级、占位方案与实机确认标注")
mark()
must = [it for it in items if it["priority"] == "must_have"]
defer = [it for it in items if it["priority"] == "defer"]
need(len(must) >= 20, "must_have 数量异常: %d" % len(must))
need(len(defer) >= 1, "应存在可延后项")
need(any(it["needsRuntimeConfirm"] for it in items), "应标注需要实机确认的项")
need(any(it["needsRuntimeConfirm"] is False for it in items), "应存在尺寸由规格固定的项（如 btn_interact）")
for it in items:
    need(len(it["placeholder"]["detail"]) >= 10, "item %s 占位说明过短" % it["id"])
ok("[10] 优先级与占位通过：must_have=%d、defer=%d；每项均写了程序占位做法；needsRuntimeConfirm true=%d / false=%d" % (
    len(must), len(defer), sum(1 for it in items if it["needsRuntimeConfirm"]), sum(1 for it in items if not it["needsRuntimeConfirm"])))

# ------------------------------------------------------------------ [11] MD 与 JSON 一致
print("[11] MD 与 JSON 一致")
mark()
need(md_text.startswith("# F1 缺失素材需求规格"), "MD 标题缺失")
for h in ["## 1. 结论速览", "## 2. 字段含义与图例", "## 3. 缺口清单总表", "## 4. 分类详表", "## 5. 不列入需求的内容", "## 6. 哪些是建议值、哪些需要实机确认", "## 7. 同源来源与只读基线", "## 8. 校验脚本与实际运行输出", "## 9. 范围锁定"]:
    need(h in md_text, "MD 缺章节: " + h)
for it in items:
    need(it["id"] in md_text, "MD 缺 item id: " + it["id"])
    need(it["title"] in md_text, "MD 缺 item 标题: " + it["id"])
    for f in it["suggestedFiles"]:
        need(f["path"] in md_text, "MD 缺建议文件路径: " + f["path"])
    need(it["priorityLabel"] in md_text, "MD 缺优先级标签: " + it["id"])
for e in existing:
    need(e["path"] in md_text, "MD 缺现有素材路径: " + e["path"])
need("door_closed.png" in md_text, "MD 应说明 door_closed.png 不列入需求")
need(str(len(items)) in md_text, "MD 未写出 item 总数")
# 实际输出块：若已回填（非占位符），检查包含全部检查编号与通过句
m = re.search(r"```text\n(.*?)\n```", md_text, re.S)
if m and "ALL CHECKS PASSED" in m.group(1):
    block = m.group(1)
    need("ALL CHECKS PASSED" in block, "MD 实际输出块缺 ALL CHECKS PASSED")
    for n in range(0, 13):
        need("[%d]" % n in block, "MD 实际输出块缺检查编号 [%d]" % n)
    ok("[11] MD 与 JSON 一致通过：%d 个 item id/标题/建议路径/优先级、%d 个现有素材路径均在 MD 出现；第 8 节实际输出块已回填并含 [0]..[12] 与通过句" % (len(items), len(existing)))
elif "<<VERIFY_OUTPUT>>" in md_text:
    print("   注意：MD 第 8 节仍是待回填的占位符（首轮校验允许；回填后需重跑本脚本确认）")
    ok("[11] MD 与 JSON 一致通过（结构层面）：%d 个 item id/标题/建议路径/优先级、%d 个现有素材路径均在 MD 出现；实际输出块待回填" % (len(items), len(existing)))
else:
    fail("MD 第 8 节既无已回填的实际输出块也无占位符")

# ------------------------------------------------------------------ [12] 范围锁定：只新增三文件、其它文件哈希不变
print("[12] 范围锁定")
mark()
for rel, h in BASELINE.items():
    need(sha256_of(ROOT / rel) == h, "运行期间只读文件被改动: " + rel)
new_files = ["docs/design/art-requests-f1.json", "docs/design/art-requests-f1.md", "docs/design/tools/verify_art_requests_f1.py"]
for rel in new_files:
    need((ROOT / rel).is_file(), "应新增文件缺失: " + rel)
ok("[12] 范围锁定通过：运行前后 8 个只读基线文件 SHA256 不变；本卡三文件 %s 存在" % " / ".join(new_files))

# ------------------------------------------------------------------ 汇总
if errors:
    print("")
    print("FAILED: %d 项检查未通过" % len(errors))
    for e in errors:
        print(" - " + e)
    sys.exit(1)

print("")
print("ALL CHECKS PASSED: art-requests-f1.json 与 art-requests-f1.md 校验全部通过（共 %d 条通过断言），退出码 0" % checks)
sys.exit(0)
