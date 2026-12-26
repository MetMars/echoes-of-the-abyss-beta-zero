/**
 * #15 十二键实机调校判据独立测量（按 docs/design/tuning-playtest-criteria-v1.md 口径，不调用 game/scripts/verify.mjs）。
 * 只用 window.__GAME__.getState() / debug 接口布置与逐帧采样；只读 game/，输出 docs/qa/e2e-v1-criteria.json。
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require('../../game/node_modules/playwright-core');
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(__dirname, '..', '..');
const DOC = fs.readFileSync(path.join(repo, 'docs/design/tuning-playtest-criteria-v1.md'), 'utf8');
const criteria = {};
for (const m of DOC.matchAll(/```json\s*(\{[\s\S]*?\})\s*```/g)) {
  const o = JSON.parse(m[1]);
  if (o.key) criteria[o.key] = o;
}
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const URL = process.env.E2E_URL || 'http://127.0.0.1:4173/';

const browser = await chromium.launch({ executablePath: EDGE, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`console.error: ${m.text()}`); });

const out = { url: URL, browser: await browser.version(), startedAt: new Date().toISOString(), criteriaCount: Object.keys(criteria).length, measurements: [], errors };
const add = (key, value, unit, verdict, details) => {
  const c = criteria[key];
  const rec = {
    key, designValue: c?.value, value, unit, verdict, passBand: c?.passBand, tuneRange: c?.tuneRange,
    automation: c?.automation?.level, details,
  };
  out.measurements.push(rec);
  console.log(`CRITERION ${key} measured=${value} ${unit} verdict=${verdict} details=${JSON.stringify(details).slice(0, 260)}`);
};
const classify = (key, measured, extraPass = true, redesign = false) => {
  const c = criteria[key];
  const band = c.passBand;
  const inside = measured >= band.min - 1e-9 && measured <= band.max + 1e-9;
  if (inside && extraPass) return '通过';
  if (redesign) return '需改设计';
  return '需调值';
};
const median = (arr) => {
  const a = [...arr].sort((x, y) => x - y);
  if (!a.length) return NaN;
  const mid = a.length >> 1;
  return a.length % 2 ? a[mid] : (a[mid - 1] + a[mid]) / 2;
};

try {
  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.__GAME__) && window.__GAME__.getState().tick > 3, null, { timeout: 25000 });
  await page.waitForFunction(() => { const a = window.__GAME__.getState().assets; return a.total > 0 && a.loaded === a.total; }, null, { timeout: 25000 });
  await page.keyboard.press('Enter');
  await page.waitForTimeout(150);
  await page.keyboard.press('Digit1');
  await page.waitForTimeout(200);
  const loadedParams = await page.evaluate(() => window.__GAME__.getState().patternParams);
  out.loadedParams = loadedParams;

  // 3.1 slimeLungeTriggerPx：二分 d_crit + 前摇时长/静止 + 隔墙
  const r31 = await page.evaluate(() => {
    const G = window.__GAME__;
    const step = (n) => G.debug.stepFrames(n);
    const reset = () => { G.restart(); G.debug.clearEnemies(); step(45); };
    const trial = (d, y) => {
      reset();
      let eid = G.debug.spawnEnemy('slime', 150, y);
      let e = G.getState().enemies.find((x) => x.id === eid);
      G.debug.teleportPlayer(150 - d, y);
      step(1);
      e = G.getState().enemies.find((x) => x.id === eid);
      return { state: e?.state, windup: e?.state === 'windup', cooldown: e?.cooldownTimer, hp: G.getState().player.hp };
    };
    // 找横向开阔走廊：y=100 先试
    let lo = 36, hi = 60, trig = lo, notrig = hi, discarded = 0;
    for (let i = 0; i < 10 && hi - lo > 0.125; i++) {
      const mid = (lo + hi) / 2;
      const t = trial(mid, 100);
      if (t.windup) { trig = mid; lo = mid; } else { notrig = mid; hi = mid; }
    }
    const near = [47.95, 48.05].map((d) => trial(d, 100).windup);
    // 前摇 0.40s 时长与位移：触发后连续采样，直至离开 windup
    reset();
    let eid = G.debug.spawnEnemy('slime', 150, 100);
    G.debug.teleportPlayer(150 - 47.95, 100);
    step(1);
    const x0 = G.getState().enemies.find((x) => x.id === eid).x;
    let windupTicks = 0;
    for (let k = 0; k < 40; k++) {
      const e = G.getState().enemies.find((x) => x.id === eid);
      if (!e || e.state !== 'windup') break;
      windupTicks++;
      step(1);
    }
    const xEnd = G.getState().enemies.find((x) => x.id === eid)?.x ?? x0;
    return { dCrit: (notrig + trig) / 2, notrig, trig, nearStrictLt: near[0] === true && near[1] === false, windupTicks, windupMovePx: Math.abs(xEnd - x0), discarded };
  });
  const v31 = classify('slimeLungeTriggerPx', r31.dCrit, r31.nearStrictLt && r31.windupTicks >= 23 && r31.windupTicks <= 25 && r31.windupMovePx < 0.01);
  add('slimeLungeTriggerPx', +r31.dCrit.toFixed(4), 'px', v31, r31);

  // 3.2 + 3.3 batSineAmplitudePx / batSineFreqHz（同一组 chase 采样）
  const r32 = await page.evaluate(() => {
    const G = window.__GAME__;
    G.restart(); G.debug.clearEnemies(); G.debug.stepFrames(45);
    G.debug.teleportPlayer(132, 100);
    const eid = G.debug.spawnEnemy('bat', 248, 100);
    const pts = [];
    for (let k = 0; k < 600; k++) {
      const st = G.getState();
      const e = st.enemies.find((x) => x.id === eid);
      if (!e) break;
      if (e.state !== 'chase') break;
      const p = st.player;
      pts.push({ t: k, ex: e.x, ey: e.y, py: p.y, px: p.x });
      G.debug.stepFrames(1);
    }
    // 线性去趋势
    const n = pts.length;
    const lat = pts.map((q) => q.ey - q.py);
    const meanT = (n - 1) / 2, meanL = lat.reduce((a, b) => a + b, 0) / n;
    let num = 0, den = 0;
    for (let i = 0; i < n; i++) { num += (i - meanT) * (lat[i] - meanL); den += (i - meanT) ** 2; }
    const slope = den ? num / den : 0;
    const det = lat.map((v, i) => v - (meanL + slope * (i - meanT)));
    const amp = (Math.max(...det) - Math.min(...det)) / 2;
    const crosses = [];
    for (let i = 0; i < n - 1; i++) {
      if (det[i] * det[i + 1] < 0) crosses.push(i + det[i] / (det[i] - det[i + 1]));
    }
    const gaps = crosses.slice(1).map((c, i) => c - crosses[i]);
    const gapMed = median(gaps);
    const freq = 1 / (2 * gapMed * (1 / 60));
    const steps = pts.slice(1).map((q, i) => Math.hypot(q.ex - pts[i].ex, q.ey - pts[i].ey));
    return { chaseTicks: n, amp, freq, crosses: crosses.length, gapSamples: gaps.length, gapMed, maxStep: Math.max(...steps, 0) };
    function median(a) { const s = [...a].sort((x, y) => x - y); return s.length ? (s.length % 2 ? s[(s.length >> 1)] : (s[(s.length >> 1) - 1] + s[s.length >> 1]) / 2) : NaN; }
  });
  add('batSineAmplitudePx', +r32.amp.toFixed(4), 'px', classify('batSineAmplitudePx', r32.amp, r32.chaseTicks >= 40), r32);
  add('batSineFreqHz', +r32.freq.toFixed(4), 'Hz', classify('batSineFreqHz', r32.freq, r32.crosses >= 4 && r32.gapSamples >= 3 && r32.maxStep < 6), r32);

  // 3.4 meleeWindupSec（5 次，KeyJ 注入）
  const r34 = await page.evaluate(() => {
    const G = window.__GAME__;
    const key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
    const trials = [];
    for (let t = 0; t < 5; t++) {
      G.restart(); G.debug.clearEnemies(); G.debug.stepFrames(45);
      key('keydown', 'KeyD'); G.debug.stepFrames(1); key('keyup', 'KeyD');
      const p = G.getState().player;
      const eid = G.debug.spawnEnemy('slime', p.x + 30, p.y);
      G.debug.stepFrames(1);
      const hp0 = G.getState().enemies.find((e) => e.id === eid).hp;
      let dTicks = null, windup = null;
      key('keydown', 'KeyJ');
      for (let k = 0; k <= 10; k++) {
        G.debug.stepFrames(1);
        if (k === 0) key('keyup', 'KeyJ');
        const st = G.getState();
        const e = st.enemies.find((x) => x.id === eid);
        if (k === 0) windup = st.player.attackWindupTimer;
        if (e && e.hp < hp0) { dTicks = k; break; }
      }
      trials.push({ dTicks, windupAt0: windup });
    }
    return { trials, maxDTicks: Math.max(...trials.map((x) => x.dTicks ?? 99)) };
  });
  const v34 = classify('meleeWindupSec', r34.maxDTicks / 60, r34.trials.every((t) => t.dTicks === 0 && t.windupAt0 <= 1e-9));
  add('meleeWindupSec', +(r34.maxDTicks / 60).toFixed(6), 's', v34, r34);

  // 3.5 meleeSlashEffectSec
  const r35 = await page.evaluate(() => {
    const G = window.__GAME__;
    const key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
    G.restart(); G.debug.clearEnemies(); G.debug.stepFrames(45);
    key('keydown', 'KeyD'); G.debug.stepFrames(1); key('keyup', 'KeyD');
    const samples = [];
    key('keydown', 'KeyJ');
    for (let k = 0; k < 12; k++) {
      G.debug.stepFrames(1);
      if (k === 0) key('keyup', 'KeyJ');
      const st = G.getState();
      samples.push({ k, dur: st.player.attackAnimDuration, timer: st.player.attackTimer, slashes: st.activeSlashes });
    }
    const L = samples[0].dur;
    const Nslash = samples.filter((s) => s.slashes > 0).length;
    const active = samples.filter((s) => s.timer > 0);
    const N1 = active.filter((s) => 1 - s.timer / L < 0.25).length;
    const N2 = active.filter((s) => { const r = 1 - s.timer / L; return r >= 0.25 && r < 0.5; }).length;
    const N3 = active.filter((s) => 1 - s.timer / L >= 0.5).length;
    const zeroTick = samples.find((s) => s.timer === 0)?.k ?? null;
    return { L, Nslash, N1, N2, N3, zeroTick, samples };
  });
  const v35 = classify('meleeSlashEffectSec', r35.L, Math.abs(r35.L - 0.12) <= 1e-6 && r35.Nslash >= 6 && r35.Nslash <= 8 && r35.N1 >= 1 && r35.N1 <= 2 && r35.N2 >= 1 && r35.N2 <= 2 && r35.N3 >= 3 && r35.N3 <= 5 && r35.N3 > r35.N1 && (r35.zeroTick === 7 || r35.zeroTick === 8));
  add('meleeSlashEffectSec', +r35.L.toFixed(6), 's', v35, { L: r35.L, Nslash: r35.Nslash, N1: r35.N1, N2: r35.N2, N3: r35.N3, zeroTick: r35.zeroTick });

  // 3.6 knockbackDurationSec（对照组/实验组差分）
  const r36 = await page.evaluate(() => {
    const G = window.__GAME__;
    const key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
    const run = (attack) => {
      G.restart(); G.debug.clearEnemies(); G.debug.stepFrames(45);
      key('keydown', 'KeyD'); G.debug.stepFrames(1); key('keyup', 'KeyD');
      G.debug.teleportPlayer(140, 100);
      const eid = G.debug.spawnEnemy('slime', 180, 100);
      const xs = [];
      for (let k = 0; k <= 15; k++) {
        if (attack && k === 0) { key('keydown', 'KeyJ'); G.debug.stepFrames(1); key('keyup', 'KeyJ'); }
        else G.debug.stepFrames(1);
        const e = G.getState().enemies.find((x) => x.id === eid);
        xs.push(e ? e.x : NaN);
      }
      return xs;
    };
    const ctrl = run(false), hit = run(true);
    const D = hit.map((x, k) => (x - hit[0]) - (ctrl[k] - ctrl[0]));
    let kLast = -1;
    for (let k = 1; k < D.length; k++) if (D[k] - D[k - 1] > 0.12) kLast = k;
    return { Teff: kLast / 60, kLast, Dmax: Math.max(...D), ctrl0: ctrl[0], hit0: hit[0], D: D.map((v) => +v.toFixed(3)), cfg: G.getState().patternParams.knockbackDurationSec };
  });
  const v36 = classify('knockbackDurationSec', r36.Teff, Math.abs(r36.cfg - 0.12) <= 1e-6 && r36.Dmax >= 3.0 && r36.Dmax <= 6.6);
  add('knockbackDurationSec', +r36.Teff.toFixed(4), 's', v36, r36);

  // 3.7 meleeComboResetSec（空挥二分）
  const r37 = await page.evaluate(() => {
    const G = window.__GAME__;
    const key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
    const swing = () => { key('keydown', 'KeyJ'); G.debug.stepFrames(1); key('keyup', 'KeyJ'); };
    const trial = (waitTicks) => {
      G.restart(); G.debug.clearEnemies(); G.debug.stepFrames(50);
      swing(); G.debug.stepFrames(26); swing();
      G.debug.stepFrames(waitTicks);
      swing();
      return G.getState().player.lastComboMult;
    };
    let kc = null, prevMult = null;
    for (let w = 45; w <= 75; w++) {
      const m = trial(w);
      if (m < 1.2) { kc = w; prevMult = trial(w - 1); break; }
    }
    return { kc, Test: (kc + 0.5) / 60, multBefore: prevMult, multAt: trial(kc) };
  });
  const v37 = classify('meleeComboResetSec', r37.Test, r37.multBefore >= 1.2 && r37.multAt < 1.2);
  add('meleeComboResetSec', +r37.Test.toFixed(4), 's', v37, r37);

  // 3.8 projectileRadiusPx（25 次法向偏移扫描）
  const r38 = await page.evaluate(() => {
    const G = window.__GAME__;
    const results = [];
    const playerRadius = 5;
    for (let i = 0; i <= 24; i++) {
      const d = 5 + i * 0.25;
      G.restart(); G.debug.clearEnemies(); G.debug.stepFrames(45);
      G.debug.teleportPlayer(80, 100);
      const eid = G.debug.spawnEnemy('skeleton_archer', 200, 100);
      let arrow = null;
      for (let k = 0; k < 400 && !arrow; k++) {
        G.debug.stepFrames(1);
        const st = G.getState();
        const pr = st.projectiles.find((p) => p.ownerType === 'skeleton_archer' && p.vx < -10);
        if (pr) arrow = pr;
      }
      if (!arrow) { results.push({ d, status: 'no_arrow' }); continue; }
      const vlen = Math.hypot(arrow.vx, arrow.vy);
      const u = [arrow.vx / vlen, arrow.vy / vlen], n = [-u[1], u[0]];
      G.debug.teleportPlayer(arrow.x + 14 * u[0] + d * n[0], arrow.y + 14 * u[1] + d * n[1]);
      let hit = false, vanishedEarly = false;
      for (let k = 0; k < 10; k++) {
        G.debug.stepFrames(1);
        const st = G.getState();
        if (st.player.hp < 100 || st.recentPlayerHitEvents.length > 0) { hit = true; break; }
        if (!st.projectiles.some((p) => p.id === arrow.id)) { vanishedEarly = true; break; }
      }
      results.push({ d: +d.toFixed(2), hit, vanishedEarly });
    }
    const valid = results.filter((r) => !r.vanishedEarly && r.status !== 'no_arrow');
    const hits = valid.filter((r) => r.hit).map((r) => r.d);
    const misses = valid.filter((r) => !r.hit).map((r) => r.d);
    const dHitMax = Math.max(...hits), dMissMin = Math.min(...misses);
    const monotone = valid.every((r) => r.d <= dHitMax ? r.hit : true) && valid.every((r) => r.d >= dMissMin ? !r.hit : true);
    return { trials: results.length, valid: valid.length, discarded: results.length - valid.length, dHitMax, dMissMin, DhitEst: (dHitMax + dMissMin) / 2, rEst: (dHitMax + dMissMin) / 2 - playerRadius, monotone, cfg: G.getState().patternParams.projectileRadiusPx };
  });
  const v38 = classify('projectileRadiusPx', r38.rEst, r38.monotone && Math.abs(r38.cfg - 3) <= 1e-6);
  add('projectileRadiusPx', +r38.rEst.toFixed(4), 'px', v38, r38);

  // 3.9 swordWaveSpeedPx
  const r39 = await page.evaluate(() => {
    const G = window.__GAME__;
    const key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
    G.restart(); G.debug.clearEnemies(); G.debug.stepFrames(45);
    const cfg = G.getState().patternParams.swordWaveSpeedPx;
    const granted = G.debug.grantBlessing('r_sword_wave', 1);
    G.debug.teleportPlayer(60, 100);
    key('keydown', 'KeyD'); G.debug.stepFrames(1); key('keyup', 'KeyD');
    key('keydown', 'KeyJ'); G.debug.stepFrames(1); key('keyup', 'KeyJ');
    let st = G.getState();
    let pr = st.projectiles.find((p) => p.ownerType === 'sword_wave');
    const samples = [];
    if (pr) {
      for (let k = 0; k < 40; k++) {
        st = G.getState();
        pr = st.projectiles.find((p) => p.id === pr.id);
        if (!pr) break;
        samples.push({ x: pr.x, y: pr.y, vx: pr.vx, vy: pr.vy });
        G.debug.stepFrames(1);
      }
    }
    const speeds = samples.map((s) => Math.hypot(s.vx, s.vy));
    const steps = samples.slice(1).map((s, i) => Math.hypot(s.x - samples[i].x, s.y - samples[i].y));
    const v = speeds.length ? speeds.sort((a, b) => a - b)[speeds.length >> 1] : NaN;
    const sSorted = [...steps].sort((a, b) => a - b);
    const sMed = sSorted.length ? (sSorted.length % 2 ? sSorted[sSorted.length >> 1] : (sSorted[(sSorted.length >> 1) - 1] + sSorted[sSorted.length >> 1]) / 2) : NaN;
    const sMax = Math.max(...steps, 0);
    const Nstep = samples.length;
    return { cfg, granted, v, sMed, sMax, Nstep, Samples: samples.length, first: samples[0], last: samples[samples.length - 1] };
  });
  const v39 = classify('swordWaveSpeedPx', r39.v, r39.granted && r39.sMed >= 5.4 && r39.sMed <= 5.6 && r39.sMax < 6 && r39.Nstep >= 19 && r39.Nstep <= 21);
  add('swordWaveSpeedPx', +r39.v.toFixed(4), 'px/s', v39, r39);

  // 3.10 heroIdleFrameSec（24×24 局部像素哈希）
  const r310 = await page.evaluate(() => {
    const G = window.__GAME__;
    G.restart(); G.debug.clearEnemies(); G.debug.stepFrames(45);
    G.debug.teleportPlayer(160, 100);
    const main = document.querySelector('canvas');
    const off = document.createElement('canvas'); off.width = 24; off.height = 24;
    const octx = off.getContext('2d', { willReadFrequently: true });
    const p0 = G.getState().player;
    const hash = () => {
      octx.clearRect(0, 0, 24, 24);
      octx.drawImage(main, Math.round(p0.x) - 12, Math.round(p0.y) - 12, 24, 24, 0, 0, 24, 24);
      const d = octx.getImageData(0, 0, 24, 24).data;
      let h = 2166136261;
      for (let i = 0; i < d.length; i++) { h ^= d[i]; h = Math.imul(h, 16777619) >>> 0; }
      return h;
    };
    const hashes = [];
    for (let k = 0; k < 150; k++) { G.debug.stepFrames(1); hashes.push(hash()); }
    const gaps = [];
    let prevChange = null;
    for (let k = 3; k < hashes.length; k++) {
      if (hashes[k] !== hashes[k - 1]) {
        if (prevChange !== null) gaps.push(k - prevChange);
        prevChange = k;
      }
    }
    const sorted = [...gaps].sort((a, b) => a - b);
    const med = sorted.length ? (sorted.length % 2 ? sorted[sorted.length >> 1] : (sorted[(sorted.length >> 1) - 1] + sorted[sorted.length >> 1]) / 2) : NaN;
    const inBand = gaps.filter((g) => g >= 29 && g <= 31).length / Math.max(gaps.length, 1);
    return { changes: gaps.length, medTicks: med, T: med / 60, inBandRatio: +inBand.toFixed(4), gaps, canvas: `${main.width}x${main.height}`, cfg: G.getState().patternParams.heroIdleFrameSec };
  });
  const v310 = classify('heroIdleFrameSec', r310.T, r310.changes >= 4 && r310.inBandRatio >= 0.9 && Math.abs(r310.cfg - 0.5) <= 1e-6);
  add('heroIdleFrameSec', +r310.T.toFixed(4), 's', v310, r310);

  // 两项 manual_playtest：只核对程序加载值，不预设实测结论
  for (const k of ['heroWalkFrameSec', 'enemyFrameSec']) {
    const c = criteria[k];
    add(k, loadedParams[k], 's', '需人工试玩', {
      loadedValue: loadedParams[k], designValue: c.value, passBand: c.passBand, tuneRange: c.tuneRange,
      reason: '按 #17 判据文档标记为 manual_playtest，须由 60 fps 实机录屏拆帧人工观察，自动脚本不预设结论',
    });
  }

  out.finishedAt = new Date().toISOString();
  out.passCount = out.measurements.filter((m) => m.verdict === '通过').length;
  out.tuneCount = out.measurements.filter((m) => m.verdict === '需调值').length;
  out.redesignCount = out.measurements.filter((m) => m.verdict === '需改设计').length;
  out.manualCount = out.measurements.filter((m) => m.verdict === '需人工试玩').length;
  fs.writeFileSync(path.join(__dirname, 'e2e-v1-criteria.json'), `${JSON.stringify(out, null, 2)}\n`, 'utf8');
  console.log(`CRITERIA_SUMMARY pass=${out.passCount} tune=${out.tuneCount} redesign=${out.redesignCount} manual=${out.manualCount} errors=${errors.length}`);
} catch (e) {
  out.error = String(e);
  fs.writeFileSync(path.join(__dirname, 'e2e-v1-criteria.json'), `${JSON.stringify(out, null, 2)}\n`, 'utf8');
  console.error('CRITERIA_ERROR', e);
  process.exitCode = 1;
} finally {
  await browser.close();
}
