#!/usr/bin/env node
/**
 * #29 单文件 HTML 独立校验
 *
 * 只读：deliverables/eota-v1-single.html（被测文件）、game/dist（对照基准）、docs/design/flow-ui-f1.json（界面坐标）
 * 不写 game/ 下任何文件；可选 --report <path> 把机读报告写到仓库外（例如临时目录）。
 *
 * 做两层核对：
 *   A. 静态：单文件自包含（唯一 inline module script + inline style）、无外部/相对资源引用、
 *      内联素材表 70 张 PNG 与 dist 逐文件 sha256 一致、CSS 与 dist 字节相同、
 *      JS 去掉「内联素材表」与「spriteUrl 查表补丁」两处后可逐字还原为 dist JS。
 *   B. 运行时（headless Edge，file:// 且 context.setOffline(true) 断网）：
 *      桌面 1280×720（键盘+鼠标）与手机 390×844（触控）各从标题走到 暂停→三选一→死亡结算→回标题→重新开始；
 *      记录所有网络请求（应只有 html 自身 1 条）、pageerror/console.error（应为 0）。
 *
 * 用法（任意目录）：node game/tools/verify_single_html.mjs [--file <html>] [--dist <dir>] [--report <json>]
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const gameDir = path.resolve(__dirname, '..');
const repoDir = path.resolve(gameDir, '..');

function argValue(flag, fallback) {
  const i = process.argv.indexOf(flag);
  if (i < 0) return fallback;
  if (i + 1 >= process.argv.length) throw new Error(`缺少 ${flag} 的参数值`);
  return process.argv[i + 1];
}

const singleFile = path.resolve(argValue('--file', path.join(repoDir, 'deliverables', 'eota-v1-single.html')));
const distDir = path.resolve(argValue('--dist', path.join(gameDir, 'dist')));
const reportPath = argValue('--report', null);
const fileUrl = pathToFileURL(singleFile).href;

const sha256 = (data) => crypto.createHash('sha256').update(data).digest('hex');
const results = [];
let failed = false;
function record(name, ok, detail) {
  results.push({ name, result: ok ? 'PASS' : 'FAIL', detail });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' - ' + detail : ''}`);
  if (!ok) failed = true;
}

function walk(dir, base = dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(full, base, out);
    else if (ent.isFile()) out.push(path.relative(base, full).split(path.sep).join('/'));
  }
  return out;
}

// ========================= A. 静态核对 =========================
if (!fs.existsSync(singleFile)) {
  record('SH_FILE_PRESENT', false, `找不到 ${singleFile}`);
  console.log('SINGLE_HTML_VERIFY=FAIL');
  process.exit(1);
}
const htmlBuf = fs.readFileSync(singleFile);
const html = htmlBuf.toString('utf8');
const htmlBytes = htmlBuf.length;
const htmlSha = sha256(htmlBuf);
record('SH_FILE_PRESENT', htmlBytes > 100000 && Buffer.from(html, 'utf8').equals(htmlBuf),
  `${htmlBytes} 字节 sha256=${htmlSha}`);

const scriptMatch = /<script type="module">\n([\s\S]*?)\n<\/script>/.exec(html);
const styleMatch = /<style>\n([\s\S]*?)\n<\/style>/.exec(html);
const scriptTagCount = (html.match(/<script\b/g) || []).length;
const scriptWithSrc = (html.match(/<script\b[^>]*\bsrc\s*=/g) || []).length;
const styleLinkCount = (html.match(/<link\b[^>]*\brel="stylesheet"/g) || []).length;
record('SH_SINGLE_INLINE_SCRIPT_AND_STYLE',
  Boolean(scriptMatch) && Boolean(styleMatch) && scriptTagCount === 1 && scriptWithSrc === 0 && styleLinkCount === 0
    && scriptMatch[1].length > 100000 && styleMatch[1].length > 1000,
  `script 标签=${scriptTagCount}（外链 src=${scriptWithSrc}） inline style=${styleMatch ? styleMatch[1].length : 0} 字符，stylesheet link=${styleLinkCount}`);

// 所有 src/href 属性必须是 data: / #（不得有相对资源）
const attrValues = [...html.matchAll(/\b(?:src|href)="([^"]*)"/g)].map((m) => m[1]);
const nonDataAttrs = attrValues.filter((v) => !(v.startsWith('data:') || v.startsWith('#') || v === ''));
record('SH_ALL_ATTRS_INLINE_OR_ANCHOR', nonDataAttrs.length === 0,
  `src/href 属性 ${attrValues.length} 个，非 data:/# 的=${JSON.stringify(nonDataAttrs.slice(0, 3))}`);

// 去掉全部 data: 属性值后再找 http(s) —— favicon 的 data:image/svg+xml 里的 xmlns='http://www.w3.org/2000/svg' 不是网络引用
const withoutDataAttrs = html.replace(/="data:[^"]*"/g, '=""');
const httpLeft = withoutDataAttrs.match(/https?:\/\//g) || [];
const jsText = scriptMatch ? scriptMatch[1] : '';
const cssText = styleMatch ? styleMatch[1] : '';
const jsHttp = (jsText.match(/https?:\/\//g) || []).length;
const cssHttp = (cssText.match(/https?:\/\//g) || []).length;
record('SH_NO_HTTP_EXTERNAL_REFERENCE', httpLeft.length === 0 && jsHttp === 0 && cssHttp === 0,
  `去掉 data: 属性后的 http(s) 出现次数=${httpLeft.length}（原全文出现 ${(html.match(/https?:\/\//g) || []).length} 次，均在 favicon 的 data:image/svg+xml 字符串内） js=${jsHttp} css=${cssHttp}`);

const dynamicImports = (jsText.match(/\bimport\s*\(/g) || []).length;
const staticImports = (jsText.match(/\bimport\s*["']/g) || []).length;
const cssUrl = (cssText.match(/url\s*\(/g) || []).length;
const cssImport = (cssText.match(/@import\b/g) || []).length;
record('SH_NO_FETCH_IMPORT_PATH',
  dynamicImports === 0 && staticImports === 0 && cssUrl === 0 && cssImport === 0 && !/<\/script/i.test(jsText) && !/<\/style/i.test(cssText),
  `import(=${dynamicImports} import 语句=${staticImports} css url(=${cssUrl} @import=${cssImport}`);

// ---- 内联素材表 ----
const MARK_BEGIN = '/* eota-single-html:inline-assets:begin */\n';
const MARK_END = '\n/* eota-single-html:inline-assets:end */\n';
const bIdx = jsText.indexOf(MARK_BEGIN);
const eIdx = jsText.indexOf(MARK_END);
let inlineMap = null;
let mapParseError = '';
try {
  if (bIdx < 0 || eIdx < 0) throw new Error('找不到 inline-assets 标记');
  const assign = jsText.slice(bIdx + MARK_BEGIN.length, eIdx);
  const jsonText = assign.replace(/^globalThis\.__EOTA_INLINE_ASSETS__=/, '').replace(/;$/, '');
  inlineMap = JSON.parse(jsonText);
} catch (err) {
  mapParseError = String(err && err.message ? err.message : err);
}
const distPngs = walk(distDir).filter((f) => f.toLowerCase().endsWith('.png')).sort();
const mapKeys = inlineMap ? Object.keys(inlineMap).sort() : [];
const distSet = new Set(distPngs);
const mapSet = new Set(mapKeys);
const missing = distPngs.filter((k) => !mapSet.has(k));
const extra = mapKeys.filter((k) => !distSet.has(k));
let badBytes = [];
let decodedTotal = 0;
if (inlineMap) {
  for (const k of mapKeys) {
    const v = String(inlineMap[k]);
    if (!v.startsWith('data:image/png;base64,')) { badBytes.push(`${k}: 前缀不对`); continue; }
    const raw = Buffer.from(v.slice('data:image/png;base64,'.length), 'base64');
    decodedTotal += raw.length;
    const disk = fs.readFileSync(path.join(distDir, k));
    if (raw.length !== disk.length || sha256(raw) !== sha256(disk)) badBytes.push(k);
    if (raw.length < 8 || raw.readUInt32BE(0) !== 0x89504e47 || raw.readUInt32BE(4) !== 0x0d0a1a0a) badBytes.push(`${k}: PNG 签名`);
  }
}
record('SH_INLINE_ASSETS_70_MATCH_DIST',
  Boolean(inlineMap) && mapKeys.length === 70 && distPngs.length === 70 && missing.length === 0 && extra.length === 0 && badBytes.length === 0,
  `内联表 ${mapKeys.length} 条 / dist PNG ${distPngs.length} 张；缺=${missing.length} 多=${extra.length} 字节/哈希不符=${badBytes.length}；解码总字节=${decodedTotal}${mapParseError ? '；' + mapParseError : ''}`);

// manifest 70 条与 dist PNG 对得上
const manifest = JSON.parse(fs.readFileSync(path.join(distDir, 'manifest.json'), 'utf8'));
const manifestRel = (manifest.assets || []).map((a) => String(a.path).replace(/^assets\/pixel\//, '')).sort();
record('SH_DIST_MANIFEST_MATCHES_PNGS',
  manifestRel.length === 70 && manifestRel.every((k, i) => k === distPngs[i]),
  `manifest.assets=${(manifest.assets || []).length} 条，与 dist PNG 列表逐项相等`);

// CSS 与 dist 字节相同
const distAssetNames = fs.readdirSync(path.join(distDir, 'assets'));
const distCssName = distAssetNames.find((n) => n.endsWith('.css'));
const distJsName = distAssetNames.find((n) => n.endsWith('.js'));
const distCss = fs.readFileSync(path.join(distDir, 'assets', distCssName), 'utf8');
record('SH_INLINE_CSS_EQUALS_DIST', cssText === distCss,
  `inline CSS ${cssText.length} 字符 vs dist ${distCssName} ${distCss.length} 字符（逐字符相等=${cssText === distCss}）`);

// JS：把两处有意变换反向还原后与 dist JS 逐字符比对
let distJs = fs.readFileSync(path.join(distDir, 'assets', distJsName), 'utf8');
distJs = distJs.replace(/\n?\/\/# sourceMappingURL=[^\n]*\n?$/, '\n');
const coreJs = jsText.slice(eIdx + MARK_END.length);
const patchedRe = /function ([A-Za-z0-9_$]+)\(([A-Za-z0-9_$]+)\)\{const ([A-Za-z0-9_$]+)=\2\.replace\(\/\^\\\.\\\/\/,""\);const r=\3\.startsWith\(([A-Za-z0-9_$]+)\)\?\3\.slice\(\4\.length\):\3\.replace\(\/\^\\\/\+?\/,""\);const m=globalThis\.__EOTA_INLINE_ASSETS__;return m&&Object\.prototype\.hasOwnProperty\.call\(m,r\)\?m\[r\]:r\}/g;
const patchedMatches = [...coreJs.matchAll(patchedRe)];
let jsEquivalent = false;
let reverseDiff = '';
if (patchedMatches.length === 1) {
  // 还原：参数顺序与 build_single_html.mjs 的 patchedFn 模板一致
  const pm = patchedMatches[0];
  const [whole, fnName, param, tmp, prefixVar] = pm;
  const originalFn = `function ${fnName}(${param}){const ${tmp}=${param}.replace(/^\\.\\//,"");return ${tmp}.startsWith(${prefixVar})?${tmp}.slice(${prefixVar}.length):${tmp}.replace(/^\\/+/,"")}`;
  const reversed = coreJs.replace(patchedRe, () => originalFn);
  jsEquivalent = reversed === distJs;
  if (!jsEquivalent) {
    let i = 0;
    while (i < Math.min(reversed.length, distJs.length) && reversed[i] === distJs[i]) i++;
    reverseDiff = `首个差异 @${i}：reversed=${JSON.stringify(reversed.slice(i, i + 60))} dist=${JSON.stringify(distJs.slice(i, i + 60))}（长度 ${reversed.length}/${distJs.length}）`;
  }
} else {
  reverseDiff = `spriteUrl 补丁匹配数=${patchedMatches.length}`;
}
record('SH_INLINE_JS_EQUIVALENT_DIST', jsEquivalent,
  `inline JS 去掉内联表后 ${coreJs.length} 字符，spriteUrl 补丁 ${patchedMatches.length} 处，反向还原==dist(${distJsName}) => ${jsEquivalent}${reverseDiff ? '；' + reverseDiff : ''}`);

// ========================= B. 运行时（file:// + 断网） =========================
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
  for (const c of candidates) if (fs.existsSync(c)) return c;
  throw new Error(`未找到 Edge/Chrome：${candidates.join(', ')}`);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rectCenter = (r) => [r[0] + r[2] / 2, r[1] + r[3] / 2];
function elRect(screen, id) {
  const el = FLOW.ui.screens[screen].elements.find((e) => e.id === id);
  if (!el) throw new Error(`flow-ui-f1.json 缺少 ${screen}.${id}`);
  return el.rect;
}

async function runViewport(browser, label, ctxOpts) {
  const isTouch = Boolean(ctxOpts.hasTouch);
  const ctx = await browser.newContext(ctxOpts);
  await ctx.setOffline(true); // 断网：任何对外请求都会失败
  const p = await ctx.newPage();
  const requests = [];
  const failedRequests = [];
  const errors = [];
  p.on('request', (r) => requests.push(r.url()));
  p.on('requestfailed', (r) => failedRequests.push(`${r.url()} :: ${r.failure() ? r.failure().errorText : '?'}`));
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

  await p.goto(fileUrl, { waitUntil: 'load' });
  await p.waitForFunction(() => Boolean(window.__GAME__) && window.__GAME__.getState().tick > 3, null, { timeout: 20000 });
  await p.waitForFunction(() => {
    const a = window.__GAME__.getState().assets;
    return (a.total > 0 && a.loaded === a.total) || a.failedCount > 0;
  }, null, { timeout: 20000 });

  let s = await getS();
  record(`SH_${label}_TITLE_AND_ASSETS`,
    s.flowState === 'title' && s.activeScreens.join(',') === 'title' && s.overlay === null
      && s.assets.failedCount === 0 && s.assets.loaded === s.assets.total && s.assets.total === 44,
    `flowState=${s.flowState} screens=${s.activeScreens.join('/')} overlay=${s.overlay} 素材 ${s.assets.loaded}/${s.assets.total} failed=${s.assets.failedCount}`);
  record(`SH_${label}_TOUCH_AUTO`, s.touchControlsVisible === isTouch,
    `触控层自动判定=${s.touchControlsVisible}（期望 ${isTouch}）`);

  if (isTouch) {
    const bg = await p.evaluate(() => {
      const ids = ['joystick-base', 'joystick-knob', 'btn-attack', 'btn-dash', 'btn-pause', 'btn-interact'];
      const out = {};
      for (const id of ids) out[id] = getComputedStyle(document.getElementById(id)).backgroundImage.startsWith('url("data:image/png');
      return out;
    });
    const ok = Object.values(bg).every(Boolean);
    record(`SH_${label}_INLINE_TOUCH_SPRITES`, ok, `6 个触控控件背景为 data:image/png: ${JSON.stringify(bg)}`);
  }

  // 1) 标题 → 武器选择（真实输入）
  if (isTouch) await tapLogical(...rectCenter(elRect('title', 'title_start_btn')));
  else await p.keyboard.press('Enter');
  s = await getS();
  record(`SH_${label}_TITLE_TO_WEAPON_SELECT`,
    s.flowState === 'weapon_select' && s.activeScreens.includes('weaponSelect'),
    `flowState=${s.flowState} screens=${s.activeScreens.join('/')}`);

  // 2) 武器选择 → 战斗（真实输入）
  const card = FLOW.ui.screens.weaponSelect.elements.find((e) => e.weaponId);
  if (isTouch) await tapLogical(...rectCenter(card.rect));
  else await p.keyboard.press('Digit1');
  s = await getS();
  record(`SH_${label}_WEAPON_SELECT_TO_PLAYING`,
    s.flowState === 'playing' && s.activeScreens.includes('hud') && s.weaponId === card.weaponId && s.overlay === null,
    `flowState=${s.flowState} screens=${s.activeScreens.join('/')} weaponId=${s.weaponId}（期望 ${card.weaponId}）`);

  // 3) 暂停 → 恢复：桌面 Esc，手机 #btn-pause 与画布「继续」按钮
  if (isTouch) await p.locator('#btn-pause').tap();
  else await p.keyboard.press('Escape');
  s = await getS();
  const pauseOk = s.overlay === 'pause' && s.activeScreens.includes('pause') && s.flowState === 'playing';
  if (isTouch) await tapLogical(...rectCenter(elRect('pause', 'pause_resume_btn')));
  else await p.keyboard.press('Escape');
  s = await getS();
  record(`SH_${label}_PAUSE_AND_RESUME`, pauseOk && s.overlay === null && s.activeScreens.includes('hud'),
    `pause 打开=${pauseOk}，恢复后 overlay=${s.overlay} screens=${s.activeScreens.join('/')}`);

  // 清场，避免真实敌人干扰输入读数或中途弹出三选一
  await p.evaluate(() => {
    const G = window.__GAME__;
    G.debug.setAutoDraftFirst(true);
    G.debug.clearEnemies();
    G.debug.stepFrames(2);
  });

  // 4) 真实输入：移动 + 攻击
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
    joyX = mid.input ? mid.input.joyX : null;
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
  record(`SH_${label}_REAL_INPUT_MOVE_AND_ATTACK`,
    moved > 1 && s.stats.attackCount > before.stats.attackCount,
    `位移=${moved.toFixed(2)}px（${before.player.x.toFixed(1)},${before.player.y.toFixed(1)}→${s.player.x.toFixed(1)},${s.player.y.toFixed(1)}）joyX=${joyX} attackCount ${before.stats.attackCount}→${s.stats.attackCount}`);

  // 5) 布局：可见控件两两不重叠、不越出视口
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
    const outOfBounds = items.filter((r) => r.left < -0.5 || r.top < -0.5 || r.right > vw + 0.5 || r.bottom > vh + 0.5).map((r) => r.id);
    return { ids: items.map((r) => r.id), overlaps, outOfBounds, vw, vh };
  });
  record(`SH_${label}_LAYOUT_NO_OVERLAP`,
    lay.overlaps.length === 0 && lay.outOfBounds.length === 0,
    `视口 ${lay.vw}x${lay.vh} 可见控件=[${lay.ids.join('/')}] 重叠=${JSON.stringify(lay.overlaps)} 越界=${JSON.stringify(lay.outOfBounds)}`);

  // 6) 三选一：真实输入选第 1 张（手机端验证画布按钮可点）
  const draftBefore = await getS();
  await p.evaluate(() => {
    const G = window.__GAME__;
    G.debug.setAutoDraftFirst(false);
    G.debug.openDraft('common', 'level_up');
  });
  await sleep(400);
  s = await getS();
  const draftOpenOk = s.overlay === 'blessing_draft' && s.activeScreens.includes('blessingDraft');
  if (isTouch) await tapLogical(...rectCenter(elRect('blessingDraft', 'draft_card_1')));
  else await p.keyboard.press('Digit1');
  await sleep(120);
  s = await getS();
  record(`SH_${label}_DRAFT_PICK_BY_INPUT`,
    draftOpenOk && s.overlay === null && s.draftsResolved.length === draftBefore.draftsResolved.length + 1
      && s.blessings.length === draftBefore.blessings.length + 1,
    `弹窗打开=${draftOpenOk} 选后 overlay=${s.overlay} draftsResolved ${draftBefore.draftsResolved.length}→${s.draftsResolved.length} 祝福数 ${draftBefore.blessings.length}→${s.blessings.length}`);

  // 7) 推进到结算界面（真实受击 → dying → death）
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
      storedAfter: Boolean(window.localStorage.getItem('eota_save_v1')),
    };
  });
  const gained = settle.settlement ? settle.settlement.shardsGained : -1;
  record(`SH_${label}_REACH_SETTLEMENT`,
    settle.flowState === 'death' && settle.screens.includes('death') && Boolean(settle.settlement)
      && settle.shardsDelta === gained && gained > 0 && settle.runsDelta === 1,
    `步进 ${settle.frames} 帧 flowState=${settle.flowState} screens=${settle.screens.join('/')} overlay=${settle.overlay} 结算=${JSON.stringify(settle.settlement)} 印记入账增量=${settle.shardsDelta}（应=${gained}）局数增量=${settle.runsDelta}`);
  record(`SH_${label}_FILE_ORIGIN_LOCALSTORAGE_SAVE`, settle.storedAfter === true,
    `file:// 下 localStorage 里 eota_save_v1 已写入=${settle.storedAfter}`);

  // 8) 结算 → 标题（真实输入）
  if (isTouch) await tapLogical(...rectCenter(elRect('death', 'death_title_btn')));
  else await p.keyboard.press('Escape');
  await sleep(120);
  s = await getS();
  record(`SH_${label}_SETTLEMENT_TO_TITLE`,
    s.flowState === 'title' && s.overlay === null && s.activeScreens.join(',') === 'title',
    `flowState=${s.flowState} screens=${s.activeScreens.join('/')} overlay=${s.overlay}`);

  // 9) 重新开始一局（真实输入）：标题 → 武器选择 → 战斗
  if (isTouch) await tapLogical(...rectCenter(elRect('title', 'title_start_btn')));
  else await p.keyboard.press('Enter');
  s = await getS();
  const againSelect = s.flowState === 'weapon_select';
  if (isTouch) await tapLogical(...rectCenter(card.rect));
  else await p.keyboard.press('Digit1');
  s = await getS();
  record(`SH_${label}_RESTART_RUN_BY_INPUT`,
    againSelect && s.flowState === 'playing' && s.activeScreens.includes('hud') && s.overlay === null && s.player.alive === true,
    `重开后 flowState=${s.flowState} screens=${s.activeScreens.join('/')} 血量=${s.player.hp} 武器=${s.weaponId}`);

  // 10) 请求审计 + 运行时错误
  const nonSelf = requests.filter((u) => u !== fileUrl);
  const httpReqs = requests.filter((u) => /^https?:/i.test(u));
  record(`SH_${label}_ONLY_SELF_REQUEST`,
    requests.length === 1 && nonSelf.length === 0 && httpReqs.length === 0 && failedRequests.length === 0,
    `请求总数=${requests.length} 非自身=${nonSelf.length} http(s)=${httpReqs.length} 失败=${failedRequests.length} url=${requests[0] || ''}`);
  record(`SH_${label}_NO_RUNTIME_ERRORS`, errors.length === 0, errors.join(' | ') || '0 errors');

  await ctx.close();
}

const report = { startedAt: new Date().toISOString(), file: singleFile, fileBytes: htmlBytes, fileSha256: htmlSha, distDir, results };
const browserPath = findBrowserExecutable();
report.browser = browserPath;
const browser = await chromium.launch({ executablePath: browserPath, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
try {
  await runViewport(browser, 'DESKTOP_1280x720', { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  await runViewport(browser, 'PHONE_390x844', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
} finally {
  await browser.close();
}

report.finishedAt = new Date().toISOString();
report.passCount = results.filter((r) => r.result === 'PASS').length;
report.failCount = results.filter((r) => r.result === 'FAIL').length;
if (reportPath) {
  fs.mkdirSync(path.dirname(path.resolve(reportPath)), { recursive: true });
  fs.writeFileSync(path.resolve(reportPath), `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  console.log(`报告：${path.resolve(reportPath)}`);
}
console.log('SHA256=' + htmlSha + ' BYTES=' + htmlBytes);
console.log(`SH_SUMMARY pass=${report.passCount} fail=${report.failCount}`);
console.log(`SINGLE_HTML_VERIFY=${failed ? 'FAIL' : 'PASS'}`);
process.exitCode = failed ? 1 : 0;
