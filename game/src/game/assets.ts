/**
 * 像素素材加载器（只读引用 assets/pixel）：
 * - 路径严格取自 assets/pixel/manifest.json 的 assets[].path（遵守 pixel-art-spec §8：不手写文件名）；
 * - dev/preview 由 Vite publicDir 直接从 ../assets/pixel 提供；build 复制到 game/dist 根目录；
 * - 某张素材加载失败时不报错崩溃，renderer 自动退回像素占位色块，并在 getState().assets 如实暴露。
 */
import manifestJson from '../../../assets/pixel/manifest.json';

interface ManifestEntry {
  path: string;
  width: number;
  height: number;
  kind: string;
  enemy?: string;
  anim?: string;
  frame?: number;
  item?: string;
  tile?: string;
  variant?: string;
  role?: string;
}

const manifest = manifestJson as unknown as { assets: ManifestEntry[] };
const ASSET_PREFIX = 'assets/pixel/';

export function spriteUrl(relativeOrFullPath: string): string {
  const clean = relativeOrFullPath.replace(/^\.\//, '');
  const rel = clean.startsWith(ASSET_PREFIX)
    ? clean.slice(ASSET_PREFIX.length)
    : clean.replace(/^\/+/, '');
  // Vite publicDir = ../assets/pixel：素材直接映射在站点根（如 touch/btn_attack.png），
  // 构建后也会复制到 game/dist/<rel>；返回相对 document.baseURI 的裸路径兼容 dev/preview/dist 根服务。
  return rel;
}

/** 祝福图标路径（21 张已交付 PNG，路径取自 manifest，不手写文件名） */
export function iconUrl(blessingId: string): string | undefined {
  const entry = findEntry((e) => e.kind === 'icon' && (e.role === `blessing_${blessingId}` || e.path.endsWith(`/blessing_${blessingId}.png`)));
  return entry ? spriteUrl(entry.path) : undefined;
}

function findEntry(pred: (e: ManifestEntry) => boolean): ManifestEntry | undefined {
  return manifest.assets.find(pred);
}

export type SpriteKey =
  | 'hero_idle_0' | 'hero_idle_1'
  | 'hero_walk_0' | 'hero_walk_1' | 'hero_walk_2' | 'hero_walk_3'
  | 'hero_attack_0' | 'hero_attack_1' | 'hero_attack_2'
  | 'slime_0' | 'slime_1'
  | 'bat_0' | 'bat_1'
  | 'skeleton_0' | 'skeleton_1'
  | 'coin' | 'heart'
  | 'floor_a' | 'floor_b' | 'floor_c_moss'
  | 'wall_top' | 'wall_front' | 'door_closed' | 'stairs_down'
  | 'hp_frame' | 'hp_fill'
  | 'boss_idle_0' | 'boss_idle_1'
  | 'slime_elite_0' | 'slime_elite_1'
  | 'skeleton_elite_0' | 'skeleton_elite_1'
  | 'proj_arrow_shortbow' | 'proj_arrow_skeleton' | 'proj_bolt_staff' | 'proj_orb_abyss'
  | 'xp_gem' | 'chest'
  | 'ui_btn_attack' | 'ui_btn_dash' | 'ui_btn_pause' | 'ui_btn_interact' | 'ui_joy_base' | 'ui_joy_knob';

function entryToKeySpec(): Array<[SpriteKey, (e: ManifestEntry) => boolean]> {
  const specs: Array<[SpriteKey, (e: ManifestEntry) => boolean]> = [];
  const hero = (anim: string, frame: number) => (e: ManifestEntry) => e.kind === 'hero' && e.anim === anim && e.frame === frame;
  const enemy = (id: string, frame: number) => (e: ManifestEntry) => e.kind === 'enemy' && e.enemy === id && !e.path.includes('_elite_') && e.frame === frame;
  const eliteEnemy = (slug: string, frame: number) => (e: ManifestEntry) => e.kind === 'enemy' && e.path.includes(`${slug}_elite_`) && e.frame === frame;
  const pickup = (item: string) => (e: ManifestEntry) => e.kind === 'pickup' && e.item === item;
  const tile = (name: string, variant?: string) => (e: ManifestEntry) => e.kind === 'tile' && e.tile === name && (variant === undefined || e.variant === variant);
  const uiRole = (role: string) => (e: ManifestEntry) => e.kind === 'ui' && e.role === role;
  const touchRole = (role: string) => (e: ManifestEntry) => e.kind === 'touch' && e.role === role;
  const bossFrame = (frame: number) => (e: ManifestEntry) => e.kind === 'boss' && e.role === 'abyss_warden' && e.frame === frame;
  const projRole = (role: string) => (e: ManifestEntry) => e.kind === 'projectile' && e.role === role;

  for (let i = 0; i < 2; i++) specs.push([`hero_idle_${i}` as SpriteKey, hero('idle', i)]);
  for (let i = 0; i < 4; i++) specs.push([`hero_walk_${i}` as SpriteKey, hero('walk', i)]);
  for (let i = 0; i < 3; i++) specs.push([`hero_attack_${i}` as SpriteKey, hero('attack', i)]);
  for (let i = 0; i < 2; i++) {
    specs.push([`slime_${i}` as SpriteKey, enemy('slime', i)]);
    specs.push([`bat_${i}` as SpriteKey, enemy('bat', i)]);
    specs.push([`skeleton_${i}` as SpriteKey, enemy('skeleton', i)]);
    specs.push([`slime_elite_${i}` as SpriteKey, eliteEnemy('slime', i)]);
    specs.push([`skeleton_elite_${i}` as SpriteKey, eliteEnemy('skeleton_archer', i)]);
    specs.push([`boss_idle_${i}` as SpriteKey, bossFrame(i)]);
  }
  specs.push(['coin', pickup('coin')]);
  specs.push(['heart', pickup('heart')]);
  specs.push(['xp_gem', pickup('xp_gem')]);
  specs.push(['chest', pickup('chest')]);
  specs.push(['proj_arrow_shortbow', projRole('arrow_shortbow')]);
  specs.push(['proj_arrow_skeleton', projRole('arrow_skeleton_archer')]);
  specs.push(['proj_bolt_staff', projRole('bolt_staff')]);
  specs.push(['proj_orb_abyss', projRole('orb_abyss_warden')]);
  specs.push(['floor_a', tile('floor', 'a')]);
  specs.push(['floor_b', tile('floor', 'b')]);
  specs.push(['floor_c_moss', tile('floor', 'c_moss')]);
  specs.push(['wall_top', tile('wall_top')]);
  specs.push(['wall_front', tile('wall_front')]);
  specs.push(['door_closed', tile('door_closed')]);
  specs.push(['stairs_down', tile('stairs_down')]);
  specs.push(['hp_frame', uiRole('hp_bar_frame')]);
  specs.push(['hp_fill', uiRole('hp_bar_fill')]);
  specs.push(['ui_btn_attack', touchRole('btn_attack')]);
  specs.push(['ui_btn_dash', touchRole('btn_dash')]);
  specs.push(['ui_btn_pause', touchRole('btn_pause')]);
  specs.push(['ui_btn_interact', touchRole('btn_interact')]);
  specs.push(['ui_joy_base', touchRole('joystick_base')]);
  specs.push(['ui_joy_knob', touchRole('joystick_knob')]);
  return specs;
}

export class SpriteBank {
  private images = new Map<SpriteKey, HTMLImageElement>();
  private whiteMasks = new Map<SpriteKey, HTMLCanvasElement>();
  private failed: SpriteKey[] = [];
  private missingInManifest: SpriteKey[] = [];

  async loadAll(): Promise<void> {
    const specs = entryToKeySpec();
    await Promise.all(specs.map(([key, pred]) => {
      const entry = findEntry(pred);
      if (!entry) {
        this.missingInManifest.push(key);
        this.failed.push(key);
        return Promise.resolve();
      }
      return new Promise<void>((resolve) => {
        const img = new Image();
        img.onload = () => {
          this.images.set(key, img);
          this.whiteMasks.set(key, makeWhiteMask(img));
          resolve();
        };
        img.onerror = () => {
          this.failed.push(key);
          resolve();
        };
        img.src = spriteUrl(entry.path);
      });
    }));
  }

  get(key: SpriteKey): HTMLImageElement | undefined {
    return this.images.get(key);
  }

  /** 用纯白剪影实现受击闪白 / 前摇发光（整数像素 1:1 绘制，不使用滤镜模糊边缘） */
  getWhiteMask(key: SpriteKey): HTMLCanvasElement | undefined {
    return this.whiteMasks.get(key);
  }

  /** 读取清单中的相对路径（用于 CSS 背景图设置等） */
  urlFor(key: SpriteKey): string | undefined {
    const spec = entryToKeySpec().find(([k]) => k === key);
    if (!spec) return undefined;
    const entry = findEntry(spec[1]);
    return entry ? spriteUrl(entry.path) : undefined;
  }

  getStatus() {
    const specs = entryToKeySpec();
    return {
      total: specs.length,
      loaded: this.images.size,
      failedCount: this.failed.length,
      failedKeys: [...this.failed],
      missingInManifest: [...this.missingInManifest],
      source: 'assets/pixel/manifest.json（只读，经 Vite publicDir 映射）',
    };
  }
}

function makeWhiteMask(img: HTMLImageElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth || img.width;
  c.height = img.naturalHeight || img.height;
  const mctx = c.getContext('2d');
  if (mctx) {
    mctx.imageSmoothingEnabled = false;
    mctx.drawImage(img, 0, 0);
    mctx.globalCompositeOperation = 'source-in';
    mctx.fillStyle = '#ffffff';
    mctx.fillRect(0, 0, c.width, c.height);
  }
  return c;
}
