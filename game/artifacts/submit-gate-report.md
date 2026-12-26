# #10 交单门禁报告

工作区根：C:\Users\29221\works（不是 git 仓库，按文件清单交付，不声明基准提交）

## 门禁实跑（一次 pwsh 会话，2026-12-26 18:53:55 +08:00）

命令（串行，全部在 game 目录内执行）：

1. `node node_modules/typescript/bin/tsc --noEmit`
2. `npm run build`
3. `npm run verify`
4. `node scripts/self-verify-fixes.mjs`

各步进程退出码：tsc 0、build 0、verify 0、self-verify 0。

输出末行：

```
VERIFY=PASS
SELF_VERIFY=PASS (6/6 PASS)
BUILD=PASS
EXIT=0
```

完整输出留档：game/artifacts/final-build.log、game/artifacts/final-verify.log、game/artifacts/final-selfverify.log。

## 关键实测项（摘自 final-verify.log）

- 状态机：states=["title","weapon_select","playing","dying","death","victory"]，overlays=["blessing_draft","pause","pause_settings"]
- 界面：9 屏 66 个元素 id 与 rect 全部与 flow-ui-f1.json 一致
- 素材：SpriteBank total=44, loaded=44, failed=0, missingInManifest=[]
- 死亡慢动作：dying 实测 48 帧（≈0.800s），结算幂等（重复增量 0）
- 祭坛：hp=[20,40,60]、dmg=[25,50,75]、dash=[20,40,60]，3 级后拒购，存档键=eota_save_v1
- 出口门：关门为墙碰撞（西墙碰撞边界 21），清房后四门全开
- 楼梯：落在 (264,92)，appearing 时不可交互，1.0s 后 active，按 E 进入胜利
- 触控：375x667、320x568、844x390 三个参考视口 overlaps=[] outOfBounds=[]，摇杆/攻击/闪避/重开均实测生效
- 运行时错误：flow10 全程 pageerror/console.error = 0；桌面 0 errors

## 改动文件（相对工作区根，全部位于 game 目录内）

- game/src/main.ts
- game/src/game/scene.ts
- game/src/game/renderer.ts
- game/src/game/assets.ts
- game/src/game/blessings.ts
- game/src/game/flowSpec.ts
- game/src/game/flowUi.ts
- game/src/game/persistence.ts
- game/src/ui/touchControls.ts
- game/src/style.css
- game/index.html
- game/scripts/verify.mjs
- game/scripts/flow10.mjs
- game/scripts/content6.mjs
- game/scripts/self-verify-fixes.mjs
- game/README.md

docs/、assets/、project-001/ 未写入。
