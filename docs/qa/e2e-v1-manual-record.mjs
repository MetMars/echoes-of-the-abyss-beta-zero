/**
 * #15 两项 manual_playtest（heroWalkFrameSec / enemyFrameSec）60 fps 实机录屏采集。
 * 真实 Edge 窗口 + 真实按键；ffmpeg gdigrab 60 fps 录制，输出 docs/qa/e2e-v1-shots/manual/。
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require('../../game/node_modules/playwright-core');
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(__dirname, '..', '..');
const outDir = path.join(repo, 'docs/qa/e2e-v1-shots/manual');
fs.mkdirSync(outDir, { recursive: true });
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const FFMPEG = 'C:\\Users\\29221\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0.2-full_build\\bin\\ffmpeg.exe';
const URL = process.env.E2E_URL || 'http://127.0.0.1:4173/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch({
  executablePath: EDGE, headless: false,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--window-position=10,10', '--window-size=1296,820'],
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
  document.title = 'QA15-MANUAL-REC';
  window.__GAME__.debug.setAutoDraftFirst(false);
  window.__GAME__.debug.clearEnemies();
});
const rect = await page.evaluate(() => {
  const r = document.getElementById('game-canvas').getBoundingClientRect();
  return { left: r.left, top: r.top, width: r.width, height: r.height, screenX: window.screenX, screenY: window.screenY, outerW: window.outerWidth, outerH: window.outerHeight, innerW: window.innerWidth, innerH: window.innerHeight, dpr: window.devicePixelRatio };
});
console.log(`CANVAS_RECT=${JSON.stringify(rect)}`);

async function record(name, seconds) {
  const file = path.join(outDir, `${name}.mp4`);
  await page.bringToFront();
  const args = ['-hide_banner', '-loglevel', 'error', '-f', 'gdigrab', '-framerate', '60', '-draw_mouse', '0', '-offset_x', '10', '-offset_y', '10', '-video_size', '1296x808', '-i', 'desktop', '-t', String(seconds), '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '18', '-pix_fmt', 'yuv420p', '-y', file];
  const ff = spawn(FFMPEG, args, { stdio: ['ignore', 'pipe', 'pipe'] });
  let stderr = '';
  ff.stderr.on('data', (d) => { stderr += d.toString(); });
  ff.on('error', (e) => { stderr += String(e); });
  console.log(`REC_START ${name} pid=${ff.pid}`);
  await sleep(450); // 等录制器首帧稳定
  return { file, ff, done: new Promise((resolve) => ff.on('close', (code) => resolve({ code, stderr }))) };
}

// A) heroWalkFrameSec：清空敌人，玩家在 y=88 开阔行持续向右跑 2.6 s
await page.evaluate(() => {
  const G = window.__GAME__;
  G.restart(); G.debug.clearEnemies(); G.debug.stepFrames(45); G.debug.teleportPlayer(40, 88);
});
const recA = await record('hero_walk_60fps', 3.4);
console.log('A_KEY_DOWN');
await page.keyboard.down('KeyD');
await sleep(2400);
await page.keyboard.up('KeyD');
console.log('A_KEY_UP');
const walkEnd = await page.evaluate(() => {
  const st = window.__GAME__.getState();
  return { x: st.player.x, y: st.player.y, cfg: st.patternParams.heroWalkFrameSec, flow: st.flowState };
});
const doneA = await recA.done;
console.log(`REC_A code=${doneA.code} file=${recA.file} end=${JSON.stringify(walkEnd)} ${doneA.stderr}`);

// B) enemyFrameSec：只留一只史莱姆在 y=88 行追击，玩家保持距离（不攻击，无闪白）
await page.evaluate(() => {
  const G = window.__GAME__;
  G.restart(); G.debug.clearEnemies(); G.debug.stepFrames(45);
  G.debug.teleportPlayer(60, 88);
  G.debug.spawnEnemy('slime', 240, 88);
});
const recB = await record('enemy_slime_60fps', 4.0);
await sleep(3200);
const enemyEnd = await page.evaluate(() => {
  const st = window.__GAME__.getState();
  return { player: { x: st.player.x, y: st.player.y, hp: st.player.hp }, enemies: st.enemies.map((e) => ({ typeId: e.typeId, x: e.x, y: e.y, state: e.state })), cfg: st.patternParams.enemyFrameSec };
});
const doneB = await recB.done;
console.log(`REC_B code=${doneB.code} file=${recB.file} end=${JSON.stringify(enemyEnd)} ${doneB.stderr}`);

fs.writeFileSync(path.join(outDir, 'capture-meta.json'), JSON.stringify({ rect, walkEnd, enemyEnd, doneA, doneB }, null, 2), 'utf8');
await browser.close();
