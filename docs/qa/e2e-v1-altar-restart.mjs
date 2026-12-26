/** #15 专项：#10 已知缺陷「开祭坛→Esc→R 不进 weapon_select」实机复现 / 修复确认。 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require('../../game/node_modules/playwright-core');
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(__dirname, '..', '..');
const out = path.join(repo, 'docs/qa/e2e-v1-shots/desktop');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const URL = process.env.E2E_URL || 'http://127.0.0.1:4173/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ executablePath: EDGE, headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(URL, { waitUntil: 'networkidle' });
await page.waitForFunction(() => Boolean(window.__GAME__) && window.__GAME__.getState().tick > 3, null, { timeout: 25000 });
const snaps = [];
const snap = async (step) => {
  const s = await page.evaluate(() => { const st = window.__GAME__.getState(); return { flow: st.flowState, overlay: st.overlay, altarOpen: st.altarOpen, phase: st.phase }; });
  await page.screenshot({ path: path.join(out, `ALTAR_${step}.png`) });
  snaps.push({ step, ...s });
};
// 进入武器选择 → 开一局 → 真实受击致死
await page.keyboard.press('Enter');
await sleep(150);
await page.keyboard.press('Digit1');
await sleep(240);
await page.evaluate(() => {
  const G = window.__GAME__;
  G.debug.clearEnemies();
  G.debug.setPlayerHp(1);
  G.debug.teleportPlayer(210, 92);
  G.debug.spawnEnemy('slime', 222, 92);
  let n = 0;
  while (G.getState().flowState !== 'death' && n < 1200) { G.debug.stepFrames(1); n++; }
});
await sleep(120);
await snap('1_death');
await page.keyboard.press('KeyA');
await sleep(120);
await snap('2_altar_open');
await page.keyboard.press('Escape');
await sleep(120);
await snap('3_after_esc');
await page.keyboard.press('KeyR');
await sleep(120);
await snap('4_after_r');
const verdict = { url: URL, snaps, errors, pass: snaps[3].flow === 'weapon_select' && errors.length === 0 };
fs.writeFileSync(path.join(out, 'altar_restart.json'), JSON.stringify(verdict, null, 2), 'utf8');
console.log(JSON.stringify(verdict));
await browser.close();
