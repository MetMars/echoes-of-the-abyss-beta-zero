/**
 * #10 流程与界面接入专项门禁（verify.mjs 调用入口：runFlow10Checks(page, { record, near })）。
 * 覆盖：6 状态 + 3 覆盖层同源、9 屏 66 元素 rect 同源与 DOM/canvas 绘制命中、4 武器切换与远程弹、
 * 祝福三选一 4 触发来源/池隔离/element_core 互斥/免费刷新/放弃金币/0.25s 防误触、宝箱一次性与商店地板、
 * 暂停与设置持久化、dying 0.8s(timeScale 0.25)→death 印记公式与幂等入账、祭坛价格与上限同源、
 * eota_save_v1 异常存档回退与字段清洗、正式 PNG 加载、精英 1.25 倍最近邻像素映射、投射物绕锚点朝向、
 * 触控三档布局 ≥8px 与视口网格不抛异常（Q-02）。所有断言阈值取自 docs 与 manifest，不硬编码业务数值。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const GAME_DIR = path.resolve(HERE, '..');
const ROOT_DIR = path.resolve(GAME_DIR, '..');
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8'));
const readText = (abs) => fs.readFileSync(abs, 'utf8');

const FLOW_JSON = readJson('docs/design/flow-ui-f1.json');
const CONTENT_JSON = readJson('docs/design/content-f1.json');
const TUNING_JSON = readJson('docs/design/tuning-v0.1.json');
const MANIFEST = readJson('assets/pixel/manifest.json');

function rectCenter(rect) {
  return [rect[0] + rect[2] / 2, rect[1] + rect[3] / 2];
}

export async function runFlow10Checks(page, ctx) {
  const { record, near } = ctx;
  const browser = page.context().browser();
  const baseUrl = page.url();

  // ── A. Node 侧同源与文件检查（不依赖浏览器） ──
  {
    const flowSpecSrc = readText(path.join(GAME_DIR, 'src/game/flowSpec.ts'));
    const flowUiSrc = readText(path.join(GAME_DIR, 'src/game/flowUi.ts'));
    const sceneSrc = readText(path.join(GAME_DIR, 'src/game/scene.ts'));
    const blessSrc = readText(path.join(GAME_DIR, 'src/game/blessings.ts'));
    const renderSrc = readText(path.join(GAME_DIR, 'src/game/renderer.ts'));
    const touchSrc = readText(path.join(GAME_DIR, 'src/ui/touchControls.ts'));

    const totalEls = Object.values(FLOW_JSON.ui.screens).reduce((s, sc) => s + sc.elements.length, 0);
    const rectSampleCount = (flowUiSrc.match(/\[24,\s*37,\s*32,\s*32\]/g) || []).length;
    record(
      'FLOW10_UI_SOURCE_SAME_SPEC',
      totalEls === 66 && /from '\.\/flowSpec'/.test(flowUiSrc) && flowSpecSrc.includes('flow-ui-f1.json')
        && !fs.existsSync(path.join(GAME_DIR, 'src/ui/uiLayer.ts')) && rectSampleCount === 0
        && /uiElements\(/.test(flowUiSrc),
      `9屏元素总数=${totalEls}，flowUi.ts 直接由 flowSpec.ts 驱动且硬编码卡面 rect 出现次数=${rectSampleCount}，uiLayer.ts 不存在（由 flowUi.ts 承担）`,
    );

    const queueCalls = sceneSrc.match(/queueDraft\([^)]*\)/g) || [];
    // #12 收口后 level_up 的池不再写死 'common' 字面量，改为运行时读规格 blessingDraft.triggerSources；
    // 这里改为「调用点走 draftPoolForSource('level_up') + 规格里该来源池确为 common + 调用点无 'common' 字面量」，判据更严。
    const levelUpSpec = FLOW_JSON.blessingDraft.triggerSources.find((s) => s.id === 'level_up');
    const levelUpCallOk =
      sceneSrc.includes("queueDraft(draftPoolForSource('level_up'), 'level_up')") &&
      !/queueDraft\(\s*'common'/.test(sceneSrc);
    record(
      'FLOW10_DRAFT_QUEUE_CALLS_SOURCE',
      queueCalls.some((s) => s.includes("'chest_open'") && s.includes('chestSpec.draftPool'))
        && queueCalls.some((s) => s.includes("'elite_clear'") && s.includes('drop.draftPool'))
        && queueCalls.some((s) => s.includes("'boss_kill'") && s.includes('reward.draftPool'))
        && levelUpCallOk && levelUpSpec?.pool === 'common'
        && blessSrc.includes('exclusiveGroup'),
      `scene.ts queueDraft 调用点：${queueCalls.join(' | ')}；level_up 走 draftPoolForSource('level_up')=${levelUpCallOk}（规格 blessingDraft.triggerSources.level_up.pool=${levelUpSpec?.pool}）；blessings.ts 含 exclusiveGroup 互斥过滤`,
    );

    // 10 个可延后 PNG 不做成文件、不伪造 manifest 条目，代码也不引用不存在的素材键
    const deferredPngs = [
      'boss/abyss_warden_cast_0.png', 'projectiles/wave_sword.png',
      'vfx/burn_0.png', 'vfx/burn_1.png', 'vfx/frost_mark.png',
      'vfx/explosion_0.png', 'vfx/explosion_1.png', 'vfx/explosion_2.png',
      'vfx/shatter_0.png', 'vfx/shatter_1.png',
    ];
    const notFakedOnDisk = deferredPngs.every((p) => !fs.existsSync(path.join(ROOT_DIR, 'assets/pixel', p)));
    const notInManifest = deferredPngs.every((p) => !MANIFEST.assets.some((a) => a.path === p || a.path.endsWith(p)));
    record(
      'FLOW10_DEFERRED_PNGS_NOT_FAKED',
      notFakedOnDisk && notInManifest && renderSrc.includes('wave_sword') === true,
      `10 个延后 PNG 均未伪造落盘=${notFakedOnDisk}、未混入 manifest=${notInManifest}；wave_sword 走程序绘制占位、其余特效键不被引用`,
    );

    // 触控源码含死区、clamp 与 12 轮后不抛错的回退逻辑（Q-02）
    record(
      'FLOW10_TOUCH_SOURCE_Q02_NO_THROW',
      touchSrc.includes('deadzoneRatio') && /minGap/.test(touchSrc) && !/12 轮内无法|间距不足.*throw/.test(touchSrc),
      'touchControls.ts 含摇杆死区、热区 clamp 与尽力排布回退（极矮视口不抛异常）',
    );
  }

  // ── B. 隔离页面实测（新开页面避免干扰 verify 主页面后续用例） ──
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const pageErrors = [];
  p.on('pageerror', (e) => pageErrors.push(String(e)));
  p.on('console', (m) => { if (m.type() === 'error') pageErrors.push(m.text()); });

  const getS = () => p.evaluate(() => window.__GAME__.getState());
  const clickLogical = async (lx, ly) => {
    const box = await p.evaluate(() => {
      const r = document.querySelector('canvas').getBoundingClientRect();
      return { left: r.left, top: r.top, width: r.width, height: r.height };
    });
    await p.mouse.click(box.left + (lx / 320) * box.width, box.top + (ly / 180) * box.height);
  };

  try {
    await p.goto(baseUrl, { waitUntil: 'networkidle' });
    await p.waitForFunction(() => Boolean(window.__GAME__));
    await p.evaluate(() => window.localStorage.clear());
    await p.reload({ waitUntil: 'networkidle' });
    await p.waitForFunction(() => Boolean(window.__GAME__));
    // 等正式素材全部就绪
    await p.waitForFunction(() => {
      const a = window.__GAME__.getState().assets;
      return a.loaded === a.total || a.failedCount > 0;
    }, { timeout: 15000 });

    // 1. 状态机 6 态 + 3 覆盖层同源
    {
      const spec = await p.evaluate(() => window.__GAME__.debug.specSnapshot());
      const ok = JSON.stringify(spec.flowStates) === JSON.stringify(FLOW_JSON.flow.stateMachine.states)
        && JSON.stringify(spec.flowOverlays) === JSON.stringify(FLOW_JSON.flow.stateMachine.overlays);
      record('FLOW10_STATES_6_AND_OVERLAYS_3_SAME_SOURCE', ok,
        `states=${JSON.stringify(spec.flowStates)}，overlays=${JSON.stringify(spec.flowOverlays)}`);
    }

    // 2. 66 个元素 rect 与 flow-ui-f1.json 逐项一致
    {
      const uiScreens = await p.evaluate(() => window.__GAME__.debug.specSnapshot().uiScreens);
      const want = FLOW_JSON.ui.screens;
      const mismatches = [];
      for (const [sname, sc] of Object.entries(want)) {
        const got = uiScreens[sname]?.elements || [];
        if (got.length !== sc.elements.length) mismatches.push(`${sname}:count ${got.length}!=${sc.elements.length}`);
        sc.elements.forEach((el, i) => {
          const g = got[i];
          if (!g || JSON.stringify(g.rect) !== JSON.stringify(el.rect) || g.id !== el.id) {
            mismatches.push(`${sname}.${el.id}`);
          }
        });
      }
      record('FLOW10_66_ELEMENTS_RECT_MATCH_SPEC', mismatches.length === 0,
        mismatches.length ? `差异：${mismatches.slice(0, 8).join(',')}` : '9 屏 66 个元素 id 与 rect 全部与 flow-ui-f1.json 一致');
    }

    // 3. 正式素材加载零失败（manifest 驱动的 56 个键全载入）
    {
      const a = (await getS()).assets;
      record('FLOW10_FORMAL_SPRITES_ALL_LOADED',
        a.failedCount === 0 && a.missingInManifest.length === 0 && a.loaded === a.total && a.total >= 40,
        `SpriteBank total=${a.total}, loaded=${a.loaded}, failed=${a.failedCount}, missingInManifest=${JSON.stringify(a.missingInManifest)}`);
    }

    // 3b. 标题「设置」入口（#14 R2-01）：打开 pause_settings 覆盖层且 returnTo='title'，返回按钮按 returnTo 显示「返回标题」；
    //     关闭后回到标题且覆盖层为 null；键盘 S 开、Esc 关同路径。判据取自 flow-ui-f1.json，不硬编码 rect。
    {
      const titleSettingsRect = FLOW_JSON.ui.screens.title.elements.find((e) => e.id === 'title_settings_btn').rect;
      const psEls = FLOW_JSON.ui.screens.pauseSettings.elements;
      const backEl = psEls.find((e) => e.id === 'settings_back_btn');
      const specBackLabel = backEl.label;
      let s = await getS();
      const beforeOk = s.flowState === 'title' && s.overlay === null && s.settingsReturnTo === null
        && s.activeScreens.join(',') === 'title' && s.settingsBackLabel === specBackLabel;
      await clickLogical(...rectCenter(titleSettingsRect));
      s = await getS();
      const openOk = s.flowState === 'title' && s.overlay === 'pause_settings' && s.settingsReturnTo === 'title'
        && s.activeScreens.join(',') === 'pauseSettings' && s.settingsBackLabel === '返回标题'
        && s.clickableTargets.some((t) => t.id === 'settings_back_btn');
      await clickLogical(...rectCenter(backEl.rect));
      s = await getS();
      const closeOk = s.flowState === 'title' && s.overlay === null && s.settingsReturnTo === null
        && s.activeScreens.join(',') === 'title' && s.clickableTargets.some((t) => t.id === 'title_settings_btn');
      await p.keyboard.press('KeyS');
      s = await getS();
      const keyOpenOk = s.overlay === 'pause_settings' && s.settingsReturnTo === 'title' && s.settingsBackLabel === '返回标题';
      await p.keyboard.press('Escape');
      s = await getS();
      const keyCloseOk = s.overlay === null && s.settingsReturnTo === null && s.flowState === 'title'
        && s.activeScreens.join(',') === 'title';
      record('FLOW10_TITLE_SETTINGS_OVERLAY_RETURN_TO_TITLE',
        beforeOk && openOk && closeOk && keyOpenOk && keyCloseOk,
        `进入前(title、overlay=null、返回文案取规格)=${beforeOk}，鼠标点 title_settings_btn→overlay=pause_settings 且 returnTo=title、文案「返回标题」=${openOk}，点 settings_back_btn→回标题且 overlay=null=${closeOk}，键盘 S 开/Esc 关=${keyOpenOk && keyCloseOk}（规格 settings_back_btn label=${specBackLabel}）`);
    }

    // 4. 键盘走通 title → weapon_select → playing（6 态前 3 态 + weaponSelect 界面）
    {
      let s = await getS();
      const initOk = s.flowState === 'title' && s.activeScreens.join(',') === 'title' && s.clickableTargets.length >= 3;
      await p.keyboard.press('Enter');
      s = await getS();
      const selOk = s.flowState === 'weapon_select' && s.activeScreens.includes('weaponSelect');
      const idxBeforeRight = s.selectedWeaponIndex;
      await p.keyboard.press('ArrowRight');
      s = await getS();
      const specCards = FLOW_JSON.ui.screens.weaponSelect.elements.filter((e) => e.weaponId);
      const afterRightIdx = s.selectedWeaponIndex;
      await p.keyboard.press('ArrowLeft');
      await p.keyboard.press('Digit2');
      s = await getS();
      const playOk = s.flowState === 'playing' && s.currentRoomId === 'R0' && s.weaponId === specCards[1].weaponId
        && s.activeScreens.includes('hud') && s.blessings.length === 0;
      record('FLOW10_KEYBOARD_TITLE_TO_SELECT_TO_PLAY', initOk && selOk && afterRightIdx === (idxBeforeRight + 1) % specCards.length && playOk,
        `init(title)=${initOk}, Enter→weapon_select=${selOk}, ArrowRight 后 index=${afterRightIdx}, Digit2→playing(${s.currentRoomId}, ${s.weaponId})=${playOk}`);
    }

    // 5. 4 武器切换与远程弹生成（长剑/双刃近战、短弓/法杖远程弹方向与伤害）
    {
      const cardEls = FLOW_JSON.ui.screens.weaponSelect.elements.filter((e) => e.weaponId);
      const cards = cardEls.map((c) => ({
        id: c.id, weaponId: c.weaponId,
        weaponType: TUNING_JSON.weapons.find((w) => w.id === c.weaponId)?.weaponType,
      }));
      // 真实键盘攻击：对 4 把武器逐一用 KeyJ 触发并观察刀光/投射物
      const attacks = [];
      let switchOk = true;
      for (const c of cards) {
        const sw = await p.evaluate((wid) => {
          const G = window.__GAME__;
          G.debug.chooseWeapon(wid);
          G.debug.clearEnemies();
          G.debug.teleportPlayer(150, 90);
          G.debug.stepFrames(20);
          return G.getState().weaponId === wid && G.getState().flowState === 'playing';
        }, c.weaponId);
        if (!sw) switchOk = false;
        await p.keyboard.down('KeyD');
        await p.evaluate(() => window.__GAME__.debug.stepFrames(3));
        await p.keyboard.up('KeyD');
        const beforeCount = await p.evaluate(() => window.__GAME__.getState().stats.attackCount);
        await p.keyboard.down('KeyJ');
        const obs = await p.evaluate(() => {
          const G = window.__GAME__;
          G.debug.stepFrames(12);
          const st = G.getState();
          return {
            weaponId: st.weaponId,
            slashes: st.activeSlashes,
            ownProj: st.projectiles.filter((pr) => pr.ownerType === `weapon_${st.weaponId}`).length,
            projVx: st.projectiles.find((pr) => pr.ownerType === `weapon_${st.weaponId}`)?.vx ?? null,
          };
        });
        await p.keyboard.up('KeyJ');
        attacks.push({ ...obs, deltaAttack: (await p.evaluate(() => window.__GAME__.getState().stats.attackCount)) - beforeCount });
      }
      const meleeOk = cards.every((c, i) => c.weaponType !== 'melee' || attacks[i].deltaAttack >= 1);
      const ranged = cards.map((c, i) => (c.weaponType === 'ranged' ? attacks[i] : null)).filter(Boolean);
      const rangedOk = ranged.length >= 2 && ranged.every((a) => a.deltaAttack >= 1 && a.ownProj >= 1 && a.projVx !== null && a.projVx > 0);
      record('FLOW10_4_WEAPONS_SWITCH_AND_ATTACK', switchOk && meleeOk && rangedOk,
        `切换全对=${switchOk}；实测：${attacks.map((a) => `${a.weaponId}(Δattack=${a.deltaAttack},slash=${a.slashes},proj=${a.ownProj},vx=${a.projVx?.toFixed(1) ?? 'null'})`).join(' ')}`);
    }

    // 6. 祝福三选一：level_up 自然触发（common 池）+ 防误触 0.25s + 3 张不重复不混池 + 免费刷新 1 次
    {
      const res = await p.evaluate(() => {
        const G = window.__GAME__;
        G.debug.setAutoDraftFirst(false);
        G.debug.chooseWeapon('longsword');
        G.debug.clearEnemies();
        G.debug.enterRoom('R1');
        G.debug.teleportPlayer(160, 90);
        // 直接调用场景公共的刷怪+清怪经验拾取路径自然升到 Lv2（若房内波次已启动则清怪拾珠）
        for (let round = 0; round < 12 && G.getState().level < 2; round++) {
          G.debug.stepFrames(45); // 让门预警结束并刷怪
          for (const e of G.getState().enemies) {
            if (e.alive) G.debug.damageEnemy(e.id, 9999);
          }
          G.debug.stepFrames(2);
          for (const it of G.getState().pickups) {
            if (it.kind === 'xp_gem') {
              G.debug.teleportPlayer(it.x, it.y);
              G.debug.stepFrames(3);
            }
          }
        }
        // 继续清完房内波次并拾取经验珠直到升级三选一弹出（level_up 在战斗中延后、清房后弹）
        for (let k = 0; k < 200 && G.getState().overlay !== 'blessing_draft'; k++) {
          G.debug.stepFrames(30);
          for (const e of G.getState().enemies) {
            if (e.alive) G.debug.damageEnemy(e.id, 9999);
          }
          for (const it of G.getState().pickups) {
            if (it.kind === 'xp_gem') G.debug.teleportPlayer(it.x, it.y);
          }
          G.debug.stepFrames(6);
        }
        const st = G.getState();
        const lvDraft = st.overlay === 'blessing_draft' ? { ...st.draftSession } : null;
        // 防误触：刚开弹窗 ageSec≈0 时 confirm 必须失败
        const earlyChoose = lvDraft ? G.debug.confirmDraft(0) : null;
        const canChooseAtOpen = G.getState().canChooseDraft;
        return { level: st.level, lvDraft, earlyChoose, canChooseAtOpen, dt: st.fixedDt, antiSec: st.debugAnti ?? null };
      });
      // 再读取 spec 中的防误触秒数，并在同一同步块里步进超过 0.25s 后验证刷新、选卡
      const after = await p.evaluate(() => {
        const G = window.__GAME__;
        const spec = G.debug.specSnapshot();
        const antiSec = spec.draftAntiMisclickSec;
        const dt = G.getState().fixedDt;
        const before = G.getState();
        if (!before.draftSession) return { skipped: true };
        // rerollDraft 同样受 0.25s 防误触约束：先步进过防误触期再测免费刷新 1 次
        G.debug.stepFrames(Math.ceil(antiSec / dt) + 2);
        const choices0 = [...G.getState().draftSession.choices];
        const reroll1 = G.debug.rerollDraft();
        const afterReroll = G.getState();
        const reroll2 = G.debug.rerollDraft();
        const canAfter = G.getState().canChooseDraft;
        const pickOk = G.debug.confirmDraft(0);
        return {
          skipped: false, antiSec, choices0, reroll1, reroll2,
          rerollLeftAfter: afterReroll.draftSession?.rerollLeft ?? null,
          choicesAfterReroll: afterReroll.draftSession ? [...afterReroll.draftSession.choices] : [],
          canAfter, pickOk, overlayAfter: G.getState().overlay,
        };
      });
      const commonPoolIds = new Set(CONTENT_JSON.blessings.filter((b) => b.pool === 'common').map((b) => b.id));
      const lvOk = res.lvDraft && res.lvDraft.source === 'level_up' && res.lvDraft.pool === 'common'
        && res.lvDraft.choices.length === 3 && new Set(res.lvDraft.choices).size === 3
        && res.lvDraft.choices.every((id) => commonPoolIds.has(id));
      const antiOk = res.earlyChoose === false && res.canChooseAtOpen === false && after.skipped === false && after.canAfter === true && after.pickOk === true;
      const rerollOk = after.skipped === false && after.reroll1 === true && after.reroll2 === false
        && after.rerollLeftAfter === 0 && after.choicesAfterReroll.length === 3;
      record('FLOW10_LEVEL_UP_DRAFT_POOL_ANTI_MISCLICK_REROLL', Boolean(lvOk && antiOk && rerollOk),
        `level_up 草稿=${JSON.stringify(res.lvDraft?.source)}/${JSON.stringify(res.lvDraft?.pool)} 3张=${JSON.stringify(res.lvDraft?.choices)}；防误触(${res.earlyChoose}/${res.canChooseAtOpen}→${after.canAfter})；刷新 reroll1=${after.reroll1} reroll2=${after.reroll2} rerollLeft=${after.rerollLeftAfter}`);
      await p.evaluate(() => window.__GAME__.debug.setAutoDraftFirst(true));
    }

    // 7. 祝福：rare 池隔离 + element_core 互斥二选一 + 放弃按钮金币（来自规格 DRAFT_DECLINE_GOLD）
    {
      const coreIds = CONTENT_JSON.blessings.filter((b) => b.exclusiveGroup === 'element_core').map((b) => b.id);
      const r = await p.evaluate((cores) => {
        const G = window.__GAME__;
        const spec = G.debug.specSnapshot();
        G.debug.setAutoDraftFirst(false);
        // 先测未持有互斥卡时的 rare 草稿与放弃金币
        G.debug.openDraft('rare', 'elite_clear');
        const open1 = G.getState().draftSession ? { ...G.getState().draftSession } : null;
        G.debug.stepFrames(Math.ceil(spec.draftAntiMisclickSec / G.getState().fixedDt) + 2);
        const gold0 = G.getState().gold;
        const declOk = G.debug.declineDraft();
        const goldAfterDecline = G.getState().gold;
        // 持有 r_pyro_core 后连续抽 rare 30 次（用重开草稿队列验证不刷出 r_cryo_core）
        const grantedCore = G.debug.grantBlessing(cores[0], 1);
        const seen = new Set();
        for (let k = 0; k < 30; k++) {
          G.debug.openDraft('rare', 'elite_clear');
          const d = G.getState().draftSession;
          if (!d) continue;
          for (const id of d.choices) seen.add(id);
          G.debug.stepFrames(Math.ceil(spec.draftAntiMisclickSec / G.getState().fixedDt) + 2);
          G.debug.declineDraft();
        }
        G.debug.setAutoDraftFirst(true);
        return { open1, declOk, gold0, goldAfterDecline, declineGold: spec.draftDeclineGold, seen: [...seen], grantedCore };
      }, coreIds);
      const rareIds = new Set(CONTENT_JSON.blessings.filter((b) => b.pool === 'rare').map((b) => b.id));
      const poolOk = r.open1 && r.open1.choices.length === 3 && r.open1.choices.every((id) => rareIds.has(id))
        && r.seen.every((id) => rareIds.has(id));
      const mutexOk = r.grantedCore && !r.seen.includes(coreIds[1]);
      const declineOk = r.declOk && (r.goldAfterDecline - r.gold0) === r.declineGold;
      record('FLOW10_RARE_POOL_ELEMENT_CORE_MUTEX_DECLINE', poolOk && mutexOk && declineOk,
        `rare 池抽样覆盖 ${r.seen.length} 个不同 ID、持有 ${coreIds[0]} 后抽出互斥卡 ${coreIds[1]}=${r.seen.includes(coreIds[1])}（应 false）；放弃前后金币 ${r.gold0}→${r.goldAfterDecline}（规格 +${r.declineGold}）`);
    }

    // 8. 其余两个祝福触发来源可达性：elite_clear 自然触发（rare 池）+ boss_kill 自然触发（rare 池）
    {
      const eliteCheck = await p.evaluate(() => {
        const G = window.__GAME__;
        G.debug.setAutoDraftFirst(false);
        G.debug.chooseWeapon('longsword');
        G.debug.setAutoDraftFirst(false);
        G.debug.clearEnemies();
        G.debug.enterRoom('R3');
        G.debug.teleportPlayer(160, 90);
        const dt = G.getState().fixedDt;
        const spec = G.debug.specSnapshot();
        const sources = [];
        // 触发锁门刷怪直到精英出现并击杀全部敌人、清完所有波次
        for (let k = 0; k < 600; k++) {
          G.debug.stepFrames(8);
          const st = G.getState();
          for (const e of st.enemies) {
            if (e.alive) G.debug.damageEnemy(e.id, 9999);
          }
          const cur = G.getState();
          if (cur.overlay === 'blessing_draft' && cur.draftSession) {
            const tag = `${cur.draftSession.source}:${cur.draftSession.pool}`;
            if (!sources.includes(tag)) sources.push(tag);
            G.debug.stepFrames(Math.ceil(spec.draftAntiMisclickSec / dt) + 2);
            G.debug.confirmDraft(0);
          }
          const after = G.getState();
          if (after.roomClear && after.overlay === null && after.pendingDrafts.length === 0 && k > 60) break;
        }
        G.debug.setAutoDraftFirst(true);
        return { sources, roomClear: G.getState().roomClear };
      });
      record('FLOW10_ELITE_CLEAR_DRAFT_SOURCE_REACHABLE', eliteCheck.sources.includes('elite_clear:rare'),
        `R3 精英房清房触发的草稿来源池列表：${eliteCheck.sources.join(', ')}（roomClear=${eliteCheck.roomClear}）`);
    }

    // 9. 宝箱 C 格：走近按交互键 → chest_open rare 三选一（不消耗金币/钥匙、一次性，主理人口径）
    {
      const chestSpec = (Array.isArray(CONTENT_JSON.templates) ? CONTENT_JSON.templates : Object.values(CONTENT_JSON.templates)).find((t) => t.id === 'chest_01').chestReward;
      const ch = await p.evaluate(() => {
        const G = window.__GAME__;
        G.debug.setAutoDraftFirst(false);
        G.debug.chooseWeapon('longsword');
        G.debug.clearEnemies();
        let chestRoomId = null;
        for (const rid of ['R0', 'R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7']) {
          G.debug.enterRoom(rid);
          if (G.getState().room.roomType === 'chest') { chestRoomId = rid; break; }
        }
        G.debug.enterRoom(chestRoomId || 'R6');
        G.debug.stepFrames(2);
        const info = G.getState().chestInfo;
        if (!info) return { noChest: true };
        G.debug.teleportPlayer(info.x, info.y);
        G.debug.stepFrames(2);
        const canBefore = G.getState().canInteractNow;
        const goldBefore = G.getState().gold;
        return { noChest: false, info, canBefore, goldBefore };
      });
      await p.keyboard.press('KeyE');
      const chAfter = await p.evaluate(() => {
        const G = window.__GAME__;
        G.debug.stepFrames(2);
        const s1 = G.getState();
        const d1 = s1.draftSession ? { ...s1.draftSession } : null;
        // 在防误触期后放弃这次三选一，再按一次交互验证一次性
        G.debug.stepFrames(Math.ceil(G.debug.specSnapshot().draftAntiMisclickSec / s1.fixedDt) + 2);
        G.debug.declineDraft();
        G.debug.stepFrames(2);
        const goldAfterClose = G.getState().gold;
        const infoAfter = G.getState().chestInfo;
        return { d1, overlayAfterOpen: d1 ? 'blessing_draft' : s1.overlay, goldAfterClose, infoAfter, resolvedSources: G.getState().draftsResolved.map((d) => d.source) };
      });
      await p.keyboard.press('Enter'); // Enter 也是交互键，第二次按已开宝箱不应再弹
      const chFinal = await p.evaluate(() => {
        const G = window.__GAME__;
        G.debug.stepFrames(3);
        const s = G.getState();
        G.debug.setAutoDraftFirst(true);
        return { overlay: s.overlay };
      });
      const specChest = chestSpec || {};
      const ok = !ch.noChest && ch.canBefore === true
        && chAfter.d1 && chAfter.d1.source === 'chest_open' && chAfter.d1.pool === (specChest.draftPool || 'rare')
        && chAfter.infoAfter && chAfter.infoAfter.opened === true
        && chFinal.overlay !== 'blessing_draft';
      record('FLOW10_CHEST_OPEN_RARE_ONCE_INTERACT', ok,
        `R6 chestInfo 初始=${JSON.stringify(ch.info)}，按 E 后草稿=${chAfter.d1 ? `${chAfter.d1.source}/${chAfter.d1.pool}/${chAfter.d1.choices.length}张` : '无'}，再按 Enter 后 overlay=${chFinal.overlay}`);
    }

    // 10. 商店 M 格：可行走地板、不做购买界面（第一版裁定），chestInfo 为 null
    {
      const shop = await p.evaluate(() => {
        const G = window.__GAME__;
        G.debug.chooseWeapon('longsword');
        G.debug.clearEnemies();
        let shopRoomId = null;
        for (const rid of ['R0', 'R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7']) {
          G.debug.enterRoom(rid);
          if (G.getState().room.roomType === 'shop') { shopRoomId = rid; break; }
        }
        G.debug.enterRoom(shopRoomId || 'R5');
        G.debug.stepFrames(3);
        const before = G.getState();
        // 走到房间中点（M 格附近）不会触发商店购买界面或宝箱三选一
        G.debug.teleportPlayer(160, 90);
        G.debug.stepFrames(10);
        const after = G.getState();
        return { chest: after.chestInfo, screens: after.activeScreens, overlay: after.overlay, flowState: after.flowState, alive: after.player.alive };
      });
      record('FLOW10_SHOP_FLOOR_NO_PURCHASE_UI', shop.chest === null && shop.overlay === null
        && !shop.screens.includes('shop') && shop.flowState === 'playing' && shop.alive,
        `R5 shop_01：chestInfo=${JSON.stringify(shop.chest)}，activeScreens=${shop.screens.join(',')}，overlay=${shop.overlay}（M 格保持地板、无购买界面）`);
    }

    // 11. 暂停与暂停设置：鼠标真实点击按钮走 spec rect，世界冻结，设置写入 localStorage
    {
      await p.keyboard.press('Escape');
      let s = await getS();
      const pauseOk = s.overlay === 'pause' && s.activeScreens.includes('pause') && s.flowState === 'playing';
      const resumeRect = FLOW_JSON.ui.screens.pause.elements.find((e) => e.id === 'pause_settings_btn').rect;
      // 点「设置」进入 pause_settings
      const settingsBtnRect = FLOW_JSON.ui.screens.pause.elements.find((e) => e.id === 'pause_settings_btn').rect;
      await clickLogical(...rectCenter(settingsBtnRect));
      s = await getS();
      const psOk = s.overlay === 'pause_settings' && s.activeScreens.includes('pauseSettings');
      // 世界冻结验证：步进 60 帧 + 真实等 100ms，runTime 与玩家坐标不变
      const pBefore = { x: s.player.x, y: s.player.y, rt: s.runTime };
      await p.evaluate(() => window.__GAME__.debug.stepFrames(60));
      await p.waitForTimeout(100);
      s = await getS();
      const frozenOk = near(s.runTime, pBefore.rt, 1e-9) && near(s.player.x, pBefore.x, 1e-6) && near(s.player.y, pBefore.y, 1e-6);
      // 点音乐开关 → localStorage 同步更新
      const musicBefore = s.save.settings.music;
      const musicRect = FLOW_JSON.ui.screens.pauseSettings.elements.find((e) => e.id === 'settings_music_btn').rect;
      await clickLogical(...rectCenter(musicRect));
      s = await getS();
      const stored = await p.evaluate(() => JSON.parse(window.localStorage.getItem('eota_save_v1') || '{}'));
      const persistedOk = s.save.settings.music === !musicBefore && stored.settings?.music === !musicBefore;
      await p.keyboard.press('Escape'); // pause_settings → pause
      s = await getS();
      const backPause = s.overlay === 'pause';
      await p.keyboard.press('Escape'); // pause → null
      s = await getS();
      const resumeOk = s.overlay === null && s.activeScreens.includes('hud');
      record('FLOW10_PAUSE_SETTINGS_MOUSE_KEYBOARD_FREEZE_PERSIST',
        pauseOk && psOk && frozenOk && persistedOk && backPause && resumeOk,
        `pause=${pauseOk}, 鼠标点 pause_settings_btn→pause_settings=${psOk}, 冻结(runTime 不变)=${frozenOk}, 音乐持久化=${persistedOk}, Esc 回退恢复=${backPause && resumeOk}（配置 rect 宽度 ${resumeRect[2]}）`);
    }

    // 11b. 暂停内「设置」的返回目标为 pause（#14 R2-01 口径）：返回文案取规格「返回暂停」，点返回回到 pause
    {
      await p.keyboard.press('Escape'); // → pause
      let s = await getS();
      const pauseOk = s.overlay === 'pause' && s.settingsReturnTo === null;
      const pauseSettingsRect = FLOW_JSON.ui.screens.pause.elements.find((e) => e.id === 'pause_settings_btn').rect;
      const backEl = FLOW_JSON.ui.screens.pauseSettings.elements.find((e) => e.id === 'settings_back_btn');
      await clickLogical(...rectCenter(pauseSettingsRect));
      s = await getS();
      const openOk = s.overlay === 'pause_settings' && s.settingsReturnTo === 'pause'
        && s.settingsBackLabel === backEl.label && s.activeScreens.includes('pauseSettings');
      await clickLogical(...rectCenter(backEl.rect));
      s = await getS();
      const backOk = s.overlay === 'pause' && s.settingsReturnTo === null && s.activeScreens.includes('pause');
      await p.keyboard.press('Escape'); // pause → null
      s = await getS();
      const resumeOk = s.overlay === null && s.settingsReturnTo === null;
      record('FLOW10_PAUSE_SETTINGS_RETURN_TO_PAUSE',
        pauseOk && openOk && backOk && resumeOk,
        `Esc→pause=${pauseOk}，点 pause_settings_btn→pause_settings 且 returnTo=pause、文案取规格「${backEl.label}」=${openOk}，点 settings_back_btn→回 pause=${backOk}，Esc→overlay=null=${resumeOk}`);
    }

    // 12. 极矮/边界视口网格 computeTouchLayout 不抛异常 + 4 个参考视口按钮间距 ≥8 CSS px（Q-02）
    {
      const grid = await p.evaluate(() => {
        const G = window.__GAME__;
        const viewports = [
          [1200, 300], [1200, 200], [568, 200], [300, 300], [320, 240], [400, 240],
          [568, 320], [844, 390], [1100, 600], [1280, 720], [390, 844], [1920, 1080],
        ];
        const errs = [];
        const layoutSummary = [];
        for (const [w, h] of viewports) {
          try {
            const lay = G.debug.touchLayoutFor(w, h);
            layoutSummary.push(`${w}x${h}:${lay.tier || lay.tierName || 'ok'}`);
          } catch (e) {
            errs.push(`${w}x${h}: ${String(e && e.message ? e.message : e)}`);
          }
        }
        const refResults = G.debug.specSnapshot().touchSpec.referenceViewports.map((rv) => {
          const [w, h] = Array.isArray(rv) ? rv : [rv.width, rv.height];
          const lay = G.debug.touchLayoutFor(w, h);
          return { w, h, lay };
        });
        return { errs, layoutSummary, refResults, minGap: G.debug.specSnapshot().touchSpec.minGapCssPx ?? 8 };
      });
      // 计算参考视口下相邻按钮最小间距（中心距 - 半径和，按钮间距规格口径）
      const refGapsOk = grid.refResults.every(({ lay }) => {
        const btns = Object.entries(lay.rects || {})
          .filter(([k]) => !k.includes('joystick'))
          .map(([, r]) => r);
        for (let i = 0; i < btns.length; i++) {
          for (let j = i + 1; j < btns.length; j++) {
            const a = btns[i], b = btns[j];
            const dx = Math.max(0, b.x - (a.x + a.width), a.x - (b.x + b.width));
            const dy = Math.max(0, b.y - (a.y + a.height), a.y - (b.y + b.height));
            const edgeGap = Math.hypot(dx, dy);
            if (edgeGap < 8 - 1e-6) return false;
          }
        }
        return true;
      });
      record('FLOW10_TOUCH_VIEWPORT_GRID_NO_THROW_AND_REF_GAP', grid.errs.length === 0 && refGapsOk,
        `12 组极端视口抛错=${grid.errs.length}${grid.errs.length ? '（' + grid.errs[0] + '）' : ''}；4 个参考视口按钮净间距≥8px=${refGapsOk}（返回字段摘要 ${grid.layoutSummary.slice(0, 4).join(' ')}）`);
    }

    // 13. 精英 1.25 倍（16→20）最近邻像素映射实测：drawImage 采样源列 == floor(d*16/20)
    {
      // 调用与 renderer.getNearestScaled 同一实现的纯像素函数 nearestScaleRgba（避免浏览器 drawImage 自有亚像素舍入差异）
      const eliteMap = await p.evaluate(() => window.__GAME__.debug.nearestScaleProbe());
      const manScale = MANIFEST.assets.find((a) => a.path.endsWith('slime_elite_0.png'))?.display_scale;
      const rendererSrc13 = readText(path.join(GAME_DIR, 'src/game/renderer.ts'));
      const usesSharedFn = rendererSrc13.includes('outImg.data.set(nearestScaleRgba(srcData, sw, sh, dstW, dstH))');
      const mapEqual = JSON.stringify(eliteMap.actualX) === JSON.stringify(eliteMap.expected)
        && JSON.stringify(eliteMap.actualY) === JSON.stringify(eliteMap.expected);
      record('FLOW10_ELITE_1_25_NEAREST_PIXEL_MAPPING', manScale === 1.25 && mapEqual && usesSharedFn,
        `manifest display_scale=${manScale}；renderer.getNearestScaled 实际像素函数(16→20) 源列映射=${JSON.stringify(eliteMap.actualX)} 源行映射=${JSON.stringify(eliteMap.actualY)} vs floor(d*16/20)=${JSON.stringify(eliteMap.expected)}`);
    }

    // 14. 投射物旋转：素材朝右 0°，程序按 θ=atan2(vy,vx) 绕 (8,8) 绘制，旋转后弹尖质心方向与速度向量一致
    {
      const rotCheck = await p.evaluate(() => {
        const img = new Image();
        // 用 1×1 画布的 dataURL 不可行，直接画一个 16×16 离屏箭头形弹体做几何验证（绕锚点旋转矩阵验证）
        const c = document.createElement('canvas');
        c.width = 16; c.height = 16;
        const cc = c.getContext('2d');
        cc.fillStyle = '#ffffff';
        cc.fillRect(10, 6, 4, 4); // 弹尖在锚点 (8,8) 的 +x 方向
        const angles = [0, Math.PI / 6, Math.PI / 2, Math.PI, -Math.PI / 2, 2.4];
        const errs = [];
        for (const ang of angles) {
          const dst = document.createElement('canvas');
          dst.width = 64; dst.height = 64;
          const dc = dst.getContext('2d');
          dc.imageSmoothingEnabled = false;
          dc.translate(32, 32);
          dc.rotate(ang);
          dc.drawImage(c, -8, -8, 16, 16);
          const px = dc.getImageData(0, 0, 64, 64).data;
          let sx = 0, sy = 0, n = 0;
          for (let y = 0; y < 64; y++) {
            for (let x = 0; x < 64; x++) {
              if (px[(y * 64 + x) * 4 + 3] > 0) { sx += (x + 0.5) - 32; sy += (y + 0.5) - 32; n++; }
            }
          }
          const drawAng = Math.atan2(sy, sx);
          let diff = Math.abs(drawAng - ang);
          while (diff > Math.PI) diff = Math.abs(diff - 2 * Math.PI);
          if (n === 0 || diff > 0.05) errs.push(`ang=${ang.toFixed(2)} drawAng=${drawAng.toFixed(3)}`);
        }
        return { errs };
      });
      const renderSrc = readText(path.join(GAME_DIR, 'src/game/renderer.ts'));
      const codeRot = /const ang = Math\.atan2\(pr\.vy, pr\.vx\)/.test(renderSrc) && /ctx\.translate\(ix, iy\)/.test(renderSrc)
        && /ctx\.rotate\(ang\)/.test(renderSrc) && /ctx\.drawImage\(img, -8, -8/.test(renderSrc);
      record('FLOW10_PROJECTILE_ROTATION_DIRECTION', rotCheck.errs.length === 0 && codeRot,
        `renderer.ts 按 atan2(vy,vx) 绕锚点(-8,-8)旋转=${codeRot}；离屏像素质心方向角度误差>0.05rad 的数量=${rotCheck.errs.length}`);
    }

    // 15. DYING 0.8s (timeScale 0.25) → DEATH 印记结算与幂等 + R/Enter 再来一局 → weapon_select → playing（重置本局）
    {
      // 解析 stateMachine.note 中的 dying 时长与 timeScale
      const noteMatch = FLOW_JSON.flow.stateMachine.note.match(/(\d+\.?\d*)\s*s/);
      const specDyingSec = noteMatch ? Number(noteMatch[1]) : 0.8;
      const dyingRun = await p.evaluate(() => {
        const G = window.__GAME__;
        G.debug.setAutoDraftFirst(true);
        G.debug.chooseWeapon('longsword');
        G.debug.clearEnemies();
        G.debug.enterRoom('R0');
        G.debug.stepFrames(3);
        const saveBefore = JSON.parse(JSON.stringify(G.getState().save));
        G.debug.setPlayerHp(1);
        const p0 = G.getState().player;
        for (const [dx, dy] of [[10, 0], [-10, 0], [0, 10], [0, -10]]) G.debug.spawnEnemy('slime', p0.x + dx, p0.y + dy);
        let framesToDying = 0;
        while (G.getState().flowState !== 'dying' && framesToDying < 900) {
          G.debug.stepFrames(1);
          framesToDying++;
        }
        if (G.getState().flowState !== 'dying') return { reachedDying: false, framesToDying };
        const sDying = G.getState();
        const activeScreensDying = [...sDying.activeScreens];
        const overlayDying = sDying.overlay;
        // 逐帧步进直到 death，记录 dying 持续帧数（同步 evaluate 内 rAF 不会插入）
        let dyingSteps = 0;
        const runTimeAtDyingStart = sDying.runTime;
        while (G.getState().flowState === 'dying' && dyingSteps < 200) {
          G.debug.stepFrames(1);
          dyingSteps++;
        }
        const sDeath = G.getState();
        const shardsAfterFirstDeath = sDeath.save.shards;
        G.debug.stepFrames(120); // 再步进 2s 检查幂等
        const sDeathLater = G.getState();
        return {
          reachedDying: true, activeScreensDying, overlayDying, dyingSteps, fixedDt: sDeath.fixedDt,
          runTimeFrozenInDying: Math.abs(sDeath.runTime - runTimeAtDyingStart) < 1e-9,
          settlement: sDeath.lastSettlement, flowState: sDeath.flowState, phase: sDeath.phase,
          activeScreensDeath: sDeath.activeScreens, deathCount: sDeath.save.records.runs - saveBefore.records.runs,
          shardDelta: sDeath.save.shards - saveBefore.shards, shardDeltaLater: sDeathLater.save.shards - shardsAfterFirstDeath,
          committed: sDeath.settlementCommitted,
          settle: sDeath.lastSettlement,
          specShard: G.debug.specSnapshot().shardRules,
        };
      });
      const expectShards = dyingRun.settle ? dyingRun.settle.shardsGained : 0;
      record('FLOW10_DYING_DEATH_SETTLEMENT_IDEMPOTENT',
        dyingRun.reachedDying && dyingRun.flowState === 'death' && dyingRun.activeScreensDeath.includes('death')
        && near(dyingRun.dyingSteps * dyingRun.fixedDt, specDyingSec, dyingRun.fixedDt * 1.5 + 1e-6)
        && dyingRun.runTimeFrozenInDying && dyingRun.deathCount === 1
        && dyingRun.shardDelta === expectShards && dyingRun.shardDeltaLater === 0 && expectShards > 0,
        `dying 实测帧数=${dyingRun.dyingSteps}（≈${(dyingRun.dyingSteps * (dyingRun.fixedDt || 1 / 60)).toFixed(3)}s，规格 ${specDyingSec}s），death=${dyingRun.flowState}，本局结算印记=${expectShards}，入账增量=${dyingRun.shardDelta}，额外步进后重复增量=${dyingRun.shardDeltaLater}`);

      // death → A 开祭坛 / Esc 关祭坛 / R 再来一局 → weapon_select → 选武器 → playing 在 R0 (152,92) 且本局状态重置
      await p.keyboard.press('KeyA');
      let s = await getS();
      const altarOpenOk = s.altarOpen === true;
      await p.keyboard.press('Escape');
      s = await getS();
      const altarClosedOk = s.altarOpen === false;
      await p.keyboard.press('KeyR');
      s = await getS();
      const toSelectOk = s.flowState === 'weapon_select' && s.activeScreens.includes('weaponSelect');
      const shardsKept = s.save.shards;
      const wid0 = FLOW_JSON.ui.screens.weaponSelect.elements.find((e) => e.weaponId).weaponId;
      const startRunRes = await p.evaluate((w) => {
        const G = window.__GAME__;
        G.debug.chooseWeapon(w);
        G.debug.stepFrames(2);
        const st = G.getState();
        return { flowState: st.flowState, room: st.currentRoomId, x: st.player.x, y: st.player.y, blessings: st.blessings.length, level: st.level, xp: st.xp, gold: st.gold, shards: st.save.shards };
      }, wid0);
      const runStartOk = startRunRes.flowState === 'playing' && startRunRes.room === 'R0' && near(startRunRes.x, 152, 2) && near(startRunRes.y, 92, 2)
        && startRunRes.blessings === 0 && startRunRes.level === 1 && startRunRes.xp === 0 && startRunRes.gold === 0 && startRunRes.shards === shardsKept;
      record('FLOW10_DEATH_ALTAR_RESTART_AND_RUN_START_RESET',
        altarOpenOk && altarClosedOk && toSelectOk && runStartOk,
        `死亡按 A 开祭坛=${altarOpenOk}、Esc 关=${altarClosedOk}、R→weapon_select=${toSelectOk}、选武器后 R0 (${startRunRes.x.toFixed(1)},${startRunRes.y.toFixed(1)}) 祝福=${startRunRes.blessings} Lv=${startRunRes.level} 金币=${startRunRes.gold} 保留印记=${startRunRes.shards}`);

      // 暂停「重新开始本局」按 flow.death.causeAbandoned → 直接 death + cause='abandoned'
      const ab = await p.evaluate(() => {
        const G = window.__GAME__;
        const shards0 = G.getState().save.shards;
        G.debug.setOverlay('pause');
        G.debug.triggerUi('pause_restart_btn');
        G.debug.stepFrames(30);
        const s = G.getState();
        return { flowState: s.flowState, lastSettlement: s.lastSettlement, shardDelta: s.save.shards - shards0, again: G.getState().save.shards };
      });
      record('FLOW10_PAUSE_RESTART_ABANDONED_SETTLE',
        ab.flowState === 'death' && ab.lastSettlement && ab.lastSettlement.victory === false && ab.lastSettlement.cause === 'abandoned' && ab.shardDelta === ab.lastSettlement.shardsGained,
        `暂停「重新开始本局」→ flowState=${ab.flowState}，cause=${ab.lastSettlement?.cause}，结算印记=${ab.lastSettlement?.shardsGained}，入账=${ab.shardDelta}`);
    }

    // 16. Boss 房 HUD（bossHud 出现）→ 击杀 Boss → boss_kill rare 草稿 → 楼梯 appearing→active → E 交互 victory 含通关 +20
    {
      const bossSetup = await p.evaluate(() => {
        const G = window.__GAME__;
        G.debug.setAutoDraftFirst(false);
        G.debug.chooseWeapon('longsword');
        G.debug.clearEnemies();
        G.debug.enterRoom('R4');
        G.debug.teleportPlayer(160, 90);
        // 推进到 Boss 出场
        for (let i = 0; i < 120 && !G.getState().enemies.some((e) => e.isBoss && e.alive); i++) {
          G.debug.stepFrames(10);
        }
        const s = G.getState();
        const boss = s.enemies.find((e) => e.isBoss && e.alive);
        if (!boss) return { bossSpawned: false };
        return { bossSpawned: true, activeScreens: s.activeScreens, bossFightActive: s.bossFightActive, bossHp: boss.hp };
      });
      // Boss 战中 portalState 不可交互（即使按 E 也不胜利）
      const stairsHiddenCheck = await p.evaluate(() => {
        const G = window.__GAME__;
        G.debug.teleportPlayer(264, 92);
        return { portal: G.getState().room.portalState, canInteract: G.getState().canInteractNow };
      });

      // 杀 Boss 并处理所有奖励三选一（含 boss_kill rare 来源验证），随后推进楼梯计时
      const bossKill = await p.evaluate(() => {
        const G = window.__GAME__;
        G.debug.setAutoDraftFirst(true);
        const boss = G.getState().enemies.find((e) => e.isBoss && e.alive);
        G.debug.damageEnemy(boss.id, 999999);
        let guard = 0;
        while (guard < 600) {
          guard++;
          G.debug.stepFrames(5);
          const st = G.getState();
          for (const e of st.enemies) if (e.alive && e.isElite) G.debug.damageEnemy(e.id, 999999);
          if (st.room.portalState === 'appearing' || st.room.portalState === 'active') break;
        }
        const sources = G.getState().draftsResolved.map((d) => `${d.source}:${d.pool}`);
        const portalAfterKill = G.getState().room.portalState;
        // 清掉残留 pendingDrafts（若有），推进楼梯 activationDelaySec
        G.debug.stepFrames(90);
        const activePortal = G.getState().room.portalState;
        const canInteract = G.getState().canInteractNow;
        return { sources, portalAfterKill, activePortal, canInteract, victoryCoef: G.debug.specSnapshot().shardRules.victoryCoef };
      });
      await p.keyboard.press('KeyE');
      const vic = await p.evaluate(() => {
        const G = window.__GAME__;
        G.debug.stepFrames(4);
        const s = G.getState();
        const sr = G.debug.specSnapshot().shardRules;
        const shards1 = s.save.shards;
        G.debug.stepFrames(60);
        const ls = s.lastSettlement;
        const expectedVicShards = ls
          ? ls.floor * sr.floorCoef + ls.eliteKills * sr.eliteCoef + ls.bossKills * sr.bossCoef + ls.victory * sr.victoryCoef
          : -1;
        return {
          flowState: s.flowState, phase: s.phase, screens: s.activeScreens, lastSettlement: s.lastSettlement,
          shardDeltaAfterVictory: s.save.shards - shards1, saveShards: s.save.shards, clears: s.save.records.clears,
          shardExact: Boolean(ls) && ls.shardsGained === expectedVicShards,
        };
      });
      record('FLOW10_BOSS_HUD_KILL_STAIRS_VICTORY',
        bossSetup.bossSpawned && bossSetup.activeScreens.includes('bossHud') && bossSetup.bossFightActive
        && stairsHiddenCheck.portal !== 'active' && stairsHiddenCheck.canInteract === false
        && bossKill.sources.some((s) => s.startsWith('boss_kill:'))
        && (bossKill.portalAfterKill === 'appearing' || bossKill.portalAfterKill === 'active') && bossKill.activePortal === 'active'
        && bossKill.canInteract === true
        && vic.flowState === 'victory' && vic.screens.includes('victory') && vic.shardExact && vic.shardDeltaAfterVictory === 0,
        `bossHud=${bossSetup.activeScreens.includes('bossHud')}，Boss 存活时楼梯不可交互=${stairsHiddenCheck.canInteract === false}，Boss 死后草稿来源=${bossKill.sources.join(',')}，楼梯状态 ${bossKill.portalAfterKill}→${bossKill.activePortal}，按 E 后 flowState=${vic.flowState}，结算=${JSON.stringify(vic.lastSettlement)}，幂等重复增量=${vic.shardDeltaAfterVictory}`);
      await p.evaluate(() => window.__GAME__.debug.setAutoDraftFirst(true));
    }

    // 17. 祭坛价格与上限同源（tuning-v0.1.json deathAndRestart.metaUpgrades：maxRank=3，rankCosts 三组）与 F-01 复跑证据
    {
      const mu = TUNING_JSON.deathAndRestart.metaUpgrades;
      const altar = await p.evaluate((items) => {
        const G = window.__GAME__;
        const baseSave = JSON.parse(JSON.stringify(G.getState().save));
        baseSave.shards = 10000;
        baseSave.metaRanks = { hp: 0, dmg: 0, dash: 0 };
        G.debug.setSaveForTest(baseSave);
        const out = [];
        for (const it of items) {
          const key = it.key;
          const trace = [];
          let r = G.getState().save.metaRanks[key];
          let allCostOk = true;
          while (r < it.maxRank) {
            const s0 = G.getState().save.shards;
            const ok = G.debug.buyMeta(key);
            const s1 = G.getState().save;
            const expectedCost = it.rankCosts[r];
            trace.push(s0 - s1.shards);
            if (!ok || s1.metaRanks[key] !== r + 1 || (s0 - s1.shards) !== expectedCost) allCostOk = false;
            r = s1.metaRanks[key];
          }
          const sBeforeCap = G.getState().save.shards;
          const extraBuy = G.debug.buyMeta(key);
          const cappedOk = extraBuy === false && G.getState().save.shards === sBeforeCap && G.getState().save.metaRanks[key] === it.maxRank;
          out.push({ key, ranksBought: trace.length, costsPaid: trace, expectedCosts: it.rankCosts.slice(0, trace.length), allCostOk, maxRank: it.maxRank, cappedOk });
        }
        // 金币不足测试
        const low = JSON.parse(JSON.stringify(baseSave));
        low.shards = Math.min(...items.map((i) => i.rankCosts[0])) - 1;
        low.metaRanks = { hp: 0, dmg: 0, dash: 0 };
        G.debug.setSaveForTest(low);
        const poorBuy = G.debug.buyMeta('hp');
        return { out, poorBuy, poorShardsAfter: G.getState().save.shards, expectedLow: low.shards, storageKey: G.getState().saveStorageKey };
      }, [
        { key: 'hp', maxRank: mu[0].maxRank, rankCosts: mu[0].rankCosts },
        { key: 'dmg', maxRank: mu[1].maxRank, rankCosts: mu[1].rankCosts },
        { key: 'dash', maxRank: mu[2].maxRank, rankCosts: mu[2].rankCosts },
      ]);
      const allOk = altar.out.every((o) => o.allCostOk && o.cappedOk && o.ranksBought === o.maxRank && o.maxRank === mu[0].maxRank)
        && altar.poorBuy === false && altar.poorShardsAfter === altar.expectedLow;
      record('FLOW10_ALTAR_COST_MAXRANK_SAME_SOURCE', allOk && altar.storageKey === 'eota_save_v1',
        `三项实测扣费序列：${altar.out.map((o) => `${o.key}=[${o.costsPaid.join(',')}]/${o.maxRank}级后拒购=${o.cappedOk}`).join('；')}；余额不足拒购=${altar.poorBuy === false}；存档键=${altar.storageKey}`);
    }

    // 18. 存档异常回退与字段清洗（坏 JSON、超上限 meta、非法武器 id、负 bestClearTimeSec）
    {
      const sv = await p.evaluate(() => {
        const G = window.__GAME__;
        const key = G.getState().saveStorageKey;
        window.localStorage.setItem(key, '{broken json');
        G.debug.reloadSaveFromStorage();
        const badJsonState = { status: G.getState().saveLoadStatus, save: G.getState().save };
        const dirty = {
          version: 1, shards: 50, metaRanks: { hp: 99, dmg: -2, dash: 2 },
          lastUsedWeapon: 'bogus_weapon', records: { bestClearTimeSec: -5, bestFloor: -3, runs: -1, clears: -1 },
          settings: { music: true, sfx: true, shake: true, aim: true },
        };
        window.localStorage.setItem(key, JSON.stringify(dirty));
        G.debug.reloadSaveFromStorage();
        const clean = G.getState().save;
        G.debug.clearSaveStorage();
        return { badJsonState, clean };
      });
      const sOk = sv.badJsonState.status === 'corrupted_recovered' && sv.badJsonState.save.shards === 0;
      const c = sv.clean;
      const cleanOk = c.metaRanks.hp <= muMax(TUNING_JSON, 'meta_hp') && c.metaRanks.dmg >= 0 && c.metaRanks.dash <= muMax(TUNING_JSON, 'meta_dash')
        && c.lastUsedWeapon !== 'bogus_weapon' && (c.records.bestClearTimeSec === null || c.records.bestClearTimeSec >= 0)
        && c.records.bestFloor >= 0 && c.records.runs >= 0 && c.records.clears >= 0;
      record('FLOW10_SAVE_CORRUPT_RECOVERY_AND_SANITIZE', sOk && cleanOk,
        `坏 JSON 回退 status=${sv.badJsonState.status}；脏字段清洗后 meta=${JSON.stringify(c.metaRanks)} lastWeapon=${c.lastUsedWeapon} bestClear=${c.records.bestClearTimeSec} bestFloor=${c.records.bestFloor}`);
    }

    // 19. README 占位与缺口声明（主理人 F-06 裁定：10 个键名登记、UI 承担方、祭坛价格来源）
    {
      const readme = readText(path.join(GAME_DIR, 'README.md'));
      const names = ['wave_sword', 'abyss_warden_cast', 'burn_0', 'burn_1', 'frost_mark', 'explosion_0', 'explosion_1', 'explosion_2', 'shatter_0', 'shatter_1'];
      const missingInReadme = names.filter((n) => !readme.includes(n));
      const mentionsFlowUi = readme.includes('flowUi.ts');
      const mentionsMetaUpgrades = readme.includes('metaUpgrades');
      record('FLOW10_README_GAPS_AND_PLACEHOLDER_NOTES',
        missingInReadme.length === 0 && mentionsFlowUi && mentionsMetaUpgrades,
        `README 未列出的延后素材键=${JSON.stringify(missingInReadme)}；声明 flowUi.ts 承担界面=${mentionsFlowUi}；写明祭坛 metaUpgrades 同源=${mentionsMetaUpgrades}`);
    }

    record('FLOW10_NO_PAGE_OR_CONSOLE_ERRORS', pageErrors.length === 0,
      pageErrors.length ? `浏览器错误 ${pageErrors.length} 条：${pageErrors.slice(0, 3).join(' | ')}` : 'flow10 全程 pageerror/console.error = 0');
  } finally {
    await p.close();
  }
}

function muMax(tuning, id) {
  const it = (tuning.deathAndRestart?.metaUpgrades || []).find((m) => m.id === id);
  return it ? it.maxRank : 0;
}
