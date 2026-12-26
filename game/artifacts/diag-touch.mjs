import { preview } from 'vite';
import { chromium } from 'playwright-core';
import path from 'node:path';
const server = await preview({ root: path.resolve('game'), preview: { port: 0, host: '127.0.0.1' } });
const base = server.resolvedUrls.local[0].replace(/\/$/, '');
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const mctx = await browser.newContext({ viewport: { width: 375, height: 667 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const mp = await mctx.newPage();
await mp.goto(`${base}/?touch=1`, { waitUntil: 'networkidle' });
await mp.waitForFunction(() => Boolean(window.__GAME__));
const info0 = await mp.evaluate(() => { window.__GAME__.restart(); window.__GAME__.debug.stepFrames(5); const s = window.__GAME__.getState(); return { room: s.currentRoomId, weapon: s.weaponId, flow: s.flowState, x: s.player.x, y: s.player.y, fx: s.player.facingX, fy: s.player.facingY, btnAttackHtml: document.getElementById('btn-attack').outerHTML.slice(0,200) }; });
console.log('info0', JSON.stringify(info0));
const cdp = await mctx.newCDPSession(mp);
const baseBox = await mp.locator('#joystick-base').boundingBox();
const jx = baseBox.x + baseBox.width / 2, jy = baseBox.y + baseBox.height / 2, R = baseBox.width * 0.38;
const atkBox = await mp.locator('#btn-attack').boundingBox();
const ax = atkBox.x + atkBox.width / 2, ay = atkBox.y + atkBox.height / 2;
console.log('baseBox', JSON.stringify(baseBox), 'atkBox', JSON.stringify(atkBox));
let stickActive = false, lastSx = jx, lastSy = jy;
const moveStick = async (ux, uy) => {
  const len = Math.hypot(ux, uy);
  const nx = len > 1e-6 ? ux / len : 0, ny = len > 1e-6 ? uy / len : 0;
  lastSx = jx + nx * R; lastSy = jy + ny * R;
  if (!stickActive) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: jx, y: jy, id: 1 }] }); stickActive = true; }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: lastSx, y: lastSy, id: 1 }] });
};
const tapAttack = async () => {
  if (stickActive) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: lastSx, y: lastSy, id: 1 }, { x: ax, y: ay, id: 2 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); stickActive = false;
  } else await mp.touchscreen.tap(ax, ay);
};
const st = () => mp.evaluate(() => { const s = window.__GAME__.getState(); return { r: s.currentRoomId, locked: s.room.locked, ws: s.room.wavesSpawned, cleared: s.room.cleared, phase: s.phase, ov: s.overlay, hp: s.player.hp, x: s.player.x, y: s.player.y, fx: s.player.facingX, fy: s.player.facingY, cd: s.player.attackCooldown, atk: s.stats.attackCount, kills: s.stats.kills, joyX: s.input.joyX, joyY: s.input.joyY, es: s.enemies.filter(e=>e.alive).map(e=>({t:e.typeId,x:Math.round(e.x),y:Math.round(e.y),hp:e.hp})) }; });
const stepN = (n) => mp.evaluate((k) => window.__GAME__.debug.stepFrames(k), n);
for (let i = 0; i < 24; i++) { const c = await st(); if (c.r === 'R1') break; await moveStick(1, (92 - c.y) * 0.03); await stepN(10); }
await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); stickActive = false;
await stepN(45);
console.log('inR1 after warn', JSON.stringify(await st()));
for (let loop = 0; loop < 650; loop++) {
  const s = await st();
  if (loop % 100 === 0) console.log('L'+loop, JSON.stringify(s));
  const es = s.es;
  if (es.length) {
    let best = es[0], bd = 1e9;
    for (const e of es) { const d = Math.hypot(e.x - s.x, e.y - s.y); if (d < bd) { bd = d; best = e; } }
    const ux = (best.x - s.x) / (bd || 1), uy = (best.y - s.y) / (bd || 1);
    const ready = s.cd <= 0.14;
    if (ready || bd > 34) await moveStick(ux, uy);
    else { const radial = bd < 24 ? -0.35 : 0.2; await moveStick(ux * radial - uy, uy * radial + ux); }
    if (s.cd <= 0.06) await tapAttack();
  }
  await stepN(3);
}
await browser.close();
await server.close();



