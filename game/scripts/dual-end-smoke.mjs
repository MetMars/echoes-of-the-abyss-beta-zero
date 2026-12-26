/**
 * #14 双端冒烟：桌面 1280×720 与手机 390×844 各从标题玩到结算界面再回标题。
 * - 真实输入：桌面用键盘；手机用触摸（画布界面按钮 tap、摇杆 CDP 拖动、#btn-attack tap）。
 * - 结算界面用调试接口把生命设为 1 并在身边刷 4 只史莱姆，由真实受击推进到 dying → death（与 flow10 同法）；
 *   真人实机手感验收在 #15。
 * - 全程记录 pageerror / console.error；手机端另核对可见控件两两不重叠、不越出视口。
 * 用法（game 目录，已 npm run build）：node scripts/dual-end-smoke.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { preview } from 'vite';
import { chromium } from 'playwright-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(__dirname, '..');
const repoDir = path.resolve(gameDir, '..');
const artifactsDir = path.join(gameDir, 'artifacts');
fs.mkdirSync(artifactsDir, { recursive: true });

const FLOW = JSON.parse(
  fs.readFileSync(path.join(repoDir, 'docs', 'design', 'flow-ui-f1.json'), 'utf8').replace(/^\uFEFF/, ''),
);
const LW = 320;
const LH = 180;

function findBrowserExecutable() {
  const candidates = [
    process.env.EDGE_PATH,
    process.env.CHROME_PATH,
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error(`未找到可用的 Edge/Chrome 可执行文件，尝试过：${candidates.join(', ')}`);
}

const results = [];
let failed = false;
function record(name, ok, detail) {
  results.push({ name, result: ok ? 'PASS' : 'FAIL', detail });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' - ' + detail : ''}`);
  if (!ok) failed = true;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rectCenter = (r) => [r[0] + r[2] / 2, r[1] + r[3] / 2];
function elRect(screen, id) {
  const el = FLOW.ui.screens[screen].elements.find((e) => e.id === id);
  if (!el) throw new Error(`flow-ui-f1.json 缺少 ${screen}.${id}`);
  return el.rect;
}

async function runViewport(browser, baseUrl, label, ctxOpts) {
  const isTouch = Boolean(ctxOpts.hasTouch);
  const ctx = await browser.newContext(ctxOpts);
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error') errors.push(`console.error: ${m.text()}`); });

  const getS = () => p.evaluate(() => window.__GAME__.getState());
  const canvasBox = () => p.evaluate(() => {
    const r = document.getElementById('game-canvas').getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  });
  const tapLogical = async (lx, ly) => {
    const b = await canvasBox();
    const x = b.left + (lx / LW) * b.width;
    const y = b.top + (ly / LH) * b.height;
    if (isTouch) await p.touchscreen.tap(x, y);
    else await p.mouse.click(x, y);
  };

  // 不带 ?touch= 参数：走自动判定（手机端应自动开触控层，桌面端应自动关）
  await p.goto(baseUrl, { waitUntil: 'networkidle' });
  await p.waitForFunction(() => Boolean(window.__GAME__) && window.__GAME__.getState().tick > 3, null, { timeout: 20000 });
  await p.waitForFunction(() => {
    const a = window.__GAME__.getState().assets;
    return (a.total > 0 && a.loaded === a.total) || a.failedCount > 0;
  }, null, { timeout: 20000 });

  let s = await getS();
  record(`SMOKE_${label}_TITLE_AND_ASSETS`,
    s.flowState === 'title' && s.activeScreens.join(',') === 'title' && s.overlay === null
      && s.assets.failedCount === 0 && s.assets.loaded === s.assets.total,
    `flowState=${s.flowState} screens=${s.activeScreens.join('/')} overlay=${s.overlay} 素材 ${s.assets.loaded}/${s.assets.total} failed=${s.assets.failedCount}`);
  record(`SMOKE_${label}_TOUCH_AUTO`, s.touchControlsVisible === isTouch,
    `触控层自动判定=${s.touchControlsVisible}（期望 ${isTouch}）`);

  // 1) 标题 → 武器选择（真实输入）
  if (isTouch) await tapLogical(...rectCenter(elRect('title', 'title_start_btn')));
  else await p.keyboard.press('Enter');
  s = await getS();
  record(`SMOKE_${label}_TITLE_TO_WEAPON_SELECT`,
    s.flowState === 'weapon_select' && s.activeScreens.includes('weaponSelect'),
    `flowState=${s.flowState} screens=${s.activeScreens.join('/')}`);

  // 2) 武器选择 → 战斗（真实输入）
  const card = FLOW.ui.screens.weaponSelect.elements.find((e) => e.weaponId);
  if (isTouch) await tapLogical(...rectCenter(card.rect));
  else await p.keyboard.press('Digit1');
  s = await getS();
  record(`SMOKE_${label}_WEAPON_SELECT_TO_PLAYING`,
    s.flowState === 'playing' && s.activeScreens.includes('hud') && s.weaponId === card.weaponId && s.overlay === null,
    `flowState=${s.flowState} screens=${s.activeScreens.join('/')} weaponId=${s.weaponId}（期望 ${card.weaponId}）`);

  // 清场，避免真实敌人干扰输入读数或中途弹出三选一
  await p.evaluate(() => {
    const G = window.__GAME__;
    G.debug.setAutoDraftFirst(true);
    G.debug.clearEnemies();
    G.debug.stepFrames(2);
  });

  // 3) 真实输入：移动 + 攻击
  const before = await getS();
  let joyX = null;
  if (isTouch) {
    const cdp = await ctx.newCDPSession(p);
    const baseBox = await p.locator('#joystick-base').boundingBox();
    const jx = baseBox.x + baseBox.width / 2;
    const jy = baseBox.y + baseBox.height / 2;
    await p.touchscreen.tap(jx, jy);
    await sleep(60);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: jx, y: jy, id: 1 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: jx + 36, y: jy, id: 1 }] });
    await sleep(450);
    const mid = await getS();
    joyX = mid.input?.joyX ?? null;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const atkBox = await p.locator('#btn-attack').boundingBox();
    await p.touchscreen.tap(atkBox.x + atkBox.width / 2, atkBox.y + atkBox.height / 2);
    await sleep(250);
  } else {
    await p.keyboard.down('KeyD');
    await sleep(450);
    await p.keyboard.up('KeyD');
    await p.keyboard.press('KeyJ');
    await sleep(250);
  }
  s = await getS();
  const moved = Math.hypot(s.player.x - before.player.x, s.player.y - before.player.y);
  record(`SMOKE_${label}_REAL_INPUT_MOVE_AND_ATTACK`,
    moved > 1 && s.stats.attackCount > before.stats.attackCount,
    `位移=${moved.toFixed(2)}px（${before.player.x.toFixed(1)},${before.player.y.toFixed(1)}→${s.player.x.toFixed(1)},${s.player.y.toFixed(1)}）joyX=${joyX} attackCount ${before.stats.attackCount}→${s.stats.attackCount}`);

  // 4) 布局：可见控件两两不重叠、不越出视口
  const lay = await p.evaluate(() => {
    const ids = ['joystick-base', 'btn-attack', 'btn-dash', 'btn-interact', 'btn-pause', 'btn-touch-toggle', 'btn-restart'];
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const items = [];
    for (const id of ids) {
      const el = document.getElementById(id);
      if (!el) continue;
      const cs = window.getComputedStyle(el);
      const r = el.getBoundingClientRect();
      const visible = r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden';
      if (visible) items.push({ id, left: r.left, top: r.top, right: r.right, bottom: r.bottom });
    }
    const overlaps = [];
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const a = items[i];
        const b = items[j];
        if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) {
          overlaps.push(`${a.id}×${b.id}`);
        }
      }
    }
    const outOfBounds = items
      .filter((r) => r.left < -0.5 || r.top < -0.5 || r.right > vw + 0.5 || r.bottom > vh + 0.5)
      .map((r) => r.id);
    return { ids: items.map((r) => r.id), overlaps, outOfBounds, vw, vh };
  });
  record(`SMOKE_${label}_LAYOUT_NO_OVERLAP`,
    lay.overlaps.length === 0 && lay.outOfBounds.length === 0,
    `视口 ${lay.vw}x${lay.vh} 可见控件=[${lay.ids.join('/')}] 重叠=${JSON.stringify(lay.overlaps)} 越界=${JSON.stringify(lay.outOfBounds)}`);

  // 5) 三选一：真实输入选第 1 张（手机端验证画布按钮可点）
  const draftBefore = await getS();
  await p.evaluate(() => {
    const G = window.__GAME__;
    G.debug.setAutoDraftFirst(false);
    G.debug.openDraft('common', 'level_up');
  });
  await sleep(400); // 越过 0.25s 防误触
  s = await getS();
  const draftOpenOk = s.overlay === 'blessing_draft' && s.activeScreens.includes('blessingDraft');
  if (isTouch) await tapLogical(...rectCenter(elRect('blessingDraft', 'draft_card_1')));
  else await p.keyboard.press('Digit1');
  await sleep(120);
  s = await getS();
  record(`SMOKE_${label}_DRAFT_PICK_BY_INPUT`,
    draftOpenOk && s.overlay === null && s.draftsResolved.length === draftBefore.draftsResolved.length + 1
      && s.blessings.length === draftBefore.blessings.length + 1,
    `弹窗打开=${draftOpenOk} 选后 overlay=${s.overlay} draftsResolved ${draftBefore.draftsResolved.length}→${s.draftsResolved.length} 祝福数 ${draftBefore.blessings.length}→${s.blessings.length}`);

  // 6) 推进到结算界面（真实受击 → dying → death）
  const settle = await p.evaluate(() => {
    const G = window.__GAME__;
    G.debug.setAutoDraftFirst(true);
    G.debug.clearEnemies();
    G.debug.stepFrames(3);
    G.debug.setPlayerHp(1);
    const p0 = G.getState().player;
    const saveBefore = JSON.parse(JSON.stringify(G.getState().save));
    for (const [dx, dy] of [[10, 0], [-10, 0], [0, 10], [0, -10]]) G.debug.spawnEnemy('slime', p0.x + dx, p0.y + dy);
    let frames = 0;
    while (G.getState().flowState !== 'death' && frames < 1200) {
      G.debug.stepFrames(1);
      frames++;
    }
    const st = G.getState();
    return {
      frames, flowState: st.flowState, screens: [...st.activeScreens], overlay: st.overlay,
      settlement: st.lastSettlement,
      shardsDelta: st.save.shards - saveBefore.shards,
      runsDelta: st.save.records.runs - saveBefore.records.runs,
    };
  });
  const gained = settle.settlement ? settle.settlement.shardsGained : -1;
  record(`SMOKE_${label}_REACH_SETTLEMENT`,
    settle.flowState === 'death' && settle.screens.includes('death') && Boolean(settle.settlement)
      && settle.shardsDelta === gained && gained > 0 && settle.runsDelta === 1,
    `步进 ${settle.frames} 帧 flowState=${settle.flowState} screens=${settle.screens.join('/')} overlay=${settle.overlay} 结算=${JSON.stringify(settle.settlement)} 印记入账增量=${settle.shardsDelta}（应=${gained}）局数增量=${settle.runsDelta}`);

  // 7) 结算 → 标题（真实输入）
  if (isTouch) await tapLogical(...rectCenter(elRect('death', 'death_title_btn')));
  else await p.keyboard.press('Escape');
  await sleep(120);
  s = await getS();
  record(`SMOKE_${label}_SETTLEMENT_TO_TITLE`,
    s.flowState === 'title' && s.overlay === null && s.activeScreens.join(',') === 'title',
    `flowState=${s.flowState} screens=${s.activeScreens.join('/')} overlay=${s.overlay}`);

  record(`SMOKE_${label}_NO_RUNTIME_ERRORS`, errors.length === 0, errors.join(' | ') || '0 errors');
  await ctx.close();
}

const report = { startedAt: new Date().toISOString(), browser: '', baseUrl: '', viewports: [], results };

const previewServer = await preview({
  root: gameDir,
  preview: { host: '127.0.0.1', port: 5191, strictPort: false },
  logLevel: 'warn',
});
const address = previewServer.httpServer.address();
const baseUrl = `http://127.0.0.1:${address.port}/`;
report.baseUrl = baseUrl;
console.log(`预览服务已启动: ${baseUrl}`);

const browserPath = findBrowserExecutable();
report.browser = browserPath;
const browser = await chromium.launch({
  executablePath: browserPath,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});

try {
  await runViewport(browser, baseUrl, 'DESKTOP_1280x720', { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  await runViewport(browser, baseUrl, 'PHONE_390x844', {
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true,
  });
} finally {
  await browser.close();
  previewServer.httpServer.close();
}

report.finishedAt = new Date().toISOString();
report.passCount = results.filter((r) => r.result === 'PASS').length;
report.failCount = results.filter((r) => r.result === 'FAIL').length;
fs.writeFileSync(path.join(artifactsDir, 'dual-end-smoke.json'), `${JSON.stringify(report, null, 2)}\n`, 'utf8');

console.log(`SMOKE_SUMMARY pass=${report.passCount} fail=${report.failCount}`);
console.log(`DUAL_END_SMOKE=${failed ? 'FAIL' : 'PASS'}`);
process.exitCode = failed ? 1 : 0;
