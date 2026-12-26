# -*- coding: utf-8 -*-
"""像素基础素材包生成器（Echoes of The Abyss）

用途：按 docs/art/pixel-art-spec.md 的规范，用代码确定性生成 assets/pixel 下的全部 PNG，
并写出 assets/pixel/manifest.json（路径、尺寸、帧序、锚点）、docs/art/asset-list.md
与 docs/art/preview-sheet.png。

运行：python docs/art/tools/gen_pixel_assets.py
约束：只使用规范里的调色板；alpha 只允许 0 或 255（无半透明、无抗锯齿）。
"""
from __future__ import annotations

import json
import random
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[3]  # C:\Users\29221\works
OUT = ROOT / "assets" / "pixel"
PREVIEW = ROOT / "docs" / "art" / "preview-sheet.png"

TILE = 16  # 基准格尺寸（像素）

# ---------------------------------------------------------------- 调色板
PALETTE = {
    "void": "#0b0d17",     # 画面底色 / 空洞
    "ink": "#14182a",      # 通用描边
    "stone1": "#1e2238",   # 地面暗部
    "stone2": "#2c3252",   # 地面基色
    "stone3": "#414a73",   # 墙体基色 / 亮部
    "stone4": "#5f6b9c",   # 墙体高光
    "moss1": "#2f5d45",
    "moss2": "#4c8a5f",
    "wood1": "#6b4a2f",
    "wood2": "#9a6b3f",
    "red1": "#8f2a3a",     # 主角披风暗部 / 血条红
    "red2": "#d94f4f",     # 主角披风 / 攻击按钮
    "red3": "#f2a08a",     # 红色高光
    "skin": "#f2c9a0",
    "steel1": "#7d8aa6",
    "steel2": "#c8d4e6",
    "white": "#f4f6fb",
    "gold1": "#b8801f",
    "gold2": "#f5c542",
    "green1": "#2e8b57",
    "green2": "#58d68d",
    "purple1": "#4b348f",
    "purple2": "#8a6be0",
    "bone1": "#a89f7d",
    "bone2": "#e8e2c8",
    "cyan1": "#2b7a9b",
    "cyan2": "#6fe3f0",
}
HEX = {k: tuple(int(v[i : i + 2], 16) for i in (1, 3, 5)) for k, v in PALETTE.items()}

# 字符 -> 调色板名
CHAR = {
    ".": None,
    "k": "ink",
    "v": "void",
    "1": "stone1",
    "2": "stone2",
    "3": "stone3",
    "4": "stone4",
    "m": "moss1",
    "M": "moss2",
    "w": "wood1",
    "W": "wood2",
    "r": "red1",
    "R": "red2",
    "h": "red3",
    "S": "skin",
    "b": "steel1",
    "B": "steel2",
    "g": "gold1",
    "G": "gold2",
    "n": "green1",
    "N": "green2",
    "p": "purple1",
    "P": "purple2",
    "o": "bone1",
    "O": "bone2",
    "c": "cyan1",
    "C": "cyan2",
}
CHAR["x"] = "white"  # 高光白
CHAR["K"] = "ink"  # 眼睛等深色细节

manifest: list[dict] = []


def rows_to_image(rows: list[str]) -> Image.Image:
    h = len(rows)
    w = len(rows[0])
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    px = img.load()
    for y, row in enumerate(rows):
        assert len(row) == w, f"行宽不一致: {row!r} 期望 {w} 实得 {len(row)}"
        for x, ch in enumerate(row):
            name = CHAR[ch]
            if name is None:
                continue
            px[x, y] = HEX[name] + (255,)
    return img


def center_rows(rows: list[str], size: int = TILE) -> list[str]:
    """把非透明像素的包围盒居中到 size x size 画布。"""
    xs, ys = [], []
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch != ".":
                xs.append(x)
                ys.append(y)
    if not xs:
        return rows
    bw, bh = max(xs) - min(xs) + 1, max(ys) - min(ys) + 1
    ox = (size - bw) // 2 - min(xs)
    oy = (size - bh) // 2 - min(ys)
    grid = [["."] * size for _ in range(size)]
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch == ".":
                continue
            nx, ny = x + ox, y + oy
            if 0 <= nx < size and 0 <= ny < size:
                grid[ny][nx] = ch
    return ["".join(r) for r in grid]


def shift_rows(rows: list[str], dy: int, width: int) -> list[str]:
    """整体上下平移 dy 行（越界丢弃），用于呼吸/弹跳帧。"""
    out = ["." * width for _ in range(len(rows))]
    for y, row in enumerate(rows):
        ny = y + dy
        if 0 <= ny < len(rows):
            out[ny] = row
    return out


def pad_rows(rows: list[str], width: int) -> list[str]:
    return [r.ljust(width, ".") for r in rows]


def save(img: Image.Image, rel: str, **meta) -> None:
    path = OUT / rel
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, format="PNG", optimize=True)
    entry = {
        "path": f"assets/pixel/{rel}".replace("\\", "/"),
        "width": img.width,
        "height": img.height,
        "format": "PNG RGBA",
        **meta,
    }
    manifest.append(entry)


# ---------------------------------------------------------------- 图块
def make_floor(seed: int, moss: bool = False) -> Image.Image:
    rnd = random.Random(seed)
    rows = [["2"] * TILE for _ in range(TILE)]
    for _ in range(9):  # 暗斑
        x, y = rnd.randrange(TILE), rnd.randrange(TILE)
        rows[y][x] = "1"
    for _ in range(5):  # 亮斑
        x, y = rnd.randrange(TILE), rnd.randrange(TILE)
        rows[y][x] = "3"
    if moss:
        for _ in range(6):
            x, y = rnd.randrange(1, TILE - 1), rnd.randrange(1, TILE - 1)
            rows[y][x] = "m" if rnd.random() < 0.6 else "M"
    # 石板缝：一条横向暗线 + 一处竖向短线，四边不闭合，拼接时不显格子
    sy = rnd.randrange(3, TILE - 3)
    for x in range(TILE):
        rows[sy][x] = "1"
    sx = rnd.randrange(2, TILE - 2)
    for y in range(sy + 1, TILE):
        rows[y][sx] = "1"
    return rows_to_image(["".join(r) for r in rows])


def make_wall_top() -> Image.Image:
    rnd = random.Random(11)
    rows = [["1"] * TILE for _ in range(TILE)]
    for _ in range(10):
        rows[rnd.randrange(TILE)][rnd.randrange(TILE)] = "2"
    for x in range(TILE):  # 顶面下缘：一条亮边，提示墙体厚度
        rows[TILE - 2][x] = "3"
        rows[TILE - 1][x] = "k"
    return rows_to_image(["".join(r) for r in rows])


def make_wall_front() -> Image.Image:
    rows = [["3"] * TILE for _ in range(TILE)]
    # 砖缝：每 4 行一条横缝，隔行错位竖缝
    for y in (3, 7, 11):
        for x in range(TILE):
            rows[y][x] = "2"
    for band, y0 in enumerate((0, 4, 8, 12)):
        offset = 0 if band % 2 == 0 else 4
        for y in range(y0, min(y0 + 3, TILE)):
            rows[y][(offset + 8) % TILE] = "2"
            rows[y][offset % TILE] = "2"
    for x in range(TILE):  # 顶部高光、底部描边
        rows[0][x] = "4"
        rows[TILE - 1][x] = "k"
    rows[1][2] = "4"
    rows[1][10] = "4"
    return rows_to_image(["".join(r) for r in rows])


def make_stairs() -> Image.Image:
    rows = []
    for y in range(TILE):
        row = []
        for x in range(TILE):
            if x < 1 or x > 14 or y < 1 or y > 14:
                row.append("2")
            else:
                depth = (y - 1) // 3
                row.append("v" if depth >= 3 else ("1" if depth == 2 else ("2" if depth == 1 else "3")))
        rows.append("".join(row))
    for y in range(1, TILE - 1):  # 左右描边
        r = list(rows[y])
        r[1] = "k"
        r[14] = "k"
        rows[y] = "".join(r)
    for x in range(1, TILE - 1):
        r = list(rows[14])
        r[x] = "k"
        rows[14] = "".join(r)
    return rows_to_image(rows)


def make_door() -> Image.Image:
    rows = []
    for y in range(TILE):
        row = []
        for x in range(TILE):
            if x < 2 or x > 13 or y < 1:
                row.append("3")
            elif x in (2, 13) or y == 1:
                row.append("k")
            elif y > 14:
                row.append("k")
            else:
                row.append("W" if (x // 2) % 2 == 0 else "w")
        rows.append("".join(row))
    for y in (5, 10):  # 横向铁箍
        rows[y] = rows[y][:3] + "bb" + rows[y][5:11] + "bb" + rows[y][13:]
    rows[8] = rows[8][:7] + "GG" + rows[8][9:]  # 门锁
    rows[9] = rows[9][:7] + "Gg" + rows[9][9:]
    return rows_to_image(rows)


# ---------------------------------------------------------------- 主角
HERO = [
    "................",
    ".....kkkkkk.....",
    "....kRRRRRRk....",
    "...kRRRRRRRRk...",
    "...kRRSSSSRRk...",
    "...kRSKSSKSRk...",
    "...kRRSSSSRRk...",
    "....kRRRRRRk....",
    "...kkbbbbbbkk...",
    "..kRRbbbbbbRRk..",
    "..kRrbbbbbbRrk..",
    "...kkbbbbbbkk...",
    "....kbbkkbbk....",
    "....kbbkkbbk....",
    "....kkk..kkk....",
    "................",
]
HERO_LEGS_WIDE = [
    "....kbbkkbbk....",
    "...kbbk..kbbk...",
    "...kkk....kkk...",
]
HERO_LEGS_TOGETHER = [
    "....kbbkkbbk....",
    ".....kbbbbk.....",
    ".....kkkkkk.....",
]
HERO_LEGS_STRIDE_L = [
    "....kbbkkbbk....",
    "..kbbk...kbbk...",
    "..kkk....kkk....",
]
HERO_LEGS_STRIDE_R = [
    "....kbbkkbbk....",
    "...kbbk...kbbk..",
    "....kkk....kkk..",
]


def hero_frame(legs: list[str], bob: int = 0) -> list[str]:
    upper = HERO[:12]
    lower = HERO[12:15]
    body = upper + (legs if legs else lower) + [HERO[15]]
    if bob:
        body = shift_rows(body, bob, TILE)
    return body


def hero_attack(stage: int) -> list[str]:
    """攻击帧：24x16，主角身体占左侧 16 列，右侧 8 列放剑。"""
    width = 24
    grid = [list(pad_rows(HERO, width)[y]) for y in range(TILE)]

    def put(x: int, y: int, ch: str) -> None:
        if 0 <= x < width and 0 <= y < TILE:
            grid[y][x] = ch

    if stage == 0:  # 举剑
        for y in range(1, 8):
            put(18, y, "B")
            put(19, y, "b")
        for x in range(17, 21):
            put(x, 8, "G")
        put(18, 9, "w")
        put(19, 9, "w")
    elif stage == 1:  # 横斩
        for y in range(7, 11):
            put(16, y, "G")
        for x in range(17, 24):
            put(x, 8, "B")
            put(x, 9, "b")
        put(23, 8, "x")
    else:  # 收势：斜下
        for i in range(6):
            put(16 + i, 10 + i, "B")
            put(17 + i, 10 + i, "b")
        put(15, 9, "G")
        put(16, 9, "G")
    return ["".join(r) for r in grid]


# ---------------------------------------------------------------- 敌人
SLIME = [
    "................",
    "................",
    "................",
    "................",
    "................",
    "......kkkk......",
    "....kkNNNNkk....",
    "...kNNNNNNNNk...",
    "..kNNNNNNNNNNk..",
    "..kNxNNNNNNxNk..",
    "..kNkNNNNNNkNk..",
    ".kNNNNNNNNNNNNk.",
    ".kNNNNNNNNNNNNk.",
    ".knnnnnnnnnnnnk.",
    "..kkkkkkkkkkkk..",
    "................",
]
BAT_UP = [
    "................",
    ".kk..........kk.",
    "kPPk..kkkk..kPPk",
    "kPPPk.kPPk.kPPPk",
    "kPPPPkkPPkkPPPPk",
    ".kPPPPPPPPPPPPk.",
    "..kkPPPPPPPPkk..",
    "....kPxPPxPk....",
    "....kPkPPkPk....",
    "....kPPPPPPk....",
    ".....kppppk.....",
    "......kkkk......",
    "................",
    "................",
    "................",
    "................",
]
BAT_DOWN = [
    "................",
    "................",
    "......kkkk......",
    ".....kPPPPk.....",
    "....kPPPPPPk....",
    "...kkPxPPxPkk...",
    "..kPPkPPPPkPPk..",
    ".kPPPkPkkPkPPPk.",
    ".kPPk.kppk.kPPk.",
    "..kk...kk...kk..",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
]
SKELETON = [
    "................",
    ".....kkkkkk.....",
    "....kOOOOOOk....",
    "...kOOOOOOOOk...",
    "...kOkOOOOkOk...",
    "...kOkOOOOkOk...",
    "...kOOOkkOOOk...",
    "....kOOOOOOk....",
    ".....kokkok.....",
    "....kOOOOOOk....",
    "....kOkOkOkk....",
    "....kOOOOOOk....",
    "....kok..kok....",
    "....kok..kok....",
    "....kkk..kkk....",
    "................",
]
WISP = [
    "................",
    ".......kk.......",
    "......kCCk......",
    ".....kCCCCk.....",
    "....kCCCCCCk....",
    "...kCCCCCCCCk...",
    "...kCxCCCCxCk...",
    "...kCkCCCCkCk...",
    "...kCCCCCCCCk...",
    "...kCCCCCCCCk...",
    "....kCCCCCCk....",
    "....kCcCCcCk....",
    ".....kcccck.....",
    "......kkkk......",
    "................",
    "................",
]
WISP_FLICK = [
    "................",
    "......kk........",
    ".....kCCk.......",
    ".....kCCCCk.....",
    "....kCCCCCCk....",
    "...kCCCCCCCCk...",
    "...kCxCCCCxCk...",
    "...kCkCCCCkCk...",
    "...kCCCCCCCCk...",
    "...kCCCCCCCCk...",
    "....kCCCCCCk....",
    "....kcCCCCck....",
    ".....kcccck.....",
    "......kkkk......",
    "................",
    "................",
]

# ---------------------------------------------------------------- 拾取物 / HUD
HEART = [
    "..kkkk..kkkk....",
    ".kRRRRkkRRRRk...",
    "kRRRRRRRRRRRRk..",
    "kRxRRRRRRRRRRk..",
    "kRRRRRRRRRRRRk..",
    ".kRRRRRRRRRRk...",
    "..kRRRRRRRRk....",
    "...kRRRRRRk.....",
    "....kRRRRk......",
    ".....kRRk.......",
    "......kk........",
]
# 空心心形：描边 steel2、填充 steel1，形状与满心完全一致（只换颜色，不改造型与尺寸）。
# 选色依据（WCAG 相对亮度对比度，本脚本同目录实测）：描边 steel2 对地面 #2c3252 为 8.32、
# 对墙面 #414a73 为 5.72；填充 steel1 对地面 3.59、对墙面 2.47，且与满心 red2 色相不同，
# 空槽与满血一眼可分。
HEART_EMPTY = [
    "..BBBB..BBBB....",
    ".BbbbbBBbbbbB...",
    "BbbbbbbbbbbbbB..",
    "BbbbbbbbbbbbbB..",
    "BbbbbbbbbbbbbB..",
    ".BbbbbbbbbbbbB..",
    "..BbbbbbbbbB....",
    "...BbbbbbB......",
    "....BbbbB.......",
    ".....BbB........",
    "......BB........",
]
COIN = [
    "....kkkkkk....",
    "...kGGGGGGk...",
    "..kGGgGGGGGGk..",
    "..kGgGGGGGGgk..",
    "..kGgGGGGGGgk..",
    "..kGgGGGGGGgk..",
    "..kGGgGGGGGGk..",
    "...kGGGGGGk...",
    "....kkkkkk....",
]
CHEST = [
    "..kkkkkkkkkk..",
    ".kWWWWWWWWWWk.",
    ".kWWWWWWWWWWk.",
    ".kkkkkkkkkkkk.",
    ".kWWWWGGWWWWk.",
    ".kwwwwGGwwwwk.",
    ".kwwwwwwwwwwk.",
    ".kkkkkkkkkkkk.",
]
KEY_ITEM = [
    "....kkkk......",
    "...kGGGGk.....",
    "...kGkkGk.....",
    "...kGkkGk.....",
    "...kGGGGk.....",
    "....kGGk......",
    ".....kGGk.....",
    ".....kGGk.....",
    ".....kGGGGk...",
    ".....kGGk.....",
    "......kk......",
]


# ---------------------------------------------------------------- 触控 UI
def disc(size: int, fill: str, ring: str, inner: str | None = None, ring_w: int = 2) -> Image.Image:
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    px = img.load()
    c = (size - 1) / 2
    r = size / 2 - 0.5
    for y in range(size):
        for x in range(size):
            d = ((x - c) ** 2 + (y - c) ** 2) ** 0.5
            if d > r:
                continue
            if d > r - ring_w:
                px[x, y] = HEX[ring] + (255,)
            elif inner and d > r - ring_w - 2:
                px[x, y] = HEX[inner] + (255,)
            else:
                px[x, y] = HEX[fill] + (255,)
    return img


def stamp(img: Image.Image, rows: list[str], ox: int, oy: int) -> None:
    px = img.load()
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            name = CHAR[ch]
            if name is None:
                continue
            X, Y = ox + x, oy + y
            if 0 <= X < img.width and 0 <= Y < img.height:
                px[X, Y] = HEX[name] + (255,)


KNOB_CROSS = [
    "..kk..",
    "..Bx..",
    "kkBBkk",
    "BxxxxB",
    "kkBBkk",
    "..Bx..",
    "..kk..",
]


def icon_grid(size: int = 24) -> list[list[str]]:
    return [["."] * size for _ in range(size)]


def auto_outline(grid: list[list[str]]) -> list[str]:
    """给图标自动补 1px 深色描边：与已着色像素四邻接的透明格填 ink。"""
    h, w = len(grid), len(grid[0])
    out = [row[:] for row in grid]
    for y in range(h):
        for x in range(w):
            if grid[y][x] != ".":
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < w and 0 <= ny < h and grid[ny][nx] != ".":
                    out[y][x] = "k"
                    break
    return ["".join(r) for r in out]


def _put(grid: list[list[str]], x: int, y: int, ch: str) -> None:
    if 0 <= x < len(grid[0]) and 0 <= y < len(grid):
        grid[y][x] = ch


def icon_sword() -> list[str]:
    """竖直长剑图标 24x24：钢刃 + 金护手 + 木柄。"""
    g = icon_grid()
    for y in range(3, 16):
        for x in range(10, 14):
            _put(g, x, y, "B" if x < 12 else "b")
    _put(g, 11, 2, "B")
    _put(g, 12, 2, "b")
    for x in range(6, 18):
        _put(g, x, 16, "G")
        _put(g, x, 17, "g")
    for y in range(18, 22):
        for x in range(10, 14):
            _put(g, x, y, "W" if (x + y) % 2 else "w")
    for x in range(9, 15):
        _put(g, x, 22, "G")
    return auto_outline(g)


def icon_dash() -> list[str]:
    """三重右向箭头 24x24，表示闪避冲刺。"""
    g = icon_grid()
    for x0 in (2, 9, 16):
        for t in range(6):
            _put(g, x0 + t, 7 + t, "B")
            _put(g, x0 + t, 17 - t, "B")
            _put(g, x0 + t - 1, 7 + t, "b")
            _put(g, x0 + t - 1, 17 - t, "b")
    return auto_outline(g)


def icon_pause() -> list[str]:
    """双竖条暂停图标 24x24。"""
    g = icon_grid()
    for y in range(5, 19):
        for x in list(range(4, 10)) + list(range(14, 20)):
            _put(g, x, y, "b" if x in (9, 19) else "B")
    return auto_outline(g)


def make_hp_frame() -> Image.Image:
    w, h = 64, 10
    img = Image.new("RGBA", (w, h), HEX["ink"] + (255,))
    px = img.load()
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            px[x, y] = HEX["stone2"] + (255,)
    for x in range(1, w - 1):
        px[x, 1] = HEX["stone3"] + (255,)
    return img


def make_hp_fill() -> Image.Image:
    w, h = 64, 10
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    px = img.load()
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            if y <= 2:
                px[x, y] = HEX["red3"] + (255,)
            elif y >= h - 3:
                px[x, y] = HEX["red1"] + (255,)
            else:
                px[x, y] = HEX["red2"] + (255,)
    return img


# ---------------------------------------------------------------- 生成
def icon_exclaim() -> list[str]:
    """感叹号图标 24x24（交互按钮用）：金黄竖条 + 下方圆点。"""
    g = icon_grid()
    for y in range(4, 15):
        for x in range(10, 14):
            _put(g, x, y, "G" if x < 12 else "g")
    for y in range(17, 21):
        for x in range(10, 14):
            _put(g, x, y, "G" if x < 12 else "g")
    return auto_outline(g)


# ---------------------------------------------------------------- F1 扩展素材（#9）
def mirror_rows(rows: list[str]) -> list[str]:
    """把左半（16 列）镜像成 32 列：正面朝下的对称造型，右半 = 左半的镜像。"""
    return [r + r[::-1] for r in rows]


def place16(rows: list[str], x0: int, y0: int) -> list[str]:
    """把若干行（宽度一致）放进 16x16 画布的 (x0, y0) 位置，其余保持透明。"""
    g = [["."] * TILE for _ in range(TILE)]
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch != ".":
                g[y0 + y][x0 + x] = ch
    return ["".join(r) for r in g]


def icon16(rows12: list[str]) -> list[str]:
    """12x12 主体放进 16x16 画布（主体占第 2–13 列/行），自动补 1px ink 描边。

    主体必须落在 12x12 内框里，描边才会只出现在第 1–14 列/行，最外圈保持透明。
    """
    assert len(rows12) == 12, f"图标主体必须是 12 行，实得 {len(rows12)}"
    g = [["."] * TILE for _ in range(TILE)]
    for y, row in enumerate(rows12):
        assert len(row) == 12, f"图标主体行宽必须是 12: {row!r}"
        for x, ch in enumerate(row):
            if ch == ".":
                continue
            assert ch != "k", "主体里不要手写描边（描边由 icon16 自动补）"
            g[y + 2][x + 2] = ch
    out = auto_outline(g)
    for i in range(TILE):
        assert out[0][i] == "." and out[TILE - 1][i] == ".", "图标最外圈必须透明"
        assert out[i][0] == "." and out[i][TILE - 1] == ".", "图标最外圈必须透明"
    return out


# 深渊守卫（32x32）：左半 16 列，第 15 列是画布中线；主体占第 2–29 行、第 3–28 列。
# 紫袍 purple2/purple1，眼睛 cyan2，胸口 2x2 gold2 核心（位于中线两侧）。
BOSS_HALF = [
    "................",
    "................",
    "..........kkkkkk",
    ".........kPPPPPP",
    "........kPPPPPPP",
    ".......kPPPppPPP",
    ".......kPPpppppp",
    ".......kPPppCppp",
    ".......kPPpppppp",
    "........kPPPPPPP",
    ".....kkPPPPPPPPP",
    "....kPPPPPPPPPPP",
    "...kPPPPPpPPPPPP",
    "...kPPPpPPPPPPPP",
    "...kPPPPPPPPPPPG",
    "...kPPPPPPPPPPPG",
    "...kPPPpPPPPPPPP",
    "...kPPpPPPPPPPPP",
    "...kPPPPPPPPPPPP",
    "...kpPPPPPPPPPPP",
    "...kppPPPPPPPPPP",
    "...kpppPPPPPPPPP",
    "....kpppPPPPPPPP",
    "....kppppPPPPPPP",
    ".....kppppPPPPPP",
    ".....kpppppPPPPP",
    "......kpppppPPPP",
    ".......kpppppppp",
    "........kppppppp",
    "..........kkkkkk",
    "................",
    "................",
]

# 精英史莱姆：普通史莱姆轮廓 + 紫金配色 + 头顶 5 px 宽 gold2 小冠。
ELITE_SLIME = [
    "................",
    "................",
    "......kkkk......",
    ".....kGkkGk.....",
    ".....kGGGGk.....",
    "......kkkk......",
    "....kkPPPPkk....",
    "...kPPPPPPPPk...",
    "..kPPPPPPPPPPk..",
    "..kPGPPPPPPGPK..",
    "..kPGPPPPPPGPK..",
    ".kPPPPPPPPPPPPk.",
    ".kPPPPPPPPPPPPk.",
    ".kppppppppppppk.",
    "..kkkkkkkkkkkk..",
    "................",
]

# 精英骸骨射手：普通骷髅轮廓 + 紫金配色；冠带画在颅骨顶行（第 2 行，4 px 宽 gold2），
# 眼睛换 gold2。16x16 画布内主体已占第 1–14 行，头顶外无法再加冠。
ELITE_SKELETON = [
    "................",
    ".....kkkkkk.....",
    "....kPGGGGPK....",
    "...kPPPPPPPPk...",
    "...kPGPPPPGPK...",
    "...kPGPPPPGPK...",
    "...kPPPkkPPPk...",
    "....kPPPPPPk....",
    ".....kpkkpk.....",
    "....kPPPPPPk....",
    "....kPkPkPkk....",
    "....kPPPPPPk....",
    "....kpk..kpk....",
    "....kpk..kpk....",
    "....kkk..kkk....",
    "................",
]

# 投射物（16x16，含 1 px ink 描边；可见部分居中）
ARROW_SHORTBOW = place16(
    [
        "kkkkkkkkkkkk",
        "kxxWWWWWWGGk",
        "kxxWWWWWWGGk",
        "kkkkkkkkkkkk",
    ],
    2,
    6,
)
ARROW_SKELETON = place16(
    [
        "kkkkkkkkkkk",
        "kOOooooRRRk",
        "kOOooooRRRk",
        "kkkkkkkkkkk",
    ],
    2,
    6,
)
BOLT_STAFF = place16(
    [
        "...kk...",
        "..kPPk..",
        ".kPCCPk.",
        "kPCxxCPk",
        "kPCxxCPk",
        ".kPCCPk.",
        "..kPPk..",
        "...kk...",
    ],
    4,
    4,
)
ORB_WARDEN = place16(
    [
        "..kkkk..",
        ".kPPPPk.",
        "kPPCCPPk",
        "kPCCCCPk",
        "kPCCCCPk",
        "kPPCCPPk",
        ".kPPPPk.",
        "..kkkk..",
    ],
    4,
    4,
)
XP_GEM = place16(
    [
        "...kk...",
        "..kCCk..",
        ".kCxCCk.",
        "kCxCCCCk",
        "kCCCCCCk",
        "kCCCCCCk",
        "kcCCCCck",
        ".kcCCck.",
        "..kcck..",
        "...kk...",
    ],
    4,
    3,
)

# 21 张祝福图标：每张 12x12 主体（不含描边），由 icon16 放进 16x16 并自动描边。
ICONS: dict[str, list[str]] = {
    "c_sharp": [
        "BB.......G..",
        "BBB.....GGG.",
        ".BBB.....G..",
        "..BBB.......",
        "...BBB......",
        "....BBB.....",
        ".....BBB....",
        "......BBB...",
        ".......GGG..",
        "........GG..",
        ".........WW.",
        "..........WW",
    ],
    "c_swift": [
        ".......BB...",
        ".......BB...",
        ".......BB...",
        "CCCCC..BB...",
        ".......BB...",
        ".......BB...",
        "CCCCC..BB...",
        ".......BB...",
        ".......BB...",
        ".....GGGGG..",
        ".......WW...",
        ".......WW...",
    ],
    "c_boots": [
        "...WWWW.....",
        "...WWWW.....",
        "...WWWW.....",
        "...WWWW.....",
        "...WWWW.....",
        "...WWWW.....",
        "...WWWWWW...",
        "...WWWWWWWW.",
        "...WWWWWWWW.",
        "...wwwwwwww.",
        ".C..C.......",
        "............",
    ],
    "c_vitality": [
        "..NNN..NNN..",
        ".NNNNxxNNNN.",
        "NNNNNNxxNNNN",
        "NNNxxxxxxNNN",
        "NNNNNNxxNNNN",
        ".NNNNxxNNNN.",
        "..NNNNNNNN..",
        "...NNNNNN...",
        "....NNNN....",
        ".....NN.....",
        "............",
        "............",
    ],
    "c_vamp": [
        ".RRR.RR.....",
        "RRRRRRRR....",
        "RRRRRRRR..R.",
        "RRRRRRRR.RR.",
        ".RRRRRRR.RR.",
        "..RRRRR..Rh.",
        "...RRR....R.",
        "....R.......",
        "............",
        "............",
        "............",
        "............",
    ],
    "c_crit": [
        ".....GG.....",
        ".....GG.....",
        ".....GG.....",
        ".....GG.....",
        "GGGG....GGGG",
        "GGGG.xx.GGGG",
        "GGGG.xx.GGGG",
        "GGGG....GGGG",
        ".....GG.....",
        ".....GG.....",
        ".....GG.....",
        ".....GG.....",
    ],
    "c_crit_dmg": [
        "R..........R",
        ".R........R.",
        "..R......R..",
        ".....GG.....",
        ".....GG.....",
        "...GGGGGG...",
        "...GGGGGG...",
        ".....GG.....",
        ".....GG.....",
        "..R......R..",
        ".R........R.",
        "R..........R",
    ],
    "c_dash_cd": [
        "............",
        "..C......C..",
        "BB.C....C...",
        "....C..C....",
        "BB...CC.....",
        "....C..C....",
        "BB.C....C...",
        "..C......C..",
        "............",
        "............",
        "............",
        "............",
    ],
    "c_magnet": [
        "............",
        ".RR..GG..RR.",
        ".RR..GG..RR.",
        ".RR......RR.",
        ".RR..GG..RR.",
        ".RR..GG..RR.",
        ".RR......RR.",
        ".RRR....RRR.",
        "..RRRRRRRR..",
        "...RRRRRR...",
        "............",
        "............",
    ],
    "c_burn": [
        ".....R......",
        ".....RR.....",
        "....RRR.....",
        "....RRRR....",
        "...RRRRR....",
        "...RRRRRR...",
        "..RRRRRRRR..",
        "..RRRGGGRR..",
        "..RRGGGGGR..",
        "..RRGGGGGR..",
        "...RGGGGR...",
        "....RRRR....",
    ],
    "c_frost": [
        ".....CC.....",
        ".....CC.....",
        "..C..CC..C..",
        "...C.CC.C...",
        "....CCCC....",
        "CCCCxxCCCCCC",
        "CCCCxxCCCCCC",
        "....CCCC....",
        "...C.CC.C...",
        "..C..CC..C..",
        ".....CC.....",
        ".....CC.....",
    ],
    "c_pierce": [
        ".....xx.....",
        ".....xx.....",
        ".....xx.....",
        ".....xx.....",
        ".....xx.B...",
        "BBBBBBBBBBB.",
        "BBBBBBBBBBB.",
        ".....xx.B...",
        ".....xx.....",
        ".....xx.....",
        ".....xx.....",
        ".....xx.....",
    ],
    "r_multishot": [
        ".......GG...",
        ".....BBB....",
        "....BBB.....",
        "...BBB......",
        "..BBB.......",
        "BBBBBBBBGG..",
        "BBBBBBBBGG..",
        "..BBB.......",
        "...BBB......",
        "....BBB.....",
        ".....BBB....",
        ".......GG...",
    ],
    "r_sword_wave": [
        "....xx......",
        ".....xx.....",
        "......xx....",
        "......CCx...",
        ".......CCx..",
        ".......CCx..",
        ".......CCx..",
        ".......CCx..",
        "......CCx...",
        "......xx....",
        ".....xx.....",
        "....xx......",
    ],
    "r_dash_blast": [
        "............",
        "..CC........",
        "..CC........",
        ".CCCC....G..",
        ".CCCC...GGG.",
        ".CCCC..GGGGG",
        ".CCCC...GGG.",
        "..CC.....G..",
        "..CC........",
        ".CC.CC......",
        ".CC.CC......",
        "............",
    ],
    "r_dash_slash": [
        "..........CC",
        ".........CC.",
        "......x.CC..",
        ".......CC...",
        "....x.CC....",
        ".....CC.....",
        "..x.CC......",
        "...CC.......",
        "x.CC........",
        ".CC.........",
        "CC..........",
        "............",
    ],
    "r_pyro_core": [
        ".....RR.....",
        "...RRRRRR...",
        "..RRRRRRRR..",
        ".RRRRRRRRRR.",
        ".RRRGGGGRRR.",
        ".RRRGGGGRRR.",
        ".RRRGGGGRRR.",
        ".RRRGGGGRRR.",
        ".RRRRRRRRRR.",
        "..RRRRRRRR..",
        "...RRRRRR...",
        ".....RR.....",
    ],
    "r_cryo_core": [
        ".....CC.....",
        "...CC..CC...",
        "..CC....CC..",
        ".CC......CC.",
        ".C.xxxxxx.C.",
        ".C.xxxxxx.C.",
        ".C.xxxxxx.C.",
        ".C.xxxxxx.C.",
        ".CC......CC.",
        "..CC....CC..",
        "...CC..CC...",
        ".....CC.....",
    ],
    "r_berserk": [
        "..........G.",
        ".........GGG",
        ".RRR.RR...G.",
        "RRRRRRRR...G",
        "RRRR.RRR...G",
        "RRRRRRRR...G",
        ".RRRR.RR....",
        "..RRRRRR....",
        "...RRRR.....",
        "....RR......",
        "............",
        "............",
    ],
    "r_echo_strike": [
        ".BB.........",
        ".BB.........",
        ".BB.BB......",
        ".BB.BB..P.P.",
        ".BB.BB...PP.",
        ".BB.BB...PP.",
        ".BB.BB..P.P.",
        ".BB.BB......",
        ".GGGGGG.....",
        "..WW.WW.....",
        "..WW.WW.....",
        "............",
    ],
    "f_life_crystal": [
        ".....NN.....",
        "....NNNN....",
        "...NNNNNN...",
        "..NNNNNNNN..",
        ".NNNx..xNNN.",
        "NNNNxxxxNNNN",
        "NNNNxxxxNNNN",
        ".NNNNxx.NNN.",
        "..NNNNNNNN..",
        "...NNNNNN...",
        "....NNNN....",
        ".....NN.....",
    ],
}


def build_f1() -> None:
    """F1 缺失素材（#9）：Boss、精英变体、投射物、经验珠、21 张祝福图标、交互按钮。"""
    # Boss 待机 2 帧：帧 1 = 帧 0 整体上移 1 px（位移帧）
    boss = mirror_rows(BOSS_HALF)
    boss_anchor = {
        "x": 16,
        "y": 16,
        "space": "canvas_px",
        "note": "画布中心对齐 Boss 中心；绘制左上角 = (round(cx)-16, round(cy)-16)；正面朝下不翻转不旋转",
    }
    save(rows_to_image(boss), "boss/abyss_warden_idle_0.png", kind="boss", role="abyss_warden",
         anim="idle", frame=0, display_scale=1, anchor=boss_anchor)
    save(rows_to_image(shift_rows(boss, -1, 32)), "boss/abyss_warden_idle_1.png", kind="boss",
         role="abyss_warden", anim="idle", frame=1, display_scale=1, anchor=boss_anchor)

    # 精英变体：帧 1 = 帧 0 整体下沉 1 px（与已验收的普通版动画关系一致）
    elite_anchor = {
        "x": 0,
        "y": 0,
        "space": "canvas_px",
        "note": "默认格子左上角；素材朝右，程序向左时水平翻转；程序按 radiusMult=1.25 最近邻放大为 20x20 后以碰撞圆心居中绘制",
    }
    save(rows_to_image(shift_rows(ELITE_SLIME, -1, TILE)), "enemies/slime_elite_0.png", kind="enemy",
         enemy="slime", variant="elite", frame=0, display_scale=1.25, anchor=elite_anchor)
    save(rows_to_image(ELITE_SLIME), "enemies/slime_elite_1.png", kind="enemy",
         enemy="slime", variant="elite", frame=1, display_scale=1.25, anchor=elite_anchor)
    save(rows_to_image(ELITE_SKELETON), "enemies/skeleton_archer_elite_0.png", kind="enemy",
         enemy="skeleton_archer", variant="elite", frame=0, display_scale=1.25, anchor=elite_anchor)
    save(rows_to_image(shift_rows(ELITE_SKELETON, 1, TILE)), "enemies/skeleton_archer_elite_1.png",
         kind="enemy", enemy="skeleton_archer", variant="elite", frame=1, display_scale=1.25,
         anchor=elite_anchor)

    # 投射物：锚点 = 几何中心 (8,8)
    proj_center = {
        "x": 8,
        "y": 8,
        "space": "canvas_px",
        "note": "几何中心对齐弹体中心 (round(x), round(y))",
    }
    for rel, rows, role, facing in (
        ("projectiles/arrow_shortbow.png", ARROW_SHORTBOW, "arrow_shortbow", "素材朝右 0°；程序按飞行方向绕锚点旋转"),
        ("projectiles/bolt_staff.png", BOLT_STAFF, "bolt_staff", "素材朝右 0°；中心对称，可旋转"),
        ("projectiles/arrow_skeleton_archer.png", ARROW_SKELETON, "arrow_skeleton_archer", "素材朝右 0°；程序按飞行方向绕锚点旋转"),
        ("projectiles/orb_abyss_warden.png", ORB_WARDEN, "orb_abyss_warden", "无方向；程序不旋转不翻转"),
    ):
        anchor = dict(proj_center, note=f"{proj_center['note']}；{facing}")
        save(rows_to_image(rows), rel, kind="projectile", role=role, frame=0, display_scale=1, anchor=anchor)

    # 经验珠
    save(rows_to_image(XP_GEM), "pickups/xp_gem.png", kind="pickup", item="xp_gem", frame=0,
         display_scale=1,
         anchor={"x": 0, "y": 0, "space": "canvas_px", "note": "默认格子左上角；程序以格子中心居中绘制"})

    # 21 张祝福图标：16x16 源画布，卡面按 2× 绘制
    icon_anchor = {
        "x": 0,
        "y": 0,
        "space": "canvas_px",
        "note": "默认左上角；程序按 2× 绘制进卡面 icon rect [24,37,32,32]",
    }
    for name, rows12 in ICONS.items():
        save(rows_to_image(icon16(rows12)), f"icons/blessing_{name}.png", kind="icon",
             role=f"blessing_{name}", frame=0, display_scale=2, anchor=icon_anchor)

    # 触控「交互」按钮
    inter = disc(48, "stone1", "steel2", inner="stone2", ring_w=2)
    stamp(inter, icon_exclaim(), 12, 12)
    save(inter, "touch/btn_interact.png", kind="touch", role="btn_interact", display_scale=1,
         display_css_px=48, frame=0,
         anchor={"x": 0, "y": 0, "space": "canvas_px",
                 "note": "左上角；DOM 覆盖层按 flow-ui centerRatio [0.94,0.56] 与显示尺寸 48/96 定位矩形"})


def build() -> None:
    # 图块
    save(make_floor(101), "tiles/floor_a.png", kind="tile", tile="floor", variant="a")
    save(make_floor(202), "tiles/floor_b.png", kind="tile", tile="floor", variant="b")
    save(make_floor(303, moss=True), "tiles/floor_c_moss.png", kind="tile", tile="floor", variant="c_moss")
    save(make_wall_top(), "tiles/wall_top.png", kind="tile", tile="wall_top")
    save(make_wall_front(), "tiles/wall_front.png", kind="tile", tile="wall_front")
    save(make_stairs(), "tiles/stairs_down.png", kind="tile", tile="stairs_down")
    save(make_door(), "tiles/door_closed.png", kind="tile", tile="door_closed")

    # 主角：待机 2 帧、移动 4 帧、攻击 3 帧（24x16，锚点 = 身体格左上）
    save(rows_to_image(hero_frame([], 0)), "hero/hero_idle_0.png", kind="hero", anim="idle", frame=0)
    save(rows_to_image(hero_frame([], 1)), "hero/hero_idle_1.png", kind="hero", anim="idle", frame=1)
    # 走路 4 帧：左腿前跨、双腿分开、右腿前跨、双腿并拢，四个姿态互不相同，
    # 也不与待机帧（默认腿型）重复；不做整体下沉，保证底边留 1 像素透明边。
    walk_poses = [HERO_LEGS_STRIDE_L, HERO_LEGS_WIDE, HERO_LEGS_STRIDE_R, HERO_LEGS_TOGETHER]
    for i, legs in enumerate(walk_poses):
        save(
            rows_to_image(hero_frame(legs, 0)),
            f"hero/hero_walk_{i}.png",
            kind="hero",
            anim="walk",
            frame=i,
        )
    for i in range(3):
        save(
            rows_to_image(hero_attack(i)),
            f"hero/hero_attack_{i}.png",
            kind="hero",
            anim="attack",
            frame=i,
            anchor={"x": 0, "y": 0, "note": "24x16 画布左侧 16 列为主体格，绘制时按主体格左上角对齐"},
        )

    # 敌人（各 2 帧）
    enemies = {
        # 史莱姆两帧整体上移 1 像素：第 0 帧占第 4–13 行、第 1 帧占第 5–14 行，
        # 两帧保持 1 像素位移差，且底边都留 1 像素透明边（规范第 6 节）。
        "slime": (shift_rows(SLIME, -1, TILE), SLIME),
        "bat": (BAT_UP, BAT_DOWN),
        "skeleton": (SKELETON, shift_rows(SKELETON, 1, TILE)),
        "wisp": (WISP, WISP_FLICK),
    }
    for name, (f0, f1) in enemies.items():
        save(rows_to_image(f0), f"enemies/{name}_0.png", kind="enemy", enemy=name, frame=0)
        save(rows_to_image(f1), f"enemies/{name}_1.png", kind="enemy", enemy=name, frame=1)

    # 拾取物
    for name, rows in (("coin", COIN), ("heart", HEART), ("chest", CHEST), ("key", KEY_ITEM)):
        save(rows_to_image(center_rows(rows)), f"pickups/{name}.png", kind="pickup", item=name)

    # HUD
    save(rows_to_image(center_rows(HEART)), "ui/hud_heart_full.png", kind="ui", role="hud_heart_full")
    save(rows_to_image(center_rows(HEART_EMPTY)), "ui/hud_heart_empty.png", kind="ui", role="hud_heart_empty")
    save(make_hp_frame(), "ui/hp_bar_frame.png", kind="ui", role="hp_bar_frame",
         note="64x10，绘制在血条左上角；填充层按当前血量裁剪宽度后叠在同一位置")
    save(make_hp_fill(), "ui/hp_bar_fill.png", kind="ui", role="hp_bar_fill",
         note="64x10 满血宽度，程序按 hp/maxHp 裁剪后绘制")

    # 触控按钮
    base = disc(96, "stone1", "stone3", inner="stone2", ring_w=2)
    stamp(base, KNOB_CROSS, 45, 45)
    save(base, "touch/joystick_base.png", kind="touch", role="joystick_base", display_scale=1, display_css_px=96)
    knob = disc(48, "steel1", "steel2", ring_w=3)
    save(knob, "touch/joystick_knob.png", kind="touch", role="joystick_knob", display_scale=1, display_css_px=48)
    atk = disc(64, "red2", "red3", inner="red1", ring_w=3)
    stamp(atk, icon_sword(), 20, 20)
    save(atk, "touch/btn_attack.png", kind="touch", role="btn_attack", display_scale=1, display_css_px=64)
    dash = disc(64, "cyan1", "cyan2", inner="stone2", ring_w=3)
    stamp(dash, icon_dash(), 20, 20)
    save(dash, "touch/btn_dash.png", kind="touch", role="btn_dash", display_scale=1, display_css_px=64)
    pause = disc(48, "stone2", "stone4", ring_w=3)
    stamp(pause, icon_pause(), 12, 12)
    save(pause, "touch/btn_pause.png", kind="touch", role="btn_pause", display_scale=1, display_css_px=48)

    # F1 扩展素材（#9）
    build_f1()

    # manifest
    OUT.mkdir(parents=True, exist_ok=True)
    doc = {
        "spec": "docs/art/pixel-art-spec.md",
        "baseTile": TILE,
        "canvas": {"width": 320, "height": 180, "tilesX": 20, "tilesY": 11.25},
        "palette": PALETTE,
        "assets": sorted(manifest, key=lambda e: e["path"]),
    }
    (OUT / "manifest.json").write_text(json.dumps(doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    write_asset_list(doc)
    build_preview()


def write_asset_list(doc: dict) -> None:
    """把清单写成 Markdown 表格（docs/art/asset-list.md），数字全部来自 manifest，不手填。"""
    lines = [
        "# 素材清单（自动生成）",
        "",
        "本文件由 `docs/art/tools/gen_pixel_assets.py` 根据 `assets/pixel/manifest.json` 生成，不要手改。",
        f"共 {len(doc['assets'])} 个 PNG；基准格 {doc['baseTile']}x{doc['baseTile']}；"
        f"画布 {doc['canvas']['width']}x{doc['canvas']['height']}（{doc['canvas']['tilesX']}x{doc['canvas']['tilesY']} 格）。",
        "",
        "| 路径 | 宽 | 高 | 类型 | 说明 |",
        "| --- | --- | --- | --- | --- |",
    ]
    for e in doc["assets"]:
        notes = []
        for key in ("tile", "variant", "anim", "enemy", "item", "role"):
            if key in e:
                notes.append(f"{key}={e[key]}")
        if "frame" in e:
            notes.append(f"frame={e['frame']}")
        if "display_css_px" in e:
            notes.append(f"建议显示 {e['display_css_px']}px（素材 {e['width']}px 的 {e.get('display_scale', 1)}×）")
        if "anchor" in e:
            notes.append(e["anchor"]["note"])
        if e.get("note"):
            notes.append(e["note"])
        lines.append(f"| `{e['path']}` | {e['width']} | {e['height']} | {e['kind']} | {'；'.join(notes)} |")
    (ROOT / "docs" / "art" / "asset-list.md").write_text("\n".join(lines) + "\n", encoding="utf-8")


def build_preview() -> None:
    """把全部素材拼成一张预览图，仅供人工检查，不参与运行时。

    每张图在 144x144 的格子里按整数倍放大（最多 4 倍），且不超出格子内圈，
    保证互不遮挡；触控图标单独占最后一行，manifest 里的每一张素材都各占一格、完整可见。
    """
    cell = 144
    pad = 8
    cols = 8
    max_scale = 4
    main = [e for e in manifest if e["kind"] != "touch"]
    touch = [e for e in manifest if e["kind"] == "touch"]
    main_rows = (len(main) + cols - 1) // cols
    rows_n = main_rows + (1 if touch else 0)
    sheet = Image.new("RGBA", (cols * cell, rows_n * cell), HEX["void"] + (255,))
    slots = [(i % cols, i // cols) for i in range(len(main))]
    slots += [(i, main_rows) for i in range(len(touch))]
    for e, (cx_i, cy_i) in zip(main + touch, slots):
        img = Image.open(ROOT / e["path"]).convert("RGBA")
        inner = cell - 2 * pad
        scale = max(1, min(max_scale, inner // max(img.width, img.height)))
        img = img.resize((img.width * scale, img.height * scale), Image.NEAREST)
        x = cx_i * cell + (cell - img.width) // 2
        y = cy_i * cell + (cell - img.height) // 2
        sheet.alpha_composite(img, (x, y))
    PREVIEW.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(PREVIEW, format="PNG")


if __name__ == "__main__":
    build()
    print(f"generated {len(manifest)} png -> {OUT}")
