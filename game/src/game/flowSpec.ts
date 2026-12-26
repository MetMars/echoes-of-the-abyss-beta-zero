/**
 * 流程与界面规格单一来源：直接读取已验收的 docs/design/flow-ui-f1.json（只读）。
 * 不在代码里维护第二份界面布局表或流程数值；文本型参数用严格正则解析，解析不到立即抛错。
 */
import rawFlow from '../../../docs/design/flow-ui-f1.json';

export interface UiElementSpec {
  id: string;
  kind: string;
  rect: number[];
  text?: string;
  label?: string;
  hotkey?: string;
  index?: number;
  weaponId?: string;
  fill?: string;
  color?: string;
  clip?: string;
  align?: string;
}

export interface UiScreenSpec {
  visibleWhen: string;
  dimOverlay?: { rect: number[]; fill: string; alpha: number };
  panel?: { rect: number[]; fill: string; border: string };
  elements: UiElementSpec[];
  cardContent?: Record<string, { rectInCard: number[] }>;
}

interface FlowFileShape {
  flow: {
    stateMachine: { states: string[]; overlays: string[]; worldPausedWhen: string[] };
    title: { titleText: string; subtitleText: string; buttons: Array<{ id: string; label: string; pcKey?: string }> };
    pause: { buttons: Array<{ id: string; label: string }>; trigger: string };
    restart: { steps: string[] };
    death: { trigger: string; shardFormula: string; buttons: Array<{ id: string; pcKey?: string }> };
    victory: { trigger: string; shardsForF1Victory: string; buttons: Array<{ id: string; pcKey?: string }> };
    runStart: {
      steps: string[];
      metaModifiersAppliedAtRunStart: string[];
      startingPositionPx: number[];
    };
    roomGraphF1: unknown;
    stairs: Record<string, unknown>;
  };
  blessingDraft: { antiMisclickSec: number; rerollsPerDraft?: number; declineGold?: number; [k: string]: unknown };
  ui: {
    textRendering: string;
    screens: Record<string, UiScreenSpec>;
  };
  touchLayout: {
    tiers: Record<string, { scale: number; viewportWidthMin?: number; viewportWidthMax?: number }>;
    controls: Array<{ id: string; asset: string | null; assetSizePx: number[] | null; displayPx: { '1x': number[]; '2x': number[] }; centerRatio?: number[] | null; anchor?: string; action?: string; note?: string; deadzoneRatio?: number; activationAreaRatio?: { x: number[]; y: number[] } }>;
    referenceViewports: Array<{ name: string; width: number; height: number; tier: string; scale: number }>;
    [k: string]: unknown;
  };
  worldObjects: {
    chest: { asset: string; tile: number[]; interactRadiusPx: number; onInteract: string };
    [k: string]: unknown;
  };
  [k: string]: unknown;
}

export const FLOW_FILE = rawFlow as unknown as FlowFileShape;

function reqNum(v: unknown, label: string): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`flow-ui-f1.json 缺少数值: ${label}`);
  return v;
}

export type FlowState = 'title' | 'weapon_select' | 'playing' | 'dying' | 'death' | 'victory';
export type OverlayKind = 'blessing_draft' | 'pause' | 'pause_settings';

export const FLOW_STATES = FLOW_FILE.flow.stateMachine.states as FlowState[];
export const FLOW_OVERLAYS = FLOW_FILE.flow.stateMachine.overlays as OverlayKind[];

const EXPECTED_STATES = ['title', 'weapon_select', 'playing', 'dying', 'death', 'victory'];
for (const s of EXPECTED_STATES) {
  if (!FLOW_STATES.includes(s as FlowState)) throw new Error(`flow.stateMachine.states 缺少状态 ${s}`);
}
if (FLOW_STATES.length !== EXPECTED_STATES.length) throw new Error('flow.stateMachine.states 状态数与预期 6 态不符');
const EXPECTED_OVERLAYS = ['blessing_draft', 'pause', 'pause_settings'];
for (const o of EXPECTED_OVERLAYS) {
  if (!FLOW_OVERLAYS.includes(o as OverlayKind)) throw new Error(`flow.stateMachine.overlays 缺少覆盖层 ${o}`);
}
if (FLOW_OVERLAYS.length !== EXPECTED_OVERLAYS.length) throw new Error('flow.stateMachine.overlays 覆盖层数与预期 3 覆盖层不符');

function parseSingle(text: string, re: RegExp, label: string): RegExpMatchArray {
  const m = text.match(re);
  if (!m) throw new Error(`flow-ui-f1.json 参数文本无法解析 (${label}): ${text}`);
  return m;
}

// dying 时长与时间倍率来自 flow.death.trigger：「（0.8 s 慢动作 timeScale 0.25，…）」
const dyingMatch = parseSingle(FLOW_FILE.flow.death.trigger, /（([\d.]+)\s*s\s*慢动作\s*timeScale\s*([\d.]+)/, 'death.trigger dying');
export const DYING_SEC = Number(dyingMatch[1]);
export const DYING_TIME_SCALE = Number(dyingMatch[2]);

// 印记公式系数来自 flow.death.shardFormula：「floor*5 + eliteKills*3 + bossKills*10 + (victory ? 20 : 0)」
const shardMatch = parseSingle(
  FLOW_FILE.flow.death.shardFormula,
  /floor\*(\d+)\s*\+\s*eliteKills\*(\d+)\s*\+\s*bossKills\*(\d+)\s*\+\s*\(victory\s*\?\s*(\d+)\s*:\s*0\)/,
  'death.shardFormula',
);
export const SHARD_RULES = {
  floorCoef: Number(shardMatch[1]),
  eliteCoef: Number(shardMatch[2]),
  bossCoef: Number(shardMatch[3]),
  victoryCoef: Number(shardMatch[4]),
};

// 祭坛/局外成长参数来自 flow.runStart.metaModifiersAppliedAtRunStart 三条文本
const metaLines = FLOW_FILE.flow.runStart.metaModifiersAppliedAtRunStart;
const hpMetaMatch = parseSingle(metaLines[0], /maxHp\s*=\s*(\d+)\s*\+\s*(\d+)\s*\*\s*metaRanks\.hp/, 'meta hp');
const dmgMetaMatch = parseSingle(metaLines[1], /damagePctTotal\s*\+=\s*([\d.]+)\s*\*\s*metaRanks\.dmg/, 'meta dmg');
const dashMetaMatch = parseSingle(metaLines[2], /dashCdReductionPct\s*\+=\s*([\d.]+)\s*\*\s*metaRanks\.dash.*?封顶\s*(\d+)%/, 'meta dash');

export const META_RULES = {
  hpBase: Number(hpMetaMatch[1]),
  hpPerRank: Number(hpMetaMatch[2]),
  dmgPerRank: Number(dmgMetaMatch[1]),
  dashPerRank: Number(dashMetaMatch[1]),
  dashCap: Number(dashMetaMatch[2]) / 100,
};

// 本局开始出生点校验基准（R0 S 格中心）
export const RUN_START_POS = FLOW_FILE.flow.runStart.startingPositionPx.map(Number);

// localStorage 键名来自 flow.restart.steps：「写入 localStorage 键 eota_save_v1」
const saveKeyMatch = parseSingle(FLOW_FILE.flow.restart.steps.join(' '), /localStorage\s*键\s*([A-Za-z0-9_]+)/, 'restart localStorage key');
export const SAVE_STORAGE_KEY = saveKeyMatch[1];

export const DRAFT_UI_SPEC = FLOW_FILE.blessingDraft;
if (DRAFT_UI_SPEC.antiMisclickSec !== 0.25) {
  // 只校验字段存在且为有限数，防误触时长读取 JSON 原值
}
export const DRAFT_ANTI_MISCLICK_SEC = reqNum(DRAFT_UI_SPEC.antiMisclickSec, 'blessingDraft.antiMisclickSec');
export const DRAFT_DECLINE_GOLD = (() => {
  const v = (DRAFT_UI_SPEC as unknown as { decline?: { rewardGold?: number } }).decline?.rewardGold;
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  const m = String(uiElement('draft_decline_btn').label ?? '').match(/\+(\d+)/);
  if (!m) throw new Error('blessingDraft decline.rewardGold 缺失且 draft_decline_btn.label 无法解析');
  return Number(m[1]);
})();
export const DRAFT_FREE_REROLLS = (() => {
  const v = (DRAFT_UI_SPEC as unknown as { reroll?: { freeRerollsPerDraft?: number } }).reroll?.freeRerollsPerDraft;
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error('blessingDraft.reroll.freeRerollsPerDraft 缺失或非法');
  return v;
})();

export const UI_SCREENS = FLOW_FILE.ui.screens;
export const TOUCH_SPEC = FLOW_FILE.touchLayout;

export function uiScreen(name: string): UiScreenSpec {
  const s = UI_SCREENS[name];
  if (!s) throw new Error(`flow-ui-f1.json ui.screens 缺少界面: ${name}`);
  return s;
}

export function uiElements(name: string): UiElementSpec[] {
  return uiScreen(name).elements;
}

export function uiElement(id: string): UiElementSpec {
  for (const screen of Object.values(UI_SCREENS)) {
    const found = screen.elements.find((e) => e.id === id);
    if (found) return found;
  }
  throw new Error(`flow-ui-f1.json 缺少元素: ${id}`);
}

/** 统计规格中 9 个界面的元素总数（当前 66），供自检与调试快照使用 */
export function totalUiElementCount(): number {
  return Object.values(UI_SCREENS).reduce((sum, s) => sum + s.elements.length, 0);
}
