"""独立只读校验脚本：核对 docs/design/content-f1.json 与 content-f1.md。
本脚本绝不写入或改写任何文件（只读打开），运行前后校验已验收的
core-loop-and-numbers.md 与 tuning-v0.1.json 的 SHA256 未变化。

运行：python docs/design/tools/verify_content_f1.py
退出码：0 = 全部通过；1 = 存在失败项。
"""
import hashlib
import json
import math
import sys
from collections import Counter, deque
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
DESIGN_DIR = ROOT / "docs" / "design"
JSON_PATH = DESIGN_DIR / "content-f1.json"
MD_PATH = DESIGN_DIR / "content-f1.md"
CORE_MD = DESIGN_DIR / "core-loop-and-numbers.md"
TUNING_JSON = DESIGN_DIR / "tuning-v0.1.json"

# 任务 #4 开始前（已验收最新状态）两个只读基准文件的 SHA256 基线
FROZEN_SHA256 = {
    CORE_MD: "85e6b6c6061524767e70acb61ef21d9591faba36db1d4f642b3826faabbd402e",
    TUNING_JSON: "9afa735b385ab7affe2db6d19697b4fa1c681c465d349ed8457603edf339229d",
}

EXPECTED_LEGEND_NAMES = {
    "#": "墙", ".": "地板", "S": "出生点", "E": "出口",
    "X": "敌人位", "C": "宝箱位", "M": "商店位",
}

# 祝福效果 DSL 中每种 op 的必填参数键
OP_REQUIRED_KEYS = {
    "addPerStar": ["stat", "perStar"],
    "healFlat": ["hp"],
    "counterHeal": ["killsPerTrigger", "healPerStar"],
    "chanceExtraGold": ["chancePerStar", "extraGold"],
    "applyBurn": ["dpsPerStar", "durationSec", "stackMode"],
    "applySlow": ["slowPctPerStar", "durationSec", "maxSlowPctCap", "stackMode"],
    "multishotFan": ["extraProjPerStar", "spreadDegPerExtraProj", "situationalMultLossPerExtraProj"],
    "spawnWaveProjectile": ["rangePx", "widthPx", "pierce", "damageRatioByStar"],
    "delayedExplosion": ["delaySec", "radiusPx", "baseDamageByStar"],
    "pathDamage": ["baseDamageByStar", "oncePerTargetPerDash"],
    "burnCoreModify": ["baseBurnFallbackDps", "burnDpsMultiplier"],
    "explodeAroundPosition": ["radiusPx", "baseDamage", "maxChainDepth"],
    "slowMultiplier": ["slowMultiplier", "maxSlowPctCap"],
    "shatterOncePerTarget": ["hpPctThreshold", "requiresSlowed", "baseDamage", "perTargetFlag"],
    "addConditionalStats": ["condition", "bonusByStar"],
    "chainHitBonusDamage": ["minHitIndex", "resetTimeoutSec", "bonusRatioByStar"],
    "grantMaxHpAndHeal": ["maxHpAdd", "healHp"],
}


def sha256_of(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def assert_frozen_intact():
    for p, expected in FROZEN_SHA256.items():
        actual = sha256_of(p)
        assert actual == expected, f"已冻结基准文件被修改：{p.name} 当前 SHA256={actual} 期望={expected}"


def bfs(grid, start, allowed_chars):
    seen = {start}
    q = deque([start])
    while q:
        x, y = q.popleft()
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < 20 and 0 <= ny < 10 and (nx, ny) not in seen and grid[ny][nx] in allowed_chars:
                seen.add((nx, ny))
                q.append((nx, ny))
    return seen


def run_checks():
    assert_frozen_intact()

    # 1. JSON 与 MD 可读取且 JSON 可解析
    json_text = JSON_PATH.read_text(encoding="utf-8")
    data = json.loads(json_text)
    md_text = MD_PATH.read_text(encoding="utf-8")
    print(f"[1] JSON 解析成功：{JSON_PATH.name}（{JSON_PATH.stat().st_size} 字节）；MD 存在且已读入校验（{len(md_text)} 字符）")

    tuning = json.loads(TUNING_JSON.read_text(encoding="utf-8"))

    # 2. 网格与画布口径锁定
    gs = data["gridSpec"]
    assert gs["logicalWidth"] == 320 and gs["logicalHeight"] == 180
    assert gs["roomCols"] == 20 and gs["roomRows"] == 10
    assert gs["tileSizePx"] == 16 and gs["hudHeightPx"] == 20 and gs["originPx"] == [0, 20]
    for bad in ("384", "216"):
        assert bad not in json_text, f"JSON 出现非锁定尺寸数字 {bad}"
        assert bad not in md_text, f"MD 出现非锁定尺寸数字 {bad}"
    print("[2] 网格口径通过：320×180 画布、20×10 格、16×16 图块、顶部 20px HUD；两份文件均无非锁定画布数字")

    # 3. 图例与模板尺寸/字符/出生点/出口/四连通可达性
    legend = data["legend"]
    assert set(legend.keys()) == set(EXPECTED_LEGEND_NAMES.keys()), "图例字符集必须为 7 个规定字符"
    for ch, cn_name in EXPECTED_LEGEND_NAMES.items():
        assert legend[ch]["name"] == cn_name, f"图例 {ch} 中文名不符"
        assert legend[ch]["walkable"] == (ch != "#")
    walkable_chars = set(EXPECTED_LEGEND_NAMES.keys()) - {"#"}
    strict_walk = {".", "S", "E"}  # 把 X/C/M 视作临时占用物时仍须 S->E 可达

    templates = data["templates"]
    assert len(templates) >= 12, f"模板数 {len(templates)} < 12"
    tpl_ids = [t["id"] for t in templates]
    assert len(tpl_ids) == len(set(tpl_ids)), "模板 ID 重复"
    tpl_by_id = {t["id"]: t for t in templates}

    door_anchors = [(1, 4), (1, 5), (18, 4), (18, 5), (9, 1), (10, 1), (9, 8), (10, 8)]
    for t in templates:
        grid = t["grid"]
        assert isinstance(grid, list) and len(grid) == 10, f"{t['id']} 行数不是 10"
        for r, line in enumerate(grid):
            assert isinstance(line, str) and len(line) == 20, f"{t['id']} 第 {r} 行长度 {len(line)} != 20"
            for ch in line:
                assert ch in legend, f"{t['id']} 含图例外字符 {ch}"
        positions = {ch: [(c, r) for r in range(10) for c in range(20) if grid[r][c] == ch] for ch in legend}
        assert len(positions["S"]) == 1, f"{t['id']} 出生点 S 数量 != 1"
        assert len(positions["E"]) == 1, f"{t['id']} 出口 E 数量 != 1"
        s, e = positions["S"][0], positions["E"][0]
        for pt in (s, e):
            assert 1 <= pt[0] <= 18 and 1 <= pt[1] <= 8, f"{t['id']} S/E 不在内圈地板 {pt}"
            assert legend[grid[pt[1]][pt[0]]]["walkable"] is True
        assert s != e, f"{t['id']} S 与 E 重合"
        # 全地板单连通域（四连通）
        reach = bfs(grid, s, walkable_chars)
        total_floor_cells = sum(1 for line in grid for ch in line if ch in walkable_chars)
        assert len(reach) == total_floor_cells, f"{t['id']} 存在不连通地板孤岛 ({len(reach)}/{total_floor_cells})"
        assert e in reach, f"{t['id']} S 无法四连通到达 E"
        # 严格口径：X/C/M 均视为占用物时，S -> E 仍四连通可达
        reach_strict = bfs(grid, s, strict_walk)
        assert e in reach_strict, f"{t['id']} 在 X/C/M 全部占用阻挡时 S 不可达 E"
        for a in door_anchors:
            assert grid[a[1]][a[0]] != "#", f"{t['id']} 门内锚点 {a} 是墙"
        # 敌人位安全间距 >= 64 px
        sx, sy = s[0] * 16 + 8, 20 + s[1] * 16 + 8
        for (c, r) in positions["X"]:
            assert 1 <= c <= 18 and 1 <= r <= 8
            dist_px = math.hypot(c * 16 + 8 - sx, (20 + r * 16 + 8) - sy)
            assert dist_px >= 64.0 - 1e-9, f"{t['id']} 敌人位 {(c, r)} 距 S 过近 {dist_px:.1f}px"
        # 房型与 C/M 对应约束
        rt = t["roomType"]
        if rt == "chest":
            assert len(positions["C"]) == 1 and len(positions["M"]) == 0
        elif rt == "shop":
            assert len(positions["M"]) == 3 and len(positions["C"]) == 0
        else:
            assert len(positions["C"]) == 0 and len(positions["M"]) == 0

    print(f"[3] 房间模板全部通过：共 {len(templates)} 个（>=12）；每个 20×10、字符合法、S/E 各 1 且在内圈地板、"
          f"四连通全地板单连通、X/C/M 阻挡时 S->E 仍可达、敌人位距出生点 >=64px")

    # 4. 敌人与祝福 ID 基准集
    enemy_ids = {e["id"] for e in tuning["enemies"]}
    f1_enemy_ids = {e["id"] for e in tuning["enemies"] if e["unlockFloor"] == 1}
    boss_ids = {b["id"] for b in tuning["bosses"]}
    enemy_cost = {e["id"]: e["cost"] for e in tuning["enemies"]}
    enemy_xp = {e["id"]: e["xp"] for e in tuning["enemies"]}

    # 房型计划配额
    plan = data["roomTypePlanF1"]
    expected_rooms = {"normal": 3, "elite": 1, "chest": 1, "shop": 1, "boss": 1}
    for rt, n in expected_rooms.items():
        assert rt in plan, f"roomTypePlanF1 缺少房型 {rt}"
        assert plan[rt]["roomsPerFloor"] == n
        assert plan[rt]["hasCombat"] == (n in (3,) or rt in ("elite", "boss")) if rt != "boss" else plan[rt]["hasCombat"] is True
        assert plan[rt]["roomsPerFloor"] >= 0
        assert set(plan[rt]["templateIds"]).issubset(set(tpl_by_id.keys()))
        for tid in plan[rt]["templateIds"]:
            assert tpl_by_id[tid]["roomType"] == rt, f"{tid} 的 roomType 与房型计划不符"

    # 5. 波次表：ID 合法、位置匹配模板敌人位 X、数量与波内坐标一一对应
    total_waves_checked = 0
    total_spawn_entries_checked = 0
    for t in templates:
        rt = t["roomType"]
        waves = t["waves"]
        if rt in ("start", "chest", "shop"):
            assert waves == [], f"{t['id']} 非战斗房 waves 应为空数组"
            continue
        assert len(waves) >= 1, f"{t['id']} 战斗房波次表为空"
        if rt == "normal":
            assert len(waves) == 2 and [w["waveIndex"] for w in waves] == [1, 2]
        x_set = {(c, r) for r in range(10) for c in range(20) if t["grid"][r][c] == "X"}
        assert t["enemySlotCount"] == len(x_set)
        total_room_xp = 0
        for idx, w in enumerate(waves):
            assert w["waveIndex"] == idx + 1
            assert isinstance(w["trigger"], dict) and isinstance(w["trigger"].get("type"), str)
            if w.get("waveKind") == "summonReinforcement":
                # Boss 房增援波：由 Boss 的 summon 招式触发，不是进门刷怪
                assert rt == "boss"
                assert w["trigger"]["type"] == "onBossSkillOp" and w["trigger"].get("skillOp") == "summon"
                assert w["trigger"].get("bossId") == data["bossF1"]["id"]
            elif idx == 0:
                assert w["trigger"]["type"] == "onRoomEnterDoorLocked" and w["trigger"]["delaySec"] == 0.6
            else:
                assert w["trigger"]["type"] == "onWaveCleared" and w["trigger"]["delaySec"] == 1.2
            assert len(w["spawns"]) >= 1
            wave_positions = []
            per_enemy_counts = Counter()
            sum_count = 0
            calc_xp = 0
            calc_cost = 0.0
            for sp in w["spawns"]:
                eid = sp["enemyId"]
                assert eid in enemy_ids, f"{t['id']} 波 {w['waveIndex']} 敌人 ID {eid} 不在 tuning.enemies 中"
                assert eid in f1_enemy_ids, f"{t['id']} 波 {w['waveIndex']} 提前使用了非 F1 解锁敌人 {eid}"
                assert isinstance(sp["count"], int) and sp["count"] >= 1
                assert len(sp["positions"]) == sp["count"], f"{t['id']} {eid} positions 数量与 count 不一致"
                assert "isElite" in sp and isinstance(sp["isElite"], bool)
                per_enemy_counts[eid] += sp["count"]
                sum_count += sp["count"]
                calc_xp += (25 if sp["isElite"] else enemy_xp[eid]) * sp["count"]
                calc_cost += enemy_cost[eid] * sp["count"]
                for pos in sp["positions"]:
                    assert isinstance(pos, list) and len(pos) == 2
                    c, r = pos
                    assert isinstance(c, int) and isinstance(r, int) and 0 <= c < 20 and 0 <= r < 10
                    assert (c, r) in x_set, f"{t['id']} 波 {w['waveIndex']} 刷点 {pos} 不是模板敌人位 X（grid={t['grid'][r][c]}）"
                    wave_positions.append((c, r))
            assert sum_count == w["totalEnemies"], f"{t['id']} 波 totalEnemies 求和不等"
            assert w["totalEnemies"] == len(wave_positions)
            assert len(wave_positions) == len(set(wave_positions)), f"{t['id']} 同一波内刷点坐标重复"
            assert w["totalEnemies"] <= t["enemySlotCount"], f"{t['id']} 本波敌数 {w['totalEnemies']} > 模板敌人位数 {t['enemySlotCount']}"
            assert w["totalEnemies"] <= tuning["eliteVariant"]["maxAliveEnemies"]
            assert calc_xp == w["waveXp"], f"{t['id']} waveXp {w['waveXp']} 与 tuning 经验求和 {calc_xp} 不符"
            if w["waveCost"] is not None:
                assert abs(round(calc_cost, 2) - w["waveCost"]) < 1e-6, f"{t['id']} waveCost 与 tuning 成本不符"
            if rt == "normal":
                assert all(cnt <= 3 for cnt in per_enemy_counts.values()), f"{t['id']} 单波同种超过 3 只"
            total_waves_checked += 1
            total_spawn_entries_checked += len(w["spawns"])
            total_room_xp += w["waveXp"]
        if rt == "normal":
            assert total_room_xp >= tuning["runStructure"]["normalRoomMinXpGuarantee"], f"{t['id']} 房间总经验不足保底 30"
        if rt == "boss":
            bc, br = t["bossSpawnTile"]
            assert t["grid"][br][bc] == ".", f"{t['id']} Boss 出生格不是普通地板 '.'"

    print(f"[4] 敌人波次通过：共核对 {total_waves_checked} 波、{total_spawn_entries_checked} 组刷怪条目；"
          f"enemyId 全部在 tuning.enemies 且为 F1 解锁；每波 positions 全部精确落在模板 X 敌人位、波内不重复、"
          f"数量与 count 之和相等且不超过 X 位数；普通房同种单波<=3、总经验>=30 XP")

    # 精英房特殊校验：1 精英 + 4 小怪 = 5
    elite_tids = plan["elite"]["templateIds"]
    for tid in elite_tids:
        w = tpl_by_id[tid]["waves"][0]
        elite_cnt = sum(sp["count"] for sp in w["spawns"] if sp["isElite"])
        mob_cnt = sum(sp["count"] for sp in w["spawns"] if not sp["isElite"])
        assert elite_cnt == 1 and mob_cnt == 4 and w["totalEnemies"] == 5, f"{tid} 精英房配置非 1 精英+4 小怪"

    # 6. 精英变体参数与 tuning 完全一致
    ev_t = tuning["eliteVariant"]
    ev_c = data["eliteVariant"]
    for k, v in ev_t.items():
        assert k in ev_c and ev_c[k] == v, f"eliteVariant.{k} 与 tuning 不一致：{ev_c.get(k)} vs {v}"
    print(f"[5] 精英变体参数通过：hpMult={ev_c['hpMult']} damageMult={ev_c['damageMult']} radiusMult={ev_c['radiusMult']} "
          f"speedMult={ev_c['speedMult']} xp={ev_c['xp']} bonusGold={ev_c['bonusGold']} guaranteedHealOrb={ev_c['guaranteedHealOrb']}，与 tuning 完全一致")

    # 7. 祝福 21 张逐张校验
    t_bless = tuning["blessings"]
    c_bless = data["blessings"]
    assert len(c_bless) == 21
    assert [b["id"] for b in c_bless] == [b["id"] for b in t_bless], "祝福 ID 列表与 tuning.blessings 顺序/内容不一致"
    rarity_counter = Counter()
    for cb, tb in zip(c_bless, t_bless):
        bid = cb["id"]
        assert cb["tags"] == tb["tags"], f"{bid} tags 不一致"
        assert cb["exclusiveGroup"] == tb["exclusiveGroup"], f"{bid} exclusiveGroup 不一致"
        assert cb["maxStar"] == tb["maxStar"], f"{bid} maxStar 不一致"
        assert cb["baseWeight"] == tb["baseWeight"] and cb["reqWeaponType"] == tb["reqWeaponType"]
        assert cb["pool"] == tb["pool"] and cb["rarity"] == tb["pool"] and cb["rarity"] in ("common", "rare", "fallback")
        assert isinstance(cb["rarityLabel"], str) and len(cb["rarityLabel"]) > 0
        rarity_counter[cb["rarity"]] += 1
        assert isinstance(cb["effects"], list) and len(cb["effects"]) >= 1, f"{bid} effects 为空"
        for eff in cb["effects"]:
            assert isinstance(eff["timing"], str) and len(eff["timing"]) > 0
            op = eff["op"]
            assert op in OP_REQUIRED_KEYS, f"{bid} 未知效果 op={op}"
            for key in OP_REQUIRED_KEYS[op]:
                assert key in eff, f"{bid} op={op} 缺少必填参数 {key}"
        for arr_key in ("damageRatioByStar", "baseDamageByStar", "bonusByStar"):
            for eff in cb["effects"]:
                if arr_key in eff:
                    assert len(eff[arr_key]) == cb["maxStar"], f"{bid} {arr_key} 长度不等于 maxStar"
    assert rarity_counter == Counter({"common": 12, "rare": 8, "fallback": 1})
    assert sum(1 for b in c_bless if b["exclusiveGroup"] == "element_core") == 2
    print(f"[6] 祝福效果通过：21 张 ID 与 tuning.blessings 完全一致（common={rarity_counter['common']}, "
          f"rare={rarity_counter['rare']}, fallback={rarity_counter['fallback']}）；每张均有非空可执行 effects 指令"
          f"（全部 op 必填参数齐全）及合法标签/互斥组/稀有度")

    # 8. F1 层主 Boss 招式循环参数
    boss = data["bossF1"]
    assert boss["id"] == "abyss_warden" and boss["id"] in boss_ids
    tb = next(b for b in tuning["bosses"] if b["id"] == "abyss_warden")
    assert boss["hp"] == tb["hp"] == 1350 and boss["speedPx"] == tb["speedPx"]
    assert len(boss["phase1Loop"]) == 4 and len(boss["phase2Loop"]) == 4
    assert [s["op"] for s in boss["phase1Loop"]] == [s["op"] for s in boss["phase2Loop"]] == ["fan", "charge", "ring", "summon"]
    # 与 tuning phase1 精确一致、phase2 覆盖规则一致
    for i, step in enumerate(tb["loopPhase1"]):
        p1 = dict(step)
        p2 = boss["phase2Loop"][i]
        assert boss["phase1Loop"][i] == p1
        exp_p2 = dict(p1)
        if p1["op"] == "fan":
            exp_p2["count"] = tb["phase2Overrides"]["fanCount"]
        exp_p2["restSec"] = tb["phase2Overrides"]["restSec"]
        assert p2 == exp_p2, f"Boss phase2Loop 第 {i} 项未按 tuning 覆盖规则展开"
    for phase_loop in (boss["phase1Loop"], boss["phase2Loop"]):
        for s in phase_loop:
            assert s["restSec"] > 0
            if s["op"] != "summon":
                assert s["damage"] > 0
            if s["op"] == "summon":
                assert s["enemyId"] in enemy_ids and s["enemyId"] in f1_enemy_ids
                assert s["count"] <= s["maxAliveSummons"]
    assert boss["summonEnemyId"] == "bat" and boss["summonEnemyId"] in f1_enemy_ids
    for tid in plan["boss"]["templateIds"]:
        tpl = tpl_by_id[tid]
        assert "abyss_warden" in tpl["compatibleBossIds"] and tpl["bossSpawnTile"] == boss["spawnTile"]
        assert tpl["waves"][0]["spawns"][0]["enemyId"] == "bat"
    print(f"[7] F1 Boss 招式循环通过：{boss['name']} HP={boss['hp']}，一/二阶段各 4 招（fan→charge→ring→summon）"
          f"与 tuning 展开值逐字段一致；召唤物 bat 属于 tuning.enemies")

    # 9. 范围锁定与只读完整性复核
    sl = data["scopeLock"]
    assert sl == {"console": False, "multiplayerOrOnline": False, "monetizationOrIapOrAds": False, "accountLoginOrCloudSave": False}
    assert_frozen_intact()
    print("[8] 范围与只读完整性通过：主机/联机/付费/账号开关全为 false；core-loop-and-numbers.md 与 tuning-v0.1.json "
          "哈希与任务开始前基线完全一致（未改动已有文件）")
    # 以下为本卡门禁：只有走到这里（以上全部断言都通过）才会打印 PASS
    for gate in ("JSON", "GRID", "TEMPLATES", "WAVES", "ELITE", "BLESSINGS", "BOSS", "READONLY"):
        print(f"CONTENT_F1_{gate}=PASS")
    print("ALL CHECKS PASSED: content-f1.json 与 content-f1.md 校验全部通过，退出码 0")


def main():
    try:
        run_checks()
        return 0
    except Exception as exc:
        print(f"CHECK FAILED: {type(exc).__name__}: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
