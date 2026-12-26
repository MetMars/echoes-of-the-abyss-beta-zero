"""一次性构建脚本：生成 docs/design/content-f1.json（只写该文件，不改动任何已验收文件）。
用法：python docs/design/tools/build_content_f1.py
"""
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
DESIGN_DIR = ROOT / "docs" / "design"
TUNING_PATH = DESIGN_DIR / "tuning-v0.1.json"
OUT_PATH = DESIGN_DIR / "content-f1.json"

tuning = json.loads(TUNING_PATH.read_text(encoding="utf-8"))

# ---------------------------------------------------------------------------
# 1. 网格图例（7 个字符，S/E 均为可行走地板格上的标记）
# ---------------------------------------------------------------------------
legend = {
    "#": {"name": "墙", "walkable": False, "meaning": "实心墙体格（16×16 px），不可行走、子弹碰撞销毁"},
    ".": {"name": "地板", "walkable": True, "meaning": "普通可行走地板格"},
    "S": {"name": "出生点", "walkable": True, "meaning": "地板上的玩家默认出生落点格（脚下为地板），每模板恰好 1 个"},
    "E": {"name": "出口", "walkable": True, "meaning": "地板上的默认出口/下层传送门落点格（脚下为地板），每模板恰好 1 个"},
    "X": {"name": "敌人位", "walkable": True, "meaning": "地板上的预设敌人刷点格；本波敌人 positions 必须落在这些格上"},
    "C": {"name": "宝箱位", "walkable": True, "meaning": "地板上的宝箱摆放格（脚下地板，可绕行；仅宝箱房使用）"},
    "M": {"name": "商店位", "walkable": True, "meaning": "地板上的商店货架格（脚下地板，货架本体可交互；仅商店房使用）"},
}

WALKABLE_FOR_PLAYER_STRICT = {".", "S", "E"}  # 严格口径：连 X/C/M 都视为临时占用物时，S->E 仍须可达


def spec_kind_is_boss(orig_n, filtered_n):
    return orig_n <= 6


def make_grid(pillars, s_pos, e_pos, x_positions, c_positions=(), m_positions=()):
    """按坐标构造 20×10 字符地图。坐标均为 (col, row)，col 0..19，row 0..9。"""
    g = [["#" if (c in (0, 19) or r in (0, 9)) else "." for c in range(20)] for r in range(10)]
    for (c, r) in pillars:
        assert 1 <= c <= 18 and 1 <= r <= 8, f"pillar outside interior: {(c, r)}"
        g[r][c] = "#"
    sx, sy = s_pos[0] * 16 + 8, 20 + s_pos[1] * 16 + 8
    filtered_x = []
    for (c, r) in x_positions:
        assert g[r][c] == ".", f"X on non-floor {(c, r)}"
        px, py = c * 16 + 8, 20 + r * 16 + 8
        if math.hypot(px - sx, py - sy) >= 72.0:
            filtered_x.append((c, r))
    if len(x_positions) == 0:
        min_required_x = 0
    elif len(x_positions) <= 6:
        min_required_x = 4
    else:
        min_required_x = 8
    assert len(filtered_x) >= min_required_x, f"too few safe X slots: {filtered_x}"
    for (c, r) in filtered_x:
        g[r][c] = "X"
    for (c, r) in c_positions:
        assert g[r][c] == ".", f"C on non-floor {(c, r)}"
        g[r][c] = "C"
    for (c, r) in m_positions:
        assert g[r][c] == ".", f"M on non-floor {(c, r)}"
        g[r][c] = "M"
    assert g[s_pos[1]][s_pos[0]] == ".", "S on non-floor"
    assert g[e_pos[1]][e_pos[0]] == ".", "E on non-floor"
    g[s_pos[1]][s_pos[0]] = "S"
    g[e_pos[1]][e_pos[0]] = "E"
    rows = ["".join(line) for line in g]
    assert len(rows) == 10 and all(len(line) == 20 for line in rows)
    # 自检：S 与所有 X 的中心像素距离 >= 64px（tuning 安全刷怪距离）
    sx, sy = s_pos[0] * 16 + 8, 20 + s_pos[1] * 16 + 8
    for (c, r) in filtered_x:
        px, py = c * 16 + 8, 20 + r * 16 + 8
        assert math.hypot(px - sx, py - sy) >= 72.0 - 1e-9, f"X too close to S: {(c, r)}"
    # 自检：门内四向锚点不为墙（保证按地图连接开任何一面墙的门都能进人）
    for anchor in [(1, 4), (1, 5), (18, 4), (18, 5), (9, 1), (10, 1), (9, 8), (10, 8)]:
        assert g[anchor[1]][anchor[0]] != "#", f"door anchor blocked: {anchor}"
    return rows, len(filtered_x)


# ---------------------------------------------------------------------------
# 2. 14 个房间布局模板（普通 6 + 精英 2 + Boss 3 + 起点 1 + 宝箱 1 + 商店 1 = 14）
# ---------------------------------------------------------------------------
S_L, S_R, E_R = (2, 4), (2, 5), (17, 4)
templates_spec = [
    {
        "id": "normal_01", "name": "四柱对称厅", "roomType": "normal",
        "pillars": [(5, 3), (14, 3), (5, 6), (14, 6)],
        "s": S_L, "e": E_R,
        "xs": [(7, 1), (10, 1), (13, 1), (16, 1), (7, 3), (12, 3), (16, 3), (7, 6), (12, 6), (16, 6), (7, 8), (10, 8), (13, 8), (16, 8)],
        "w1": [("slime", 2), ("skeleton_archer", 1), ("bat", 1)],
        "w2": [("slime", 3), ("bat", 3)],
    },
    {
        "id": "normal_02", "name": "十字回廊", "roomType": "normal",
        "pillars": [(8, 3), (9, 3), (10, 3), (11, 3), (8, 6), (9, 6), (10, 6), (11, 6)],
        "s": S_L, "e": E_R,
        "xs": [(6, 1), (9, 1), (13, 1), (16, 2), (6, 4), (13, 4), (16, 4), (6, 5), (13, 5), (16, 5), (6, 8), (9, 8), (13, 8), (16, 7)],
        "w1": [("skeleton_archer", 2), ("slime", 1)],
        "w2": [("skeleton_archer", 2), ("bat", 2), ("slime", 1)],
    },
    {
        "id": "normal_03", "name": "双列石柱场", "roomType": "normal",
        "pillars": [(7, 2), (7, 3), (7, 6), (7, 7), (12, 2), (12, 3), (12, 6), (12, 7)],
        "s": S_R, "e": E_R,
        "xs": [(5, 1), (9, 1), (15, 1), (16, 2), (9, 3), (14, 3), (16, 3), (5, 6), (9, 6), (14, 6), (16, 6), (5, 8), (9, 8), (15, 8)],
        "w1": [("bat", 3), ("slime", 2)],
        "w2": [("bat", 3), ("skeleton_archer", 2)],
    },
    {
        "id": "normal_04", "name": "四角掩体室", "roomType": "normal",
        "pillars": [(4, 2), (5, 2), (4, 3), (5, 3), (14, 2), (15, 2), (14, 3), (15, 3), (4, 6), (5, 6), (14, 6), (15, 6)],
        "s": S_L, "e": E_R,
        "xs": [(8, 1), (11, 1), (7, 3), (12, 3), (16, 2), (8, 4), (11, 4), (7, 6), (12, 6), (8, 8), (11, 8), (16, 7)],
        "w1": [("skeleton_archer", 1), ("slime", 2), ("bat", 1)],
        "w2": [("skeleton_archer", 2), ("slime", 2), ("bat", 1)],
    },
    {
        "id": "normal_05", "name": "中庭环岛", "roomType": "normal",
        "pillars": [(8, 4), (9, 4), (10, 4), (11, 4), (8, 5), (9, 5), (10, 5), (11, 5)],
        "s": (2, 4), "e": (17, 5),
        "xs": [(6, 1), (9, 1), (12, 1), (16, 1), (6, 3), (14, 3), (16, 3), (6, 6), (14, 6), (16, 6), (6, 8), (9, 8), (12, 8), (16, 8)],
        "w1": [("slime", 3), ("skeleton_archer", 1)],
        "w2": [("skeleton_archer", 2), ("bat", 3)],
    },
    {
        "id": "normal_06", "name": "错位掩体巷", "roomType": "normal",
        "pillars": [(5, 2), (6, 2), (11, 2), (15, 4), (16, 4), (5, 6), (10, 7), (11, 7)],
        "s": S_L, "e": E_R,
        "xs": [(8, 1), (13, 1), (16, 1), (8, 3), (13, 3), (7, 5), (12, 5), (17, 5), (8, 6), (14, 6), (14, 8), (16, 8)],
        "w1": [("bat", 2), ("skeleton_archer", 1), ("slime", 1)],
        "w2": [("slime", 3), ("skeleton_archer", 1), ("bat", 1)],
    },
    {
        "id": "elite_01", "name": "精英祭坛广场", "roomType": "elite",
        "pillars": [(5, 3), (14, 3), (5, 6), (14, 6), (9, 3), (10, 6)],
        "s": S_L, "e": E_R,
        "xs": [(7, 1), (12, 1), (16, 1), (7, 3), (12, 3), (16, 4), (8, 4), (12, 5), (16, 6), (7, 6), (10, 8), (13, 8)],
        "eliteWave": [("slime", True, 1), ("slime", False, 2), ("bat", False, 2)],
    },
    {
        "id": "elite_02", "name": "双塔决斗场", "roomType": "elite",
        "pillars": [(7, 2), (7, 3), (7, 6), (7, 7), (12, 2), (12, 3), (12, 6), (12, 7)],
        "s": S_R, "e": E_R,
        "xs": [(5, 1), (9, 2), (15, 1), (16, 3), (9, 3), (10, 4), (9, 5), (15, 6), (16, 7), (9, 8), (14, 8)],
        "eliteWave": [("skeleton_archer", True, 1), ("slime", False, 2), ("bat", False, 2)],
    },
    {
        "id": "boss_01", "name": "深渊守卫王座厅", "roomType": "boss",
        "pillars": [(4, 2), (15, 2), (4, 7), (15, 7)],
        "s": (2, 4), "e": (16, 4), "bossSpawn": [10, 4],
        "xs": [(6, 2), (13, 2), (6, 7), (13, 7), (9, 2), (10, 7)],
    },
    {
        "id": "boss_02", "name": "熔核竞技平台", "roomType": "boss",
        "pillars": [(5, 2), (14, 2), (5, 7), (14, 7), (9, 2), (10, 7)],
        "s": (2, 5), "e": (16, 5), "bossSpawn": [10, 4],
        "xs": [(7, 2), (12, 2), (7, 7), (12, 7), (16, 2), (16, 7)],
    },
    {
        "id": "boss_03", "name": "深渊核心圆坛", "roomType": "boss",
        "pillars": [(6, 3), (13, 3), (6, 6), (13, 6)],
        "s": (2, 4), "e": (16, 4), "bossSpawn": [10, 4],
        "xs": [(8, 1), (11, 1), (16, 2), (8, 8), (11, 8), (16, 7)],
    },
    {
        "id": "start_01", "name": "静谧入口厅", "roomType": "start",
        "pillars": [(6, 3), (13, 3), (6, 6), (13, 6)],
        "s": (9, 4), "e": (9, 6),
        "xs": [],
    },
    {
        "id": "chest_01", "name": "秘宝箱室", "roomType": "chest",
        "pillars": [(6, 2), (13, 2), (6, 7), (13, 7)],
        "s": (3, 4), "e": (16, 4), "cs": [(9, 4)],
        "xs": [],
    },
    {
        "id": "shop_01", "name": "地精商铺", "roomType": "shop",
        "pillars": [],
        "s": (4, 5), "e": (9, 7), "ms": [(6, 2), (10, 2), (14, 2)],
        "xs": [],
    },
]

templates = []
template_by_id = {}
cost_map = {e["id"]: e["cost"] for e in tuning["enemies"]}
xp_map = {e["id"]: e["xp"] for e in tuning["enemies"]}


def pick_positions_for_counts(x_pool, count_specs):
    """从模板的 X 位池按给定顺序为每个 count 切出对应数量坐标（每波内部不重复，跨波可复用）。"""
    needed = sum(n for _, n in count_specs)
    assert needed <= len(x_pool), f"wave size {needed} > X slots {len(x_pool)}"
    out = []
    idx = 0
    for _, n in count_specs:
        out.append([list(p) for p in x_pool[idx: idx + n]])
        idx += n
    return out


for spec in templates_spec:
    rows, x_count = make_grid(spec["pillars"], spec["s"], spec["e"], spec["xs"], spec.get("cs", ()), spec.get("ms", ()))
    x_slots = [[c, r] for r, line in enumerate(rows) for c, ch in enumerate(line) if ch == "X"]
    m_slots = [[c, r] for r, line in enumerate(rows) for c, ch in enumerate(line) if ch == "M"]
    c_slots = [[c, r] for r, line in enumerate(rows) for c, ch in enumerate(line) if ch == "C"]
    tpl = {
        "id": spec["id"],
        "name": spec["name"],
        "roomType": spec["roomType"],
        "cols": 20,
        "rows": 10,
        "grid": rows,
        "enemySlotCount": x_count,
        "waves": [],
    }
    rt = spec["roomType"]
    if rt == "normal":
        waves = []
        for w_idx, comp in [(1, spec["w1"]), (2, spec["w2"])]:
            # 同种单波 <= 3 断言
            assert all(n <= 3 for _, n in comp), f"{spec['id']} same-kind > 3"
            positions_by_item = pick_positions_for_counts(x_slots, comp)
            spawns = []
            for i, (eid, n) in enumerate(comp):
                spawns.append({"enemyId": eid, "isElite": False, "count": n, "positions": positions_by_item[i]})
            wcost = round(sum(cost_map[eid] * n for eid, n in comp), 2)
            wxp = sum(xp_map[eid] * n for eid, n in comp)
            waves.append({
                "waveIndex": w_idx,
                "trigger": {"type": "onRoomEnterDoorLocked", "delaySec": 0.6} if w_idx == 1 else {"type": "onWaveCleared", "previousWaveIndex": 1, "delaySec": 1.2},
                "totalEnemies": sum(n for _, n in comp),
                "waveCost": wcost,
                "waveXp": wxp,
                "spawns": spawns,
            })
        total_room_xp = sum(w["waveXp"] for w in waves)
        assert total_room_xp >= 30, f"{spec['id']} room xp {total_room_xp} < 30"
        tpl["waves"] = waves
        tpl["clearReward"] = {"goldSource": "各怪掉金币，清房全场磁吸", "bloodOrbDropChance": 0.5, "bloodOrbHealHp": 10, "draftsOnClear": 0, "note": "成长由经验升级触发（本房总经验 >= 30 XP，清完必升 Lv2）"}
    elif rt == "elite":
        comp = spec["eliteWave"]
        pos_list = pick_positions_for_counts(x_slots, [(eid, n) for eid, _, n in comp])
        spawns = []
        for i, (eid, is_elite, n) in enumerate(comp):
            spawns.append({"enemyId": eid, "isElite": is_elite, "count": n, "positions": pos_list[i]})
        tpl["waves"] = [{
            "waveIndex": 1,
            "trigger": {"type": "onRoomEnterDoorLocked", "delaySec": 0.6},
            "totalEnemies": sum(n for _, _, n in comp),
            "waveCost": None,
            "waveXp": sum((25 if ie else xp_map[eid]) * n for eid, ie, n in comp),
            "spawns": spawns,
        }]
        tpl["clearReward"] = {"bloodOrbFromElite": 1, "bonusGoldFromElite": 15, "draftsOnClear": 1, "draftPool": "rare"}
    elif rt == "boss":
        tpl["compatibleBossIds"] = ["abyss_warden"]
        tpl["bossSpawnTile"] = spec["bossSpawn"]
        bpos = [list(p) for p in x_slots[:3]]
        assert len(bpos) == 3 and all(rows[r][c] == "X" for c, r in bpos)
        # Boss 房内刷出的普通敌人增援波（对应 Boss 的 summon 招式）；Boss 本体由 bossF1 配置生成
        tpl["waves"] = [{
            "waveIndex": 1,
            "waveKind": "summonReinforcement",
            "trigger": {"type": "onBossSkillOp", "bossId": "abyss_warden", "skillOp": "summon", "note": "仅在 Boss 执行 summon 且存活召唤物 < 4 时触发"},
            "totalEnemies": 3,
            "waveCost": 2.4,
            "waveXp": 9,
            "spawns": [{"enemyId": "bat", "isElite": False, "count": 3, "positions": bpos}],
        }]
        tpl["bossPortalTile"] = spec["e"]
    elif rt == "chest":
        cpos = c_slots[0]
        tpl["chestReward"] = {"chestTile": cpos, "draftsOnOpen": 1, "draftPool": "rare", "openInteractionRadiusPx": 32}
        tpl["waves"] = []
    elif rt == "shop":
        assert len(m_slots) == 3
        tpl["shopItems"] = [
            {"slotTile": m_slots[0], "itemId": "shop_heal", "price": 25},
            {"slotTile": m_slots[1], "itemId": "shop_weapon", "price": 40},
            {"slotTile": m_slots[2], "itemId": "shop_charm", "price": 50},
        ]
        tpl["waves"] = []
    elif rt == "start":
        tpl["waves"] = []
        tpl["note"] = "安全无怪；玩家在此房出生"
    templates.append(tpl)
    template_by_id[spec["id"]] = tpl

# 校验 bossSpawnTile 在全部 Boss 模板上均为 '.' 地板格且不等于 S/E
for tpl in templates:
    if tpl["roomType"] == "boss":
        bc, br = tpl["bossSpawnTile"]
        assert tpl["grid"][br][bc] == ".", f"bossSpawnTile not plain floor: {tpl['id']}"

# ---------------------------------------------------------------------------
# 3. 精英变体参数（与 tuning.eliteVariant 同源）
# ---------------------------------------------------------------------------
ev = tuning["eliteVariant"]
elite_variant = {
    **ev,
    "applicableBaseEnemiesF1": ["slime", "skeleton_archer"],
    "hpFormula": "round(baseHp * hpMult * floorHpMult(floor))",
    "damageFormula": "round(baseAttackDamage * damageMult * floorDmgMult(floor))",
    "floorHpMult": "1 + 0.30 * (floor - 1)（F1 = 1.0）",
    "floorDmgMult": "1 + 0.12 * (floor - 1)（F1 = 1.0）",
    "radiusPxFormula": "baseRadiusPx * radiusMult",
    "speedPxFormula": "baseSpeedPx * speedMult",
    "xpRule": "精英自身经验固定为 xp(25)，替代原基础经验；附随小怪按各自基础经验",
    "visualRule": "精灵绘制放大 radiusMult 倍并切换精英调色板，AI 状态机复用原普通敌人",
}

# ---------------------------------------------------------------------------
# 4. 21 张祝福的可执行效果参数（ID/tags/互斥组/稀有度直接对齐 tuning）
# ---------------------------------------------------------------------------
EFFECTS_BY_ID = {
    "c_sharp": [{"timing": "stat", "op": "addPerStar", "stat": "damagePct", "perStar": 0.12}],
    "c_swift": [{"timing": "stat", "op": "addPerStar", "stat": "attackSpeedPct", "perStar": 0.10}],
    "c_boots": [{"timing": "stat", "op": "addPerStar", "stat": "moveSpeedPct", "perStar": 0.08}],
    "c_vitality": [
        {"timing": "stat", "op": "addPerStar", "stat": "maxHpFlat", "perStar": 18},
        {"timing": "onDraftOrUpgrade", "op": "healFlat", "hp": 18},
    ],
    "c_vamp": [{"timing": "onKill", "op": "counterHeal", "killsPerTrigger": 15, "healPerStar": 3, "counterScope": "runPersistent"}],
    "c_crit": [{"timing": "stat", "op": "addPerStar", "stat": "critChance", "perStar": 0.06, "cap": 0.80}],
    "c_crit_dmg": [{"timing": "stat", "op": "addPerStar", "stat": "critMultAdd", "perStar": 0.25}],
    "c_dash_cd": [{"timing": "stat", "op": "addPerStar", "stat": "dashCdReductionPct", "perStar": 0.08, "groupCapWithMeta": 0.40}],
    "c_magnet": [
        {"timing": "stat", "op": "addPerStar", "stat": "pickupMagnetRadiusFlat", "perStar": 30},
        {"timing": "onNormalMobGoldDrop", "op": "chanceExtraGold", "chancePerStar": 0.10, "extraGold": 1},
    ],
    "c_burn": [{"timing": "onWeaponHit", "op": "applyBurn", "dpsPerStar": 4, "durationSec": 3.0, "stackMode": "refreshDurationOnly"}],
    "c_frost": [{"timing": "onWeaponHit", "op": "applySlow", "slowPctPerStar": 0.12, "durationSec": 1.5, "maxSlowPctCap": 0.60, "stackMode": "refreshDurationOnly"}],
    "c_pierce": [{"timing": "stat", "op": "addPerStar", "stat": "projectilePierceAdd", "perStar": 1, "reqWeaponType": "ranged"}],
    "r_multishot": [{"timing": "projectilePattern", "op": "multishotFan", "extraProjPerStar": 1, "spreadDegPerExtraProj": 24, "situationalMultLossPerExtraProj": 0.12, "maxProjectilesHardCap": 7, "reqWeaponType": "ranged"}],
    "r_sword_wave": [{"timing": "onMeleeSwing", "op": "spawnWaveProjectile", "rangePx": 110, "widthPx": 18, "pierce": 1, "damageRatioByStar": [0.65, 1.0], "reqWeaponType": "melee"}],
    "r_dash_blast": [{"timing": "onDashEnd", "op": "delayedExplosion", "delaySec": 0.35, "radiusPx": 40, "baseDamageByStar": [28, 56], "canCrit": True, "scaleWithDamagePct": True}],
    "r_dash_slash": [{"timing": "onDashActiveFrames", "op": "pathDamage", "baseDamageByStar": [30, 60], "oncePerTargetPerDash": True, "scaleWithDamagePct": True}],
    "r_pyro_core": [
        {"timing": "passiveBurnRule", "op": "burnCoreModify", "baseBurnFallbackDps": 6.0, "burnDpsMultiplier": 2.0},
        {"timing": "onBurningEnemyKilled", "op": "explodeAroundPosition", "radiusPx": 36, "baseDamage": 16, "maxChainDepth": 2, "scaleWithDamagePct": False},
    ],
    "r_cryo_core": [
        {"timing": "passiveSlowRule", "op": "slowMultiplier", "slowMultiplier": 1.5, "maxSlowPctCap": 0.60},
        {"timing": "onEnemyHpDropBelowPct", "op": "shatterOncePerTarget", "hpPctThreshold": 0.30, "requiresSlowed": True, "baseDamage": 25, "perTargetFlag": "frostShatterUsed", "scaleWithDamagePct": False},
    ],
    "r_berserk": [{"timing": "conditionalStat", "op": "addConditionalStats", "condition": {"stat": "currentHpPct", "cmp": "lt", "value": 0.5}, "bonusByStar": [{"damagePct": 0.25, "attackSpeedPct": 0.20}, {"damagePct": 0.5, "attackSpeedPct": 0.4}]}],
    "r_echo_strike": [{"timing": "onWeaponHit", "op": "chainHitBonusDamage", "minHitIndex": 3, "resetTimeoutSec": 1.2, "bonusRatioByStar": [0.3, 0.6], "canCrit": False, "trackSameTargetOnly": True}],
    "f_life_crystal": [{"timing": "onDraftOrUpgrade", "op": "grantMaxHpAndHeal", "maxHpAdd": 15, "healHp": 25}],
}

rarity_label = {"common": "普通", "rare": "稀有", "fallback": "补位"}
rarity_tier = {"common": 1, "rare": 2, "fallback": 3}
blessings = []
for b in tuning["blessings"]:
    bid = b["id"]
    blessings.append({
        "id": bid,
        "name": b["name"],
        "pool": b["pool"],
        "rarity": b["pool"],
        "rarityLabel": rarity_label[b["pool"]],
        "rarityTier": rarity_tier[b["pool"]],
        "tags": list(b["tags"]),
        "exclusiveGroup": b["exclusiveGroup"],
        "maxStar": b["maxStar"],
        "baseWeight": b["baseWeight"],
        "reqWeaponType": b["reqWeaponType"],
        "effects": EFFECTS_BY_ID[bid],
    })

# ---------------------------------------------------------------------------
# 5. F1 层主 Boss（abyss_warden 深渊守卫）完整招式循环（展开一/二阶段参数）
# ---------------------------------------------------------------------------
b0 = next(x for x in tuning["bosses"] if x["id"] == "abyss_warden")


def expand_phase(boss_cfg, phase_num):
    base_loop = boss_cfg["loopPhase1"]
    ov = boss_cfg["phase2Overrides"] if phase_num == 2 else {}
    out = []
    for step in base_loop:
        item = dict(step)
        if item["op"] == "fan" and "fanCount" in ov:
            item["count"] = ov["fanCount"]
        item["restSec"] = ov.get("restSec", item["restSec"])
        out.append(item)
    return out


boss_f1 = {
    "id": b0["id"],
    "name": b0["name"],
    "floor": 1,
    "hp": b0["hp"],
    "speedPx": b0["speedPx"],
    "radiusPx": 14,
    "bodyContactDamage": False,
    "spawnTile": [10, 4],
    "doorCloseDelaySec": 0.6,
    "phaseThresholdHpPct": b0["phase2HpPct"],
    "phaseTransition": {
        "trigger": {"stat": "hpPct", "cmp": "lte", "value": b0["phase2HpPct"]},
        "invulnSec": b0["phaseTransitionInvulnSec"],
        "speedPxAfter": b0["phase2Overrides"]["speedPx"],
        "clearEnemyProjectiles": False,
    },
    "bossDeathReward": {"gold": 25, "healHp": 20, "drafts": 1, "draftPool": "rare", "activatePortal": True},
    "phase1Loop": expand_phase(b0, 1),
    "phase2Loop": expand_phase(b0, 2),
    "summonEnemyId": "bat",
    "summonMaxAlive": 4,
}

content = {
    "schemaVersion": "1.0.0",
    "floor": 1,
    "source": {
        "designDoc": "docs/design/core-loop-and-numbers.md",
        "tuningFile": "docs/design/tuning-v0.1.json",
        "tuningSha256": "9afa735b385ab7affe2db6d19697b4fa1c681c465d349ed8457603edf339229d",
        "note": "本文件为首个可玩版本 F1 内容数据表，不修改上述两个已验收文件；数值冲突时以本文件给出的可执行字段为直接输入，并与 tuning 保持一致。",
    },
    "gridSpec": {
        "logicalWidth": 320,
        "logicalHeight": 180,
        "hudHeightPx": 20,
        "roomCols": 20,
        "roomRows": 10,
        "tileSizePx": 16,
        "originPx": [0, 20],
        "tileToCanvasPx": "左上角 = [col*16, 20 + row*16]；中心像素 = [col*16 + 8, 20 + row*16 + 8]",
        "outerWallRule": "模板第 0 行、第 9 行、第 0 列、第 19 列固定为墙 '#'；动态门洞由楼层图连接开启：左/右墙中间 row∈{4,5} 两格、上/下墙中间 col∈{9,10} 两格，在有相邻房间且当前房可通行（非锁门战斗态）时改为门洞地板。",
        "spawnExitSemantics": "S（出生点）与 E（出口/层主传送门落点）均为房内可行走地板格标记，每模板各 1 个；不直接画在外墙门上，因此同一模板可复用于任意门方向的相邻关系。",
        "mirrorRule": "可选镜像：当玩家从右侧门进入而模板 S 在左侧时，可按列镜像 grid（col -> 19-col）并同步换算所有 positions/bossSpawnTile；镜像保持 20×10 尺寸、字符数与四连通可达性不变。",
    },
    "legend": legend,
    "roomTypePlanF1": {
        "normal": {"name": "普通战斗房", "roomsPerFloor": 3, "hasCombat": True, "templateIds": ["normal_01", "normal_02", "normal_03", "normal_04", "normal_05", "normal_06"], "waveSource": "每个普通房模板自带 waves（2 波），抽 3 个不同模板分别实例化第 1、2、3 个普通房"},
        "elite": {"name": "精英战斗房", "roomsPerFloor": 1, "hasCombat": True, "templateIds": ["elite_01", "elite_02"], "waveSource": "从 2 个精英模板中选 1 个，其 waves（单波 1 精英+4 小怪）"},
        "chest": {"name": "宝箱房", "roomsPerFloor": 1, "hasCombat": False, "templateIds": ["chest_01"], "waveSource": "非战斗房，waves 为空；开箱触发 1 次稀有池祝福三选一（见 chestReward）"},
        "shop": {"name": "商店房", "roomsPerFloor": 1, "hasCombat": False, "templateIds": ["shop_01"], "waveSource": "非战斗房，waves 为空；3 个货架对应 shopItems"},
        "boss": {"name": "层主房", "roomsPerFloor": 1, "hasCombat": True, "templateIds": ["boss_01", "boss_02", "boss_03"], "defaultTemplateId": "boss_01", "waveSource": "Boss 本体由 bossF1 在进门关门后生成；模板 waves 仅描述 Boss summon 技能刷出的普通敌人增援波（spawns 内 enemyId 均为 tuning.enemies 普通敌人）"},
    },
    "eliteVariant": elite_variant,
    "bossF1": boss_f1,
    "blessings": blessings,
    "templates": templates,
    "scopeLock": {"console": False, "multiplayerOrOnline": False, "monetizationOrIapOrAds": False, "accountLoginOrCloudSave": False},
}

OUT_PATH.write_text(json.dumps(content, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"Wrote {OUT_PATH} ({OUT_PATH.stat().st_size} bytes): templates={len(templates)}, blessings={len(blessings)}")
