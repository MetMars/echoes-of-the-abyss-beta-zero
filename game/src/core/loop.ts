import { GAME_CONFIG } from '../config';

/**
 * 固定时间步主循环（累加器模式）：
 * - update(dt) 永远以固定 1/60s 步长推进，保证不同刷新率（60/90/120Hz）下手感与碰撞结果一致；
 * - render(alpha) 传入剩余累加时间占比 alpha ∈ [0,1)，渲染层可做位置插值；
 * - 单帧时间与最大步数封顶，防止后台切回后一次补几十步卡死。
 */
export class FixedTimestepLoop {
  readonly fixedDt = GAME_CONFIG.fixedDt;
  private readonly maxFrameDt = GAME_CONFIG.maxFrameDt;
  private readonly maxSteps = GAME_CONFIG.maxStepsPerFrame;
  private accumulator = 0;
  private lastTime = 0;
  private rafId: number | null = null;
  private running = false;
  private tickCount = 0;

  constructor(
    private readonly update: (dt: number) => void,
    private readonly render: (alpha: number, frameDt: number) => void,
  ) {}

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    const frame = (now: number) => {
      if (!this.running) return;
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      this.advance(Math.max(0, Math.min(rawDt, this.maxFrameDt)));
      this.rafId = requestAnimationFrame(frame);
    };
    this.rafId = requestAnimationFrame(frame);
  }

  /** 纯逻辑推进一次（也供测试直接验证累加器行为） */
  advance(frameDt: number): number {
    this.accumulator += frameDt;
    let steps = 0;
    while (this.accumulator >= this.fixedDt && steps < this.maxSteps) {
      this.update(this.fixedDt);
      this.accumulator -= this.fixedDt;
      steps += 1;
      this.tickCount += 1;
    }
    if (steps >= this.maxSteps) {
      // 丢弃过量积压，避免持续卡顿
      this.accumulator = this.accumulator % this.fixedDt;
    }
    this.render(this.accumulator / this.fixedDt, frameDt);
    return steps;
  }

  getTicks(): number {
    return this.tickCount;
  }

  stop(): void {
    this.running = false;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.rafId = null;
  }
}
