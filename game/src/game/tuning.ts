/**
 * 数值单一来源：直接 import 已验收的 docs/design/tuning-v0.1.json（只读）。
 * 代码中不维护第二份玩家/武器/敌人战斗数值表；本文件只做类型化读取与 JSON 内字段的组合换算。
 */
import rawTuning from '../../../docs/design/tuning-v0.1.json';
import rawAddendum from '../../../docs/design/tuning-v0.1-addendum.json';
import rawAddendum2 from '../../../docs/design/tuning-v0.1-addendum-2.json';

export interface EnemyAttackTuning {
  kind: string;
  windupSec: number;
  cooldownSec: number;
  damage: number;
  lungeSpeedPx?: number;
  lungeDurationSec?: number;
  activeRangePx?: number;
  activeDurationSec?: number;
  projectileSpeedPx?: number;
  projectileCount?: number;
  [key: string]: unknown;
}

export interface EnemyTuning {
  id: string;
  name: string;
  unlockFloor: number;
  hp: number;
  radiusPx: number;
  speedPx: number;
  preferredDistPx?: number[];
  attack: EnemyAttackTuning;
  xp: number;
  cost: number;
  gold: number;
}

export interface WeaponTuning {
  id: string;
  name: string;
  weaponType: string;
  damage: { value: number; tag: string };
  intervalSec: { value: number; tag: string };
  rangePx?: number;
  arcDeg?: number;
  comboMults?: number[];
  knockbackPx?: number;
  projectileSpeedPx?: number;
  maxRangePx?: number;
  pierceBase?: number;
  splashRadiusPx?: number;
  splashRatio?: number;
  unlock?: string;
  [key: string]: unknown;
}

export interface TuningData {
  schemaVersion: string;
  engine: {
    logicalWidth: number;
    logicalHeight: number;
    hudHeightPx: number;
    roomOuterWidthPx: number;
    roomOuterHeightPx: number;
    tileSizePx: number;
    innerWalkablePx: { xMin: number; xMax: number; yMin: number; yMax: number; w: number; h: number; centerX: number; centerY: number };
    imageSmoothingEnabled: boolean;
    fixedDtSec: number;
    renderPositionRoundToInt: boolean;
    maxSingleStepDisplacementPx: number;
  };
  player: {
    maxHp: { value: number };
    moveSpeedPx: { value: number };
    radiusPx: { value: number };
    hurtInvulnSec: { value: number };
    dashSpeedPx: { value: number };
    dashDurationSec: { value: number };
    dashInvulnSec: { value: number };
    dashCooldownSec: { value: number };
    dashCharges: { value: number };
    critChance: { value: number };
    critMult: { value: number };
    pickupMagnetRadiusPx: { value: number };
    pickupFlySpeedPx: { value: number };
    roomClearMagnetFlySpeedPx: { value: number };
  };
  formulas: {
    maxLevel: number;
    levelXpCumulativeFromLv1: number[];
    meleeBodyContactDamage: boolean;
    /** 攻击间隔公式文本，形如 `baseInterval / min(2.0, 1 + attackSpeedPctTotal)` */
    attackInterval: string;
  };
  weapons: WeaponTuning[];
  enemies: EnemyTuning[];
  eliteVariant: { maxAliveEnemies: number };
  lootAndShop: {
    bloodOrbHealHp: number;
    bloodOrbDropFromMobChance: number;
    normalRoomBloodOrbDropChance: number;
  };
  deathAndRestart: {
    restartToPlayableHardTargetSec: number;
    metaUpgrades: Array<{ id: string; name: string; maxRank: number; bonusPerRank: string; rankCosts: number[] }>;
    metaFullUpgradeTotalCost: number;
  };
  controlsMobile: {
    joystick: { deadzoneRatio: number };
  };
}

export const TUNING = rawTuning as unknown as TuningData;

/** F1 解锁的首批普通敌人池（由 tuning-v0.1.json 的 unlockFloor === 1 直接筛选，得到 slime / bat / skeleton_archer） */
export const F1_ENEMIES: readonly EnemyTuning[] = TUNING.enemies.filter((e) => e.unlockFloor === 1);

export function getEnemyTuning(id: string): EnemyTuning {
  const found = TUNING.enemies.find((e) => e.id === id);
  if (!found) throw new Error(`tuning-v0.1.json 中不存在敌人 id: ${id}`);
  return found;
}

/** 默认近战武器：长剑（tuning-v0.1.json weapons 中 unlock === 'initial' 的第一把近战武器） */
export const MELEE_WEAPON: WeaponTuning = (() => {
  const w = TUNING.weapons.find((item) => item.id === 'longsword');
  if (!w) throw new Error('tuning-v0.1.json 缺少 longsword 武器配置');
  return w;
})();

/** 4 把初始武器（tuning.weapons 中 unlock === 'initial'），全部数值直接读 JSON */
export const INITIAL_WEAPONS: readonly WeaponTuning[] = TUNING.weapons.filter((w) => w.unlock === 'initial');

export function getWeaponTuning(id: string): WeaponTuning {
  const w = TUNING.weapons.find((item) => item.id === id);
  if (!w) throw new Error(`tuning-v0.1.json 中不存在武器 id: ${id}`);
  return w;
}

/**
 * 「设计文档 core-loop-and-numbers.md 有、但 tuning-v0.1.json 未单列为字段」的 AI/表现模式参数。
 * 数值本体全部运行时从两份已验收增补读取（#12 同源收口）：
 *   - docs/design/tuning-v0.1-addendum.json   → params[].amount（11 项）
 *   - docs/design/tuning-v0.1-addendum-2.json → addendum2Entries[].entryValue（swordWaveSpeedPx）
 * 本文件不再保留任何同值常量；键缺失、键重复或数值非法时立即抛错，不做兜底。
 */
interface AddendumParamEntry {
  key: string;
  amount: number;
  provisional?: boolean;
  needsRuntimeTuning?: boolean;
}
interface Addendum2EntryItem {
  entryKey: string;
  entryValue: number;
  entryIsSuggested?: boolean;
  entryNeedsPlaytest?: boolean;
}

const ADDENDUM_1 = rawAddendum as unknown as { params: AddendumParamEntry[] };
const ADDENDUM_2 = rawAddendum2 as unknown as { addendum2Entries: Addendum2EntryItem[] };

/** 两份增补的仓库内路径（只用于来源标注与门禁核对，不含数值） */
export const ADDENDUM_1_PATH = 'docs/design/tuning-v0.1-addendum.json';
export const ADDENDUM_2_PATH = 'docs/design/tuning-v0.1-addendum-2.json';

function readAddendumAmount(key: string): number {
  const list = ADDENDUM_1.params;
  if (!Array.isArray(list)) throw new Error(`${ADDENDUM_1_PATH} 缺少 params 数组`);
  const hits = list.filter((p) => p.key === key);
  if (hits.length === 0) throw new Error(`${ADDENDUM_1_PATH} params 缺少键: ${key}`);
  if (hits.length > 1) throw new Error(`${ADDENDUM_1_PATH} params 键重复: ${key}`);
  const v = hits[0].amount;
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`${ADDENDUM_1_PATH} params[${key}].amount 不是有限数值`);
  return v;
}

function readAddendum2Value(key: string): number {
  const list = ADDENDUM_2.addendum2Entries;
  if (!Array.isArray(list)) throw new Error(`${ADDENDUM_2_PATH} 缺少 addendum2Entries 数组`);
  const hits = list.filter((e) => e.entryKey === key);
  if (hits.length === 0) throw new Error(`${ADDENDUM_2_PATH} addendum2Entries 缺少键: ${key}`);
  if (hits.length > 1) throw new Error(`${ADDENDUM_2_PATH} addendum2Entries 键重复: ${key}`);
  const v = hits[0].entryValue;
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`${ADDENDUM_2_PATH} addendum2Entries[${key}].entryValue 不是有限数值`);
  return v;
}

export interface PatternParams {
  slimeLungeTriggerPx: number;
  batSineAmplitudePx: number;
  batSineFreqHz: number;
  meleeWindupSec: number;
  meleeSlashEffectSec: number;
  knockbackDurationSec: number;
  meleeComboResetSec: number;
  projectileRadiusPx: number;
  swordWaveSpeedPx: number;
  heroIdleFrameSec: number;
  heroWalkFrameSec: number;
  enemyFrameSec: number;
}

/** 每个键的数值来源（文件 + 字段路径），供调试快照与门禁核对；不含数值本身 */
export const PATTERN_PARAM_SOURCES: Readonly<Record<keyof PatternParams, string>> = Object.freeze({
  slimeLungeTriggerPx: `${ADDENDUM_1_PATH} → params[key=slimeLungeTriggerPx].amount`,
  batSineAmplitudePx: `${ADDENDUM_1_PATH} → params[key=batSineAmplitudePx].amount`,
  batSineFreqHz: `${ADDENDUM_1_PATH} → params[key=batSineFreqHz].amount`,
  meleeWindupSec: `${ADDENDUM_1_PATH} → params[key=meleeWindupSec].amount`,
  meleeSlashEffectSec: `${ADDENDUM_1_PATH} → params[key=meleeSlashEffectSec].amount`,
  knockbackDurationSec: `${ADDENDUM_1_PATH} → params[key=knockbackDurationSec].amount`,
  meleeComboResetSec: `${ADDENDUM_1_PATH} → params[key=meleeComboResetSec].amount`,
  projectileRadiusPx: `${ADDENDUM_1_PATH} → params[key=projectileRadiusPx].amount`,
  swordWaveSpeedPx: `${ADDENDUM_2_PATH} → addendum2Entries[entryKey=swordWaveSpeedPx].entryValue`,
  heroIdleFrameSec: `${ADDENDUM_1_PATH} → params[key=heroIdleFrameSec].amount`,
  heroWalkFrameSec: `${ADDENDUM_1_PATH} → params[key=heroWalkFrameSec].amount`,
  enemyFrameSec: `${ADDENDUM_1_PATH} → params[key=enemyFrameSec].amount`,
});

/** 增补一里标记 provisional=true（无设计依据、纯程序占位建议值）的键 */
export const PATTERN_PARAM_PROVISIONAL_KEYS: readonly string[] = Object.freeze(
  (Array.isArray(ADDENDUM_1.params) ? ADDENDUM_1.params : []).filter((p) => p.provisional === true).map((p) => p.key),
);

/** 增补里标记仍需实机调校的键（增补一 needsRuntimeTuning / 增补二 entryNeedsPlaytest） */
export const PATTERN_PARAM_RUNTIME_TUNING_KEYS: readonly string[] = Object.freeze([
  ...(Array.isArray(ADDENDUM_1.params) ? ADDENDUM_1.params : []).filter((p) => p.needsRuntimeTuning === true).map((p) => p.key),
  ...(Array.isArray(ADDENDUM_2.addendum2Entries) ? ADDENDUM_2.addendum2Entries : []).filter((e) => e.entryNeedsPlaytest === true).map((e) => e.entryKey),
]);

export const PATTERN_PARAMS: Readonly<PatternParams> = Object.freeze({
  slimeLungeTriggerPx: readAddendumAmount('slimeLungeTriggerPx'),
  batSineAmplitudePx: readAddendumAmount('batSineAmplitudePx'),
  batSineFreqHz: readAddendumAmount('batSineFreqHz'),
  meleeWindupSec: readAddendumAmount('meleeWindupSec'),
  meleeSlashEffectSec: readAddendumAmount('meleeSlashEffectSec'),
  knockbackDurationSec: readAddendumAmount('knockbackDurationSec'),
  meleeComboResetSec: readAddendumAmount('meleeComboResetSec'),
  projectileRadiusPx: readAddendumAmount('projectileRadiusPx'),
  swordWaveSpeedPx: readAddendum2Value('swordWaveSpeedPx'),
  heroIdleFrameSec: readAddendumAmount('heroIdleFrameSec'),
  heroWalkFrameSec: readAddendumAmount('heroWalkFrameSec'),
  enemyFrameSec: readAddendumAmount('enemyFrameSec'),
});

/**
 * 攻击间隔倍率上限：读 tuning-v0.1.json formulas.attackInterval 文本里的
 * `min(上限, 1 + attackSpeedPctTotal)`，不在代码里另抄上限数字。
 */
export const ATTACK_SPEED_MULT_CAP: number = (() => {
  const text = TUNING.formulas.attackInterval;
  if (typeof text !== 'string' || text.length === 0) throw new Error('tuning-v0.1.json formulas.attackInterval 缺失');
  const m = /min\(\s*([0-9]+(?:\.[0-9]+)?)\s*,\s*1\s*\+\s*attackSpeedPctTotal\s*\)/.exec(text);
  if (!m) throw new Error(`tuning-v0.1.json formulas.attackInterval 未写出攻击间隔倍率上限: ${text}`);
  const v = Number(m[1]);
  if (!Number.isFinite(v) || v <= 0) throw new Error(`tuning-v0.1.json formulas.attackInterval 上限不是正数: ${m[1]}`);
  return v;
})();

/** 读取 tuning 中的必需数值字段；缺失时立即抛错，不在代码里放第二份兜底数值 */
export function reqNum(v: number | undefined, label: string): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) {
    throw new Error(`tuning-v0.1.json 缺少必需数值字段: ${label}`);
  }
  return v;
}

/** 升级经验阈值直接取 JSON formulas.levelXpCumulativeFromLv1 差分，不硬编码 30/18 等系数 */
export function xpNeededToAdvance(currentLevel: number): number {
  const table = TUNING.formulas.levelXpCumulativeFromLv1;
  if (currentLevel >= TUNING.formulas.maxLevel) return 0;
  const cur = table[Math.max(0, currentLevel - 1)] ?? 0;
  const next = table[currentLevel] ?? cur;
  return Math.max(1, next - cur);
}
