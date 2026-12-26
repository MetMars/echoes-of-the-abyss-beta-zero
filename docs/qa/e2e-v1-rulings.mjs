/**
 * #15 D-01..D-06 六项裁定实测（真实 Edge + 真实输入，只读 game/，输出 docs/qa/e2e-v1-rulings.json）。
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
const CONTENT = JSON.parse(fs.readFileSync(path.join(repo, 'docs/design/content-f1.json'), 'utf8').replace(/^\uFEFF/, ''));
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const URL = process.env.E2E_URL || 'http://127.0.0.1:4173/';
const LW = 320, LH = 180;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const center = (r) => [r[0] + r[2] / 2, r[1] + r[3] / 2];
const elRect = (screen, id) => FLOW.ui.screens[screen].elements.find((e) => e.id === id).rect;

const browser = await chromium.launch({ executablePath: EDGE, headless: false, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`console.error: ${m.text()}`); });
const getS = () => page.evaluate(() => window.__GAME__.getState());
const tapLogical = async (lx, ly) => {
  const b = await page.evaluate(() => { const r = document.getElementById('game-canvas').getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; });
  await page.mouse.click(b.left + (lx / LW) * b.width, b.top + (ly / LH) * b.height);
  await sleep(150);
};
const tapScreen = async (screen, id) => tapLogical(...center(elRect(screen, id)));
const out = { url: URL, browser: await browser.version(), startedAt: new Date().toISOString(), checks: [], errors };

try {
  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.__GAME__) && window.__GAME__.getState().tick > 3, null, { timeout: 25000 });
  await page.waitForFunction(() => { const a = window.__GAME__.getState().assets; return a.total > 0 && a.loaded === a.total; }, null, { timeout: 25000 });

  // D-04 标题设置返回落回 title
  await tapScreen('title', 'title_settings_btn');
  await sleep(160);
  let s = await getS();
  const d04Open = { overlay: s.overlay, returnTo: s.settingsReturnTo, backLabel: s.settingsBackLabel, screens: s.activeScreens };
  await tapScreen('pauseSettings', 'settings_back_btn');
  await sleep(160);
  s = await getS();
  const d04 = { ...d04Open, afterBack: { flowState: s.flowState, overlay: s.overlay, screens: s.activeScreens }, pass: d04Open.overlay === 'pause_settings' && d04Open.returnTo === 'title' && s.flowState === 'title' && s.overlay === null };
  out.checks.push({ id: 'D-04', ...d04 });

  // 开始一局，进入游玩
  await page.keyboard.press('Enter');
  await sleep(180);
  await page.keyboard.press('Digit1');
  await sleep(220);
  await page.evaluate(() => { window.__GAME__.debug.setAutoDraftFirst(false); window.__GAME__.debug.clearEnemies(); });
  await sleep(120);

  // D-01 放弃换 10 金
  const b01 = await getS();
  await page.evaluate(() => window.__GAME__.debug.openDraft('common', 'level_up'));
  await sleep(420);
  await tapScreen('blessingDraft', 'draft_decline_btn');
  await sleep(180);
  s = await getS();
  const d01 = {
    before: { gold: b01.gold, blessings: b01.blessings.length, declined: b01.draftsDeclined },
    after: { gold: s.gold, blessings: s.blessings.length, declined: s.draftsDeclined, overlay: s.overlay },
    pass: s.gold === b01.gold + 10 && s.blessings.length === b01.blessings.length && s.draftsDeclined === b01.draftsDeclined + 1 && s.overlay === null,
  };
  out.checks.push({ id: 'D-01', ...d01 });

  // D-03 设置 4 开关（真实输入逐个点击，读取状态）
  await page.keyboard.press('Escape');
  await sleep(180);
  await tapScreen('pause', 'pause_settings_btn');
  await sleep(160);
  const st0 = await getS();
  const beforeSettings = { ...st0.save.settings };
  for (const id of ['settings_music_btn', 'settings_sfx_btn', 'settings_shake_btn', 'settings_aim_btn']) await tapScreen('pauseSettings', id);
  await sleep(160);
  s = await getS();
  const afterSettings = { ...s.save.settings };
  const keys = Object.keys(beforeSettings);
  const changed = keys.filter((k) => beforeSettings[k] !== afterSettings[k]);
  const d03 = {
    overlay: s.overlay, returnTo: s.settingsReturnTo, backLabel: s.settingsBackLabel,
    before: beforeSettings, after: afterSettings, changedKeys: changed,
    pass: s.overlay === 'pause_settings' && s.settingsReturnTo === 'pause' && s.settingsBackLabel === '返回暂停' && changed.length === 4,
  };
  out.checks.push({ id: 'D-03', ...d03 });
  await tapScreen('pauseSettings', 'settings_back_btn');
  await sleep(140);

  // D-02 暂停返回标题不结算印记/局数
  const b02 = await getS();
  await tapScreen('pause', 'pause_title_btn');
  await sleep(180);
  s = await getS();
  const d02 = {
    before: { gold: b02.gold, shards: b02.save.shards, runs: b02.save.records.runs, flowState: b02.flowState },
    after: { shards: s.save.shards, runs: s.save.records.runs, flowState: s.flowState, overlay: s.overlay, screens: s.activeScreens },
    pass: s.flowState === 'title' && s.overlay === null && s.save.shards === b02.save.shards && s.save.records.runs === b02.save.records.runs,
  };
  out.checks.push({ id: 'D-02', ...d02 });

  // D-05 商店房：程序占位 + 数值与 content-f1.json 同源
  await page.keyboard.press('Enter');
  await sleep(160);
  await page.keyboard.press('Digit1');
  await sleep(220);
  await page.evaluate(() => window.__GAME__.debug.enterRoom('R5'));
  await page.evaluate(() => window.__GAME__.debug.stepFrames(90));
  await sleep(160);
  s = await getS();
  const shopItems = CONTENT.templates.find((t) => t.id === 'shop_01')?.shopItems || [];
  const shopState = {
    roomId: s.currentRoomId, roomType: s.room.roomType, templateId: s.room.templateId,
    roomClear: s.roomClear, aliveEnemies: s.aliveEnemies,
    shopItemsSpec: shopItems, shopScreenInSpec: Boolean(FLOW.ui.screens.shop),
  };
  const d05 = {
    ...shopState,
    pass: s.currentRoomId === 'R5' && s.room.roomType === 'shop' && s.room.templateId === 'shop_01'
      && s.roomClear === true && s.aliveEnemies === 0 && shopItems.length === 3 && !shopState.shopScreenInSpec,
  };
  out.checks.push({ id: 'D-05', ...d05 });

  // D-06 精英房：只出现两种精英模板（slime/skeleton_archer）
  await page.evaluate(() => window.__GAME__.debug.enterRoom('R3'));
  await page.evaluate(() => window.__GAME__.debug.stepFrames(120));
  await sleep(160);
  s = await getS();
  const eliteTypes = [...new Set((s.enemies || []).filter((e) => e.alive).map((e) => e.typeId))];
  const eliteBoss = (s.enemies || []).filter((e) => e.alive && e.isElite).map((e) => e.typeId);
  const specTemplates = CONTENT.eliteVariant?.applicableBaseEnemiesF1 || [];
  const d06 = {
    roomId: s.currentRoomId, roomType: s.room.roomType, aliveEnemies: s.aliveEnemies,
    enemyTypes: eliteTypes, eliteEnemyTypes: eliteBoss, specTemplates,
    pass: s.currentRoomId === 'R3' && s.room.roomType === 'elite' && s.aliveEnemies > 0
      && eliteBoss.length >= 1 && eliteBoss.every((t) => specTemplates.includes(t)),
  };
  out.checks.push({ id: 'D-06', ...d06 });

  out.finishedAt = new Date().toISOString();
  out.passCount = out.checks.filter((c) => c.pass).length;
  fs.writeFileSync(path.join(__dirname, 'e2e-v1-rulings.json'), `${JSON.stringify(out, null, 2)}\n`, 'utf8');
  console.log(out.checks.map((c) => `${c.id} PASS=${c.pass}`).join('\n'));
  console.log(`RULINGS pass=${out.passCount}/${out.checks.length} errors=${errors.length}`);
} catch (e) {
  out.error = String(e);
  fs.writeFileSync(path.join(__dirname, 'e2e-v1-rulings.json'), `${JSON.stringify(out, null, 2)}\n`, 'utf8');
  console.error('RULINGS_ERROR', e);
  process.exitCode = 1;
} finally {
  await browser.close();
}
