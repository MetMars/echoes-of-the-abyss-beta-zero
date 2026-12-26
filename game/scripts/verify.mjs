/**
 * 自动化实测脚本（只依赖本地已安装的 Edge/Chrome 与 Vite 预览服务，不下载浏览器）。
 * 本版对应任务「#5 战斗与敌人系统：F1 首批敌人 AI 与正式战斗数值接入」，覆盖：
 *  A. 静态同源检查：tuning.ts 从 docs/design/tuning-v0.1.json 读取；代码里无第二份数值兜底；
 *  B. 像素画布、固定时间步（1/60）、运行期零报错；
 *  C. 运行期数值快照与 tuning JSON 逐字段比对（玩家/长剑/缺口参数）；
 *  D. 玩家：移速、墙体碰撞、近战距离与扇形（正面命中/背面不命中）、攻击间隔 0.42s 与连招 1/1/1.3、
 *     1.0s 断招重置、闪避时长/无敌/冷却；
 *  E. 敌人 AI 确定性逐帧回放（debug.stepFrames）：史莱姆扑击、蝙蝠正弦咬击、骸骨射手走位/横移/射箭；
 *  F. 受击无敌窗口（0.6s 内第二击不掉血）、死亡后不响应输入、R 键重开；
 *  G. 真实键盘击杀 → 掉落（经验 4 / 金币 1）→ 清房磁吸拾取；
 *  H. 手机触控：多视口布局、真实触摸拖动摇杆、多指攻击、触控闪避/重开。
 * 输出：控制台逐项 PASS/FAIL + game/artifacts/verify-report.json + 实测截图；全部通过才退出码 0。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { preview } from 'vite';
import { chromium } from 'playwright-core';
import { runContent6Checks } from './content6.mjs';
import { runFlow10Checks } from './flow10.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(__dirname, '..');
const repoDir = path.resolve(gameDir, '..');
const artifactsDir = path.join(gameDir, 'artifacts');
fs.mkdirSync(artifactsDir, { recursive: true });

// 与运行时同源的 JSON 文件（测试侧直接读它作为期望值，不在脚本里另抄一份数值）
const TUNE = JSON.parse(
  fs.readFileSync(path.join(repoDir, 'docs', 'design', 'tuning-v0.1.json'), 'utf8').replace(/^\uFEFF/, ''),
);
const P = (key) => TUNE.player[key].value;
const LS = TUNE.weapons.find((w) => w.id === 'longsword');
const EN = Object.fromEntries(TUNE.enemies.map((e) => [e.id, e]));
const DT = 1 / 60;

/**
 * 增补数值（#11 / #13 已验收）：测试侧直接读两份增补 JSON 作为期望值，脚本里不另抄一份数值。
 * 增补一 params[].amount（11 项）+ 增补二 addendum2Entries[].entryValue（swordWaveSpeedPx）。
 */
const ADDENDUM_1 = JSON.parse(
  fs.readFileSync(path.join(repoDir, 'docs', 'design', 'tuning-v0.1-addendum.json'), 'utf8').replace(/^\uFEFF/, ''),
);
const ADDENDUM_2 = JSON.parse(
  fs.readFileSync(path.join(repoDir, 'docs', 'design', 'tuning-v0.1-addendum-2.json'), 'utf8').replace(/^\uFEFF/, ''),
);
const GAP_PARAMS = Object.freeze({
  ...Object.fromEntries(ADDENDUM_1.params.map((p) => [p.key, p.amount])),
  ...Object.fromEntries(ADDENDUM_2.addendum2Entries.map((e) => [e.entryKey, e.entryValue])),
});
/** 每个键应来自哪一份增补文件 */
const GAP_PARAM_SOURCES = Object.freeze({
  ...Object.fromEntries(ADDENDUM_1.params.map((p) => [p.key, 'tuning-v0.1-addendum.json'])),
  ...Object.fromEntries(ADDENDUM_2.addendum2Entries.map((e) => [e.entryKey, 'tuning-v0.1-addendum-2.json'])),
});
/** 增补一里 provisional=true（无设计依据、纯程序占位建议值）的键 */
const GAP_PROVISIONAL_KEYS = ADDENDUM_1.params.filter((p) => p.provisional === true).map((p) => p.key);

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

const report = {
  startedAt: new Date().toISOString(),
  browser: '',
  checks: {},
  measured: {},
  screenshots: [],
};

let failed = false;
function record(name, ok, detail) {
  report.checks[name] = { result: ok ? 'PASS' : 'FAIL', detail };
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' - ' + detail : ''}`);
  if (!ok) failed = true;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const near = (actual, expected, tol) => Math.abs(actual - expected) <= tol;
const f2 = (v) => (typeof v === 'number' ? Number(v.toFixed(3)) : v);
function median(arr) {
  const s = [...arr].sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)] : NaN;
}

async function getState(page) {
  return page.evaluate(() => window.__GAME__.getState());
}

function rectsOverlap(a, b) {
  const overlapX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return overlapX > 1 && overlapY > 1;
}

async function checkUiLayout(page, label) {
  const layout = await page.evaluate(() => {
    const ids = ['joystick-base', 'btn-attack', 'btn-dash', 'btn-touch-toggle', 'btn-restart'];
    const rects = {};
    for (const id of ids) {
      const el = document.getElementById(id);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      const visible = r.width > 0 && r.height > 0 && window.getComputedStyle(el).display !== 'none';
      rects[id] = { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height, visible };
    }
    const c = document.getElementById('game-canvas').getBoundingClientRect();
    rects.canvas = { left: c.left, top: c.top, right: c.right, bottom: c.bottom, width: c.width, height: c.height, visible: true };
    return { rects, vw: window.innerWidth, vh: window.innerHeight };
  });

  const { rects, vw, vh } = layout;
  const controlIds = ['joystick-base', 'btn-attack', 'btn-dash', 'btn-touch-toggle', 'btn-restart'];
  const overlaps = [];
  for (let i = 0; i < controlIds.length; i++) {
    for (let j = i + 1; j < controlIds.length; j++) {
      const a = rects[controlIds[i]];
      const b = rects[controlIds[j]];
      if (a?.visible && b?.visible && rectsOverlap(a, b)) overlaps.push(`${controlIds[i]}×${controlIds[j]}`);
    }
  }
  for (const topId of ['btn-touch-toggle', 'btn-restart']) {
    for (const ctrlId of ['joystick-base', 'btn-attack', 'btn-dash']) {
      if (rects[topId]?.visible && rects[ctrlId]?.visible && rectsOverlap(rects[topId], rects[ctrlId])) {
        overlaps.push(`${topId}×${ctrlId}`);
      }
    }
  }
  const outOfBounds = controlIds.filter((id) => {
    const r = rects[id];
    return r?.visible && (r.left < -0.5 || r.top < -0.5 || r.right > vw + 0.5 || r.bottom > vh + 0.5);
  });

  const ok = overlaps.length === 0 && outOfBounds.length === 0;
  report.measured[`layout_${label}`] = layout;
  return {
    ok,
    detail: `${vw}x${vh} overlaps=[${overlaps.join(',')}] outOfBounds=[${outOfBounds.join(',')}] canvasCss=${rects.canvas.width.toFixed(0)}x${rects.canvas.height.toFixed(0)}`,
  };
}

/* ====================== A. 静态同源检查 ====================== */
function runStaticChecks() {
  const tuningTs = fs.readFileSync(path.join(gameDir, 'src', 'game', 'tuning.ts'), 'utf8');
  const sceneTs = fs.readFileSync(path.join(gameDir, 'src', 'game', 'scene.ts'), 'utf8');
  const rendererTs = fs.readFileSync(path.join(gameDir, 'src', 'game', 'renderer.ts'), 'utf8');
  const mainTs = fs.readFileSync(path.join(gameDir, 'src', 'main.ts'), 'utf8');

  // PATTERN_PARAMS 必须运行时读两份增补：块内每个值只允许 readAddendumAmount()/readAddendum2Value()，不允许数字字面量
  const ppStart = tuningTs.indexOf('export const PATTERN_PARAMS');
  const ppEnd = tuningTs.indexOf('});', ppStart);
  const ppBlock = ppStart >= 0 && ppEnd > ppStart ? tuningTs.slice(ppStart, ppEnd) : '';
  const ppEntries = [...ppBlock.matchAll(/^ {2}(\w+):\s*(.+?),$/gm)].map((m) => ({ key: m[1], value: m[2].trim() }));
  const ppKeys = ppEntries.map((e) => e.key);
  const expectedKeys = Object.keys(GAP_PARAMS);
  const ppLiteralValues = ppEntries.filter((e) => /^[-+]?\d/.test(e.value)).map((e) => `${e.key}=${e.value}`);
  const ppReaderMismatch = ppEntries
    .filter((e) => {
      const m = /^readAddendum(Amount|2Value)\('(\w+)'\)$/.exec(e.value);
      if (!m || m[2] !== e.key) return true;
      const wantReader = GAP_PARAM_SOURCES[e.key] === 'tuning-v0.1-addendum-2.json' ? '2Value' : 'Amount';
      return m[1] !== wantReader;
    })
    .map((e) => `${e.key}=${e.value}`);
  const ppKeySetOk = JSON.stringify([...ppKeys].sort()) === JSON.stringify([...expectedKeys].sort());
  const fallbackMatches = [];
  for (const [name, text] of [['scene.ts', sceneTs], ['renderer.ts', rendererTs], ['main.ts', mainTs]]) {
    for (const m of text.matchAll(/\?\?\s*-?\d[\d.]*/g)) {
      const lineStart = text.lastIndexOf('\n', m.index) + 1;
      const line = text.slice(lineStart, text.indexOf('\n', m.index) === -1 ? text.length : text.indexOf('\n', m.index));
      // 连招倍率缺省值（调用方未传 comboMult 时按 1 倍结算）是系数默认，不是调参兜底
      if (/comboMult\s*\?\?\s*1\b/.test(line)) continue;
      fallbackMatches.push(`${name}:${m[0]}`);
    }
  }
  const importsJson =
    /import\s+rawTuning\s+from\s+['"][^'"]*docs\/design\/tuning-v0\.1\.json['"]/.test(tuningTs) &&
    /import\s+rawAddendum\s+from\s+['"][^'"]*docs\/design\/tuning-v0\.1-addendum\.json['"]/.test(tuningTs) &&
    /import\s+rawAddendum2\s+from\s+['"][^'"]*docs\/design\/tuning-v0\.1-addendum-2\.json['"]/.test(tuningTs);
  // 刀光特效半径现取当次挥击武器 s.rangePx（scene 在挥击时写 reqNum(w.rangePx)），不再固定用长剑 MELEE_WEAPON.rangePx
  const readsWeaponFields = sceneTs.includes('w.intervalSec.value') && sceneTs.includes('w.rangePx') && rendererTs.includes('s.rangePx') && sceneTs.includes('cfg.dashSpeedPx.value');
  const ok =
    importsJson &&
    readsWeaponFields &&
    ppKeySetOk &&
    ppLiteralValues.length === 0 &&
    ppReaderMismatch.length === 0 &&
    fallbackMatches.length === 0;
  record(
    'TUNING_SINGLE_SOURCE',
    ok,
    `importsJson=${importsJson} readsJsonFields=${readsWeaponFields} PATTERN_PARAMS键=[${ppKeys.join(',')}] 键集合一致=${ppKeySetOk} 字面量值=[${ppLiteralValues.join(',')}] 读取器不符=[${ppReaderMismatch.join(',')}] 数值兜底匹配=${JSON.stringify(fallbackMatches)}`,
  );
  runKeysetChecks();
}

/* ====================== A2. 数值键集合一致性（tuning-v0.1.json + 两份增补 ↔ 程序实际读取） ====================== */
function listSrcFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) listSrcFiles(full, out);
    else if (entry.name.endsWith('.ts')) out.push(full);
  }
  return out;
}

/** 收集 JSON 的对象叶子路径（数组整体算一个叶子） */
function specLeafPaths(node, prefix, out) {
  if (node !== null && typeof node === 'object' && !Array.isArray(node)) {
    for (const [k, v] of Object.entries(node)) {
      const p = prefix ? `${prefix}.${k}` : k;
      if (v !== null && typeof v === 'object' && !Array.isArray(v)) specLeafPaths(v, p, out);
      else out.add(p);
    }
  }
  return out;
}

/** 解析 tuning.ts 里某个 interface 声明的字段名（忽略索引签名） */
function parseInterfaceFields(text, name) {
  const start = text.indexOf(`export interface ${name} {`);
  if (start < 0) return [];
  const end = text.indexOf('\n}', start);
  const block = text.slice(start, end);
  return [...block.matchAll(/^ {2}(\w+)\??:/gm)].map((m) => m[1]);
}

function runKeysetChecks() {
  const srcDir = path.join(gameDir, 'src');
  const texts = listSrcFiles(srcDir).map((f) => ({
    file: path.relative(repoDir, f).replace(/\\/g, '/'),
    text: fs.readFileSync(f, 'utf8'),
  }));
  const allSrc = texts.map((t) => t.text).join('\n');

  const tuningAccess = new Map();
  const patternAccess = new Map();
  for (const { file, text } of texts) {
    for (const m of text.matchAll(/\bTUNING((?:\.\w+)+)/g)) {
      const p = m[1].slice(1);
      if (!tuningAccess.has(p)) tuningAccess.set(p, new Set());
      tuningAccess.get(p).add(file);
    }
    for (const m of text.matchAll(/\bPATTERN_PARAMS\.(\w+)/g)) {
      if (!patternAccess.has(m[1])) patternAccess.set(m[1], new Set());
      patternAccess.get(m[1]).add(file);
    }
  }

  // 1) 程序读了但规格没有（必须为空）
  const programReadsMissing = [];
  for (const [p, filesSet] of tuningAccess) {
    const segs = p.split('.');
    let node = TUNE;
    let ok = true;
    for (const seg of segs) {
      if (Array.isArray(node)) break; // 数组上的方法/下标不参与键集合核对
      if (node === null || typeof node !== 'object' || !(seg in node)) {
        ok = false;
        break;
      }
      node = node[seg];
    }
    if (!ok) programReadsMissing.push({ path: `TUNING.${p}`, files: [...filesSet] });
  }
  for (const [k, filesSet] of patternAccess) {
    if (!(k in GAP_PARAMS)) programReadsMissing.push({ path: `PATTERN_PARAMS.${k}`, files: [...filesSet] });
  }

  // tuning.ts 三个条目接口声明的字段必须能在规格对象里找到（至少一个条目有该字段）
  const tuningTs = texts.find((t) => t.file.endsWith('src/game/tuning.ts'))?.text ?? '';
  const ifaceChecks = [
    { iface: 'EnemyTuning', objects: TUNE.enemies, label: 'tuning-v0.1.json enemies[]' },
    { iface: 'EnemyAttackTuning', objects: TUNE.enemies.map((e) => e.attack), label: 'tuning-v0.1.json enemies[].attack' },
    { iface: 'WeaponTuning', objects: TUNE.weapons, label: 'tuning-v0.1.json weapons[]' },
  ];
  for (const { iface, objects, label } of ifaceChecks) {
    for (const field of parseInterfaceFields(tuningTs, iface)) {
      if (!objects.some((o) => o && typeof o === 'object' && field in o)) {
        programReadsMissing.push({ path: `${iface}.${field}`, files: [label] });
      }
    }
  }

  // 2) 规格有而程序未读（信息项，写进报告与 README）：按「字段名在 game/src 任意 .ts 中出现即视为已读」的宽松口径
  const specPaths = specLeafPaths(TUNE, '', new Set());
  const specNotRead = [...specPaths]
    .filter((p) => {
      const segs = p.split('.');
      const fieldName = segs.length >= 2 ? segs[segs.length - 2] : segs[segs.length - 1];
      const leafName = segs[segs.length - 1];
      return !new RegExp(`\\b${fieldName}\\b`).test(allSrc) && !new RegExp(`\\b${leafName}\\b`).test(allSrc);
    })
    .sort();

  const keysetReport = {
    generatedAt: new Date().toISOString(),
    specSource: 'docs/design/tuning-v0.1.json',
    addendumSources: ['docs/design/tuning-v0.1-addendum.json', 'docs/design/tuning-v0.1-addendum-2.json'],
    programReadsMissingFromSpec: programReadsMissing,
    specNotReadByProgram: specNotRead,
    note: 'specNotReadByProgram 按「字段名在 game/src 任意 .ts 中出现即视为已读」的宽松口径判定；数组叶子整体计一项。',
  };
  fs.writeFileSync(path.join(artifactsDir, 'tuning-keyset-report.json'), JSON.stringify(keysetReport, null, 2));
  record(
    'TUNING_KEYSET_CONSISTENCY',
    programReadsMissing.length === 0,
    `程序读了但规格没有=[${programReadsMissing.map((x) => x.path).join(',')}] 规格有而程序未读=${specNotRead.length}项=[${specNotRead.join(',')}]（已写 game/artifacts/tuning-keyset-report.json）`,
  );
  report.measured.tuningKeyset = { programReadsMissing, specNotReadCount: specNotRead.length };
}

/* ====================== B/C. 页面基础 + 运行期数值快照 ====================== */
async function runBaselineChecks(page, s0) {
  const pixelOk =
    s0.canvas.width === 320 &&
    s0.canvas.height === 180 &&
    s0.canvas.imageSmoothingEnabled === false &&
    s0.canvas.cssImageRendering === 'pixelated' &&
    s0.canvas.scaleMode === 'integer' &&
    s0.canvas.cssWidth === 320 * s0.canvas.integerScale &&
    s0.canvas.cssHeight === 180 * s0.canvas.integerScale;
  const pixelStats = await page.evaluate(() => {
    const c = document.getElementById('game-canvas');
    const ctx = c.getContext('2d');
    const data = ctx.getImageData(0, 0, c.width, c.height).data;
    const colors = new Set();
    for (let i = 0; i < data.length; i += 4) {
      colors.add(`${data[i]},${data[i + 1]},${data[i + 2]},${data[i + 3]}`);
    }
    return { uniqueColors: colors.size, samples: data.length / 4 };
  });
  report.measured.pixelStats = pixelStats;
  record('PIXEL_CANVAS', pixelOk && pixelStats.uniqueColors >= 10, `${JSON.stringify(s0.canvas)} uniqueColors=${pixelStats.uniqueColors}`);

  const snap = s0.tuningSnapshot;
  const expectedSnap = {
    playerMaxHp: P('maxHp'),
    playerMoveSpeedPx: P('moveSpeedPx'),
    playerDashSpeedPx: P('dashSpeedPx'),
    playerDashDurationSec: P('dashDurationSec'),
    playerDashInvulnSec: P('dashInvulnSec'),
    playerDashCooldownSec: P('dashCooldownSec'),
    playerHurtInvulnSec: P('hurtInvulnSec'),
    weaponId: LS.id,
    weaponDamage: LS.damage.value,
    weaponIntervalSec: LS.intervalSec.value,
    weaponRangePx: LS.rangePx,
    weaponArcDeg: LS.arcDeg,
  };
  const diffs = Object.keys(expectedSnap).filter((k) => snap[k] !== expectedSnap[k]);
  const gapDiffs = Object.keys(GAP_PARAMS).filter((k) => s0.patternParams[k] !== GAP_PARAMS[k]);
  const sourceOk = typeof s0.tuningSource === 'string' && s0.tuningSource.includes('tuning-v0.1.json');
  record(
    'TUNING_RUNTIME',
    diffs.length === 0 && gapDiffs.length === 0 && sourceOk,
    `snapshot与JSON不一致字段=[${diffs.join(',')}] 缺口参数不一致=[${gapDiffs.join(',')}] source=${s0.tuningSource}`,
  );
  report.measured.tuningSnapshot = snap;
  report.measured.patternParams = s0.patternParams;

  // 增补数值必须真的来自两份增补文件：运行时值＝文件值、键集合相同、来源标注指向对应文件、provisional 键一致
  const addendumDiffs = [];
  for (const [k, v] of Object.entries(GAP_PARAMS)) {
    if (s0.patternParams[k] !== v) addendumDiffs.push(`${k}:runtime=${s0.patternParams[k]},file=${v}`);
    const got = (s0.patternParamSources && s0.patternParamSources[k]) || '';
    if (!got.includes(GAP_PARAM_SOURCES[k])) addendumDiffs.push(`${k}:source=${got},期望含${GAP_PARAM_SOURCES[k]}`);
  }
  const runtimeKeys = Object.keys(s0.patternParams || {}).sort();
  const fileKeys = Object.keys(GAP_PARAMS).sort();
  const keysetSame = JSON.stringify(runtimeKeys) === JSON.stringify(fileKeys);
  const provisionalRuntime = [...(s0.patternParamProvisionalKeys || [])].sort();
  const provisionalOk = JSON.stringify(provisionalRuntime) === JSON.stringify([...GAP_PROVISIONAL_KEYS].sort());
  record(
    'TUNING_ADDENDUM_RUNTIME_SOURCE',
    addendumDiffs.length === 0 && keysetSame && provisionalOk,
    `运行时与增补文件不一致=[${addendumDiffs.join(' | ')}] 键集合一致=${keysetSame}(runtime=${runtimeKeys.length},file=${fileKeys.length}) provisional键=[${provisionalRuntime.join(',')}] 期望=[${GAP_PROVISIONAL_KEYS.join(',')}]`,
  );
  report.measured.patternParamSources = s0.patternParamSources;
  report.measured.patternParamProvisionalKeys = s0.patternParamProvisionalKeys;
  report.measured.patternParamRuntimeTuningKeys = s0.patternParamRuntimeTuningKeys;
}

/* ====================== D. 玩家手感与近战规则 ====================== */
async function runPlayerChecks(page) {
  // ---- 移速：按住 D 0.4s 后读稳态 vx，应等于 tuning moveSpeedPx；随后按 S 下移 ----
  await page.evaluate(() => {
    const g = window.__GAME__;
    g.restart(); g.debug.clearEnemies(); g.debug.stepFrames(45); g.debug.teleportPlayer(100, 100);
  });
  const m0 = await getState(page);
  await page.keyboard.down('KeyD');
  await sleep(420);
  const m1 = await getState(page);
  await page.keyboard.up('KeyD');
  await sleep(120);
  const m2 = await getState(page);
  await page.keyboard.down('KeyS');
  await sleep(320);
  const m3 = await getState(page);
  await page.keyboard.up('KeyS');
  await sleep(80);
  const dxMove = m1.player.x - m0.player.x;
  const dyMove = m3.player.y - m2.player.y;
  record(
    'PLAYER_MOVE_SPEED',
    near(m1.player.vx, P('moveSpeedPx'), 2) && dxMove > 20 && dyMove > 12 && m1.player.facingX > 0.99,
    `稳态vx=${f2(m1.player.vx)}（tuning=${P('moveSpeedPx')}） dx=${f2(dxMove)} dy=${f2(dyMove)} facingX=${f2(m1.player.facingX)}`,
  );

  // ---- 墙体碰撞：持续向左顶墙 2.2s，采样最小 X 不得穿入左墙内沿（x = 16 + halfW = 21） ----
  await page.evaluate(() => {
    const g = window.__GAME__;
    g.restart(); g.debug.clearEnemies(); g.debug.stepFrames(45);
  });
  await page.keyboard.down('KeyA');
  let minObservedX = Infinity;
  for (let i = 0; i < 22; i++) {
    await sleep(100);
    const st = await getState(page);
    if (st.player.x < minObservedX) minObservedX = st.player.x;
  }
  await page.keyboard.up('KeyA');
  await sleep(80);
  const wallEnd = await getState(page);
  const halfW = P('radiusPx');
  record('WALL_COLLISION', minObservedX >= 16 + halfW - 0.1 && Math.abs(wallEnd.player.x - (16 + halfW)) < 0.6, `minX=${f2(minObservedX)} endX=${f2(wallEnd.player.x)} 碰撞边界=${16 + halfW}`);

  // ---- 近战范围与扇形：正面史莱姆被命中，背后史莱姆不受伤 ----
  const geoSetup = await page.evaluate(() => {
    const g = window.__GAME__;
    g.restart(); g.debug.clearEnemies(); g.debug.stepFrames(45); g.debug.teleportPlayer(160, 100);
    window.__GEO__ = { front: g.debug.spawnEnemy('slime', 190, 100), back: g.debug.spawnEnemy('slime', 130, 100) };
    return window.__GEO__;
  });
  await page.keyboard.down('KeyD');
  await sleep(60);
  await page.keyboard.up('KeyD');
  await sleep(40);
  const geoBefore = await getState(page);
  await page.keyboard.press('KeyJ');
  await sleep(45);
  const geoAfter = await getState(page);
  const front = geoAfter.enemies.find((e) => e.id === geoSetup.front);
  const back = geoAfter.enemies.find((e) => e.id === geoSetup.back);
  const dmgEvents = geoAfter.recentDamageEvents;
  const ev = dmgEvents[0];
  const expectedBase = LS.damage.value;
  const dmgOk = dmgEvents.length === 1 && ev.targetId === geoSetup.front && (ev.amount === expectedBase || ev.amount === expectedBase * P('critMult')) && ev.comboMult === 1;
  const hpOk = front && near(front.hp, EN.slime.hp - ev.amount, 1e-6) && back && back.hp === EN.slime.hp;
  record(
    'MELEE_RANGE_ARC',
    dmgOk && hpOk && geoBefore.player.facingX > 0.99 && geoAfter.stats.hitsLanded === 1,
    `facingX=${f2(geoBefore.player.facingX)} 命中事件=${JSON.stringify(ev)} frontHp=${front?.hp} backHp=${back?.hp} 基础伤害=${expectedBase} 暴击率=${P('critChance')}`,
  );
  record(
    'MELEE_ATTACK_ANIM_DURATION',
    near(geoAfter.player.attackAnimDuration, GAP_PARAMS.meleeSlashEffectSec, 1e-9) && geoAfter.stats.attackCount === 1,
    `attackAnimDuration=${geoAfter.player.attackAnimDuration}（PATTERN_PARAMS.meleeSlashEffectSec=${GAP_PARAMS.meleeSlashEffectSec}，三帧 1:1:2 切分，不写死 240ms） attackTimer=${f2(geoAfter.player.attackTimer)}`,
  );

  // ---- 按住 J 连续攻击：间隔 = intervalSec(0.42s)，连招倍率 1 / 1 / 1.3 ----
  await page.evaluate(() => {
    const g = window.__GAME__;
    g.restart(); g.debug.clearEnemies(); g.debug.stepFrames(45); g.debug.teleportPlayer(160, 100);
  });
  const samples = [];
  await page.keyboard.down('KeyJ');
  const t0 = Date.now();
  let lastCount = 0;
  while (Date.now() - t0 < 2400) {
    const st = await getState(page);
    if (st.stats.attackCount !== lastCount) {
      samples.push({ attackCount: st.stats.attackCount, mult: st.player.lastComboMult, comboIndex: st.player.comboIndex, t: Date.now() - t0, animDur: st.player.attackAnimDuration, attackTimer: f2(st.player.attackTimer) });
      lastCount = st.stats.attackCount;
      if (samples.length >= 3) break;
    }
    await sleep(12);
  }
  await page.keyboard.up('KeyJ');
  const mults = samples.map((s) => s.mult);
  const iv1 = samples.length >= 2 ? samples[1].t - samples[0].t : NaN;
  const iv2 = samples.length >= 3 ? samples[2].t - samples[1].t : NaN;
  const intervalMs = LS.intervalSec.value * 1000;
  record(
    'MELEE_COMBO_TIMING',
    samples.length === 3 &&
      mults.join(',') === LS.comboMults.join(',') &&
      near(iv1, intervalMs, 110) &&
      near(iv2, intervalMs, 110) &&
      samples.every((s) => near(s.animDur, GAP_PARAMS.meleeSlashEffectSec, 1e-9)),
    `采样=${JSON.stringify(samples.map((s) => ({ n: s.attackCount, mult: s.mult, tMs: s.t, animDur: s.animDur, attackTimer: s.attackTimer })))} 期望间隔=${intervalMs}ms 期望连招=[${LS.comboMults.join(',')}]`,
  );

  // ---- 断招重置：松手等 1.2s（> meleeComboResetSec=1.0s）后单击 J，倍率回到 1.0 ----
  await sleep(1250);
  const beforeReset = await getState(page);
  await page.keyboard.press('KeyJ');
  await sleep(60);
  const afterReset = await getState(page);
  record(
    'MELEE_COMBO_RESET',
    afterReset.stats.attackCount === beforeReset.stats.attackCount + 1 && afterReset.player.lastComboMult === LS.comboMults[0] && afterReset.player.comboIndex === 1,
    `wait=1250ms(>comboResetSec=${GAP_PARAMS.meleeComboResetSec}) attackCount ${beforeReset.stats.attackCount}->${afterReset.stats.attackCount} lastComboMult=${afterReset.player.lastComboMult} comboIndex=${afterReset.player.comboIndex}`,
  );

  // ---- 闪避：速度 280 / 持续 0.16s / 无敌 0.2s / 冷却 1.1s ----
  await page.evaluate(() => {
    const g = window.__GAME__;
    g.restart(); g.debug.clearEnemies(); g.debug.stepFrames(45); g.debug.teleportPlayer(160, 100);
  });
  await page.keyboard.down('KeyD');
  await sleep(120);
  const preDash = await getState(page);
  await page.keyboard.press('Space');
  await sleep(60);
  const midDash = await getState(page);
  await page.keyboard.up('KeyD');
  await sleep(240);
  const postDash = await getState(page);
  await page.keyboard.press('Space'); // 冷却未结束，应被忽略
  await sleep(50);
  const blockedDash = await getState(page);
  await sleep(1200); // 冷却 1.1s 已结束
  const beforeSecond = await getState(page);
  await page.keyboard.press('Space');
  await sleep(50);
  const secondDash = await getState(page);
  const dashDistance = postDash.player.x - preDash.player.x;
  record(
    'DASH_ACTION',
    midDash.stats.dashCount === preDash.stats.dashCount + 1 &&
      midDash.player.dashTimer > 0 &&
      midDash.player.dashInvulnTimer > 0 &&
      near(midDash.player.dashInvulnTimer - midDash.player.dashTimer, P('dashInvulnSec') - P('dashDurationSec'), 0.02) &&
      near(midDash.player.vx, P('dashSpeedPx'), 3) &&
      dashDistance > 32 && dashDistance < 80 &&
      midDash.player.dashCooldown > P('dashCooldownSec') - 0.25 &&
      blockedDash.stats.dashCount === midDash.stats.dashCount &&
      secondDash.stats.dashCount === midDash.stats.dashCount + 1,
    `dashCount ${preDash.stats.dashCount}->${midDash.stats.dashCount}(冷却中再次按仍=${blockedDash.stats.dashCount})->${secondDash.stats.dashCount} 冲刺中vx=${f2(midDash.player.vx)}(tuning=${P('dashSpeedPx')}) dashTimer=${f2(midDash.player.dashTimer)} 无敌计时=${f2(midDash.player.dashInvulnTimer)} 位移=${f2(dashDistance)}px 冷却=${f2(midDash.player.dashCooldown)}s`,
  );
}

/* ====================== E. 敌人 AI 确定性逐帧回放 ====================== */
async function runSlimeCheck(page) {
  const r = await page.evaluate(() => {
    const g = window.__GAME__;
    g.restart(); g.debug.clearEnemies(); g.debug.stepFrames(45); g.debug.teleportPlayer(160, 100);
    const id = g.debug.spawnEnemy('slime', 220, 100);
    const trace = [];
    for (let i = 0; i < 120; i++) {
      g.debug.stepFrames(1);
      const s = g.getState();
      const e = s.enemies.find((x) => x.id === id);
      trace.push({ x: e.x, state: e.state, st: e.stateTimer, cd: e.cooldownTimer, hp: s.player.hp });
    }
    const s = g.getState();
    return { trace, stats: s.stats, hitEvents: s.recentPlayerHitEvents, hp: s.player.hp, dt: s.fixedDt };
  });
  report.measured.slimeTrace = r.trace;
  const tr = r.trace;
  const dt = r.dt;
  const w = tr.findIndex((p) => p.state === 'windup');
  const l = tr.findIndex((p, i) => i >= w && w >= 0 && p.state === 'lunge');
  const e = tr.findIndex((p, i) => i > l && l >= 0 && p.state !== 'lunge');
  const hitIdx = tr.findIndex((p) => p.hp < 100);
  if (w < 0 || l < 0 || e < 0 || hitIdx < 0) {
    record('ENEMY_SLIME_LUNGE', false, `未观察到完整 追击→前摇→扑击→命中 序列 w=${w} l=${l} e=${e} hitIdx=${hitIdx}`);
    return;
  }
  const chaseSpeeds = [];
  for (let i = Math.max(2, w - 8); i < w - 1; i++) chaseSpeeds.push((tr[i].x - tr[i + 1].x) / dt);
  const chaseSpeed = median(chaseSpeeds);
  const windupTicks = l - w;
  const lungeTicks = e - l;
  const windupMove = Math.abs(tr[l].x - tr[w].x);
  const lungeSpeed = (tr[l].x - tr[e].x) / (lungeTicks * dt);
  const expectedTriggerTick = Math.floor(((220 - 160) - GAP_PARAMS.slimeLungeTriggerPx) / EN.slime.speedPx / dt);
  const ok =
    near(chaseSpeed, EN.slime.speedPx, 1) &&
    near(tr[w].st, EN.slime.attack.windupSec, 1e-9) &&
    near(windupTicks, EN.slime.attack.windupSec / dt, 1.6) &&
    windupMove < 1e-9 &&
    near(lungeTicks, EN.slime.attack.lungeDurationSec / dt, 1.6) &&
    near(lungeSpeed, EN.slime.attack.lungeSpeedPx, 3) &&
    near(hitIdx, e, 1) &&
    near(tr[e].cd, EN.slime.attack.cooldownSec, 1e-9) &&
    r.stats.timesHit === 1 && r.stats.damageTaken === EN.slime.attack.damage && r.hp === P('maxHp') - EN.slime.attack.damage &&
    r.hitEvents.length === 1 && r.hitEvents[0].amount === EN.slime.attack.damage && r.hitEvents[0].sourceType === 'slime' && r.hitEvents[0].sourceKind === 'lunge' &&
    near(w, expectedTriggerTick, 2);
  record(
    'ENEMY_SLIME_LUNGE',
    ok,
    `追击速度=${f2(chaseSpeed)}px/s(期望${EN.slime.speedPx}) 触发前摇tick=${w}(期望≈${expectedTriggerTick}，对应距离<${GAP_PARAMS.slimeLungeTriggerPx}px) 前摇=${windupTicks}tick(期望${EN.slime.attack.windupSec}s≈${(EN.slime.attack.windupSec / dt).toFixed(1)}tick，期间位移=${f2(windupMove)}) 扑击=${lungeTicks}tick(期望${EN.slime.attack.lungeDurationSec}s≈${(EN.slime.attack.lungeDurationSec / dt).toFixed(1)}tick) 扑击速度=${f2(lungeSpeed)}px/s(期望${EN.slime.attack.lungeSpeedPx}) 命中tick=${hitIdx}(扑击结束tick=${e}) 冷却=${f2(tr[e].cd)}s(期望${EN.slime.attack.cooldownSec}) hp=${r.hp} timesHit=${r.stats.timesHit} hitEvent=${JSON.stringify(r.hitEvents[0])}`,
  );
}

async function runBatCheck(page) {
  const r = await page.evaluate(() => {
    const g = window.__GAME__;
    g.restart(); g.debug.clearEnemies(); g.debug.stepFrames(45); g.debug.teleportPlayer(160, 100);
    const id = g.debug.spawnEnemy('bat', 220, 100);
    const trace = [];
    for (let i = 0; i < 120; i++) {
      g.debug.stepFrames(1);
      const s = g.getState();
      const e = s.enemies.find((x) => x.id === id);
      trace.push({ x: e.x, y: e.y, state: e.state, st: e.stateTimer, cd: e.cooldownTimer, hp: s.player.hp });
    }
    const s = g.getState();
    return { trace, stats: s.stats, hitEvents: s.recentPlayerHitEvents, hp: s.player.hp, dt: s.fixedDt };
  });
  report.measured.batTrace = r.trace;
  const tr = r.trace;
  const dt = r.dt;
  const w = tr.findIndex((p) => p.state === 'windup');
  const b = tr.findIndex((p, i) => i >= w && w >= 0 && p.state === 'bite');
  const ab = tr.findIndex((p, i) => i > b && b >= 0 && p.state !== 'bite');
  const hitIdx = tr.findIndex((p) => p.hp < 100);
  if (w < 0 || b < 0 || ab < 0 || hitIdx < 0) {
    record('ENEMY_BAT_SINE_BITE', false, `未观察到完整 追击→前摇→咬击→命中 序列 w=${w} b=${b} ab=${ab} hitIdx=${hitIdx}`);
    return;
  }
  const chase = tr.slice(0, w);
  const ys = chase.map((p) => p.y);
  const amplitude = (Math.max(...ys) - Math.min(...ys)) / 2;
  // 以 y=100 为零线，线性插值求过零 tick，间隔 = 半个周期 → 频率 = 1/(2*间隔秒)
  const crossings = [];
  for (let i = 0; i < chase.length - 1; i++) {
    const a = chase[i].y - 100;
    const c = chase[i + 1].y - 100;
    if (a !== 0 && a * c < 0) crossings.push(i + a / (a - c));
  }
  const spacings = [];
  for (let i = 1; i < crossings.length; i++) spacings.push(crossings[i] - crossings[i - 1]);
  const spacingTicks = median(spacings);
  const freqHz = 1 / (2 * spacingTicks * dt);
  const windupTicks = b - w;
  const biteTicks = ab - b;
  const windupMove = Math.hypot(tr[b].x - tr[w].x, tr[b].y - tr[w].y);
  const ok =
    near(amplitude, GAP_PARAMS.batSineAmplitudePx, 1.5) &&
    near(freqHz, GAP_PARAMS.batSineFreqHz, 0.4) &&
    near(windupTicks, EN.bat.attack.windupSec / dt, 1.6) &&
    windupMove < 1e-9 &&
    near(biteTicks, EN.bat.attack.activeDurationSec / dt, 1.6) &&
    hitIdx > b && hitIdx <= b + 2 &&
    near(tr[ab].cd, EN.bat.attack.cooldownSec, 1e-9) &&
    r.stats.timesHit === 1 && r.stats.damageTaken === EN.bat.attack.damage && r.hp === P('maxHp') - EN.bat.attack.damage &&
    r.hitEvents.length === 1 && r.hitEvents[0].amount === EN.bat.attack.damage && r.hitEvents[0].sourceType === 'bat' && r.hitEvents[0].sourceKind === 'bite';
  record(
    'ENEMY_BAT_SINE_BITE',
    ok,
    `追击摆动振幅=${f2(amplitude)}px(期望${GAP_PARAMS.batSineAmplitudePx}) 过零间隔=${f2(spacingTicks)}tick→频率=${f2(freqHz)}Hz(期望${GAP_PARAMS.batSineFreqHz}) 前摇=${windupTicks}tick(期望${EN.bat.attack.windupSec}s≈${(EN.bat.attack.windupSec / dt).toFixed(1)}tick，期间位移=${f2(windupMove)}) 咬击=${biteTicks}tick(期望${EN.bat.attack.activeDurationSec}s≈${(EN.bat.attack.activeDurationSec / dt).toFixed(1)}tick) 命中tick=${hitIdx}(咬击起始tick=${b}) 冷却=${f2(tr[ab].cd)}s(期望${EN.bat.attack.cooldownSec}) hp=${r.hp} timesHit=${r.stats.timesHit} hitEvent=${JSON.stringify(r.hitEvents[0])}`,
  );
}

async function runArcherChecks(page) {
  const [minPref, maxPref] = EN.skeleton_archer.preferredDistPx;
  // (a) 太远 → 靠近
  const approach = await page.evaluate(() => {
    const g = window.__GAME__;
    g.restart(); g.debug.clearEnemies(); g.debug.stepFrames(45); g.debug.teleportPlayer(100, 100);
    const id = g.debug.spawnEnemy('skeleton_archer', 276, 100);
    g.debug.stepFrames(12);
    const s = g.getState();
    const e = s.enemies.find((x) => x.id === id);
    return { x: e.x, y: e.y, state: e.state, hp: s.player.hp };
  });
  const approachDx = approach.x - 276;
  record(
    'ARCHER_APPROACH',
    near(approachDx, -EN.skeleton_archer.speedPx * 12 / 60, 0.3) && approach.state === 'chase' && approach.hp === P('maxHp'),
    `初始距离176(>maxPref=${maxPref}) 12tick后dx=${f2(approachDx)}px(期望${f2(-EN.skeleton_archer.speedPx * 12 / 60)}，速度${EN.skeleton_archer.speedPx}) state=${approach.state}`,
  );

  // (b) 太近 → 后退
  const retreat = await page.evaluate(() => {
    const g = window.__GAME__;
    g.restart(); g.debug.clearEnemies(); g.debug.stepFrames(45); g.debug.teleportPlayer(160, 100);
    const id = g.debug.spawnEnemy('skeleton_archer', 200, 100);
    g.debug.stepFrames(12);
    const s = g.getState();
    const e = s.enemies.find((x) => x.id === id);
    return { x: e.x, y: e.y, state: e.state, hp: s.player.hp };
  });
  const retreatDx = retreat.x - 200;
  record(
    'ARCHER_RETREAT',
    near(retreatDx, EN.skeleton_archer.speedPx * 12 / 60, 0.3) && retreat.state === 'chase' && retreat.hp === P('maxHp'),
    `初始距离40(<minPref=${minPref}) 12tick后dx=${f2(retreatDx)}px(期望${f2(EN.skeleton_archer.speedPx * 12 / 60)}) state=${retreat.state}`,
  );

  // (c) 射程带内：先横移再停下前摇 0.5s → 射箭 165px/s 命中 10 伤害，冷却 2.4s
  const shot = await page.evaluate(() => {
    const g = window.__GAME__;
    g.restart(); g.debug.clearEnemies(); g.debug.stepFrames(45); g.debug.teleportPlayer(160, 100);
    const id = g.debug.spawnEnemy('skeleton_archer', 276, 100);
    const trace = [];
    for (let i = 0; i < 150; i++) {
      g.debug.stepFrames(1);
      const s = g.getState();
      const e = s.enemies.find((x) => x.id === id);
      const pr = s.projectiles[0];
      trace.push({
        x: e.x, y: e.y, state: e.state, st: e.stateTimer, cd: e.cooldownTimer, hp: s.player.hp,
        pCount: s.projectiles.length, px: pr ? pr.x : null, py: pr ? pr.y : null,
        pvx: pr ? pr.vx : null, pvy: pr ? pr.vy : null, pdmg: pr ? pr.damage : null,
      });
    }
    const s = g.getState();
    return { trace, stats: s.stats, hitEvents: s.recentPlayerHitEvents, hp: s.player.hp, dt: s.fixedDt };
  });
  report.measured.archerTrace = shot.trace;
  const tr = shot.trace;
  const dt = shot.dt;
  const w = tr.findIndex((p) => p.state === 'windup');
  const f = tr.findIndex((p, i) => i > w && w >= 0 && p.state === 'chase');
  const hitIdx = tr.findIndex((p) => p.hp < 100);
  if (w < 0 || f < 0 || hitIdx < 0) {
    record('ARCHER_STRAFE_SHOOT', false, `未观察到完整 前摇→发射→命中 序列 w=${w} f=${f} hitIdx=${hitIdx}`);
    return;
  }
  const windupTicks = f - w;
  const windupXs = tr.slice(w, f).map((p) => p.x);
  const windupMove = Math.max(...windupXs) - Math.min(...windupXs);
  const shotTick = tr[f];
  const arrowSpeed = Math.hypot(shotTick.pvx ?? 0, shotTick.pvy ?? 0);
  const dirLen = Math.hypot(160 - shotTick.x, 100 - shotTick.y) || 1;
  const aimDot = ((shotTick.pvx ?? 0) * (160 - shotTick.x) + (shotTick.pvy ?? 0) * (100 - shotTick.y)) / ((arrowSpeed || 1) * dirLen);
  const startDist = Math.hypot(160 - (shotTick.px ?? 0), 100 - (shotTick.py ?? 0));
  const expectedFlightTicks = (startDist - (GAP_PARAMS.projectileRadiusPx + P('radiusPx'))) / EN.skeleton_archer.attack.projectileSpeedPx / dt;
  const maxProj = Math.max(...tr.map((p) => p.pCount));
  const hpAfterHit = tr.slice(hitIdx).every((p) => p.hp === P('maxHp') - EN.skeleton_archer.attack.damage);
  const postStrafe = Math.max(...tr.slice(f).map((p) => Math.abs(p.y - tr[f].y)));
  const ok =
    near(tr[w].st, EN.skeleton_archer.attack.windupSec, 1e-9) &&
    near(windupTicks, EN.skeleton_archer.attack.windupSec / dt, 1.6) &&
    windupMove < 1e-9 &&
    near(tr[w].x, 276, 0.01) &&
    near(Math.abs(tr[w].y - 100), EN.skeleton_archer.speedPx * dt, 0.01) &&
    maxProj === 1 &&
    shotTick.pCount === 1 &&
    near(arrowSpeed, EN.skeleton_archer.attack.projectileSpeedPx, 1) &&
    aimDot > 0.999 &&
    shotTick.pdmg === EN.skeleton_archer.attack.damage &&
    near(hitIdx - f, expectedFlightTicks, 1.8) &&
    tr[hitIdx].pCount === 0 &&
    tr[hitIdx].hp === P('maxHp') - EN.skeleton_archer.attack.damage &&
    hpAfterHit &&
    shot.stats.timesHit === 1 && shot.stats.damageTaken === EN.skeleton_archer.attack.damage &&
    shot.hitEvents.length === 1 && shot.hitEvents[0].amount === EN.skeleton_archer.attack.damage && shot.hitEvents[0].sourceType === 'skeleton_archer' && shot.hitEvents[0].sourceKind === 'shot' &&
    near(shotTick.cd, EN.skeleton_archer.attack.cooldownSec, 1e-9) &&
    postStrafe >= 20; // 横移垂直逼近线：x 不动、y 移动；撞到石柱后 strafeSign 翻转折返
  record(
    'ARCHER_STRAFE_SHOOT',
    ok,
    `区间内先横移(首tick位移y=${f2(tr[w].y - 100)}px, x=${f2(tr[w].x)}) 前摇=${windupTicks}tick(期望${EN.skeleton_archer.attack.windupSec}s≈${(EN.skeleton_archer.attack.windupSec / dt).toFixed(1)}tick，期间x位移=${f2(windupMove)}) 发射tick=${f} 箭速=${f2(arrowSpeed)}px/s(期望${EN.skeleton_archer.attack.projectileSpeedPx}) 瞄准点积=${aimDot.toFixed(5)} 箭伤=${shotTick.pdmg}(期望${EN.skeleton_archer.attack.damage}) 飞行=${hitIdx - f}tick(期望≈${f2(expectedFlightTicks)}) 命中hp=${tr[hitIdx].hp} 冷却=${f2(shotTick.cd)}s(期望${EN.skeleton_archer.attack.cooldownSec}) 弹幕最大数=${maxProj} 射后横移幅度=${f2(postStrafe)}px hitEvent=${JSON.stringify(shot.hitEvents[0])}`,
  );
}

/* ====================== F. 受击无敌 / 死亡 / 重开 ====================== */
async function runHurtInvulnCheck(page) {
  const r = await page.evaluate(() => {
    const g = window.__GAME__;
    g.restart(); g.debug.clearEnemies(); g.debug.stepFrames(45); g.debug.teleportPlayer(160, 100);
    const a = g.debug.spawnEnemy('slime', 190, 100);
    const b = g.debug.spawnEnemy('slime', 215, 100);
    const aStates = new Set();
    const bStates = new Set();
    for (let i = 0; i < 120; i++) {
      g.debug.stepFrames(1);
      const s = g.getState();
      aStates.add(s.enemies.find((e) => e.id === a).state);
      bStates.add(s.enemies.find((e) => e.id === b).state);
    }
    const s = g.getState();
    return { stats: s.stats, hp: s.player.hp, hitEvents: s.recentPlayerHitEvents, aLunged: aStates.has('lunge'), bLunged: bStates.has('lunge') };
  });
  record(
    'PLAYER_HURT_INVULN',
    r.aLunged && r.bLunged && r.stats.timesHit === 1 && r.stats.damageTaken === EN.slime.attack.damage && r.hp === P('maxHp') - EN.slime.attack.damage && r.hitEvents.length === 1,
    `两只史莱姆相隔0.13s先后扑中(hp=${P('maxHp')}→${r.hp})，无敌=${P('hurtInvulnSec')}s内第二击不掉血：timesHit=${r.stats.timesHit} damageTaken=${r.stats.damageTaken} aLunged=${r.aLunged} bLunged=${r.bLunged} hitEvents=${r.hitEvents.length}`,
  );
}

async function runDeathRestartCheck(page, spawn, initialEnemies) {
  const r = await page.evaluate(() => {
    const g = window.__GAME__;
    g.restart(); g.debug.clearEnemies(); g.debug.stepFrames(45); g.debug.teleportPlayer(160, 100);
    g.debug.setPlayerHp(1);
    g.debug.spawnEnemy('slime', 190, 100);
    g.debug.stepFrames(110);
    const dead = g.getState();
    g.debug.stepFrames(40);
    const later = g.getState();
    const pick = (s) => ({ phase: s.phase, hp: s.player.hp, alive: s.player.alive, timesHit: s.stats.timesHit, damageTaken: s.stats.damageTaken, attackCount: s.stats.attackCount, dashCount: s.stats.dashCount, aliveEnemies: s.aliveEnemies, restartCount: s.restartCount, tick: s.tick });
    return { dead: pick(dead), later: pick(later) };
  });
  const deadOk =
    r.dead.phase === 'dead' && r.dead.hp === 0 && r.dead.alive === false && r.dead.timesHit === 1 && r.dead.damageTaken === EN.slime.attack.damage &&
    r.later.hp === 0 && r.later.timesHit === r.dead.timesHit && r.later.aliveEnemies === r.dead.aliveEnemies && r.later.phase === 'dead';
  record('PLAYER_DEATH', deadOk, `hp=1 被史莱姆扑击(${EN.slime.attack.damage}伤害)→dead: ${JSON.stringify(r.dead)} 再步进40tick后: hp=${r.later.hp} timesHit=${r.later.timesHit} phase=${r.later.phase}`);

  // 死亡后按 J / Space 不应产生攻击或闪避
  await page.keyboard.press('KeyJ');
  await sleep(80);
  await page.keyboard.press('Space');
  await sleep(80);
  const deadInput = await getState(page);
  record(
    'DEAD_IGNORES_INPUT',
    deadInput.stats.attackCount === r.later.attackCount && deadInput.stats.dashCount === r.later.dashCount && deadInput.phase === 'dead',
    `attackCount ${r.later.attackCount}->${deadInput.stats.attackCount} dashCount ${r.later.dashCount}->${deadInput.stats.dashCount}`,
  );

  // #10 流程口径（flow.death / flow.restart）：hp<=0 → dying(0.8s) → death 结算；death 态按 R 进 weapon_select，确认武器后回 R0 playing
  const deathFlow = await page.evaluate(() => {
    const g = window.__GAME__;
    // 用固定步长同步推进 dying 至 death，避免真实 rAF 与 sleep 的墙钟竞态
    for (let i = 0; i < 120 && g.getState().flowState !== 'death'; i++) g.debug.stepFrames(1);
    return { flowState: g.getState().flowState, phase: g.getState().phase, lastSettlement: g.getState().lastSettlement };
  });
  await page.keyboard.press('KeyR');
  await sleep(80);
  const atSelect = await getState(page);
  await page.keyboard.press('Enter');
  await sleep(100);
  const after2 = await getState(page);
  const spawnOk = Math.hypot(after2.player.x - spawn.x, after2.player.y - spawn.y) < 6;
  const statsZero = Object.values(after2.stats).every((v) => typeof v === 'number' ? v === 0 : v === false || v === 0);
  record(
    'RESTART_KEYBOARD',
    deathFlow.flowState === 'death' &&
      atSelect.flowState === 'weapon_select' &&
      after2.flowState === 'playing' && after2.phase === 'playing' && after2.player.alive && after2.player.hp === P('maxHp') && after2.aliveEnemies === initialEnemies &&
      statsZero && spawnOk && after2.restartCount === deadInput.restartCount + 1 && after2.roomClear === true,
    `死亡流 flowState: ${deathFlow.flowState} → 按R后 ${atSelect.flowState} → Enter确认后 ${after2.flowState}；restartCount ${deadInput.restartCount}->${after2.restartCount} hp=${after2.player.hp} aliveEnemies=${after2.aliveEnemies} stats全零=${statsZero} 回到R0出生点=${spawnOk} pos=(${f2(after2.player.x)},${f2(after2.player.y)})`,
  );
}

/* ====================== G. 真实键盘击杀 → 掉落 → 清房磁吸拾取 ====================== */
async function runKillLoopCheck(page) {
  const target = await page.evaluate(() => {
    const g = window.__GAME__;
    g.restart(); g.debug.clearEnemies(); g.debug.stepFrames(45); g.debug.teleportPlayer(160, 100);
    return g.debug.spawnEnemy('slime', 190, 100);
  });
  await page.keyboard.down('KeyD');
  await sleep(60);
  await page.keyboard.up('KeyD');
  await sleep(30);
  let killed = null;
  let attempts = 0;
  for (let i = 0; i < 6; i++) {
    attempts += 1;
    await page.keyboard.press('KeyJ');
    await sleep(460);
    const st = await getState(page);
    if (st.stats.kills > 0) { killed = st; break; }
  }
  await sleep(500);
  const after = await getState(page);
  report.measured.killLoop = {
    targetId: target, attempts,
    killed: killed && { kills: killed.stats.kills, xpCollected: killed.stats.xpCollected, goldCollected: killed.stats.goldCollected, roomClear: killed.roomClear },
    after: { kills: after.stats.kills, xpCollected: after.stats.xpCollected, goldCollected: after.stats.goldCollected, roomClear: after.roomClear, pickups: after.pickups.length, xp: after.xp, gold: after.gold, aliveEnemies: after.aliveEnemies, damageTaken: after.stats.damageTaken, hp: after.player.hp },
  };
  record(
    'KILL_DROP_PICKUP',
    Boolean(killed) &&
      after.stats.kills === 1 && after.stats.xpCollected === EN.slime.xp && after.stats.goldCollected === EN.slime.gold &&
      after.xp === EN.slime.xp && after.gold === EN.slime.gold && after.roomClear === false && after.pickups.length === 0 && after.aliveEnemies === 0,
    `J键攻击${attempts}次击杀1只史莱姆(kills=${after.stats.kills}) 掉落经验=${after.stats.xpCollected}(tuning xp=${EN.slime.xp}) 金币=${after.stats.goldCollected}(tuning gold=${EN.slime.gold}) roomClear=${after.roomClear} 磁吸后场上掉落物=${after.pickups.length} 玩家hp=${f2(after.player.hp)}(期间受击${after.stats.damageTaken})`,
  );
}

async function main() {
  runStaticChecks();

  const browserPath = findBrowserExecutable();
  report.browser = browserPath;

  const previewServer = await preview({
    root: gameDir,
    preview: { host: '127.0.0.1', port: 4173, strictPort: false },
    logLevel: 'warn',
  });
  const address = previewServer.httpServer.address();
  const baseUrl = `http://127.0.0.1:${address.port}/`;
  console.log(`预览服务已启动: ${baseUrl}`);

  const browser = await chromium.launch({
    executablePath: browserPath,
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });

  try {
    // ========== 1. 桌面端 ==========
    const desktopContext = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
    const page = await desktopContext.newPage();
    const runtimeErrors = [];
    page.on('pageerror', (err) => runtimeErrors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') runtimeErrors.push(`console.error: ${msg.text()}`);
    });

    await page.goto(baseUrl, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => Boolean(window.__GAME__) && window.__GAME__.getState().tick > 3);
    const s0 = await getState(page);
    const spawn = { x: s0.player.x, y: s0.player.y };

    await runBaselineChecks(page, s0);

    // 固定步长（在战斗/重开之前）
    const fStart = await getState(page);
    await sleep(300);
    const fEnd = await getState(page);
    const fixedOk =
      Math.abs(fEnd.fixedDt - DT) < 1e-9 &&
      Math.abs(fEnd.runTime - fEnd.playTicks * fEnd.fixedDt) < 1e-6 &&
      fEnd.tick - fStart.tick >= 10 && fEnd.tick - fStart.tick <= 30;
    record('FIXED_TIMESTEP', fixedOk, `dt=${fEnd.fixedDt} tickDelta(300ms)=${fEnd.tick - fStart.tick} playTicks=${fEnd.playTicks} runTime=${fEnd.runTime.toFixed(4)} playTicks*dt=${(fEnd.playTicks * fEnd.fixedDt).toFixed(4)}`);

    await runPlayerChecks(page);
    await runSlimeCheck(page);
    await runBatCheck(page);
    await runArcherChecks(page);
    await runHurtInvulnCheck(page);
    await runDeathRestartCheck(page, spawn, s0.aliveEnemies);
    await runKillLoopCheck(page);

    // ========== #6 内容数据接入专项：房间流程/波次/精英/Boss/21 祝福 ==========
    await runContent6Checks(page, { record, getState, near, f2, report });
    await runFlow10Checks(page, { record, getState, near, f2, report });

    // 回到初始画面截一张桌面图（保证截图里是满血、6 只敌人的正常开局）
    await page.keyboard.press('KeyR');
    await sleep(120);
    const desktopShot = path.join(artifactsDir, 'desktop-1280x800.png');
    await page.screenshot({ path: desktopShot });
    report.screenshots.push(desktopShot);

    record('DESKTOP_NO_RUNTIME_ERRORS', runtimeErrors.length === 0, runtimeErrors.join(' | ') || '0 errors');
    await desktopContext.close();

    // ========== 2. 手机触控与小屏布局 ==========
    const mobileCases = [
      { label: '375x667', width: 375, height: 667 },
      { label: '320x568', width: 320, height: 568 },
      { label: '844x390', width: 844, height: 390 },
    ];
    for (const mc of mobileCases) {
      const ctx = await browser.newContext({ viewport: { width: mc.width, height: mc.height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
      const mp = await ctx.newPage();
      const mErrors = [];
      mp.on('pageerror', (e) => mErrors.push(e.message));
      mp.on('console', (m) => { if (m.type() === 'error') mErrors.push(m.text()); });

      await mp.goto(`${baseUrl}?touch=1`, { waitUntil: 'networkidle' });
      await mp.waitForFunction(() => Boolean(window.__GAME__) && window.__GAME__.getState().tick > 3);
      const layoutRes = await checkUiLayout(mp, mc.label);
      record(`TOUCH_LAYOUT_${mc.label}`, layoutRes.ok && (await getState(mp)).touchControlsVisible, layoutRes.detail);

      if (mc.label === '375x667' || mc.label === '320x568') {
        // 清场后测触控输入本身，避免开局敌人受击干扰位移读数
        await mp.evaluate(() => {
          const g = window.__GAME__;
          g.restart(); g.debug.clearEnemies(); g.debug.stepFrames(45); g.debug.teleportPlayer(160, 100);
        });
        const cdp = await ctx.newCDPSession(mp);
        const baseBox = await mp.locator('#joystick-base').boundingBox();
        const jx = baseBox.x + baseBox.width / 2;
        const jy = baseBox.y + baseBox.height / 2;
        await mp.touchscreen.tap(jx, jy);
        await sleep(60);

        const beforeTouch = await getState(mp);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: jx, y: jy, id: 1 }] });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: jx + 36, y: jy, id: 1 }] });
        await sleep(380);
        const midDrag = await getState(mp);

        const atkBox = await mp.locator('#btn-attack').boundingBox();
        const ax = atkBox.x + atkBox.width / 2;
        const ay = atkBox.y + atkBox.height / 2;
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchStart',
          touchPoints: [{ x: jx + 36, y: jy, id: 1 }, { x: ax, y: ay, id: 2 }],
        });
        await sleep(90);
        const multiTouchState = await getState(mp);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ x: jx + 36, y: jy, id: 1 }] });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await sleep(100);
        const afterTouch = await getState(mp);

        record(
          `TOUCH_JOYSTICK_${mc.label}`,
          afterTouch.player.x > beforeTouch.player.x + 10 && midDrag.input.joyX > 0.3,
          `dx=${f2(afterTouch.player.x - beforeTouch.player.x)}px joyX(mid)=${f2(midDrag.input.joyX)}`,
        );
        record(
          `TOUCH_MULTITOUCH_ATTACK_${mc.label}`,
          afterTouch.stats.attackCount > beforeTouch.stats.attackCount,
          `attackCount ${beforeTouch.stats.attackCount}->${afterTouch.stats.attackCount} multiTouchAttackTimer=${f2(multiTouchState.player.attackTimer)}`,
        );

        const dashBox = await mp.locator('#btn-dash').boundingBox();
        const dashBefore = await getState(mp);
        await mp.touchscreen.tap(dashBox.x + dashBox.width / 2, dashBox.y + dashBox.height / 2);
        await sleep(80);
        const dashAfter = await getState(mp);
        record(`TOUCH_DASH_${mc.label}`, dashAfter.stats.dashCount > dashBefore.stats.dashCount, `dashCount=${dashAfter.stats.dashCount}`);

        const restartBox = await mp.locator('#btn-restart').boundingBox();
        const rBefore = await getState(mp);
        await mp.touchscreen.tap(restartBox.x + restartBox.width / 2, restartBox.y + restartBox.height / 2);
        await sleep(80);
        const rAfter = await getState(mp);
        record(`TOUCH_RESTART_${mc.label}`, rAfter.restartCount === rBefore.restartCount + 1, `restartCount ${rBefore.restartCount}->${rAfter.restartCount}`);
      }

      const stEnd = await getState(mp);
      record(`MOBILE_SMOOTHING_OFF_${mc.label}`, stEnd.canvas.imageSmoothingEnabled === false && mErrors.length === 0, `imageSmoothingEnabled=${stEnd.canvas.imageSmoothingEnabled} errors=${mErrors.length}`);

      const shotPath = path.join(artifactsDir, `mobile-${mc.label}.png`);
      await mp.screenshot({ path: shotPath });
      report.screenshots.push(shotPath);
      await ctx.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => previewServer.httpServer.close(resolve));
  }

  report.finishedAt = new Date().toISOString();
  report.result = failed ? 'FAIL' : 'PASS';
  fs.writeFileSync(path.join(artifactsDir, 'verify-report.json'), JSON.stringify(report, null, 2), 'utf8');

  if (failed) {
    console.error('VERIFY=FAIL');
    process.exit(1);
  }
  console.log('VERIFY=PASS');
  process.exit(0);
}

main().catch((err) => {
  console.error('验证脚本异常退出：', err);
  process.exit(1);
});
