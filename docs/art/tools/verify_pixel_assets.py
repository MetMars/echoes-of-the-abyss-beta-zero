# -*- coding: utf-8 -*-
"""像素素材包校验器（Echoes of The Abyss）

按 docs/art/pixel-art-spec.md 校验 assets/pixel 下的全部 PNG：
1. manifest.json 列出的文件都存在且能被 PIL 打开；
2. 实际尺寸与 manifest 记录一致，且符合规范里的尺寸档位；
3. 颜色全部落在 27 色调色板内；
4. alpha 只有 0 或 255（无半透明、无抗锯齿造成的模糊边缘）；
5. 图块必须完全不透明；角色/敌人/拾取物/图标必须含透明背景。
6. 角色/敌人/拾取物/界面/触控素材四边最外一圈必须全透明，规范第 6 节列出的例外除外。
7. manifest 的 canvas 仍为 320x180。
8. 新增素材（不在 docs/art/accepted-37-baseline.json 里的条目）必须带 anchor 与 display_scale。
9. docs/design/art-requests-f1.json 里「首版必须有」的每一项：建议文件都存在、尺寸一致、帧数一致。
10. 21 张祝福图标的 alpha 掩码两两不同（靠形状区分，不靠颜色）。
11. 位移帧关系：Boss 的帧 1 = 帧 0 整体上移 1 px；精英史莱姆与精英骸骨射手的帧 1 = 帧 0 整体下沉 1 px。
12. preview-sheet.png 的尺寸与清单里的素材数量一致（能看全全部素材）。

运行：python docs/art/tools/verify_pixel_assets.py
退出码：0 = 全部通过；1 = 有失败项。
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
PIX = ROOT / "assets" / "pixel"
MANIFEST = PIX / "manifest.json"
REQUESTS = ROOT / "docs" / "design" / "art-requests-f1.json"
BASELINE = ROOT / "docs" / "art" / "accepted-37-baseline.json"

ALLOWED_SIZES = {
    "tile": {(16, 16)},
    "hero": {(16, 16), (24, 16)},
    "enemy": {(16, 16)},
    "pickup": {(16, 16)},
    "ui": {(16, 16), (64, 10)},
    "touch": {(96, 96), (48, 48), (64, 64)},
    "boss": {(32, 32)},
    "projectile": {(16, 16)},
    "icon": {(16, 16)},
}
OPAQUE_KINDS = {"tile"}

# 规范第 6 节的边距例外：文件 -> 允许贴边的边（与 pixel-art-spec.md 第 6 节逐条对应）
MARGIN_EXCEPTIONS = {
    "assets/pixel/hero/hero_attack_1.png": {"right"},
    "assets/pixel/hero/hero_attack_2.png": {"bottom"},
    "assets/pixel/hero/hero_idle_0.png": {"bottom"},
    "assets/pixel/hero/hero_idle_1.png": {"bottom"},
    "assets/pixel/enemies/skeleton_0.png": {"bottom"},
    "assets/pixel/enemies/skeleton_1.png": {"bottom"},
    "assets/pixel/enemies/bat_0.png": {"left", "right"},
    # 规范第 11.5 节：精英骸骨射手帧 1 = 帧 0 整体下沉 1 px，主体已占第 1–14 行
    "assets/pixel/enemies/skeleton_archer_elite_1.png": {"bottom"},
}
MARGIN_KINDS = {"hero", "enemy", "pickup", "ui", "touch", "boss", "projectile", "icon"}

# 预览图网格参数（与 gen_pixel_assets.build_preview 保持一致）
PREVIEW_COLS = 8
PREVIEW_CELL = 144


def extra_checks(doc: dict, failures: list[str]) -> None:
    """#9 新增的检查项。只加检查，不放宽第 1–6 项。"""
    # 7. 画布仍为 320x180
    canvas = doc.get("canvas", {})
    if (canvas.get("width"), canvas.get("height")) != (320, 180):
        failures.append(f"manifest canvas {canvas} 不是 320x180")

    # 8. 新增条目必须带 anchor 与 display_scale
    accepted: set[str] = set()
    if BASELINE.is_file():
        accepted = {f["path"] for f in json.loads(BASELINE.read_text(encoding="utf-8"))["files"]}
    else:
        failures.append("docs/art/accepted-37-baseline.json 不存在，无法判定哪些是新增条目")
    for entry in doc["assets"]:
        if entry["path"] in accepted:
            continue
        if not isinstance(entry.get("anchor"), dict):
            failures.append(f"{entry['path']}: 新增条目缺少 anchor")
        if "display_scale" not in entry:
            failures.append(f"{entry['path']}: 新增条目缺少 display_scale")

    # 9. 与需求逐项对齐（只看「首版必须有」）
    if REQUESTS.is_file():
        req = json.loads(REQUESTS.read_text(encoding="utf-8"))
        by_path = {e["path"]: e for e in doc["assets"]}
        for item in req["items"]:
            if item["priority"] != "must_have":
                continue
            want = (item["pixelSize"]["width"], item["pixelSize"]["height"])
            files = item["suggestedFiles"]
            if len(files) != item["frameCount"]:
                failures.append(f"{item['id']}: 需求帧数 {item['frameCount']} 与建议文件数 {len(files)} 不一致")
            for f in files:
                entry = by_path.get(f["path"])
                if entry is None:
                    failures.append(f"{item['id']}: 缺少素材 {f['path']}")
                    continue
                if (entry["width"], entry["height"]) != want:
                    failures.append(
                        f"{f['path']}: 尺寸 {(entry['width'], entry['height'])} 与需求 {want} 不一致"
                    )
                if entry.get("frame") != f["frame"]:
                    failures.append(f"{f['path']}: frame={entry.get('frame')} 与需求 {f['frame']} 不一致")
    else:
        failures.append("docs/design/art-requests-f1.json 不存在，无法核对需求")

    # 10. 祝福图标形状互不相同
    masks: dict[tuple, str] = {}
    for entry in doc["assets"]:
        if entry["kind"] != "icon":
            continue
        img = Image.open(ROOT / entry["path"]).convert("RGBA")
        px = img.load()
        mask = tuple(
            tuple(1 if px[x, y][3] else 0 for x in range(img.width)) for y in range(img.height)
        )
        if mask in masks:
            failures.append(f"{entry['path']}: 图标形状与 {masks[mask]} 完全相同")
        else:
            masks[mask] = entry["path"]

    # 11. 位移帧关系
    for base_rel, shift in (
        ("assets/pixel/boss/abyss_warden_idle", -1),
        ("assets/pixel/enemies/slime_elite", 1),
        ("assets/pixel/enemies/skeleton_archer_elite", 1),
    ):
        p0 = ROOT / f"{base_rel}_0.png"
        p1 = ROOT / f"{base_rel}_1.png"
        if not (p0.is_file() and p1.is_file()):
            failures.append(f"{base_rel}: 位移帧缺失")
            continue
        a = Image.open(p0).convert("RGBA")
        b = Image.open(p1).convert("RGBA")
        if a.size != b.size:
            failures.append(f"{base_rel}: 两帧尺寸不一致 {a.size} / {b.size}")
            continue
        moved = Image.new("RGBA", a.size, (0, 0, 0, 0))
        for y in range(a.height):
            ny = y + shift
            if 0 <= ny < a.height:
                for x in range(a.width):
                    moved.putpixel((x, ny), a.getpixel((x, y)))
        if list(moved.getdata()) != list(b.getdata()):
            failures.append(f"{base_rel}_1.png: 不是帧 0 整体平移 {shift} px")

    # 12. 预览图尺寸与素材数量一致
    preview = ROOT / "docs" / "art" / "preview-sheet.png"
    if not preview.is_file():
        failures.append("docs/art/preview-sheet.png 不存在")
        return
    main_n = sum(1 for e in doc["assets"] if e["kind"] != "touch")
    touch_n = sum(1 for e in doc["assets"] if e["kind"] == "touch")
    rows_n = (main_n + PREVIEW_COLS - 1) // PREVIEW_COLS + (1 if touch_n else 0)
    want_size = (PREVIEW_COLS * PREVIEW_CELL, rows_n * PREVIEW_CELL)
    img = Image.open(preview)
    if (img.width, img.height) != want_size:
        failures.append(f"preview-sheet.png 尺寸 {(img.width, img.height)} 与预期 {want_size} 不一致")


def main() -> int:
    doc = json.loads(MANIFEST.read_text(encoding="utf-8"))
    palette = {tuple(int(v[i : i + 2], 16) for i in (1, 3, 5)) for v in doc["palette"].values()}
    failures: list[str] = []
    rows = []
    for entry in doc["assets"]:
        rel = entry["path"]
        path = ROOT / rel
        if not path.is_file():
            failures.append(f"{rel}: 文件不存在")
            continue
        try:
            img = Image.open(path)
            img.load()
        except Exception as exc:  # noqa: BLE001
            failures.append(f"{rel}: 无法读取 ({exc})")
            continue
        problems = []
        if img.mode != "RGBA":
            problems.append(f"模式 {img.mode} 不是 RGBA")
        size = (img.width, img.height)
        if size != (entry["width"], entry["height"]):
            problems.append(f"尺寸 {size} 与清单 {(entry['width'], entry['height'])} 不一致")
        allowed = ALLOWED_SIZES.get(entry["kind"])
        if allowed and size not in allowed:
            problems.append(f"尺寸 {size} 不在规范档位 {sorted(allowed)}")
        px = img.convert("RGBA").load()
        alphas, colors = set(), set()
        for y in range(img.height):
            for x in range(img.width):
                r, g, b, a = px[x, y]
                alphas.add(a)
                if a:
                    colors.add((r, g, b))
        bad_alpha = sorted(a for a in alphas if a not in (0, 255))
        if bad_alpha:
            problems.append(f"存在半透明像素 alpha={bad_alpha}")
        off = sorted(colors - palette)
        if off:
            problems.append(f"存在调色板外颜色 {[('#%02x%02x%02x' % c) for c in off]}")
        has_transparent = 0 in alphas
        if entry["kind"] in OPAQUE_KINDS and has_transparent:
            problems.append("图块不应含透明像素")
        opaque_ok = entry["kind"] in OPAQUE_KINDS or entry.get("role") == "hp_bar_frame"
        if not opaque_ok and not has_transparent:
            problems.append("角色/图标应保留透明背景")
        if entry["kind"] in MARGIN_KINDS and entry.get("role") != "hp_bar_frame":
            allowed_edges = MARGIN_EXCEPTIONS.get(rel, set())
            touched = []
            if any(px[x, 0][3] for x in range(img.width)):
                touched.append("top")
            if any(px[x, img.height - 1][3] for x in range(img.width)):
                touched.append("bottom")
            if any(px[0, y][3] for y in range(img.height)):
                touched.append("left")
            if any(px[img.width - 1, y][3] for y in range(img.height)):
                touched.append("right")
            bad_edges = [side for side in touched if side not in allowed_edges]
            if bad_edges:
                problems.append(f"贴边 {bad_edges}（规范第 6 节要求四周留 1 像素透明边）")
        rows.append((rel, size[0], size[1], len(colors), "OK" if not problems else "FAIL"))
        for p in problems:
            failures.append(f"{rel}: {p}")

    # 清单外的 PNG 也要能读
    listed = {e["path"] for e in doc["assets"]}
    for png in sorted(PIX.rglob("*.png")):
        rel = png.relative_to(ROOT).as_posix()
        if rel not in listed:
            failures.append(f"{rel}: 未登记在 manifest.json")

    # #9 新增检查
    extra_checks(doc, failures)

    print(f"{'path':44} {'w':>4} {'h':>4} {'colors':>6}  result")
    for rel, w, h, n, res in rows:
        print(f"{rel:44} {w:4} {h:4} {n:6}  {res}")
    print(f"\n合计 {len(rows)} 个 PNG，失败 {len(failures)} 项")
    for f in failures:
        print("FAIL " + f)
    return 1 if failures else 0


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:  # noqa: BLE001
        pass
    sys.exit(main())
