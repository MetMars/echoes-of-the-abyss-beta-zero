import './style.css';
import { GAME_CONFIG } from './config';
import { InputManager } from './core/input';
import { FixedTimestepLoop } from './core/loop';
import { SpriteBank } from './game/assets';
import { PixelRenderer, nearestScaleRgba } from './game/renderer';
import { roomNode, templateOfRoom } from './game/content';
import { GameScene, type DamageEvent, type PlayerHitEvent } from './game/scene';
import { computeBlessingStats } from './game/blessings';
import { MELEE_WEAPON, PATTERN_PARAMS, PATTERN_PARAM_SOURCES, PATTERN_PARAM_PROVISIONAL_KEYS, PATTERN_PARAM_RUNTIME_TUNING_KEYS, TUNING, reqNum } from './game/tuning';
import { TouchControls, computeTouchLayout } from './ui/touchControls';
import {
  SAVE_STORAGE_KEY, FLOW_STATES, FLOW_OVERLAYS, DYING_SEC, DYING_TIME_SCALE,
  SHARD_RULES, DRAFT_ANTI_MISCLICK_SEC, DRAFT_FREE_REROLLS, DRAFT_DECLINE_GOLD,
  UI_SCREENS, TOUCH_SPEC,
} from './game/flowSpec';
import {
  loadSave, writeSave, altarUpgradeCost, altarMaxRank, type MetaKey,
  type SaveData,
} from './game/persistence';
import {
  uiViewState, activeScreens, clickableTargets, hitTestUi, settingsBackLabel, settingsReturnTarget, type ClickTarget,
} from './game/flowUi';
import { uiElements } from './game/flowSpec';

const ZERO = 0;
const ONE = 1;

/** 武器卡顺序与 id 来自 flow-ui-f1.json 的 weaponSelect 元素（不另写顺序表） */
function weaponCardIds(): string[] {
  return uiElements('weaponSelect').filter((e) => typeof e.weaponId === 'string').map((e) => e.weaponId as string);
}

function detectSaveStatus(): 'loaded' | 'fresh_default' | 'corrupted_recovered' {
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (raw === null) return 'fresh_default';
    JSON.parse(raw);
    return 'loaded';
  } catch {
    return 'corrupted_recovered';
  }
}

export interface GameDebugSnapshot {
  tick: number;
  playTicks: number;
  fixedDt: number;
  runTime: number;
  phase: 'playing' | 'dead' | 'victory';
  flowState: string;
  overlay: string | null;
  canChooseDraft: boolean;
  draftSession: {
    pool: string; source: string; choices: string[]; rerollLeft: number;
    ageSec: number; batchIndex: number; batchTotal: number;
  } | null;
  lastSettlement: GameScene['lastSettlement'];
  save: SaveData;
  saveStorageKey: string;
  saveLoadStatus: string;
  altarOpen: boolean;
  settingsReturnTo: 'title' | 'pause' | null;
  settingsBackLabel: string;
  selectedWeaponIndex: number;
  activeScreens: string[];
  clickableTargets: ClickTarget[];
  roomClear: boolean;
  currentRoomId: string;
  lastDeathCause: 'hp_zero' | 'abandoned' | 'boss_kill';
  chestInfo: { x: number; y: number; opened: boolean; radiusPx: number } | null;
  canInteractNow: boolean;
  room: {
    id: string;
    roomType: string;
    templateId: string;
    phase: string;
    locked: boolean;
    cleared: boolean;
    warningTimer: number;
    wavesSpawned: number;
    awaitingNextWave: boolean;
    nextWaveTimer: number;
    bossSpawned: boolean;
    bossDefeated: boolean;
    portalState: string;
    portalTimer: number;
    doorDirs: string[];
    doorsOpen: Record<string, boolean>;
  };
  bossFightActive: boolean;
  blessings: Array<{ id: string; star: number }>;
  blessingStats: Record<string, number | boolean>;
  pendingDrafts: Array<{ pool: string; source: string }>;
  draftsResolved: Array<{ pool: string; source: string; choices: string[]; picked: string; roomId: string; tick: number }>;
  draftsDeclined: number;
  bonusMaxHpFlat: number;
  restartCount: number;
  restartBannerVisible: boolean;
  level: number;
  xp: number;
  gold: number;
  weaponId: string;
  tuningSource: string;
  patternParams: Record<string, number>;
  patternParamSources: Record<string, string>;
  patternParamProvisionalKeys: string[];
  patternParamRuntimeTuningKeys: string[];
  tuningSnapshot: {
    playerMaxHp: number;
    playerMoveSpeedPx: number;
    playerDashSpeedPx: number;
    playerDashDurationSec: number;
    playerDashInvulnSec: number;
    playerDashCooldownSec: number;
    playerHurtInvulnSec: number;
    weaponId: string;
    weaponDamage: number;
    weaponIntervalSec: number;
    weaponRangePx: number;
    weaponArcDeg: number;
  };
  player: {
    x: number; y: number; vx: number; vy: number;
    hp: number; maxHp: number; alive: boolean;
    facingX: number; facingY: number;
    attackPhase: string; attackWindupTimer: number; attackTimer: number;
    attackAnimDuration: number; attackCooldown: number; comboIndex: number;
    lastComboMult: number; dashTimer: number; dashCooldown: number;
    hurtInvulnTimer: number; dashInvulnTimer: number;
  };
  enemies: Array<{
    id: number; typeId: string; x: number; y: number;
    hp: number; maxHp: number; alive: boolean; state: string;
    stateTimer: number; cooldownTimer: number; windupSec: number;
    attackDamage: number; speedPx: number; radiusPx: number;
    xp: number; gold: number; isElite: boolean; isBoss: boolean;
    burning: boolean; burnTimer: number; slowPct: number; slowTimer: number;
    bossPhase: number; bossOp: string;
  }>;
  aliveEnemies: number;
  projectiles: Array<{ id: number; ownerType: string; x: number; y: number; vx: number; vy: number; damage: number }>;
  pickups: Array<{ id: number; kind: string; x: number; y: number; value: number; magnetized: boolean }>;
  stats: GameScene['stats'];
  recentDamageEvents: DamageEvent[];
  recentPlayerHitEvents: PlayerHitEvent[];
  activeSlashes: number;
  assets: {
    total: number; loaded: number; failedCount: number;
    failedKeys: string[]; missingInManifest: string[]; source: string;
  };
  input: { source: string; joyX: number; joyY: number };
  touchControlsVisible: boolean;
  canvas: {
    width: number; height: number; cssWidth: number; cssHeight: number;
    imageSmoothingEnabled: boolean; cssImageRendering: string;
    scaleMode: 'integer' | 'fit'; integerScale: number;
  };
}

export interface GameDebugApi {
  readonly version: string;
  getState(): GameDebugSnapshot;
  setTouchControls(visible: boolean): void;
  restart(): void;
  debug: {
    clearEnemies(): void;
    spawnEnemy(typeId: string, x: number, y: number): number;
    teleportPlayer(x: number, y: number): void;
    setPlayerHp(hp: number): void;
    stepFrames(n: number): void;
    enterRoom(roomId: string): void;
    grantBlessing(id: string, star?: number): boolean;
    damageEnemy(id: number, amount: number): number;
    setAutoDraftFirst(v: boolean): void;
    openDraft(pool: string, source: string): void;
    confirmDraft(index: number): boolean;
    rerollDraft(): boolean;
    declineDraft(): boolean;
    triggerUi(id: string): boolean;
    chooseWeapon(weaponId: string): void;
    openWeaponSelect(): void;
    returnToTitle(): void;
    setOverlay(overlay: 'pause' | 'pause_settings' | null): void;
    setSaveForTest(save: SaveData | null): void;
    reloadSaveFromStorage(): void;
    clearSaveStorage(): void;
    buyMeta(key: 'hp' | 'dmg' | 'dash'): boolean;
    nearestScaleProbe(): { actualX: number[]; actualY: number[]; expected: number[] };
    specSnapshot(): Record<string, unknown>;
    touchLayoutFor(vw: number, vh: number): unknown;
  };
}

declare global {
  interface Window {
    __GAME__?: GameDebugApi;
  }
}

function applyTouchSprite(elId: string, url: string | undefined): void {
  const el = document.getElementById(elId);
  if (!el || !url) return;
  el.style.backgroundImage = `url("${url}")`;
  el.classList.add('has-sprite');
}

async function bootstrap(): Promise<void> {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('当前浏览器不支持 Canvas 2D 上下文');

  const LW = GAME_CONFIG.logicalWidth;
  const LH = GAME_CONFIG.logicalHeight;
  canvas.width = LW;
  canvas.height = LH;
  ctx.imageSmoothingEnabled = false;

  const sprites = new SpriteBank();
  await sprites.loadAll();

  if (sprites.get('ui_joy_base')) applyTouchSprite('joystick-base', sprites.urlFor('ui_joy_base'));
  if (sprites.get('ui_joy_knob')) applyTouchSprite('joystick-knob', sprites.urlFor('ui_joy_knob'));
  if (sprites.get('ui_btn_attack')) applyTouchSprite('btn-attack', sprites.urlFor('ui_btn_attack'));
  if (sprites.get('ui_btn_dash')) applyTouchSprite('btn-dash', sprites.urlFor('ui_btn_dash'));
  if (sprites.get('ui_btn_pause')) applyTouchSprite('btn-pause', sprites.urlFor('ui_btn_pause'));
  if (sprites.get('ui_btn_interact')) applyTouchSprite('btn-interact', sprites.urlFor('ui_btn_interact'));

  const metrics: GameDebugSnapshot['canvas'] = {
    width: LW, height: LH, cssWidth: LW, cssHeight: LH,
    imageSmoothingEnabled: false, cssImageRendering: 'pixelated',
    scaleMode: 'integer', integerScale: 1,
  };

  const updateScale = () => {
    const availW = Math.max(64, window.innerWidth - 8);
    const availH = Math.max(64, window.innerHeight - 8);
    const rawScale = Math.min(availW / LW, availH / LH);
    let cssW: number;
    let cssH: number;
    if (rawScale >= 1) {
      const scale = Math.max(1, Math.floor(rawScale));
      cssW = LW * scale;
      cssH = LH * scale;
      metrics.scaleMode = 'integer';
      metrics.integerScale = scale;
    } else {
      cssW = Math.floor(availW);
      cssH = Math.floor((cssW * LH) / LW);
      if (cssH > availH) {
        cssH = Math.floor(availH);
        cssW = Math.floor((cssH * LW) / LH);
      }
      metrics.scaleMode = 'fit';
      metrics.integerScale = 1;
    }
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;
    metrics.cssWidth = cssW;
    metrics.cssHeight = cssH;
    metrics.imageSmoothingEnabled = ctx.imageSmoothingEnabled;
    metrics.cssImageRendering = window.getComputedStyle(canvas).imageRendering;
  };
  updateScale();
  window.addEventListener('resize', updateScale);
  window.addEventListener('orientationchange', () => setTimeout(updateScale, 60));

  const input = new InputManager(window);
  const scene = new GameScene();
  scene.debugAutoDraftFirst = true;
  const renderer = new PixelRenderer(ctx, sprites);

  let save = loadSave();
  let saveLoadStatus = detectSaveStatus();
  uiViewState.save = save;
  scene.metaRanks = { ...save.metaRanks };

  const commitSettlementIfReady = (): void => {
    const st = scene.lastSettlement;
    if (!st || scene.settlementCommitted) return;
    scene.settlementCommitted = true;
    save.shards += st.shardsGained;
    save.records.runs += 1;
    if (st.victory) {
      save.records.clears += 1;
      const t = Math.round(st.runTimeSec * 100) / 100;
      if (save.records.bestClearTimeSec === null || t < save.records.bestClearTimeSec) save.records.bestClearTimeSec = t;
    }
    save.records.bestFloor = Math.max(save.records.bestFloor, st.floor);
    writeSave(save);
  };

  const persistMeta = (): void => {
    scene.metaRanks = { ...save.metaRanks };
    writeSave(save);
  };

  const openWeaponSelect = (): void => {
    uiViewState.altarOpen = false;
    uiViewState.settingsReturnTo = null;
    const ids = weaponCardIds();
    const lastIdx = ids.indexOf(save.lastUsedWeapon);
    const sceneIdx = ids.indexOf(scene.weaponId);
    uiViewState.selectedWeaponIndex = lastIdx >= ZERO ? lastIdx : sceneIdx >= ZERO ? sceneIdx : ZERO;
    scene.flowState = 'weapon_select';
    scene.overlay = null;
    scene.draftSession = null;
  };

  const startRunWithWeapon = (weaponId: string): void => {
    uiViewState.altarOpen = false;
    uiViewState.settingsReturnTo = null;
    scene.metaRanks = { ...save.metaRanks };
    scene.restart(weaponId);
    save.lastUsedWeapon = weaponId;
    writeSave(save);
  };

  const returnToTitle = (): void => {
    uiViewState.altarOpen = false;
    uiViewState.settingsReturnTo = null;
    scene.discardToTitle();
  };

  const togglePause = (): void => {
    if (scene.flowState !== 'playing') return;
    if (scene.overlay === null) scene.overlay = 'pause';
    else if (scene.overlay === 'pause') scene.overlay = null;
    else if (scene.overlay === 'pause_settings') scene.overlay = 'pause';
  };

  const buyMetaRank = (key: MetaKey): boolean => {
    const rank = save.metaRanks[key];
    if (rank >= altarMaxRank(key)) return false;
    const cost = altarUpgradeCost(key, rank);
    if (cost <= ZERO || save.shards < cost) return false;
    save.shards -= cost;
    save.metaRanks[key] = rank + ONE;
    persistMeta();
    return true;
  };

  const closeSettingsOverlay = (): void => {
    const back = settingsReturnTarget(scene);
    uiViewState.settingsReturnTo = null;
    if (back === 'title' || scene.flowState === 'title') {
      scene.flowState = 'title';
      scene.overlay = null;
    } else if (scene.overlay === 'pause_settings') {
      scene.overlay = 'pause';
    }
  };

  const triggerActionById = (id: string): boolean => {
    if (uiViewState.altarOpen) {
      if (id === 'altar_close') { uiViewState.altarOpen = false; return true; }
      if (id === 'altar_up_hp') return buyMetaRank('hp');
      if (id === 'altar_up_dmg') return buyMetaRank('dmg');
      if (id === 'altar_up_dash') return buyMetaRank('dash');
      return false;
    }
    if (id === 'title_start_btn') { openWeaponSelect(); return true; }
    if (id === 'title_altar_btn') { uiViewState.altarOpen = true; return true; }
    if (id === 'title_settings_btn') {
      if (scene.flowState !== 'title') return false;
      uiViewState.settingsReturnTo = 'title';
      scene.overlay = 'pause_settings';
      return true;
    }

    if (id.startsWith('weapon_card_')) {
      const n = Number(id.slice('weapon_card_'.length));
      const ids = weaponCardIds();
      const wid = Number.isInteger(n) ? ids[n - ONE] : undefined;
      if (!wid) return false;
      startRunWithWeapon(wid);
      return true;
    }

    if (id === 'hud_pause_icon') { togglePause(); return true; }

    if (id === 'draft_reroll_btn') return scene.canChooseDraft ? scene.rerollDraft() : false;
    if (id === 'draft_decline_btn') return scene.declineDraft();
    if (id === 'draft_card_1' || id === 'draft_card_2' || id === 'draft_card_3') {
      return scene.confirmDraft(Number(id.slice(-ONE)) - ONE);
    }

    if (id === 'pause_resume_btn') { if (scene.overlay === 'pause') { scene.overlay = null; return true; } return false; }
    if (id === 'pause_restart_btn') { if (scene.overlay === 'pause') { scene.abandonRun(); commitSettlementIfReady(); return true; } return false; }
    if (id === 'pause_settings_btn') {
      if (scene.overlay === 'pause') { uiViewState.settingsReturnTo = 'pause'; scene.overlay = 'pause_settings'; return true; }
      return false;
    }
    if (id === 'pause_title_btn') { if (scene.overlay === 'pause') { returnToTitle(); return true; } return false; }

    if (id === 'settings_music_btn' || id === 'settings_sfx_btn' || id === 'settings_shake_btn' || id === 'settings_aim_btn') {
      const map = {
        settings_music_btn: 'music', settings_sfx_btn: 'sfx',
        settings_shake_btn: 'shake', settings_aim_btn: 'aim',
      } as const;
      const k = map[id];
      save.settings[k] = !save.settings[k];
      writeSave(save);
      return true;
    }
    if (id === 'settings_back_btn') { closeSettingsOverlay(); return true; }

    if (id === 'death_restart_btn' || id === 'victory_restart_btn') { openWeaponSelect(); return true; }
    if (id === 'death_altar_btn') { uiViewState.altarOpen = true; return true; }
    if (id === 'death_title_btn' || id === 'victory_title_btn') { returnToTitle(); return true; }
    return false;
  };

  const runActionFromTarget = (t: ClickTarget | null): boolean => {
    if (!t || !t.enabled) return false;
    if (t.kind === 'card' && scene.flowState === 'weapon_select' && t.weaponId) {
      startRunWithWeapon(t.weaponId);
      return true;
    }
    return triggerActionById(t.id);
  };

  // 键盘 UI 路由（挂在 window；与 InputManager 的战斗输入互不干扰，非 playing 时输入帧被 scene.update 忽略）
  window.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.repeat) return;
    const code = e.code;

    if (uiViewState.altarOpen) {
      if (code === 'Escape' || code === 'KeyA') {
        uiViewState.altarOpen = false;
        e.preventDefault();
      }
      return;
    }

    if (scene.flowState === 'title') {
      if (scene.overlay === 'pause_settings') {
        if (code === 'Escape' || code === 'Enter') { closeSettingsOverlay(); e.preventDefault(); }
        return;
      }
      if (code === 'Enter') { triggerActionById('title_start_btn'); e.preventDefault(); }
      else if (code === 'KeyA') { triggerActionById('title_altar_btn'); e.preventDefault(); }
      else if (code === 'KeyS') { triggerActionById('title_settings_btn'); e.preventDefault(); }
      return;
    }

    if (scene.flowState === 'weapon_select') {
      const ids = weaponCardIds();
      if (code.startsWith('Digit')) {
        const n = Number(code.slice(5));
        if (Number.isInteger(n) && n >= ONE && n <= ids.length) {
          uiViewState.selectedWeaponIndex = n - ONE;
          startRunWithWeapon(ids[n - ONE]);
          e.preventDefault();
        }
      } else if (code === 'ArrowLeft' || code === 'ArrowRight') {
        const dir = code === 'ArrowLeft' ? -ONE : ONE;
        uiViewState.selectedWeaponIndex = (uiViewState.selectedWeaponIndex + dir + ids.length) % ids.length;
        e.preventDefault();
      } else if (code === 'Enter' || code === 'Space') {
        const wid = ids[uiViewState.selectedWeaponIndex];
        if (wid) startRunWithWeapon(wid);
        e.preventDefault();
      } else if (code === 'Escape') {
        returnToTitle();
        e.preventDefault();
      }
      return;
    }

    if (scene.flowState === 'death') {
      if (code === 'KeyR' || code === 'Enter') { triggerActionById('death_restart_btn'); e.preventDefault(); }
      else if (code === 'KeyA') { triggerActionById('death_altar_btn'); e.preventDefault(); }
      else if (code === 'Escape') { triggerActionById('death_title_btn'); e.preventDefault(); }
      return;
    }

    if (scene.flowState === 'victory') {
      if (code === 'KeyR' || code === 'Enter') { triggerActionById('victory_restart_btn'); e.preventDefault(); }
      else if (code === 'Escape') { triggerActionById('victory_title_btn'); e.preventDefault(); }
      return;
    }

    if (scene.flowState !== 'playing') return;

    if (scene.overlay === 'blessing_draft') {
      if (code === 'Digit1' || code === 'Numpad1') triggerActionById('draft_card_1');
      else if (code === 'Digit2' || code === 'Numpad2') triggerActionById('draft_card_2');
      else if (code === 'Digit3' || code === 'Numpad3') triggerActionById('draft_card_3');
      else if (code === 'KeyR') triggerActionById('draft_reroll_btn');
      else if (code === 'KeyX') triggerActionById('draft_decline_btn');
      return;
    }

    if (scene.overlay === 'pause') {
      if (code === 'Escape' || code === 'KeyP') { togglePause(); e.preventDefault(); }
      return;
    }
    if (scene.overlay === 'pause_settings') {
      if (code === 'Escape' || code === 'KeyP') { closeSettingsOverlay(); e.preventDefault(); }
      return;
    }

    if (code === 'Escape' || code === 'KeyP') {
      togglePause();
      e.preventDefault();
    }
  });

  // 画布点击路由：挂 window（因为触控层全屏 zone 覆盖在 canvas 上方），并避开顶栏与触控动作按钮
  window.addEventListener('pointerdown', (e: PointerEvent) => {
    const targetEl = e.target instanceof Element ? e.target : null;
    if (targetEl && targetEl.closest('#top-bar, #touch-controls .action-btn')) return;
    // 摇杆区覆盖整个视口：只有战斗进行中（无覆盖层）才把按下全权交给摇杆；
    // 其余界面（标题 / 武器选择 / 三选一 / 暂停 / 设置 / 结算）照常做画布命中，否则手机端点不到界面按钮
    const onStickZone = Boolean(targetEl && targetEl.closest('#touch-controls #joystick-zone'));
    if (onStickZone && scene.flowState === 'playing' && scene.overlay === null) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= ZERO || rect.height <= ZERO) return;
    const lx = ((e.clientX - rect.left) / rect.width) * LW;
    const ly = ((e.clientY - rect.top) / rect.height) * LH;
    if (lx < ZERO || lx > LW || ly < ZERO || ly > LH) return;
    const hit = hitTestUi(scene, lx, ly);
    if (hit) runActionFromTarget(hit);
  });
  canvas.addEventListener('pointermove', (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    uiViewState.lastMousePos = {
      x: ((e.clientX - rect.left) / rect.width) * LW,
      y: ((e.clientY - rect.top) / rect.height) * LH,
    };
  });

  const touchBtn = document.getElementById('btn-touch-toggle') as HTMLButtonElement;
  const touch = new TouchControls(
    input,
    (visible, manual) => {
      touchBtn.textContent = manual ? `触控: ${visible ? '开' : '关'}` : `触控: ${visible ? '自动开' : '自动关'}`;
      uiViewState.touchMode = visible;
    },
    () => togglePause(),
    (x, y) => input.setAimVector(x, y),
  );
  uiViewState.touchMode = touch.isVisible();
  touchBtn.addEventListener('click', () => touch.setVisible(!touch.isVisible(), true));

  const restartBtn = document.getElementById('btn-restart') as HTMLButtonElement;
  restartBtn.addEventListener('click', () => {
    scene.metaRanks = { ...save.metaRanks };
    scene.restart();
  });

  /** rAF 固定步回调：真实玩家游玩，祝福三选一绝不自动代选 */
  const stepRealTime = (dt: number): void => {
    const frame = input.consumeFrame();
    if (scene.flowState === 'playing' && scene.overlay === null) {
      scene.update(dt, frame);
    } else if (scene.overlay === 'blessing_draft') {
      scene.tickDraftAge(dt);
      scene.tickCount += ONE;
    } else if (scene.flowState === 'dying') {
      scene.tickDying(dt);
    } else {
      scene.tickCount += ONE;
    }
    commitSettlementIfReady();
  };

  const stepDebugFrame = (): void => {
    const dt = GAME_CONFIG.fixedDt;
    if (scene.overlay === 'blessing_draft') {
      if (!scene.autoDraftForStep()) {
        scene.tickDraftAge(dt);
        scene.tickCount += ONE;
      }
      // draft 只推进 age 或自动结算，不推进世界与 playTicks/runTime（世界仍暂停）
      input.consumeFrame();
    } else {
      stepRealTime(dt);
    }
    commitSettlementIfReady();
  };

  const loop = new FixedTimestepLoop(
    (dt) => stepRealTime(dt),
    () => {
      ctx.imageSmoothingEnabled = false;
      renderer.render(scene, ZERO);
      ctx.imageSmoothingEnabled = false;
      metrics.imageSmoothingEnabled = ctx.imageSmoothingEnabled;

      const dashTotal = TUNING.player.dashCooldownSec.value * (ONE - computeBlessingStats(scene.blessings, scene.player.maxHp > ZERO ? scene.player.hp / scene.player.maxHp : ZERO).dashCdReductionPct as number);
      const dashRatio = scene.player.dashCooldown > ZERO && dashTotal > ZERO ? scene.player.dashCooldown / dashTotal : ZERO;
      touch.applyLayoutAndContext({
        flowState: scene.flowState,
        overlay: scene.overlay,
        canInteractNow: () => scene.canInteractNow(),
        dashCooldownRatio: dashRatio,
      });
    },
  );
  loop.start();

  window.__GAME__ = {
    version: '0.4.0-f10',
    getState(): GameDebugSnapshot {
      const rt = scene.rooms[scene.currentRoomId];
      return {
        tick: scene.tickCount,
        playTicks: scene.playTicks,
        fixedDt: GAME_CONFIG.fixedDt,
        runTime: scene.runTime,
        phase: scene.phase,
        flowState: scene.flowState,
        overlay: scene.overlay,
        canChooseDraft: scene.canChooseDraft,
        draftSession: scene.draftSession
          ? { ...scene.draftSession, choices: [...scene.draftSession.choices] }
          : null,
        lastSettlement: scene.lastSettlement ? { ...scene.lastSettlement } : null,
        save: JSON.parse(JSON.stringify(save)) as SaveData,
        saveStorageKey: SAVE_STORAGE_KEY,
        saveLoadStatus,
        altarOpen: uiViewState.altarOpen,
        settingsReturnTo: uiViewState.settingsReturnTo,
        settingsBackLabel: settingsBackLabel(scene),
        selectedWeaponIndex: uiViewState.selectedWeaponIndex,
        activeScreens: activeScreens(scene),
        clickableTargets: clickableTargets(scene),
        chestInfo: scene.chestInfo(),
        canInteractNow: scene.canInteractNow(),
        roomClear: scene.roomClear,
        currentRoomId: scene.currentRoomId,
        lastDeathCause: scene.lastDeathCause,
        room: {
          id: rt.id, roomType: roomNode(rt.id).roomType, templateId: templateOfRoom(rt.id).id, phase: rt.phase, locked: rt.locked, cleared: rt.cleared,
          warningTimer: rt.warningTimer, wavesSpawned: rt.wavesSpawned,
          awaitingNextWave: rt.awaitingNextWave, nextWaveTimer: rt.nextWaveTimer,
          bossSpawned: rt.bossSpawned, bossDefeated: rt.bossDefeated,
          portalState: rt.portalState, portalTimer: rt.portalTimer,
          doorDirs: [...scene.world.doorDirs], doorsOpen: { ...scene.world.doorsOpen },
        },
        bossFightActive: scene.bossFightActive,
        blessings: scene.blessings.map((b) => ({ id: b.id, star: b.star })),
        blessingStats: { ...computeBlessingStats(scene.blessings, scene.player.maxHp > ZERO ? scene.player.hp / scene.player.maxHp : ZERO) },
        pendingDrafts: scene.pendingDrafts.map((d) => ({ ...d })),
        draftsResolved: scene.draftsResolved.map((d) => ({ ...d, choices: [...d.choices] })),
        draftsDeclined: scene.draftsDeclined,
        bonusMaxHpFlat: scene.bonusMaxHpFlat,
        restartCount: scene.restartCount,
        restartBannerVisible: scene.restartBannerTimer > ZERO,
        level: scene.level,
        xp: scene.xp,
        gold: scene.gold,
        weaponId: scene.weaponId,
        tuningSource: `docs/design/tuning-v0.1.json (schema ${TUNING.schemaVersion})`,
        patternParams: { ...PATTERN_PARAMS },
        patternParamSources: { ...PATTERN_PARAM_SOURCES },
        patternParamProvisionalKeys: [...PATTERN_PARAM_PROVISIONAL_KEYS],
        patternParamRuntimeTuningKeys: [...PATTERN_PARAM_RUNTIME_TUNING_KEYS],
        tuningSnapshot: {
          playerMaxHp: TUNING.player.maxHp.value,
          playerMoveSpeedPx: TUNING.player.moveSpeedPx.value,
          playerDashSpeedPx: TUNING.player.dashSpeedPx.value,
          playerDashDurationSec: TUNING.player.dashDurationSec.value,
          playerDashInvulnSec: TUNING.player.dashInvulnSec.value,
          playerDashCooldownSec: TUNING.player.dashCooldownSec.value,
          playerHurtInvulnSec: TUNING.player.hurtInvulnSec.value,
          weaponId: MELEE_WEAPON.id,
          weaponDamage: MELEE_WEAPON.damage.value,
          weaponIntervalSec: MELEE_WEAPON.intervalSec.value,
          weaponRangePx: reqNum(MELEE_WEAPON.rangePx, 'weapons.longsword.rangePx'),
          weaponArcDeg: reqNum(MELEE_WEAPON.arcDeg, 'weapons.longsword.arcDeg'),
        },
        player: {
          x: scene.player.x, y: scene.player.y, vx: scene.player.vx, vy: scene.player.vy,
          hp: scene.player.hp, maxHp: scene.player.maxHp, alive: scene.player.alive,
          facingX: scene.player.facingX, facingY: scene.player.facingY,
          attackPhase: scene.player.attackPhase, attackWindupTimer: scene.player.attackWindupTimer,
          attackTimer: scene.player.attackTimer, attackAnimDuration: scene.player.attackAnimDuration,
          attackCooldown: scene.player.attackCooldown, comboIndex: scene.player.comboIndex,
          lastComboMult: scene.player.lastComboMult, dashTimer: scene.player.dashTimer,
          dashCooldown: scene.player.dashCooldown, hurtInvulnTimer: scene.player.hurtInvulnTimer,
          dashInvulnTimer: scene.player.dashInvulnTimer,
        },
        enemies: scene.enemies.map((e) => ({
          id: e.id, typeId: e.typeId, x: e.x, y: e.y, hp: e.hp, maxHp: e.maxHp, alive: e.alive,
          state: e.state, stateTimer: e.stateTimer, cooldownTimer: e.cooldownTimer, windupSec: e.windupSec,
          attackDamage: e.attackDamage, speedPx: e.speedPx, radiusPx: e.radiusPx, xp: e.xp, gold: e.gold,
          isElite: e.isElite, isBoss: e.isBoss, burning: e.burning, burnTimer: e.burnTimer,
          slowPct: e.slowPct, slowTimer: e.slowTimer, bossPhase: e.bossPhase, bossOp: e.bossOp,
        })),
        aliveEnemies: scene.enemies.filter((e) => e.alive).length,
        projectiles: scene.projectiles.map((pr) => ({
          id: pr.id, ownerType: pr.ownerType, x: pr.x, y: pr.y, vx: pr.vx, vy: pr.vy, damage: pr.damage,
        })),
        pickups: scene.pickups.map((it) => ({
          id: it.id, kind: it.kind, x: it.x, y: it.y, value: it.value, magnetized: it.magnetized,
        })),
        stats: { ...scene.stats },
        recentDamageEvents: [...scene.recentDamageEvents],
        recentPlayerHitEvents: [...scene.recentPlayerHitEvents],
        activeSlashes: scene.slashes.length,
        assets: sprites.getStatus(),
        input: input.getDebugState(),
        touchControlsVisible: touch.isVisible(),
        canvas: { ...metrics, imageSmoothingEnabled: ctx.imageSmoothingEnabled },
      };
    },
    setTouchControls(visible: boolean): void {
      touch.setVisible(visible, true);
      uiViewState.touchMode = visible;
    },
    restart(): void {
      scene.metaRanks = { ...save.metaRanks };
      scene.restart();
    },
    debug: {
      clearEnemies(): void { scene.clearEnemies(); },
      spawnEnemy(typeId: string, x: number, y: number): number { return scene.spawnEnemy(typeId, x, y); },
      teleportPlayer(x: number, y: number): void { scene.teleportPlayer(x, y); },
      setPlayerHp(hp: number): void { scene.setPlayerHp(hp); },
      stepFrames(n: number): void {
        const count = Math.max(ZERO, Math.min(1200, Math.floor(n)));
        for (let i = ZERO; i < count; i++) stepDebugFrame();
        ctx.imageSmoothingEnabled = false;
        renderer.render(scene, ZERO);
      },
      enterRoom(roomId: string): void { scene.enterRoom(roomId); },
      grantBlessing(id: string, star = ONE): boolean { return scene.grantBlessing(id, star); },
      damageEnemy(id: number, amount: number): number { return scene.debugDamageEnemy(id, amount); },
      setAutoDraftFirst(v: boolean): void { scene.debugAutoDraftFirst = v; },
      openDraft(pool: string, source: string): void { scene.debugOpenDraft(pool, source); },
      confirmDraft(index: number): boolean { return scene.confirmDraft(index); },
      rerollDraft(): boolean { return scene.rerollDraft(); },
      declineDraft(): boolean { return scene.declineDraft(); },
      triggerUi(id: string): boolean {
        const t = clickableTargets(scene).find((c) => c.id === id);
        if (t) return runActionFromTarget(t);
        return triggerActionById(id);
      },
      chooseWeapon(weaponId: string): void { startRunWithWeapon(weaponId); },
      openWeaponSelect(): void { openWeaponSelect(); },
      returnToTitle(): void { returnToTitle(); },
      setOverlay(overlay: 'pause' | 'pause_settings' | null): void {
        scene.overlay = overlay;
        uiViewState.settingsReturnTo = overlay === 'pause_settings' ? (scene.flowState === 'title' ? 'title' : 'pause') : null;
      },
      setSaveForTest(next: SaveData | null): void {
        if (next) { save = JSON.parse(JSON.stringify(next)) as SaveData; writeSave(save); }
        else { save = loadSave(); }
        uiViewState.save = save;
        persistMeta();
      },
      reloadSaveFromStorage(): void {
        save = loadSave();
        saveLoadStatus = detectSaveStatus();
        uiViewState.save = save;
      },
      clearSaveStorage(): void {
        try { window.localStorage.removeItem(SAVE_STORAGE_KEY); } catch { /* ignore */ }
        save = loadSave();
        uiViewState.save = save;
      },
      buyMeta(key: 'hp' | 'dmg' | 'dash'): boolean { return buyMetaRank(key); },
      nearestScaleProbe() {
        const src = new Uint8ClampedArray(16 * 16 * 4);
        for (let y = 0; y < 16; y++) {
          for (let x = 0; x < 16; x++) {
            const i = (y * 16 + x) * 4;
            src[i] = x * 15;
            src[i + 1] = y * 15;
            src[i + 2] = 0;
            src[i + 3] = 255;
          }
        }
        const out = nearestScaleRgba(src, 16, 16, 20, 20);
        const actualX: number[] = [];
        const actualY: number[] = [];
        const expected: number[] = [];
        for (let d = 0; d < 20; d++) {
          actualX.push(Math.round(out[d * 4] / 15));
          actualY.push(Math.round(out[(d * 20) * 4 + 1] / 15));
          expected.push(Math.floor((d * 16) / 20));
        }
        return { actualX, actualY, expected };
      },
      specSnapshot(): Record<string, unknown> {
        return {
          flowStates: [...FLOW_STATES],
          flowOverlays: [...FLOW_OVERLAYS],
          dyingSec: DYING_SEC,
          dyingTimeScale: DYING_TIME_SCALE,
          shardRules: { ...SHARD_RULES },
          draftAntiMisclickSec: DRAFT_ANTI_MISCLICK_SEC,
          draftFreeRerolls: DRAFT_FREE_REROLLS,
          draftDeclineGold: DRAFT_DECLINE_GOLD,
          touchSpec: TOUCH_SPEC,
          uiScreens: UI_SCREENS,
          saveStorageKey: SAVE_STORAGE_KEY,
        };
      },
      touchLayoutFor(vw: number, vh: number): unknown {
        return computeTouchLayout(vw, vh);
      },
    },
  };
}

void bootstrap();
