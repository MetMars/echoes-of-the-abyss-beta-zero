import { SpriteBank, type SpriteKey } from './assets';
import type { EnemyEntity, GameScene, PlayerState } from './scene';
import { ELITE, STAIRS } from './content';
import { PATTERN_PARAMS, TUNING, reqNum } from './tuning';
import { drawFlowUi, uiViewState } from './flowUi';

const FONT: Record<string, string[]> = {
  A: ['010', '101', '111', '101', '101'],
  B: ['110', '101', '110', '101', '110'],
  C: ['011', '100', '100', '100', '011'],
  D: ['110', '101', '101', '101', '110'],
  E: ['111', '100', '110', '100', '111'],
  F: ['111', '100', '110', '100', '100'],
  G: ['011', '100', '101', '101', '011'],
  H: ['101', '101', '111', '101', '101'],
  I: ['111', '010', '010', '010', '111'],
  J: ['001', '001', '001', '101', '010'],
  K: ['101', '101', '110', '101', '101'],
  L: ['100', '100', '100', '100', '111'],
  M: ['101', '111', '111', '101', '101'],
  N: ['110', '101', '101', '101', '101'],
  O: ['010', '101', '101', '101', '010'],
  P: ['110', '101', '110', '100', '100'],
  Q: ['010', '101', '101', '010', '001'],
  R: ['110', '101', '110', '101', '101'],
  S: ['011', '100', '010', '001', '110'],
  T: ['111', '010', '010', '010', '010'],
  U: ['101', '101', '101', '101', '111'],
  V: ['101', '101', '101', '101', '010'],
  W: ['101', '101', '111', '111', '101'],
  X: ['101', '101', '010', '101', '101'],
  Y: ['101', '101', '010', '010', '010'],
  Z: ['111', '001', '010', '100', '111'],
  '0': ['111', '101', '101', '101', '111'],
  '1': ['010', '110', '010', '010', '111'],
  '2': ['110', '001', '010', '100', '111'],
  '3': ['110', '001', '010', '001', '110'],
  '4': ['101', '101', '111', '001', '001'],
  '5': ['111', '100', '110', '001', '110'],
  '6': ['011', '100', '111', '101', '111'],
  '7': ['111', '001', '010', '010', '010'],
  '8': ['111', '101', '111', '101', '111'],
  '9': ['111', '101', '111', '001', '110'],
  ' ': ['000', '000', '000', '000', '000'],
  '-': ['000', '000', '111', '000', '000'],
  '+': ['000', '010', '111', '010', '000'],
  ':': ['000', '010', '000', '010', '000'],
  '.': ['000', '000', '000', '000', '010'],
  '/': ['001', '001', '010', '100', '100'],
  '!': ['010', '010', '010', '000', '010'],
};

/**
 * 像素渲染层：320×180 逻辑画布，关闭平滑，所有绘制坐标与尺寸取整。
 * - 优先使用 assets/pixel（通过 manifest.json 只读加载的 SpriteBank）绘制；
 * - 若某素材缺失，退回纯色块占位（不报错崩溃）；
 * - 严格遵守 pixel-art-spec 与线程 #5 最新口径：
 *   1. 主角/敌人默认朝右，朝左只做水平翻转（ctx.scale(-1, 1)）；上下朝向共用同一帧；
 *   2. 攻击帧 24×16，左侧 16 列为主体格，三帧按 1:1:2 比例切分 tuning 攻击时长；
 *   3. 正下方是地板的墙格用 wall_front，其余用 wall_top；地面三变体按格子哈希取模选 floor_a/b/c_moss；
 *   4. 绘制层次：地面 → 墙体/柱子 → 拾取物 → 敌人 → 主角 → 特效 → 界面。
 */
export class PixelRenderer {
  readonly width = TUNING.engine.logicalWidth;
  readonly height = TUNING.engine.logicalHeight;
  private shakeX = 0;
  private shakeY = 0;

  constructor(
    private readonly ctx: CanvasRenderingContext2D,
    private readonly sprites: SpriteBank,
  ) {
    this.ctx.imageSmoothingEnabled = false;
  }

  render(scene: GameScene, alpha: number): void {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;

    if (scene.screenShake > 0.2 && (uiViewState.save?.settings.shake ?? true)) {
      this.shakeX = Math.round((Math.random() * 2 - 1) * scene.screenShake);
      this.shakeY = Math.round((Math.random() * 2 - 1) * scene.screenShake);
    } else {
      this.shakeX = 0;
      this.shakeY = 0;
    }

    // 虚空底色（调色板 void）
    ctx.fillStyle = '#0b0d17';
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.save();
    ctx.translate(this.shakeX, this.shakeY);

    this.drawRoom(scene);
    this.drawPickups(scene);
    this.drawAfterimages(scene);
    this.drawEnemies(scene, alpha);
    this.drawPlayer(scene.player, scene, alpha);
    this.drawProjectiles(scene, alpha);
    this.drawSlashes(scene);
    this.drawParticles(scene);
    this.drawFloatingTexts(scene);

    ctx.restore();

    // 受击边缘红闪
    if (scene.hurtFlash > 0.05) {
      ctx.fillStyle = '#d94f4f';
      ctx.globalAlpha = Math.min(0.45, scene.hurtFlash * 0.4);
      ctx.fillRect(0, 0, this.width, 3);
      ctx.fillRect(0, this.height - 3, this.width, 3);
      ctx.fillRect(0, 0, 3, this.height);
      ctx.fillRect(this.width - 3, 0, 3, this.height);
      ctx.globalAlpha = 1;
    }

    this.drawHud(scene);
  }

  private drawRoom(scene: GameScene): void {
    const ctx = this.ctx;
    const world = scene.world;
    const ts = world.tileSize; // 16
    const floorA = this.sprites.get('floor_a');
    const floorB = this.sprites.get('floor_b');
    const floorMoss = this.sprites.get('floor_c_moss');
    const wallTop = this.sprites.get('wall_top');
    const wallFront = this.sprites.get('wall_front');

    // 逐格绘制：墙格正下方是地板 → wall_front，否则 wall_top；
    // 地板按规范 §8：variantIndex = world.tileHash(tx, ty) % 3 → 0 floor_a / 1 floor_b / 2 floor_c_moss
    const doorImg = this.sprites.get('door_closed');
    for (let ty = 0; ty < world.rows; ty++) {
      for (let tx = 0; tx < world.cols; tx++) {
        const x = tx * ts;
        const y = world.originY + ty * ts;
        const doorDir = world.doorDirAt(tx, ty);
        if (doorDir && !world.doorsOpen[doorDir]) {
          // 关门：门洞 2 格各画一张 16×16 door_closed.png（不拉伸不裁切不旋转）
          if (doorImg) {
            ctx.drawImage(doorImg, x, y, ts, ts);
          } else {
            ctx.fillStyle = '#5a3d2b';
            ctx.fillRect(x, y, ts, ts);
            ctx.fillStyle = '#c98a4b';
            ctx.fillRect(x + 2, y + 2, ts - 4, ts - 4);
            ctx.fillStyle = '#14182a';
            ctx.fillRect(x + 7, y + 5, 2, 4);
          }
          continue;
        }
        if (world.getTile(tx, ty) === 1) {
          const isFront = world.getTile(tx, ty + 1) !== 1;
          const img = isFront ? wallFront : wallTop;
          if (img) {
            ctx.drawImage(img, x, y, ts, ts);
          } else {
            ctx.fillStyle = isFront ? '#414a73' : '#1e2238';
            ctx.fillRect(x, y, ts, ts);
            if (isFront) {
              ctx.fillStyle = '#5f6b9c';
              ctx.fillRect(x, y, ts, 3);
            }
          }
        } else {
          const variantIndex = world.tileHash(tx, ty) % 3;
          const img = variantIndex === 0 ? floorA : variantIndex === 1 ? floorB : floorMoss;
          if (img) {
            ctx.drawImage(img, x, y, ts, ts);
          } else {
            ctx.fillStyle = (tx + ty) % 2 === 0 ? '#2c3252' : '#1e2238';
            ctx.fillRect(x, y, ts, ts);
          }
        }
      }
    }

    // stairs_down：Boss 死亡奖励与草稿结算后出现；appearing alpha 0.35 不可交互 → active 全亮+光晕
    if (scene.portalState !== 'hidden') {
      const [sx, sy] = STAIRS.rectPx;
      const stairsImg = this.sprites.get('stairs_down');
      ctx.save();
      ctx.globalAlpha = scene.portalState === 'appearing' ? 0.35 : 1;
      if (stairsImg) {
        ctx.drawImage(stairsImg, sx, sy, 16, 16);
      } else {
        ctx.fillStyle = '#14182a';
        ctx.fillRect(sx, sy, 16, 16);
        ctx.fillStyle = '#c8d4e6';
        for (let i = 0; i < 4; i++) ctx.fillRect(sx + 2 + i * 3, sy + 2 + i * 3, 12 - i * 3, 2);
      }
      ctx.restore();
      if (scene.portalState === 'active') {
        const pulse = Math.floor(scene.tickCount / 15) % 2;
        ctx.fillStyle = pulse === 0 ? '#ffd166' : '#fff3b0';
        ctx.fillRect(sx - 2, sy - 2, 3, 3);
        ctx.fillRect(sx + 15, sy - 2, 3, 3);
        ctx.fillRect(sx - 2, sy + 15, 3, 3);
        ctx.fillRect(sx + 15, sy + 15, 3, 3);
        this.drawText('E', sx + 6, sy - 8, '#ffd166', 1);
      }
    }

    // 宝箱 C 格（chest.png 正式素材，16×16；开过后半透明显示已开启状态）
    const ch = scene.chestInfo();
    if (ch) {
      const chestImg = this.sprites.get('chest');
      ctx.save();
      ctx.globalAlpha = ch.opened ? 0.45 : 1;
      if (chestImg) ctx.drawImage(chestImg, Math.round(ch.x) - 8, Math.round(ch.y) - 8, 16, 16);
      else { ctx.fillStyle = '#f5c542'; ctx.fillRect(Math.round(ch.x) - 6, Math.round(ch.y) - 5, 12, 10); }
      ctx.restore();
    }
  }

  private drawPickups(scene: GameScene): void {
    const ctx = this.ctx;
    const coinImg = this.sprites.get('coin');
    const heartImg = this.sprites.get('heart');
    for (const it of scene.pickups) {
      const x = Math.round(it.x);
      const y = Math.round(it.y);
      if (it.kind === 'coin') {
        if (coinImg) {
          ctx.drawImage(coinImg, x - 6, y - 6, 12, 12);
        } else {
          ctx.fillStyle = '#f5c542';
          ctx.fillRect(x - 2, y - 2, 5, 5);
        }
      } else if (it.kind === 'blood_orb') {
        if (heartImg) {
          ctx.drawImage(heartImg, x - 6, y - 6, 12, 12);
        } else {
          ctx.fillStyle = '#d94f4f';
          ctx.fillRect(x - 3, y - 3, 6, 6);
        }
      } else {
        // xp_gem 正式素材（assets/pixel/pickups/xp_gem.png，16×16，锚点 0,0）
        const gemImg = this.sprites.get('xp_gem');
        if (gemImg) ctx.drawImage(gemImg, x - 8, y - 8, 16, 16);
        else { ctx.fillStyle = '#6fe3f0'; ctx.fillRect(x - 3, y - 3, 6, 6); }
      }
    }
  }

  private drawAfterimages(scene: GameScene): void {
    const ctx = this.ctx;
    for (const a of scene.afterimages) {
      ctx.fillStyle = '#6fe3f0';
      ctx.globalAlpha = Math.max(0, (a.life / a.maxLife) * 0.45);
      ctx.fillRect(Math.round(a.x) - 5, Math.round(a.y) - 7, 10, 14);
    }
    ctx.globalAlpha = 1;
  }

  private drawEnemies(scene: GameScene, alpha: number): void {
    const ctx = this.ctx;
    for (const e of scene.enemies) {
      if (!e.alive) continue;
      const ix = Math.round(e.prevX + (e.x - e.prevX) * alpha);
      const iy = Math.round(e.prevY + (e.y - e.prevY) * alpha);
      if (e.isBoss) {
        this.drawBoss(e, ix, iy, scene);
        continue;
      }
      const eliteScale = e.isElite ? ELITE.radiusMult : 1;

      // 攻击前摇预警标记（按状态机清晰区分）
      if (e.state === 'windup') {
        const progress = Math.max(0, Math.min(1, 1 - e.stateTimer / Math.max(0.01, e.windupSec)));
        if (e.typeId === 'slime') {
          // 史莱姆前摇：脚底预警圈 + 锁定扑击方向小箭头
          ctx.fillStyle = '#f2a08a';
          ctx.fillRect(ix - 8, iy + 5, 16, 2);
          ctx.fillStyle = '#d94f4f';
          ctx.fillRect(Math.round(ix + e.lockDirX * 14) - 2, Math.round(iy + e.lockDirY * 14) - 2, 4, 4);
        } else if (e.typeId === 'bat') {
          // 蝙蝠前摇：红色咬击范围像素框
          ctx.fillStyle = '#d94f4f';
          ctx.fillRect(ix - 3, iy - 12, 6, 2);
          ctx.fillStyle = '#f2a08a';
          ctx.fillRect(ix - 1, iy - 14, 2, 2);
        } else if (e.typeId === 'skeleton_archer') {
          // 射手前摇：弓身发光点 + 向锁定目标方向的短瞄准虚线
          ctx.fillStyle = '#f5c542';
          const len = Math.round(14 + progress * 18);
          for (let d = 8; d <= len; d += 5) {
            ctx.fillRect(Math.round(ix + e.lockDirX * d) - 1, Math.round(iy + e.lockDirY * d) - 1, 2, 2);
          }
          ctx.fillStyle = '#f4f6fb';
          ctx.fillRect(ix + (e.facingSign > 0 ? 5 : -7), iy - 2, 3, 3);
        }
      }

      // 选择精灵帧（2 帧循环，300ms/帧，pixel-art-spec §7）
      const frame = Math.floor(e.animTime / PATTERN_PARAMS.enemyFrameSec) % 2;
      const key: SpriteKey = e.isElite
        ? e.typeId === 'slime'
          ? (frame === 0 ? 'slime_elite_0' : 'slime_elite_1')
          : (frame === 0 ? 'skeleton_elite_0' : 'skeleton_elite_1')
        : e.typeId === 'slime'
          ? (frame === 0 ? 'slime_0' : 'slime_1')
          : e.typeId === 'bat'
            ? (frame === 0 ? 'bat_0' : 'bat_1')
            : (frame === 0 ? 'skeleton_0' : 'skeleton_1');
      const img = this.sprites.get(key);
      const mask = this.sprites.getWhiteMask(key);
      const isFlash = e.hurtTimer > 0 || (e.state === 'windup' && Math.floor(scene.tickCount / 4) % 2 === 0);

      // 史莱姆前摇压扁（纯整数像素缩放，无平滑）；精英按 eliteVariant.radiusMult 放大精灵
      const drawW = Math.round(16 * eliteScale);
      const drawH = Math.round((e.typeId === 'slime' && e.state === 'windup' ? 12 : 16) * eliteScale);
      const drawTop = e.typeId === 'slime' && e.state === 'windup' ? iy - Math.round(4 * eliteScale) : iy - Math.round(8 * eliteScale);

      const drawObj = isFlash && mask ? mask : img;
      if (drawObj) {
        if (e.isElite && drawW !== 16 && drawH !== 16) {
          // 精英 1.25 倍：先按 floor(d*16/20) 最近邻规则自写像素映射到整数尺寸画布，再 1:1 drawImage（避免浏览器像素中心采样偏差）
          const pre = this.getNearestScaled(drawObj, drawW, drawH, `${key}:${isFlash ? 'm' : 's'}:${drawW}x${drawH}`);
          this.drawSpriteFlipped(pre, ix - drawW / 2, drawTop, drawW, drawH, e.facingSign < 0);
        } else {
          this.drawSpriteFlipped(drawObj, ix - drawW / 2, drawTop, drawW, drawH, e.facingSign < 0);
        }
      } else {
        ctx.fillStyle = isFlash
          ? '#f4f6fb'
          : e.typeId === 'slime'
            ? '#58d68d'
            : e.typeId === 'bat'
              ? '#8a6be0'
              : '#e8e2c8';
        ctx.fillRect(ix - e.radiusPx, iy - e.radiusPx, e.radiusPx * 2, e.radiusPx * 2);
      }

      // 史莱姆扑击/蝙蝠咬击有效阶段描边高亮
      if (e.state === 'lunge' || e.state === 'bite') {
        ctx.fillStyle = '#f2a08a';
        ctx.fillRect(ix - 8, drawTop - 2, 16, 1);
      }

      // 受伤后显示小血条
      if (e.hp < e.maxHp) {
        const bw = 14;
        const bx = ix - 7;
        const by = iy - 12;
        ctx.fillStyle = '#14182a';
        ctx.fillRect(bx, by, bw, 3);
        ctx.fillStyle = '#d94f4f';
        ctx.fillRect(bx + 1, by + 1, Math.max(0, Math.round((bw - 2) * (e.hp / e.maxHp))), 1);
      }
    }
  }

  /** 深渊守卫正式精灵（boss/abyss_warden_idle_0/1.png，32×32，锚点 16,16）+ 前摇/无敌提示 */
  private drawBoss(e: EnemyEntity, ix: number, iy: number, scene: GameScene): void {
    const ctx = this.ctx;
    const flash = e.hurtTimer > 0 || (e.bossOp === 'telegraph' && Math.floor(scene.tickCount / 4) % 2 === 0);
    const frame = Math.floor(scene.runTime / 0.45) % 2;
    const key: SpriteKey = frame === 0 ? 'boss_idle_0' : 'boss_idle_1';
    const img = this.sprites.get(key);
    const mask = this.sprites.getWhiteMask(key);
    ctx.fillStyle = '#14182a';
    ctx.fillRect(ix - 12, iy + 13, 24, 3);
    if (img) {
      ctx.drawImage(flash && mask ? mask : img, ix - 16, iy - 16, 32, 32);
      if (e.bossInvuln > 0) {
        ctx.strokeStyle = '#f4f6fb';
        ctx.strokeRect(ix - 16.5, iy - 16.5, 33, 33);
      }
    } else {
      ctx.fillStyle = flash ? '#f4f6fb' : '#6c4bd1';
      ctx.fillRect(ix - 12, iy - 14, 24, 28);
    }
    if (e.bossOp === 'telegraph') {
      // 冲锋前摇：沿锁定方向的红色像素虚线
      ctx.fillStyle = '#ff5d73';
      for (let d = 16; d < 110; d += 8) {
        ctx.fillRect(Math.round(ix + e.lockDirX * d) - 1, Math.round(iy + e.lockDirY * d) - 1, 3, 3);
      }
    }
    if (e.bossOp === 'charge') {
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(ix - 12, iy - 16, 24, 2);
    }
  }

  private drawPlayer(p: PlayerState, scene: GameScene, alpha: number): void {
    const ctx = this.ctx;
    const x = Math.round(p.prevX + (p.x - p.prevX) * alpha);
    const y = Math.round(p.prevY + (p.y - p.prevY) * alpha);

    // 受伤/冲刺无敌闪烁（攻击帧保持完全不透明）
    if (p.invulnTimer > 0 && p.alive && p.attackTimer <= 0 && Math.floor(scene.tickCount / 4) % 2 === 0) {
      ctx.globalAlpha = 0.5;
    }

    const moving = Math.hypot(p.vx, p.vy) > 8;
    const flipLeft = scene.facingLeft();
    let key: SpriteKey;
    let isAttackFrame = false;

    if (p.attackTimer > 0 && p.attackAnimDuration > 0) {
      // 按 1:1:2 比例切分 tuning 中的攻击时长（不写死 240ms）
      const elapsedRatio = 1 - p.attackTimer / p.attackAnimDuration;
      const frame = elapsedRatio < 0.25 ? 0 : elapsedRatio < 0.5 ? 1 : 2;
      key = frame === 0 ? 'hero_attack_0' : frame === 1 ? 'hero_attack_1' : 'hero_attack_2';
      isAttackFrame = true;
    } else if (moving) {
      const f = Math.floor(p.walkCycle / PATTERN_PARAMS.heroWalkFrameSec) % 4;
      key = f === 0 ? 'hero_walk_0' : f === 1 ? 'hero_walk_1' : f === 2 ? 'hero_walk_2' : 'hero_walk_3';
    } else {
      const f = Math.floor(scene.runTime / PATTERN_PARAMS.heroIdleFrameSec) % 2;
      key = f === 0 ? 'hero_idle_0' : 'hero_idle_1';
    }

    const img = this.sprites.get(key);
    const drawW = isAttackFrame ? 24 : 16;
    const drawH = 16;
    // 主体格始终为 16×16，左上角为 (x - 8, y - 8)；攻击帧右侧多出 8px 放剑
    const bodyLeft = x - 8;
    const bodyTop = y - 8;

    if (img) {
      if (flipLeft) {
        ctx.save();
        ctx.translate(x + 8, bodyTop);
        ctx.scale(-1, 1);
        ctx.drawImage(img, 0, 0, drawW, drawH);
        ctx.restore();
      } else {
        ctx.drawImage(img, bodyLeft, bodyTop, drawW, drawH);
      }
    } else {
      // 占位红披风色块（对齐 pixel-art-spec 主角配色）
      ctx.fillStyle = '#d94f4f';
      ctx.fillRect(x - 5, y - 6, 10, 12);
      ctx.fillStyle = '#f2c9a0';
      ctx.fillRect(x - 3, y - 5, 6, 4);
    }

    ctx.globalAlpha = 1;
  }

  private drawSpriteFlipped(
    img: HTMLImageElement | HTMLCanvasElement,
    left: number,
    top: number,
    w: number,
    h: number,
    flipLeft: boolean,
  ): void {
    const ctx = this.ctx;
    if (flipLeft) {
      ctx.save();
      ctx.translate(left + w, top);
      ctx.scale(-1, 1);
      ctx.drawImage(img, 0, 0, w, h);
      ctx.restore();
    } else {
      ctx.drawImage(img, left, top, w, h);
    }
  }

  private drawProjectiles(scene: GameScene, alpha: number): void {
    const ctx = this.ctx;
    for (const pr of scene.projectiles) {
      const ix = Math.round(pr.prevX + (pr.x - pr.prevX) * alpha);
      const iy = Math.round(pr.prevY + (pr.y - pr.prevY) * alpha);
      const key: SpriteKey | null =
        pr.ownerType === 'weapon_shortbow'
          ? 'proj_arrow_shortbow'
          : pr.ownerType === 'weapon_staff'
            ? 'proj_bolt_staff'
            : pr.ownerType === 'sword_wave'
              ? null
              : pr.ownerType.includes('skeleton')
                ? 'proj_arrow_skeleton'
                : 'proj_orb_abyss';
      const img = key ? this.sprites.get(key) : undefined;
      const ang = Math.atan2(pr.vy, pr.vx);
      if (img) {
        // 素材默认朝右 0°，绕锚点 (8,8) 按速度方向角旋转（imageSmoothingEnabled=false）
        ctx.save();
        ctx.translate(ix, iy);
        ctx.rotate(ang);
        ctx.drawImage(img, -8, -8, 16, 16);
        ctx.restore();
      } else {
        // wave_sword.png 为延后未做项：程序绘制短青色剑气条（不伪造 PNG）
        ctx.save();
        ctx.translate(ix, iy);
        ctx.rotate(ang);
        ctx.fillStyle = '#6fe3f0';
        ctx.fillRect(-6, -2, 12, 4);
        ctx.fillStyle = '#e6fbff';
        ctx.fillRect(-4, -1, 8, 2);
        ctx.restore();
      }
    }
  }

  /** 精英 20×20 最近邻放大缓存（与 drawSpriteFlipped 组合后无任何二次缩放） */
  private scaledCache = new Map<string, HTMLCanvasElement>();

  private getNearestScaled(src: HTMLImageElement | HTMLCanvasElement, dstW: number, dstH: number, cacheKey: string): HTMLCanvasElement {
    const hit = this.scaledCache.get(cacheKey);
    if (hit) return hit;
    const sw = (src as HTMLImageElement).naturalWidth || (src as HTMLCanvasElement).width;
    const sh = (src as HTMLImageElement).naturalHeight || (src as HTMLCanvasElement).height;
    const sCan = document.createElement('canvas');
    sCan.width = sw; sCan.height = sh;
    const sctx = sCan.getContext('2d')!;
    sctx.imageSmoothingEnabled = false;
    sctx.drawImage(src, 0, 0);
    const srcData = sctx.getImageData(0, 0, sw, sh).data;
    const out = document.createElement('canvas');
    out.width = dstW; out.height = dstH;
    const octx = out.getContext('2d')!;
    octx.imageSmoothingEnabled = false;
    const outImg = octx.createImageData(dstW, dstH);
    outImg.data.set(nearestScaleRgba(srcData, sw, sh, dstW, dstH));
    octx.putImageData(outImg, 0, 0);
    this.scaledCache.set(cacheKey, out);
    return out;
  }

  private drawSlashes(scene: GameScene): void {
    const ctx = this.ctx;
    for (const s of scene.slashes) {
      const range = reqNum(s.rangePx, 'slash.rangePx');
      const halfAngle = (s.arcDeg / 2) * (Math.PI / 180);
      const t = 1 - s.life / s.maxLife;
      const r = range * (0.65 + t * 0.35);
      const steps = 18;
      for (let i = 0; i <= steps; i++) {
        const a = s.angle - halfAngle + (2 * halfAngle * i) / steps;
        const rx = Math.round(s.x + Math.cos(a) * r);
        const ry = Math.round(s.y + Math.sin(a) * r);
        ctx.fillStyle = i % 3 === 0 ? '#f4f6fb' : '#c8d4e6';
        ctx.fillRect(rx - 1, ry - 1, t < 0.5 ? 3 : 2, t < 0.5 ? 3 : 2);
      }
    }
  }

  private drawParticles(scene: GameScene): void {
    const ctx = this.ctx;
    for (const pt of scene.particles) {
      ctx.globalAlpha = Math.max(0, Math.min(1, pt.life / pt.maxLife + 0.2));
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
    }
    ctx.globalAlpha = 1;
  }

  private drawFloatingTexts(scene: GameScene): void {
    for (const ft of scene.floatingTexts) {
      this.drawText(ft.text, Math.round(ft.x) - ft.text.length * 2, Math.round(ft.y), ft.color, 1);
    }
  }

  private drawHud(scene: GameScene): void {
    // #10：9 界面 66 元素坐标全部由 flow-ui-f1.json（flowUi.ts）绘制
    drawFlowUi(this.ctx, this.sprites, scene, (t, x, y, c, s) => this.drawText(t, x, y, c, s));
    // 房间预警/清房/重开短暂横幅放在 Boss 血条下方（y=42），不占规格 66 元素 rect
    const rt = scene.rooms[scene.currentRoomId];
    let banner = '';
    let color = '#58d68d';
    if (rt.phase === 'warning' && scene.flowState === 'playing' && scene.overlay === null) { banner = 'DOORS CLOSE'; color = '#f2a08a'; }
    else if (scene.roomClear && scene.flowState === 'playing' && scene.overlay === null && !scene.bossFightActive) { banner = 'ROOM CLEAR'; color = '#58d68d'; }
    else if (scene.restartBannerTimer > 0 && scene.flowState === 'playing') { banner = `ROOM ${scene.currentRoomId}`; color = '#6fe3f0'; }
    if (banner) {
      const by = scene.bossFightActive ? 42 : 23;
      const w = banner.length * 4 + 10;
      const ctx = this.ctx;
      ctx.fillStyle = 'rgba(20,24,42,0.85)';
      ctx.fillRect(Math.round((this.width - w) / 2), by, w, 11);
      this.drawText(banner, Math.round((this.width - banner.length * 4) / 2), by + 3, color, 1);
    }
  }

  drawText(text: string, x: number, y: number, color: string, scale: number): void {
    const ctx = this.ctx;
    ctx.fillStyle = color;
    let cursorX = Math.round(x);
    const sy = Math.round(y);
    for (const rawChar of text.toUpperCase()) {
      const glyph = FONT[rawChar] ?? FONT[' '];
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 3; c++) {
          if (glyph[r][c] === '1') {
            ctx.fillRect(cursorX + c * scale, sy + r * scale, scale, scale);
          }
        }
      }
      cursorX += 4 * scale;
    }
  }
}

/**
 * 精英最近邻放大源像素下标：srcIndex = floor(dstIndex * srcSize / dstSize)。
 * 纯函数导出供 verify 直接核对 16→20 映射为 [0,0,1,2,3,4,4,5,6,7,8,8,9,10,11,12,12,13,14,15]。
 */
export function eliteNearestSourceIndex(dstIndex: number, srcSize: number, dstSize: number): number {
  return Math.min(srcSize - 1, Math.floor((dstIndex * srcSize) / dstSize));
}

/** 与 getNearestScaled 共用的纯像素最近邻映射：源像素 sx=floor(dx*sw/dstW)、sy=floor(dy*sh/dstH) */
export function nearestScaleRgba(srcData: ArrayLike<number>, sw: number, sh: number, dstW: number, dstH: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(dstW * dstH * 4);
  for (let dy = 0; dy < dstH; dy++) {
    const sy = eliteNearestSourceIndex(dy, sh, dstH);
    for (let dx = 0; dx < dstW; dx++) {
      const sx = eliteNearestSourceIndex(dx, sw, dstW);
      const si = (sy * sw + sx) * 4;
      const di = (dy * dstW + dx) * 4;
      out[di] = srcData[si];
      out[di + 1] = srcData[si + 1];
      out[di + 2] = srcData[si + 2];
      out[di + 3] = srcData[si + 3];
    }
  }
  return out;
}

export type { EnemyEntity };
