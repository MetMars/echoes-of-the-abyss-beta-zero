# -*- coding: utf-8 -*-
"""已验收 37 个 PNG 的哈希基线比对（#9 用）。

基线文件：docs/art/accepted-37-baseline.json（#9 开工前建立，#3 验收通过的 37 个 PNG）。
运行：python docs/art/tools/check_baseline.py
退出码：0 = 差异 0 项；1 = 有差异、文件缺失或基线缺失。
"""
from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
BASELINE = ROOT / "docs" / "art" / "accepted-37-baseline.json"


def main() -> int:
    if not BASELINE.is_file():
        print(f"基线文件不存在：{BASELINE}")
        return 1
    doc = json.loads(BASELINE.read_text(encoding="utf-8"))
    diffs: list[str] = []
    for item in doc["files"]:
        path = ROOT / item["path"]
        if not path.is_file():
            diffs.append(f"{item['path']}: 文件缺失")
            continue
        data = path.read_bytes()
        sha = hashlib.sha256(data).hexdigest()
        if sha != item["sha256"]:
            diffs.append(f"{item['path']}: 哈希 {sha[:16]} 与基线 {item['sha256'][:16]} 不同")
        elif len(data) != item["bytes"]:
            diffs.append(f"{item['path']}: 字节数 {len(data)} 与基线 {item['bytes']} 不同")
    print(f"基线条目 {len(doc['files'])} 个，差异 {len(diffs)} 项")
    for d in diffs:
        print("DIFF " + d)
    return 1 if diffs else 0


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:  # noqa: BLE001
        pass
    sys.exit(main())
