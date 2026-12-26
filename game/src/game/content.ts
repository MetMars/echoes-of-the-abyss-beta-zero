/**
 * F1 内容数据接入层。
 * 唯一数据源（只读）：
 *  - docs/design/content-f1.json：房间模板、波次、祝福、精英变体、Boss 参数
 *  - docs/design/flow-ui-f1.json：房间图、门洞与锚点、清房/Boss/楼梯/死亡/重开规则
 * 本文件只做「读取 + 类型 + 派生」，不写任何第二份内容表。
 */
import contentRaw from '../../../docs/design/content-f1.json';
import flowRaw from '../../../docs/design/flow-ui-f1.json';

export type Dir = 'west' | 'east' | 'north' | 'south';
export type RoomType = 'start' | 'normal' | 'elite' | 'boss' | 'chest' | 'shop';

export interface WaveSpawn {
  enemyId: string;
  isElite: boolean;
  count: number;
  positions: number[][];
}
export interface WaveTrigger {
  type: string;
  delaySec?: number;
  previousWaveIndex?: number;
  bossId?: string;
  skillOp?: string;
}
export interface WaveDef {
  waveIndex: number;
  waveKind?: string;
  trigger: WaveTrigger;
  totalEnemies: number;
  waveCost: number | null;
  waveXp: number;
  spawns: WaveSpawn[];
}
export interface ClearReward {
  goldSource?: string;
  bloodOrbDropChance?: number;
  bloodOrbHealHp?: number;
  draftsOnClear?: number;
  draftPool?: string;
  bloodOrbFromElite?: number;
  bonusGoldFromElite?: number;
}
export interface RoomTemplate {
  id: string;
  name: string;
  roomType: RoomType;
  cols: number;
  rows: number;
  grid: string[];
  enemySlotCount: number;
  waves: WaveDef[];
  clearReward?: ClearReward;
  compatibleBossIds?: string[];
  bossSpawnTile?: number[];
  bossPortalTile?: number[];
  chestReward?: { chestTile: number[]; draftsOnOpen: number; draftPool: string; openInteractionRadiusPx: number };
  shopItems?: { slotTile: number[]; itemId: string; price: number }[];
  note?: string;
}
export interface RoomNode {
  id: string;
  order: number;
  gridPos: number[];
  roomType: RoomType;
  templateId: string;
  doors: Partial<Record<Dir, string>>;
}
export interface FloorGraph {
  id: string;
  gridSize: number[];
  roomCount: number;
  mainPath: string[];
  rooms: RoomNode[];
}
export interface BossSkillOp {
  op: 'fan' | 'ring' | 'charge' | 'summon';
  count?: number;
  angleDeg?: number;
  speed?: number;
  damage?: number;
  restSec: number;
  telegraphSec?: number;
  durationSec?: number;
  widthPx?: number;
  enemyId?: string;
  maxAliveSummons?: number;
}
export interface BossDef {
  id: string;
  name: string;
  floor: number;
  hp: number;
  speedPx: number;
  radiusPx: number;
  bodyContactDamage: boolean;
  spawnTile: number[];
  doorCloseDelaySec: number;
  phaseThresholdHpPct: number;
  phaseTransition: { trigger: { stat: string; cmp: string; value: number }; invulnSec: number; speedPxAfter: number; clearEnemyProjectiles: boolean };
  bossDeathReward: { gold: number; healHp: number; drafts: number; draftPool: string; activatePortal: boolean };
  phase1Loop: BossSkillOp[];
  phase2Loop: BossSkillOp[];
  summonEnemyId: string;
  summonMaxAlive: number;
}
export interface EliteVariant {
  hpMult: number;
  damageMult: number;
  radiusMult: number;
  speedMult: number;
  xp: number;
  bonusGold: number;
  guaranteedHealOrb: number;
  sameKindMaxPerWave: number;
  maxAliveEnemies: number;
  applicableBaseEnemiesF1: string[];
}
export interface BlessingDef {
  id: string;
  name: string;
  pool: string;
  rarity: string;
  rarityLabel: string;
  rarityTier: number;
  tags: string[];
  exclusiveGroup: string | null;
  maxStar: number;
  baseWeight: number;
  reqWeaponType: string;
  effects: Record<string, unknown>[];
}

const content = contentRaw as unknown as {
  schemaVersion: string;
  floor: number;
  eliteVariant: EliteVariant;
  bossF1: BossDef;
  blessings: BlessingDef[];
  templates: RoomTemplate[];
};
const flow = flowRaw as unknown as {
  flow: {
    roomGraphF1: FloorGraph;
    roomEnterAndDoors: {
      doorWidthTiles: number;
      doorWallTiles: Record<Dir, number[][]>;
      doorInnerTiles: Record<Dir, number[][]>;
      doorCenterPx: Record<Dir, number[]>;
      entryAnchorByRoom: Record<string, Partial<Record<Dir, { tile: number[]; px: number[] }>>>;
      transitionTrigger: string;
    };
    roomClear: {
      sequence: string[];
      normalRoomDrop: { bloodOrbChance: number; bloodOrbHealHp: number; draftsOnClear: number };
      eliteRoomDrop: { bloodOrbFromElite: number; bonusGoldFromElite: number; draftsOnClear: number; draftPool: string };
    };
    boss: {
      bossDeath: string[];
      bossDeathReward: { gold: number; healHp: number; drafts: number; draftPool: string; activatePortal: boolean; portalActivationDelaySec: number };
    };
    stairs: { asset: string; tile: number[]; rectPx: number[]; centerPx: number[]; activationDelaySec: number; interactionRadiusPx: number; blocking: boolean };
    victory: { shardsForF1Victory: string; trigger: string };
    death: { shardFormula: string; shardsForF1Death: string };
    restart: { steps: string[] };
  };
  blessingDraft: {
    triggerSources: { id: string; pool: string; countPerTrigger: number }[];
    choicesPerDraft: number;
    weightFormula: string;
    tagWeightStepPerOwned: number;
    tagWeightMultCap: number;
    archetypeGuarantee: { minOwnedDistinctTagCards: number; rule: string };
    filters: string[];
    fallbackCardId: string;
    decline: { rewardGold: number };
  };
};

export const CONTENT_SCHEMA = content.schemaVersion;
export const FLOOR = content.floor;
export const ROOM_GRAPH: FloorGraph = flow.flow.roomGraphF1;
export const ROOMS: readonly RoomNode[] = ROOM_GRAPH.rooms;
export const TEMPLATES: Record<string, RoomTemplate> = Object.fromEntries(content.templates.map((t) => [t.id, t]));
export const DOOR_WALL_TILES = flow.flow.roomEnterAndDoors.doorWallTiles;
export const DOOR_INNER_TILES = flow.flow.roomEnterAndDoors.doorInnerTiles;
export const DOOR_CENTER_PX = flow.flow.roomEnterAndDoors.doorCenterPx;
export const ROOM_CLEAR_RULES = flow.flow.roomClear;
export const BOSS_FLOW = flow.flow.boss;
export const STAIRS = flow.flow.stairs;
export const VICTORY_FLOW = flow.flow.victory;
export const DEATH_FLOW = flow.flow.death;
export const DRAFT_RULES = flow.blessingDraft;
export const ELITE = content.eliteVariant;
export const BOSS: BossDef = content.bossF1;
export const BLESSINGS: BlessingDef[] = content.blessings;

/**
 * 闪避冷却缩减的合计封顶：读 content-f1.json → c_dash_cd.effects[op=addPerStar, stat=dashCdReductionPct].groupCapWithMeta。
 * 该效果没有 `cap` 字段，封顶只写在 groupCapWithMeta；缺失即抛错，不在代码里另抄 0.4。
 */
export const DASH_CD_GROUP_CAP: number = (() => {
  const def = content.blessings.find((b) => b.id === 'c_dash_cd');
  if (!def) throw new Error('content-f1.json 缺少祝福 c_dash_cd');
  const eff = def.effects.find((e) => String(e.op) === 'addPerStar' && String(e.stat) === 'dashCdReductionPct');
  if (!eff) throw new Error('content-f1.json 缺少 c_dash_cd.effects[op=addPerStar, stat=dashCdReductionPct]');
  const v = eff.groupCapWithMeta;
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error('content-f1.json 缺少 c_dash_cd.groupCapWithMeta 数值');
  return v;
})();

export const DIRS: Dir[] = ['west', 'east', 'north', 'south'];

export function roomNode(id: string): RoomNode {
  const r = ROOMS.find((x) => x.id === id);
  if (!r) throw new Error(`flow-ui-f1.json 缺少房间节点: ${id}`);
  return r;
}
export function templateOfRoom(roomId: string): RoomTemplate {
  const node = roomNode(roomId);
  const t = TEMPLATES[node.templateId];
  if (!t) throw new Error(`content-f1.json 缺少房间模板: ${node.templateId}`);
  return t;
}

/** 模板格子的像素左上角 */
export function tileToPx(tx: number, ty: number): [number, number] {
  const ts = 16;
  return [tx * ts, 20 + ty * ts];
}
export function tileCenter(tx: number, ty: number): [number, number] {
  const ts = 16;
  return [tx * ts + 8, 20 + ty * ts + 8];
}

/** 模板中 S / E 格的位置（行,列） */
export function findTemplateTile(grid: string[], ch: string): [number, number] | null {
  for (let y = 0; y < grid.length; y++) {
    const x = grid[y].indexOf(ch);
    if (x >= 0) return [x, y];
  }
  return null;
}

/** 跨房落点：按 flow 的 entryAnchorRule 从模板 + doorInnerTiles 计算，并与 entryAnchorByRoom 交叉校验 */
export function entryAnchor(roomId: string, fromDir: Dir): { tile: [number, number]; px: [number, number] } {
  const tpl = templateOfRoom(roomId);
  const tiles = DOOR_INNER_TILES[fromDir];
  const first = tiles[0];
  const second = tiles[1];
  const ch = (t: number[]) => tpl.grid[t[1]]?.[t[0]] ?? '#';
  const chosen = ch(first) === '.' ? first : ch(second) === '.' ? second : first;
  const px = tileCenter(chosen[0], chosen[1]);
  const expected = flow.flow.roomEnterAndDoors.entryAnchorByRoom[roomId]?.[fromDir]?.px;
  if (expected && (expected[0] !== px[0] || expected[1] !== px[1])) {
    console.warn(`[content] ${roomId} ${fromDir} 锚点与 flow 表不一致: 计算 ${px} vs 表 ${expected}`);
  }
  return { tile: [chosen[0], chosen[1]], px };
}

/** 开局出生点：start_01 模板 S 格中心 */
export function startSpawn(): [number, number] {
  const tpl = TEMPLATES['start_01'];
  const s = findTemplateTile(tpl.grid, 'S');
  if (!s) throw new Error('start_01 模板缺少 S 出生点');
  return tileCenter(s[0], s[1]);
}

/** 战斗房：normal / elite / boss */
export function isCombatRoom(roomId: string): boolean {
  const rt = roomNode(roomId).roomType;
  return rt === 'normal' || rt === 'elite' || rt === 'boss';
}

/** 内空矩形（玩家中心进入即触发关门预警）：x∈[16,304), y∈[36,164) */
export const INNER_RECT = { xMin: 16, xMax: 304, yMin: 36, yMax: 164 };

export function templateWave(tpl: RoomTemplate, waveIndex: number): WaveDef | undefined {
  return tpl.waves.find((w) => w.waveIndex === waveIndex);
}

/** 首波（onRoomEnterDoorLocked）的触发延迟即关门预警时长 0.6s（同源于 waves[0].trigger.delaySec） */
export function doorWarningSec(tpl: RoomTemplate): number {
  const w = tpl.waves.find((w) => w.trigger.type === 'onRoomEnterDoorLocked');
  if (!w || typeof w.trigger.delaySec !== 'number') throw new Error(`模板 ${tpl.id} 缺少 onRoomEnterDoorLocked 波次或 delaySec`);
  return w.trigger.delaySec;
}

/** 敌人 ID 必须在 tuning-v0.1.json 中存在（由 tuning.ts 的 getEnemyTuning 抛错兜底） */
export function validateContent(enemyIds: Set<string>, blessingIds: Set<string>, bossId: string): string[] {
  const errors: string[] = [];
  for (const t of content.templates) {
    if (t.grid.length !== 10 || t.grid.some((r) => r.length !== 20)) errors.push(`${t.id}: 网格不是 20×10`);
    for (const ch of t.grid.join('')) if (!'#.SEXCM'.includes(ch)) errors.push(`${t.id}: 未知图例字符 ${ch}`);
    for (const w of t.waves) {
      for (const sp of w.spawns) {
        if (!enemyIds.has(sp.enemyId)) errors.push(`${t.id} wave${w.waveIndex}: 未知敌人 ${sp.enemyId}`);
        if (sp.positions.length !== sp.count) errors.push(`${t.id} wave${w.waveIndex}: ${sp.enemyId} 位置数与 count 不符`);
        for (const [c, r] of sp.positions) {
          if (t.grid[r]?.[c] !== 'X') errors.push(`${t.id} wave${w.waveIndex}: ${sp.enemyId} 位置 (${c},${r}) 不是 X 刷怪格`);
        }
      }
    }
  }
  if (content.bossF1.id !== bossId) errors.push(`bossF1.id ${content.bossF1.id} 与 flow.bossId ${bossId} 不一致`);
  for (const b of content.blessings) if (!blessingIds.has(b.id)) errors.push(`祝福 ${b.id} 不在 tuning.blessings 中`);
  if (content.blessings.length !== blessingIds.size) errors.push(`祝福数量不一致: content ${content.blessings.length} vs tuning ${blessingIds.size}`);
  for (const r of ROOMS) {
    if (!TEMPLATES[r.templateId]) errors.push(`房间 ${r.id} 模板 ${r.templateId} 不存在`);
    for (const d of DIRS) {
      const nb = r.doors[d];
      if (nb && !ROOM_GRAPH.rooms.some((x) => x.id === nb)) errors.push(`房间 ${r.id} 门 ${d} 指向不存在的 ${nb}`);
      if (nb) {
        const tpl = TEMPLATES[r.templateId];
        const anyFloor = DOOR_INNER_TILES[d].some((t) => tpl.grid[t[1]]?.[t[0]] === '.');
        if (!anyFloor) errors.push(`房间 ${r.id} 方向 ${d} 没有可站立锚点`);
      }
    }
  }
  return errors;
}
