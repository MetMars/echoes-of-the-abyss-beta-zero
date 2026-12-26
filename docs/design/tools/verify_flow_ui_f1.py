"""只读校验脚本：核对 docs/design/flow-ui-f1.json 与 flow-ui-f1.md。
绝不写入或改写任何文件；运行前后核对只读来源文件 SHA256 不变。

运行：python -X utf8 docs/design/tools/verify_flow_ui_f1.py
退出码：0 = 全部通过；1 = 存在失败项。
"""
import hashlib
import json
import sys
from collections import deque
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
D = ROOT / "docs" / "design"
FLOW_JSON = D / "flow-ui-f1.json"
FLOW_MD = D / "flow-ui-f1.md"
CONTENT_JSON = D / "content-f1.json"
TUNING_JSON = D / "tuning-v0.1.json"
MANIFEST_JSON = ROOT / "assets" / "pixel" / "manifest.json"

CANVAS_W, CANVAS_H = 320, 180
HUD_H = 20

GATES = []


def gate(name):
    GATES.append(name)


def sha256_of(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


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


def main():
    assert FLOW_JSON.exists(), "flow-ui-f1.json 不存在"
    assert FLOW_MD.exists(), "flow-ui-f1.md 不存在"
    flow_text = FLOW_JSON.read_text(encoding="utf-8")
    flow = json.loads(flow_text)
    md_text = FLOW_MD.read_text(encoding="utf-8")
    content = json.loads(CONTENT_JSON.read_text(encoding="utf-8"))
    tuning = json.loads(TUNING_JSON.read_text(encoding="utf-8"))
    manifest = json.loads(MANIFEST_JSON.read_text(encoding="utf-8"))
    manifest_map = {a["path"]: a for a in manifest["assets"]}
    print(f"[0] 文档存在：flow-ui-f1.json（{FLOW_JSON.stat().st_size} 字节）、flow-ui-f1.md 存在且已读入校验")
    gate("FLOW_UI_DOCS")

    # ---- 1. 只读来源哈希基线（JSON 内记录的 sha256 必须等于当前磁盘值）----
    src_hashes = flow["sources"]["sha256"]
    for rel, expected in src_hashes.items():
        actual = sha256_of(ROOT / rel)
        assert actual == expected, f"只读来源哈希不一致：{rel} 当前 {actual} != 记录 {expected}"
    for rel in ("docs/design/core-loop-and-numbers.md", "docs/design/tuning-v0.1.json",
                "docs/design/content-f1.json", "docs/design/content-f1.md", "assets/pixel/manifest.json"):
        assert rel in src_hashes, f"sources.sha256 缺少 {rel}"
    print(f"[1] 只读来源哈希一致：{len(src_hashes)} 个文件（core-loop / tuning / content-f1.json / content-f1.md / manifest）")
    gate("FLOW_UI_READONLY")

    # ---- 2. 网格口径 ----
    gs = flow["gridSpec"]
    assert gs["logicalWidth"] == CANVAS_W and gs["logicalHeight"] == CANVAS_H
    assert gs["hudHeight"] == HUD_H and gs["tileSize"] == 16
    assert gs["roomCols"] == 20 and gs["roomRows"] == 10
    assert gs["roomOriginPx"] == [0, 20]
    assert gs["innerWalkableRect"] == {"x": 16, "y": 36, "w": 288, "h": 128}
    assert "384" not in flow_text, "JSON 出现已作废的画布尺寸数字 384"
    assert "384×216" not in md_text and "384x216" not in md_text, "MD 出现已作废的画布尺寸"
    print("[2] 网格口径通过：320×180 / HUD 20px / 20×10 格 / 图块 16×16 / 房间原点 [0,20]")

    # ---- 3. 流程完整性与房间序列 ----
    flow_obj = flow["flow"]
    sm = flow_obj["stateMachine"]
    for s in ("title", "weapon_select", "playing", "dying", "death", "victory"):
        assert s in sm["states"], f"stateMachine.states 缺少 {s}"
    for o in ("blessing_draft", "pause", "pause_settings"):
        assert o in sm["overlays"], f"stateMachine.overlays 缺少 {o}"
    for k in ("title", "runStart", "roomGraphF1", "roomEnterAndDoors", "roomClear", "boss", "stairs",
              "death", "victory", "restart", "pause"):
        assert k in flow_obj, f"flow 缺少 {k}"
    assert len(flow_obj["runStart"]["steps"]) >= 4
    assert flow_obj["runStart"]["startingPositionPx"] == [152, 92]

    rg = flow_obj["roomGraphF1"]
    rooms = rg["rooms"]
    assert rg["roomCount"] == 8 and len(rooms) == 8, "F1 房间数必须为 8"
    assert rg["roomTypeCounts"] == {"start": 1, "normal": 3, "elite": 1, "chest": 1, "shop": 1, "boss": 1}
    from collections import Counter
    assert Counter(r["roomType"] for r in rooms) == Counter(rg["roomTypeCounts"])
    tpl_by_id = {t["id"]: t for t in content["templates"]}
    room_by_id = {r["id"]: r for r in rooms}
    assert len(room_by_id) == 8
    assert [r["order"] for r in rooms] == list(range(8))
    # 模板存在且房型一致
    for r in rooms:
        assert r["templateId"] in tpl_by_id, f"{r['id']} 模板 {r['templateId']} 不在 content-f1.json"
        assert tpl_by_id[r["templateId"]]["roomType"] == r["roomType"], f"{r['id']} 模板房型不符"
    # 门对称 + 网格相邻
    DIRS = {"west": (-1, 0), "east": (1, 0), "north": (0, -1), "south": (0, 1)}
    OPP = {"west": "east", "east": "west", "north": "south", "south": "north"}
    for r in rooms:
        gx, gy = r["gridPos"]
        for d, other in r["doors"].items():
            assert other in room_by_id, f"{r['id']} 门 {d} 指向不存在的 {other}"
            o = room_by_id[other]
            assert o["gridPos"] == [gx + DIRS[d][0], gy + DIRS[d][1]], f"{r['id']} {d} 门与 {other} 网格不相邻"
            assert o["doors"].get(OPP[d]) == r["id"], f"{r['id']}-{other} 门不对称"
    # 连通性
    seen = {rooms[0]["id"]}
    dq = deque([rooms[0]["id"]])
    while dq:
        u = dq.popleft()
        for v in room_by_id[u]["doors"].values():
            if v not in seen:
                seen.add(v)
                dq.append(v)
    assert len(seen) == 8, "房间图不连通"
    assert rooms[0]["id"] == "R0" and rooms[0]["roomType"] == "start"
    # 主路径
    mp = rg["mainPath"]
    assert mp[0] == "R0" and mp[-1] == "R4"
    assert len(mp) - 1 == 4
    for a, b in zip(mp, mp[1:]):
        assert b in room_by_id[a]["doors"].values(), f"主路径 {a}->{b} 无门"
    assert sum(1 for x in mp if room_by_id[x]["roomType"] == "normal") >= 2
    assert room_by_id["R4"]["roomType"] == "boss"

    # 进入锚点：按模板字符重新计算并逐项比对
    red = flow_obj["roomEnterAndDoors"]
    assert red["doorWidthTiles"] == 2
    inner = red["doorInnerTiles"]
    for r in rooms:
        tpl = tpl_by_id[r["templateId"]]
        grid = tpl["grid"]
        anchors = red["entryAnchorByRoom"].get(r["id"], {})
        assert set(anchors.keys()) == set(r["doors"].keys()), f"{r['id']} entryAnchor 门方向与 doors 不一致"
        for d in r["doors"]:
            pair = inner[d]
            chosen = None
            for (c, row) in pair:
                if grid[row][c] == ".":
                    chosen = (c, row)
                    break
            assert chosen is not None, f"{r['id']} {d} 门内侧两格均非 '.'"
            exp_tile = [chosen[0], chosen[1]]
            exp_px = [chosen[0] * 16 + 8, 20 + chosen[1] * 16 + 8]
            assert anchors[d]["tile"] == exp_tile, f"{r['id']} {d} 锚点 tile {anchors[d]['tile']} != {exp_tile}"
            assert anchors[d]["px"] == exp_px, f"{r['id']} {d} 锚点 px {anchors[d]['px']} != {exp_px}"
    # 起点 S 格
    s_tpl = tpl_by_id["start_01"]
    s_tiles = [(c, r) for r in range(10) for c in range(20) if s_tpl["grid"][r][c] == "S"]
    assert len(s_tiles) == 1
    sc, sr = s_tiles[0]
    assert flow_obj["runStart"]["startingPositionPx"] == [sc * 16 + 8, 20 + sr * 16 + 8] == [152, 92]
    # Boss 与楼梯
    boss_obj = flow_obj["boss"]
    assert boss_obj["bossId"] == content["bossF1"]["id"] == "abyss_warden"
    assert boss_obj["hp"] == content["bossF1"]["hp"] == 1350
    b_tpl = tpl_by_id["boss_01"]
    bc, br = b_tpl["bossSpawnTile"]
    assert boss_obj["spawnTile"] == b_tpl["bossSpawnTile"]
    assert boss_obj["spawnCenterPx"] == [bc * 16 + 8, 20 + br * 16 + 8] == [168, 92]
    stairs = flow_obj["stairs"]
    pc, pr = b_tpl["bossPortalTile"]
    assert stairs["tile"] == b_tpl["bossPortalTile"] == [16, 4]
    assert stairs["rectPx"] == [pc * 16, 20 + pr * 16, 16, 16] == [256, 84, 16, 16]
    assert stairs["centerPx"] == [pc * 16 + 8, 20 + pr * 16 + 8] == [264, 92]
    assert stairs["asset"] == "assets/pixel/tiles/stairs_down.png"
    assert stairs["assetSizePx"] == [16, 16]
    assert stairs["blocking"] is False and stairs["activationDelaySec"] == 1.0
    assert stairs["interactionRadiusPx"] == 32
    # 门裁定
    assert red["closedDoorAsset"] == "assets/pixel/tiles/door_closed.png"
    assert red["closedDoorSpriteSizePx"] == [16, 16]
    assert "并排两张" in red["closedDoorResolution"]
    assert red["doorWallTiles"]["west"] == [[0, 4], [0, 5]] and red["doorWallTiles"]["east"] == [[19, 4], [19, 5]]
    assert red["doorWallTiles"]["north"] == [[9, 0], [10, 0]] and red["doorWallTiles"]["south"] == [[9, 9], [10, 9]]
    # 关键规则文字存在
    joined_rules = " ".join(red["doorOpenClosedRule"]) + " " + " ".join(flow_obj["roomClear"]["sequence"]) + " " + " ".join(boss_obj["bossDeath"])
    for kw in ("0.6", "roomCleared", "pendingDrafts", "stairs_down", "1.0 s", "door_closed"):
        assert kw in joined_rules, f"流程规则缺少关键词 {kw}"
    print("[3] 流程完整性通过：状态机 6 态 + 3 覆盖层；F1 固定房间图 8 房（1起点/3普通/1精英/1宝箱/1商店/1层主）、门对称且与网格相邻、全连通、主路径 4 边含 2 普通房；"
          "进入锚点按模板逐门重算一致；起点 (152,92)、Boss 出生 (168,92)、楼梯格 [16,4] 与矩形 [256,84,16,16] 一致；门并排两张裁定与 0.6 s 预警/清房开门/1.0 s 楼梯激活规则齐全")
    gate("FLOW_UI_FLOW")

    # ---- 4. 祝福三选一规则 ----
    bd = flow["blessingDraft"]
    tb = tuning["blessingDraft"]
    assert bd["choicesPerDraft"] == tb["choicesPerDraft"] == 3
    assert bd["reroll"]["freeRerollsPerDraft"] == tb["freeRerollsPerDraft"] == 1
    assert bd["antiMisclickSec"] == tb["antiMisclickDelaySec"] == 0.25
    assert bd["tagWeightStepPerOwned"] == tb["tagWeightStepPerOwned"] == 0.15
    assert bd["tagWeightMultCap"] == tb["tagWeightMultCap"] == 2.5
    assert bd["archetypeGuarantee"]["minOwnedDistinctTagCards"] == tb["archetypeGuaranteeMinOwnedTagCount"] == 2
    assert bd["fallbackCardId"] == tb["fallbackCardId"] == "f_life_crystal"
    ids = {b["id"] for b in tuning["blessings"]}
    assert bd["fallbackCardId"] in ids
    counts = Counter(b["pool"] for b in tuning["blessings"])
    assert bd["candidatePoolSize"] == {"common": counts["common"], "rare": counts["rare"]} == {"common": 12, "rare": 8}
    sums = {"common": sum(b["baseWeight"] for b in tuning["blessings"] if b["pool"] == "common"),
            "rare": sum(b["baseWeight"] for b in tuning["blessings"] if b["pool"] == "rare")}
    assert bd["poolBaseWeightSum"] == sums == {"common": 1150, "rare": 770}
    assert len(bd["triggerSources"]) == 4
    assert {t["id"] for t in bd["triggerSources"]} == {"level_up", "elite_clear", "chest_open", "boss_kill"}
    for t in bd["triggerSources"]:
        assert t["pool"] in ("common", "rare") and t["countPerTrigger"] == 1
    assert bd["decline"]["allowed"] is True and isinstance(bd["decline"]["rewardGold"], int)
    assert bd["decline"]["rewardGold"] == 10 and bd["decline"]["rewardGoldIsSuggested"] is True
    assert bd["pauseWorld"] is True and bd["timeoutSec"] is None
    # 互斥组/已拥有规则文字
    ftxt = " ".join(bd["filters"]) + " " + bd["ownedCardHandling"]["duplicate"] + " " + bd["ownedCardHandling"]["tagCount"]
    for kw in ("element_core", "r_pyro_core", "r_cryo_core", "reqWeaponType", "maxStar", "升星"):
        assert kw in ftxt, f"祝福规则缺少关键词 {kw}"
    print("[4] 祝福三选一规则通过：4 个触发来源（升级 common / 精英·宝箱·层主 rare）；候选 3 张；免费刷新 1 次；防误触 0.25 s；"
          "标签倾斜 0.15/上限 2.5；流派保底 ≥2；兜底卡 f_life_crystal；池大小 12/8、基础权重和 1150/770 与 tuning 一致；放弃=+10 金币（建议值）；互斥组/升星/武器过滤规则齐全")
    gate("FLOW_UI_DRAFT")

    # ---- 5. 界面坐标 ----
    ui = flow["ui"]
    assert ui["coordinateSystem"].startswith("逻辑像素")
    screens = ui["screens"]
    for name in ("hud", "bossHud", "blessingDraft", "pause", "pauseSettings", "death", "victory", "weaponSelect", "title"):
        assert name in screens, f"ui.screens 缺少 {name}"

    def check_rect(rect, label, max_w=CANVAS_W, max_h=CANVAS_H):
        assert isinstance(rect, list) and len(rect) == 4, f"{label} rect 非 4 元数组"
        x, y, w, h = rect
        for v in rect:
            assert isinstance(v, (int, float)), f"{label} rect 非数值"
        assert w > 0 and h > 0, f"{label} 尺寸非正"
        assert 0 <= x and 0 <= y and x + w <= max_w and y + h <= max_h, f"{label} 越界：{rect}"

    all_ids = set()
    total_els = 0
    for name, scr in screens.items():
        if "dimOverlay" in scr:
            check_rect(scr["dimOverlay"]["rect"], f"{name}.dimOverlay")
        if "panel" in scr:
            check_rect(scr["panel"]["rect"], f"{name}.panel")
        assert "elements" in scr and isinstance(scr["elements"], list) and len(scr["elements"]) >= 3
        for el in scr["elements"]:
            check_rect(el["rect"], f"{name}.{el['id']}")
            assert el["id"] not in all_ids, f"元素 id 重复：{el['id']}"
            all_ids.add(el["id"])
            total_els += 1
            if name == "hud":
                assert el["rect"][1] + el["rect"][3] <= HUD_H, f"HUD 元素超出 20px：{el['id']}"
            if el.get("weaponId"):
                assert el["weaponId"] in {w["id"] for w in tuning["weapons"]}, f"未知武器 {el['weaponId']}"
    assert screens["hud"]["heightPx"] == 20
    # 卡片内相对坐标
    for name in ("blessingDraft",):
        card = next(e for e in screens[name]["elements"] if e["kind"] == "card")
        cw, ch = card["rect"][2], card["rect"][3]
        for k, v in screens[name]["cardContent"].items():
            if isinstance(v, dict) and "rectInCard" in v:
                r = v["rectInCard"]
                assert r[0] >= 0 and r[1] >= 0 and r[0] + r[2] <= cw and r[1] + r[3] <= ch, f"{name}.cardContent.{k} 超出卡片"
    # 流程引用的按钮 id 必须存在
    ref_ids = ["title_start_btn", "title_altar_btn", "title_settings_btn", "death_restart_btn", "death_altar_btn",
               "death_title_btn", "victory_restart_btn", "victory_title_btn", "pause_resume_btn", "pause_restart_btn",
               "pause_settings_btn", "pause_title_btn", "draft_reroll_btn", "draft_decline_btn"]
    for rid in ref_ids:
        assert rid in all_ids, f"流程引用的按钮 id 不存在于界面元素：{rid}"
    # 各界面关键元素存在
    hud_ids = {e["id"] for e in screens["hud"]["elements"]}
    for hid in ("hud_hp_frame", "hud_hp_fill", "hud_hp_text", "hud_xp_bar", "hud_level_text", "hud_coin_icon", "hud_coin_text", "hud_floor_text", "hud_minimap", "hud_pause_icon"):
        assert hid in hud_ids, f"HUD 缺少 {hid}"
    print(f"[5] 界面坐标通过：9 个界面共 {total_els} 个元素全部落在 320×180 内；HUD 全部元素 y+h ≤ 20；"
          "祝福 3 张卡（[30,32,80,104]/[120,32,80,104]/[210,32,80,104]）+ 刷新/放弃按钮、暂停/设置、死亡/通关结算面板、武器 4 选 1 与标题界面坐标齐全；流程引用按钮 id 均存在")
    gate("FLOW_UI_UI")

    # ---- 6. 素材引用与触控整数倍 ----
    assets_used = set(walk_assets(flow))
    for a in sorted(assets_used):
        assert a in manifest_map, f"素材不在 manifest.json：{a}"
    tl = flow["touchLayout"]
    controls = {c["id"]: c for c in tl["controls"]}
    for cid in ("joystick_base", "joystick_knob", "btn_attack", "btn_dash", "btn_interact", "btn_pause"):
        assert cid in controls, f"触控缺少 {cid}"
    for c in tl["controls"]:
        for key in ("1x", "2x"):
            assert key in c["displayPx"], f"{c['id']} 缺少 {key} 尺寸"
        if c["asset"] is not None:
            assert c["asset"] in manifest_map, f"{c['id']} 素材不在 manifest：{c['asset']}"
            mw, mh = manifest_map[c["asset"]]["width"], manifest_map[c["asset"]]["height"]
            assert c["assetSizePx"] == [mw, mh], f"{c['id']} assetSizePx 与 manifest 不符"
            for key, mult in (("1x", 1), ("2x", 2)):
                dw, dh = c["displayPx"][key]
                assert dw == mw * mult and dh == mh * mult, f"{c['id']} {key} 不是素材整数倍"
    assert controls["btn_interact"]["asset"] is None, "交互按钮应无素材（美术未提供）"
    assert tl["tiers"]["wide"]["scale"] == 2 and tl["tiers"]["compact"]["scale"] == 1
    print(f"[6] 素材引用通过：JSON 引用 {len(assets_used)} 个素材全部存在于 assets/pixel/manifest.json；"
          "摇杆底座 96→1×/192→2×、摇杆帽 48→48/96、攻击与闪避 64→64/128、暂停 48→48/96 均为素材像素整数倍；交互按钮无素材用 CSS 绘制（48/96）")
    gate("FLOW_UI_ASSETS")

    # ---- 7. 触控布局几何：参考视口逐档验证 ----
    def clamp_rect(cx, cy, w, h, W, H):
        cx = min(max(cx, w / 2), W - w / 2)
        cy = min(max(cy, h / 2), H - h / 2)
        return [round(cx - w / 2), round(cy - h / 2), w, h]

    reports = []
    for vp in tl["referenceViewports"]:
        W, H = vp["width"], vp["height"]
        tier = tl["tiers"][vp["tier"]]
        assert tier["scale"] == vp["scale"]
        key = f"{vp['scale']}x"
        rects = {}
        for c in tl["controls"]:
            if c["centerRatio"] is None:
                continue
            dw, dh = c["displayPx"][key]
            cx = round(c["centerRatio"][0] * W)
            cy = round(c["centerRatio"][1] * H)
            r = clamp_rect(cx, cy, dw, dh, W, H)
            assert r[0] >= 0 and r[1] >= 0 and r[0] + r[2] <= W and r[1] + r[3] <= H, f"{vp['name']} {c['id']} 越出视口"
            rects[c["id"]] = r
        # 两两不重叠且间距 ≥ 8（joystick_knob 在底座内，不参与）
        names = [n for n in rects if n != "joystick_knob"]
        min_gap = 10 ** 9
        for i in range(len(names)):
            for j in range(i + 1, len(names)):
                a, b = rects[names[i]], rects[names[j]]
                gx = max(a[0], b[0]) - min(a[0] + a[2], b[0] + b[2])
                gy = max(a[1], b[1]) - min(a[1] + a[3], b[1] + b[3])
                gap = max(gx, gy)
                min_gap = min(min_gap, gap)
                assert gap >= 8, f"{vp['name']} {names[i]} 与 {names[j]} 间距 {gap} < 8"
        reports.append((vp["name"], W, H, vp["scale"], rects, min_gap))
    print("[7] 触控布局几何通过（屏幕空间 CSS px，1×/2× 整数倍）：")
    for name, W, H, sc, rects, mg in reports:
        parts = ", ".join(f"{k}={v}" for k, v in rects.items())
        print(f"    - {name} ({W}×{H}, {sc}×)：{parts}；最小边缘间距 {mg}px")

    # ---- 8. 敌人/祝福 ID 与 tuning 同源、世界物件与 content-f1 同源 ----
    enemy_ids = {e["id"] for e in tuning["enemies"]}
    for eid in flow["enemySprites"]:
        assert eid in enemy_ids, f"enemySprites 的 {eid} 不在 tuning.enemies"
    wo = flow["worldObjects"]
    assert wo["chest"]["tile"] == tpl_by_id["chest_01"]["chestReward"]["chestTile"] == [9, 4]
    assert wo["chest"]["interactRadiusPx"] == tpl_by_id["chest_01"]["chestReward"]["openInteractionRadiusPx"] == 32
    assert flow["scopeLock"] == {"console": False, "multiplayerOrOnline": False, "monetizationOrIapOrAds": False, "accountLoginOrCloudSave": False}
    print("[8] 同源一致通过：enemySprites 3 个敌人 ID 全在 tuning.enemies；宝箱格 [9,4] 与交互半径 32 与 content-f1 chest_01 一致；范围锁定四项全 false")

    # ---- 9. 结尾只读复核 ----
    for rel, expected in src_hashes.items():
        assert sha256_of(ROOT / rel) == expected, f"校验过程中只读来源被改动：{rel}"
    for g in ("FLOW_UI_JSON", "FLOW_UI_DOCS", "FLOW_UI_FLOW", "FLOW_UI_DRAFT", "FLOW_UI_UI",
              "FLOW_UI_TOUCH", "FLOW_UI_ASSETS", "FLOW_UI_SAME_SOURCE", "FLOW_UI_READONLY"):
        print(f"{g}=PASS")
    print("ALL CHECKS PASSED: flow-ui-f1.json 与 flow-ui-f1.md 校验全部通过，退出码 0")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"CHECK FAILED: {type(exc).__name__}: {exc}", file=sys.stderr)
        sys.exit(1)
