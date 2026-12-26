"""#15 两项 manual_playtest 逐帧姿态模板匹配（对照 assets/pixel 原始 16×16 精灵）。"""
import base64
import json
import statistics
from pathlib import Path
from PIL import Image

REPO = Path(__file__).resolve().parents[2]
SHOTS = REPO / 'docs/qa/e2e-v1-shots/manual'


def load_template(rel):
    im = Image.open(REPO / rel).convert('RGBA')
    assert im.size == (16, 16), (rel, im.size)
    return im.load()


def match(crop_bytes, templates, dy_range=(0,)):
    px = list(crop_bytes)
    best = None
    for ti, tmpl in enumerate(templates):
        for dx in range(-2, 3):
            for dy in dy_range:
                total, n = 0, 0
                for y in range(16):
                    for x in range(16):
                        r, g, b, a = tmpl[x, y]
                        if a < 200:
                            continue
                        cx, cy = 2 + x + dx, 2 + y + dy
                        if not (0 <= cx < 20 and 0 <= cy < 20):
                            continue
                        i = (cy * 20 + cx) * 4
                        total += abs(px[i] - r) + abs(px[i + 1] - g) + abs(px[i + 2] - b)
                        n += 1
                err = total / max(1, n)
                if best is None or err < best[0]:
                    best = (round(err, 2), ti, dx, dy)
    return best


def report(name, file, templates, dy_range=(0,), moving_only=False):
    data = json.loads((SHOTS / file).read_text(encoding='utf8'))
    samples = data['samples']
    seq = []
    for s in samples:
        key = 'heroCrop' if name == 'heroWalkFrameSec' else 'enemyCrop'
        if not s.get(key):
            continue
        if moving_only and s['x'] <= 42:
            continue
        err, ti, dx, dy = match(base64.b64decode(s[key]), templates, dy_range)
        seq.append({'tick': s['tick'], 't': s['t'], 'x': s['x'], 'pose': ti, 'err': err, 'dx': dx, 'dy': dy,
                    'state': s.get('enemyState'), 'hurt': s.get('enemyHurt')})
    poses = [r['pose'] for r in seq]
    # 只统计相邻姿态分类真实发生变化的 tick 差
    changes = [i for i in range(1, len(seq)) if seq[i]['pose'] != seq[i - 1]['pose']]
    iv = [seq[i]['tick'] - seq[i - 1]['tick'] for i in changes]
    iv_ms = [round(seq[i]['t'] - seq[i - 1]['t'], 2) for i in changes]
    counts = {p: poses.count(p) for p in sorted(set(poses))}
    print(f'=== {name} cfg={data["cfg"]} frames={len(seq)} switches={len(changes)} pose_counts={counts}')
    print('  switch_ticks=' + ','.join(str(seq[i]['tick']) for i in changes[:40]))
    print('  interval_ticks=' + str(iv[:40]))
    print('  interval_ms=' + str(iv_ms[:40]))
    if len(iv) >= 2:
        print(f'  mean_ticks={statistics.mean(iv):.3f} median_ticks={statistics.median(iv)} '
              f'mean_ms={statistics.mean(iv_ms):.2f} median_ms={statistics.median(iv_ms):.2f}')
    (SHOTS / f'{name}_template_seq.json').write_text(json.dumps(seq, indent=1), encoding='utf8')


hero = [load_template(f'assets/pixel/hero/hero_walk_{i}.png') for i in range(4)]
slime = [load_template(f'assets/pixel/enemies/slime_{i}.png') for i in range(2)]
report('heroWalkFrameSec', 'hero_walk_frames.json', hero, dy_range=(0,), moving_only=True)
report('enemyFrameSec', 'enemy_slime_frames.json', slime, dy_range=(0,))
