import { GAME_CONFIG } from '../config';

export type InputSource = 'keyboard' | 'touch' | 'none';
export type ActionName = 'attack' | 'dash' | 'restart' | 'interact';

/**
 * 统一输入帧：键盘与手机触控都归一成这一份结构，游戏逻辑只消费它，不关心输入来源。
 * moveX/moveY 为单位圆内的向量（长度 <= 1）；*Pressed 为边沿触发，只被一个固定时间步消费一次。
 */
export interface InputFrame {
  moveX: number;
  moveY: number;
  attackPressed: boolean;
  /** 攻击键是否仍按住（键盘与触控统一；设计文档 §6.2 支持按住连续攻击） */
  attackHeld: boolean;
  dashPressed: boolean;
  restartPressed: boolean;
  /** 交互键（E / Enter / 触控交互按钮）：楼梯传送门 near + 按下 → victory */
  interactPressed: boolean;
  aimX?: number;
  aimY?: number;
  source: InputSource;
}

const DEADZONE = GAME_CONFIG.input.joystickDeadzone;

function normalizeStick(x: number, y: number): { x: number; y: number } {
  const len = Math.hypot(x, y);
  if (len < DEADZONE) return { x: 0, y: 0 };
  const clamped = Math.min(1, len);
  // 去掉死区后重新映射到 [0, 1]，让轻微推杆也能低速精细移动
  const scaled = (clamped - DEADZONE) / (1 - DEADZONE);
  return { x: (x / len) * scaled, y: (y / len) * scaled };
}

export class InputManager {
  private keysDown = new Set<string>();
  private joyX = 0;
  private joyY = 0;
  private aimX = 0;
  private aimY = 0;
  private touchMoveActive = false;
  private lastSource: InputSource = 'none';
  private latch: Record<ActionName, boolean> = { attack: false, dash: false, restart: false, interact: false };
  private heldVirtual: Record<ActionName, boolean> = { attack: false, dash: false, restart: false, interact: false };
  private readonly target: Window;
  private readonly onKeyDownBound: (e: KeyboardEvent) => void;
  private readonly onKeyUpBound: (e: KeyboardEvent) => void;
  private readonly onBlurBound: () => void;
  private disposed = false;

  constructor(target: Window = window) {
    this.target = target;
    this.onKeyDownBound = (e) => this.handleKeyDown(e);
    this.onKeyUpBound = (e) => this.handleKeyUp(e);
    this.onBlurBound = () => this.resetHeld();
    target.addEventListener('keydown', this.onKeyDownBound);
    target.addEventListener('keyup', this.onKeyUpBound);
    target.addEventListener('blur', this.onBlurBound);
    document.addEventListener('visibilitychange', this.onBlurBound);
  }

  private isGameKey(code: string): boolean {
    return Object.values(GAME_CONFIG.keyBindings).some((list) => list.includes(code));
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (this.isGameKey(e.code)) e.preventDefault();
    if (e.repeat) return;
    this.keysDown.add(e.code);
    const kb = GAME_CONFIG.keyBindings;
    if (kb.attack.includes(e.code)) this.latch.attack = true;
    if (kb.dash.includes(e.code)) this.latch.dash = true;
    if (kb.restart.includes(e.code)) this.latch.restart = true;
    if (kb.interact.includes(e.code)) this.latch.interact = true;
    if (this.isGameKey(e.code)) this.lastSource = 'keyboard';
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keysDown.delete(e.code);
  }

  /** 触控摇杆回调：输入原始偏移比例（-1..1），内部做死区与归一化 */
  setJoystickVector(rawX: number, rawY: number): void {
    const n = normalizeStick(rawX, rawY);
    this.joyX = n.x;
    this.joyY = n.y;
    this.touchMoveActive = Math.hypot(this.joyX, this.joyY) > 0.001;
    if (this.touchMoveActive) this.lastSource = 'touch';
  }

  /** 触控动作按钮回调：按下沿触发一次动作，同时记录按住状态 */
  setVirtualButton(action: ActionName, pressed: boolean): void {
    if (pressed && !this.heldVirtual[action]) {
      this.latch[action] = true;
    }
    this.heldVirtual[action] = pressed;
    if (pressed) this.lastSource = 'touch';
  }

  setAimVector(x: number, y: number): void {
    this.aimX = x;
    this.aimY = y;
  }

  private anyKeyDown(codes: readonly string[]): boolean {
    for (const c of codes) if (this.keysDown.has(c)) return true;
    return false;
  }

  /**
   * 每个固定时间步调用一次：取走当前方向，并消费掉本步内累计的按键/点按边沿。
   * 即使某次点按在两帧之间完成（按下又松开），latch 也能保证动作不丢失。
   */
  consumeFrame(): InputFrame {
    const kb = GAME_CONFIG.keyBindings;
    let kx = 0;
    let ky = 0;
    if (this.anyKeyDown(kb.left)) kx -= 1;
    if (this.anyKeyDown(kb.right)) kx += 1;
    if (this.anyKeyDown(kb.up)) ky -= 1;
    if (this.anyKeyDown(kb.down)) ky += 1;
    const kLen = Math.hypot(kx, ky);
    if (kLen > 1) {
      kx /= kLen;
      ky /= kLen;
    }

    const moveX = this.touchMoveActive ? this.joyX : kx;
    const moveY = this.touchMoveActive ? this.joyY : ky;
    const source: InputSource = this.touchMoveActive ? 'touch' : this.lastSource;

    const frame: InputFrame = {
      moveX,
      moveY,
      attackPressed: this.latch.attack,
      attackHeld: this.anyKeyDown(kb.attack) || this.heldVirtual.attack,
      dashPressed: this.latch.dash,
      restartPressed: this.latch.restart,
      interactPressed: this.latch.interact,
      aimX: this.aimX,
      aimY: this.aimY,
      source,
    };
    this.latch.attack = false;
    this.latch.dash = false;
    this.latch.restart = false;
    this.latch.interact = false;
    return frame;
  }

  resetHeld(): void {
    this.keysDown.clear();
    this.heldVirtual.attack = false;
    this.heldVirtual.dash = false;
    this.heldVirtual.restart = false;
    this.heldVirtual.interact = false;
    this.joyX = 0;
    this.joyY = 0;
    this.aimX = 0;
    this.aimY = 0;
    this.touchMoveActive = false;
  }

  getDebugState(): { source: InputSource; joyX: number; joyY: number; keysDown: string[] } {
    return {
      source: this.lastSource,
      joyX: this.joyX,
      joyY: this.joyY,
      keysDown: Array.from(this.keysDown),
    };
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.target.removeEventListener('keydown', this.onKeyDownBound);
    this.target.removeEventListener('keyup', this.onKeyUpBound);
    this.target.removeEventListener('blur', this.onBlurBound);
    document.removeEventListener('visibilitychange', this.onBlurBound);
  }
}
