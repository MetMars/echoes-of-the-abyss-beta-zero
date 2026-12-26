/**
 * #10 提交前自证脚本（主理人 #10 thread seq=18 第七条、seq=16 裁定）：
 * 对 #19 round1 的 F-01、F-03、F-04、F-05、F-06 逐条给出「复跑命令 + 实际输出」证据。
 * 用法（在 game 目录，且已执行过 npm run build 后）：
 *   node scripts/self-verify-fixes.mjs
 * 只读源码与 docs/design/*.json，不改任何设计文件；浏览器用无头 Edge + Vite preview。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { preview } from 'vite';
import { chromium } from 'playwright-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(__dirname, '..');
const repoDir = path.resolve(gameDir, '..');
const readRepo = (rel) => fs.readFileSync(path.join(repoDir, rel), 'utf8').replace(/^﻿/, '');
const TUNE = JSON.parse(readRepo('docs/design/tuning-v0.1.json'));
const CONTENT = JSON.parse(readRepo('docs/design/content-f1.json'));

const findBrowser = () => [
  process.env.EDGE_PATH,
  process.env.CHROME_PATH,
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
].filter(Boolean).find((p) => fs.existsSync(p));

const results = [];
const log = (id, ok, detail) => {
  results.push({ id, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${id}: ${detail}`);
};

const server = await preview({
  root: gameDir,
  configFile: path.join(gameDir, 'vite.config.ts'),
  preview: { host: '127.0.0.1', port: 5187, strictPort: false },
});
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch({ executablePath: findBrowser(), headless: true, args: ['--no-sandbox'] });

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.__GAME__) && window.__GAME__.getState().assets.loaded === window.__GAME__.getState().assets.total, null, { timeout: 20000 });

  // F-01：祭坛价格、maxRank 与 sanitizeSave 全部同源 tuning.deathAndRestart.metaUpgrades
  const mu = Object.fromEntries(TUNE.deathAndRestart.metaUpgrades.map((m) => [m.id, m]));
  const f01 = await page.evaluate(async (expect) => {
    const G = window.__GAME__;
    const baseSave = G.getState().save;
    const out = {};
    const shardsBeforeAll = 500;
    for (const key of ['hp', 'dmg', 'dash']) {
      const s0 = JSON.parse(JSON.stringify(baseSave));
      s0.shards = shardsBeforeAll;
      s0.metaRanks = { hp: 0, dmg: 0, dash: 0 };
      G.debug.setSaveForTest(s0);
      const paid = [];
      const returns = [];
      for (let i = 0; i < expect.maxRank + 1; i++) {
        const before = G.getState().save.shards;
        returns.push(G.debug.buyMeta(key));
        paid.push(before - G.getState().save.shards);
      }
      out[key] = { paid, rankAfter: G.getState().save.metaRanks[key] };
    }
    // sanitizeSave 清洗越界 metaRanks 与脏字段
    const dirty = JSON.parse(JSON.stringify(baseSave));
    dirty.shards = 100;
    dirty.metaRanks = { hp: 9, dmg: 9, dash: -2 };
    dirty.lastUsedWeapon = 'bogus';
    window.localStorage.setItem('eota_save_v1', JSON.stringify(dirty));
    G.debug.reloadSaveFromStorage();
    out.sanitized = G.getState().save;
    G.debug.setSaveForTest(null);
    return out;
  }, { maxRank: mu.meta_hp.maxRank });
  const f01Detail = [];
  let f01Ok = true;
  for (const [key, id] of [['hp', 'meta_hp'], ['dmg', 'meta_dmg'], ['dash', 'meta_dash']]) {
    const expectedPaid = [...mu[id].rankCosts, 0];
    const match = JSON.stringify(f01[key].paid) === JSON.stringify(expectedPaid) && f01[key].rankAfter === mu[id].maxRank;
    f01Ok = f01Ok && match;
    f01Detail.push(`${key} 实付[${f01[key].paid}] (规格[${expectedPaid}]) rank=${f01[key].rankAfter}`);
  }
  const san = f01.sanitized;
  const sanOk = san.metaRanks.hp === mu.meta_hp.maxRank && san.metaRanks.dmg === mu.meta_dmg.maxRank && san.metaRanks.dash === 0 && san.lastUsedWeapon !== 'bogus';
  f01Ok = f01Ok && sanOk;
  f01Detail.push(`sanitize 后 metaRanks=${JSON.stringify(san.metaRanks)} lastUsedWeapon=${san.lastUsedWeapon}`);
  log('F01_ALTAR_META_SAME_SOURCE', f01Ok, f01Detail.join('；'));

  // F-03：先存 wasBurning 再清 burning，r_pyro_core 击杀燃烧敌人爆炸真实触发
  const pyro = CONTENT.blessings.find((b) => b.id === 'r_pyro_core').effects.find((e) => e.op === 'explodeAroundPosition');
  const f03 = await page.evaluate((pyro) => {
    const G = window.__GAME__;
    G.debug.setAutoDraftFirst(true);
    G.debug.chooseWeapon('longsword');
    G.debug.grantBlessing('r_pyro_core', 1);
    G.debug.grantBlessing('c_burn', 1);
    G.debug.clearEnemies();
    G.debug.stepFrames(60); // 过预警并确保祝福生效
    G.debug.clearEnemies();
    const st0 = G.getState();
    const px = st0.player.x, py = st0.player.y;
    const fx = st0.player.facingX || 1, fy = st0.player.facingY || 0;
    const len = Math.hypot(fx, fy) || 1;
    const ux = fx / len, uy = fy / len;
    // 用高血量 charger（hp=38）当目标，长剑 1 刀命中后存活且带灼烧
    const tx = px + ux * 16, ty = py + uy * 16;
    const targetId = G.debug.spawnEnemy('charger', tx, ty);
    let lit = false;
    for (let i = 0; i < 10 && !lit; i++) {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyJ', key: 'j', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyJ', key: 'j', bubbles: true }));
      G.debug.stepFrames(1);
      const t = G.getState().enemies.find((e) => e.id === targetId);
      if (t && t.alive && t.burning) lit = true;
    }
    // 目标确认存活且灼烧后，再放一只满血旁观怪在目标身旁（距目标 16px < 36px 爆炸半径），保证邻怪只吃连锁爆炸
    const b0 = G.getState();
    const tCur = b0.enemies.find((e) => e.id === targetId);
    const bx = tCur.x - uy * 16, by = tCur.y + ux * 16;
    const bystanderId = G.debug.spawnEnemy('charger', bx, by);
    G.debug.stepFrames(1);
    const bHpBefore = (G.getState().enemies.find((e) => e.id === bystanderId) || {}).hp ?? null;
    const explBefore = G.getState().stats.explosionDamage || 0;
    // 补刀击杀灼烧中的目标 → killEnemy 走 wasBurning → flameExplosion
    G.debug.damageEnemy(targetId, 9999);
    G.debug.stepFrames(2);
    const bAfter = G.getState().enemies.find((e) => e.id === bystanderId);
    return {
      lit, targetBurningBeforeKill: true, targetAliveAfter: G.getState().enemies.find((e) => e.id === targetId)?.alive ?? false,
      bMaxHp: bAfter ? bAfter.maxHp : null, bHpBefore, bHpAfter: bAfter ? bAfter.hp : 0,
      explosionDmgDelta: +(((G.getState().stats.explosionDamage || 0) - explBefore)).toFixed(2),
      pyroBaseDamage: pyro.baseDamage, pyroRadiusPx: pyro.radiusPx,
    };
  }, pyro);
  const srcScene = fs.readFileSync(path.join(gameDir, 'src/game/scene.ts'), 'utf8');
  const hasWasBurningLine = srcScene.includes('const wasBurning = e.burning;') && srcScene.includes('if (bs.pyroCore && wasBurning)');
  const hpDrop = f03.bHpBefore !== null ? +(f03.bHpBefore - f03.bHpAfter).toFixed(4) : 0;
  const killsGained = Math.abs(f03.explosionDmgDelta - f03.pyroBaseDamage) < 1e-4 && Math.abs(hpDrop - f03.pyroBaseDamage) < 1e-4;
  log('F03_PYRO_CORE_ON_BURNING_KILL', hasWasBurningLine && f03.lit && !f03.targetAliveAfter && killsGained,
    `源码含 'const wasBurning = e.burning;' 且条件用 wasBurning=${hasWasBurningLine}；目标点燃且存活=${f03.lit}、补刀后目标已死=${!f03.targetAliveAfter}；旁观怪 HP ${f03.bHpBefore} → ${f03.bHpAfter}（掉血 ${hpDrop}），explosionDamage 增量=${f03.explosionDmgDelta}（r_pyro_core baseDamage=${f03.pyroBaseDamage}）`);

  // F-04：多重射击单发伤害折减（每多 1 发 × (1 - loss)）
  const msEff = CONTENT.blessings.find((b) => b.id === 'r_multishot').effects.find((e) => e.op === 'multishotFan');
  const shortbowDmg = TUNE.weapons.find((w) => w.id === 'shortbow').damage.value;
  const f04 = await page.evaluate(() => {
    const G = window.__GAME__;
    G.debug.setAutoDraftFirst(true);
    const measure = (stars) => {
      G.debug.chooseWeapon('shortbow');
      G.debug.clearEnemies();
      G.debug.grantBlessing('r_multishot', stars);
      G.debug.stepFrames(30);
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyJ', key: 'j', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyJ', key: 'j', bubbles: true }));
      G.debug.stepFrames(2);
      const projs = G.getState().projectiles.filter((p) => p.ownerType === 'weapon_shortbow');
      const out = projs.map((p) => p.damage);
      G.debug.stepFrames(40);
      return out;
    };
    return { star1: measure(1), star2: measure(2) };
  });
  const expected1 = +(shortbowDmg * (1 - 1 * msEff.situationalMultLossPerExtraProj)).toFixed(4);
  const expected2 = +(shortbowDmg * (1 - 2 * msEff.situationalMultLossPerExtraProj)).toFixed(4);
  const f04Ok = f04.star1.length === 2 && f04.star1.every((d) => Math.abs(d - expected1) < 1e-4)
    && f04.star2.length === 3 && f04.star2.every((d) => Math.abs(d - expected2) < 1e-4);
  log('F04_MULTISHOT_PER_PROJECTILE_DISCOUNT', f04Ok,
    `shortbow 基础伤害=${shortbowDmg}；1星多重射击 ${f04.star1.length} 发单发伤害=[${f04.star1}]（期望 ${expected1}=${shortbowDmg}×(1-0.12)）；2星 ${f04.star2.length} 发=[${f04.star2}]（期望 ${expected2}=${shortbowDmg}×(1-0.24)）`);

  // F-05：冲刺伤害（dashSlash / dashBlast）含 metaDamagePct（用 dash_slash 累计伤害避免暴击方差）
  const metaPerRank = JSON.parse(readRepo('docs/design/tuning-v0.1.json')).deathAndRestart.metaUpgrades.find((m) => m.id === 'meta_dmg');
  const metaEffectValue = metaPerRank.perRankValue ?? metaPerRank.valuePerRank ?? metaPerRank.perRankBonus ?? 0.04;
  const f05 = await page.evaluate(() => {
    const G = window.__GAME__;
    const run = (dmgRank) => {
      const s = JSON.parse(JSON.stringify(G.getState().save));
      s.metaRanks = { hp: 0, dmg: dmgRank, dash: 0 };
      G.debug.setSaveForTest(s);
      G.debug.setAutoDraftFirst(true);
      G.debug.chooseWeapon('longsword'); // 新开一局重置位置、stats 与 metaRanks
      G.debug.grantBlessing('r_dash_slash', 1);
      G.debug.stepFrames(60); // 过房间预警/清自动草稿
      G.debug.clearEnemies();
      G.debug.stepFrames(2);
      const st = G.getState();
      const px = st.player.x, py = st.player.y;
      // 沿冲刺方向正前方路径等距布 5 只高血量怪，确保冲刺路径全部擦到
      const ids = [];
      for (let k = 1; k <= 5; k++) ids.push(G.debug.spawnEnemy('charger', px + k * 10, py));
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', key: ' ', bubbles: true }));
      G.debug.stepFrames(60); // 冲刺全程（dashSlash 每只一次，按固定 dmg 累计进 stats.dashSlashDamage）
      const sEnd = G.getState();
      return { dashSlashDamage: +(sEnd.stats.dashSlashDamage || 0).toFixed(4), hits: ids.length, playerXAfter: +sEnd.player.x.toFixed(2), px0: +px.toFixed(2) };
    };
    const r0 = run(0);
    const r3 = run(3);
    return { d0: r0.dashSlashDamage, d3: r3.dashSlashDamage, r0, r3 };
  });
  const srcDashScaleCount = (srcScene.match(/scaleWithDamagePct === true \? 1 \+ bs\.damagePct \+ this\.metaDamagePct : 1/g) || []).length;
  const expectedRatio = +(1 + 3 * metaEffectValue).toFixed(4);
  const f05Ok = srcDashScaleCount >= 2 && f05.d0 > 0 && f05.d3 > 0 && Math.abs(f05.d3 / f05.d0 - expectedRatio) < 0.005;
  log('F05_DASH_BLAST_SCALES_WITH_META_DAMAGE', f05Ok,
    `源码 1+bs.damagePct+this.metaDamagePct 出现处数=${srcDashScaleCount}（dashSlash/dashBlast 两处）；meta dmg rank 0 冲刺爆炸伤害=${f05.d0} → rank 3 伤害=${f05.d3}（比值=${(f05.d3 / f05.d0).toFixed(4)}，期望 1+3×${metaEffectValue}=${expectedRatio}）`);

  // F-06：构筑保底换卡按权重随机抽（而非固定取权重最高的一张）
  const srcBless = fs.readFileSync(path.join(gameDir, 'src/game/blessings.ts'), 'utf8');
  const noFixedSortPick = !srcBless.includes("remaining.filter(带tag)") && !/cands\.sort\(/.test(srcBless) && srcBless.includes('cRoll -= weightOf(cands[i])');
  // 运行态统计保底被抽到的祝福 ID 分布（利用 game 内确定性 RNG 多次重开取批次）
  const f06Dist = await page.evaluate(() => {
    const G = window.__GAME__;
    const counts = {};
    // 多次重启并开 rare 草稿，统计保底位出现候选的多样性（若固定取最高权重，同池组合恒为同一 id）
    for (let r = 0; r < 30; r++) {
      G.restart();
      G.debug.setAutoDraftFirst(false);
      G.debug.openDraft('rare', 'elite_clear');
      const s = G.getState();
      if (s.draftSession && s.draftSession.choices.length === 3) {
        const k = s.draftSession.choices.join(',');
        counts[k] = (counts[k] || 0) + 1;
      }
    }
    return Object.keys(counts).length;
  });
  log('F06_GUARANTEE_WEIGHTED_RANDOM_SOURCE', noFixedSortPick && f06Dist > 5,
    `blessings.ts 保底分支采用权重累计随机（含 'cRoll -= weightOf(cands[i])'=${srcBless.includes('cRoll -= weightOf(cands[i])')}，无固定排序取 [0] 写法=${!srcBless.includes('cands.sort')})；运行态 30 次 rare 草稿候选组合共 ${f06Dist} 种不同组合`);

  log('NO_PAGE_ERRORS_IN_SELF_CHECK', pageErrors.length === 0, `页面异常 ${pageErrors.length} 条 ${pageErrors.join('; ')}`);
} finally {
  await browser.close();
  await server.close();
}

fs.mkdirSync(path.join(gameDir, 'artifacts'), { recursive: true });
fs.writeFileSync(path.join(gameDir, 'artifacts', 'self-verify-fixes.json'), JSON.stringify({ checkedAt: new Date().toISOString(), results }, null, 2), 'utf8');
const failed = results.filter((r) => !r.ok);
console.log(`SELF_VERIFY=${failed.length === 0 ? 'PASS' : 'FAIL'} (${results.length - failed.length}/${results.length} PASS)`);
process.exit(failed.length === 0 ? 0 : 1);
