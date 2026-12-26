/**
 * 流程与界面渲染 / 命中层（#10）：9 个界面与 66 个元素的 rect 全部来自 docs/design/flow-ui-f1.json
 * （经 flowSpec.ts 读取），不在代码里另写第二份界面坐标表。
 * - HUD / Boss 血条 / 祝福三选一 / 暂停 / 设置 / 死亡 / 胜利 / 初始武器选择 / 标题按 flowState 与 overlay 绘制；
 * - 深渊祭坛（flow 按钮入口）为程序绘制模态面板，复用 pause.panel 的 rect，不写回流程状态机。
 */
import { uiElements, uiScreen, META_RULES } from './flowSpec';
import { BLESSING_BY_ID } from './blessings';
import { ROOMS, type BlessingDef } from './content';
import { getWeaponTuning, xpNeededToAdvance } from './tuning';
import { iconUrl, type SpriteBank } from './assets';
import type { SaveData } from './persistence';
import { altarUpgradeCost, altarMaxRank, type MetaKey } from './persistence';
import { DRAFT_DECLINE_GOLD } from './flowSpec';
import { FLOOR } from './content';
import type { GameScene } from './scene';

export interface ClickTarget {
  id: string;
  kind: string;
  rect: number[];
  hitRect: number[];
  enabled: boolean;
  index?: number;
  weaponId?: string;
}

/** 祭坛按钮面板 rect 为程序自定占位（flow-ui-f1.json 9 屏不含祭坛面板；按钮 rect 锚定在复用的 pause.panel 内） */
export const ALTAR_PANEL_PLACEHOLDER_NOTE = '程序自定占位';

export const uiViewState = {
  touchMode: false,
  altarOpen: false,
  /** 设置面板的返回目标：'title'（从标题进入）或 'pause'（从暂停进入）；null 表示未打开设置 */
  settingsReturnTo: null as 'title' | 'pause' | null,
  selectedWeaponIndex: 0,
  save: null as SaveData | null,
  lastMousePos: { x: -100, y: -100 },
};

const iconImages = new Map<string, HTMLImageElement>();

function iconImage(blessingId: string): HTMLImageElement | undefined {
  const url = iconUrl(blessingId);
  if (!url) return undefined;
  let img = iconImages.get(blessingId);
  if (!img) {
    img = new Image();
    img.src = url;
    iconImages.set(blessingId, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : undefined;
}

export function activeScreens(scene: GameScene): string[] {
  if (scene.flowState === 'title') {
    return scene.overlay === 'pause_settings' ? ['pauseSettings'] : ['title'];
  }
  if (scene.flowState === 'weapon_select') return ['weaponSelect'];
  if (scene.flowState === 'death') return ['death'];
  if (scene.flowState === 'victory') return ['victory'];
  if (scene.overlay === 'blessing_draft') return ['blessingDraft'];
  if (scene.overlay === 'pause') return ['pause'];
  if (scene.overlay === 'pause_settings') return ['pauseSettings'];
  const list = ['hud'];
  if (scene.bossFightActive) list.push('bossHud');
  return list;
}

/** 设置面板当前生效的返回目标：只有「从标题进入且仍在标题态」才算 'title'，其余按 'pause' */
export function settingsReturnTarget(scene: GameScene): 'title' | 'pause' {
  return uiViewState.settingsReturnTo === 'title' && scene.flowState === 'title' ? 'title' : 'pause';
}

/** 设置面板返回按钮文案：'title' 显示「返回标题」，否则取规格 pauseSettings.settings_back_btn 的 label（不另写第二份文案） */
export function settingsBackLabel(scene: GameScene): string {
  if (settingsReturnTarget(scene) === 'title') return '返回标题';
  const el = uiElements('pauseSettings').find((e) => e.id === 'settings_back_btn');
  if (!el) throw new Error('flow-ui-f1.json 缺少 pauseSettings.settings_back_btn');
  return el.label ?? el.text ?? '';
}

export const ALTAR_BUTTONS = [
  { key: 'hp', id: 'altar_up_hp', rect: [80, 48, 160, 18] },
  { key: 'dmg', id: 'altar_up_dmg', rect: [80, 72, 160, 18] },
  { key: 'dash', id: 'altar_up_dash', rect: [80, 96, 160, 18] },
  { close: true, id: 'altar_close', rect: [110, 120, 100, 20] },
] as const;

export function clickableTargets(scene: GameScene): ClickTarget[] {
  if (uiViewState.altarOpen) {
    return ALTAR_BUTTONS.map((b) => {
      const rect = [...b.rect];
      return { id: b.id, kind: 'button', rect, hitRect: rect, enabled: true };
    });
  }
  const out: ClickTarget[] = [];
  for (const s of activeScreens(scene)) {
    for (const el of uiElements(s)) {
      if (el.kind === 'card' || el.kind === 'button') {
        let enabled = true;
        if (el.id === 'draft_reroll_btn') enabled = Boolean(scene.draftSession && scene.draftSession.rerollLeft > 0 && scene.canChooseDraft);
        if (el.id === 'draft_decline_btn') enabled = scene.canChooseDraft;
        const rect = [...el.rect];
        out.push({ id: el.id, kind: el.kind, rect, hitRect: rect, enabled, index: el.index, weaponId: el.weaponId });
      }
      if (el.id === 'hud_pause_icon') {
        // 视觉 rect 取自规格；触控热区以规格 rect 水平中心为锚点扩为 24×20（顶边贴屏顶）
        const cx = Math.round(el.rect[0] + el.rect[2] / 2);
        out.push({ id: el.id, kind: 'iconButton', rect: [...el.rect], hitRect: [cx - 12, 0, 24, 20], enabled: true });
      }
    }
  }
  return out;
}

export function pointInRect(x: number, y: number, r: number[]): boolean {
  return x >= r[0] && y >= r[1] && x <= r[0] + r[2] && y <= r[1] + r[3];
}

/** 返回命中的最上层目标（卡片/按钮按 spec 顺序，后画者优先） */
export function hitTestUi(scene: GameScene, x: number, y: number): ClickTarget | null {
  const list = clickableTargets(scene);
  for (let i = list.length - 1; i >= 0; i--) {
    const t = list[i];
    if (t.enabled && pointInRect(x, y, t.hitRect)) return t;
  }
  return null;
}

type DrawTextFn = (text: string, x: number, y: number, color: string, scale: number) => void;

function drawUiText(
  ctx: CanvasRenderingContext2D,
  text: string,
  rect: number[],
  color = '#f4f6fb',
  align: 'left' | 'center' = 'left',
  maxFontPx = 7,
): void {
  const [x, y, w, h] = rect;
  let size = Math.min(maxFontPx, Math.max(5, h - 1));
  ctx.save();
  ctx.font = `${size}px "Microsoft YaHei", "PingFang SC", sans-serif`;
  const measured = ctx.measureText(text).width;
  if (measured > w - 2 && measured > 0) {
    size = Math.max(4.5, Math.floor(size * ((w - 2) / measured) * 10) / 10);
    ctx.font = `${size}px "Microsoft YaHei", "PingFang SC", sans-serif`;
  }
  ctx.fillStyle = color;
  ctx.textBaseline = 'middle';
  ctx.textAlign = align;
  const tx = align === 'center' ? x + w / 2 : x + 2;
  ctx.fillText(text, Math.round(tx), Math.round(y + h / 2));
  ctx.restore();
}

function drawButtonBox(
  ctx: CanvasRenderingContext2D,
  rect: number[],
  label: string,
  enabled = true,
  hovered = false,
): void {
  const [x, y, w, h] = rect;
  ctx.fillStyle = enabled ? (hovered ? '#2b3a5c' : '#1e2640') : '#14182a';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = enabled ? (hovered ? '#ffd166' : '#5f6b9c') : '#353d5c';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  drawUiText(ctx, label, rect, enabled ? '#f4f6fb' : '#7f89ab', 'center', 7);
}

function drawPanel(ctx: CanvasRenderingContext2D, screenName: string): void {
  const spec = uiScreen(screenName);
  if (spec.dimOverlay) {
    ctx.save();
    ctx.globalAlpha = spec.dimOverlay.alpha;
    ctx.fillStyle = spec.dimOverlay.fill;
    ctx.fillRect(spec.dimOverlay.rect[0], spec.dimOverlay.rect[1], spec.dimOverlay.rect[2], spec.dimOverlay.rect[3]);
    ctx.restore();
  }
  if (spec.panel) {
    const [x, y, w, h] = spec.panel.rect;
    ctx.fillStyle = spec.panel.fill;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = spec.panel.border;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }
}

function fmtTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function ownedStar(scene: GameScene, id: string): number {
  return scene.blessings.find((b) => b.id === id)?.star ?? 0;
}

/** 直接用 content-f1.json 的 effects 生成简述（最多 2 条），不维护第二份祝福文案表 */
function blessingSummary(def: BlessingDef, nextStar: number): string {
  const parts: string[] = [];
  for (const ef of (def.effects as Array<Record<string, unknown>>).slice(0, 2)) {
    const stat = String(ef.stat ?? ef.op ?? '');
    const perStar = typeof ef.perStar === 'number' ? ef.perStar : (typeof ef.value === 'number' ? ef.value : undefined);
    if (perStar !== undefined) {
      const val = Math.abs(perStar) >= 1 && perStar % 1 !== 0 ? Number((perStar * nextStar).toFixed(2)) : (Math.abs(perStar) < 1 ? Math.round(perStar * nextStar * 100) : Math.round(perStar * nextStar));
      const unit = Math.abs(perStar) < 1 ? '%' : '';
      parts.push(`${stat}${val > 0 ? '+' : ''}${val}${unit}`);
    } else {
      parts.push(`${stat} Lv.${nextStar}`);
    }
  }
  return parts.join(' / ') || `${def.rarityLabel}祝福`;
}

function drawHudBar(ctx: CanvasRenderingContext2D, sprites: SpriteBank, scene: GameScene, drawText: DrawTextFn): void {
  ctx.fillStyle = '#0b0d17';
  ctx.fillRect(0, 0, 320, 20);
  ctx.fillStyle = '#2c3252';
  ctx.fillRect(0, 19, 320, 1);

  const els = uiElements('hud');
  const byId = (id: string) => els.find((e) => e.id === id)!;
  const drawElInOrder = (id: string) => {
    const el = byId(id);
    const [x, y, w, h] = el.rect;
    const ratio = Math.max(0, Math.min(1, scene.player.hp / Math.max(1, scene.player.maxHp)));
    switch (id) {
      case 'hud_hp_fill': {
        const img = sprites.get('hp_fill');
        const fw = Math.round(w * ratio);
        if (fw > 0) {
          if (img) ctx.drawImage(img, 0, 0, fw, 10, x, y, fw, h);
          else { ctx.fillStyle = '#d94f4f'; ctx.fillRect(x, y, fw, h); }
        }
        break;
      }
      case 'hud_hp_frame': {
        const img = sprites.get('hp_frame');
        if (img) ctx.drawImage(img, x, y, w, h);
        else { ctx.strokeStyle = '#c8d4e6'; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); }
        break;
      }
      case 'hud_hp_text':
        drawText(`${Math.ceil(scene.player.hp)}/${scene.player.maxHp}`, x + 1, y + 2, '#f4f6fb', 1);
        break;
      case 'hud_level_text':
        drawText(String(el.text).replace('{level}', String(scene.level)), x + 1, y + 2, '#6fe3f0', 1);
        break;
      case 'hud_xp_bar': {
        ctx.fillStyle = '#14182a';
        ctx.fillRect(x, y, w, h);
        const need = Math.max(1, xpNeededToAdvance(scene.level));
        ctx.fillStyle = '#f5c542';
        ctx.fillRect(x, y, Math.round(w * Math.min(1, scene.xp / need)), h);
        break;
      }
      case 'hud_coin_icon': {
        const coin = sprites.get('coin');
        if (coin) ctx.drawImage(coin, x, y, w, h);
        else { ctx.fillStyle = '#f5c542'; ctx.fillRect(x + 4, y + 4, 8, 8); }
        break;
      }
      case 'hud_coin_text':
        drawText(String(el.text).replace('{gold}', String(scene.gold)), x, y + 2, '#f5c542', 1);
        break;
      case 'hud_floor_text':
        drawText(`F${FLOOR}`, x, y + 2, '#c8d4e6', 1);
        break;
      case 'hud_room_progress_text': {
        const cleared = Object.values(scene.rooms).filter((r) => r.cleared).length;
        drawText(`${cleared}/${ROOMS.length}`, x, y + 2, '#58d68d', 1);
        break;
      }
      case 'hud_minimap': {
        // cellPx=3, gapPx=1：5×5 格，每格 3×3 px、间距 1 px（步长 4）
        const grid = new Map<string, { visited: boolean; cleared: boolean; current: boolean }>();
        for (const node of ROOMS) {
          const rt = scene.rooms[node.id];
          const gx = node.gridPos ? node.gridPos[0] : 0;
          const gy = node.gridPos ? node.gridPos[1] : 0;
          const visited = Boolean(rt && (rt.cleared || rt.phase !== 'idle' || node.id === scene.currentRoomId));
          grid.set(`${gx},${gy}`, { visited, cleared: Boolean(rt?.cleared), current: node.id === scene.currentRoomId });
        }
        const nearVisited = (gx: number, gy: number) =>
          grid.get(`${gx - 1},${gy}`)?.visited || grid.get(`${gx + 1},${gy}`)?.visited ||
          grid.get(`${gx},${gy - 1}`)?.visited || grid.get(`${gx},${gy + 1}`)?.visited;
        for (let gx = 0; gx < 5; gx++) {
          for (let gy = 0; gy < 5; gy++) {
            const cell = grid.get(`${gx},${gy}`);
            if (cell?.visited) {
              ctx.fillStyle = cell.current ? '#ffd166' : cell.cleared ? '#58d68d' : '#6fe3f0';
              ctx.fillRect(x + gx * 4, y + gy * 4, 3, 3);
            } else if (nearVisited(gx, gy)) {
              ctx.fillStyle = '#353d5c';
              ctx.fillRect(x + gx * 4, y + gy * 4, 3, 3);
            }
          }
        }
        break;
      }
      case 'hud_pause_icon':
        ctx.fillStyle = '#c8d4e6';
        ctx.fillRect(x + 1, y + 1, 3, h - 2);
        ctx.fillRect(x + 8, y + 1, 3, h - 2);
        break;
      default:
        break;
    }
  };
  // 先 fill 后 frame，其余按规格顺序
  drawElInOrder('hud_hp_fill');
  for (const el of els) if (el.id !== 'hud_hp_fill') drawElInOrder(el.id);
}

function drawBossHud(ctx: CanvasRenderingContext2D, scene: GameScene, drawText: DrawTextFn): void {
  const b = scene.boss();
  if (!b) return;
  const els = uiElements('bossHud');
  const get = (id: string) => els.find((e) => e.id === id)!;
  const name = get('boss_name_text').rect;
  drawUiText(ctx, get('boss_name_text').text ?? '深渊守卫', name, '#f4f6fb', 'center', 7);
  void drawText;
  const back = get('boss_hp_back').rect;
  ctx.fillStyle = '#14182a';
  ctx.fillRect(back[0], back[1], back[2], back[3]);
  const fill = get('boss_hp_fill').rect;
  ctx.fillStyle = '#d94f4f';
  const w = Math.round(fill[2] * Math.max(0, Math.min(1, b.hp / b.maxHp)));
  if (w > 0) ctx.fillRect(fill[0], fill[1], w, fill[3]);
  const border = get('boss_hp_border').rect;
  ctx.strokeStyle = '#5f6b9c';
  ctx.strokeRect(border[0] + 0.5, border[1] + 0.5, border[2] - 1, border[3] - 1);
}

function drawDraft(ctx: CanvasRenderingContext2D, scene: GameScene): void {
  drawPanel(ctx, 'blessingDraft');
  const spec = uiScreen('blessingDraft');
  const d = scene.draftSession;
  if (!d) return;
  const title = spec.elements.find((e) => e.id === 'draft_title')!;
  drawUiText(ctx, `选择祝福 (${d.batchIndex}/${d.batchTotal})`, title.rect, '#ffd166', 'center', 7);

  const cc = spec.cardContent ?? {};
  const rc = (key: string, cardRect: number[]) => {
    const r = cc[key]?.rectInCard ?? [0, 0, 10, 10];
    return [cardRect[0] + r[0], cardRect[1] + r[1], r[2], r[3]];
  };

  for (const el of spec.elements) {
    if (el.kind === 'card') {
      const idx = el.index ?? 0;
      const id = d.choices[idx];
      const def = id ? BLESSING_BY_ID[id] : undefined;
      const [x, y, w, h] = el.rect;
      ctx.fillStyle = '#1a2138';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = def?.exclusiveGroup ? '#f2a08a' : def?.pool === 'rare' ? '#ffd166' : '#5f6b9c';
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      if (!def) continue;
      drawUiText(ctx, def.name, rc('name', el.rect), '#f4f6fb', 'center', 7);
      drawUiText(ctx, def.tags.slice(0, 2).join(' '), rc('tags', el.rect), '#6fe3f0', 'center', 6);
      const cur = ownedStar(scene, def.id);
      const starText = cur > 0 ? `Lv.${cur}->Lv.${Math.min(def.maxStar, cur + 1)}` : `New Lv.1`;
      drawUiText(ctx, starText, rc('star', el.rect), '#f5c542', 'center', 6);
      const ir = rc('icon', el.rect);
      const img = iconImage(def.id);
      if (img) {
        ctx.drawImage(img, ir[0], ir[1], ir[2], ir[3]);
      } else {
        // flow-ui-f1.json cardContent.icon.note 声明的 32×32 色块占位回退
        ctx.fillStyle = def.pool === 'rare' ? '#6c4bd1' : '#2b7a9b';
        ctx.fillRect(ir[0], ir[1], ir[2], ir[3]);
      }
      drawUiText(ctx, blessingSummary(def, cur + 1), rc('desc', el.rect), '#c8d4e6', 'left', 6);
      if (!uiViewState.touchMode) drawUiText(ctx, `[${el.hotkey ?? idx + 1}]`, rc('hotkeyBadge', el.rect), '#ffd166', 'center', 6);
    }
  }
  const rBtn = spec.elements.find((e) => e.id === 'draft_reroll_btn')!;
  const dBtn = spec.elements.find((e) => e.id === 'draft_decline_btn')!;
  const can = scene.canChooseDraft;
  drawButtonBox(ctx, rBtn.rect, d.rerollLeft > 0 ? '刷新 (1/1)' : '已刷新', d.rerollLeft > 0 && can);
  drawButtonBox(ctx, dBtn.rect, `放弃 (+${DRAFT_DECLINE_GOLD}金)`, can);
}

const WEAPON_BLURBS: Record<string, string> = {
  longsword: '近战三连斩',
  shortbow: '远程速射',
  staff: '法弹溅射',
  dualblades: '近战高速',
};

function drawWeaponSelect(ctx: CanvasRenderingContext2D, scene: GameScene): void {
  drawPanel(ctx, 'weaponSelect');
  const spec = uiScreen('weaponSelect');
  for (const el of spec.elements) {
    if (el.id === 'weapon_select_title') {
      drawUiText(ctx, el.text ?? '选择初始武器', el.rect, '#ffd166', 'center', 8);
    } else if (el.id === 'weapon_select_hint') {
      drawUiText(ctx, el.text ?? '', el.rect, '#c8d4e6', 'center', 6);
    } else if (el.kind === 'card') {
      const wid = el.weaponId ?? 'longsword';
      const w = getWeaponTuning(wid);
      const idx = spec.elements.filter((e) => e.kind === 'card').indexOf(el);
      const [x, y, cw, ch] = el.rect;
      ctx.fillStyle = '#1a2138';
      ctx.fillRect(x, y, cw, ch);
      ctx.strokeStyle = uiViewState.selectedWeaponIndex === idx ? '#ffd166' : '#5f6b9c';
      ctx.lineWidth = uiViewState.selectedWeaponIndex === idx ? 2 : 1;
      ctx.strokeRect(x + 1, y + 1, cw - 2, ch - 2);
      const label = wid === 'longsword' ? '长剑' : wid === 'shortbow' ? '短弓' : wid === 'staff' ? '法杖' : '双刀';
      drawUiText(ctx, label, [x + 2, y + 6, cw - 4, 10], '#f4f6fb', 'center', 7);
      drawUiText(ctx, wid === 'staff' || wid === 'shortbow' ? '远程' : '近战', [x + 2, y + 20, cw - 4, 8], '#6fe3f0', 'center', 6);
      drawUiText(ctx, `伤害 ${Math.round(w.damage.value)}`, [x + 2, y + 36, cw - 4, 8], '#f5c542', 'left', 6);
      drawUiText(ctx, `间隔 ${w.intervalSec.value.toFixed(2)}s`, [x + 2, y + 48, cw - 4, 8], '#c8d4e6', 'left', 5.5);
      drawUiText(ctx, WEAPON_BLURBS[wid] ?? '', [x + 2, y + 64, cw - 4, 10], '#c8d4e6', 'center', 6);
      drawUiText(ctx, `[${idx + 1}]`, [x + 2, y + ch - 14, cw - 4, 8], '#ffd166', 'center', 6);
    }
  }
  void scene;
}

function fillStatTemplate(text: string, scene: GameScene): string {
  const st = scene.lastSettlement;
  const balance = (uiViewState.save?.shards ?? 0);
  return text
    .replace('{mm:ss}', fmtTime(scene.runTime))
    .replace('{kills}', String(scene.stats.kills))
    .replace('{eliteKills}', String(scene.stats.elitesKilled))
    .replace('{bossKills}', String(scene.stats.bossKills))
    .replace('{level}', String(scene.level))
    .replace('{shardsGained}', String(st ? st.shardsGained : 0))
    .replace('{shardsBalance}', String(balance));
}

function drawResultScreen(ctx: CanvasRenderingContext2D, scene: GameScene, screenName: string): void {
  drawPanel(ctx, screenName);
  for (const el of uiElements(screenName)) {
    const rect = el.rect;
    if (el.kind === 'button') {
      drawButtonBox(ctx, rect, el.label ?? el.text ?? '', true);
      continue;
    }
    let txt = el.text ?? '';
    if (el.id.startsWith('death_stat_') || el.id.startsWith('victory_stat_')) {
      txt = fillStatTemplate(txt, scene);
    }
    drawUiText(ctx, txt, rect, el.id.includes('title') ? '#ffd166' : '#f4f6fb', el.align === 'center' || (el.kind === 'text' && rect[2] >= 120) ? 'center' : 'left', 7);
  }
}

function drawPauseOrSettings(ctx: CanvasRenderingContext2D, screenName: string, scene: GameScene): void {
  drawPanel(ctx, screenName);
  const s = uiViewState.save;
  for (const el of uiElements(screenName)) {
    let label = el.label ?? el.text ?? '';
    if (screenName === 'pauseSettings') {
      if (s) {
        if (el.id === 'settings_music_btn') label = `音乐：${s.settings.music ? '开' : '关'}`;
        if (el.id === 'settings_sfx_btn') label = `音效：${s.settings.sfx ? '开' : '关'}`;
        if (el.id === 'settings_shake_btn') label = `屏幕震动：${s.settings.shake ? '开' : '关'}`;
        if (el.id === 'settings_aim_btn') label = `辅助瞄准：${s.settings.aim ? '开' : '关'}`;
      }
      if (el.id === 'settings_back_btn') label = settingsBackLabel(scene);
    }
    if (el.kind === 'button') drawButtonBox(ctx, el.rect, label, true);
    else drawUiText(ctx, label, el.rect, '#ffd166', 'center', 8);
  }
  void scene;
}

function drawTitle(ctx: CanvasRenderingContext2D, scene: GameScene): void {
  drawPanel(ctx, 'title');
  for (const el of uiElements('title')) {
    if (el.kind === 'button') drawButtonBox(ctx, el.rect, el.label ?? '', true);
    else drawUiText(ctx, el.text ?? el.label ?? '', el.rect, el.id === 'title_logo' ? '#ffd166' : '#6fe3f0', 'center', el.id === 'title_logo' ? 11 : 7);
  }
  void scene;
}

function drawAltarModal(ctx: CanvasRenderingContext2D): void {
  const p = uiScreen('pause').panel!;
  const [x, y, w, h] = p.rect;
  ctx.fillStyle = '#0b0d17';
  ctx.globalAlpha = 0.78;
  ctx.fillRect(0, 0, 320, 180);
  ctx.globalAlpha = 1;
  ctx.fillStyle = p.fill;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#ffd166';
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  drawUiText(ctx, `深渊祭坛  印记:${uiViewState.save?.shards ?? 0}`, [72, 30, 176, 12], '#ffd166', 'center', 7);
  const ranks = uiViewState.save?.metaRanks ?? { hp: 0, dmg: 0, dash: 0 };
  const names = { hp: `生命 +${META_RULES.hpPerRank}/级`, dmg: `伤害 +${META_RULES.dmgPerRank * 100}%/级`, dash: `冲刺冷却 -${Math.round(META_RULES.dashPerRank * 100)}%/级` } as const;
  for (const b of ALTAR_BUTTONS) {
    if ('close' in b) { drawButtonBox(ctx, [...b.rect], '关闭', true); continue; }
    const cur = ranks[b.key];
    const maxRank = altarMaxRank(b.key as MetaKey);
    const cost = altarUpgradeCost(b.key as MetaKey, cur);
    const label = cur >= maxRank ? `${names[b.key as MetaKey]} 满级` : `${names[b.key as MetaKey]} (${cost}印)`;
    drawButtonBox(ctx, [...b.rect], `Lv.${cur} ${label}`, cur < maxRank);
  }
}

export function drawFlowUi(ctx: CanvasRenderingContext2D, sprites: SpriteBank, scene: GameScene, drawText: DrawTextFn): void {
  if (scene.flowState === 'dying') {
    // 死亡慢动作期间保留 HUD 但不再接受点击
    drawHudBar(ctx, sprites, scene, drawText);
    return;
  }
  for (const s of activeScreens(scene)) {
    if (s === 'hud') drawHudBar(ctx, sprites, scene, drawText);
    else if (s === 'bossHud') drawBossHud(ctx, scene, drawText);
    else if (s === 'blessingDraft') drawDraft(ctx, scene);
    else if (s === 'weaponSelect') drawWeaponSelect(ctx, scene);
    else if (s === 'death') drawResultScreen(ctx, scene, 'death');
    else if (s === 'victory') drawResultScreen(ctx, scene, 'victory');
    else if (s === 'pause' || s === 'pauseSettings') drawPauseOrSettings(ctx, s, scene);
    else if (s === 'title') drawTitle(ctx, scene);
  }
  if (uiViewState.altarOpen) drawAltarModal(ctx);
}
