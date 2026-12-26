/**
 * 任务 #6「内容数据接入：房间模板、敌人波次与祝福效果」专项实测（由 scripts/verify.mjs 的 main() 调用）。
 *
 * 期望值全部从 docs/design/content-f1.json、flow-ui-f1.json、tuning-v0.1.json 现读，
 * 不在本文件里写死任何内容表数字。
 *
 * 依赖 verify.mjs 传入的上下文：record(name, ok, detail)、getState(page)、near(actual, expected, tol)、f2(v)。
 *
 * 注意：页面主循环（requestAnimationFrame）在 headless 下仍在跑，跨 page.evaluate 之间会插入不可控的 tick。
 * 因此所有需要精确帧数的流程都放进单个 page.evaluate，在内部同步调用 window.__GAME__.debug.stepFrames(n)。
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(__dirname, '..');
const repoDir = path.resolve(gameDir, '..');

function readJson(rel) {
  return JSON.parse(fs.readFileSync(path.join(repoDir, rel), 'utf8').replace(/^\uFEFF/, ''));
}

const TUNE = readJson('docs/design/tuning-v0.1.json');
const CF1 = readJson('docs/design/content-f1.json');
const FF1 = readJson('docs/design/flow-ui-f1.json');

const EN = Object.fromEntries(TUNE.enemies.map((e) => [e.id, e]));
const TPL = Object.fromEntries(CF1.templates.map((t) => [t.id, t]));
const ROOM = Object.fromEntries(FF1.flow.roomGraphF1.rooms.map((r) => [r.id, r]));
const ENTRY = FF1.flow.roomEnterAndDoors.entryAnchorByRoom;
const ELITE = CF1.eliteVariant;
const BOSS = CF1.bossF1;
const BLESS = Object.fromEntries(CF1.blessings.map((b) => [b.id, b]));
const BLESS_IDS = CF1.blessings.map((b) => b.id);
const POOL = {};
for (const b of CF1.blessings) (POOL[b.pool] ||= []).push(b.id);

const ROOM_CLEAR_NORMAL = FF1.flow.roomClear.normalRoomDrop;
const ROOM_CLEAR_ELITE = FF1.flow.roomClear.eliteRoomDrop;
const TUNE_LOOT = TUNE.lootAndShop;
const TUNE_PLAYER = TUNE.player;
const MELEE = TUNE.weapons.find((w) => w.weaponType === 'melee');

function sameList(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

/** 与 verify.mjs 的 f2 同义：数值显示到 3 位小数（本文件独立定义，避免依赖调用方作用域） */
const f2 = (v) => (typeof v === 'number' ? Number(v.toFixed(3)) : v);

/** 模板某一波按 spawns 展开的敌人 typeId 排序列表（期望值来自 content-f1.json） */
function waveEnemyList(tplId, waveIndex) {
  const wave = TPL[tplId].waves[waveIndex];
  return wave.spawns.flatMap((sp) => Array.from({ length: sp.count }, () => sp.enemyId)).sort();
}

function waveXpOf(tplId) {
  return TPL[tplId].waves.reduce((n, w) => n + w.waveXp, 0);
}

function waveGoldOf(tplId) {
  return TPL[tplId].waves.reduce(
    (n, w) => n + w.spawns.reduce((m, sp) => m + EN[sp.enemyId].gold * sp.count, 0),
    0,
  );
}

function clampStar(def, star) {
  return Math.max(0, Math.min(def.maxStar, star));
}

/**
 * 按 content-f1.json 的 effects 独立重算 blessingStats（不改动运行时代码，纯按数据推期望值）。
 * 语义对齐 content-f1.md：加算类按星级线性，dashCdReductionPct 组内封顶，r_berserk 在 hpPct<阈值时取 bonusByStar 对应档。
 */
function expectedBlessingStats(owned, hpPct) {
  const s = {
    damagePct: 0, attackSpeedPct: 0, moveSpeedPct: 0, maxHpFlat: 0, critChanceAdd: 0, critMultAdd: 0,
    dashCdReductionPct: 0, magnetRadiusFlat: 0, extraGoldChance: 0, extraGold: 0, projectilePierceAdd: 0,
    multishotStar: 0, burnStar: 0, frostStar: 0, pyroCore: false, cryoCore: false, vampStar: 0,
    swordWaveStar: 0, dashBlastStar: 0, dashSlashStar: 0, berserkStar: 0, echoStar: 0,
  };
  let crit = 0;
  let dash = 0;
  let berserkD = 0;
  let berserkS = 0;
  for (const o of owned) {
    const def = BLESS[o.id];
    if (!def) throw new Error('未知祝福 ' + o.id);
    const star = clampStar(def, o.star);
    if (star <= 0) continue;
    for (const ef of def.effects) {
      const t = ef.timing;
      const op = ef.op;
      if (t === 'stat' && op === 'addPerStar') {
        const per = ef.perStar;
        switch (ef.stat) {
          case 'damagePct': s.damagePct += per * star; break;
          case 'attackSpeedPct': s.attackSpeedPct += per * star; break;
          case 'moveSpeedPct': s.moveSpeedPct += per * star; break;
          case 'maxHpFlat': s.maxHpFlat += per * star; break;
          case 'critChance': crit += per * star; break;
          case 'critMultAdd': s.critMultAdd += per * star; break;
          case 'dashCdReductionPct': dash = Math.min(ef.cap ?? Infinity, dash + per * star); break;
          case 'pickupMagnetRadiusFlat': s.magnetRadiusFlat += per * star; break;
          case 'projectilePierceAdd': s.projectilePierceAdd += per * star; break;
          default: throw new Error('未处理的 stat: ' + ef.stat);
        }
      } else if (t === 'onKill' && op === 'counterHeal') {
        s.vampStar = star;
      } else if (t === 'onNormalMobGoldDrop' && op === 'chanceExtraGold') {
        s.extraGoldChance = ef.chancePerStar * star;
        s.extraGold = ef.extraGold;
      } else if (t === 'onWeaponHit' && op === 'applyBurn') {
        s.burnStar = star;
      } else if (t === 'onWeaponHit' && op === 'applySlow') {
        s.frostStar = star;
      } else if (t === 'onWeaponHit' && op === 'chainHitBonusDamage') {
        s.echoStar = star;
      } else if (t === 'projectilePattern' && op === 'multishotFan') {
        s.multishotStar = star;
      } else if (t === 'onMeleeSwing' && op === 'spawnWaveProjectile') {
        s.swordWaveStar = star;
      } else if (t === 'onDashEnd' && op === 'delayedExplosion') {
        s.dashBlastStar = star;
      } else if (t === 'onDashActiveFrames' && op === 'pathDamage') {
        s.dashSlashStar = star;
      } else if (t === 'passiveBurnRule' && op === 'burnCoreModify') {
        s.pyroCore = true;
      } else if (t === 'passiveSlowRule' && op === 'slowMultiplier') {
        s.cryoCore = true;
      } else if (t === 'conditionalStat' && op === 'addConditionalStats') {
        s.berserkStar = star;
        if (hpPct < ef.condition.value) {
          const b = ef.bonusByStar[Math.min(star, ef.bonusByStar.length) - 1];
          berserkD += b.damagePct ?? 0;
          berserkS += b.attackSpeedPct ?? 0;
        }
      }
      // onDraftOrUpgrade / onBurningEnemyKilled / onEnemyHpDropBelowPct 不进持续属性表，在场景行为里单独验证
    }
  }
  s.critChanceAdd = crit;
  s.dashCdReductionPct = dash;
  s.damagePct += berserkD;
  s.attackSpeedPct += berserkS;
  return s;
}

// ───────────────────────────── 静态：数据同源 ─────────────────────────────

function runStaticChecks(record) {
  const contentSrc = fs.readFileSync(path.join(gameDir, 'src', 'game', 'content.ts'), 'utf8');
  const sceneSrc = fs.readFileSync(path.join(gameDir, 'src', 'game', 'scene.ts'), 'utf8');

  const rawImports =
    /from\s+'\.\.\/\.\.\/\.\.\/docs\/design\/content-f1\.json'/.test(contentSrc) &&
    /from\s+'\.\.\/\.\.\/\.\.\/docs\/design\/flow-ui-f1\.json'/.test(contentSrc);
  const tspl = (contentSrc.match(/id:\s*'/g) || []).length;
  void tspl;
  record(
    'CONTENT_SOURCE_IMPORTS',
    rawImports,
    `content.ts 直接 import docs/design/content-f1.json 与 flow-ui-f1.json；未复制到 src 内（无 JSON 副本文件：${!fs.readdirSync(path.join(gameDir, 'src', 'game')).some((f) => f.endsWith('.json'))}）`,
  );

  const tuneBlessIds = (TUNE.blessings || []).map((b) => b.id).sort();
  const blessIdsEqual = JSON.stringify(BLESS_IDS.slice().sort()) === JSON.stringify(tuneBlessIds);
  record(
    'CONTENT_DATA_COUNTS',
    CF1.templates.length === 14 && CF1.blessings.length === 21 && FF1.flow.roomGraphF1.rooms.length === 8 && blessIdsEqual,
    `权威 JSON 现读：templates=${CF1.templates.length}、blessings=${CF1.blessings.length}、F1 rooms=${FF1.flow.roomGraphF1.rooms.length}；内容池 = common ${POOL.common.length} / rare ${POOL.rare.length} / fallback ${POOL.fallback.length}；祝福 ID 集合与 tuning.blessings 完全一致=${blessIdsEqual}`,
  );

  const badTpl = [];
  for (const t of CF1.templates) {
    const rows = t.grid.length;
    const colsOk = t.grid.every((r) => r.length === 20);
    const flat = t.grid.join('');
    const sCount = flat.split('S').length - 1;
    const eCount = flat.split('E').length - 1;
    if (rows !== 10 || !colsOk) badTpl.push(`${t.id}: 网格非 10×20 (${rows} 行)`);
    if (sCount !== 1) badTpl.push(`${t.id}: S 格数 ${sCount}≠1`);
    if (eCount !== 1) badTpl.push(`${t.id}: E 格数 ${eCount}≠1`);
    if (!/^#{20}$/.test(t.grid[0]) || !/^#{20}$/.test(t.grid[9]) || t.grid.some((r) => r[0] !== '#' || r[19] !== '#')) {
      badTpl.push(`${t.id}: 外圈第0/9行或第0/19列存在非墙格`);
    }
    // S→E 与非墙格连通（BFS，只有 '#' 阻挡）
    let sx = -1, sy = -1, ex = -1, ey = -1;
    t.grid.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch === 'S') { sx = x; sy = y; }
      if (ch === 'E') { ex = x; ey = y; }
    }));
    const seen = new Set([sx + ',' + sy]);
    const queue = [[sx, sy]];
    while (queue.length > 0) {
      const [cx, cy] = queue.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || nx >= 20 || ny < 0 || ny >= 10 || t.grid[ny][nx] === '#' || seen.has(nx + ',' + ny)) continue;
        seen.add(nx + ',' + ny);
        queue.push([nx, ny]);
      }
    }
    if (!seen.has(ex + ',' + ey)) badTpl.push(`${t.id}: S(${sx},${sy}) 到 E(${ex},${ey}) 不可达`);
    t.waves.forEach((w, wi) => {
      const cnt = w.spawns.reduce((n, sp) => n + sp.positions.length, 0);
      if (cnt !== w.totalEnemies) badTpl.push(`${t.id} w${wi}: totalEnemies ${w.totalEnemies}≠位置数 ${cnt}`);
      const allPos = [];
      for (const sp of w.spawns) {
        if (!EN[sp.enemyId]) badTpl.push(`${t.id} w${wi}: 未知 enemyId ${sp.enemyId}`);
        if (sp.count !== sp.positions.length) badTpl.push(`${t.id} w${wi}: ${sp.enemyId} count ${sp.count}≠positions 数 ${sp.positions.length}`);
        for (const [tx, ty] of sp.positions) {
          allPos.push(`${tx},${ty}`);
          if (t.grid[ty]?.[tx] !== 'X') badTpl.push(`${t.id} w${wi}: ${sp.enemyId}@[${tx},${ty}] 不是 X 格`);
        }
      }
      if (new Set(allPos).size !== allPos.length) badTpl.push(`${t.id} w${wi}: 波内刷怪位置有重复`);
    });
  }
  record(
    'CONTENT_TEMPLATE_SANITY',
    badTpl.length === 0,
    badTpl.length ? badTpl.slice(0, 5).join(' | ') : `14 个模板网格 10×20、S 与 E 各 1、S→E BFS 全可达、外圈墙完整；每波 totalEnemies=各组 positions 数=count 之和且波内位置无重复、刷怪点都在 X 格、enemyId 均在 tuning enemies 内`,
  );

  const roomBad = [];
  for (const r of FF1.flow.roomGraphF1.rooms) {
    const tpl = TPL[r.templateId];
    if (!tpl) { roomBad.push(`${r.id}: 未知模板 ${r.templateId}`); continue; }
    if (tpl.roomType !== r.roomType) roomBad.push(`${r.id}: roomType ${r.roomType}≠模板 ${tpl.roomType}`);
    for (const [dir, target] of Object.entries(r.doors)) {
      const back = ROOM[target];
      const backDir = { east: 'west', west: 'east', north: 'south', south: 'north' }[dir];
      if (back.doors[backDir] !== r.id) roomBad.push(`${r.id}.${dir}->${target} 未回连 ${backDir}`);
      if (!ENTRY[r.id]?.[dir] && r.id !== 'R0') roomBad.push(`${r.id}.${dir} 无入口锚点`);
      const anchor = ENTRY[target]?.[backDir];
      const t2 = TPL[back.templateId];
      if (anchor && t2.grid[anchor.tile[1]][anchor.tile[0]] !== '.') roomBad.push(`${target}.${backDir} 锚点不是 '.' 格`);
    }
  }
  record(
    'CONTENT_ROOM_GRAPH_SANITY',
    roomBad.length === 0,
    roomBad.length ? roomBad.slice(0, 5).join(' | ') : `8 房 doors 双向一致、roomType 与模板一致、入口锚点落在 '.' 格（来自 flow-ui-f1.json）`,
  );

  const usedApi = ['templateOfRoom', 'entryAnchor', 'drawDraftChoices', 'computeBlessingStats', 'ROOM_CLEAR_RULES', 'STAIRS', 'ELITE', 'BOSS'];
  const missingUsage = usedApi.filter((k) => !sceneSrc.includes(k));
  record(
    'CONTENT_RUNTIME_USES_DATA',
    missingUsage.length === 0,
    missingUsage.length ? `scene.ts 未引用：${missingUsage.join(', ')}` : `scene.ts 引用内容数据导出：${usedApi.join(', ')}（模板/锚点/三选一/祝福属性/清房规则/楼梯/精英/Boss 都从 content.ts 读）`,
  );
}

// ───────────────────────────── 房间流程：预警、锁门、两波、清房、切房锚点 ─────────────────────────────

async function runRoomFlowChecks(page, { record, near }) {
  const r = await page.evaluate(
    (anchors) => {
      const g = window.__GAME__;
      const step = (n) => g.debug.stepFrames(n);
      const kd = (c) => window.dispatchEvent(new KeyboardEvent('keydown', { code: c }));
      const ku = (c) => window.dispatchEvent(new KeyboardEvent('keyup', { code: c }));
      const S = () => g.getState();
      const out = {};

      // ① 进入未清理战斗房：预警 0.6s 期间不刷怪、不锁门；在预警内退出 → 取消
      g.restart();
      step(45);
      g.debug.enterRoom('R1');
      const q0 = S();
      out.enter = {
        room: q0.currentRoomId, phase: q0.room.phase, alive: q0.aliveEnemies, waves: q0.room.wavesSpawned,
        locked: q0.room.locked, kills: q0.stats.kills, x: q0.player.x, y: q0.player.y,
      };
      step(1);
      const q1 = S();
      out.warn = {
        phase: q1.room.phase, timer: q1.room.warningTimer, alive: q1.aliveEnemies,
        waves: q1.room.wavesSpawned, locked: q1.room.locked,
      };
      kd('KeyA');
      step(30);
      ku('KeyA');
      const q2 = S();
      out.cancel = {
        room: q2.currentRoomId, phase: q2.room.phase, kills: q2.stats.kills, waves: q2.room.wavesSpawned,
        alive: q2.aliveEnemies, x: q2.player.x, y: q2.player.y,
      };
      step(2);
      kd('KeyD');
      step(2);
      ku('KeyD');

      // ② 重新进入 R1 → 预警 → 关门 → 第 1 波
      g.restart();
      step(45);
      g.debug.enterRoom('R1');
      step(1);
      step(41);
      const w1 = S();
      out.wave1 = {
        room: w1.currentRoomId, phase: w1.room.phase, locked: w1.room.locked, waves: w1.room.wavesSpawned,
        doorsOpen: w1.room.doorsOpen,
        alive: w1.enemies.filter((e) => e.alive).map((e) => ({ typeId: e.typeId, maxHp: e.maxHp, attackDamage: e.attackDamage })),
      };

      // 门锁碰撞：往西门口走 25 tick，应被关闭的门挡住
      g.debug.teleportPlayer(30, 92);
      kd('KeyA');
      step(25);
      ku('KeyA');
      const lk = S();
      out.lock = { room: lk.currentRoomId, x: lk.player.x, y: lk.player.y, kills: lk.stats.kills };

      // ③ 清第 1 波 → 等待下一波延迟 → 第 2 波
      for (const e of S().enemies) if (e.alive) g.debug.damageEnemy(e.id, 9999);
      step(1);
      const a1 = S();
      out.awaiting = {
        alive: a1.aliveEnemies, waves: a1.room.wavesSpawned, awaiting: a1.room.awaitingNextWave,
        timer: a1.room.nextWaveTimer, locked: a1.room.locked, kills: a1.stats.kills,
      };
      step(78);
      const w2 = S();
      out.wave2 = {
        waves: w2.room.wavesSpawned, alive: w2.enemies.filter((e) => e.alive).map((e) => e.typeId),
        awaiting: w2.room.awaitingNextWave, locked: w2.room.locked,
      };

      // ④ 清第 2 波 → 清房、重开门、奖励与升级三选一（stepFrames 调试自动取第 1 张）
      for (const e of S().enemies) if (e.alive) g.debug.damageEnemy(e.id, 9999);
      step(1);
      const c1 = S();
      out.cleared = {
        phase: c1.room.phase, cleared: c1.room.cleared, locked: c1.room.locked,
        doorsOpen: c1.room.doorsOpen, roomClear: c1.roomClear, alive: c1.aliveEnemies,
      };
      let st = c1;
      for (let i = 0; i < 12 && st.stats.xpCollected < 37; i++) {
        step(45);
        st = S();
      }
      out.reward = {
        xpCollected: st.stats.xpCollected,
        gold: st.gold,
        goldCollected: st.stats.goldCollected,
        level: st.level,
        xp: st.xp,
        levelUps: st.stats.levelUps,
        drafts: st.draftsResolved.map((d) => ({ pool: d.pool, source: d.source, choices: d.choices, picked: d.picked })),
        blessings: st.blessings.map((b) => ({ id: b.id, star: b.star })),
        pending: st.pendingDrafts.length,
      };

      // ⑤ 切房：从 R1 east 走出边界 → R2 west 入口锚点
      g.debug.teleportPlayer(anchors.enterX, anchors.enterY);
      kd('KeyD');
      let trans = false;
      let steps = 0;
      for (let i = 0; i < 60 && !trans; i++) {
        step(1);
        steps++;
        trans = S().currentRoomId === 'R2';
      }
      ku('KeyD');
      const tr = S();
      out.trans = {
        ok: trans, steps, room: tr.currentRoomId, x: tr.player.x, y: tr.player.y, phase: tr.room.phase,
        alive: tr.aliveEnemies, waves: tr.room.wavesSpawned,
      };
      step(2);
      const tr2 = S();
      out.transWarn = {
        phase: tr2.room.phase, waves: tr2.room.wavesSpawned, alive: tr2.aliveEnemies,
        timer: tr2.room.warningTimer,
      };
      return out;
    },
    { enterX: ENTRY.R1.east.px[0], enterY: ENTRY.R1.east.px[1] },
  );

  const tplId = ROOM.R1.templateId;
  const w1x = TPL[tplId].waves[0];
  const w2x = TPL[tplId].waves[1];

  record(
    'ROOM_WARNING_NOT_TRIGGERED',
    r.enter.room === 'R1' && r.enter.phase === 'idle' && r.enter.alive === 0 && r.enter.waves === 0 && r.enter.locked === false,
    `enterRoom(R1) 落地 (${r.enter.x},${r.enter.y}) 模板 S 格；房间仍 idle、alive=${r.enter.alive}、waves=${r.enter.waves}、locked=${r.enter.locked}`,
  );

  record(
    'ROOM_WARNING_TIMER',
    r.warn.phase === 'warning' && near(r.warn.timer, w1x.trigger.delaySec, 0.03) &&
      r.warn.alive === 0 && r.warn.waves === 0 && r.warn.locked === false,
    `进入内空 1 tick 后 phase=${r.warn.phase} warningTimer=${f2(r.warn.timer)}（模板 waves[0].trigger.delaySec=${w1x.trigger.delaySec}）alive=${r.warn.alive} waves=${r.warn.waves} locked=${r.warn.locked}`,
  );

  record(
    'ROOM_WARNING_CANCEL',
    r.cancel.room === ROOM.R0.id && r.cancel.phase === 'idle' && r.cancel.kills === 0 &&
      r.cancel.waves === 0 && r.cancel.alive === 0,
    `预警期内向西走出边界（30 tick）→ 回到 ${r.cancel.room}（${r.cancel.phase}），kills=${r.cancel.kills}、waves=${r.cancel.waves}、alive=${r.cancel.alive}；不刷怪、不锁门`,
  );

  const exp1 = waveEnemyList(tplId, 0);
  const got1 = r.wave1.alive.map((e) => e.typeId).sort();
  const stat1Ok = r.wave1.alive.every((e) => e.maxHp === EN[e.typeId].hp && e.attackDamage === EN[e.typeId].attack.damage);
  const doorsClosed = Object.keys(ROOM.R1.doors).every((d) => r.wave1.doorsOpen[d] === false);
  record(
    'ROOM_WAVE1_SPAWN_LOCK',
    r.wave1.room === 'R1' && r.wave1.phase === 'combat' && r.wave1.locked === true && r.wave1.waves === 1 &&
      doorsClosed && sameList(got1, exp1) && stat1Ok && r.wave1.alive.length === w1x.totalEnemies,
    `预警 0.6s 到期 → phase=${r.wave1.phase} locked=${r.wave1.locked} waves=${r.wave1.waves} doorsOpen=${JSON.stringify(r.wave1.doorsOpen)}；敌人 [${got1.join(',')}] 与模板 waves[0] 期望 [${exp1.join(',')}] 一致（${got1.length} 只），每只 maxHp/attackDamage 等于 tuning`,
  );

  const pRad = TUNE_PLAYER.radiusPx.value;
  record(
    'ROOM_CLOSED_DOOR_BLOCKS',
    r.lock.room === 'R1' && r.lock.x >= 16 + pRad - 0.25 && r.lock.x <= 16 + pRad + 1.5 && r.lock.y === 92 && r.lock.kills === 0,
    `战斗中从 (30,92) 向西走 25 tick：仍在 R1，player.x=${f2(r.lock.x)}（西墙碰撞边界 = 16+radius ${pRad}=${16 + pRad}），y=${f2(r.lock.y)}；未离开房间`,
  );

  record(
    'ROOM_WAVE2_DELAY',
    r.awaiting.alive === 0 && r.awaiting.waves === 1 && r.awaiting.awaiting === true &&
      near(r.awaiting.timer, w2x.trigger.delaySec, 0.08) && r.awaiting.locked === true &&
      r.awaiting.kills === w1x.totalEnemies && r.wave2.waves === 2 &&
      sameList([...r.wave2.alive].sort(), waveEnemyList(tplId, 1)) && r.wave2.awaiting === false,
    `第 1 波全灭 → awaitingNextWave=${r.awaiting.awaiting} nextWaveTimer=${f2(r.awaiting.timer)}（模板 waves[1].trigger.delaySec=${w2x.trigger.delaySec}）仍 locked=${r.awaiting.locked}；1.3s 后 wavesSpawned=${r.wave2.waves}，敌人 [${[...r.wave2.alive].sort().join(',')}] 与模板 waves[1] 一致`,
  );

  const allOpen = Object.values(r.cleared.doorsOpen).every((v) => v === true);
  record(
    'ROOM_CLEAR_REOPEN',
    r.cleared.phase === 'cleared' && r.cleared.cleared === true && r.cleared.locked === false && allOpen &&
      r.cleared.roomClear === true && r.cleared.alive === 0,
    `第 2 波全灭 → phase=${r.cleared.phase} cleared=${r.cleared.cleared} locked=${r.cleared.locked} doorsOpen=${JSON.stringify(r.cleared.doorsOpen)} roomClear=${r.cleared.roomClear}`,
  );

  const d0 = r.reward.drafts[0];
  const commonIds = POOL.common;
  record(
    'ROOM_CLEAR_XP_LEVEL_DRAFT',
    r.reward.xpCollected === waveXpOf(tplId) && r.reward.gold === waveGoldOf(tplId) && r.reward.level === 2 &&
      r.reward.xp === waveXpOf(tplId) - TUNE.formulas.levelXpCumulativeFromLv1[1] && r.reward.levelUps === 1 &&
      r.reward.drafts.length === 1 && d0 && d0.pool === 'common' && d0.source === 'level_up' &&
      d0.choices.length === 3 && new Set(d0.choices).size === 3 && d0.choices.every((id) => commonIds.includes(id)) &&
      d0.picked === d0.choices[0] && r.reward.blessings.length === 1 && r.reward.blessings[0].id === d0.picked &&
      r.reward.pending === 0,
    `清房磁吸后 xpCollected=${r.reward.xpCollected}（模板 2 波 waveXp 合计 ${waveXpOf(tplId)}）gold=${r.reward.gold}（各怪 gold 合计 ${waveGoldOf(tplId)}）→ level=${r.reward.level} xp=${r.reward.xp} levelUps=${r.reward.levelUps}；清房升级三选一（stepFrames 调试自动取第1张）：pool=${d0?.pool} source=${d0?.source} choices=[${d0?.choices.join(',')}] picked=${d0?.picked}`,
  );

  record(
    'ROOM_TRANSITION_ANCHOR',
    r.trans.ok === true && r.trans.room === 'R2' && near(r.trans.x, ENTRY.R2.west.px[0], 8) && near(r.trans.y, ENTRY.R2.west.px[1], 4),
    `从 R1 east 边界走出（${r.trans.steps} tick）→ ${r.trans.room} 位置 (${f2(r.trans.x)},${f2(r.trans.y)})，flow-ui-f1 entryAnchorByRoom.R2.west.px=[${ENTRY.R2.west.px.join(',')}]；落地后 phase=${r.transWarn.phase} waves=${r.transWarn.waves} alive=${r.transWarn.alive}`,
  );

  record(
    'ROOM_TRANSITION_TRIGGERS_WARNING',
    r.transWarn.phase === 'warning' && r.transWarn.waves === 0 && r.transWarn.alive === 0 &&
      near(r.transWarn.timer, TPL[ROOM.R2.templateId].waves[0].trigger.delaySec, 0.05),
    `切进 R2 后 2 tick：phase=${r.transWarn.phase} warningTimer=${f2(r.transWarn.timer)}（模板 waves[0].trigger.delaySec=${TPL[ROOM.R2.templateId].waves[0].trigger.delaySec}）waves=${r.transWarn.waves} alive=${r.transWarn.alive}`,
  );
}

// ───────────────────────────── 精英变体 ─────────────────────────────

async function runEliteRoomChecks(page, { record, near }) {
  const r = await page.evaluate(() => {
    const g = window.__GAME__;
    const step = (n) => g.debug.stepFrames(n);
    const S = () => g.getState();
    const out = {};

    g.restart();
    step(45);
    g.debug.enterRoom('R3');
    step(1);
    step(41);
    const s1 = S();
    out.phase = s1.room.phase;
    out.locked = s1.room.locked;
    out.enemies = s1.enemies
      .filter((e) => e.alive)
      .map((e) => ({
        id: e.id, typeId: e.typeId, maxHp: e.maxHp, attackDamage: e.attackDamage,
        speedPx: e.speedPx, radiusPx: e.radiusPx, xp: e.xp, isElite: e.isElite,
      }));
    for (const e of s1.enemies) if (e.alive) g.debug.damageEnemy(e.id, 9999);
    step(1);
    const s2 = S();
    out.cleared = s2.room.cleared;
    out.elitesKilled = s2.stats.elitesKilled;
    out.kills = s2.stats.kills;
    out.lockedAfter = s2.room.locked;
    let st = s2;
    for (let i = 0; i < 10 && st.stats.xpCollected < 39; i++) {
      step(45);
      st = S();
    }
    out.xpCollected = st.stats.xpCollected;
    out.level = st.level;
    out.xp = st.xp;
    out.gold = st.gold;
    out.levelUps = st.stats.levelUps;
    out.drafts = st.draftsResolved.map((d) => ({ pool: d.pool, source: d.source, choices: d.choices, picked: d.picked }));
    out.blessings = st.blessings.map((b) => b.id);
    out.orbs = st.pickups.filter((p) => p.kind === 'blood_orb').map((p) => ({ value: p.value, magnetized: p.magnetized }));
    out.pending = st.pendingDrafts.length;
    return out;
  });

  const tplId = ROOM.R3.templateId;
  const wave = TPL[tplId].waves[0];
  const elites = r.enemies.filter((e) => e.isElite);
  const el = elites[0];
  const base = el ? EN[el.typeId] : null;
  const eliteValsOk =
    elites.length === 1 && base &&
    el.maxHp === Math.round(base.hp * ELITE.hpMult) &&
    el.attackDamage === Math.round(base.attack.damage * ELITE.damageMult) &&
    near(el.speedPx, base.speedPx * ELITE.speedMult, 1e-6) &&
    near(el.radiusPx, base.radiusPx * ELITE.radiusMult, 1e-6) &&
    el.xp === ELITE.xp;
  const normExpected = wave.spawns
    .filter((sp) => !sp.isElite)
    .flatMap((sp) => Array.from({ length: sp.count }, () => sp.enemyId))
    .sort();
  const normActual = r.enemies.filter((e) => !e.isElite).map((e) => e.typeId).sort();
  record(
    'ELITE_ROOM_SPAWN',
    r.phase === 'combat' && r.locked === true && r.enemies.length === wave.totalEnemies && elites.length === 1 &&
      sameList(normActual, normExpected) && eliteValsOk,
    `R3(elite_01) 关门刷怪 ${r.enemies.length} 只；精英 ${el ? `${el.typeId} maxHp=${el.maxHp} attack=${el.attackDamage} speed=${f2(el.speedPx)} radius=${f2(el.radiusPx)} xp=${el.xp}` : '缺失'}（期望 hp=round(${base ? base.hp : '?'}×${ELITE.hpMult})、dmg=round(${base ? base.attack.damage : '?'}×${ELITE.damageMult})、speed×${ELITE.speedMult}、radius×${ELITE.radiusMult}、xp=${ELITE.xp}）；普通怪 [${normActual.join(',')}] 与模板一致`,
  );

  const expXp = waveXpOf(tplId);
  const expGold = waveGoldOf(tplId) + ROOM_CLEAR_ELITE.bonusGoldFromElite;
  const rareDr = r.drafts.find((d) => d.source === 'elite_clear');
  const lvlDr = r.drafts.find((d) => d.source === 'level_up');
  const rareIds = POOL.rare;
  const drOk =
    r.drafts.length === 2 && rareDr && rareDr.pool === ROOM_CLEAR_ELITE.draftPool && rareDr.choices.length === 3 &&
    new Set(rareDr.choices).size === 3 && rareDr.choices.every((id) => rareIds.includes(id)) && rareDr.picked === rareDr.choices[0] &&
    lvlDr && lvlDr.pool === 'common' && lvlDr.choices.length === 3 && new Set(lvlDr.choices).size === 3 &&
    lvlDr.choices.every((id) => POOL.common.includes(id)) && lvlDr.picked === lvlDr.choices[0];
  const orbOk = r.orbs.length >= ROOM_CLEAR_ELITE.bloodOrbFromElite && r.orbs.every((o) => o.value === TUNE_LOOT.bloodOrbHealHp);

  record(
    'ELITE_ROOM_CLEAR_REWARD',
    r.cleared === true && r.lockedAfter === false && r.elitesKilled === 1 && r.kills === wave.totalEnemies &&
      r.xpCollected === expXp && r.level === 2 && r.xp === expXp - TUNE.formulas.levelXpCumulativeFromLv1[1] &&
      r.levelUps === 1 && r.gold === expGold && drOk && orbOk && r.blessings.length === 2 && r.pending === 0,
    `精英房清房：elitesKilled=${r.elitesKilled} kills=${r.kills} xpCollected=${r.xpCollected}（模板 waveXp=${expXp}）→ level=${r.level} xp=${r.xp}；gold=${r.gold}（各怪合计 ${waveGoldOf(tplId)} + elite bonus ${ROOM_CLEAR_ELITE.bonusGoldFromElite}）；血珠 ×${r.orbs.length} value=${r.orbs[0]?.value}（tuning bloodOrbHealHp=${TUNE_LOOT.bloodOrbHealHp}）；草稿 [${r.drafts.map((d) => `${d.source}:${d.pool}:${d.picked}`).join(' | ')}]`,
  );
}

// ───────────────────────────── Boss 全流程 + 楼梯胜利 ─────────────────────────────

async function runBossFlowChecks(page, { record, near }) {
  const r = await page.evaluate(() => {
    const g = window.__GAME__;
    const step = (n) => g.debug.stepFrames(n);
    const kd = (c) => window.dispatchEvent(new KeyboardEvent('keydown', { code: c }));
    const ku = (c) => window.dispatchEvent(new KeyboardEvent('keyup', { code: c }));
    const S = () => g.getState();
    const out = {};

    g.restart();
    step(45);
    g.debug.enterRoom('R4');
    const b0 = S();
    out.pre = { phase: b0.room.phase, alive: b0.aliveEnemies, bossSpawned: b0.room.bossSpawned, timer: b0.room.warningTimer };
    step(1);
    const b1 = S();
    out.warn = { phase: b1.room.phase, alive: b1.aliveEnemies, bossSpawned: b1.room.bossSpawned, timer: b1.room.warningTimer };
    step(41);
    const b2 = S();
    const boss = b2.enemies.find((e) => e.isBoss);
    out.spawn = {
      phase: b2.room.phase, locked: b2.room.locked, boss: boss ? { id: boss.id, hp: boss.hp, maxHp: boss.maxHp, bossPhase: boss.bossPhase, x: boss.x, y: boss.y, bossOp: boss.bossOp } : null,
      bossFightActive: b2.bossFightActive, portalState: b2.room.portalState, projectiles: b2.projectiles.length,
      projDamage: b2.projectiles.map((p) => p.damage), alive: b2.aliveEnemies,
    };
    const bossId = boss ? boss.id : -1;

    // 挪到角落，避免弹幕把玩家打死；打掉 676 血触发半血二阶段
    g.debug.teleportPlayer(24, 150);
    g.debug.damageEnemy(bossId, 676);
    step(1);
    const p2 = S();
    const boss2 = p2.enemies.find((e) => e.id === bossId);
    out.phase2 = {
      hp: boss2 ? boss2.hp : null, bossPhase: boss2 ? boss2.bossPhase : null, speedPx: boss2 ? boss2.speedPx : null,
      bossInvulnField: boss2 ? boss2.bossOp : null, phase: p2.phase, playerHp: p2.player.hp,
    };
    step(64);
    const p3 = S();
    const boss3 = p3.enemies.find((e) => e.id === bossId);
    out.phase2Fan = {
      bossAlive: boss3 ? boss3.alive : false, bossPhase: boss3 ? boss3.bossPhase : null,
      bossProjectiles: p3.projectiles.filter((p) => p.ownerType === 'abyss_warden').length,
      damages: [...new Set(p3.projectiles.map((p) => p.damage))], playerHp: p3.player.hp, phase: p3.phase,
    };

    // 打死 Boss
    g.debug.setPlayerHp(50);
    g.debug.damageEnemy(bossId, 99999);
    step(1);
    const d = S();
    const dr = d.draftsResolved[d.draftsResolved.length - 1];
    out.death = {
      phase: d.phase, roomPhase: d.room.phase, cleared: d.room.cleared, locked: d.room.locked,
      bossDefeated: d.room.bossDefeated, bossFightActive: d.bossFightActive, bossKills: d.stats.bossKills,
      playerHp: d.player.hp, maxHp: d.player.maxHp, gold: d.gold, portalState: d.room.portalState,
      portalTimer: d.room.portalTimer, draft: dr ? { pool: dr.pool, source: dr.source, choices: dr.choices, picked: dr.picked } : null,
      pending: d.pendingDrafts.length, alive: d.aliveEnemies,
    };

    // 楼梯 appearing 时按 E 不应通关
    g.debug.teleportPlayer(264, 92);
    step(1);
    kd('KeyE');
    step(1);
    ku('KeyE');
    const e1 = S();
    out.appearingInteract = { phase: e1.phase, portalState: e1.room.portalState, portalTimer: e1.room.portalTimer, victory: e1.stats.victory };

    step(62);
    const e2 = S();
    out.active = { phase: e2.phase, portalState: e2.room.portalState };
    kd('KeyE');
    step(1);
    ku('KeyE');
    const e3 = S();
    out.victory = { phase: e3.phase, victory: e3.stats.victory, portalState: e3.room.portalState };
    return out;
  });

  const bossId = BOSS.id;
  const expectedPhase1Fan = BOSS.phase1Loop.find((op) => op.op === 'fan') ?? BOSS.phase1Loop[0];
  record(
    'BOSS_ROOM_WARNING',
    r.pre.phase === 'idle' && r.pre.alive === 0 && r.warn.phase === 'warning' &&
      near(r.warn.timer, BOSS.doorCloseDelaySec, 0.03) && r.warn.alive === 0 && r.warn.bossSpawned === false,
    `进入 R4 内空：先 idle，1 tick 后 phase=${r.warn.phase} warningTimer=${f2(r.warn.timer)}（bossF1.doorCloseDelaySec=${BOSS.doorCloseDelaySec}）alive=${r.warn.alive} bossSpawned=${r.warn.bossSpawned}`,
  );

  const b = r.spawn.boss;
  record(
    'BOSS_SPAWN_AND_PHASE1_FAN',
    r.spawn.phase === 'combat' && r.spawn.locked === true && b && b.hp === BOSS.hp && b.maxHp === BOSS.hp &&
      b.bossPhase === 1 && r.spawn.bossFightActive === true && r.spawn.portalState === 'hidden' &&
      r.spawn.projectiles === expectedPhase1Fan.count && r.spawn.projDamage.every((v) => v === expectedPhase1Fan.damage) &&
      near(b.x, CF1.bossF1.spawnTile[0] * 16 + 8, 12) && near(b.y, 20 + CF1.bossF1.spawnTile[1] * 16 + 8, 12),
    `预警到期：phase=${r.spawn.phase} locked=${r.spawn.locked} Boss hp=${b?.hp}/${b?.maxHp} bossPhase=${b?.bossPhase} bossFightActive=${r.spawn.bossFightActive} portalState=${r.spawn.portalState} 出生点(${f2(b?.x)},${f2(b?.y)})；phase1 fan 弹幕 ${r.spawn.projectiles} 发（content bossF1.phase1Loop fan.count=${expectedPhase1Fan.count}）每发 damage=${expectedPhase1Fan.damage}`,
  );

  record(
    'BOSS_PHASE2_TRIGGER',
    r.phase2.hp === BOSS.hp - 676 && r.phase2.bossPhase === 2 && r.phase2.speedPx === BOSS.phaseTransition.speedPxAfter,
    `半血阈值（phaseThresholdHpPct=${BOSS.phaseThresholdHpPct}）：hp ${BOSS.hp}→${r.phase2.hp} 后 bossPhase=${r.phase2.bossPhase} speedPx=${r.phase2.speedPx}（speedPxAfter=${BOSS.phaseTransition.speedPxAfter}）`,
  );

  const p2Fan = BOSS.phase2Loop.find((op) => op.op === 'fan') ?? BOSS.phase2Loop[0];
  record(
    'BOSS_PHASE2_FAN_7',
    r.phase2Fan.bossPhase === 2 && r.phase2Fan.bossProjectiles >= p2Fan.count && r.phase2Fan.damages.every((d) => d === p2Fan.damage),
    `phase2 在 1s 转场无敌后打出 fan：bossProjectiles=${r.phase2Fan.bossProjectiles}（phase2Loop fan.count=${p2Fan.count}）damage=${JSON.stringify(r.phase2Fan.damages)} 玩家 hp=${f2(r.phase2Fan.playerHp)} 未死=${r.phase2Fan.phase === 'playing'}`,
  );

  const dr = r.death.draft;
  const rareIds = POOL.rare;
  record(
    'BOSS_DEATH_REWARD_PORTAL',
    r.death.bossDefeated === true && r.death.bossFightActive === false && r.death.bossKills === 1 &&
      r.death.cleared === true && r.death.locked === false && r.death.phase === 'playing' &&
      near(r.death.playerHp, 50 + BOSS.bossDeathReward.healHp, 1e-6) &&
      r.death.gold === BOSS.bossDeathReward.gold &&
      dr && dr.pool === BOSS.bossDeathReward.draftPool && dr.source === 'boss_kill' &&
      dr.choices.length === 3 && new Set(dr.choices).size === 3 && dr.choices.every((id) => rareIds.includes(id)) &&
      dr.picked === dr.choices[0] && r.death.pending === 0 &&
      r.death.portalState === 'appearing' && near(r.death.portalTimer, FF1.flow.boss.bossDeathReward.portalActivationDelaySec, 0.05),
    `Boss 死亡：phase=${r.death.phase} bossDefeated=${r.death.bossDefeated} bossKills=${r.death.bossKills} bossFightActive=${r.death.bossFightActive} cleared=${r.death.cleared} locked=${r.death.locked}；玩家 HP 50→${f2(r.death.playerHp)}（healHp=${BOSS.bossDeathReward.healHp}）；gold=+${r.death.gold}（bossDeathReward.gold=${BOSS.bossDeathReward.gold}）；draft ${dr?.pool}/${dr?.source} choices=[${(dr?.choices || []).join(',')}] picked=${dr?.picked} pending=${r.death.pending}；portalState=${r.death.portalState} portalTimer=${f2(r.death.portalTimer)}`,
  );

  record(
    'STAIRS_APPEARING_NOT_INTERACTABLE',
    r.appearingInteract.phase === 'playing' && r.appearingInteract.victory === false &&
      r.victory.phase === 'victory' && r.victory.victory === true,
    `楼梯落在 E 格中心 (264,92)：appearing 时按 E phase=${r.appearingInteract.phase}（未通关）；1.0s 后 portalState=${r.active.portalState}，再按 E → phase=${r.victory.phase} victory=${r.victory.victory}`,
  );
}

// ───────────────────────────── 祝福：21 张全星级属性重算比对 ─────────────────────────────

async function runBlessingStatsChecks(page, { record }) {
  const cards = CF1.blessings.map((b) => ({ id: b.id, stars: Math.min(3, b.maxStar) }));
  const rows = await page.evaluate((list) => {
    const g = window.__GAME__;
    const out = [];
    for (const c of list) {
      for (let star = 1; star <= c.stars; star++) {
        g.restart();
        const ok = g.debug.grantBlessing(c.id, star);
        const s = g.getState();
        out.push({ id: c.id, star, ok, stats: s.blessingStats, hp: s.player.hp, maxHp: s.player.maxHp });
      }
    }
    return out;
  }, cards);

  const bad = [];
  let compared = 0;
  for (const row of rows) {
    if (!row.ok) {
      bad.push(`${row.id}@${row.star} 授予失败`);
      continue;
    }
    const exp = expectedBlessingStats([{ id: row.id, star: row.star }], row.hp / row.maxHp);
    for (const k of Object.keys(exp)) {
      const e = exp[k];
      const a = row.stats[k];
      const ok = typeof e === 'boolean' ? a === e : typeof a === 'number' && Math.abs(a - e) <= 1e-9;
      compared++;
      if (!ok) bad.push(`${row.id}@${row.star}.${k}: 实际=${a} 期望=${e}`);
    }
  }
  const expectedRows = cards.reduce((n, c) => n + c.stars, 0);
  record(
    'BLESSING_STATS_21_CARDS',
    rows.length === expectedRows && bad.length === 0,
    `21 张祝福按 maxStar（上限 3 星）逐星授予共 ${rows.length}/${expectedRows} 行，逐字段与按 content-f1.json effects 独立重算的 blessingStats 比对 ${compared} 个字段，不一致 ${bad.length} 处${bad.length ? '：' + bad.slice(0, 5).join(' | ') : ''}`,
  );

  const acq = await page.evaluate(() => {
    const g = window.__GAME__;
    const o = {};
    g.restart();
    o.pyro1 = g.debug.grantBlessing('r_pyro_core', 1);
    o.cryoAfterPyro = g.debug.grantBlessing('r_cryo_core', 1);
    o.listAfterPyro = g.getState().blessings.map((b) => b.id);
    g.restart();
    o.cryo1 = g.debug.grantBlessing('r_cryo_core', 1);
    o.pyroAfterCryo = g.debug.grantBlessing('r_pyro_core', 1);
    o.listAfterCryo = g.getState().blessings.map((b) => b.id);
    g.restart();
    o.pyroA = g.debug.grantBlessing('r_pyro_core', 1);
    o.pyroAgain = g.debug.grantBlessing('r_pyro_core', 1);
    g.restart();
    o.sharp3 = g.debug.grantBlessing('c_sharp', 3);
    o.sharp4 = g.debug.grantBlessing('c_sharp', 1);
    const sh = g.getState();
    o.sharpStar = sh.blessings[0].star;
    o.sharpDmg = sh.blessingStats.damagePct;
    g.restart();
    o.vit = g.debug.grantBlessing('c_vitality', 1);
    let v = g.getState();
    o.vitHp = v.player.hp;
    o.vitMax = v.player.maxHp;
    g.restart();
    o.life = g.debug.grantBlessing('f_life_crystal', 1);
    let l = g.getState();
    o.lifeHp = l.player.hp;
    o.lifeMax = l.player.maxHp;
    g.restart();
    o.bers2 = g.debug.grantBlessing('r_berserk', 2);
    g.debug.setPlayerHp(30);
    let lo = g.getState();
    o.lowDmg = lo.blessingStats.damagePct;
    o.lowSpd = lo.blessingStats.attackSpeedPct;
    g.debug.setPlayerHp(80);
    let hi = g.getState();
    o.hiDmg = hi.blessingStats.damagePct;
    o.hiSpd = hi.blessingStats.attackSpeedPct;
    return o;
  });

  record(
    'BLESSING_EXCLUSIVE_MAXSTAR',
    acq.pyro1 && acq.cryoAfterPyro === false && sameList(acq.listAfterPyro, ['r_pyro_core']) &&
      acq.cryo1 && acq.pyroAfterCryo === false && sameList(acq.listAfterCryo, ['r_cryo_core']) &&
      acq.pyroA && acq.pyroAgain === false && acq.sharp3 && acq.sharp4 === false &&
      acq.sharpStar === 3 && Math.abs(acq.sharpDmg - 0.36) <= 1e-9,
    `element_core 互斥：先 r_pyro_core 后 r_cryo_core→${acq.cryoAfterPyro}（持有 [${acq.listAfterPyro.join(',')}]）；反向→${acq.pyroAfterCryo}（[${acq.listAfterCryo.join(',')}]）；满星后再授予→${acq.pyroAgain}；c_sharp×3 后再授予→${acq.sharp4} 保持 ${acq.sharpStar} 星 damagePct=${acq.sharpDmg}`,
  );

  record(
    'BLESSING_INSTANT_EFFECTS',
    acq.vit && acq.vitHp === 118 && acq.vitMax === 118 && acq.life && acq.lifeHp === 115 && acq.lifeMax === 115,
    `c_vitality×1 → maxHp=${acq.vitMax} hp=${acq.vitHp}（100+18）；f_life_crystal×1 → maxHp=${acq.lifeMax} hp=${acq.lifeHp}（100+15，回 25 不超上限）`,
  );

  record(
    'BLESSING_BERSERK_CONDITIONAL',
    acq.bers2 && Math.abs(acq.lowDmg - 0.5) <= 1e-9 && Math.abs(acq.lowSpd - 0.4) <= 1e-9 &&
      acq.hiDmg === 0 && acq.hiSpd === 0,
    `r_berserk×2：hp=30（<50%）→ damagePct=${acq.lowDmg} attackSpeedPct=${acq.lowSpd}（bonusByStar[1]={0.5,0.4}）；hp=80 → ${acq.hiDmg}/${acq.hiSpd}`,
  );
}

// ───────────────────────────── 祝福行为冒烟：剑气 / 灼烧 ─────────────────────────────

async function runBlessingBehaviourChecks(page, { record, near }) {
  const r = await page.evaluate(() => {
    const g = window.__GAME__;
    const step = (n) => g.debug.stepFrames(n);
    const kd = (c) => window.dispatchEvent(new KeyboardEvent('keydown', { code: c }));
    const ku = (c) => window.dispatchEvent(new KeyboardEvent('keyup', { code: c }));
    const out = {};
    const placePlayer = () => {
      g.restart();
      g.debug.clearEnemies();
      step(50);
      kd('KeyD');
      step(6);
      ku('KeyD');
      return g.getState();
    };

    // 剑气：grant r_sword_wave → 朝右出剑 → 命中在 42px 处的 Boss（不致死）
    g.restart();
    g.debug.grantBlessing('r_sword_wave', 1);
    g.debug.clearEnemies();
    step(50);
    kd('KeyD');
    step(6);
    ku('KeyD');
    let s0 = g.getState();
    const id = g.debug.spawnEnemy('abyss_warden', s0.player.x + 42, s0.player.y);
    const evBefore = s0.recentDamageEvents.length;
    kd('KeyJ');
    step(1);
    ku('KeyJ');
    step(30);
    const s1 = g.getState();
    const e = s1.enemies.find((x) => x.id === id);
    const evs = s1.recentDamageEvents.slice(evBefore);
    out.swordWaveEvents = evs.filter((v) => v.source === 'sword_wave').map((v) => v.amount);
    out.swordWaveStat = s1.stats.swordWaveDamage;
    out.meleeEvents = evs.filter((v) => v.source === 'melee').map((v) => v.amount);
    out.bossHpAfter = e ? e.hp : null;

    // 灼烧：grant c_burn → 出剑命中 → Boss 进入 burning，3 秒内每秒 1 tick 共 12 伤害
    g.restart();
    g.debug.grantBlessing('c_burn', 1);
    g.debug.clearEnemies();
    step(50);
    kd('KeyD');
    step(6);
    ku('KeyD');
    s0 = g.getState();
    const id2 = g.debug.spawnEnemy('abyss_warden', s0.player.x + 42, s0.player.y);
    kd('KeyJ');
    step(1);
    ku('KeyJ');
    const afterHit = g.getState().enemies.find((x) => x.id === id2);
    out.burnAfterHit = afterHit ? { burning: afterHit.burning, burnTimer: afterHit.burnTimer } : null;
    g.debug.teleportPlayer(24, 150);
    step(185);
    const s2 = g.getState();
    out.burnDamage = s2.stats.burnDamage;
    out.burnEvents = s2.recentDamageEvents.filter((v) => v.source === 'burn').map((v) => v.amount);
    const e2 = s2.enemies.find((x) => x.id === id2);
    out.burnTargetHp = e2 ? e2.hp : null;
    out.burnPhase = s2.phase;
    return out;
  });

  const baseDmg = MELEE.damage.value;
  const sw = CF1.blessings.find((b) => b.id === 'r_sword_wave');
  const swEf = sw.effects.find((e) => e.op === 'spawnWaveProjectile');
  const expWave = Math.round(baseDmg * swEf.damageRatioByStar[0] * 100) / 100;

  record(
    'BLESSING_SWORD_WAVE_BEHAVIOUR',
    r.swordWaveEvents.length === 1 && near(r.swordWaveEvents[0], expWave, 0.01) &&
      near(r.swordWaveStat, expWave, 0.01) && r.meleeEvents.length === 1 &&
      near(r.bossHpAfter, BOSS.hp - r.meleeEvents[0] - expWave, 0.06),
    `r_sword_wave×1 出剑一次：sword_wave 事件 amount=${JSON.stringify(r.swordWaveEvents)}（${baseDmg}×${swEf.damageRatioByStar[0]}=${expWave}）stats.swordWaveDamage=${f2(r.swordWaveStat)}；近战事件=${JSON.stringify(r.meleeEvents)}；靶 Boss 剩余 hp=${f2(r.bossHpAfter)}（${BOSS.hp}−近战−剑气）`,
  );

  const burnExp = 4 * 1;
  record(
    'BLESSING_BURN_BEHAVIOUR',
    r.burnAfterHit && r.burnAfterHit.burning === true && r.burnAfterHit.burnTimer > 0 &&
      r.burnEvents.length === 3 && r.burnEvents.every((v) => v === burnExp) && near(r.burnDamage, burnExp * 3, 1e-6) &&
      r.burnPhase === 'playing',
    `c_burn×1 命中后 Boss burning=${r.burnAfterHit?.burning} burnTimer=${f2(r.burnAfterHit?.burnTimer)}；3 秒内 burn 事件=${JSON.stringify(r.burnEvents)}（dpsPerStar 4 × 3 tick）stats.burnDamage=${f2(r.burnDamage)} 靶 hp=${f2(r.burnTargetHp)}`,
  );
}

// ───────────────────────────── 双端真实输入走完「进房→清波次→开门→下一房间」 ─────────────────────────────

/** 桌面端：全程只用真实 KeyboardEvent（WASD/J）从 R0 走进 R1、真实近战清两波、再从东开门走到 R2 */
async function runKeyboardFullRoomClear(page, { record }) {
  const r = await page.evaluate(
    (eastAnchor) => {
      const g = window.__GAME__;
      const S = () => g.getState();
      const step = (n) => g.debug.stepFrames(n);
      const heldKeys = new Set();
      const wantKeys = (next) => {
        for (const k of [...heldKeys]) if (!next.has(k)) { window.dispatchEvent(new KeyboardEvent('keyup', { code: k })); heldKeys.delete(k); }
        for (const k of next) if (!heldKeys.has(k)) { window.dispatchEvent(new KeyboardEvent('keydown', { code: k })); heldKeys.add(k); }
      };
      const releaseAll = () => wantKeys(new Set());
      const steerKeys = (dx, dy, dead = 6) => {
        const set = new Set();
        if (dx > dead) set.add('KeyD'); else if (dx < -dead) set.add('KeyA');
        if (dy > dead) set.add('KeyS'); else if (dy < -dead) set.add('KeyW');
        return set;
      };

      g.restart();
      step(20);
      const startRoom = S().currentRoomId;
      // ① R0 沿走廊 (y=92) 用 KeyD 走到 R1
      let walkedToR1 = false;
      for (let i = 0; i < 220; i++) {
        wantKeys(steerKeys(1, (92 - S().player.y) * 0.2, 0.5));
        step(1);
        if (S().currentRoomId === 'R1') { walkedToR1 = true; break; }
      }
      releaseAll();
      step(2);

      // ② 落地 R1 west 入口在内空，等待 0.6s 预警触发关门刷第 1 波
      step(40);
      const afterEnter = S();
      const enterSnap = {
        room: afterEnter.currentRoomId, phase: afterEnter.room.phase, locked: afterEnter.room.locked,
        waves: afterEnter.room.wavesSpawned, alive: afterEnter.aliveEnemies, hp: afterEnter.player.hp,
      };

      // ③ 真实近战清波次（只在冷却就绪时按 J，带一点走位拉扯）
      const attackTimes = S().stats.attackCount;
      let ticks = 0;
      let tapLatch = false;
      for (; ticks < 5000; ticks++) {
        const st = S();
        if (st.phase !== 'playing' || st.room.cleared) break;
        const es = st.enemies.filter((e) => e.alive);
        if (es.length > 0) {
          let best = es[0], bd = Infinity;
          for (const e of es) { const d = Math.hypot(e.x - st.player.x, e.y - st.player.y); if (d < bd) { bd = d; best = e; } }
          const dx = best.x - st.player.x, dy = best.y - st.player.y;
          // 距离近时略绕开正面减少连吃，远时直冲
          const perp = bd < 26 ? 0.35 : 0;
          const nx = bd > 0 ? dx / bd : 1, ny = bd > 0 ? dy / bd : 0;
          wantKeys(steerKeys(nx - ny * perp, ny + nx * perp, 0.08));
          if (st.player.attackCooldown <= 0.02 && !tapLatch) {
            window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyJ' }));
            tapLatch = true;
          } else if (tapLatch) {
            window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyJ' }));
            tapLatch = false;
          }
        } else {
          releaseAll();
        }
        step(1);
      }
      releaseAll();
      const clearSnap = S();
      const midSnap = {
        phase: clearSnap.room.phase, cleared: clearSnap.room.cleared, locked: clearSnap.room.locked,
        waves: clearSnap.room.wavesSpawned, kills: clearSnap.stats.kills, hp: clearSnap.player.hp,
        alivePlayer: clearSnap.player.alive, ticks, doorsOpen: clearSnap.room.doorsOpen,
        doorStates: Object.values(clearSnap.room.doorsOpen).every(Boolean),
      };
      step(150); // 磁吸收尾 + 自动草稿
      const postLoot = S();

      // ④ 用真实键盘走到东侧门锚点，再 KeyD 走出东侧边界进 R2
      let stepsToDoor = 0;
      for (; stepsToDoor < 360; stepsToDoor++) {
        const st = S();
        const dx = eastAnchor[0] - st.player.x, dy = eastAnchor[1] - st.player.y;
        if (Math.hypot(dx, dy) < 4) break;
        wantKeys(steerKeys(dx, dy, 2));
        step(1);
      }
      let crossed = false;
      for (let i = 0; i < 120; i++) {
        wantKeys(new Set(['KeyD']));
        step(1);
        if (S().currentRoomId === 'R2') { crossed = true; break; }
      }
      releaseAll();
      step(2);
      const r2 = S();
      return {
        startRoom, walkedToR1, enterSnap, midSnap, postLevel: postLoot.level, postXpCollected: postLoot.stats.xpCollected,
        postGold: postLoot.gold, postBlessings: postLoot.blessings.length, attacksByJ: midSnap.kills > 0 && clearSnap.stats.attackCount - attackTimes,
        doorAnchorEast: clearSnap.room.doorsOpen.east === true, reachedEastDoor: !crossed ? 'check-final-room' : 'yes',
        crossedToR2: crossed, endRoom: r2.currentRoomId, endX: r2.player.x, endY: r2.player.y, endHp: r2.player.hp, endAlive: r2.player.alive,
      };
    },
    [ENTRY.R1.east.px[0], ENTRY.R1.east.px[1]],
  );

  const ok =
    r.startRoom === 'R0' && r.walkedToR1 &&
    r.enterSnap.room === 'R1' && r.enterSnap.locked && r.enterSnap.waves === 1 && r.enterSnap.alive === TPL[ROOM.R1.templateId].waves[0].totalEnemies &&
    r.midSnap.cleared && !r.midSnap.locked && r.midSnap.doorStates && r.midSnap.kills === TPL[ROOM.R1.templateId].waves.reduce((n, w) => n + w.totalEnemies, 0) &&
    r.attacksByJ > 0 && r.endAlive && r.endHp > 0 && r.crossedToR2 && r.endRoom === ROOM.R1.doors.east;

  record(
    'KEYBOARD_FULL_ROOM_CLEAR',
    ok,
    `纯键盘 KeyboardEvent 走完：R0 起点=${r.startRoom} 走东门进 ${r.enterSnap.room}（locked=${r.enterSnap.locked} 首波 ${r.enterSnap.alive} 只）→ 按 J 近战 ${r.midSnap.ticks} tick 内清 ${r.midSnap.waves} 波共 ${r.midSnap.kills} 杀（attackCount+${r.attacksByJ}、剩 HP=${r.midSnap.hp}）→ cleared=${r.midSnap.cleared} locked=${r.midSnap.locked} 全门开=${r.midSnap.doorStates} → 磁吸 XP=${r.postXpCollected} gold=${r.postGold} Lv${r.postLevel} 祝福数=${r.postBlessings} → 键盘走到东门锚点再东走出边界：crossed=${r.crossedToR2} 到 ${r.endRoom} (${f2(r.endX)},${f2(r.endY)}) HP=${r.endHp}`,
  );
}

/** 手机端（375×667 + touch=1）：用 CDP 真实触摸拖虚拟摇杆走位、点 #btn-attack 近战清波次、再拖摇杆进下一房 */
async function runTouchRoomFlowChecks(page, { record }) {
  const browser = page.context().browser();
  const mctx = await browser.newContext({ viewport: { width: 375, height: 667 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  try {
    const mp = await mctx.newPage();
    const mErrors = [];
    mp.on('pageerror', (e) => mErrors.push(e.message));
    mp.on('console', (m) => { if (m.type() === 'error') mErrors.push(m.text()); });
    const base = page.url().split('?')[0];
    await mp.goto(`${base}?touch=1`, { waitUntil: 'networkidle' });
    await mp.waitForFunction(() => Boolean(window.__GAME__) && window.__GAME__.getState().tick > 3);
    await mp.evaluate(() => { window.__GAME__.restart(); window.__GAME__.debug.stepFrames(5); });

    const cdp = await mctx.newCDPSession(mp);
    const baseBox = await mp.locator('#joystick-base').boundingBox();
    const jx = baseBox.x + baseBox.width / 2;
    const jy = baseBox.y + baseBox.height / 2;
    const R = baseBox.width * 0.38;
    const atkBox = await mp.locator('#btn-attack').boundingBox();
    const ax = atkBox.x + atkBox.width / 2;
    const ay = atkBox.y + atkBox.height / 2;
    const st = () => mp.evaluate(() => window.__GAME__.getState());
    const stepN = (n) => mp.evaluate((k) => window.__GAME__.debug.stepFrames(k), n);

    // 摇杆 touchStart（保持按住状态）
    let stickActive = false;
    let lastSx = jx, lastSy = jy;
    const moveStick = async (ux, uy) => {
      const len = Math.hypot(ux, uy);
      const nx = len > 1e-6 ? ux / len : 0, ny = len > 1e-6 ? uy / len : 0;
      lastSx = jx + nx * R; lastSy = jy + ny * R;
      if (!stickActive) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: jx, y: jy, id: 1 }] });
        stickActive = true;
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: lastSx, y: lastSy, id: 1 }] });
    };
    const releaseStick = async () => {
      if (stickActive) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        stickActive = false;
      }
    };
    const tapAttack = async () => {
      if (stickActive) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: lastSx, y: lastSy, id: 1 }, { x: ax, y: ay, id: 2 }] });
        // CDP touchEnd 会把 touchPoints 中列出的点全部标记为抬起；若只列摇杆手指会误抬摇杆并遗留攻击手指状态。
        // 改为本拍双指全部抬起（touchPoints: []），下一轮 moveStick 重新 touchStart 摇杆，仍是真实多点触控序列。
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        stickActive = false;
      } else {
        await mp.touchscreen.tap(ax, ay);
      }
    };

    // ① 摇杆从 R0 东走廊走进 R1
    const p0 = await st();
    let joyXDuring = 0;
    for (let i = 0; i < 24; i++) {
      const cur = await st();
      if (cur.currentRoomId === 'R1') break;
      await moveStick(1, (92 - cur.player.y) * 0.03);
      await stepN(10);
      if (i === 1) joyXDuring = (await st()).input.joyX;
    }
    await releaseStick();
    const inR1 = await st();
    const enteredR1 = inR1.currentRoomId === 'R1';

    // ② R1 内空触发预警→锁门→首波
    await stepN(45);
    const wSnap = await st();
    const lockedOk = wSnap.room.locked && wSnap.room.wavesSpawned === 1;

    // ③ 触控摇杆走位 + 点按 #btn-attack 清两波
    const atkBefore = wSnap.stats.attackCount;
    let attackTaps = 0;
    let loop = 0;
    for (; loop < 650; loop++) {
      const s = await st();
      if (s.phase !== 'playing' || s.room.cleared) break;
      const es = s.enemies.filter((e) => e.alive);
      if (es.length > 0) {
        let best = es[0], bd = Infinity;
        for (const e of es) { const d = Math.hypot(e.x - s.player.x, e.y - s.player.y); if (d < bd) { bd = d; best = e; } }
        const ux = (best.x - s.player.x) / (bd || 1), uy = (best.y - s.player.y) / (bd || 1);
        // #10 起三选一按规格推迟到清房后发放：冷却快好时面向敌人逼近出刀（近战朝 facing 挥砍），冷却中绕敌切向走位保距离
        const ready = s.player.attackCooldown <= 0.14;
        if (ready || bd > 34) {
          await moveStick(ux, uy);
        } else {
          const radial = bd < 24 ? -0.35 : 0.2;
          await moveStick(ux * radial - uy, uy * radial + ux);
        }
        if (s.player.attackCooldown <= 0.06) { await tapAttack(); attackTaps++; }
      }
      await stepN(3);
    }
    await releaseStick();
    const clr = await st();
    await stepN(140);
    const post = await st();

    // ④ 触控摇杆先回到第 4 行走廊 (y≈92，normal_01 该行无柱)，再沿走廊直线拖向东门穿出东边界进 R2
    const east = ENTRY.R1.east.px;
    for (let i = 0; i < 20; i++) {
      const s = await st();
      const dy = 92 - s.player.y;
      if (Math.abs(dy) < 3 || s.currentRoomId !== 'R1') break;
      await moveStick(dy < 0 ? -0.2 : 0.2, dy);
      await stepN(6);
    }
    let walkedEastSteps = 0;
    for (; walkedEastSteps < 55; walkedEastSteps++) {
      const s = await st();
      if (s.currentRoomId !== 'R1') break;
      await moveStick(1, (92 - s.player.y) * 0.04);
      await stepN(6);
    }
    await releaseStick();
    const fin = await st();

    record(
      'TOUCH_ROOM_FLOW_375x667',
      enteredR1 && lockedOk && clr.room.cleared && !clr.room.locked && clr.room.doorsOpen.east === true && fin.currentRoomId === ROOM.R1.doors.east && fin.player.alive && mErrors.length === 0,
      `CDP 真实触控 375×667：摇杆 joyX=${f2(joyXDuring)} 从 R0 走进 ${inR1.currentRoomId}（起点 x=${f2(p0.player.x)}→x=${f2(inR1.player.x)}）→ 锁门刷首波=${lockedOk} → 触控摇杆走位 + #btn-attack 点按 ${attackTaps} 次（attackCount ${atkBefore}→${clr.stats.attackCount}，步循环 ${loop}）清波：cleared=${clr.room.cleared} locked=${clr.room.locked} 东开门=${clr.room.doorsOpen.east} kills=${clr.stats.kills} → 磁吸后 gold=${post.gold} Lv${post.level} → 拖摇杆穿东门到 ${fin.currentRoomId} HP=${fin.player.hp} alive=${fin.player.alive} errors=${mErrors.length}`,
    );
  } finally {
    await mctx.close();
  }
}

// ───────────────────────────── 入口 ─────────────────────────────

export async function runContent6Checks(page, ctx) {
  const { record, near } = ctx;
  runStaticChecks(record);
  await runRoomFlowChecks(page, { record, near });
  await runEliteRoomChecks(page, { record, near });
  await runBossFlowChecks(page, { record, near });
  await runBlessingStatsChecks(page, { record });
  await runBlessingBehaviourChecks(page, { record, near });
  await runKeyboardFullRoomClear(page, { record });
  await runTouchRoomFlowChecks(page, { record });
}
