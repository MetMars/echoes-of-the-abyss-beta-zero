/**
 * 祝福效果引擎（数据源：docs/design/content-f1.json 的 blessings[].effects / tags / exclusiveGroup / rarity / maxStar / baseWeight）。
 * 所有数值都从效果条目里读，不在代码里另抄一份。
 */
import { BLESSINGS, DRAFT_RULES, type BlessingDef } from './content';

export interface OwnedBlessing {
  id: string;
  star: number;
}

export interface BlessingStats {
  damagePct: number;
  attackSpeedPct: number;
  moveSpeedPct: number;
  maxHpFlat: number;
  critChanceAdd: number;
  critMultAdd: number;
  dashCdReductionPct: number;
  magnetRadiusFlat: number;
  extraGoldChance: number;
  extraGold: number;
  projectilePierceAdd: number;
  multishotStar: number;
  burnStar: number;
  frostStar: number;
  pyroCore: boolean;
  cryoCore: boolean;
  vampStar: number;
  swordWaveStar: number;
  dashBlastStar: number;
  dashSlashStar: number;
  berserkStar: number;
  echoStar: number;
}

const BY_ID: Record<string, BlessingDef> = Object.fromEntries(BLESSINGS.map((b) => [b.id, b]));
export const BLESSING_BY_ID = BY_ID;

export function emptyStats(): BlessingStats {
  return {
    damagePct: 0, attackSpeedPct: 0, moveSpeedPct: 0, maxHpFlat: 0, critChanceAdd: 0, critMultAdd: 0,
    dashCdReductionPct: 0, magnetRadiusFlat: 0, extraGoldChance: 0, extraGold: 0, projectilePierceAdd: 0,
    multishotStar: 0, burnStar: 0, frostStar: 0, pyroCore: false, cryoCore: false, vampStar: 0,
    swordWaveStar: 0, dashBlastStar: 0, dashSlashStar: 0, berserkStar: 0, echoStar: 0,
  };
}

const num = (v: unknown, label: string): number => {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`content-f1.json 祝福字段缺失: ${label}`);
  return v;
};

/**
 * 汇总已持有祝福的全部生效数值。
 * @param hpPct 当前生命百分比（0..1），用于 r_berserk 的条件加成
 */
export function computeBlessingStats(owned: readonly OwnedBlessing[], hpPct: number): BlessingStats {
  const s = emptyStats();
  let critChanceAdd = 0;
  let dashCd = 0;
  let berserkDamage = 0;
  let berserkSpeed = 0;
  for (const o of owned) {
    const def = BY_ID[o.id];
    if (!def) continue;
    const star = Math.max(0, Math.min(def.maxStar, o.star));
    if (star <= 0) continue;
    for (const ef of def.effects) {
      const timing = String(ef.timing);
      const op = String(ef.op);
      if (timing === 'stat') {
        switch (op) {
          case 'addPerStar': {
            const stat = String(ef.stat);
            const per = num(ef.perStar, `${def.id}.${stat}.perStar`);
            // 封顶优先读效果自带的 cap，其次读与祭坛加成合计的 groupCapWithMeta（c_dash_cd 只有这个字段）
            const cap = typeof ef.cap === 'number'
              ? ef.cap
              : typeof ef.groupCapWithMeta === 'number'
                ? ef.groupCapWithMeta
                : Infinity;
            if (stat === 'damagePct') s.damagePct += per * star;
            else if (stat === 'attackSpeedPct') s.attackSpeedPct += per * star;
            else if (stat === 'moveSpeedPct') s.moveSpeedPct += per * star;
            else if (stat === 'maxHpFlat') s.maxHpFlat += per * star;
            else if (stat === 'critChance') critChanceAdd = Math.min(cap, critChanceAdd + per * star);
            else if (stat === 'critMultAdd') s.critMultAdd += per * star;
            else if (stat === 'dashCdReductionPct') dashCd = Math.min(cap, dashCd + per * star);
            else if (stat === 'pickupMagnetRadiusFlat') s.magnetRadiusFlat += per * star;
            else if (stat === 'projectilePierceAdd') s.projectilePierceAdd += per * star;
            else throw new Error(`content-f1.json 祝福效果未实现: ${def.id}.${op}.${stat}`);
            break;
          }
          default:
            throw new Error(`content-f1.json 祝福 stat 操作未实现: ${def.id}.${op}`);
        }
      } else if (timing === 'onDraftOrUpgrade') {
        // 即时效果在 acquire 时结算（见 instantEffects）
      } else if (timing === 'onKill' && op === 'counterHeal') {
        s.vampStar = star;
      } else if (timing === 'onNormalMobGoldDrop' && op === 'chanceExtraGold') {
        s.extraGoldChance = num(ef.chancePerStar, `${def.id}.chancePerStar`) * star;
        s.extraGold = num(ef.extraGold, `${def.id}.extraGold`);
      } else if (timing === 'onWeaponHit' && op === 'applyBurn') {
        s.burnStar = star;
      } else if (timing === 'onWeaponHit' && op === 'applySlow') {
        s.frostStar = star;
      } else if (timing === 'onWeaponHit' && op === 'chainHitBonusDamage') {
        s.echoStar = star;
      } else if (timing === 'projectilePattern' && op === 'multishotFan') {
        s.multishotStar = star;
      } else if (timing === 'onMeleeSwing' && op === 'spawnWaveProjectile') {
        s.swordWaveStar = star;
      } else if (timing === 'onDashEnd' && op === 'delayedExplosion') {
        s.dashBlastStar = star;
      } else if (timing === 'onDashActiveFrames' && op === 'pathDamage') {
        s.dashSlashStar = star;
      } else if (timing === 'passiveBurnRule' && op === 'burnCoreModify') {
        s.pyroCore = true;
      } else if (timing === 'passiveSlowRule' && op === 'slowMultiplier') {
        s.cryoCore = true;
      } else if (timing === 'conditionalStat' && op === 'addConditionalStats') {
        s.berserkStar = star;
        const cond = ef.condition as { stat: string; cmp: string; value: number };
        if (cond.stat !== 'currentHpPct' || cond.cmp !== 'lt') throw new Error(`content-f1.json 条件未实现: ${def.id}`);
        if (hpPct < cond.value) {
          const bonuses = ef.bonusByStar as { damagePct?: number; attackSpeedPct?: number }[];
          const b = bonuses[star - 1] ?? bonuses[bonuses.length - 1];
          berserkDamage += num(b.damagePct, `${def.id}.bonusByStar.damagePct`);
          berserkSpeed += num(b.attackSpeedPct, `${def.id}.bonusByStar.attackSpeedPct`);
        }
      } else if (
        timing === 'onBurningEnemyKilled' || timing === 'onEnemyHpDropBelowPct' || timing === 'onDraftOrUpgrade'
      ) {
        // 触发式效果在场景对应时点结算（见 scene 中的 flameExplosion / cryoShatter / instantEffects）
      } else {
        throw new Error(`content-f1.json 祝福效果未实现: ${def.id} ${timing}/${op}`);
      }
    }
  }
  s.critChanceAdd = critChanceAdd;
  s.dashCdReductionPct = dashCd;
  s.damagePct += berserkDamage;
  s.attackSpeedPct += berserkSpeed;
  return s;
}

/** 获得祝福时的即时效果（onDraftOrUpgrade）：返回 {maxHpAdd, heal} 交给场景结算 */
export function instantEffects(id: string, star: number): { maxHpAdd: number; heal: number } {
  const def = BY_ID[id];
  let maxHpAdd = 0;
  let heal = 0;
  if (!def) return { maxHpAdd, heal };
  for (const ef of def.effects) {
    if (ef.timing !== 'onDraftOrUpgrade') continue;
    if (ef.op === 'healFlat') heal += num(ef.hp, `${id}.hp`);
    else if (ef.op === 'grantMaxHpAndHeal') {
      maxHpAdd += num(ef.maxHpAdd, `${id}.maxHpAdd`);
      heal += num(ef.healHp, `${id}.healHp`);
    } else throw new Error(`content-f1.json 祝福即时效果未实现: ${id}.${String(ef.op)}`);
  }
  void star;
  return { maxHpAdd, heal };
}

export interface AcquireResult {
  ok: boolean;
  reason: string;
  owned: OwnedBlessing[];
}

/** 获得/升星一张祝福；互斥组已有其他卡时拒绝（互斥组不会同时生效） */
export function acquireBlessing(owned: readonly OwnedBlessing[], id: string, star = 1): AcquireResult {
  const def = BY_ID[id];
  if (!def) return { ok: false, reason: `未知祝福 ID: ${id}`, owned: owned.map((o) => ({ ...o })) };
  if (def.exclusiveGroup) {
    const conflict = owned.find((o) => o.id !== id && BY_ID[o.id]?.exclusiveGroup === def.exclusiveGroup);
    if (conflict) return { ok: false, reason: `互斥组 ${def.exclusiveGroup} 已被 ${conflict.id} 占用`, owned: owned.map((o) => ({ ...o })) };
  }
  const next = owned.map((o) => ({ ...o }));
  const cur = next.find((o) => o.id === id);
  if (cur) {
    if (cur.star >= def.maxStar) return { ok: false, reason: `${id} 已满星`, owned: next };
    cur.star = Math.min(def.maxStar, cur.star + star);
  } else {
    next.push({ id, star: Math.min(def.maxStar, star) });
  }
  return { ok: true, reason: '', owned: next };
}

export function ownedTagCount(owned: readonly OwnedBlessing[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const o of owned) {
    const def = BY_ID[o.id];
    if (!def) continue;
    for (const t of def.tags) counts[t] = (counts[t] ?? 0) + 1;
  }
  return counts;
}

/** 某祝福当前星级下每条效果的数值（调试快照用） */
export function describeBlessing(o: OwnedBlessing): Record<string, unknown> {
  const def = BY_ID[o.id];
  if (!def) return {};
  return {
    id: o.id, name: def.name, star: o.star, pool: def.pool, rarity: def.rarity, tags: def.tags, exclusiveGroup: def.exclusiveGroup,
  };
}

/**
 * 按 flow.blessingDraft 的规则抽 3 张候选：单池、按 baseWeight × 标签倾斜加权、无放回；
 * 过滤满星/武器类型不符/互斥组已占用；流派保底；不足 3 张用 f_life_crystal 补位。
 */
export function drawDraftChoices(
  owned: readonly OwnedBlessing[], pool: string, weaponType: string, rng: () => number,
): string[] {
  const counts = ownedTagCount(owned);
  const occupiedGroups = new Set(owned.map((o) => BY_ID[o.id]?.exclusiveGroup).filter((g): g is string => Boolean(g)));
  const eligible = BLESSINGS.filter((b) => {
    if (b.pool !== pool) return false;
    if (b.baseWeight <= 0 || b.id === DRAFT_RULES.fallbackCardId) return false;
    const own = owned.find((o) => o.id === b.id);
    if (own && own.star >= b.maxStar) return false;
    if (b.reqWeaponType !== 'any' && b.reqWeaponType !== weaponType) return false;
    if (b.exclusiveGroup && occupiedGroups.has(b.exclusiveGroup)) return false;
    return true;
  });
  const weightOf = (b: BlessingDef): number => {
    let mult = 1;
    for (const t of b.tags) mult *= 1 + DRAFT_RULES.tagWeightStepPerOwned * (counts[t] ?? 0);
    return b.baseWeight * Math.min(DRAFT_RULES.tagWeightMultCap, mult);
  };
  const remaining = eligible.slice();
  const picks: string[] = [];
  const n = DRAFT_RULES.choicesPerDraft;
  while (picks.length < n && remaining.length > 0) {
    let total = 0;
    for (const b of remaining) total += weightOf(b);
    let roll = rng() * total;
    let idx = remaining.length - 1;
    for (let i = 0; i < remaining.length; i++) {
      roll -= weightOf(remaining[i]);
      if (roll < 0) { idx = i; break; }
    }
    picks.push(remaining[idx].id);
    remaining.splice(idx, 1);
  }
  // 流派保底：已持有某标签 >= 2 张不同卡，但 3 张里没有任何一张带该标签 → 换掉权重最低的非该标签卡
  const minOwned = DRAFT_RULES.archetypeGuarantee.minOwnedDistinctTagCards;
  const guaranteeTags = Object.keys(counts).filter((t) => counts[t] >= minOwned).sort((a, b) => counts[b] - counts[a] || a.localeCompare(b));
  if (guaranteeTags.length > 0 && picks.length > 0) {
    const tag = guaranteeTags[0];
    const hasTag = picks.some((id) => BY_ID[id]?.tags.includes(tag));
    if (!hasTag) {
      // flow.blessingDraft.archetypeGuarantee.rule：保底候选中「按权重随机取 1 张」
      const cands = remaining.filter((b) => b.tags.includes(tag));
      let repl: BlessingDef | undefined;
      if (cands.length > 0) {
        let cTotal = 0;
        for (const b of cands) cTotal += weightOf(b);
        let cRoll = rng() * cTotal;
        repl = cands[cands.length - 1];
        for (let i = 0; i < cands.length; i++) {
          cRoll -= weightOf(cands[i]);
          if (cRoll < 0) { repl = cands[i]; break; }
        }
      }
      if (repl) {
        let lowest = -1;
        for (let i = 0; i < picks.length; i++) {
          const b = BY_ID[picks[i]];
          if (b.tags.includes(tag)) continue;
          if (lowest < 0 || weightOf(b) < weightOf(BY_ID[picks[lowest]])) lowest = i;
        }
        if (lowest >= 0) picks[lowest] = repl.id;
      }
    }
  }
  while (picks.length < n) picks.push(DRAFT_RULES.fallbackCardId);
  return picks;
}
