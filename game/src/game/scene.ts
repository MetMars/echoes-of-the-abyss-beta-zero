import type { InputFrame } from '../core/input';
import {
  getWeaponTuning,
  PATTERN_PARAMS,
  ATTACK_SPEED_MULT_CAP,
  TUNING,
  getEnemyTuning,
  reqNum,
  type WeaponTuning,
  xpNeededToAdvance,
  type EnemyTuning,
} from './tuning';
import { DungeonWorld } from './world';
import {
  BOSS,
  BOSS_FLOW,
  DASH_CD_GROUP_CAP,
  DIRS,
  DRAFT_RULES,
  ELITE,
  INNER_RECT,
  ROOM_CLEAR_RULES,
  FLOOR,
  ROOMS,
  STAIRS,
  doorWarningSec,
  entryAnchor,
  findTemplateTile,
  isCombatRoom,
  roomNode,
  templateOfRoom,
  tileCenter,
  type BossSkillOp,
  type Dir,
  type RoomNode,
  type RoomTemplate,
} from './content';
import {
  BLESSING_BY_ID,
  acquireBlessing,
  computeBlessingStats,
  drawDraftChoices,
  instantEffects,
  type BlessingStats,
  type OwnedBlessing,
} from './blessings';
import {
  DRAFT_ANTI_MISCLICK_SEC,
  DRAFT_DECLINE_GOLD,
  DRAFT_FREE_REROLLS,
  DYING_SEC,
  DYING_TIME_SCALE,
  SHARD_RULES,
  type FlowState,
  type OverlayKind,
} from './flowSpec';
import {
  metaDashCdReduction,
  metaDamagePctBonus,
  metaMaxHpBonus,
  type MetaRanks,
} from './persistence';

/** 近战默认武器兜底值：组合倍率数组（仅读 tuning，不在此另抄内容） */
const DEFAULT_MELEE_MULTS: readonly number[] = getWeaponTuning('longsword').comboMults as readonly number[];

export interface DraftSession {
  pool: string;
  source: string;
  choices: string[];
  rerollLeft: number;
  /** 自弹窗打开累计的真实秒数（世界暂停时仍增长），用于 0.25s 防误触 */
  ageSec: number;
  /** 标题 (index/total)：本次连续出队批次中的序号 */
  batchIndex: number;
  batchTotal: number;
}

export interface PendingSettlement {
  shardsGained: number;
  victory: boolean;
  cause: 'hp_zero' | 'abandoned' | 'boss_kill';
  floor: number;
  eliteKills: number;
  bossKills: number;
  runTimeSec: number;
}

export type PlayPhase = 'playing' | 'dead' | 'victory';
export type EnemyState = 'chase' | 'windup' | 'lunge' | 'bite';
export type AttackPhase = 'idle' | 'windup' | 'recovery';
export type RoomPhase = 'idle' | 'warning' | 'combat' | 'cleared';
export type PortalState = 'hidden' | 'appearing' | 'active';
export type BossOp = 'rest' | 'telegraph' | 'charge';

export interface PlayerState {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  halfW: number;
  halfH: number;
  facingX: number;
  facingY: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  /** 近战前摇计时（设计文档规定为 0，保留字段以便观察状态机） */
  attackWindupTimer: number;
  /** 近战攻击动画/特效总时长（三帧按 1:1:2 切分） */
  attackTimer: number;
  attackAnimDuration: number;
  /** 近战挥砍刀光剩余时间 */
  attackSlashTimer: number;
  /** 攻击后摇/间隔剩余时间（基础值 = longsword.intervalSec，受 attackSpeedPct 影响） */
  attackCooldown: number;
  attackPhase: AttackPhase;
  comboIndex: number;
  lastComboMult: number;
  timeSinceLastAttack: number;
  dashTimer: number;
  dashCooldown: number;
  dashDirX: number;
  dashDirY: number;
  hurtInvulnTimer: number;
  dashInvulnTimer: number;
  invulnTimer: number;
  walkCycle: number;
  afterimageTimer: number;
}

export interface EnemyEntity {
  id: number;
  typeId: string;
  name: string;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  radiusPx: number;
  halfW: number;
  halfH: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  speedPx: number;
  state: EnemyState;
  stateTimer: number;
  windupSec: number;
  cooldownTimer: number;
  cooldownSec: number;
  lockDirX: number;
  lockDirY: number;
  facingSign: number;
  attackHitDone: boolean;
  hurtTimer: number;
  animTime: number;
  sinePhase: number;
  sineOffset: number;
  strafeSign: number;
  strafeTimer: number;
  kbVx: number;
  kbVy: number;
  kbTimer: number;
  attackKind: string;
  attackDamage: number;
  /** 仅远程敌人有值（tuning 的 attack.projectileSpeedPx）；近战敌人为 NaN */
  projectileSpeedPx: number;
  xp: number;
  gold: number;
  /** 精英变体（content-f1.json eliteVariant） */
  isElite: boolean;
  /** F1 层主 Boss（content-f1.json bossF1） */
  isBoss: boolean;
  /** 由哪只 Boss 召唤（0 = 不是召唤物） */
  summonerId: number;
  /** 灼烧状态：burning 表示仍在燃烧（用于「击杀燃烧中的敌人」爆炸判定） */
  burning: boolean;
  burnDps: number;
  burnTimer: number;
  burnTick: number;
  /** 减速状态 */
  slowPct: number;
  slowTimer: number;
  /** r_cryo_core 的每目标一次碎裂标记 */
  frostShatterUsed: boolean;
  /** r_echo_strike 的同一目标连续命中计数 */
  echoCount: number;
  echoTimer: number;
  /** Boss 状态机 */
  bossPhase: number;
  bossOp: BossOp;
  bossOpIndex: number;
  bossOpTimer: number;
  bossInvuln: number;
}

export interface Projectile {
  id: number;
  ownerType: string;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  speedPx: number;
  damage: number;
  radiusPx: number;
  life: number;
  maxLife: number;
  /** true = 敌方弹幕（可伤害玩家）；false = 玩家祝福产生的穿透弹（r_sword_wave） */
  hostile: boolean;
  pierceLeft: number;
  hitIds: number[];
  isCrit: boolean;
}

export type PickupKind = 'xp_gem' | 'coin' | 'blood_orb';
export interface Pickup {
  id: number;
  kind: PickupKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  value: number;
  magnetized: boolean;
  /** 清房后是否也全场磁吸（清房奖励新掉的血珠为 false：留在房里直到拾取或离房） */
  roomMagnet: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface SlashEffect {
  x: number;
  y: number;
  angle: number;
  life: number;
  maxLife: number;
  arcDeg: number;
  rangePx: number;
}

export interface Afterimage {
  x: number;
  y: number;
  life: number;
  maxLife: number;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface DamageEvent {
  targetId: number;
  targetType: string;
  amount: number;
  comboMult: number;
  isCrit: boolean;
  /** melee / burn / echo_strike / sword_wave / dash_blast / dash_slash / pyro_explosion / shatter */
  source: string;
}

export interface PlayerHitEvent {
  sourceType: string;
  sourceKind: string;
  amount: number;
  hpAfter: number;
}

export interface SceneStats {
  attackCount: number;
  dashCount: number;
  hitsLanded: number;
  kills: number;
  elitesKilled: number;
  bossKills: number;
  damageTaken: number;
  timesHit: number;
  goldCollected: number;
  xpCollected: number;
  levelUps: number;
  draftsTaken: number;
  burnDamage: number;
  echoDamage: number;
  swordWaveDamage: number;
  dashBlastDamage: number;
  dashSlashDamage: number;
  explosionDamage: number;
  shatterDamage: number;
  vampHeal: number;
  victory: boolean;
}

/** 单个房间的运行时状态（按房间 ID 保存，切房后保留） */
export interface RoomRuntime {
  id: string;
  phase: RoomPhase;
  locked: boolean;
  cleared: boolean;
  warningTimer: number;
  /** 已刷出的波次数（= 下一波在模板 waves 数组中的下标） */
  wavesSpawned: number;
  awaitingNextWave: boolean;
  nextWaveTimer: number;
  bossSpawned: boolean;
  bossDefeated: boolean;
  portalState: PortalState;
  portalTimer: number;
}

export interface PendingDraft {
  pool: string;
  source: string;
}

export interface ResolvedDraft {
  pool: string;
  source: string;
  choices: string[];
  picked: string;
  roomId: string;
  tick: number;
}

export interface PendingBlast {
  x: number;
  y: number;
  timer: number;
  radiusPx: number;
  damage: number;
  canCrit: boolean;
}

const BOSS_ROOM_ID = ROOMS.find((r) => r.roomType === 'boss')?.id ?? 'R4';

function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}
function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** 可复现的轻量随机数发生器（暴击、掉落、抽卡） */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 从 content-f1.json 的祝福 effects 里取某条效果（不在代码里另抄数值） */
function blessingEffect(id: string, op: string): Record<string, unknown> {
  const def = BLESSING_BY_ID[id];
  const eff = def?.effects.find((e) => e.op === op);
  if (!eff) throw new Error(`content-f1.json 祝福 ${id} 缺少效果 ${op}`);
  return eff;
}
function effNum(v: unknown, label: string): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`content-f1.json 缺少数值字段: ${label}`);
  return v;
}
function effNumArr(v: unknown, label: string): number[] {
  if (!Array.isArray(v) || v.length === 0 || v.some((x) => typeof x !== 'number' || !Number.isFinite(x))) {
    throw new Error(`content-f1.json 缺少数值数组: ${label}`);
  }
  return v as number[];
}
/** 按星级取数组下标（1 星 → [0]） */
function starPick(arr: number[], star: number, label: string): number {
  const idx = Math.min(Math.max(1, star), arr.length) - 1;
  return effNum(arr[idx], `${label}[${idx}]`);
}

/**
 * 三选一卡池：读 flow-ui-f1.json → blessingDraft.triggerSources（来源 id → pool）。
 * 来源缺失或 pool 为空即抛错，不在代码里留 'common' 之类的第二份默认池。
 */
function draftPoolForSource(sourceId: string): string {
  const src = DRAFT_RULES.triggerSources.find((s) => s.id === sourceId);
  if (!src) throw new Error(`flow-ui-f1.json blessingDraft.triggerSources 缺少来源: ${sourceId}`);
  if (typeof src.pool !== 'string' || src.pool.length === 0) throw new Error(`flow-ui-f1.json blessingDraft.triggerSources.${sourceId}.pool 缺失`);
  return src.pool;
}

const EFF = {
  vamp: blessingEffect('c_vamp', 'counterHeal'),
  burn: blessingEffect('c_burn', 'applyBurn'),
  frost: blessingEffect('c_frost', 'applySlow'),
  extraGold: blessingEffect('c_magnet', 'chanceExtraGold'),
  swordWave: blessingEffect('r_sword_wave', 'spawnWaveProjectile'),
  dashBlast: blessingEffect('r_dash_blast', 'delayedExplosion'),
  dashSlash: blessingEffect('r_dash_slash', 'pathDamage'),
  pyroMod: blessingEffect('r_pyro_core', 'burnCoreModify'),
  pyroExplode: blessingEffect('r_pyro_core', 'explodeAroundPosition'),
  cryoMod: blessingEffect('r_cryo_core', 'slowMultiplier'),
  cryoShatter: blessingEffect('r_cryo_core', 'shatterOncePerTarget'),
  echo: blessingEffect('r_echo_strike', 'chainHitBonusDamage'),
};

function freshStats(): SceneStats {
  return {
    attackCount: 0, dashCount: 0, hitsLanded: 0, kills: 0, elitesKilled: 0, bossKills: 0,
    damageTaken: 0, timesHit: 0, goldCollected: 0, xpCollected: 0, levelUps: 0, draftsTaken: 0,
    burnDamage: 0, echoDamage: 0, swordWaveDamage: 0, dashBlastDamage: 0, dashSlashDamage: 0,
    explosionDamage: 0, shatterDamage: 0, vampHeal: 0, victory: false,
  };
}

function freshRoomStates(): Record<string, RoomRuntime> {
  const out: Record<string, RoomRuntime> = {};
  for (const r of ROOMS) {
    out[r.id] = {
      id: r.id, phase: 'idle', locked: false, cleared: false, warningTimer: 0,
      wavesSpawned: 0, awaitingNextWave: false, nextWaveTimer: 0,
      bossSpawned: false, bossDefeated: false, portalState: 'hidden', portalTimer: 0,
    };
  }
  return out;
}

export class GameScene {
  readonly world = new DungeonWorld();
  readonly player: PlayerState;
  enemies: EnemyEntity[] = [];
  projectiles: Projectile[] = [];
  pickups: Pickup[] = [];
  particles: Particle[] = [];
  slashes: SlashEffect[] = [];
  afterimages: Afterimage[] = [];
  floatingTexts: FloatingText[] = [];
  recentDamageEvents: DamageEvent[] = [];
  recentPlayerHitEvents: PlayerHitEvent[] = [];
  phase: PlayPhase = 'playing';
  /** flow-ui-f1.json 6 态主状态机（phase 为 #5/#6 兼容的存活/死亡/通关相位） */
  flowState: FlowState = 'title';
  overlay: OverlayKind | null = null;
  dyingWallTimer = 0;
  lastDeathCause: 'hp_zero' | 'abandoned' | 'boss_kill' = 'hp_zero';
  lastSettlement: PendingSettlement | null = null;
  settlementCommitted = false;
  stairsAfterDrafts = false;
  metaRanks: MetaRanks = { hp: 0, dmg: 0, dash: 0 };
  metaDamagePct = 0;
  openedChests: Record<string, boolean> = {};
  draftSession: DraftSession | null = null;
  draftsDeclined = 0;
  lastDraftSource = '';
  private draftBatchCounter = 0;
  /** 仅供 verify 的 stepFrames 调试快进使用；真实 rAF 循环绝不置 true */
  debugAutoDraftFirst = true;
  roomClear = true;
  restartCount = 0;
  runTime = 0;
  playTicks = 0;
  tickCount = 0;
  level = 1;
  xp = 0;
  gold = 0;
  screenShake = 0;
  hurtFlash = 0;
  restartBannerTimer = 0;
  stats: SceneStats = freshStats();

  weaponId: string = 'longsword';
  /** F1 房间图运行时（每房一份，切房保留） */
  currentRoomId = 'R0';
  rooms: Record<string, RoomRuntime> = freshRoomStates();
  /** 已获得的祝福（内容源 content-f1.json） */
  blessings: OwnedBlessing[] = [];
  /** 待结算的三选一队列（占位：不弹窗，抽 3 张后自动授予第 1 张，见 README） */
  pendingDrafts: PendingDraft[] = [];
  draftsResolved: ResolvedDraft[] = [];
  /** 即时 maxHpAdd（f_life_crystal）累计 */
  bonusMaxHpFlat = 0;
  vampKills = 0;
  pendingBlasts: PendingBlast[] = [];
  dashHitIds: Set<number> = new Set<number>();
  explosionDepth = 0;

  private rng: () => number;
  private nextEnemyId = 1;
  private nextEntityId = 1;

  constructor() {
    this.rng = mulberry32(1001);
    const p = TUNING.player;
    this.player = {
      x: 0, y: 0, prevX: 0, prevY: 0, vx: 0, vy: 0,
      halfW: p.radiusPx.value, halfH: p.radiusPx.value,
      facingX: 0, facingY: 1,
      hp: p.maxHp.value, maxHp: p.maxHp.value, alive: true,
      attackWindupTimer: 0, attackTimer: 0, attackAnimDuration: PATTERN_PARAMS.meleeSlashEffectSec,
      attackSlashTimer: 0, attackCooldown: 0, attackPhase: 'idle',
      comboIndex: 0, lastComboMult: reqNum(DEFAULT_MELEE_MULTS[0], 'weapons.longsword.comboMults[0]'),
      timeSinceLastAttack: 99, dashTimer: 0, dashCooldown: 0, dashDirX: 0, dashDirY: 1,
      hurtInvulnTimer: 0, dashInvulnTimer: 0, invulnTimer: 0, walkCycle: 0, afterimageTimer: 0,
    };
    this.loadRoom('R0', null);
  }

  // ───────────────────────────── 房间装载与切换 ─────────────────────────────

  /** 把房间模板装进世界并把玩家放到出生点/入口锚点；清空上一房间的实体 */
  private loadRoom(roomId: string, fromDir: Dir | null): void {
    const node = roomNode(roomId);
    const tpl = templateOfRoom(roomId);
    const rt = this.rooms[roomId];
    this.currentRoomId = roomId;
    this.world.loadTemplate(tpl, Object.keys(node.doors) as Dir[], !rt.locked);
    this.enemies = [];
    this.projectiles = [];
    this.pickups = [];
    this.pendingBlasts = [];
    this.slashes = [];
    this.afterimages = [];
    this.dashHitIds.clear();
    const p = this.player;
    let pos: [number, number];
    if (fromDir) {
      pos = entryAnchor(roomId, fromDir).px;
    } else {
      const s = findTemplateTile(tpl.grid, 'S');
      pos = s ? tileCenter(s[0], s[1]) : [this.world.inner.centerX, this.world.inner.centerY];
    }
    p.x = p.prevX = pos[0];
    p.y = p.prevY = pos[1];
    p.vx = p.vy = 0;
    this.roomClear = !isCombatRoom(roomId) || rt.cleared;
  }

  /** 门开启时，玩家中心越过画布边界 → 切到 doors[dir] 指向的相邻房 */
  private checkRoomTransition(): void {
    if (this.phase !== 'playing') return;
    const p = this.player;
    const node = roomNode(this.currentRoomId);
    const rt = this.rooms[this.currentRoomId];
    if (rt.locked) return;
    let dir: Dir | null = null;
    if (p.x < 0) dir = 'west';
    else if (p.x > this.world.widthPx) dir = 'east';
    else if (p.y < this.world.originY) dir = 'north';
    else if (p.y > this.world.heightPx) dir = 'south';
    if (!dir) return;
    const target = node.doors[dir];
    if (!target) return;
    if (rt.phase === 'warning') {
      rt.phase = 'idle';
      rt.warningTimer = 0;
    }
    const opposite: Dir = dir === 'west' ? 'east' : dir === 'east' ? 'west' : dir === 'north' ? 'south' : 'north';
    this.loadRoom(target, opposite);
  }

  private openDoors(): void {
    for (const d of DIRS) this.world.setDoorOpen(d, true);
  }

  /** 每帧的房间流程：楼梯计时/通关交互、进入预警、关门开战、波次间隔、清房 */
  private updateRoomFlow(dt: number, input: InputFrame): void {
    const p = this.player;
    const roomId = this.currentRoomId;
    const rt = this.rooms[roomId];
    const node = roomNode(roomId);
    const tpl = templateOfRoom(roomId);

    if (rt.portalState === 'appearing') {
      rt.portalTimer = Math.max(0, rt.portalTimer - dt);
      if (rt.portalTimer <= 0) {
        rt.portalState = 'active';
        this.floatingTexts.push({ x: STAIRS.centerPx[0], y: STAIRS.centerPx[1] - 14, text: 'STAIRS', color: '#ffd166', life: 1.2, maxLife: 1.2 });
      }
    }
    // 楼梯交互：portalState === 'active' 且玩家中心距 (264,92) <= 32 且按下交互键 → victory
    if (rt.portalState === 'active' && input.interactPressed && p.alive && roomId === BOSS_ROOM_ID) {
      const c = STAIRS.centerPx;
      if (Math.hypot(p.x - c[0], p.y - c[1]) <= STAIRS.interactionRadiusPx) {
        this.phase = 'victory';
        this.flowState = 'victory';
        this.stats.victory = true;
        this.overlay = null;
        this.draftSession = null;
        this.settleRun(true, 'boss_kill');
        this.burst(p.x, p.y, '#ffd166', 30, 120);
        this.floatingTexts.push({ x: p.x, y: p.y - 16, text: 'VICTORY', color: '#ffd166', life: 1.5, maxLife: 1.5 });
        return;
      }
    }

    // 宝箱 C 格：32 px 交互半径内按 interact 一次性开启 → rare 池 chest_open 三选一（不消耗金币/钥匙）
    const chestSpec = tpl.chestReward;
    if (chestSpec && !this.openedChests[roomId] && input.interactPressed && p.alive) {
      const [cx, cy] = tileCenter(chestSpec.chestTile[0], chestSpec.chestTile[1]);
      const r = reqNum(chestSpec.openInteractionRadiusPx, 'chestReward.openInteractionRadiusPx');
      if (Math.hypot(p.x - cx, p.y - cy) <= r) {
        this.openedChests[roomId] = true;
        for (let i = 0; i < chestSpec.draftsOnOpen; i++) this.queueDraft(chestSpec.draftPool, 'chest_open');
        this.burst(cx, cy, '#ffd166', 18, 80);
        this.maybeOpenDraft();
      }
    }

    if (!isCombatRoom(roomId)) return;
    const inside = p.x >= INNER_RECT.xMin && p.x < INNER_RECT.xMax && p.y >= INNER_RECT.yMin && p.y < INNER_RECT.yMax;

    if (rt.phase === 'idle') {
      if (inside && p.alive) {
        rt.phase = 'warning';
        rt.warningTimer = node.roomType === 'boss' ? BOSS.doorCloseDelaySec : doorWarningSec(tpl);
      }
    } else if (rt.phase === 'warning') {
      if (!inside) {
        rt.phase = 'idle';
        rt.warningTimer = 0;
        return;
      }
      rt.warningTimer -= dt;
      if (rt.warningTimer <= 0) {
        rt.warningTimer = 0;
        this.beginCombat(rt, tpl, node);
      }
    } else if (rt.phase === 'combat') {
      if (rt.awaitingNextWave) {
        rt.nextWaveTimer -= dt;
        if (rt.nextWaveTimer <= 0) {
          rt.awaitingNextWave = false;
          this.spawnWave(tpl, rt.wavesSpawned);
          rt.wavesSpawned += 1;
        }
        return;
      }
      const alive = this.enemies.filter((e) => e.alive).length;
      if (alive === 0) {
        const next = tpl.waves[rt.wavesSpawned];
        if (next) {
          rt.awaitingNextWave = true;
          rt.nextWaveTimer = Math.max(0, effNum(next.trigger.delaySec, `templates.${tpl.id}.waves[${rt.wavesSpawned}].trigger.delaySec`));
        } else {
          this.clearRoom(rt, tpl, node);
        }
      }
    }
  }

  private beginCombat(rt: RoomRuntime, tpl: RoomTemplate, node: RoomNode): void {
    rt.locked = true;
    rt.phase = 'combat';
    rt.awaitingNextWave = false;
    rt.wavesSpawned = 0;
    for (const d of DIRS) this.world.setDoorOpen(d, false);
    this.roomClear = false;
    if (node.roomType === 'boss') {
      const [x, y] = tileCenter(BOSS.spawnTile[0], BOSS.spawnTile[1]);
      this.enemies.push(this.createBoss(x, y));
      rt.bossSpawned = true;
      this.floatingTexts.push({ x: 160, y: 46, text: BOSS.name, color: '#c084fc', life: 1.4, maxLife: 1.4 });
    } else {
      this.spawnWave(tpl, 0);
      rt.wavesSpawned = 1;
    }
  }

  /** 按模板 waves[waveIndex] 的 spawns（enemyId / isElite / count / positions）刷怪 */
  private spawnWave(tpl: RoomTemplate, waveIndex: number): void {
    const wave = tpl.waves[waveIndex];
    if (!wave) return;
    for (const sp of wave.spawns) {
      const t = getEnemyTuning(sp.enemyId);
      let eliteCount = 0;
      for (let i = 0; i < sp.positions.length; i++) {
        const aliveCount = this.enemies.filter((e) => e.alive).length;
        if (aliveCount >= ELITE.maxAliveEnemies) break;
        if (sp.isElite && eliteCount >= ELITE.sameKindMaxPerWave) break;
        const [tx, ty] = sp.positions[i];
        const [x, y] = tileCenter(tx, ty);
        this.enemies.push(this.createEnemy(t, x, y, sp.isElite));
        if (sp.isElite) eliteCount += 1;
      }
    }
  }

  /** 清房：重开门、发奖励、结算积压草稿 */
  private clearRoom(rt: RoomRuntime, tpl: RoomTemplate, node: RoomNode): void {
    void tpl;
    rt.phase = 'cleared';
    rt.cleared = true;
    rt.locked = false;
    rt.awaitingNextWave = false;
    this.roomClear = true;
    this.openDoors();
    this.projectiles = this.projectiles.filter((p) => !p.hostile);
    if (node.roomType === 'normal') {
      const drop = ROOM_CLEAR_RULES.normalRoomDrop;
      if (this.rng() < drop.bloodOrbChance) {
        this.pickups.push({
          id: this.nextEntityId++, kind: 'blood_orb', x: this.world.inner.centerX, y: this.world.inner.centerY,
          vx: 0, vy: 0, value: drop.bloodOrbHealHp, magnetized: false, roomMagnet: false,
        });
      }
    } else if (node.roomType === 'elite') {
      const drop = ROOM_CLEAR_RULES.eliteRoomDrop;
      for (let i = 0; i < drop.bloodOrbFromElite; i++) {
        this.pickups.push({
          id: this.nextEntityId++, kind: 'blood_orb', x: this.world.inner.centerX, y: this.world.inner.centerY,
          vx: 0, vy: 0, value: TUNING.lootAndShop.bloodOrbHealHp, magnetized: false, roomMagnet: false,
        });
      }
      this.gold += drop.bonusGoldFromElite;
      this.stats.goldCollected += drop.bonusGoldFromElite;
      for (let i = 0; i < drop.draftsOnClear; i++) this.queueDraft(drop.draftPool, 'elite_clear');
    }
    this.maybeOpenDraft();
    this.floatingTexts.push({ x: 160, y: 52, text: 'ROOM CLEAR', color: '#58d68d', life: 1.2, maxLife: 1.2 });
  }

  private inCombat(): boolean {
    const rt = this.rooms[this.currentRoomId];
    return isCombatRoom(this.currentRoomId) && rt.phase !== 'cleared';
  }

  /** 入队一次三选一；不在战斗房流程中则立即结算（占位：自动授予第 1 张） */
  private queueDraft(pool: string, source: string): void {
    this.pendingDrafts.push({ pool, source });
    if (source !== 'level_up' || !this.inCombat()) this.maybeOpenDraft();
  }

  /** 若当前允许弹出三选一且队首可出队，打开弹窗（世界暂停，真实时钟继续走防误触计时） */
  maybeOpenDraft(): void {
    if (this.draftSession || this.pendingDrafts.length === 0) return;
    if (this.flowState !== 'playing' || this.phase !== 'playing') return;
    if (this.overlay !== null && this.overlay !== 'blessing_draft') return;
    const head = this.pendingDrafts[0];
    // level_up 在战斗房战斗中不弹窗（等 roomClear）；elite_clear/chest_open/boss_kill 到队首即可弹
    if (head.source === 'level_up' && this.inCombat()) return;
    this.pendingDrafts.shift();
    const choices = drawDraftChoices(this.blessings, head.pool, this.weapon.weaponType, this.rng);
    if (this.draftBatchCounter === 0 || this.pendingDrafts.length === 0) {
      // 新一批开始时 batchIndex 从 1 起
      if (this.draftBatchCounter === 0) this.draftBatchCounter = 1;
    }
    const idx = this.draftBatchCounter;
    this.draftBatchCounter += 1;
    const total = idx + this.pendingDrafts.length;
    this.draftSession = {
      pool: head.pool, source: head.source, choices,
      rerollLeft: DRAFT_FREE_REROLLS, ageSec: 0,
      batchIndex: idx, batchTotal: total,
    };
    this.overlay = 'blessing_draft';
  }

  /** 真实墙钟推进防误触计时（世界暂停时主循环每帧调用；真实游玩绝不自动代选） */
  tickDraftAge(realDt: number): void {
    if (!this.draftSession) return;
    this.draftSession.ageSec += realDt;
  }

  /** 自动化测试专用（debug.stepFrames）：当 debugAutoDraftFirst=true 时跳过等待并选第 1 张 */
  autoDraftForStep(): boolean {
    if (!this.debugAutoDraftFirst || !this.draftSession) return false;
    this.draftSession.ageSec = Math.max(this.draftSession.ageSec, DRAFT_ANTI_MISCLICK_SEC);
    return this.confirmDraft(0);
  }

  /** 暂停菜单「返回标题」：本局不结算印记直接丢弃（flow.pause 规则） */
  discardToTitle(): void {
    this.restart();
    this.flowState = 'title';
    this.phase = 'playing';
    this.restartBannerTimer = 0;
    this.overlay = null;
  }

  get canChooseDraft(): boolean {
    return this.draftSession !== null && this.draftSession.ageSec >= DRAFT_ANTI_MISCLICK_SEC;
  }

  /** 选择第 index 张（0..2）；防误触 0.25s 内忽略 */
  confirmDraft(index: number): boolean {
    const d = this.draftSession;
    if (!d || d.ageSec < DRAFT_ANTI_MISCLICK_SEC) return false;
    if (index < 0 || index >= d.choices.length) return false;
    const picked = d.choices[index];
    this.grantBlessingInternal(picked, 1);
    this.draftsResolved.push({
      pool: d.pool, source: d.source, choices: d.choices.slice(), picked,
      roomId: this.currentRoomId, tick: this.tickCount,
    });
    this.closeDraftAndAdvance();
    return true;
  }

  /** 免费刷新 1 次：同池同过滤规则重抽（允许与上次相同），不重置防误触剩余时间 */
  rerollDraft(): boolean {
    const d = this.draftSession;
    if (!d || d.ageSec < DRAFT_ANTI_MISCLICK_SEC || d.rerollLeft <= 0) return false;
    d.choices = drawDraftChoices(this.blessings, d.pool, this.weapon.weaponType, this.rng);
    d.rerollLeft -= 1;
    return true;
  }

  /** 放弃本次祝福：+DRAFT_DECLINE_GOLD 金币、不返刷新次数、出队继续 */
  declineDraft(): boolean {
    const d = this.draftSession;
    if (!d || d.ageSec < DRAFT_ANTI_MISCLICK_SEC) return false;
    this.gold += DRAFT_DECLINE_GOLD;
    this.stats.goldCollected += DRAFT_DECLINE_GOLD;
    this.draftsDeclined += 1;
    this.closeDraftAndAdvance();
    return true;
  }

  private closeDraftAndAdvance(): void {
    this.draftSession = null;
    if (this.overlay === 'blessing_draft') this.overlay = null;
    if (this.pendingDrafts.length === 0) {
      this.draftBatchCounter = 0;
    }
    this.maybeOpenDraft();
    if (!this.draftSession && this.pendingDrafts.length === 0 && this.stairsAfterDrafts) {
      this.stairsAfterDrafts = false;
      const rt = this.rooms[this.currentRoomId];
      if (rt.bossDefeated && rt.portalState === 'hidden') {
        rt.portalState = 'appearing';
        rt.portalTimer = BOSS_FLOW.bossDeathReward.portalActivationDelaySec;
      }
    }
  }

  /** 调试入口（#10 验收）：直接按池与来源打开一次三选一（仍走正式抽池/互斥规则与防误触计时） */
  debugOpenDraft(pool: string, source: string): void {
    const choices = drawDraftChoices(this.blessings, pool, this.weapon.weaponType, this.rng);
    const idx = this.draftBatchCounter > 0 ? this.draftBatchCounter : 1;
    this.draftBatchCounter = idx + 1;
    this.draftSession = {
      pool, source, choices, rerollLeft: DRAFT_FREE_REROLLS, ageSec: 0,
      batchIndex: idx, batchTotal: idx + this.pendingDrafts.length,
    };
    this.overlay = 'blessing_draft';
  }

  /** 调试/测试入口：直接获得一张祝福（走与正式获得完全相同的互斥/即时效果结算） */
  grantBlessing(id: string, star = 1): boolean {
    return this.grantBlessingInternal(id, star);
  }

  private grantBlessingInternal(id: string, star: number): boolean {
    const res = acquireBlessing(this.blessings, id, star);
    if (!res.ok) return false;
    this.blessings = res.owned;
    this.stats.draftsTaken += 1;
    const inst = instantEffects(id, star);
    this.bonusMaxHpFlat += inst.maxHpAdd;
    const p = this.player;
    const bs = computeBlessingStats(this.blessings, p.maxHp > 0 ? p.hp / p.maxHp : 0);
    p.maxHp = TUNING.player.maxHp.value + bs.maxHpFlat + this.bonusMaxHpFlat + metaMaxHpBonus(this.metaRanks);
    if (inst.heal > 0) p.hp = Math.min(p.maxHp, round2(p.hp + inst.heal));
    this.floatingTexts.push({ x: p.x, y: p.y - 20, text: id, color: '#ffd166', life: 1.1, maxLife: 1.1 });
    return true;
  }

  private currentStats(): BlessingStats {
    const p = this.player;
    return computeBlessingStats(this.blessings, p.maxHp > 0 ? p.hp / p.maxHp : 0);
  }

  // ───────────────────────────── 敌人创建 ─────────────────────────────

  private createEnemy(t: EnemyTuning, x: number, y: number, isElite = false): EnemyEntity {
    const radius = isElite ? t.radiusPx * ELITE.radiusMult : t.radiusPx;
    const safe = this.world.clampInside(x, y, radius, radius);
    let sx = safe.x;
    let sy = safe.y;
    if (this.world.collides(sx, sy, radius, radius)) {
      outer: for (let r = 8; r <= 64; r += 8) {
        for (let a = 0; a < 16; a++) {
          const nx = sx + Math.cos((a / 16) * Math.PI * 2) * r;
          const ny = sy + Math.sin((a / 16) * Math.PI * 2) * r;
          if (!this.world.collides(nx, ny, radius, radius)) {
            sx = nx;
            sy = ny;
            break outer;
          }
        }
      }
    }
    const atk = t.attack;
    const hp = isElite ? Math.round(t.hp * ELITE.hpMult) : t.hp;
    return {
      id: this.nextEnemyId++, typeId: t.id, name: t.name, x: sx, y: sy, prevX: sx, prevY: sy, vx: 0, vy: 0,
      radiusPx: radius, halfW: radius, halfH: radius, hp, maxHp: hp, alive: true,
      speedPx: isElite ? t.speedPx * ELITE.speedMult : t.speedPx,
      state: 'chase', stateTimer: 0, windupSec: atk.windupSec, cooldownTimer: 0, cooldownSec: atk.cooldownSec,
      lockDirX: 0, lockDirY: 1, facingSign: 1, attackHitDone: false, hurtTimer: 0, animTime: 0,
      sinePhase: 0, sineOffset: 0, strafeSign: this.rng() < 0.5 ? -1 : 1, strafeTimer: 0,
      kbVx: 0, kbVy: 0, kbTimer: 0, attackKind: atk.kind,
      attackDamage: isElite ? Math.round(atk.damage * ELITE.damageMult) : atk.damage,
      projectileSpeedPx: atk.projectileSpeedPx ?? Number.NaN,
      xp: isElite ? ELITE.xp : t.xp, gold: t.gold,
      isElite, isBoss: false, summonerId: 0,
      burning: false, burnDps: 0, burnTimer: 0, burnTick: 0, slowPct: 0, slowTimer: 0,
      frostShatterUsed: false, echoCount: 0, echoTimer: 0,
      bossPhase: 1, bossOp: 'rest', bossOpIndex: 0, bossOpTimer: 0, bossInvuln: 0,
    };
  }

  private createBoss(x: number, y: number): EnemyEntity {
    const safe = this.world.clampInside(x, y, BOSS.radiusPx, BOSS.radiusPx);
    return {
      id: this.nextEnemyId++, typeId: BOSS.id, name: BOSS.name, x: safe.x, y: safe.y, prevX: safe.x, prevY: safe.y,
      vx: 0, vy: 0, radiusPx: BOSS.radiusPx, halfW: BOSS.radiusPx, halfH: BOSS.radiusPx,
      hp: BOSS.hp, maxHp: BOSS.hp, alive: true, speedPx: BOSS.speedPx, state: 'chase', stateTimer: 0, windupSec: 0,
      cooldownTimer: 0, cooldownSec: 0, lockDirX: 0, lockDirY: 1, facingSign: 1, attackHitDone: false, hurtTimer: 0,
      animTime: 0, sinePhase: 0, sineOffset: 0, strafeSign: 1, strafeTimer: 0, kbVx: 0, kbVy: 0, kbTimer: 0,
      attackKind: 'boss', attackDamage: 0, projectileSpeedPx: Number.NaN, xp: 0, gold: 0,
      isElite: false, isBoss: true, summonerId: 0,
      burning: false, burnDps: 0, burnTimer: 0, burnTick: 0, slowPct: 0, slowTimer: 0,
      frostShatterUsed: false, echoCount: 0, echoTimer: 0,
      bossPhase: 1, bossOp: 'rest', bossOpIndex: 0, bossOpTimer: 0, bossInvuln: 0,
    };
  }

  /** 测试/关卡调试辅助：在指定位置生成一只敌人（Boss ID 会生成 Boss），返回其 id */
  spawnEnemy(typeId: string, x: number, y: number): number {
    const e = typeId === BOSS.id ? this.createBoss(x, y) : this.createEnemy(getEnemyTuning(typeId), x, y);
    this.enemies.push(e);
    return e.id;
  }

  /** 测试辅助：清空敌人和弹幕（不会把 roomClear 误置为 true） */
  clearEnemies(): void {
    this.enemies = [];
    this.projectiles = [];
    this.roomClear = false;
  }

  /** 测试辅助：对指定敌人施加一次真实伤害结算（走 damageEnemy 与全部派生规则，不改变数值） */
  debugDamageEnemy(id: number, amount: number): number {
    const e = this.enemies.find((x) => x.id === id && x.alive);
    if (!e) return 0;
    return this.damageEnemy(e, amount, { source: 'debug', comboMult: 1, isCrit: false });
  }

  /** 调试辅助：直接切到某个房间（玩家落在模板 S 格；没有 S 则落房间中心） */
  enterRoom(roomId: string): void {
    this.loadRoom(roomId, null);
  }

  get portalState(): PortalState {
    return this.rooms[this.currentRoomId].portalState;
  }

  boss(): EnemyEntity | undefined {
    return this.enemies.find((e) => e.alive && e.isBoss);
  }

  get bossFightActive(): boolean {
    const rt = this.rooms[this.currentRoomId];
    return rt.bossSpawned && !rt.bossDefeated;
  }

  /** 当前手持武器配置（数值只从 tuning-v0.1.json 读） */
  get weapon(): WeaponTuning {
    return getWeaponTuning(this.weaponId);
  }

  /** 世界模拟是否应暂停（弹窗覆盖层、非 playing 主状态、非 playing 相位都暂停） */
  get worldPaused(): boolean {
    return this.flowState !== 'playing' || this.overlay !== null || this.phase !== 'playing';
  }

  /** 武器元信息（tuning 原字段），供选武器卡片展示 */
  weaponCardStats(id: string): WeaponTuning {
    return getWeaponTuning(id);
  }

  /** 按房间号读取宝箱交互状态（渲染器用） */
  chestInfo(): { x: number; y: number; opened: boolean; radiusPx: number } | null {
    const spec = templateOfRoom(this.currentRoomId).chestReward;
    if (!spec) return null;
    const [cx, cy] = tileCenter(spec.chestTile[0], spec.chestTile[1]);
    return {
      x: cx, y: cy, opened: Boolean(this.openedChests[this.currentRoomId]),
      radiusPx: reqNum(spec.openInteractionRadiusPx, 'chestReward.openInteractionRadiusPx'),
    };
  }

  /** 玩家是否处于可交互范围内（用于触控交互按钮情境显示） */
  canInteractNow(): boolean {
    const p = this.player;
    if (this.flowState !== 'playing' || !p.alive || this.phase !== 'playing') return false;
    if (roomNode(this.currentRoomId).roomType === 'boss' && this.rooms[this.currentRoomId].portalState === 'active') {
      if (Math.hypot(p.x - STAIRS.centerPx[0], p.y - STAIRS.centerPx[1]) <= STAIRS.interactionRadiusPx) return true;
    }
    const ch = this.chestInfo();
    if (ch && !ch.opened && Math.hypot(p.x - ch.x, p.y - ch.y) <= ch.radiusPx) return true;
    return false;
  }

  teleportPlayer(x: number, y: number): void {
    const p = this.player;
    const pos = this.world.clampInside(x, y, p.halfW, p.halfH);
    p.x = p.prevX = pos.x;
    p.y = p.prevY = pos.y;
    p.vx = p.vy = 0;
  }

  /** 测试辅助：把当前血量设为指定值（>=1），致死一击仍由真实敌人攻击结算 */
  setPlayerHp(hp: number): void {
    if (!this.player.alive) return;
    this.player.hp = Math.max(1, Math.min(this.player.maxHp, hp));
  }

  /** 重新开局（清全部局内状态并按当前 metaRanks 加成 maxHp/伤害/冲刺冷却）；不写入局外存档 */
  restart(weaponId?: string): void {
    if (weaponId) this.weaponId = weaponId;
    this.restartCount += 1;
    this.rng = mulberry32(1001 + this.restartCount * 7919);
    const p = this.player;
    p.vx = 0;
    p.vy = 0;
    p.facingX = 0;
    p.facingY = 1;
    this.metaDamagePct = metaDamagePctBonus(this.metaRanks);
    p.maxHp = TUNING.player.maxHp.value + metaMaxHpBonus(this.metaRanks);
    p.hp = p.maxHp;
    p.alive = true;
    p.attackWindupTimer = 0;
    p.attackTimer = 0;
    p.attackAnimDuration = PATTERN_PARAMS.meleeSlashEffectSec;
    p.attackSlashTimer = 0;
    p.attackCooldown = 0;
    p.attackPhase = 'idle';
    p.comboIndex = 0;
    p.lastComboMult = reqNum(this.weapon.comboMults ? this.weapon.comboMults[0] : DEFAULT_MELEE_MULTS[0], `weapons.${this.weaponId}.comboMults[0]`);
    p.timeSinceLastAttack = 99;
    p.dashTimer = 0;
    p.dashCooldown = 0;
    p.hurtInvulnTimer = TUNING.player.hurtInvulnSec.value;
    p.dashInvulnTimer = 0;
    p.invulnTimer = p.hurtInvulnTimer;
    p.walkCycle = 0;
    this.phase = 'playing';
    this.flowState = 'playing';
    this.roomClear = true;
    this.runTime = 0;
    this.playTicks = 0;
    this.level = 1;
    this.xp = 0;
    this.gold = 0;
    this.particles = [];
    this.slashes = [];
    this.afterimages = [];
    this.floatingTexts = [];
    this.projectiles = [];
    this.pickups = [];
    this.recentDamageEvents = [];
    this.recentPlayerHitEvents = [];
    this.screenShake = 0;
    this.hurtFlash = 0;
    this.restartBannerTimer = 1.6;
    this.stats = freshStats();
    this.rooms = freshRoomStates();
    this.blessings = [];
    this.pendingDrafts = [];
    this.draftsResolved = [];
    this.draftSession = null;
    this.overlay = null;
    this.openedChests = {};
    this.draftsDeclined = 0;
    this.draftBatchCounter = 0;
    this.dyingWallTimer = 0;
    this.lastSettlement = null;
    this.settlementCommitted = false;
    this.stairsAfterDrafts = false;
    this.bonusMaxHpFlat = 0;
    this.vampKills = 0;
    this.pendingBlasts = [];
    this.dashHitIds.clear();
    this.explosionDepth = 0;
    this.loadRoom('R0', null);
    this.burst(p.x, p.y, '#6cf2c2', 14, 70);
  }

  update(dt: number, input: InputFrame): void {
    this.tickCount += 1;
    if (this.flowState !== 'playing' || this.overlay !== null) return;

    this.screenShake = Math.max(0, this.screenShake - dt * 26);
    this.hurtFlash = Math.max(0, this.hurtFlash - dt * 3.5);
    this.restartBannerTimer = Math.max(0, this.restartBannerTimer - dt);
    this.updateEffects(dt);

    if (this.phase === 'dead') {
      this.updateProjectiles(dt, false);
      return;
    }
    if (this.phase === 'victory') return;

    this.playTicks += 1;
    this.runTime = this.playTicks * dt;

    this.updatePlayer(dt, input);
    if (this.phase !== 'playing') return;
    this.checkRoomTransition();
    this.updateRoomFlow(dt, input);
    if (this.phase !== 'playing') return;
    this.updateBlasts(dt);
    this.updateEnemies(dt);
    this.updateProjectiles(dt, true);
    this.updatePickups(dt);
    this.maybeOpenDraft();
  }

  private updatePlayer(dt: number, input: InputFrame): void {
    const cfg = TUNING.player;
    const p = this.player;
    const bs = this.currentStats();
    p.prevX = p.x;
    p.prevY = p.y;
    p.attackWindupTimer = Math.max(0, p.attackWindupTimer - dt);
    p.attackTimer = Math.max(0, p.attackTimer - dt);
    p.attackSlashTimer = Math.max(0, p.attackSlashTimer - dt);
    p.attackCooldown = Math.max(0, p.attackCooldown - dt);
    p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    p.hurtInvulnTimer = Math.max(0, p.hurtInvulnTimer - dt);
    p.dashInvulnTimer = Math.max(0, p.dashInvulnTimer - dt);
    p.invulnTimer = Math.max(p.hurtInvulnTimer, p.dashInvulnTimer);
    p.timeSinceLastAttack += dt;
    if (p.timeSinceLastAttack > PATTERN_PARAMS.meleeComboResetSec) p.comboIndex = 0;
    p.attackPhase = p.attackCooldown > 0 ? 'recovery' : 'idle';

    const moveLen = Math.hypot(input.moveX, input.moveY);
    const dirX = moveLen > 0.001 ? input.moveX / Math.max(1, moveLen) : 0;
    const dirY = moveLen > 0.001 ? input.moveY / Math.max(1, moveLen) : 0;
    if (input.aimX !== undefined && input.aimY !== undefined && Math.hypot(input.aimX, input.aimY) > 0.1) {
      const al = Math.hypot(input.aimX, input.aimY);
      p.facingX = input.aimX / al;
      p.facingY = input.aimY / al;
    } else if (moveLen > 0.1) {
      p.facingX = input.moveX / moveLen;
      p.facingY = input.moveY / moveLen;
    }

    // 闪避：冷却受 c_dash_cd 的 dashCdReductionPct 与祭坛 dash 加成影响（合计减冷封顶 meta cap）
    if (input.dashPressed && p.dashCooldown <= 0 && p.dashTimer <= 0) {
      p.dashTimer = cfg.dashDurationSec.value;
      const totalDashRed = Math.min(DASH_CD_GROUP_CAP, bs.dashCdReductionPct + metaDashCdReduction(this.metaRanks));
      p.dashCooldown = cfg.dashCooldownSec.value * (1 - totalDashRed);
      p.dashDirX = moveLen > 0.1 ? input.moveX / moveLen : p.facingX;
      p.dashDirY = moveLen > 0.1 ? input.moveY / moveLen : p.facingY;
      const dLen = Math.hypot(p.dashDirX, p.dashDirY) || 1;
      p.dashDirX /= dLen;
      p.dashDirY /= dLen;
      p.dashInvulnTimer = Math.max(p.dashInvulnTimer, cfg.dashInvulnSec.value);
      p.invulnTimer = Math.max(p.invulnTimer, p.dashInvulnTimer);
      p.afterimageTimer = 0;
      this.dashHitIds.clear();
      this.stats.dashCount += 1;
      this.burst(p.x, p.y + 4, '#9fd8ff', 8, 55);
    }

    // 近战/远程：按下瞬间立即出判定（前摇 0），后摇/间隔 = intervalSec / min(2, 1+attackSpeedPct)
    if ((input.attackPressed || input.attackHeld) && p.attackCooldown <= 0) {
      if (this.weapon.weaponType === 'ranged') this.startRangedAttack();
      else this.startMeleeSwing();
    }

    const wasDashing = p.dashTimer > 0;
    if (p.dashTimer > 0) {
      p.dashTimer = Math.max(0, p.dashTimer - dt);
      p.vx = p.dashDirX * cfg.dashSpeedPx.value;
      p.vy = p.dashDirY * cfg.dashSpeedPx.value;
      p.afterimageTimer -= dt;
      if (p.afterimageTimer <= 0) {
        p.afterimageTimer = 0.028;
        this.afterimages.push({ x: p.x, y: p.y, life: 0.2, maxLife: 0.2 });
      }
    } else {
      const speed = cfg.moveSpeedPx.value * (1 + bs.moveSpeedPct);
      const targetVx = dirX * speed;
      const targetVy = dirY * speed;
      const blend = 1 - Math.exp(-(moveLen > 0.05 ? 32 : 28) * dt);
      p.vx += (targetVx - p.vx) * blend;
      p.vy += (targetVy - p.vy) * blend;
      if (moveLen > 0.1) p.walkCycle += dt;
    }

    this.world.moveBody(p, p.vx * dt, p.vy * dt);

    // r_dash_slash：冲刺有效帧内沿路径对每目标每次冲刺只结算一次
    if (p.dashTimer > 0) this.applyDashSlash(bs);
    // r_dash_blast：冲刺结束 → 延时爆炸
    if (wasDashing && p.dashTimer <= 0) this.scheduleDashBlast(bs);
  }

  private startMeleeSwing(): void {
    const p = this.player;
    const w = this.weapon;
    const bs = this.currentStats();
    const mults = w.comboMults;
    if (!mults || mults.length === 0) throw new Error('tuning-v0.1.json 缺少必需数值字段: weapons.longsword.comboMults');
    if (p.timeSinceLastAttack > PATTERN_PARAMS.meleeComboResetSec) p.comboIndex = 0;
    const comboMult = mults[p.comboIndex % mults.length];
    p.lastComboMult = comboMult;
    p.comboIndex = (p.comboIndex + 1) % mults.length;
    p.timeSinceLastAttack = 0;
    p.attackWindupTimer = PATTERN_PARAMS.meleeWindupSec;
    p.attackAnimDuration = PATTERN_PARAMS.meleeSlashEffectSec;
    // 攻击间隔 = baseInterval / min(ATTACK_SPEED_MULT_CAP, 1 + attackSpeedPctTotal)（上限读 tuning formulas.attackInterval）
    p.attackCooldown = w.intervalSec.value / Math.min(ATTACK_SPEED_MULT_CAP, 1 + bs.attackSpeedPct);
    p.attackPhase = p.attackWindupTimer > 0 ? 'windup' : 'recovery';
    p.attackTimer = PATTERN_PARAMS.meleeSlashEffectSec;
    p.attackSlashTimer = PATTERN_PARAMS.meleeSlashEffectSec;
    this.stats.attackCount += 1;
    this.slashes.push({
      x: p.x, y: p.y, angle: Math.atan2(p.facingY, p.facingX),
      life: PATTERN_PARAMS.meleeSlashEffectSec, maxLife: PATTERN_PARAMS.meleeSlashEffectSec,
      arcDeg: reqNum(w.arcDeg, `weapons.${this.weaponId}.arcDeg`),
      rangePx: reqNum(w.rangePx, `weapons.${this.weaponId}.rangePx`),
    });
    this.performMeleeHit(comboMult);
    if (bs.swordWaveStar > 0) this.spawnSwordWave(bs);
  }

  /** 远程初始武器射击（shortbow / staff）：速度、射程、穿透/溅射全部读 tuning 武器字段 */
  private startRangedAttack(): void {
    const p = this.player;
    const w = this.weapon;
    const bs = this.currentStats();
    const speed = reqNum(w.projectileSpeedPx, `weapons.${w.id}.projectileSpeedPx`);
    const maxRange = reqNum(w.maxRangePx, `weapons.${w.id}.maxRangePx`);
    const pierceBase = typeof w.pierceBase === 'number' ? w.pierceBase : 0;
    p.attackWindupTimer = PATTERN_PARAMS.meleeWindupSec;
    p.attackAnimDuration = PATTERN_PARAMS.meleeSlashEffectSec;
    p.attackCooldown = w.intervalSec.value / Math.min(ATTACK_SPEED_MULT_CAP, 1 + bs.attackSpeedPct);
    p.attackPhase = p.attackWindupTimer > 0 ? 'windup' : 'recovery';
    p.attackTimer = PATTERN_PARAMS.meleeSlashEffectSec;
    p.timeSinceLastAttack = 0;
    this.stats.attackCount += 1;

    // r_multishot 扇形多发参数全部从 content-f1.json effects 读取（含每星额外弹数 extraProjPerStar）
    const fanSpec = (() => {
      const def = BLESSING_BY_ID.r_multishot;
      const eff = (def?.effects as Array<Record<string, unknown>> | undefined)?.find((e) => e.op === 'multishotFan');
      if (!eff) throw new Error('content-f1.json 缺少 r_multishot.multishotFan');
      return eff;
    })();
    const extraPerStar = reqNum(fanSpec.extraProjPerStar as number | undefined, 'r_multishot.extraProjPerStar');
    const extraCount = bs.multishotStar > 0 ? bs.multishotStar * extraPerStar : 0;
    let shotDamageMult = 1;
    const hardCapFromSpec = { eff: fanSpec, maxCap: reqNum(fanSpec.maxProjectilesHardCap as number | undefined, 'r_multishot.maxProjectilesHardCap') };
    const baseAngle = Math.atan2(p.facingY, p.facingX);
    const angles: number[] = [baseAngle];
    if (extraCount > 0) {
      const eff = hardCapFromSpec.eff;
      const spreadDeg = reqNum(eff.spreadDegPerExtraProj as number | undefined, 'r_multishot.spreadDegPerExtraProj');
      const lossPerExtra = reqNum(eff.situationalMultLossPerExtraProj as number | undefined, 'r_multishot.situationalMultLossPerExtraProj');
      const n = Math.min(hardCapFromSpec.maxCap, 1 + extraCount);
      // 在总扇形 spreadDeg*(n-1) 内对称均布；单发 situationalMult = 1 - (n-1)*lossPerExtra（1 星 0.88、2 星 0.76）
      angles.length = 0;
      for (let i = 0; i < n; i++) {
        angles.push(baseAngle + (i - (n - 1) / 2) * (spreadDeg * Math.PI) / 180);
      }
      shotDamageMult = 1 - (n - 1) * lossPerExtra;
    }
    for (const a of angles) {
      const vx = Math.cos(a) * speed;
      const vy = Math.sin(a) * speed;
      this.projectiles.push({
        id: this.nextEntityId++,
        ownerType: w.id === 'staff' ? 'weapon_staff' : 'weapon_shortbow',
        x: p.x + Math.cos(a) * (p.halfW + 3),
        y: p.y + Math.sin(a) * (p.halfH + 3),
        prevX: p.x, prevY: p.y,
        vx, vy, speedPx: speed,
        damage: round4(w.damage.value * shotDamageMult),
        radiusPx: PATTERN_PARAMS.projectileRadiusPx,
        life: 0, maxLife: maxRange / speed,
        hostile: false,
        pierceLeft: pierceBase + bs.projectilePierceAdd,
        hitIds: [], isCrit: false,
      });
    }
  }

  private performMeleeHit(comboMult: number): void {
    const p = this.player;
    const w = this.weapon;
    const bs = this.currentStats();
    const range = reqNum(w.rangePx, 'weapons.longsword.rangePx');
    const halfAngleRad = (reqNum(w.arcDeg, 'weapons.longsword.arcDeg') / 2) * (Math.PI / 180);
    const minDot = Math.cos(halfAngleRad);
    const knockbackPx = reqNum(w.knockbackPx, 'weapons.longsword.knockbackPx');
    const critChance = TUNING.player.critChance.value + bs.critChanceAdd;
    const critMult = TUNING.player.critMult.value + bs.critMultAdd;
    let hitAny = false;

    for (const e of this.enemies) {
      if (!e.alive) continue;
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > range + e.radiusPx) continue;
      const dot = dist > 0.001 ? (dx / dist) * p.facingX + (dy / dist) * p.facingY : 1;
      if (dist > p.halfW + e.radiusPx && dot < minDot) continue;

      const isCrit = this.rng() < critChance;
      const baseDmg = w.damage.value * comboMult * (1 + bs.damagePct + this.metaDamagePct);
      const finalDmg = round4(baseDmg * (isCrit ? critMult : 1));
      const nx = dist > 0.001 ? dx / dist : p.facingX;
      const ny = dist > 0.001 ? dy / dist : p.facingY;
      e.hurtTimer = 0.18;
      if (!e.isBoss) {
        e.kbVx = nx * knockbackPx;
        e.kbVy = ny * knockbackPx;
        e.kbTimer = PATTERN_PARAMS.knockbackDurationSec;
      }
      this.stats.hitsLanded += 1;
      hitAny = true;

      this.floatingTexts.push({
        x: e.x, y: e.y - 10, text: `${Math.round(finalDmg)}${isCrit ? '!' : ''}`,
        color: isCrit ? '#ffd166' : '#ffffff', life: 0.55, maxLife: 0.55,
      });
      this.damageEnemy(e, finalDmg, { source: 'melee', comboMult, isCrit });

      if (e.alive) {
        this.applyWeaponOnHit(e, bs, comboMult);
        this.burst(e.x, e.y, '#fff4b8', 8, 70);
      }
    }

    if (hitAny) this.screenShake = Math.max(this.screenShake, 2.5);
  }

  /** 近战命中时结算：灼烧、减速、连击追加（r_echo_strike） */
  private applyWeaponOnHit(e: EnemyEntity, bs: BlessingStats, comboMult: number): void {
    // 灼烧：同名只刷新持续时间（stackMode refreshDurationOnly）
    if (bs.burnStar > 0 || bs.pyroCore) {
      const baseBurn = bs.burnStar > 0
        ? effNum(EFF.burn.dpsPerStar, 'c_burn.dpsPerStar') * bs.burnStar
        : effNum(EFF.pyroMod.baseBurnFallbackDps, 'r_pyro_core.baseBurnFallbackDps');
      e.burnDps = bs.pyroCore ? baseBurn * effNum(EFF.pyroMod.burnDpsMultiplier, 'r_pyro_core.burnDpsMultiplier') : baseBurn;
      e.burnTimer = effNum(EFF.burn.durationSec, 'c_burn.durationSec');
      e.burnTick = 0;
      e.burning = true;
    }
    // 减速：slowPct = min(cap, 0.12 * frostStar * (cryoCore ? 1.5 : 1))，刷新不叠乘
    if (bs.frostStar > 0) {
      const cap = bs.cryoCore
        ? effNum(EFF.cryoMod.maxSlowPctCap, 'r_cryo_core.maxSlowPctCap')
        : effNum(EFF.frost.maxSlowPctCap, 'c_frost.maxSlowPctCap');
      const mult = bs.cryoCore ? effNum(EFF.cryoMod.slowMultiplier, 'r_cryo_core.slowMultiplier') : 1;
      const slowPct = Math.min(cap, effNum(EFF.frost.slowPctPerStar, 'c_frost.slowPctPerStar') * bs.frostStar * mult);
      if (slowPct > 0) {
        e.slowPct = slowPct;
        e.slowTimer = effNum(EFF.frost.durationSec, 'c_frost.durationSec');
      }
    }
    // r_echo_strike：同一目标连续第 minHitIndex 次起追加伤害（不暴击）
    if (bs.echoStar > 0) {
      if (e.echoTimer > 0) e.echoCount += 1;
      else e.echoCount = 1;
      e.echoTimer = effNum(EFF.echo.resetTimeoutSec, 'r_echo_strike.resetTimeoutSec');
      if (e.echoCount >= effNum(EFF.echo.minHitIndex, 'r_echo_strike.minHitIndex')) {
        const arr = effNumArr(EFF.echo.bonusRatioByStar, 'r_echo_strike.bonusRatioByStar');
        const ratio = starPick(arr, bs.echoStar, 'r_echo_strike.bonusRatioByStar');
        const bonus = round4(this.weapon.damage.value * comboMult * (1 + bs.damagePct + this.metaDamagePct) * ratio);
        this.stats.echoDamage += bonus;
        this.floatingTexts.push({ x: e.x, y: e.y - 16, text: 'ECHO', color: '#9fd8ff', life: 0.5, maxLife: 0.5 });
        this.damageEnemy(e, bonus, { source: 'echo_strike', comboMult, isCrit: false });
      }
    }
  }

  private spawnSwordWave(bs: BlessingStats): void {
    const p = this.player;
    const arr = effNumArr(EFF.swordWave.damageRatioByStar, 'r_sword_wave.damageRatioByStar');
    const ratio = starPick(arr, bs.swordWaveStar, 'r_sword_wave.damageRatioByStar');
    const dmg = round4(this.weapon.damage.value * ratio * (1 + bs.damagePct + this.metaDamagePct));
    const speed = PATTERN_PARAMS.swordWaveSpeedPx;
    const range = effNum(EFF.swordWave.rangePx, 'r_sword_wave.rangePx');
    const width = effNum(EFF.swordWave.widthPx, 'r_sword_wave.widthPx');
    const pierce = effNum(EFF.swordWave.pierce, 'r_sword_wave.pierce') + bs.projectilePierceAdd;
    const len = Math.hypot(p.facingX, p.facingY) || 1;
    const dirX = p.facingX / len;
    const dirY = p.facingY / len;
    this.projectiles.push({
      id: this.nextEntityId++, ownerType: 'sword_wave', x: p.x, y: p.y, prevX: p.x, prevY: p.y,
      vx: dirX * speed, vy: dirY * speed, speedPx: speed, damage: dmg, radiusPx: width / 2,
      life: 0, maxLife: range / speed, hostile: false, pierceLeft: pierce, hitIds: [], isCrit: false,
    });
  }

  private applyDashSlash(bs: BlessingStats): void {
    if (bs.dashSlashStar <= 0) return;
    const p = this.player;
    const arr = effNumArr(EFF.dashSlash.baseDamageByStar, 'r_dash_slash.baseDamageByStar');
    const base = starPick(arr, bs.dashSlashStar, 'r_dash_slash.baseDamageByStar');
    const scale = EFF.dashSlash.scaleWithDamagePct === true ? 1 + bs.damagePct + this.metaDamagePct : 1;
    const dmg = round4(base * scale);
    for (const e of this.enemies) {
      if (!e.alive || this.dashHitIds.has(e.id)) continue;
      if (Math.hypot(e.x - p.x, e.y - p.y) <= p.halfW + e.radiusPx + 2) {
        this.dashHitIds.add(e.id);
        this.stats.dashSlashDamage += dmg;
        this.damageEnemy(e, dmg, { source: 'dash_slash', comboMult: 1, isCrit: false });
      }
    }
  }

  private scheduleDashBlast(bs: BlessingStats): void {
    if (bs.dashBlastStar <= 0) return;
    const p = this.player;
    const arr = effNumArr(EFF.dashBlast.baseDamageByStar, 'r_dash_blast.baseDamageByStar');
    const base = starPick(arr, bs.dashBlastStar, 'r_dash_blast.baseDamageByStar');
    const scale = EFF.dashBlast.scaleWithDamagePct === true ? 1 + bs.damagePct + this.metaDamagePct : 1;
    this.pendingBlasts.push({
      x: p.x, y: p.y, timer: effNum(EFF.dashBlast.delaySec, 'r_dash_blast.delaySec'),
      radiusPx: effNum(EFF.dashBlast.radiusPx, 'r_dash_blast.radiusPx'),
      damage: round4(base * scale), canCrit: EFF.dashBlast.canCrit === true,
    });
  }

  private updateBlasts(dt: number): void {
    for (let i = this.pendingBlasts.length - 1; i >= 0; i--) {
      const b = this.pendingBlasts[i];
      b.timer -= dt;
      if (b.timer > 0) continue;
      this.pendingBlasts.splice(i, 1);
      this.detonateBlast(b);
    }
  }

  private detonateBlast(b: PendingBlast): void {
    const bs = this.currentStats();
    const critChance = TUNING.player.critChance.value + bs.critChanceAdd;
    const critMult = TUNING.player.critMult.value + bs.critMultAdd;
    this.burst(b.x, b.y, '#ff9f43', 22, 100);
    this.screenShake = Math.max(this.screenShake, 3.5);
    for (const e of this.enemies.slice()) {
      if (!e.alive) continue;
      if (Math.hypot(e.x - b.x, e.y - b.y) > b.radiusPx + e.radiusPx) continue;
      const isCrit = b.canCrit && this.rng() < critChance;
      const dmg = round4(b.damage * (isCrit ? critMult : 1));
      this.stats.dashBlastDamage += dmg;
      this.damageEnemy(e, dmg, { source: 'dash_blast', comboMult: 1, isCrit });
    }
  }

  /** 统一伤害入口：记录事件、扣血、击杀；Boss 无敌帧期间无效 */
  private damageEnemy(e: EnemyEntity, amount: number, opts: { source: string; comboMult?: number; isCrit?: boolean }): number {
    if (!e.alive) return 0;
    if (e.isBoss && e.bossInvuln > 0) return 0;
    const dmg = round4(Math.max(0, amount));
    if (dmg <= 0) return 0;
    e.hp = round4(e.hp - dmg);
    if (e.hurtTimer < 0.12) e.hurtTimer = 0.12;
    this.recentDamageEvents.push({
      targetId: e.id, targetType: e.typeId, amount: dmg, comboMult: opts.comboMult ?? 1,
      isCrit: opts.isCrit ?? false, source: opts.source,
    });
    if (this.recentDamageEvents.length > 64) this.recentDamageEvents.shift();
    if (opts.source === 'burn') this.stats.burnDamage += dmg;
    if (e.hp <= 0) {
      this.killEnemy(e);
      return dmg;
    }
    this.afterEnemyDamaged(e);
    return dmg;
  }

  /** 受伤后的派生结算：Boss 阶段切换、r_cryo_core 碎裂 */
  private afterEnemyDamaged(e: EnemyEntity): void {
    if (!e.alive) return;
    if (e.isBoss) {
      const trig = BOSS.phaseTransition.trigger;
      if (e.bossPhase === 1 && e.hp / e.maxHp <= trig.value) {
        e.bossPhase = 2;
        e.bossInvuln = BOSS.phaseTransition.invulnSec;
        e.speedPx = BOSS.phaseTransition.speedPxAfter;
        e.bossOp = 'rest';
        e.bossOpTimer = 0;
        e.bossOpIndex = 0;
        e.attackHitDone = false;
        if (BOSS.phaseTransition.clearEnemyProjectiles) {
          this.projectiles = this.projectiles.filter((pr) => !pr.hostile);
        }
        this.burst(e.x, e.y, '#c084fc', 26, 120);
        this.floatingTexts.push({ x: e.x, y: e.y - 24, text: 'PHASE 2', color: '#c084fc', life: 1.0, maxLife: 1.0 });
      }
      return;
    }
    const bs = this.currentStats();
    if (
      bs.cryoCore && !e.frostShatterUsed && e.slowTimer > 0 &&
      e.hp / e.maxHp < effNum(EFF.cryoShatter.hpPctThreshold, 'r_cryo_core.hpPctThreshold')
    ) {
      e.frostShatterUsed = true;
      const dmg = effNum(EFF.cryoShatter.baseDamage, 'r_cryo_core.baseDamage');
      this.stats.shatterDamage += dmg;
      this.floatingTexts.push({ x: e.x, y: e.y - 16, text: 'SHATTER', color: '#6fe3f0', life: 0.6, maxLife: 0.6 });
      this.damageEnemy(e, dmg, { source: 'shatter', comboMult: 1, isCrit: false });
    }
  }

  private killEnemy(e: EnemyEntity): void {
    if (!e.alive) return;
    const wasBurning = e.burning;
    e.alive = false;
    e.hp = 0;
    e.burning = false;
    this.stats.kills += 1;
    if (e.isElite) this.stats.elitesKilled += 1;

    if (e.isBoss) {
      this.onBossDeath(e);
      return;
    }

    const bs = this.currentStats();
    this.burst(e.x, e.y, e.isElite ? '#ffd166' : '#c084fc', e.isElite ? 28 : 18, 100);
    this.floatingTexts.push({ x: e.x, y: e.y - 16, text: 'KO', color: '#ffd166', life: 0.7, maxLife: 0.7 });

    // 经验珠：面值 = tuning 敌人 xp（精英固定 eliteVariant.xp）
    this.pickups.push({
      id: this.nextEntityId++, kind: 'xp_gem', x: e.x, y: e.y,
      vx: (this.rng() - 0.5) * 30, vy: (this.rng() - 0.5) * 30, value: e.xp, magnetized: false, roomMagnet: true,
    });
    // 金币：面值 = tuning 敌人 gold；普通怪掉金币时按 c_magnet 概率多掉 extraGold
    let goldValue = e.gold;
    if (!e.isElite && bs.extraGoldChance > 0 && this.rng() < bs.extraGoldChance) {
      goldValue += bs.extraGold;
    }
    this.pickups.push({
      id: this.nextEntityId++, kind: 'coin', x: e.x + 3, y: e.y - 2,
      vx: (this.rng() - 0.5) * 30, vy: (this.rng() - 0.5) * 30, value: goldValue, magnetized: false, roomMagnet: true,
    });
    // 血珠：tuning lootAndShop.bloodOrbDropFromMobChance 概率，回 bloodOrbHealHp
    if (this.rng() < TUNING.lootAndShop.bloodOrbDropFromMobChance) {
      this.pickups.push({
        id: this.nextEntityId++, kind: 'blood_orb', x: e.x - 3, y: e.y + 2,
        vx: 0, vy: 0, value: TUNING.lootAndShop.bloodOrbHealHp, magnetized: false, roomMagnet: true,
      });
    }

    // c_vamp：每 killsPerTrigger 次击杀回复 healPerStar*star 点生命（整局累计）
    if (bs.vampStar > 0) {
      const per = effNum(EFF.vamp.killsPerTrigger, 'c_vamp.killsPerTrigger');
      this.vampKills += 1;
      if (this.vampKills >= per) {
        this.vampKills -= per;
        const healAmount = effNum(EFF.vamp.healPerStar, 'c_vamp.healPerStar') * bs.vampStar;
        const healed = Math.min(this.player.maxHp - this.player.hp, healAmount);
        if (healed > 0) {
          this.player.hp = round2(this.player.hp + healed);
          this.stats.vampHeal += healed;
          this.floatingTexts.push({ x: this.player.x, y: this.player.y - 14, text: `+${Math.round(healed)}`, color: '#58d68d', life: 0.6, maxLife: 0.6 });
        }
      }
    }

    // r_pyro_core：击杀燃烧中的敌人 → 以尸体为中心的连锁爆炸（maxChainDepth 层）
    if (bs.pyroCore && wasBurning) {
      const maxDepth = effNum(EFF.pyroExplode.maxChainDepth, 'r_pyro_core.maxChainDepth');
      if (this.explosionDepth < maxDepth) this.flameExplosion(e.x, e.y, this.explosionDepth + 1);
    }
  }

  private flameExplosion(x: number, y: number, depth: number): void {
    const radius = effNum(EFF.pyroExplode.radiusPx, 'r_pyro_core.radiusPx');
    const dmg = effNum(EFF.pyroExplode.baseDamage, 'r_pyro_core.baseDamage');
    this.burst(x, y, '#ff9f43', 18, 95);
    this.screenShake = Math.max(this.screenShake, 3);
    const prevDepth = this.explosionDepth;
    this.explosionDepth = depth;
    for (const t of this.enemies.slice()) {
      if (!t.alive) continue;
      if (Math.hypot(t.x - x, t.y - y) > radius + t.radiusPx) continue;
      this.stats.explosionDamage += dmg;
      this.damageEnemy(t, dmg, { source: 'pyro_explosion', comboMult: 1, isCrit: false });
    }
    this.explosionDepth = prevDepth;
  }

  /** Boss 死亡：开门、+金币、回血、rare 三选一、楼梯 appearing → 1.0s 后 active */
  private onBossDeath(e: EnemyEntity): void {
    const rt = this.rooms[this.currentRoomId];
    const reward = BOSS_FLOW.bossDeathReward;
    rt.cleared = true;
    rt.phase = 'cleared';
    rt.locked = false;
    rt.bossDefeated = true;
    this.roomClear = true;
    this.stats.bossKills += 1;
    this.openDoors();
    this.projectiles = this.projectiles.filter((p) => !p.hostile);
    this.gold += reward.gold;
    this.stats.goldCollected += reward.gold;
    const p = this.player;
    const healed = Math.min(p.maxHp - p.hp, reward.healHp);
    if (healed > 0) {
      p.hp = round2(p.hp + healed);
      this.floatingTexts.push({ x: p.x, y: p.y - 14, text: `+${Math.round(healed)}`, color: '#58d68d', life: 0.8, maxLife: 0.8 });
    }
    for (let i = 0; i < reward.drafts; i++) this.queueDraft(reward.draftPool, 'boss_kill');
    this.maybeOpenDraft();
    if (reward.activatePortal) {
      // flow：Boss 死亡发奖励（含稀有池三选一），三选一队列清空后楼梯才 appearing
      if (this.pendingDrafts.length > 0 || this.draftSession) {
        this.stairsAfterDrafts = true;
      } else {
        rt.portalState = 'appearing';
        rt.portalTimer = reward.portalActivationDelaySec;
      }
    }
    this.burst(e.x, e.y, '#ffd166', 40, 150);
    this.screenShake = Math.max(this.screenShake, 6);
    this.floatingTexts.push({ x: e.x, y: e.y - 20, text: 'BOSS DOWN', color: '#ffd166', life: 1.6, maxLife: 1.6 });
  }

  // ───────────────────────────── 敌人更新 ─────────────────────────────

  private updateEnemies(dt: number): void {
    const p = this.player;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      e.prevX = e.x;
      e.prevY = e.y;
      e.animTime += dt;
      e.hurtTimer = Math.max(0, e.hurtTimer - dt);
      e.cooldownTimer = Math.max(0, e.cooldownTimer - dt);
      if (e.echoTimer > 0) e.echoTimer = Math.max(0, e.echoTimer - dt);
      if (e.slowTimer > 0) e.slowTimer = Math.max(0, e.slowTimer - dt);

      // 灼烧：每秒 1 tick，伤害 = burnDps；只刷新持续时间不叠层
      if (e.burning) {
        if (e.burnTimer > 0) {
          e.burnTick += dt;
          e.burnTimer = Math.max(0, e.burnTimer - dt);
          while (e.burnTick >= 1 && e.alive) {
            e.burnTick -= 1;
            this.damageEnemy(e, e.burnDps, { source: 'burn' });
          }
          if (e.burnTimer <= 0 && e.alive) {
            e.burning = false;
            e.burnTick = 0;
          }
        } else {
          e.burning = false;
          e.burnTick = 0;
        }
        if (!e.alive) continue;
      }

      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const dist = Math.hypot(dx, dy);
      const nx = dist > 0.001 ? dx / dist : 0;
      const ny = dist > 0.001 ? dy / dist : 1;
      if (Math.abs(nx) > 0.05) e.facingSign = nx >= 0 ? 1 : -1;

      let moveX = 0;
      let moveY = 0;

      if (e.isBoss) {
        const mv = this.updateBoss(e, dt, nx, ny);
        moveX = mv.moveX;
        moveY = mv.moveY;
      } else if (e.typeId === 'slime') {
        const atk = getEnemyTuning('slime').attack;
        if (e.state === 'chase') {
          moveX = nx * e.speedPx;
          moveY = ny * e.speedPx;
          if (p.alive && e.cooldownTimer <= 0 && dist < PATTERN_PARAMS.slimeLungeTriggerPx && this.world.hasLineOfSight(e.x, e.y, p.x, p.y)) {
            e.state = 'windup';
            e.stateTimer = atk.windupSec;
            e.lockDirX = nx;
            e.lockDirY = ny;
            e.vx = e.vy = 0;
          }
        } else if (e.state === 'windup') {
          e.stateTimer -= dt;
          e.vx = e.vy = 0;
          if (e.stateTimer <= 0) {
            e.state = 'lunge';
            e.stateTimer = reqNum(atk.lungeDurationSec, 'enemies.slime.attack.lungeDurationSec');
            e.attackHitDone = false;
          }
        } else if (e.state === 'lunge') {
          moveX = e.lockDirX * reqNum(atk.lungeSpeedPx, 'enemies.slime.attack.lungeSpeedPx');
          moveY = e.lockDirY * reqNum(atk.lungeSpeedPx, 'enemies.slime.attack.lungeSpeedPx');
          e.stateTimer -= dt;
        }
      } else if (e.typeId === 'bat') {
        const atk = getEnemyTuning('bat').attack;
        if (e.state === 'chase') {
          e.sinePhase += dt;
          const targetSine = Math.sin(e.sinePhase * Math.PI * 2 * PATTERN_PARAMS.batSineFreqHz) * PATTERN_PARAMS.batSineAmplitudePx;
          const dSine = targetSine - e.sineOffset;
          e.sineOffset = targetSine;
          moveX = nx * e.speedPx + -ny * (dSine / dt);
          moveY = ny * e.speedPx + nx * (dSine / dt);
          if (p.alive && e.cooldownTimer <= 0 && dist <= reqNum(atk.activeRangePx, 'enemies.bat.attack.activeRangePx')) {
            e.state = 'windup';
            e.stateTimer = atk.windupSec;
            e.lockDirX = nx;
            e.lockDirY = ny;
          }
        } else if (e.state === 'windup') {
          e.stateTimer -= dt;
          if (e.stateTimer <= 0) {
            e.state = 'bite';
            e.stateTimer = reqNum(atk.activeDurationSec, 'enemies.bat.attack.activeDurationSec');
            e.attackHitDone = false;
          }
        } else if (e.state === 'bite') {
          moveX = e.lockDirX * e.speedPx;
          moveY = e.lockDirY * e.speedPx;
          e.stateTimer -= dt;
          if (!e.attackHitDone && p.alive && Math.hypot(p.x - e.x, p.y - e.y) <= reqNum(atk.activeRangePx, 'enemies.bat.attack.activeRangePx')) {
            if (this.damagePlayer(atk.damage, e.x, e.y, e.typeId, 'bite')) e.attackHitDone = true;
          }
          if (e.stateTimer <= 0) {
            e.state = 'chase';
            e.cooldownTimer = atk.cooldownSec;
          }
        }
      } else if (e.typeId === 'skeleton_archer') {
        const t = getEnemyTuning('skeleton_archer');
        const atk = t.attack;
        const minPref = reqNum(t.preferredDistPx?.[0], 'enemies.skeleton_archer.preferredDistPx[0]');
        const maxPref = reqNum(t.preferredDistPx?.[1], 'enemies.skeleton_archer.preferredDistPx[1]');
        if (e.state === 'chase') {
          let dirX = 0;
          let dirY = 0;
          if (dist < minPref) {
            dirX = -nx;
            dirY = -ny;
          } else if (dist > maxPref) {
            dirX = nx;
            dirY = ny;
          } else {
            e.strafeTimer += dt;
            dirX = -ny * e.strafeSign;
            dirY = nx * e.strafeSign;
            if (e.strafeTimer >= atk.cooldownSec) {
              e.strafeTimer = 0;
              e.strafeSign = -e.strafeSign;
            }
          }
          moveX = dirX * e.speedPx;
          moveY = dirY * e.speedPx;

          if (p.alive && e.cooldownTimer <= 0 && dist >= minPref && dist <= maxPref && this.world.hasLineOfSight(e.x, e.y, p.x, p.y)) {
            e.state = 'windup';
            e.stateTimer = atk.windupSec;
            e.lockDirX = nx;
            e.lockDirY = ny;
          }
        } else if (e.state === 'windup') {
          e.stateTimer -= dt;
          if (e.stateTimer <= 0) {
            const fdx = p.x - e.x;
            const fdy = p.y - e.y;
            const flen = Math.hypot(fdx, fdy) || 1;
            e.lockDirX = fdx / flen;
            e.lockDirY = fdy / flen;
            const count = Math.max(1, reqNum(atk.projectileCount, 'enemies.skeleton_archer.attack.projectileCount'));
            for (let k = 0; k < count; k++) this.spawnArrow(e, e.lockDirX, e.lockDirY);
            e.state = 'chase';
            e.cooldownTimer = atk.cooldownSec;
          }
        }
      } else {
        moveX = nx * e.speedPx;
        moveY = ny * e.speedPx;
      }

      // 减速只影响移动速度
      const slowMul = e.slowTimer > 0 ? 1 - e.slowPct : 1;
      moveX *= slowMul;
      moveY *= slowMul;

      e.vx = moveX;
      e.vy = moveY;
      const kbScale = e.kbTimer > 0 ? e.kbTimer / PATTERN_PARAMS.knockbackDurationSec : 0;
      e.kbTimer = Math.max(0, e.kbTimer - dt);
      const body = { x: e.x, y: e.y, halfW: e.halfW, halfH: e.halfH };
      const res = this.world.moveBody(body, (moveX + e.kbVx * kbScale) * dt, (moveY + e.kbVy * kbScale) * dt);
      if (e.typeId === 'skeleton_archer' && (res.hitX || res.hitY)) e.strafeSign = -e.strafeSign;
      e.x = body.x;
      e.y = body.y;
      if (e.isBoss && e.bossOp === 'charge' && (res.hitX || res.hitY)) this.endBossCharge(e);

      if (e.typeId === 'slime' && e.state === 'lunge') {
        const atk = getEnemyTuning('slime').attack;
        if (!e.attackHitDone && p.alive && Math.hypot(p.x - e.x, p.y - e.y) <= reqNum(atk.activeRangePx, 'enemies.slime.attack.activeRangePx') + p.halfW) {
          if (this.damagePlayer(atk.damage, e.x, e.y, e.typeId, 'lunge')) e.attackHitDone = true;
        }
        if (e.stateTimer <= 0) {
          e.state = 'chase';
          e.cooldownTimer = atk.cooldownSec;
        }
      }

      // 身体接触本身不掉血（meleeBodyContactDamage = false），只做软排斥
      if (p.alive && !e.isBoss) {
        const sx = e.x - p.x;
        const sy = e.y - p.y;
        const sdist = Math.hypot(sx, sy);
        const minSep = e.radiusPx + p.halfW;
        if (sdist < minSep && sdist > 0.001) {
          const push = (minSep - sdist) * 0.5;
          const pb = { x: e.x, y: e.y, halfW: e.halfW, halfH: e.halfH };
          this.world.moveBody(pb, (sx / sdist) * push, (sy / sdist) * push);
          e.x = pb.x;
          e.y = pb.y;
        }
      }
    }

    // 敌人之间轻量分离
    for (let i = 0; i < this.enemies.length; i++) {
      const a = this.enemies[i];
      if (!a.alive) continue;
      for (let j = i + 1; j < this.enemies.length; j++) {
        const b = this.enemies[j];
        if (!b.alive) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        const minD = a.radiusPx + b.radiusPx + 2;
        if (d < minD && d > 0.001) {
          const push = (minD - d) * 0.25;
          const ux = dx / d;
          const uy = dy / d;
          const ba = { x: a.x, y: a.y, halfW: a.halfW, halfH: a.halfH };
          const bb = { x: b.x, y: b.y, halfW: b.halfW, halfH: b.halfH };
          this.world.moveBody(ba, -ux * push, -uy * push);
          this.world.moveBody(bb, ux * push, uy * push);
          a.x = ba.x; a.y = ba.y;
          b.x = bb.x; b.y = bb.y;
        }
      }
    }
  }

  // ───────────────────────────── Boss 状态机 ─────────────────────────────

  private updateBoss(e: EnemyEntity, dt: number, nx: number, ny: number): { moveX: number; moveY: number } {
    let moveX = 0;
    let moveY = 0;
    if (e.bossInvuln > 0) {
      e.bossInvuln = Math.max(0, e.bossInvuln - dt);
      if (e.bossInvuln <= 0) {
        e.bossOp = 'rest';
        e.bossOpTimer = 0;
      }
      return { moveX, moveY };
    }
    const loop = e.bossPhase === 2 ? BOSS.phase2Loop : BOSS.phase1Loop;
    if (e.bossOp === 'rest') {
      moveX = nx * e.speedPx;
      moveY = ny * e.speedPx;
      e.bossOpTimer -= dt;
      if (e.bossOpTimer <= 0) this.startBossOp(e, loop, nx, ny);
      return { moveX, moveY };
    }
    const op = loop[e.bossOpIndex % loop.length];
    if (e.bossOp === 'telegraph') {
      e.bossOpTimer -= dt;
      if (e.bossOpTimer <= 0) {
        e.bossOp = 'charge';
        e.bossOpTimer = effNum(op.durationSec, 'bossF1.charge.durationSec');
        e.attackHitDone = false;
      }
      return { moveX, moveY };
    }
    // charge
    const speed = effNum(op.speed, 'bossF1.charge.speed');
    moveX = e.lockDirX * speed;
    moveY = e.lockDirY * speed;
    e.bossOpTimer -= dt;
    const width = effNum(op.widthPx, 'bossF1.charge.widthPx');
    if (!e.attackHitDone && this.player.alive && Math.hypot(this.player.x - e.x, this.player.y - e.y) <= width / 2 + this.player.halfW) {
      if (this.damagePlayer(effNum(op.damage, 'bossF1.charge.damage'), e.x, e.y, e.typeId, 'boss_charge')) e.attackHitDone = true;
    }
    if (e.bossOpTimer <= 0) this.endBossCharge(e);
    return { moveX, moveY };
  }

  private endBossCharge(e: EnemyEntity): void {
    const loop = e.bossPhase === 2 ? BOSS.phase2Loop : BOSS.phase1Loop;
    const op = loop[e.bossOpIndex % loop.length];
    e.bossOp = 'rest';
    e.bossOpTimer = effNum(op.restSec, 'bossF1.restSec');
    e.bossOpIndex = (e.bossOpIndex + 1) % loop.length;
  }

  private startBossOp(e: EnemyEntity, loop: typeof BOSS.phase1Loop, nx: number, ny: number): void {
    const idx = e.bossOpIndex % loop.length;
    const op = loop[idx];
    const base = Math.atan2(ny, nx);
    if (op.op === 'fan') {
      const count = Math.max(1, effNum(op.count, 'bossF1.fan.count'));
      const total = effNum(op.angleDeg, 'bossF1.fan.angleDeg') * (Math.PI / 180);
      for (let i = 0; i < count; i++) {
        const a = base + (count > 1 ? (i / (count - 1) - 0.5) * total : 0);
        this.spawnHostileProjectile(e, Math.cos(a), Math.sin(a), effNum(op.speed, 'bossF1.fan.speed'), effNum(op.damage, 'bossF1.fan.damage'));
      }
      e.bossOp = 'rest';
      e.bossOpTimer = effNum(op.restSec, 'bossF1.fan.restSec');
      e.bossOpIndex = (idx + 1) % loop.length;
    } else if (op.op === 'ring') {
      const count = Math.max(1, effNum(op.count, 'bossF1.ring.count'));
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        this.spawnHostileProjectile(e, Math.cos(a), Math.sin(a), effNum(op.speed, 'bossF1.ring.speed'), effNum(op.damage, 'bossF1.ring.damage'));
      }
      e.bossOp = 'rest';
      e.bossOpTimer = effNum(op.restSec, 'bossF1.ring.restSec');
      e.bossOpIndex = (idx + 1) % loop.length;
    } else if (op.op === 'charge') {
      e.bossOp = 'telegraph';
      e.bossOpTimer = effNum(op.telegraphSec, 'bossF1.charge.telegraphSec');
      e.lockDirX = nx;
      e.lockDirY = ny;
      e.attackHitDone = false;
    } else if (op.op === 'summon') {
      this.bossSummon(e, op);
      e.bossOp = 'rest';
      e.bossOpTimer = effNum(op.restSec, 'bossF1.summon.restSec');
      e.bossOpIndex = (idx + 1) % loop.length;
    } else {
      throw new Error(`content-f1.json boss 技能未实现: ${String((op as { op?: unknown }).op)}`);
    }
  }

  /**
   * 召唤增援：使用模板里 trigger.type === 'onBossSkillOp' 的波次刷怪组。
   * 数量、存活上限与被召唤敌人全部读本次技能 op（content-f1.json → bossF1.phase*Loop[].maxAliveSummons / count / enemyId），
   * 坐标仍取 Boss 房模板波次（op 不带坐标）；字段缺失即抛错，不回落到 BOSS.summonMaxAlive。
   */
  private bossSummon(boss: EnemyEntity, op: BossSkillOp): void {
    const tpl = templateOfRoom(this.currentRoomId);
    const wave = tpl.waves.find((w) => w.trigger.type === 'onBossSkillOp');
    if (!wave) return;
    const maxAlive = effNum(op.maxAliveSummons, 'bossF1.summon.maxAliveSummons');
    const summonCount = effNum(op.count, 'bossF1.summon.count');
    const enemyId = typeof op.enemyId === 'string' && op.enemyId.length > 0 ? op.enemyId : '';
    if (enemyId === '') throw new Error('content-f1.json 缺少 bossF1.summon.enemyId');
    const aliveSummons = this.enemies.filter((e) => e.alive && e.summonerId === boss.id).length;
    if (aliveSummons >= maxAlive) return;
    let budget = Math.min(maxAlive - aliveSummons, summonCount);
    const t = getEnemyTuning(enemyId);
    const sp = wave.spawns.find((s) => s.enemyId === enemyId);
    if (!sp) throw new Error(`content-f1.json Boss 房模板缺少 ${enemyId} 的召唤波次`);
    for (let i = 0; i < sp.positions.length && budget > 0; i++) {
      const [tx, ty] = sp.positions[i];
      const [x, y] = tileCenter(tx, ty);
      const e = this.createEnemy(t, x, y, sp.isElite);
      e.summonerId = boss.id;
      this.enemies.push(e);
      budget -= 1;
    }
  }

  // ───────────────────────────── 弹幕与拾取 ─────────────────────────────

  private spawnArrow(e: EnemyEntity, dirX: number, dirY: number): void {
    const speed = e.projectileSpeedPx;
    if (!Number.isFinite(speed) || speed <= 0) throw new Error(`tuning-v0.1.json 缺少必需数值字段: enemies.${e.typeId}.attack.projectileSpeedPx`);
    this.spawnHostileProjectile(e, dirX, dirY, speed, e.attackDamage);
  }

  private spawnHostileProjectile(e: EnemyEntity, dirX: number, dirY: number, speed: number, damage: number): void {
    const startX = e.x + dirX * (e.radiusPx + 2);
    const startY = e.y + dirY * (e.radiusPx + 2);
    const maxTravel = Math.hypot(this.world.inner.w, this.world.inner.h);
    this.projectiles.push({
      id: this.nextEntityId++, ownerType: e.typeId, x: startX, y: startY, prevX: startX, prevY: startY,
      vx: dirX * speed, vy: dirY * speed, speedPx: speed, damage,
      radiusPx: PATTERN_PARAMS.projectileRadiusPx, life: 0, maxLife: maxTravel / Math.max(1, speed),
      hostile: true, pierceLeft: 0, hitIds: [], isCrit: false,
    });
    this.burst(e.x + dirX * 8, e.y + dirY * 8, '#f5c542', 5, 45);
  }

  private updateProjectiles(dt: number, canHitPlayer: boolean): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.prevX = pr.x;
      pr.prevY = pr.y;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.life += dt;

      let remove = false;
      if (pr.life >= pr.maxLife || this.world.collides(pr.x, pr.y, pr.radiusPx, pr.radiusPx)) {
        if (pr.hostile) this.burst(pr.x, pr.y, '#f5c542', 4, 35);
        remove = true;
      } else if (pr.hostile) {
        if (
          canHitPlayer && this.player.alive &&
          Math.hypot(pr.x - this.player.x, pr.y - this.player.y) <= pr.radiusPx + this.player.halfW
        ) {
          if (this.damagePlayer(pr.damage, pr.x, pr.y, pr.ownerType, 'shot')) remove = true;
        }
      } else {
        // 非敌弹：r_sword_wave 或初始远程武器弹（arrow/bolt）
        for (const e of this.enemies.slice()) {
          if (!e.alive || pr.hitIds.includes(e.id)) continue;
          if (Math.hypot(pr.x - e.x, pr.y - e.y) <= pr.radiusPx + e.radiusPx) {
            pr.hitIds.push(e.id);
            if (pr.ownerType === 'sword_wave') {
              this.stats.swordWaveDamage += pr.damage;
              this.damageEnemy(e, pr.damage, { source: 'sword_wave', comboMult: 1, isCrit: pr.isCrit });
            } else {
              const bs = this.currentStats();
              const isCrit = this.rng() < TUNING.player.critChance.value + bs.critChanceAdd;
              const finalDmg = round4(pr.damage * (1 + bs.damagePct + this.metaDamagePct) * (isCrit ? TUNING.player.critMult.value + bs.critMultAdd : 1));
              this.stats.hitsLanded += 1;
              this.floatingTexts.push({
                x: e.x, y: e.y - 10, text: `${Math.round(finalDmg)}${isCrit ? '!' : ''}`,
                color: isCrit ? '#ffd166' : '#ffffff', life: 0.55, maxLife: 0.55,
              });
              this.damageEnemy(e, finalDmg, { source: 'weapon_ranged', comboMult: 1, isCrit });
              if (e.alive) this.applyWeaponOnHit(e, bs, 1);
              // 法杖溅射：伤害取武器 splashRatio（JSON 小数），只溅射未直接命中的其他敌人
              if (pr.ownerType === 'weapon_staff') {
                const w = this.weapon;
                const splashR = reqNum(w.splashRadiusPx, 'weapons.staff.splashRadiusPx');
                const ratio = reqNum(w.splashRatio, 'weapons.staff.splashRatio');
                for (const other of this.enemies.slice()) {
                  if (!other.alive || pr.hitIds.includes(other.id)) continue;
                  if (Math.hypot(other.x - e.x, other.y - e.y) <= splashR + other.radiusPx) {
                    pr.hitIds.push(other.id);
                    const sd = round4(w.damage.value * (1 + bs.damagePct + this.metaDamagePct) * ratio);
                    this.damageEnemy(other, sd, { source: 'weapon_staff_splash', comboMult: 1, isCrit: false });
                  }
                }
              }
            }
            if (pr.pierceLeft > 0) pr.pierceLeft -= 1;
            else { remove = true; break; }
          }
        }
      }
      if (remove) this.projectiles.splice(i, 1);
    }
  }

  /** 返回 true 表示本次伤害实际扣血；受无敌保护/已死亡/非 playing 时返回 false 且不扣血 */
  damagePlayer(amount: number, srcX: number, srcY: number, sourceType: string, sourceKind: string): boolean {
    const p = this.player;
    if (!p.alive || this.phase !== 'playing' || p.invulnTimer > 0 || p.hurtInvulnTimer > 0 || p.dashInvulnTimer > 0) {
      return false;
    }
    const dmg = Math.round(amount * 100) / 100;
    p.hp = Math.max(0, Math.round((p.hp - dmg) * 100) / 100);
    this.stats.damageTaken = Math.round((this.stats.damageTaken + dmg) * 100) / 100;
    this.stats.timesHit += 1;
    p.hurtInvulnTimer = TUNING.player.hurtInvulnSec.value;
    p.invulnTimer = Math.max(p.invulnTimer, p.hurtInvulnTimer);
    this.hurtFlash = 0.8;
    this.screenShake = Math.max(this.screenShake, 4);
    this.burst(p.x, p.y, '#ff5d73', 12, 85);
    this.floatingTexts.push({ x: p.x, y: p.y - 12, text: `-${Math.round(dmg)}`, color: '#ff5d73', life: 0.6, maxLife: 0.6 });
    this.recentPlayerHitEvents.push({ sourceType, sourceKind, amount: dmg, hpAfter: p.hp });
    if (this.recentPlayerHitEvents.length > 32) this.recentPlayerHitEvents.shift();

    const kx = p.x - srcX;
    const ky = p.y - srcY;
    const kl = Math.hypot(kx, ky) || 1;
    this.world.moveBody(p, (kx / kl) * 6, (ky / kl) * 6);

    if (p.hp <= 0) {
      p.hp = 0;
      p.alive = false;
      this.beginDying('hp_zero');
      this.burst(p.x, p.y, '#4ea8de', 26, 110);
    }
    return true;
  }

  /** 进入 dying：flowState='dying'，0.8s 墙钟慢动作 timeScale=0.25 后转 death 并结算印记 */
  beginDying(cause: 'hp_zero' | 'abandoned' = 'hp_zero'): void {
    if (this.flowState === 'dying' || this.flowState === 'death') return;
    this.lastDeathCause = cause;
    this.phase = 'dead';
    this.flowState = 'dying';
    this.dyingWallTimer = DYING_SEC;
    this.overlay = null;
    this.draftSession = null;
    this.pendingDrafts = [];
    this.projectiles = this.projectiles.filter((pr) => !pr.hostile);
  }

  /** 主循环在 flowState==='dying' 时每帧调用：传入真实墙钟 dt，内部按 timeScale 慢放特效/弹幕 */
  tickDying(realDt: number): void {
    if (this.flowState !== 'dying') return;
    const simDt = realDt * DYING_TIME_SCALE;
    this.tickCount += 1;
    this.updateEffects(simDt);
    this.updateProjectiles(simDt, false);
    this.dyingWallTimer = Math.max(0, this.dyingWallTimer - realDt);
    if (this.dyingWallTimer <= 0) {
      this.flowState = 'death';
      this.phase = 'dead';
      this.settleRun(false, this.lastDeathCause);
    }
  }

  /** 暂停菜单「重新开始本局」按 flow.death.causeAbandoned 直接进 death 并结算（无通关 +20） */
  abandonRun(): void {
    if (this.phase !== 'playing' && this.phase !== 'victory') return;
    this.lastDeathCause = 'abandoned';
    this.player.hp = 0;
    this.player.alive = false;
    this.phase = 'dead';
    this.flowState = 'death';
    this.overlay = null;
    this.draftSession = null;
    this.pendingDrafts = [];
    this.settleRun(false, 'abandoned');
  }

  private settleRun(victory: boolean, cause: 'hp_zero' | 'abandoned' | 'boss_kill'): void {
    if (this.lastSettlement) return;
    const floor = FLOOR;
    const raw = floor * SHARD_RULES.floorCoef + this.stats.elitesKilled * SHARD_RULES.eliteCoef
      + this.stats.bossKills * SHARD_RULES.bossCoef + (victory ? SHARD_RULES.victoryCoef : 0);
    this.lastSettlement = {
      shardsGained: Math.floor(raw), victory, cause, floor,
      eliteKills: this.stats.elitesKilled, bossKills: this.stats.bossKills,
      runTimeSec: this.runTime,
    };
  }

  private updatePickups(dt: number): void {
    const p = this.player;
    const magnetR = TUNING.player.pickupMagnetRadiusPx.value + this.currentStats().magnetRadiusFlat;
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const it = this.pickups[i];
      const dx = p.x - it.x;
      const dy = p.y - it.y;
      const dist = Math.hypot(dx, dy);

      if (dist <= magnetR || (this.roomClear && it.roomMagnet)) it.magnetized = true;
      if (it.magnetized && p.alive && dist > 0.001) {
        const speed = this.roomClear ? TUNING.player.roomClearMagnetFlySpeedPx.value : TUNING.player.pickupFlySpeedPx.value;
        it.vx = (dx / dist) * speed;
        it.vy = (dy / dist) * speed;
      } else {
        it.vx *= Math.exp(-8 * dt);
        it.vy *= Math.exp(-8 * dt);
      }
      const pBody = { x: it.x, y: it.y, halfW: 3, halfH: 3 };
      this.world.moveBody(pBody, it.vx * dt, it.vy * dt);
      it.x = pBody.x;
      it.y = pBody.y;

      if (p.alive && Math.hypot(p.x - it.x, p.y - it.y) <= p.halfW + 4) {
        if (it.kind === 'xp_gem') {
          this.xp += it.value;
          this.stats.xpCollected += it.value;
          this.checkLevelUp();
        } else if (it.kind === 'coin') {
          this.gold += it.value;
          this.stats.goldCollected += it.value;
        } else if (it.kind === 'blood_orb') {
          const healed = Math.min(p.maxHp - p.hp, it.value);
          p.hp = round2(p.hp + healed);
          this.floatingTexts.push({ x: p.x, y: p.y - 14, text: `+${Math.round(healed)}`, color: '#58d68d', life: 0.6, maxLife: 0.6 });
        }
        this.burst(it.x, it.y, it.kind === 'coin' ? '#f5c542' : it.kind === 'blood_orb' ? '#ff5d73' : '#6fe3f0', 6, 45);
        this.pickups.splice(i, 1);
      }
    }
  }

  private checkLevelUp(): void {
    let needed = xpNeededToAdvance(this.level);
    while (needed > 0 && this.xp >= needed && this.level < TUNING.formulas.maxLevel) {
      this.xp -= needed;
      this.level += 1;
      this.stats.levelUps += 1;
      this.floatingTexts.push({ x: this.player.x, y: this.player.y - 18, text: `LV ${this.level}`, color: '#6cf2c2', life: 0.9, maxLife: 0.9 });
      this.queueDraft(draftPoolForSource('level_up'), 'level_up');
      needed = xpNeededToAdvance(this.level);
    }
    // Lv10 后多余经验每 1 点折算 1 金币
    if (this.level >= TUNING.formulas.maxLevel && this.xp > 0) {
      const converted = Math.floor(this.xp);
      this.xp -= converted;
      this.gold += converted;
      this.stats.goldCollected += converted;
    }
  }

  private updateEffects(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      const drag = Math.exp(-5 * dt);
      pt.vx *= drag;
      pt.vy *= drag;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }
    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].life -= dt;
      if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
    }
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= dt;
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y -= 18 * dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  facingIndex(): number {
    const p = this.player;
    if (Math.abs(p.facingX) > Math.abs(p.facingY)) return p.facingX >= 0 ? 0 : 2;
    return p.facingY >= 0 ? 1 : 3;
  }

  facingLeft(): boolean {
    return Math.abs(this.player.facingX) > 0.01 ? this.player.facingX < 0 : this.facingIndex() === 2;
  }

  private burst(x: number, y: number, color: string, count: number, speed: number): void {
    for (let i = 0; i < count; i++) {
      const a = this.rng() * Math.PI * 2;
      const s = speed * (0.35 + this.rng() * 0.65);
      const life = 0.25 + this.rng() * 0.25;
      this.particles.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life, maxLife: life, color, size: this.rng() > 0.4 ? 2 : 3,
      });
    }
  }
}
