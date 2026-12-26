/**
 * 局外持久化（localStorage 键 eota_save_v1，键名与保留字段均取自 flow-ui-f1.json flow.restart）：
 * - 保留：shards / metaRanks / records / settings / lastUsedWeapon；
 * - 本局状态（floor、level、xp、blessings、hp、gold、weapon 等）永不写入此存档，重开/新开一局全部重置。
 */
import { META_RULES, SAVE_STORAGE_KEY } from './flowSpec';
import { TUNING } from './tuning';

export interface MetaRanks {
  hp: number;
  dmg: number;
  dash: number;
}

export interface RunRecords {
  runs: number;
  clears: number;
  bestFloor: number;
  bestClearTimeSec: number | null;
}

export interface GameSettings {
  music: boolean;
  sfx: boolean;
  shake: boolean;
  aim: boolean;
}

export interface SaveData {
  shards: number;
  metaRanks: MetaRanks;
  records: RunRecords;
  settings: GameSettings;
  lastUsedWeapon: string;
}

export type MetaKey = 'hp' | 'dmg' | 'dash';

/** 祭坛价格与等级上限唯一来源：tuning-v0.1.json deathAndRestart.metaUpgrades（maxRank=3，rankCosts 按级读） */
const META_UPGRADES = (() => {
  const list = TUNING.deathAndRestart.metaUpgrades;
  const find = (id: string) => {
    const m = list.find((x) => x.id === id);
    if (!m || !Array.isArray(m.rankCosts) || m.rankCosts.length !== m.maxRank) {
      throw new Error(`tuning deathAndRestart.metaUpgrades 缺少或 rankCosts 长度不符: ${id}`);
    }
    return m;
  };
  return { hp: find('meta_hp'), dmg: find('meta_dmg'), dash: find('meta_dash') } as const;
})();

export function altarMaxRank(key: MetaKey): number {
  return META_UPGRADES[key].maxRank;
}

/** currentRank（已持有等级，0 起）升下一级所需印记；满级返回 0 */
export function altarUpgradeCost(key: MetaKey, currentRank: number): number {
  const def = META_UPGRADES[key];
  if (currentRank < 0 || currentRank >= def.maxRank) return 0;
  const cost = def.rankCosts[currentRank];
  if (typeof cost !== 'number' || !Number.isFinite(cost) || cost < 0) {
    throw new Error(`tuning metaUpgrades rankCosts[${currentRank}] 非法 (${key})`);
  }
  return cost;
}

export function defaultSave(): SaveData {
  return {
    shards: 0,
    metaRanks: { hp: 0, dmg: 0, dash: 0 },
    records: { runs: 0, clears: 0, bestFloor: 0, bestClearTimeSec: null },
    settings: { music: true, sfx: true, shake: true, aim: true },
    lastUsedWeapon: 'longsword',
  };
}

function nonNegInt(v: unknown, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : fallback;
}

function boolOr(v: unknown, fallback: boolean): boolean {
  return typeof v === 'boolean' ? v : fallback;
}

export function sanitizeSave(raw: unknown): SaveData {
  const def = defaultSave();
  if (!raw || typeof raw !== 'object') return def;
  const r = raw as Record<string, unknown>;
  const meta = (r.metaRanks ?? {}) as Record<string, unknown>;
  const rec = (r.records ?? {}) as Record<string, unknown>;
  const set = (r.settings ?? {}) as Record<string, unknown>;
  return {
    shards: nonNegInt(r.shards, 0),
    metaRanks: {
      hp: Math.min(altarMaxRank('hp'), nonNegInt(meta.hp, 0)),
      dmg: Math.min(altarMaxRank('dmg'), nonNegInt(meta.dmg, 0)),
      dash: Math.min(altarMaxRank('dash'), nonNegInt(meta.dash, 0)),
    },
    records: {
      runs: nonNegInt(rec.runs, 0),
      clears: nonNegInt(rec.clears, 0),
      bestFloor: nonNegInt(rec.bestFloor, 0),
      bestClearTimeSec: typeof rec.bestClearTimeSec === 'number' && Number.isFinite(rec.bestClearTimeSec) && rec.bestClearTimeSec >= 0 ? rec.bestClearTimeSec : null,
    },
    settings: {
      music: boolOr(set.music, def.settings.music),
      sfx: boolOr(set.sfx, def.settings.sfx),
      shake: boolOr(set.shake, def.settings.shake),
      aim: boolOr(set.aim, def.settings.aim),
    },
    lastUsedWeapon: typeof r.lastUsedWeapon === 'string' && TUNING.weapons.some((w) => w.id === r.lastUsedWeapon) ? r.lastUsedWeapon : def.lastUsedWeapon,
  };
}

export function loadSave(storage?: Storage | null): SaveData {
  try {
    const st = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
    if (!st) return defaultSave();
    const text = st.getItem(SAVE_STORAGE_KEY);
    if (!text) return defaultSave();
    return sanitizeSave(JSON.parse(text));
  } catch {
    return defaultSave();
  }
}

export function writeSave(data: SaveData, storage?: Storage | null): void {
  try {
    const st = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
    if (st) st.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // 隐私模式/存储配额失败不影响本局运行；内存中的 save 仍然生效
  }
}

export function metaMaxHpBonus(ranks: MetaRanks): number {
  return META_RULES.hpPerRank * ranks.hp;
}
export function metaDamagePctBonus(ranks: MetaRanks): number {
  return META_RULES.dmgPerRank * ranks.dmg;
}
export function metaDashCdReduction(ranks: MetaRanks): number {
  return META_RULES.dashPerRank * ranks.dash;
}
