# Echoes of the Abyss: Beta Zero

《深渊回响》Beta Zero —— 像素风地牢肉鸽网页游戏，电脑键鼠 / 手机触控都能玩。

**在线玩：<https://metmars.github.io/echoes-of-the-abyss-beta-zero/>**

## 本地打开

- 下载 [`eota-v1-single.html`](eota-v1-single.html)（与 [`index.html`](index.html) 是同一份文件，后者供 GitHub Pages 使用），双击用 Edge / Chrome 打开即可——不需要安装、不需要联网，整个游戏都在这一个 HTML 文件里。
- 手机：把文件传到手机，用系统浏览器打开；如果没有出现触控按钮，在地址后面加 `?touch=1`，或点右上角「触控」按钮。

## 操作

| 动作 | 电脑 | 手机 |
| --- | --- | --- |
| 移动 | WASD / 方向键 | 左下角虚拟摇杆 |
| 攻击 | J 或 Z | 「攻击」按钮 |
| 闪避 | Space / K / Shift | 「闪避」按钮 |
| 交互 | E 或 Enter | 「交互」按钮 |
| 暂停 | Esc 或 P | 「暂停」按钮 |
| 三选一 | 1 / 2 / 3 选卡，R 刷新，X 放弃 | 点卡片 |
| 结算后 | R 或 Enter 再来一局，A 开祭坛 | 点界面按钮 |

## 仓库里有什么

| 路径 | 内容 |
| --- | --- |
| `index.html`、`eota-v1-single.html` | 单文件网页版（236,905 字节，SHA-256 `2a52cbb9…f6773`） |
| `game/` | 工程源码（TypeScript + Vite）、构建与校验脚本、`dist/` 构建产物、交付说明 |
| `docs/` | 设计规格、交付说明、评审与测试记录 |
| `assets/` | 像素素材（原始 PNG） |
| `deliverables/` | 打包交付物：单文件 HTML、dist 压缩包与说明 |
| `project-001/` | 早期工程提案草稿 |

`game/node_modules/`（npm 依赖，约 60 MB）没有上传——需要重新构建时在 `game/` 里先 `npm install` 即可。

## 重新构建与校验

```powershell
cd game
npm install
npm run build
npm run verify
node scripts/dual-end-smoke.mjs
node scripts/self-verify-fixes.mjs
```

## 说明

- 已知限制、数值占位与实测记录见 [`docs/delivery/single-html-v1.md`](docs/delivery/single-html-v1.md)、[`game/README.md`](game/README.md) 和 [`game/DELIVERY-v1.md`](game/DELIVERY-v1.md)。
- 存档保存在浏览器 localStorage 的 `eota_save_v1` 键；换浏览器 / 换设备不会同步。