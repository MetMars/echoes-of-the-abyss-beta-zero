#!/usr/bin/env node
/**
 * #29 单文件 HTML 构建器
 *
 * 只读输入：game/dist（Vite 生产构建产物，不写、不改、不重建它）
 *   - dist/index.html              （外壳，把 script / stylesheet 换成内联）
 *   - dist/assets/index-*.js       （Vite 产物，模块脚本；无 import/export 语句）
 *   - dist/assets/index-*.css
 *   - dist/manifest.json           （素材清单；用来核对 70 张 PNG 一个不少）
 *   - dist/**\/*.png               （70 张，转 data:image/png;base64 后内联）
 *
 * 写出：deliverables/eota-v1-single.html （可用 --out 改到临时文件做对比）
 *
 * 做两处有意的最小变换（其余文本原样保留，可由 verify_single_html.mjs 反向比对）：
 *   1. 在模块脚本开头放入 `globalThis.__EOTA_INLINE_ASSETS__ = { "<相对路径>": "data:image/png;base64,..." }`；
 *   2. 把压缩后的 spriteUrl 函数（唯一一处 `replace(/^\.\//,"")...startsWith(...)` 形状）
 *      改成先查内联表、查不到再回退原相对路径——图片 Image.src、urlFor（CSS background-image）
 *      以及 iconUrl 都经过它，因此所有素材请求都变成 data:，file:// 断网可用。
 *   3. 去掉末尾的 sourceMappingURL 注释（.js.map 不内联）。
 *
 * 用法：node game/tools/build_single_html.mjs [--dist <dir>] [--out <file>]
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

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

const distDir = path.resolve(argValue('--dist', path.join(gameDir, 'dist')));
const outFile = path.resolve(argValue('--out', path.join(repoDir, 'deliverables', 'eota-v1-single.html')));

const sha256 = (data) => crypto.createHash('sha256').update(data).digest('hex');
const fail = (msg) => { throw new Error('[build_single_html] ' + msg); };

function walk(dir, base = dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(full, base, out);
    else if (ent.isFile()) out.push(path.relative(base, full).split(path.sep).join('/'));
  }
  return out;
}

// ---------- 1. 读 dist 外壳 ----------
const indexHtmlPath = path.join(distDir, 'index.html');
if (!fs.existsSync(indexHtmlPath)) fail('找不到 ' + indexHtmlPath);
const indexHtml = fs.readFileSync(indexHtmlPath, 'utf8');

const scriptTags = [...indexHtml.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>\s*<\/script>/g)];
if (scriptTags.length !== 1) fail(`期望 index.html 恰好 1 个外链 module script，实际 ${scriptTags.length}`);
const scriptTag = scriptTags[0];
const scriptSrc = scriptTag[1];
if (!/^\.\/assets\//.test(scriptSrc)) fail('script src 不是 ./assets/ 相对路径: ' + scriptSrc);

const linkTags = [...indexHtml.matchAll(/<link\b[^>]*>/g)].map((m) => m[0]);
const styleTags = linkTags.filter((t) => /\brel="stylesheet"/.test(t));
if (styleTags.length !== 1) fail(`期望 index.html 恰好 1 个 stylesheet link，实际 ${styleTags.length}`);
const styleHref = (/\bhref="([^"]+)"/.exec(styleTags[0]) || [])[1];
if (!styleHref || !/^\.\/assets\//.test(styleHref)) fail('stylesheet href 不是 ./assets/ 相对路径: ' + String(styleHref));

// 除 script + stylesheet 外，其它 link（favicon）必须已经是 data:
for (const t of linkTags) {
  if (t === styleTags[0]) continue;
  const href = (/\bhref="([^"]*)"/.exec(t) || [])[1] ?? '';
  if (!href.startsWith('data:')) fail('index.html 有非内联的 link：' + t.slice(0, 120));
}
// 不许有内联/外部其它 script
if ((indexHtml.match(/<script\b/g) || []).length !== 1) fail('index.html 里 script 标签数量不为 1，无法安全替换');

const jsPath = path.join(distDir, scriptSrc.replace(/^\.\//, ''));
const cssPath = path.join(distDir, styleHref.replace(/^\.\//, ''));
if (!fs.existsSync(jsPath)) fail('找不到 JS 产物 ' + jsPath);
if (!fs.existsSync(cssPath)) fail('找不到 CSS 产物 ' + cssPath);
let js = fs.readFileSync(jsPath, 'utf8');
const css = fs.readFileSync(cssPath, 'utf8');

// ---------- 2. 清单与 PNG 一一对应 ----------
const manifestPath = path.join(distDir, 'manifest.json');
if (!fs.existsSync(manifestPath)) fail('找不到 ' + manifestPath);
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
if (!Array.isArray(manifest.assets)) fail('manifest.json 缺少 assets[]');
const manifestRel = manifest.assets.map((a) => String(a.path).replace(/^assets\/pixel\//, ''));
const diskPng = walk(distDir).filter((f) => f.toLowerCase().endsWith('.png'));
const manifestSet = new Set(manifestRel);
const diskSet = new Set(diskPng);
if (manifestSet.size !== manifestRel.length) fail('manifest assets 有重复 path');
if (diskSet.size !== diskPng.length) fail('dist 有重复 PNG 路径');
for (const r of manifestSet) if (!diskSet.has(r)) fail('manifest 有、dist 缺的 PNG：' + r);
for (const r of diskSet) if (!manifestSet.has(r)) fail('dist 有、manifest 未登记的 PNG：' + r);
if (diskPng.length !== 70) fail(`dist PNG 数量期望 70，实际 ${diskPng.length}`);

// ---------- 3. 内联素材表 ----------
const inlined = {};
let pngBytes = 0;
for (const rel of [...diskPng].sort()) {
  const buf = fs.readFileSync(path.join(distDir, rel));
  if (buf.length < 8 || buf.readUInt32BE(0) !== 0x89504e47 || buf.readUInt32BE(4) !== 0x0d0a1a0a) fail('不是 PNG：' + rel);
  pngBytes += buf.length;
  inlined[rel] = 'data:image/png;base64,' + buf.toString('base64');
}
const inlineMapJson = JSON.stringify(inlined);
if ((inlineMapJson.match(/data:image\/png;base64,/g) || []).length !== diskPng.length) fail('内联表条目数不对');

// ---------- 4. 改写 spriteUrl（只改这一处） + 去 sourcemap ----------
// 旧炮制后形状（BfSkvBGF 产物里唯一一处）：function tt(i){const e=i.replace(/^\.\//,"");return e.startsWith(ut)?e.slice(ut.length):e.replace(/^\/+/,"")}
const spriteUrlRe = /function ([A-Za-z0-9_$]+)\(([A-Za-z0-9_$]+)\)\{const ([A-Za-z0-9_$]+)=\2\.replace\(\/\^\\\.\\\/\/,""\);return \3\.startsWith\(([A-Za-z0-9_$]+)\)\?\3\.slice\(\4\.length\):\3\.replace\(\/\^\\\/\+?\/,""\)\}/g;
const matches = [...js.matchAll(spriteUrlRe)];
if (matches.length !== 1) fail(`期望找到 1 处 spriteUrl 形状的函数，实际 ${matches.length}`);
const [m0, fnName, param, tmp, prefixVar] = matches[0];
const patchedFn = `function ${fnName}(${param}){const ${tmp}=${param}.replace(/^\\.\\//,"");const r=${tmp}.startsWith(${prefixVar})?${tmp}.slice(${prefixVar}.length):${tmp}.replace(/^\\/+/,"");const m=globalThis.__EOTA_INLINE_ASSETS__;return m&&Object.prototype.hasOwnProperty.call(m,r)?m[r]:r}`;
js = js.replace(spriteUrlRe, () => patchedFn);

// 源地图注释在 file:// 下不会被浏览器主动取，但去掉更干净（.map 不内联）
const before = js.length;
js = js.replace(/\n?\/\/# sourceMappingURL=[^\n]*\n?$/, '\n');
if (js.length === before) fail('没有找到 sourceMappingURL 注释（产物可能变了）');

// 不允许内联块被它自己的内容提前截断
if (/<\/script/i.test(js) || /<\/style/i.test(css)) fail('JS/CSS 文本里出现 </script 或 </style，不能直接内联');
if (js.includes('<!--') || css.includes('<!--')) fail('JS/CSS 文本里出现 <!--，内联块解析有风险');

const inlinePrefix =
  '/* eota-single-html:inline-assets:begin */\n' +
  'globalThis.__EOTA_INLINE_ASSETS__=' + inlineMapJson + ';\n' +
  '/* eota-single-html:inline-assets:end */\n';
const inlineScript = inlinePrefix + js;

// ---------- 5. 组装单文件 ----------
let outHtml = indexHtml.replace(scriptTag[0], () => '<script type="module">\n' + inlineScript + '\n</script>');
outHtml = outHtml.replace(styleTags[0], () => '<style>\n' + css + '\n</style>');

if (outHtml.includes('src="./') || outHtml.includes('href="./')) fail('单文件里仍残留相对路径 src/href');
if (!outHtml.includes(inlinePrefix.trimEnd())) fail('组装后找不到内联素材表标记');

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, outHtml, 'utf8');

const outSha = sha256(Buffer.from(outHtml, 'utf8'));
console.log('build_single_html inputs (read-only from dist):');
for (const f of ['index.html', scriptSrc.replace(/^\.\//, ''), styleHref.replace(/^\.\//, ''), 'manifest.json']) {
  const b = fs.readFileSync(path.join(distDir, f));
  console.log(`  ${f}\t${b.length}\tsha256 ${sha256(b)}`);
}
console.log(`  png files: ${diskPng.length}  raw bytes: ${pngBytes}  inline map chars: ${inlineMapJson.length}`);
console.log(`  spriteUrl function: ${m0} -> ${patchedFn.slice(0, 90)}...`);
console.log(`output: ${outFile}`);
console.log(`  bytes ${Buffer.byteLength(outHtml, 'utf8')}  sha256 ${outSha}`);
console.log('SINGLE_HTML_BUILD=PASS');
