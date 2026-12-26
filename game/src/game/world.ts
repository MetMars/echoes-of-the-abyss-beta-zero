import { TUNING } from './tuning';
import { DIRS, DOOR_WALL_TILES, type Dir, type RoomTemplate } from './content';

export const TILE_FLOOR = 0;
export const TILE_WALL = 1;

export interface BoxBody {
  x: number;
  y: number;
  halfW: number;
  halfH: number;
}

export interface MoveResult {
  hitX: boolean;
  hitY: boolean;
}

const EPS = 0.001;

/**
 * F1 单房间地图（由 content-f1.json 的 20×10 房间模板驱动）：
 * - 顶部 20px HUD + 320×160 房间外框（20×10 格，每格 16px）。
 * - 网格坐标：tx ∈ [0,19]，ty ∈ [0,9]，像素左上角 = (tx*16, 20+ty*16)。
 * - 模板字符：'#' 墙；'.' 'S' 'E' 'X' 'C' 'M' 都是可行走地板（只有 '#' 阻挡）。
 * - 门洞：只有该房 doors 字典列出的方向才有门洞；门开启时门洞 2 格可行走，关闭时等价 '#'。
 * - 只负责几何碰撞、图块查询与视线遮挡，不负责任何伤害结算。
 */
export class DungeonWorld {
  readonly tileSize = TUNING.engine.tileSizePx;
  readonly originY = TUNING.engine.hudHeightPx;
  readonly cols = TUNING.engine.roomOuterWidthPx / TUNING.engine.tileSizePx;
  readonly rows = TUNING.engine.roomOuterHeightPx / TUNING.engine.tileSizePx;
  readonly widthPx = TUNING.engine.roomOuterWidthPx;
  readonly heightPx = TUNING.engine.logicalHeight;
  readonly inner = TUNING.engine.innerWalkablePx;

  /** 当前房间模板的原始字符网格（渲染/调试用） */
  grid: string[] = [];
  readonly tiles: Uint8Array = new Uint8Array(this.cols * this.rows);
  /** 当前房间有哪些方向的门洞（来自 flow 房间图的 doors 字典） */
  doorDirs: Dir[] = [];
  /** 各方向门当前是否开启 */
  doorsOpen: Record<Dir, boolean> = { west: false, east: false, north: false, south: false };

  constructor() {
    this.loadTemplate({ cols: 20, rows: 10, grid: [] } as unknown as RoomTemplate, [], true);
  }

  /** 把模板网格装进世界；doorDirs 为该房实际存在的门方向；open 为初始开闭状态 */
  loadTemplate(tpl: Pick<RoomTemplate, 'grid'>, doorDirs: Dir[], open: boolean): void {
    this.grid = tpl.grid.slice();
    this.tiles.fill(TILE_WALL);
    for (let ty = 0; ty < this.rows; ty++) {
      const row = tpl.grid[ty] ?? '';
      for (let tx = 0; tx < this.cols; tx++) {
        this.tiles[ty * this.cols + tx] = row[tx] === '#' || row[tx] === undefined ? TILE_WALL : TILE_FLOOR;
      }
    }
    this.doorDirs = DIRS.filter((d) => doorDirs.includes(d));
    for (const d of DIRS) this.doorsOpen[d] = open;
  }

  setDoorOpen(dir: Dir, open: boolean): void {
    if (!this.doorDirs.includes(dir)) return;
    this.doorsOpen[dir] = open;
  }

  private isDoorWallTile(dir: Dir, tx: number, ty: number): boolean {
    return DOOR_WALL_TILES[dir].some((t) => t[0] === tx && t[1] === ty);
  }

  /** 越界格只有在「开着的门的门洞」才算可通行（让玩家中心能越过画布边界触发切房） */
  private passable(tx: number, ty: number): boolean {
    if (tx >= 0 && tx < this.cols && ty >= 0 && ty < this.rows) {
      if (this.tiles[ty * this.cols + tx] === TILE_FLOOR) return true;
      for (const d of this.doorDirs) {
        if (this.doorsOpen[d] && this.isDoorWallTile(d, tx, ty)) return true;
      }
      return false;
    }
    for (const d of this.doorDirs) {
      if (!this.doorsOpen[d]) continue;
      const wall = DOOR_WALL_TILES[d];
      if (d === 'west' && tx === -1 && wall.some((t) => t[1] === ty)) return true;
      if (d === 'east' && tx === this.cols && wall.some((t) => t[1] === ty)) return true;
      if (d === 'north' && ty === -1 && wall.some((t) => t[0] === tx)) return true;
      if (d === 'south' && ty === this.rows && wall.some((t) => t[0] === tx)) return true;
    }
    return false;
  }

  /** 格子是否阻挡（调试/渲染用；门洞开时地板） */
  getTile(tx: number, ty: number): number {
    return this.passable(tx, ty) ? TILE_FLOOR : TILE_WALL;
  }

  /** 该格是否是某个门方向的门洞墙格（渲染层据此决定是否画 door_closed） */
  doorDirAt(tx: number, ty: number): Dir | null {
    for (const d of this.doorDirs) if (this.isDoorWallTile(d, tx, ty)) return d;
    return null;
  }

  /** 矩形碰撞体（中心 + 半宽/半高）是否与墙/关闭的门洞相交 */
  collides(cx: number, cy: number, halfW: number, halfH: number): boolean {
    const x0 = cx - halfW + EPS;
    const x1 = cx + halfW - EPS;
    const y0 = cy - halfH + EPS;
    const y1 = cy + halfH - EPS;
    const tx0 = Math.floor(x0 / this.tileSize);
    const tx1 = Math.floor(x1 / this.tileSize);
    const ty0 = Math.floor((y0 - this.originY) / this.tileSize);
    const ty1 = Math.floor((y1 - this.originY) / this.tileSize);
    for (let ty = ty0; ty <= ty1; ty++) {
      for (let tx = tx0; tx <= tx1; tx++) {
        if (!this.passable(tx, ty)) return true;
      }
    }
    return false;
  }

  /** 分轴滑动 + 子步（单步位移 <= 2px 防穿墙），与 #5 相同的移动模型 */
  moveBody(body: BoxBody, dx: number, dy: number): MoveResult {
    const result: MoveResult = { hitX: false, hitY: false };
    const maxStep = 2;
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / maxStep));
    const sx = dx / steps;
    const sy = dy / steps;
    for (let i = 0; i < steps; i++) {
      if (sx !== 0) {
        const nx = body.x + sx;
        if (!this.collides(nx, body.y, body.halfW, body.halfH)) body.x = nx;
        else result.hitX = true;
      }
      if (sy !== 0) {
        const ny = body.y + sy;
        if (!this.collides(body.x, ny, body.halfW, body.halfH)) body.y = ny;
        else result.hitY = true;
      }
    }
    return result;
  }

  /** 视线：每 4px 采样一次，中心 1px 半径碰撞 */
  hasLineOfSight(x1: number, y1: number, x2: number, y2: number): boolean {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) return true;
    const steps = Math.ceil(dist / 4);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (this.collides(x1 + dx * t, y1 + dy * t, 1, 1)) return false;
    }
    return true;
  }

  /** 调试/复位用：把坐标夹到画布内 */
  clampInside(x: number, y: number, halfW: number, halfH: number): { x: number; y: number } {
    return {
      x: Math.max(halfW, Math.min(this.widthPx - halfW, x)),
      y: Math.max(this.originY + halfH, Math.min(this.heightPx - halfH, y)),
    };
  }

  /** 地板贴图变体用的稳定哈希 */
  tileHash(tx: number, ty: number): number {
    let h = (tx * 374761393 + ty * 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
  }
}
