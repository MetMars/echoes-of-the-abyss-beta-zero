/**
 * #15 两项 manual_playtest 逐帧采样（真实按键、无头真实浏览器）。
 * 按 #17 判据 measureMethod：桌面端无头可用；因 gdigrab 有焦点丢失与丢帧，
 * 采用判据允许的回退「记录每帧时间戳按帧时间戳差值算」。
 * 每帧保存主角/敌人 20×20 逻辑像素裁剪（base64 RGBA）供原图精灵模板匹配，逐帧判姿态。
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require('../../game/node_modules/playwright-core');
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(__dirname, '..', '..');
const outDir = path.join(repo, 'docs/qa/e2e-v1-shots/manual');
fs.mkdirSync(outDir, { recursive: true });
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const URL = process.env.E2E_URL || 'http://127.0.0.1:4173/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch({
  executablePath: EDGE, headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto(URL, { waitUntil: 'networkidle' });
await page.waitForFunction(() => Boolean(window.__GAME__) && window.__GAME__.getState().tick > 3, null, { timeout: 25000 });
await page.waitForFunction(() => { const a = window.__GAME__.getState().assets; return a.total > 0 && a.loaded === a.total; }, null, { timeout: 25000 });
await page.keyboard.press('Enter');
await sleep(160);
await page.keyboard.press('Digit1');
await sleep(240);
await page.evaluate(() => {
  window.__GAME__.debug.setAutoDraftFirst(false);
  window.__GAME__.debug.clearEnemies();
});

await page.evaluate(() => {
  const c = document.getElementById('game-canvas');
  const ctx = c.getContext('2d');
  const sx = c.width / 320, sy = c.height / 180;
  const crop20 = (cx, cy) => {
    const ox = Math.max(0, Math.min(300, Math.round(cx) - 10));
    const oy = Math.max(0, Math.min(160, Math.round(cy) - 10));
    const d = ctx.getImageData(Math.round(ox * sx), Math.round(oy * sy), Math.round(20 * sx), Math.round(20 * sy)).data;
    const w = Math.round(20 * sx);
    const out = new Uint8Array(20 * 20 * 4);
    for (let y = 0; y < 20; y++) {
      for (let x = 0; x < 20; x++) {
        const i = ((Math.round(y * sy)) * w + Math.round(x * sx)) * 4;
        const j = (y * 20 + x) * 4;
        out[j] = d[i]; out[j + 1] = d[i + 1]; out[j + 2] = d[i + 2]; out[j + 3] = d[i + 3];
      }
    }
    let bin = '';
    for (let i = 0; i < out.length; i++) bin += String.fromCharCode(out[i]);
    return btoa(bin);
  };
  window.__QA15_SAMPLES = [];
  window.__QA15_RUNNING = true;
  const step = () => {
    if (!window.__QA15_RUNNING) return;
    const st = window.__GAME__.getState();
    const e = st.enemies[0];
    window.__QA15_SAMPLES.push({
      tick: st.tick, t: Math.round(performance.now() * 100) / 100,
      x: Math.round(st.player.x * 100) / 100, y: Math.round(st.player.y * 100) / 100,
      heroCrop: crop20(st.player.x, st.player.y),
      enemyCrop: e ? crop20(e.x, e.y) : null,
      enemyState: e ? e.state : null,
      enemyHurt: e ? (e.hurtTimer || 0) : null,
      enemyX: e ? Math.round(e.x * 100) / 100 : null,
    });
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
});

// A) heroWalkFrameSec：清空敌人，玩家在 y=48 开阔行（originY=20，行 1/2 全通）持续向右跑 2.5 s（真实 KeyD）
await page.evaluate(() => {
  const G = window.__GAME__;
  G.restart(); G.debug.clearEnemies(); G.debug.stepFrames(45); G.debug.teleportPlayer(40, 48);
  window.__QA15_SAMPLES = [];
});
await sleep(250);
await page.keyboard.down('KeyD');
await sleep(2500);
await page.keyboard.up('KeyD');
await sleep(100);
const samplesA = await page.evaluate(() => window.__QA15_SAMPLES.slice());
const cfgA = await page.evaluate(() => window.__GAME__.getState().patternParams.heroWalkFrameSec);
fs.writeFileSync(path.join(outDir, 'hero_walk_frames.json'), JSON.stringify({ cfg: cfgA, samples: samplesA }), 'utf8');
console.log(`A samples=${samplesA.length} tickSpan=${samplesA.length ? samplesA[samplesA.length - 1].tick - samplesA[0].tick : 0} xEnd=${samplesA.length ? samplesA[samplesA.length - 1].x : 0} cfg=${cfgA}`);

// B) enemyFrameSec：只留一只史莱姆在 y=48 行追击，玩家保持距离（不攻击，无闪白）
await page.evaluate(() => {
  const G = window.__GAME__;
  G.restart(); G.debug.clearEnemies(); G.debug.stepFrames(45);
  G.debug.teleportPlayer(60, 48);
  G.debug.spawnEnemy('slime', 240, 48);
  window.__QA15_SAMPLES = [];
});
await sleep(3600);
const samplesB = await page.evaluate(() => window.__QA15_SAMPLES.slice());
const cfgB = await page.evaluate(() => window.__GAME__.getState().patternParams.enemyFrameSec);
fs.writeFileSync(path.join(outDir, 'enemy_slime_frames.json'), JSON.stringify({ cfg: cfgB, samples: samplesB }), 'utf8');
console.log(`B samples=${samplesB.length} tickSpan=${samplesB.length ? samplesB[samplesB.length - 1].tick - samplesB[0].tick : 0} cfg=${cfgB}`);

await browser.close();
