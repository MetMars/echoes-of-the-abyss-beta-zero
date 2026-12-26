import { TUNING } from './game/tuning';

/**
 * 引擎循环与键位配置。
 * 注意：玩家生命/移速/冲刺/无敌、武器伤害与范围、敌人生命/速度/攻击参数一律不在此定义，
 * 全部唯一来源为 docs/design/tuning-v0.1.json（见 src/game/tuning.ts）。
 */
export const GAME_CONFIG = {
  /** 逻辑像素分辨率：直接取 tuning-v0.1.json engine.logicalWidth/Height（320×180） */
  logicalWidth: TUNING.engine.logicalWidth,
  logicalHeight: TUNING.engine.logicalHeight,
  /** 图块边长：直接取 tuning-v0.1.json engine.tileSizePx（16） */
  tileSize: TUNING.engine.tileSizePx,
  /** 固定时间步：直接取 tuning-v0.1.json engine.fixedDtSec */
  fixedDt: TUNING.engine.fixedDtSec,
  /** 单帧最大累计时间与最大补偿步数（主循环保护参数，非战斗数值） */
  maxFrameDt: 0.1,
  maxStepsPerFrame: 5,
  input: {
    joystickDeadzone: TUNING.controlsMobile.joystick.deadzoneRatio,
  },
  /** 电脑键盘映射（KeyboardEvent.code） */
  keyBindings: {
    up: ['KeyW', 'ArrowUp'],
    down: ['KeyS', 'ArrowDown'],
    left: ['KeyA', 'ArrowLeft'],
    right: ['KeyD', 'ArrowRight'],
    attack: ['KeyJ', 'KeyZ'],
    dash: ['Space', 'KeyK', 'ShiftLeft', 'ShiftRight'],
    restart: ['KeyR'],
    interact: ['KeyE', 'Enter'],
  } as Record<string, string[]>,
} as const;
