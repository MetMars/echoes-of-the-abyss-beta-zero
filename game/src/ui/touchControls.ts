/**
 * 触控控件（#10）：布局参数全部来自 docs/design/flow-ui-f1.json 的 touchLayout（经 flowSpec.ts 读入），
 * 本文件不另抄 displayPx / centerRatio / deadzoneRatio / activationAreaRatio / tiers 阈值。
 * - 三档位（compact / standard / wide）按视口宽度匹配；尺寸取 displayPx 的 1x / 2x 整数倍；
 * - 纯函数 computeTouchLayout(vw, vh) 供无头测试与运行时共用；
 * - 浮动摇杆：未触发时底座在 centerRatio 参考位置；激活区内按下 → 底座移到按下点（clamp 在激活区与安全区内）；
 * - 按钮两两边缘间距 ≥ minGap（从 touchLayout.minGapRule 文本解析），不足时迭代平移（只平移、不缩小）。
 */
import type { ActionName, InputManager } from '../core/input';
import { TOUCH_SPEC } from '../game/flowSpec';

export interface TouchRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TouchLayoutResult {
  tier: string;
  scale: 1 | 2;
  rects: Record<string, TouchRect>;
  activationArea: TouchRect;
}

export interface TouchLayoutContext {
  flowState: string;
  overlay: string | null;
  canInteractNow(): boolean;
  dashCooldownRatio: number;
}

type TouchControlSpec = (typeof TOUCH_SPEC)['controls'][number];

/**
 * flow-ui-f1.json 的 clampRule 只写「避让安全区 safeInset」未给数值；按 #10 分工约定取 4 CSS px。
 * 这是安全区的程序占位值（规格未量化），不是从规格读到的数值。
 */
const SAFE_INSET_CSS_PX = 4;

/** 触控控件 DOM id（与 index.html 及核对脚本约定一致；control.id → DOM id 的映射，不是坐标表） */
const DOM_ID_BY_CONTROL: Record<string, string> = {
  joystick_base: 'joystick-base',
  joystick_knob: 'joystick-knob',
  btn_attack: 'btn-attack',
  btn_dash: 'btn-dash',
  btn_interact: 'btn-interact',
  btn_pause: 'btn-pause',
};

const GAP_EPS = 1e-6;

function controlById(id: string): TouchControlSpec {
  const c = TOUCH_SPEC.controls.find((x) => x.id === id);
  if (!c) throw new Error(`flow-ui-f1.json touchLayout.controls 缺少 ${id}`);
  return c;
}

function parseNumberFrom(text: string, re: RegExp, label: string): number {
  const m = text.match(re);
  if (!m) throw new Error(`flow-ui-f1.json touchLayout 文本无法解析 (${label}): ${text}`);
  return Number(m[1]);
}

/** 按钮边缘最小间距：从 touchLayout.minGapRule「任意两触控按钮矩形边缘间距 ≥ 8 CSS px」解析 */
export const TOUCH_MIN_GAP_CSS_PX = parseNumberFrom(String(TOUCH_SPEC.minGapRule), /≥\s*(\d+(?:\.\d+)?)\s*CSS\s*px/, 'minGapRule');

/** 按住攻击键后滑动超过该距离才进入手动微调瞄准：从 touchLayout.controls[btn_attack].action 文本解析 */
const AIM_SLIDE_THRESHOLD_CSS_PX = parseNumberFrom(String(controlById('btn_attack').action), />\s*(\d+(?:\.\d+)?)\s*CSS\s*px/, 'controls[btn_attack].action');

/** 摇杆死区比例：读 touchLayout.controls[joystick_knob].deadzoneRatio */
const JOYSTICK_DEADZONE_RATIO = (() => {
  const v = controlById('joystick_knob').deadzoneRatio;
  if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0) {
    throw new Error('flow-ui-f1.json touchLayout.controls[joystick_knob].deadzoneRatio 缺失或不是正数');
  }
  return v;
})();

function clampTo(v: number, lo: number, hi: number): number {
  if (hi < lo) return lo;
  return Math.min(Math.max(v, lo), hi);
}

function resolveTier(vw: number): { name: string; scale: 1 | 2 } {
  for (const [name, t] of Object.entries(TOUCH_SPEC.tiers)) {
    const min = t.viewportWidthMin ?? Number.NEGATIVE_INFINITY;
    const max = t.viewportWidthMax ?? Number.POSITIVE_INFINITY;
    if (vw >= min && vw <= max) {
      if (t.scale !== 1 && t.scale !== 2) throw new Error(`flow-ui-f1.json touchLayout.tiers.${name}.scale 只能是 1 或 2：${String(t.scale)}`);
      return { name, scale: t.scale };
    }
  }
  throw new Error(`flow-ui-f1.json touchLayout.tiers 没有覆盖视口宽度 ${vw} CSS px 的档位`);
}

/** 两矩形在 x / y 轴上的边缘间距（正值=分离，负值=重叠） */
function edgeGaps(a: TouchRect, b: TouchRect): { gapX: number; gapY: number } {
  const gapX = Math.max(b.x - (a.x + a.width), a.x - (b.x + b.width));
  const gapY = Math.max(b.y - (a.y + a.height), a.y - (b.y + b.height));
  return { gapX, gapY };
}

export function computeTouchLayout(vw: number, vh: number): TouchLayoutResult {
  if (!Number.isFinite(vw) || !Number.isFinite(vh) || vw <= 0 || vh <= 0) {
    throw new Error(`computeTouchLayout 需要正数视口尺寸：${vw}×${vh}`);
  }
  const tier = resolveTier(vw);
  const sizeKey: '1x' | '2x' = tier.scale === 2 ? '2x' : '1x';
  const rects: Record<string, TouchRect> = {};
  const buttonIds: string[] = [];
  let activationArea: TouchRect | null = null;

  for (const c of TOUCH_SPEC.controls) {
    const domId = DOM_ID_BY_CONTROL[c.id];
    if (!domId) throw new Error(`touchLayout.controls 出现未知控件 id: ${c.id}`);
    if (c.id === 'joystick_knob') continue; // 摇杆帽在底座定位完成后再居中计算
    const size = c.displayPx[sizeKey];
    const width = size[0];
    const height = size[1];
    if (!Number.isInteger(width) || !Number.isInteger(height)) {
      throw new Error(`touchLayout.controls[${c.id}].displayPx.${sizeKey} 必须是整数 CSS px：${size.join('×')}`);
    }
    const ratio = c.centerRatio;
    if (!ratio || ratio.length < 2) throw new Error(`touchLayout.controls[${c.id}].centerRatio 缺失`);
    // 中心 = centerRatio × 视口；矩形 clamp 到视口安全区内（向内平移、不缩小）
    const x = clampTo(ratio[0] * vw - width / 2, SAFE_INSET_CSS_PX, vw - SAFE_INSET_CSS_PX - width);
    const y = clampTo(ratio[1] * vh - height / 2, SAFE_INSET_CSS_PX, vh - SAFE_INSET_CSS_PX - height);
    rects[domId] = { x, y, width, height };
    buttonIds.push(domId);
    if (c.id === 'joystick_base') {
      const act = c.activationAreaRatio;
      if (!act || !act.x || !act.y || act.x.length < 2 || act.y.length < 2) {
        throw new Error('touchLayout.controls[joystick_base].activationAreaRatio 缺失');
      }
      activationArea = {
        x: act.x[0] * vw,
        y: act.y[0] * vh,
        width: (act.x[1] - act.x[0]) * vw,
        height: (act.y[1] - act.y[0]) * vh,
      };
    }
  }
  if (!activationArea) throw new Error('touchLayout.controls 缺少 joystick_base，无法计算激活区');

  // 只允许对 5 个独立控件做间距推开（摇杆帽跟随底座）；每个档位内两两边缘间距 ≥ minGap。
  const shiftAlong = (r: TouchRect, axis: 'x' | 'y', amount: number): number => {
    const isX = axis === 'x';
    const size = isX ? r.width : r.height;
    const extent = isX ? vw : vh;
    const lo = SAFE_INSET_CSS_PX;
    const hi = Math.max(lo, extent - SAFE_INSET_CSS_PX - size);
    const cur = isX ? r.x : r.y;
    const next = Math.min(Math.max(cur + amount, lo), hi);
    if (isX) r.x = next;
    else r.y = next;
    return next - cur;
  };

  const separatePair = (a: TouchRect, b: TouchRect, minGap = TOUCH_MIN_GAP_CSS_PX): boolean => {
    const { gapX, gapY } = edgeGaps(a, b);
    if (gapX >= minGap - 1e-9 || gapY >= minGap - 1e-9) return false;
    // 两条轴都太近：沿间距较大的那条轴把两者推开（另一条轴不动）
    const axis: 'x' | 'y' = gapX >= gapY ? 'x' : 'y';
    const gap = axis === 'x' ? gapX : gapY;
    const ac = axis === 'x' ? a.x + a.width / 2 : a.y + a.height / 2;
    const bc = axis === 'x' ? b.x + b.width / 2 : b.y + b.height / 2;
    const dir = bc < ac ? -1 : 1;
    let remaining = minGap - gap + GAP_EPS;
    // 各承担一半；一方被视口安全区卡住时，剩余量交给另一方；还推不动就停手（由调用方判定无解）
    const movedA = shiftAlong(a, axis, -dir * (remaining / 2));
    remaining -= -dir * movedA;
    if (remaining > GAP_EPS / 2) {
      const movedB = shiftAlong(b, axis, dir * remaining);
      remaining -= dir * movedB;
    }
    if (remaining > GAP_EPS / 2) {
      shiftAlong(a, axis, -dir * remaining);
    }
    return true;
  };

  const runPasses = (passes: number, minGap: number): boolean => {
    for (let pass = 0; pass < passes; pass++) {
      let changed = false;
      for (let i = 0; i < buttonIds.length; i++) {
        for (let j = i + 1; j < buttonIds.length; j++) {
          if (separatePair(rects[buttonIds[i]], rects[buttonIds[j]], minGap)) changed = true;
        }
      }
      if (!changed) return false;
    }
    return true;
  };
  // 重置为指定档位初始布局（用于回退到 compact 最紧凑档）
  const resetForTier = (targetScale: 1 | 2): void => {
    const sizeKey = targetScale === 2 ? '2x' : '1x';
    buttonIds.length = 0;
    for (const c of TOUCH_SPEC.controls) {
      if (c.id === 'joystick_knob') continue;
      const domId = DOM_ID_BY_CONTROL[c.id];
      const [width, height] = c.displayPx[sizeKey];
      if (!c.centerRatio || c.centerRatio.length < 2) continue;
      rects[domId] = {
        x: clampTo(c.centerRatio[0] * vw - width / 2, SAFE_INSET_CSS_PX, vw - SAFE_INSET_CSS_PX - width),
        y: clampTo(c.centerRatio[1] * vh - height / 2, SAFE_INSET_CSS_PX, vh - SAFE_INSET_CSS_PX - height),
        width,
        height,
      };
      buttonIds.push(domId);
    }
  };
  let unresolved = runPasses(12, TOUCH_MIN_GAP_CSS_PX);
  // Q-02 裁定：自然档位 12 轮未满足 8px 间距时回退到最紧凑档 compact 再尝试；仍不足则允许间距不足（minGap=0），绝不抛错。
  if (unresolved && tier.name !== 'compact') {
    const cs = TOUCH_SPEC.tiers.compact;
    resetForTier(cs && cs.scale === 2 ? 2 : 1);
    unresolved = runPasses(12, TOUCH_MIN_GAP_CSS_PX);
    if (!unresolved) {
      const knobSizeC = controlById('joystick_knob').displayPx[rects['joystick-base'].width === controlById('joystick_base').displayPx['2x'][0] ? '2x' : '1x'];
      const baseR = rects['joystick-base'];
      rects['joystick-knob'] = { x: baseR.x + (baseR.width - knobSizeC[0]) / 2, y: baseR.y + (baseR.height - knobSizeC[1]) / 2, width: knobSizeC[0], height: knobSizeC[1] };
      return { tier: 'compact', scale: cs && cs.scale === 2 ? 2 : 1, rects, activationArea };
    }
  }
  if (unresolved) runPasses(40, 0);

  // 摇杆帽：与底座同心（rect 为未加 transform 的居中位置）
  const knobSize = controlById('joystick_knob').displayPx[sizeKey];
  const base = rects['joystick-base'];
  rects['joystick-knob'] = {
    x: base.x + (base.width - knobSize[0]) / 2,
    y: base.y + (base.height - knobSize[1]) / 2,
    width: knobSize[0],
    height: knobSize[1],
  };

  return { tier: tier.name, scale: tier.scale, rects, activationArea };
}

interface JoystickDom {
  zone: HTMLElement;
  base: HTMLElement;
  knob: HTMLElement;
}

interface ButtonPointer {
  btn: HTMLButtonElement;
  action: ActionName;
  startX: number;
  startY: number;
}

export class TouchControls {
  private joystickPointerId: number | null = null;
  private visible: boolean;
  private userOverridden = false;
  private layout: TouchLayoutResult | null = null;
  private layoutVw = 0;
  private layoutVh = 0;
  private activeBaseRect: TouchRect | null = null;
  private readonly buttonPointers = new Map<number, ButtonPointer>();
  private readonly joystickDom: JoystickDom;
  private readonly btnAttack: HTMLButtonElement;
  private readonly btnDash: HTMLButtonElement;
  private readonly btnInteract: HTMLButtonElement;
  private readonly btnPause: HTMLButtonElement | null;
  private lastDashCooldown = -1;

  constructor(
    private readonly input: InputManager,
    private readonly onToggleStateChange?: (visible: boolean, manual: boolean) => void,
    private readonly onPauseToggle?: () => void,
    private readonly onAimVector?: (x: number, y: number) => void,
  ) {
    this.joystickDom = {
      zone: mustGet('joystick-zone'),
      base: mustGet('joystick-base'),
      knob: mustGet('joystick-knob'),
    };
    const zone = this.joystickDom.zone;
    zone.addEventListener('pointerdown', (e) => this.onStickDown(e));
    zone.addEventListener('pointermove', (e) => this.onStickMove(e));
    const endStick = (e: PointerEvent) => this.onStickEnd(e);
    zone.addEventListener('pointerup', endStick);
    zone.addEventListener('pointercancel', endStick);
    zone.addEventListener('lostpointercapture', endStick);

    this.btnAttack = this.bindActionButton('btn-attack', 'attack');
    this.btnDash = this.bindActionButton('btn-dash', 'dash');
    this.btnInteract = this.bindActionButton('btn-interact', 'interact');
    // #btn-pause 由 index.html 新增（#touch-controls 内、#action-buttons 外）；缺失时降级为没有暂停键，不抛错
    this.btnPause = document.getElementById('btn-pause') as HTMLButtonElement | null;
    if (this.btnPause) {
      this.btnPause.addEventListener('click', (e) => {
        e.preventDefault();
        this.onPauseToggle?.();
      });
    }

    // 禁止长按弹出浏览器菜单
    document.getElementById('touch-controls')?.addEventListener('contextmenu', (e) => e.preventDefault());

    this.visible = this.computeAutoVisibility();
    this.syncLayout(true);
    this.btnInteract.style.display = 'none';
    if (this.btnPause) this.btnPause.style.display = this.visible ? 'block' : 'none';
    this.applyVisibility();

    window.addEventListener('resize', () => this.onViewportChange());
  }

  private computeAutoVisibility(): boolean {
    const params = new URLSearchParams(window.location.search);
    if (params.get('touch') === '1') return true;
    if (params.get('touch') === '0') return false;
    return (
      navigator.maxTouchPoints > 0 ||
      window.matchMedia('(pointer: coarse)').matches ||
      window.innerWidth <= 900
    );
  }

  isVisible(): boolean {
    return this.visible;
  }

  setVisible(visible: boolean, manual = true): void {
    if (manual) this.userOverridden = true;
    this.visible = visible;
    if (!visible) this.releaseHeldInputs();
    this.applyVisibility();
  }

  private applyVisibility(): void {
    document.body.classList.toggle('touch-mode', this.visible);
    this.onToggleStateChange?.(this.visible, this.userOverridden);
  }

  /** 每帧由 main 调用：按当前视口/档位写 inline 布局，并按流程上下文决定交互/暂停键的显隐与闪避冷却。 */
  applyLayoutAndContext(ctx: TouchLayoutContext): void {
    this.syncLayout(false);
    const vis = this.visible;
    setDisplay(this.btnAttack, vis ? 'block' : 'none');
    setDisplay(this.btnDash, vis ? 'block' : 'none');
    const interactVisible = vis && ctx.flowState === 'playing' && ctx.overlay === null && ctx.canInteractNow();
    setDisplay(this.btnInteract, interactVisible ? 'block' : 'none');
    if (this.btnPause) setDisplay(this.btnPause, vis ? 'block' : 'none');

    const raw = ctx.dashCooldownRatio;
    const cd = Number.isFinite(raw) ? Math.min(1, Math.max(0, raw)) : 0;
    if (cd !== this.lastDashCooldown) {
      this.lastDashCooldown = cd;
      this.btnDash.style.setProperty('--cd', String(cd));
    }
  }

  private onViewportChange(): void {
    if (!this.userOverridden) {
      const auto = this.computeAutoVisibility();
      if (auto !== this.visible) {
        this.visible = auto;
        if (!auto) this.releaseHeldInputs();
        this.applyVisibility();
      }
    }
    this.syncLayout(true);
  }

  /** 视口尺寸或档位变化时重算布局并重写 inline style；正在推杆则先复位。 */
  private syncLayout(force: boolean): void {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (!force && this.layout && vw === this.layoutVw && vh === this.layoutVh) return;
    if (this.joystickPointerId !== null) this.resetStick();
    this.layout = computeTouchLayout(vw, vh);
    this.layoutVw = vw;
    this.layoutVh = vh;
    this.applyLayoutStyles();
  }

  private applyLayoutStyles(): void {
    const L = this.layout;
    if (!L) return;
    const zone = this.joystickDom.zone;
    // 让 #joystick-zone 覆盖整个视口：底座/按钮的 left/top 就可以直接写视口坐标（CSS px）
    zone.style.position = 'fixed';
    zone.style.left = '0px';
    zone.style.top = '0px';
    zone.style.width = `${this.layoutVw}px`;
    zone.style.height = `${this.layoutVh}px`;
    zone.style.pointerEvents = 'auto';
    zone.style.touchAction = 'none';

    const base = L.rects['joystick-base'];
    this.placeFixed(this.joystickDom.base, base, 'absolute');
    this.joystickDom.base.style.pointerEvents = 'none';

    // 摇杆帽是底座的子元素：保持 left/top 50% 居中，靠负 margin 抵消半宽高（不受底座 2px 边框影响）
    const knobRect = L.rects['joystick-knob'];
    const knob = this.joystickDom.knob;
    knob.style.position = 'absolute';
    knob.style.left = '50%';
    knob.style.top = '50%';
    knob.style.width = `${knobRect.width}px`;
    knob.style.height = `${knobRect.height}px`;
    knob.style.marginLeft = `${-knobRect.width / 2}px`;
    knob.style.marginTop = `${-knobRect.height / 2}px`;
    knob.style.transform = 'translate(0px, 0px)';

    this.placeFixed(this.btnAttack, L.rects['btn-attack'], 'fixed');
    this.placeFixed(this.btnDash, L.rects['btn-dash'], 'fixed');
    this.placeFixed(this.btnInteract, L.rects['btn-interact'], 'fixed');
    if (this.btnPause) this.placeFixed(this.btnPause, L.rects['btn-pause'], 'fixed');
  }

  private placeFixed(el: HTMLElement, r: TouchRect, position: 'fixed' | 'absolute'): void {
    el.style.position = position;
    el.style.left = `${r.x}px`;
    el.style.top = `${r.y}px`;
    el.style.width = `${r.width}px`;
    el.style.height = `${r.height}px`;
    el.style.right = 'auto';
    el.style.bottom = 'auto';
    el.style.pointerEvents = 'auto';
  }

  private onStickDown(e: PointerEvent): void {
    if (!this.visible || this.joystickPointerId !== null) return;
    const L = this.layout;
    if (!L) return;
    const a = L.activationArea;
    const x = e.clientX;
    const y = e.clientY;
    // 只有激活区（左半区下半部）内的按下才唤出摇杆；其余位置直接忽略，不当成摇杆事件
    if (x < a.x || x > a.x + a.width || y < a.y || y > a.y + a.height) return;
    e.preventDefault();

    const zone = this.joystickDom.zone;
    this.joystickPointerId = e.pointerId;
    try {
      zone.setPointerCapture(e.pointerId);
    } catch {
      /* 某些合成事件不支持 capture；不影响后续事件绑定 */
    }

    const base = L.rects['joystick-base'];
    const halfW = base.width / 2;
    const halfH = base.height / 2;
    // 底座中心 = 按下点，但底座必须完整落在激活区 + 视口安全区内（不缩小）
    const cx = clampTo(x, Math.max(a.x + halfW, SAFE_INSET_CSS_PX + halfW), Math.min(a.x + a.width - halfW, this.layoutVw - SAFE_INSET_CSS_PX - halfW));
    const cy = clampTo(y, Math.max(a.y + halfH, SAFE_INSET_CSS_PX + halfH), Math.min(a.y + a.height - halfH, this.layoutVh - SAFE_INSET_CSS_PX - halfH));
    this.activeBaseRect = { x: cx - halfW, y: cy - halfH, width: base.width, height: base.height };
    this.joystickDom.base.style.left = `${this.activeBaseRect.x}px`;
    this.joystickDom.base.style.top = `${this.activeBaseRect.y}px`;
    this.joystickDom.knob.style.transform = 'translate(0px, 0px)';
    this.input.setJoystickVector(0, 0);
  }

  private onStickMove(e: PointerEvent): void {
    if (e.pointerId !== this.joystickPointerId) return;
    e.preventDefault();
    this.updateStickFromClient(e.clientX, e.clientY);
  }

  private onStickEnd(e: PointerEvent): void {
    if (e.pointerId !== this.joystickPointerId) return;
    this.resetStick();
  }

  private updateStickFromClient(clientX: number, clientY: number): void {
    const L = this.layout;
    if (!L) return;
    const base = this.activeBaseRect ?? L.rects['joystick-base'];
    const knob = L.rects['joystick-knob'];
    const maxRadius = (base.width - knob.width) / 2; // (baseSize - knobSize) / 2：1×=24、2×=48
    if (maxRadius <= 0) return;
    const cx = base.x + base.width / 2;
    const cy = base.y + base.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    this.joystickDom.knob.style.transform = `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px)`;
    // 死区按规格 deadzoneRatio：半径 ≤ maxRadius × ratio 时输出 (0,0)
    if (Math.min(dist, maxRadius) <= maxRadius * JOYSTICK_DEADZONE_RATIO) this.input.setJoystickVector(0, 0);
    else this.input.setJoystickVector(dx / maxRadius, dy / maxRadius);
  }

  private resetStick(): void {
    const pointerId = this.joystickPointerId;
    this.joystickPointerId = null;
    this.activeBaseRect = null;
    this.input.setJoystickVector(0, 0);
    this.joystickDom.knob.style.transform = 'translate(0px, 0px)';
    if (pointerId !== null) {
      try {
        if (this.joystickDom.zone.hasPointerCapture(pointerId)) this.joystickDom.zone.releasePointerCapture(pointerId);
      } catch {
        /* ignore */
      }
    }
    if (this.layout) {
      const r = this.layout.rects['joystick-base'];
      this.joystickDom.base.style.left = `${r.x}px`;
      this.joystickDom.base.style.top = `${r.y}px`;
    }
  }

  private bindActionButton(id: string, action: ActionName): HTMLButtonElement {
    const btn = mustGet(id) as HTMLButtonElement;
    btn.addEventListener('pointerdown', (e) => {
      if (!this.visible) return;
      e.preventDefault();
      try {
        btn.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
      this.buttonPointers.set(e.pointerId, { btn, action, startX: e.clientX, startY: e.clientY });
      btn.classList.add('active');
      this.input.setVirtualButton(action, true);
    });
    btn.addEventListener('pointermove', (e) => {
      const entry = this.buttonPointers.get(e.pointerId);
      if (!entry || entry.btn !== btn || entry.action !== 'attack') return;
      const dx = e.clientX - entry.startX;
      const dy = e.clientY - entry.startY;
      const len = Math.hypot(dx, dy);
      if (len > AIM_SLIDE_THRESHOLD_CSS_PX) this.onAimVector?.(dx / len, dy / len);
      else this.onAimVector?.(0, 0);
    });
    const release = (e: PointerEvent) => {
      const entry = this.buttonPointers.get(e.pointerId);
      if (!entry) return;
      this.buttonPointers.delete(e.pointerId);
      entry.btn.classList.remove('active');
      this.input.setVirtualButton(entry.action, false);
      if (entry.action === 'attack') this.onAimVector?.(0, 0);
    };
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('lostpointercapture', release);
    return btn;
  }

  /** 关闭触控 / 失焦式切换时释放全部已按下的虚拟键与摇杆，避免卡键 */
  private releaseHeldInputs(): void {
    this.resetStick();
    for (const entry of this.buttonPointers.values()) {
      entry.btn.classList.remove('active');
      this.input.setVirtualButton(entry.action, false);
      if (entry.action === 'attack') this.onAimVector?.(0, 0);
    }
    this.buttonPointers.clear();
  }
}

function setDisplay(el: HTMLElement, value: 'block' | 'none'): void {
  if (el.style.display !== value) el.style.display = value;
}

function mustGet(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing DOM element #${id}`);
  return el;
}
