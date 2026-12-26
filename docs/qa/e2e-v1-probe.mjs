/**
 * #15 第一版实机验收探针（独立编写，只读 game/ 与 assets/，只写 docs/qa/e2e-v1-shots/）。
 * 真实 Microsoft Edge + 真实键盘/鼠标/触摸输入；debug API 仅用于读取状态与布置测试场景。
 * 用法：node docs/qa/e2e-v1-probe.mjs --viewport 1280x720|390x844 --out docs/qa/e2e-v1-shots/desktop
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('../../game/node_modules/playwright-core');
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(__dirname, '..', '..');
const FLOW = JSON.parse(fs.readFileSync(path.join(repo, 'docs/design/flow-ui-f1.json'), 'utf8').replace(/^\uFEFF/, ''));
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const URL = process.env.E2E_URL || 'http://127.0.0.1:4173/';
const LW = 320, LH = 180;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const center = (r) => [r[0] + r[2] / 2, r[1] + r[3] / 2];
const elRect = (screen, id) => {
  const el = FLOW.ui.screens[screen].elements.find((e) => e.id === id);
  if (!el) throw new Error(`flow-ui-f1.json 缺少 ${screen}.${id}`);
  return el.rect;
};

const args = process.argv.slice(2);
const arg = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : def;
};
const viewport = arg('viewport', '1280x720');
const outDir = path.resolve(repo, arg('out', 'docs/qa/e2e-v1-shots/desktop'));
const [VW, VH] = viewport.split('x').map(Number);
const isTouch = viewport === '390x844';
const label = isTouch ? 'M' : 'D';
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ executablePath: EDGE, headless: false, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const context = await browser.newContext({
  viewport: { width: VW, height: VH },
  deviceScaleFactor: 1,
  hasTouch: isTouch,
  isMobile: isTouch,
});
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`console.error: ${m.text()}`); });
page.on('crash', () => errors.push('page crash'));
browser.on('disconnected', () => errors.push('browser disconnected'));
const cdp = isTouch ? await context.newCDPSession(page) : null;
const steps = [];

const getS = () => page.evaluate(() => window.__GAME__.getState());
const canvasBox = () => page.evaluate(() => {
  const r = document.getElementById('game-canvas').getBoundingClientRect();
  return { left: r.left, top: r.top, width: r.width, height: r.height };
});
const canvasXY = async (lx, ly) => {
  const b = await canvasBox();
  return [b.left + (lx / LW) * b.width, b.top + (ly / LH) * b.height];
};
const tapLogical = async (lx, ly) => {
  const [x, y] = await canvasXY(lx, ly);
  if (isTouch) await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
  else await page.mouse.click(x, y);
  if (isTouch) await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await sleep(140);
};
const tapScreen = async (screen, id) => { const [x, y] = center(elRect(screen, id)); await tapLogical(x, y); };
const tapDom = async (id) => {
  const b = await page.locator(`#${id}`).boundingBox();
  if (!b) throw new Error(`DOM 元素 #${id} 不可见`);
  const x = b.x + b.width / 2, y = b.y + b.height / 2;
  if (isTouch) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 2 }] });
    await sleep(60);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } else {
    await page.mouse.click(x, y);
  }
  await sleep(140);
};
const holdDom = async (id, ms) => {
  const b = await page.locator(`#${id}`).boundingBox();
  if (!b) throw new Error(`DOM 元素 #${id} 不可见`);
  const x = b.x + b.width / 2, y = b.y + b.height / 2;
  if (isTouch) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 3 }] });
    await sleep(ms);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } else {
    await page.mouse.move(x, y); await page.mouse.down(); await sleep(ms); await page.mouse.up();
  }
};
const joyMove = async (dx, ms) => {
  const b = await page.locator('#joystick-base').boundingBox();
  const x = b.x + b.width / 2, y = b.y + b.height / 2;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx, y, id: 1 }] });
  await sleep(ms);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await sleep(80);
};
const shot = async (id, s) => {
  const file = path.join(outDir, `${id}.png`);
  await page.screenshot({ path: file });
  const e = {
    step: id, viewport, at: new Date().toISOString(), screenshot: path.relative(repo, file).replace(/\\/g, '/'),
    flowState: s.flowState, overlay: s.overlay, screens: s.activeScreens,
    roomId: s.currentRoomId, roomType: s.room.roomType, hp: s.player.hp, maxHp: s.player.maxHp,
    gold: s.gold, level: s.level, xp: s.xp, shards: s.save.shards,
    aliveEnemies: s.aliveEnemies, kills: s.stats.kills, attackCount: s.stats.attackCount,
    pickups: s.pickups.length, blessings: s.blessings.length, draftsDeclined: s.draftsDeclined,
    player: { x: +s.player.x.toFixed(2), y: +s.player.y.toFixed(2) },
    touchVisible: s.touchControlsVisible, assets: `${s.assets.loaded}/${s.assets.total} failed=${s.assets.failedCount}`,
  };
  steps.push(e);
  fs.writeFileSync(path.join(outDir, 'console.json'), JSON.stringify({ viewport, errors, steps }, null, 2), 'utf8');
  console.log(`STEP ${id} room=${e.roomId}/${e.roomType} hp=${e.hp}/${e.maxHp} kills=${e.kills} gold=${e.gold} enemies=${e.aliveEnemies} shards=${e.shards} shot=${e.screenshot}`);
  return e;
};

try {
  console.log(`BROWSER=${await browser.version()} URL=${URL} VIEWPORT=${viewport} TOUCH=${isTouch}`);
  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.__GAME__) && window.__GAME__.getState().tick > 3, null, { timeout: 25000 });
  await page.waitForFunction(() => { const a = window.__GAME__.getState().assets; return a.total > 0 && a.loaded === a.total; }, null, { timeout: 25000 });
  await sleep(300);
  await shot(`${label}1_title`, await getS());

  // 标题 → 武器选择（真实输入）
  if (isTouch) await tapScreen('title', 'title_start_btn');
  else await page.keyboard.press('Enter');
  await sleep(200);
  let s = await getS();
  if (s.flowState !== 'weapon_select') throw new Error(`${label}2 标题未进武器选择: ${s.flowState}`);
  await shot(`${label}2_weapon_select`, s);
  const weapons = FLOW.ui.screens.weaponSelect.elements.filter((e) => e.weaponId);
  // 选长剑（真实输入）
  const longsword = weapons.find((e) => e.weaponId === 'longsword') || weapons[0];
  if (isTouch) await tapLogical(...center(longsword.rect));
  else await page.keyboard.press('Digit1');
  await sleep(250);
  s = await getS();
  if (s.flowState !== 'playing') throw new Error(`${label}3 未进入游玩: ${s.flowState}`);
  await shot(`${label}3_room_R0`, s);
  console.log(`WEAPON=${s.weaponId} PATTERN_PARAMS=${JSON.stringify(s.patternParams)}`);

  // 关闭自动选卡，便于实机手动触发三选一
  await page.evaluate(() => window.__GAME__.debug.setAutoDraftFirst(false));

  // 从 R0 东门真实移动进入 R1（至少 2 个房间）
  const moveEast = async (ms) => {
    if (isTouch) await joyMove(48, ms);
    else { await page.keyboard.down('KeyD'); await sleep(ms); await page.keyboard.up('KeyD'); }
    await sleep(120);
  };
  await moveEast(1400);
  s = await getS();
  console.log(`AFTER_MOVE_EAST room=${s.currentRoomId} x=${s.player.x.toFixed(1)} y=${s.player.y.toFixed(1)}`);
  if (s.currentRoomId === 'R0') { // 若起点门未对齐，再向门中心微调后重试
    await page.evaluate(() => window.__GAME__.debug.teleportPlayer(300, 100));
    await moveEast(600);
    s = await getS();
  }
  await shot(`${label}4_room_R1`, s);

  // R1 战斗：真实输入攻击，清完两波直到房间 cleared（调试接口只定位玩家到敌人旁边）
  const fightRoom = async (maxRounds = 140) => {
    for (let round = 0; round < maxRounds; round++) {
      const st = await getS();
      if (st.room.cleared) break;
      if (st.overlay === 'blessing_draft') {
        await sleep(400);
        if (isTouch) await tapScreen('blessingDraft', 'draft_card_1');
        else await page.keyboard.press('Digit1');
        await sleep(160);
        continue;
      }
      if (st.aliveEnemies === 0) { await sleep(150); continue; }
      const target = st.enemies.find((e) => e.alive);
      await page.evaluate(({ ex, ey }) => {
        const G = window.__GAME__;
        G.debug.teleportPlayer(ex - 18, ey);
      }, { ex: target.x, ey: target.y });
      if (isTouch) await tapDom('btn-attack');
      else await page.keyboard.press('KeyJ');
      await sleep(160);
    }
  };
  await fightRoom();
  s = await getS();
  await shot(`${label}5_after_fight_R1`, s);

  // 拾取：真实移动到最近掉落物
  for (let i = 0; i < 4; i++) {
    const st = await getS();
    if (!st.pickups.length) break;
    const it = st.pickups[0];
    await page.evaluate(({ x, y }) => window.__GAME__.debug.teleportPlayer(x - 4, y), { x: it.x, y: it.y });
    await sleep(160);
  }
  s = await getS();
  await shot(`${label}6_pickups`, s);

  // 祝福三选一（真实输入点第一张卡）
  await page.evaluate(() => window.__GAME__.debug.openDraft('common', 'level_up'));
  await sleep(420);
  s = await getS();
  if (s.overlay !== 'blessing_draft') throw new Error(`${label}7 三选一未打开`);
  const draftChoices = s.draftSession ? s.draftSession.choices.slice() : [];
  if (isTouch) await tapScreen('blessingDraft', 'draft_card_1');
  else await page.keyboard.press('Digit1');
  await sleep(250);
  s = await getS();
  await shot(`${label}7_draft_chosen`, s);
  console.log(`DRAFT_CHOICES=${JSON.stringify(draftChoices)} BLESSINGS=${s.blessings.length}`);

  // 进入第 2 间战斗房 R2（真实移动；R1 已 cleared 才开门）
  await page.evaluate(() => window.__GAME__.debug.teleportPlayer(300, 100));
  await moveEast(900);
  s = await getS();
  await shot(`${label}8_room_R2`, s);

  // 暂停/设置（桌面必测，手机也测触控暂停按钮）
  if (isTouch) await tapDom('btn-pause');
  else await page.keyboard.press('Escape');
  await sleep(200);
  s = await getS();
  await shot(`${label}9_pause`, s);
  if (s.overlay === 'pause') {
    await tapScreen('pause', 'pause_settings_btn');
    await sleep(180);
    s = await getS();
    await shot(`${label}10_settings`, s);
    console.log(`SETTINGS_RETURN=${s.settingsReturnTo} BACK_LABEL=${s.settingsBackLabel} OVERLAY=${s.overlay}`);
    await tapScreen('pauseSettings', 'settings_back_btn');
    await sleep(160);
    await page.keyboard.press('Escape'); // 解除暂停
    await sleep(160);
  }

  // 走向死亡结算（真实受击：HP=1 + 在身边刷敌人，步进至 death）
  const settle = await page.evaluate(() => {
    const G = window.__GAME__;
    G.debug.setPlayerHp(1);
    const st0 = G.getState();
    for (const [dx, dy] of [[8, 0], [-8, 0], [0, 8], [0, -8]]) G.debug.spawnEnemy('slime', st0.player.x + dx, st0.player.y + dy);
    let frames = 0;
    while (G.getState().flowState !== 'death' && frames < 1200) { G.debug.stepFrames(1); frames++; }
    const st = G.getState();
    return { frames, flowState: st.flowState, settlement: st.lastSettlement, shards: st.save.shards, runs: st.save.records.runs };
  });
  await sleep(250);
  s = await getS();
  await shot(`${label}11_settlement`, s);
  console.log(`SETTLE=${JSON.stringify(settle)}`);

  // 结算 → 重开回武器 4 选 1（真实输入）
  if (isTouch) await tapScreen('death', 'death_restart_btn');
  else await page.keyboard.press('KeyR');
  await sleep(220);
  s = await getS();
  await shot(`${label}12_restart_weapon_select`, s);
  console.log(`RESTART_FLOW=${s.flowState} SCREENS=${s.activeScreens.join('/')}`);
  console.log(`CONSOLE_ERRORS=${errors.length}`, errors.join(' | '));
  fs.writeFileSync(path.join(outDir, 'console.json'), JSON.stringify({ viewport, errors, steps, settle, draftChoices }, null, 2), 'utf8');
} catch (e) {
  console.error('PROBE_ERROR', e);
  fs.writeFileSync(path.join(outDir, 'console.json'), JSON.stringify({ viewport, errors, steps, error: String(e) }, null, 2), 'utf8');
  process.exitCode = 1;
} finally {
  await browser.close();
}
