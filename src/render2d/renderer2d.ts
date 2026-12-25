import type { GameEvent } from '../core/events';
import { lerp, lerpAngle } from '../core/math';
import type { HitShape } from '../data/schemas';
import type { Entity } from '../sim/types';
import { SimWorld, TOWN_NPCS } from '../sim/world';
import { getRarityStyle } from '../ui/itemArt';

export interface ScreenMobBar {
  id: number;
  name: string;
  level: number;
  hp: number;
  maxHp: number;
  tier: string;
  x: number;
  y: number;
}

export interface FloatingNumber {
  id: number;
  x: number;
  y: number;
  worldX: number;
  worldY: number;
  worldZ: number;
  text: string;
  subTag: string;
  isCrit: boolean;
  isGuard: boolean;
  life: number;
  maxLife: number;
}

export type HeroGender = 'female' | 'male';

interface SpriteAsset {
  img: HTMLImageElement;
  loaded: boolean;
}

interface SlashVfx {
  x: number;
  z: number;
  facing: number;
  radius: number;
  angleRad: number;
  color: string;
  kind: 'arc' | 'circle' | 'line' | 'magic';
  life: number;
  maxLife: number;
  isTelegraph: boolean;
}

interface Particle2D {
  x: number;
  y: number; // height above ground
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  color: string;
  kind: 'spark' | 'petal' | 'ring' | 'dust';
  rot: number;
  vrot: number;
  life: number;
  maxLife: number;
}

interface Afterimage {
  x: number;
  y: number;
  z: number;
  flipX: boolean;
  life: number;
  maxLife: number;
}

interface WorldProp {
  key: 'torii' | 'sakura' | 'crystal' | 'lantern';
  x: number;
  z: number;
  scale: number;
  bob?: boolean;
}

function loadImg(url: string): SpriteAsset {
  const asset: SpriteAsset = { img: new Image(), loaded: false };
  asset.img.onload = () => {
    asset.loaded = true;
  };
  asset.img.src = url;
  return asset;
}

/**
 * Creates a seamless painterly spring-meadow tile (matching the bright green hand-drawn reference!).
 */
function createMeadowPattern(): HTMLCanvasElement {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#8cc947';
  ctx.fillRect(0, 0, size, size);

  let seed = 7331;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Soft sunlit painterly grass patches
  for (let i = 0; i < 42; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 18 + rand() * 44;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, rand() > 0.45 ? 'rgba(166, 224, 92, 0.45)' : 'rgba(104, 168, 52, 0.32)');
    g.addColorStop(1, 'rgba(140, 201, 71, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cute tiny grass tufts & sakura petals
  for (let i = 0; i < 65; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = rand() > 0.25 ? '#6ba336' : '#fbcfe8';
    ctx.beginPath();
    ctx.ellipse(x, y, 3.2, 1.8, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  return c;
}

function createCobblePattern(): HTMLCanvasElement {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#cbbba4';
  ctx.fillRect(0, 0, size, size);

  const stones = ['#ece3d3', '#e2d6c3', '#f2eadc', '#d8cab4'];
  for (let row = 0; row < 4; row++) {
    const off = (row % 2) * 16;
    for (let col = -1; col < 5; col++) {
      ctx.fillStyle = stones[(row * 3 + col * 5 + 12) % stones.length];
      ctx.strokeStyle = '#a8967e';
      ctx.lineWidth = 1.5;
      const rx = col * 32 + off + 2;
      const ry = row * 32 + 2;
      ctx.beginPath();
      ctx.roundRect(rx, ry, 28, 28, 6);
      ctx.fill();
      ctx.stroke();
    }
  }
  return c;
}

export class GameRenderer2D {
  public readonly canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  public showHitboxes = false;
  public heroGender: HeroGender = 'female';
  public floatingNumbers: FloatingNumber[] = [];

  private sprites: Record<string, SpriteAsset>;
  private meadowTile: HTMLCanvasElement;
  private cobbleTile: HTMLCanvasElement;
  private props: WorldProp[] = [];
  private slashEffects: SlashVfx[] = [];
  private particles: Particle2D[] = [];
  private afterimages: Afterimage[] = [];
  private nextFloatId = 1;
  private shakeIntensity = 0;
  private elapsed = 0;
  private lastPlayerPos = { x: 0, y: 0, z: 12 };
  private lastFlipByEntity = new Map<number, boolean>();
  private camX = 0;
  private camZ = 12;
  private stepTimer = 0;
  private afterimageTimer = 0;

  constructor(container: HTMLElement) {
    this.canvas = document.createElement('canvas');
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.style.display = 'block';
    container.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d')!;

    this.sprites = {
      hero_female: loadImg('/assets/2d/hero_female.png'),
      hero_male: loadImg('/assets/2d/hero_male.png'),
      hero_female_novice: loadImg('/assets/2d/hero_female_novice.png'),
      hero_male_novice: loadImg('/assets/2d/hero_male_novice.png'),
      item_wpn_katana: loadImg('/assets/2d/item_wpn_katana.png'),
      item_wpn_frost_katana: loadImg('/assets/2d/item_wpn_frost_katana.png'),
      item_offhand_talisman: loadImg('/assets/2d/item_offhand_talisman.png'),
      item_helm_kitsune: loadImg('/assets/2d/item_helm_kitsune.png'),
      item_helm_ribbon: loadImg('/assets/2d/item_helm_ribbon.png'),
      torii: loadImg('/assets/2d/prop_torii.png'),
      sakura: loadImg('/assets/2d/prop_sakura.png'),
      crystal: loadImg('/assets/2d/prop_crystal.png'),
      lantern: loadImg('/assets/2d/prop_lantern.png'),
      mob_slime: loadImg('/assets/2d/mob_slime.png'),
      mob_rabbit: loadImg('/assets/2d/mob_rabbit.png'),
      mob_frost_imp: loadImg('/assets/2d/mob_frost_imp.png'),
      mob_kitsune: loadImg('/assets/2d/mob_kitsune.png'),
    };

    this.meadowTile = createMeadowPattern();
    this.cobbleTile = createCobblePattern();
    this.buildWorldProps();
    this.seedAmbientPetals();

    this.onResize();
    window.addEventListener('resize', this.onResize);
  }

  private onResize = (): void => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
    this.canvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
  };

  private buildWorldProps(): void {
    // Shrine Capital Plaza (around x=0, z=12)
    this.props.push({ key: 'crystal', x: 0, z: 10.5, scale: 1.0, bob: true });
    this.props.push({ key: 'torii', x: 0, z: 2.2, scale: 1.15 });
    this.props.push({ key: 'torii', x: 0, z: -28.0, scale: 1.15 });

    // Glowing Japanese Shrine Lanterns framing the plaza & trail
    const lanterns: [number, number][] = [
      [-5.5, 4.5],
      [5.5, 4.5],
      [-7.5, 13.5],
      [7.5, 13.5],
      [-5.5, -8.0],
      [5.5, -8.0],
      [-6.5, -22.0],
      [6.5, -22.0],
    ];
    for (const [lx, lz] of lanterns) {
      this.props.push({ key: 'lantern', x: lx, z: lz, scale: 0.78 });
    }

    // Lush Blooming Sakura Trees framing the capital & Sakura Grove (keep combat lanes clear!)
    let seed = 9182;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const clearZones: [number, number, number][] = [
      [0, 12, 11.5],
      [0, -16, 11.0],
      [-16, -28, 9.5],
      [16, -28, 9.5],
      [0, -48, 12.0],
      [20, 12, 7.5],
      [-20, 12, 7.5],
    ];
    const isClear = (x: number, z: number) =>
      clearZones.every(([cx, cz, r]) => (x - cx) * (x - cx) + (z - cz) * (z - cz) > r * r) &&
      Math.abs(x) > 4.2;

    // Signature sakura trees around town corners
    this.props.push(
      { key: 'sakura', x: -11.5, z: 7.5, scale: 1.12 },
      { key: 'sakura', x: 11.8, z: 7.2, scale: 1.15 },
      { key: 'sakura', x: -12.5, z: 17.5, scale: 1.05 },
      { key: 'sakura', x: 12.5, z: 17.2, scale: 1.08 },
    );

    let count = 0;
    for (let tries = 0; tries < 180 && count < 38; tries++) {
      const x = (rand() - 0.5) * 110;
      const z = (rand() - 0.5) * 110 - 12;
      if (!isClear(x, z)) continue;
      this.props.push({ key: 'sakura', x, z, scale: 0.88 + rand() * 0.42 });
      count++;
    }
  }

  private seedAmbientPetals(): void {
    for (let i = 0; i < 42; i++) {
      this.particles.push({
        x: (Math.random() - 0.5) * 34,
        y: Math.random() * 10 + 1,
        z: 12 + (Math.random() - 0.5) * 28,
        vx: -0.7 - Math.random() * 0.6,
        vy: -0.6 - Math.random() * 0.5,
        vz: 0.25 + Math.random() * 0.35,
        size: 3.5 + Math.random() * 3,
        color: Math.random() > 0.35 ? '#f9a8d4' : '#fbcfe8',
        kind: 'petal',
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 3.5,
        life: 999,
        maxLife: 999,
      });
    }
  }

  public getDrawCalls(): number {
    return this.props.length + this.slashEffects.length + 12;
  }

  public togglePixelMode(): boolean {
    return false;
  }

  public consumeEvents(events: GameEvent[]): void {
    for (const ev of events) {
      if (ev.type === 'level_up') {
        this.slashEffects.push({
          x: this.lastPlayerPos.x,
          z: this.lastPlayerPos.z,
          facing: 0,
          radius: 3.6,
          angleRad: Math.PI * 2,
          color: '#facc15',
          kind: 'magic',
          life: 1.6,
          maxLife: 1.6,
          isTelegraph: false,
        });
        this.spawnBurst(this.lastPlayerPos.x, 0.5, this.lastPlayerPos.z, '#fef08a', 24, 4.5);
        this.floatingNumbers.push({
          id: this.nextFloatId++,
          x: 0,
          y: 0,
          worldX: this.lastPlayerPos.x,
          worldY: 2.4,
          worldZ: this.lastPlayerPos.z,
          text: `LEVEL UP! Lv.${ev.level}`,
          subTag: '★ พลังเพิ่มขึ้น!',
          isCrit: true,
          isGuard: false,
          life: 1.8,
          maxLife: 1.8,
        });
      } else if (ev.type === 'hitbox_flash') {
        const shape: HitShape = ev.shape;
        const radius =
          shape.type === 'circle'
            ? shape.radius
            : shape.type === 'arc'
              ? shape.radius
              : shape.type === 'ring'
                ? shape.outerRadius
                : shape.length;
        const angleRad = shape.type === 'arc' ? (shape.angleDeg * Math.PI) / 180 : Math.PI * 2;
        const kind =
          shape.type === 'circle' || shape.type === 'ring'
            ? 'circle'
            : shape.type === 'line'
              ? 'line'
              : 'arc';
        const dur = Math.max(0.24, ev.duration + 0.14);
        this.slashEffects.push({
          x: ev.pos.x,
          z: ev.pos.z,
          facing: ev.facing,
          radius,
          angleRad,
          color: ev.color,
          kind,
          life: dur,
          maxLife: dur,
          isTelegraph: false,
        });
        // Elemental slash petal/spark burst!
        this.spawnBurst(
          ev.pos.x + Math.sin(ev.facing) * (radius * 0.45),
          0.9,
          ev.pos.z + Math.cos(ev.facing) * (radius * 0.45),
          ev.color,
          kind === 'circle' ? 16 : 9,
          3.4,
        );
      } else if (ev.type === 'telegraph') {
        const shape: HitShape = ev.shape;
        const radius =
          shape.type === 'circle'
            ? shape.radius
            : shape.type === 'arc'
              ? shape.radius
              : shape.type === 'ring'
                ? shape.outerRadius
                : shape.length;
        this.slashEffects.push({
          x: ev.pos.x,
          z: ev.pos.z,
          facing: ev.facing,
          radius,
          angleRad: shape.type === 'arc' ? (shape.angleDeg * Math.PI) / 180 : Math.PI * 2,
          color: '#ef4444',
          kind: shape.type === 'arc' ? 'arc' : 'circle',
          life: ev.duration,
          maxLife: ev.duration,
          isTelegraph: true,
        });
      } else if (ev.type === 'hit') {
        const isCrit = ev.tags.includes('crit');
        const isGuard = ev.tags.includes('guarded');
        const isMiss = ev.tags.includes('miss');
        if (ev.heavy || isCrit) {
          this.shakeIntensity = Math.min(12, this.shakeIntensity + (isCrit ? 6.5 : 4.0));
        } else {
          this.shakeIntensity = Math.min(6, this.shakeIntensity + 2.0);
        }

        if (!isMiss) {
          // Impact starburst + shockwave ring!
          this.spawnBurst(
            ev.pos.x,
            0.9,
            ev.pos.z,
            isCrit ? '#facc15' : isGuard ? '#38bdf8' : '#f472b6',
            isCrit ? 14 : 7,
            isCrit ? 4.8 : 3.2,
          );
          this.particles.push({
            x: ev.pos.x,
            y: 0.7,
            z: ev.pos.z,
            vx: 0,
            vy: 0,
            vz: 0,
            size: isCrit ? 1.8 : 1.15,
            color: isCrit ? '#fde047' : '#ffffff',
            kind: 'ring',
            rot: 0,
            vrot: 0,
            life: 0.24,
            maxLife: 0.24,
          });
        }

        const subParts: string[] = [];
        if (ev.tags.includes('back')) subParts.push('BACK');
        if (ev.tags.includes('down')) subParts.push('DOWN');
        if (ev.tags.includes('air')) subParts.push('AIR');
        if (isCrit) subParts.push('CRIT!');

        this.floatingNumbers.push({
          id: this.nextFloatId++,
          x: 0,
          y: 0,
          worldX: ev.pos.x + (Math.random() - 0.5) * 0.75,
          worldY: 1.5 + ev.hitIndex * 0.28,
          worldZ: ev.pos.z,
          text: isGuard ? 'GUARD' : isMiss ? 'MISS' : `${ev.damage}`,
          subTag: subParts.join(' · '),
          isCrit,
          isGuard,
          life: 0.9,
          maxLife: 0.9,
        });
      }
    }
  }

  private spawnBurst(x: number, y: number, z: number, color: string, count: number, speed: number): void {
    if (this.particles.length > 140) return;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.4 + Math.random() * 0.8);
      this.particles.push({
        x,
        y,
        z,
        vx: Math.cos(a) * sp,
        vy: 1.5 + Math.random() * 3.0,
        vz: Math.sin(a) * sp,
        size: 3 + Math.random() * 4,
        color,
        kind: 'spark',
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 10,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
      });
    }
  }

  private getMobSpriteKey(e: Entity): string {
    const id = e.monsterDef?.id ?? '';
    if (e.tier === 'elite' || id.includes('elite')) return 'mob_kitsune';
    if (id.includes('frost')) return 'mob_frost_imp';
    if (id.includes('imp')) return 'mob_rabbit';
    return 'mob_slime';
  }

  public render(
    world: SimWorld,
    alpha: number,
    _cameraYaw: number,
    _cameraPitch: number,
    dtReal: number,
    cameraDist = 13.5,
  ): ScreenMobBar[] {
    const dt = Math.min(dtReal, 0.05);
    this.elapsed += dt;

    const p = world.player;
    const px = lerp(p.prevPos.x, p.pos.x, alpha);
    const py = lerp(p.prevPos.y, p.pos.y, alpha);
    const pz = lerp(p.prevPos.z, p.pos.z, alpha);
    this.lastPlayerPos = { x: px, y: py, z: pz };

    // Smooth camera follow
    this.camX = lerp(this.camX, px, Math.min(1, dt * 10));
    this.camZ = lerp(this.camZ, pz, Math.min(1, dt * 10));

    // Spawn dash afterimages & footstep dust
    if (p.combat.state === 'dodge') {
      this.afterimageTimer += dt;
      if (this.afterimageTimer >= 0.045) {
        this.afterimageTimer = 0;
        this.afterimages.push({
          x: px,
          y: py,
          z: pz,
          flipX: this.lastFlipByEntity.get(p.id) ?? false,
          life: 0.24,
          maxLife: 0.24,
        });
      }
    } else if ((p.combat.state === 'move' || p.combat.state === 'sprint') && p.grounded) {
      this.stepTimer += dt;
      const interval = p.combat.state === 'sprint' ? 0.14 : 0.24;
      if (this.stepTimer >= interval) {
        this.stepTimer = 0;
        this.particles.push({
          x: px + (Math.random() - 0.5) * 0.3,
          y: 0.1,
          z: pz + (Math.random() - 0.5) * 0.2,
          vx: (Math.random() - 0.5) * 0.8,
          vy: 0.6,
          vz: (Math.random() - 0.5) * 0.8,
          size: 5 + Math.random() * 4,
          color: '#f8fafc',
          kind: 'dust',
          rot: 0,
          vrot: 0,
          life: 0.35,
          maxLife: 0.35,
        });
      }
    }

    // Update shake
    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeIntensity > 0.1) {
      shakeX = (Math.random() - 0.5) * this.shakeIntensity * 2;
      shakeY = (Math.random() - 0.5) * this.shakeIntensity * 2;
      this.shakeIntensity *= Math.pow(0.015, dt);
    } else {
      this.shakeIntensity = 0;
    }

    const ctx = this.ctx;
    const dpr = this.canvas.width / Math.max(1, window.innerWidth);
    const W = window.innerWidth;
    const H = window.innerHeight;
    ctx.save();
    ctx.scale(dpr, dpr);

    // Zoom scale from cameraDist (13.5 default -> ~46 px/m)
    const ppm = (620 / Math.max(7.5, cameraDist));
    const ySquash = 0.72; // Classic 45-deg Oblique 2D ratio!
    const originX = W * 0.5 + shakeX;
    const originY = H * 0.54 + shakeY;

    const toScreen = (wx: number, wy: number, wz: number): [number, number] => [
      originX + (wx - this.camX) * ppm,
      originY + (wz - this.camZ) * ppm * ySquash - wy * ppm * 0.75,
    ];

    // === 1. PAINTERLY GROUND LAYER (Spring Meadow -> Snow Forest + Cobblestone Plaza!) ===
    const meadowPat = ctx.createPattern(this.meadowTile, 'repeat');
    if (meadowPat) {
      ctx.save();
      const offX = (originX - this.camX * ppm) % 256;
      const offY = (originY - this.camZ * ppm * ySquash) % 256;
      ctx.translate(offX, offY);
      ctx.fillStyle = meadowPat;
      ctx.fillRect(-512, -512, W + 1024, H + 1024);
      ctx.restore();
    }

    // Smooth Snow Transition in North Forest (z < -26)
    const [, snowLineY] = toScreen(0, 0, -24);
    if (snowLineY > -200) {
      const snowGrad = ctx.createLinearGradient(0, snowLineY - 220, 0, snowLineY + 120);
      snowGrad.addColorStop(0, 'rgba(236, 244, 252, 0.96)');
      snowGrad.addColorStop(0.65, 'rgba(236, 244, 252, 0.72)');
      snowGrad.addColorStop(1, 'rgba(236, 244, 252, 0)');
      ctx.fillStyle = snowGrad;
      ctx.fillRect(0, 0, W, Math.min(H, snowLineY + 120));
    }

    // Cobblestone Path North from Capital Plaza to Hunting Grounds
    const cobblePat = ctx.createPattern(this.cobbleTile, 'repeat');
    if (cobblePat) {
      ctx.save();
      const [pathX, pathY0] = toScreen(0, 0, -32);
      const [, pathY1] = toScreen(0, 0, 14);
      ctx.beginPath();
      ctx.roundRect(pathX - 2.3 * ppm, pathY0, 4.6 * ppm, pathY1 - pathY0, 24);
      ctx.clip();
      const offX = (originX - this.camX * ppm) % 128;
      const offY = (originY - this.camZ * ppm * ySquash) % 128;
      ctx.translate(offX, offY);
      ctx.fillStyle = cobblePat;
      ctx.fillRect(-256, -256, W + 512, H + 512);
      ctx.restore();

      // Shrine Capital Circular Cobblestone Plaza (center 0, 12)
      const [plazaX, plazaY] = toScreen(0, 0, 12);
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(plazaX, plazaY, 10.2 * ppm, 10.2 * ppm * ySquash, 0, 0, Math.PI * 2);
      ctx.save();
      ctx.clip();
      const ox = (originX - this.camX * ppm) % 128;
      const oy = (originY - this.camZ * ppm * ySquash) % 128;
      ctx.translate(ox, oy);
      ctx.fillStyle = cobblePat;
      ctx.fillRect(-256, -256, W + 512, H + 512);
      ctx.restore();
      ctx.strokeStyle = '#c4a678';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();

      // Rotating Glowing Shrine Rune Circle around Warp Crystal
      this.drawMagicCircle(ctx, plazaX, plazaY - 1.5 * ppm * ySquash, 3.0 * ppm, ySquash, '#38bdf8', this.elapsed * 0.45, 0.45);
    }

    // === 2. GROUND TELEGRAPHS, LOCK RING, LIFE SKILL SPOTS & MAGIC CIRCLES ===
    // Life Skill spots (fishing pond, cooking fire, gather nodes)
    for (const spot of world.data.life.fishingSpots) {
      const [sx, sy] = toScreen(spot.x, 0, spot.z);
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(sx, sy, spot.radius * ppm, spot.radius * ppm * ySquash, 0, 0, Math.PI * 2);
      const wg = ctx.createRadialGradient(sx, sy, 8, sx, sy, spot.radius * ppm);
      wg.addColorStop(0, '#38bdf8');
      wg.addColorStop(0.8, '#0284c7');
      wg.addColorStop(1, '#e0f2fe');
      ctx.fillStyle = wg;
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }

    for (const st of world.data.life.cookingStations) {
      const [sx, sy] = toScreen(st.x, 0, st.z);
      ctx.save();
      ctx.fillStyle = '#57534e';
      ctx.beginPath();
      ctx.ellipse(sx, sy, 0.9 * ppm, 0.9 * ppm * ySquash, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(sx, sy - 6, 0.45 * ppm * (0.9 + Math.sin(this.elapsed * 12) * 0.12), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const n of world.data.life.gatherNodes) {
      if (world.life.nodes[n.id]?.available === false) continue;
      const [sx, sy] = toScreen(n.x, 0, n.z);
      ctx.save();
      ctx.fillStyle = n.kind === 'ore' ? '#64748b' : n.kind === 'tree' ? '#15803d' : '#22c55e';
      ctx.strokeStyle = '#3b2416';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(sx, sy - 8, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Locked Target Golden Ring
    const locked = world.getLockedTarget();
    if (locked) {
      const [lx, ly] = toScreen(locked.pos.x, 0, locked.pos.z);
      this.drawMagicCircle(ctx, lx, ly, 1.35 * ppm, ySquash, '#facc15', this.elapsed * 2.2, 0.85);
    }

    // Update & Draw Ground Telegraph / Magic Circles
    for (let i = this.slashEffects.length - 1; i >= 0; i--) {
      const fx = this.slashEffects[i];
      fx.life -= dt;
      if (fx.life <= 0) {
        this.slashEffects.splice(i, 1);
        continue;
      }
      if (fx.isTelegraph || fx.kind === 'magic') {
        const [sx, sy] = toScreen(fx.x, 0, fx.z);
        const t = fx.life / fx.maxLife;
        if (fx.kind === 'magic') {
          this.drawMagicCircle(ctx, sx, sy, fx.radius * ppm * (1.15 - t * 0.2), ySquash, fx.color, this.elapsed * 2.5, t);
        } else {
          ctx.save();
          ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
          ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(sx, sy, fx.radius * ppm, fx.radius * ppm * ySquash, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    // === 3. Y-SORTED RENDER QUEUE (Props + NPCs + Monsters + Player) ===
    type DrawItem = { z: number; draw: () => void };
    const queue: DrawItem[] = [];

    // Props
    for (const pr of this.props) {
      const [sx, sy] = toScreen(pr.x, 0, pr.z);
      if (sx < -260 || sx > W + 260 || sy < -320 || sy > H + 260) continue;
      queue.push({
        z: pr.z,
        draw: () => {
          const sp = this.sprites[pr.key];
          if (!sp?.loaded) return;
          const baseH = pr.key === 'sakura' ? 5.2 : pr.key === 'torii' ? 4.6 : pr.key === 'crystal' ? 3.1 : 2.7;
          const h = baseH * pr.scale * ppm;
          const w = h * (sp.img.width / Math.max(1, sp.img.height));
          const bob = pr.bob ? Math.sin(this.elapsed * 2.6) * 6 : 0;

          // Ground soft shadow
          ctx.fillStyle = 'rgba(30, 41, 59, 0.22)';
          ctx.beginPath();
          ctx.ellipse(sx, sy, w * 0.36, w * 0.14, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.drawImage(sp.img, sx - w * 0.5, sy - h + bob, w, h);

          if (pr.key === 'crystal') {
            this.drawLabel(ctx, sx, sy - h - 8 + bob, 'คริสตัลวาร์ป · ลานศาลเจ้า', '#e0f2fe');
          }
        },
      });
    }

    // Town NPCs (Merchant & Blacksmith)
    for (const npc of TOWN_NPCS) {
      const [sx, sy] = toScreen(npc.x, 0, npc.z);
      queue.push({
        z: npc.z,
        draw: () => {
          ctx.fillStyle = 'rgba(30, 41, 59, 0.24)';
          ctx.beginPath();
          ctx.ellipse(sx, sy, 22, 10, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = npc.color;
          ctx.strokeStyle = '#3b2416';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(sx - 15, sy - 46, 30, 42, 12);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#fde68a';
          ctx.beginPath();
          ctx.arc(sx, sy - 54, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          this.drawLabel(ctx, sx, sy - 74, npc.name, '#fef08a');
        },
      });
    }

    // Dash Afterimages
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      const af = this.afterimages[i];
      af.life -= dt;
      if (af.life <= 0) {
        this.afterimages.splice(i, 1);
        continue;
      }
      const [sx, sy] = toScreen(af.x, af.y, af.z);
      const sp = this.sprites[this.heroGender === 'female' ? 'hero_female' : 'hero_male'];
      if (sp?.loaded) {
        queue.push({
          z: af.z - 0.05,
          draw: () => {
            const h = 2.65 * ppm;
            const w = h * (sp.img.width / Math.max(1, sp.img.height));
            ctx.save();
            ctx.globalAlpha = (af.life / af.maxLife) * 0.42;
            ctx.translate(sx, sy);
            if (af.flipX) ctx.scale(-1, 1);
            ctx.drawImage(sp.img, -w * 0.5, -h, w, h);
            ctx.restore();
          },
        });
      }
    }

    // Entities (Player + Monsters)
    const mobBars: ScreenMobBar[] = [];
    for (const e of world.entities) {
      if (e.combat.state === 'dead') continue;
      const ex = lerp(e.prevPos.x, e.pos.x, alpha);
      const ey = lerp(e.prevPos.y, e.pos.y, alpha);
      const ez = lerp(e.prevPos.z, e.pos.z, alpha);
      const facing = lerpAngle(e.prevFacing, e.facing, alpha);
      const [sx, sy] = toScreen(ex, ey, ez);

      // Update horizontal facing flip smoothly (default sprites face right: sin(facing) >= 0)
      const sinF = Math.sin(facing);
      if (Math.abs(sinF) > 0.18) {
        this.lastFlipByEntity.set(e.id, sinF < 0);
      }
      const flipX = this.lastFlipByEntity.get(e.id) ?? false;

      if (e.kind === 'monster') {
        mobBars.push({
          id: e.id,
          name: e.name,
          level: e.level,
          hp: e.stats.hp,
          maxHp: e.stats.maxHp,
          tier: e.tier,
          x: sx,
          y: sy - (e.tier === 'elite' ? 2.8 : 2.1) * ppm,
        });
      }

      queue.push({
        z: ez,
        draw: () => {
          const isPlayer = e.kind === 'player';
          const eq = isPlayer ? world.inventory.equipped : null;
          const hasArmor = Boolean(eq?.armor);
          const spKey = isPlayer
            ? this.heroGender === 'female'
              ? hasArmor
                ? 'hero_female'
                : 'hero_female_novice'
              : hasArmor
                ? 'hero_male'
                : 'hero_male_novice'
            : this.getMobSpriteKey(e);
          const sp = this.sprites[spKey];

          // Procedural lively 2D squash-and-stretch + hop + attack lunge!
          const moving = e.combat.state === 'move' || e.combat.state === 'sprint';
          const freq = e.combat.state === 'sprint' ? 14 : 10.5;
          let scaleX = 1;
          let scaleY = 1;
          let hopPx = 0;
          let tilt = 0;
          let lungeX = 0;

          if (e.combat.state === 'skill') {
            const pNorm = Math.min(1, e.combat.skillTime * 3.5);
            const swing = Math.sin(pNorm * Math.PI);
            scaleX = 1 + swing * 0.14;
            scaleY = 1 - swing * 0.08;
            tilt = (flipX ? -1 : 1) * swing * 0.18;
            lungeX = (flipX ? -1 : 1) * swing * 12;
          } else if (moving) {
            hopPx = Math.abs(Math.sin(this.elapsed * freq)) * (e.combat.state === 'sprint' ? 11 : 7);
            tilt = Math.sin(this.elapsed * freq) * 0.07;
            scaleY = 1 + Math.sin(this.elapsed * freq * 2) * 0.04;
            scaleX = 1 - Math.sin(this.elapsed * freq * 2) * 0.03;
          } else if (e.combat.pose === 'knockdown') {
            tilt = (flipX ? -1 : 1) * 1.15;
          } else {
            const br = Math.sin(this.elapsed * 3.0 + e.id);
            scaleY = 1 + br * 0.025;
            scaleX = 1 - br * 0.015;
          }

          // Hitstop micro-vibration
          const jitterX = e.freezeTicks > 0 ? Math.sin(e.freezeTicks * 45) * 4 : 0;

          // Ground shadow
          const baseH = isPlayer ? 2.65 * ppm : (e.tier === 'elite' ? 2.6 : e.tier === 'dummy' ? 2.2 : 1.85) * ppm;
          ctx.fillStyle = 'rgba(20, 30, 48, 0.28)';
          ctx.beginPath();
          ctx.ellipse(sx, sy, baseH * 0.28, baseH * 0.11, 0, 0, Math.PI * 2);
          ctx.fill();

          // Hero Protection / Equipment Enhancement Aura Ring!
          if (isPlayer) {
            const auraColor =
              e.combat.protection === 'superArmor'
                ? '#f59e0b'
                : e.combat.protection === 'forwardGuard'
                  ? '#38bdf8'
                  : e.combat.protection === 'iframe'
                    ? '#2dd4bf'
                    : '#facc15';
            ctx.strokeStyle = auraColor;
            ctx.lineWidth = e.combat.protection !== 'none' ? 3 : 2;
            ctx.globalAlpha = e.combat.protection !== 'none' ? 0.85 : 0.48;
            ctx.beginPath();
            ctx.ellipse(sx, sy, 0.85 * ppm, 0.85 * ppm * ySquash, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.globalAlpha = 1;
          }

          if (sp?.loaded) {
            const w = baseH * (sp.img.width / Math.max(1, sp.img.height));
            const flashJitter = e.combat.flashTicks > 0 ? Math.sin(e.combat.flashTicks * 31) * 5 : 0;
            ctx.save();
            ctx.translate(sx + lungeX + jitterX + flashJitter, sy - hopPx);
            ctx.rotate(tilt);
            ctx.scale((flipX ? -1 : 1) * scaleX, scaleY);
            // Zero-cost hit feedback (no slow ctx.filter GPU stall!)
            if (e.combat.flashTicks > 0) {
              ctx.globalAlpha = 0.72;
            }
            // Armor rarity aura behind hero torso when armor is equipped!
            if (isPlayer && eq?.armor) {
              const armDef = world.data.itemById.get(eq.armor.itemId);
              if (armDef) {
                const rs = getRarityStyle(armDef.rarity);
                const pulse = 0.85 + Math.sin(this.elapsed * 4.2) * 0.15;
                ctx.save();
                ctx.globalCompositeOperation = 'lighter';
                const ag = ctx.createRadialGradient(0, -baseH * 0.45, 4, 0, -baseH * 0.45, baseH * 0.48 * pulse);
                ag.addColorStop(0, rs.auraRgba);
                ag.addColorStop(1, 'rgba(0,0,0,0)');
                ctx.fillStyle = ag;
                ctx.beginPath();
                ctx.arc(0, -baseH * 0.45, baseH * 0.48 * pulse, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
              }
            }

            ctx.drawImage(sp.img, -w * 0.5, -baseH, w, baseH);
            if (e.combat.flashTicks > 0) {
              ctx.globalCompositeOperation = 'lighter';
              ctx.globalAlpha = 0.45;
              ctx.drawImage(sp.img, -w * 0.5, -baseH, w, baseH);
              ctx.globalCompositeOperation = 'source-over';
              ctx.globalAlpha = 1;
            }

            // === LIVE 2D VISUAL PAPERDOLL OVERLAYS WITH PER-ITEM RARITY AURA (ฟ้า/ม่วง/ทอง/แดง) ===
            const drawItemAura = (cx: number, cy: number, rad: number, rarity: string) => {
              const rs = getRarityStyle(rarity);
              const pulse = 0.88 + Math.sin(this.elapsed * 5.2 + cx) * 0.14;
              ctx.save();
              ctx.globalCompositeOperation = 'lighter';
              const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad * pulse);
              g.addColorStop(0, rs.auraRgba);
              g.addColorStop(0.55, rs.glow);
              g.addColorStop(1, 'rgba(0,0,0,0)');
              ctx.fillStyle = g;
              ctx.beginPath();
              ctx.arc(cx, cy, rad * pulse, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            };

            if (isPlayer && eq) {
              // Offhand Talisman/Buckler + Rarity Aura
              if (eq.offhand) {
                const offDef = world.data.itemById.get(eq.offhand.itemId);
                const offSp = this.sprites.item_offhand_talisman;
                if (offSp?.loaded) {
                  const os = baseH * 0.30;
                  if (offDef) drawItemAura(w * 0.12 + os * 0.5, -baseH * 0.56 + os * 0.5, os * 0.72, offDef.rarity);
                  ctx.drawImage(offSp.img, w * 0.12, -baseH * 0.56, os, os);
                }
              }
              // Headgear (Kitsune Mask / Black Ribbon Bow) + Rarity Aura
              if (eq.helm) {
                const helmDef = world.data.itemById.get(eq.helm.itemId);
                const helmKey =
                  helmDef && (helmDef.id.includes('ribbon') || helmDef.id.includes('cloth'))
                    ? 'item_helm_ribbon'
                    : 'item_helm_kitsune';
                const hSp = this.sprites[helmKey];
                if (hSp?.loaded) {
                  const hs = baseH * 0.30;
                  if (helmDef) drawItemAura(-hs * 0.22, -baseH * 1.03 + hs * 0.5, hs * 0.72, helmDef.rarity);
                  ctx.drawImage(hSp.img, -hs * 0.72, -baseH * 1.03, hs, hs);
                }
              }
              // Weapon Overlay + Per-Weapon Rarity Aura (ฟ้า/ม่วง/ทอง/แดง)
              if (eq.weapon) {
                const wDef = world.data.itemById.get(eq.weapon.itemId);
                const isFrost =
                  wDef &&
                  (wDef.id.includes('frost') ||
                    wDef.id.includes('steel') ||
                    wDef.id.includes('great') ||
                    wDef.rarity === 'rare' ||
                    wDef.rarity === 'epic');
                const wSp = this.sprites[isFrost ? 'item_wpn_frost_katana' : 'item_wpn_katana'];
                const swingRot = e.combat.state === 'skill' ? Math.sin(Math.min(1, e.combat.skillTime * 4) * Math.PI) * 1.35 : 0;
                ctx.save();
                ctx.translate(-w * 0.08, -baseH * 0.44);
                ctx.rotate(swingRot);
                if (wDef) drawItemAura(baseH * 0.22, -baseH * 0.26, baseH * 0.38, wDef.rarity);
                if ((!hasArmor || isFrost) && wSp?.loaded) {
                  const ws = baseH * 0.68;
                  ctx.drawImage(wSp.img, -ws * 0.18, -ws * 0.78, ws, ws);
                }
                ctx.restore();
              }
            }
            ctx.restore();
          }

          // Under-foot Hero Name & HP/SP Mini-Bar (classic Ragnarok / Reference style!)
          if (isPlayer) {
            const barW = 68;
            const by = sy + 8;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
            ctx.fillRect(sx - barW / 2 - 1, by - 1, barW + 2, 11);
            ctx.fillStyle = '#22c55e';
            ctx.fillRect(sx - barW / 2, by, barW * (e.stats.hp / Math.max(1, e.stats.maxHp)), 5);
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(sx - barW / 2, by + 5, barW * (e.stats.sp / Math.max(1, e.stats.maxSp)), 4);
            this.drawLabel(ctx, sx, by + 23, 'Frostern', '#ffffff');
          }
        },
      });
    }

    queue.sort((a, b) => a.z - b.z);
    for (const item of queue) item.draw();

    // === 4. ADDITIVE GLOW ANIME SKILL SLASH VFX (LAYER 1 & 2) ===
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const fx of this.slashEffects) {
      if (fx.isTelegraph || fx.kind === 'magic') continue;
      const [sx, sy] = toScreen(fx.x, 0.8, fx.z);
      const t = fx.life / fx.maxLife; // 1 -> 0
      const progress = 1 - t;
      const rPx = fx.radius * ppm * (0.85 + progress * 0.25);
      // Convert sim facing (sin=X, cos=Z) to 2D canvas angle (cos=X, sin=Y)
      const canvasAngle = Math.atan2(Math.cos(fx.facing) * ySquash, Math.sin(fx.facing));

      ctx.save();
      ctx.translate(sx, sy);
      ctx.globalAlpha = Math.min(1, t * 1.45);

      if (fx.kind === 'circle') {
        // Fast zero-blur 2-pass glowing Whirlwind / AoE Slash Ring!
        ctx.scale(1, ySquash);
        const startA = progress * Math.PI * 3;
        ctx.strokeStyle = fx.color;
        ctx.globalAlpha = Math.min(0.42, t * 0.5);
        ctx.lineWidth = 30 * t;
        ctx.beginPath();
        ctx.arc(0, 0, rPx, startA, startA + Math.PI * 1.65);
        ctx.stroke();

        ctx.globalAlpha = Math.min(1, t * 1.4);
        ctx.lineWidth = 14 * t;
        ctx.beginPath();
        ctx.arc(0, 0, rPx, startA, startA + Math.PI * 1.65);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 6 * t;
        ctx.beginPath();
        ctx.arc(0, 0, rPx, startA + 0.15, startA + Math.PI * 1.5);
        ctx.stroke();
      } else {
        // Fast zero-blur 3-pass Blazing Crescent Katana Slash Arc!
        const halfA = Math.min(Math.PI * 0.65, fx.angleRad * 0.55);
        const sweepStart = canvasAngle - halfA;
        const sweepEnd = canvasAngle + halfA;
        ctx.lineCap = 'round';
        ctx.strokeStyle = fx.color;
        ctx.globalAlpha = Math.min(0.38, t * 0.45);
        ctx.lineWidth = 34 * t;
        ctx.beginPath();
        ctx.arc(0, 0, rPx * 0.88, sweepStart, sweepEnd);
        ctx.stroke();

        ctx.globalAlpha = Math.min(1, t * 1.4);
        ctx.lineWidth = 16 * t;
        ctx.beginPath();
        ctx.arc(0, 0, rPx * 0.88, sweepStart, sweepEnd);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 6 * t;
        ctx.beginPath();
        ctx.arc(0, 0, rPx * 0.92, sweepStart + 0.12, sweepEnd - 0.12);
        ctx.stroke();
      }
      ctx.restore();
    }

    // === 5. PHYSICS PARTICLES (SAKURA PETALS, HIT SPARKS, SHOCKWAVE RINGS) ===
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      if (pt.kind === 'petal') {
        pt.x += (pt.vx + Math.sin(this.elapsed * 1.8 + i) * 0.45) * dt;
        pt.y += pt.vy * dt;
        pt.z += pt.vz * dt;
        pt.rot += pt.vrot * dt;
        if (pt.y < 0) {
          pt.y = 9 + Math.random() * 4;
          pt.x = this.camX + (Math.random() - 0.5) * 34;
          pt.z = this.camZ + (Math.random() - 0.5) * 26;
        }
        const [sx, sy] = toScreen(pt.x, pt.y, pt.z);
        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        ctx.translate(sx, sy);
        ctx.rotate(pt.rot);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, pt.size, pt.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        continue;
      }

      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      const alphaP = pt.life / pt.maxLife;
      const [sx, sy] = toScreen(pt.x, pt.y, pt.z);

      if (pt.kind === 'ring') {
        const r = pt.size * ppm * (1.2 - alphaP * 0.85);
        ctx.save();
        ctx.globalAlpha = alphaP;
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 4 * alphaP;
        ctx.beginPath();
        ctx.ellipse(sx, sy, r, r * ySquash, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (pt.kind === 'dust') {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.z += pt.vz * dt;
        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = alphaP * 0.55;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(sx, sy, pt.size * (1.3 - alphaP * 0.5), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        // Glowing directional spark / starburst shard
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy -= 9.8 * dt;
        pt.z += pt.vz * dt;
        ctx.save();
        ctx.globalAlpha = alphaP;
        ctx.fillStyle = pt.color;
        ctx.translate(sx, sy);
        ctx.rotate(pt.rot + this.elapsed * 6);
        ctx.fillRect(-pt.size * 0.5, -pt.size * 0.5, pt.size, pt.size);
        ctx.restore();
      }
    }
    ctx.restore();

    // Update Floating Damage Numbers projection for HUD overlay
    for (let i = this.floatingNumbers.length - 1; i >= 0; i--) {
      const fn = this.floatingNumbers[i];
      fn.life -= dt;
      fn.worldY += dt * 1.45;
      if (fn.life <= 0) {
        this.floatingNumbers.splice(i, 1);
        continue;
      }
      const [fx, fy] = toScreen(fn.worldX, fn.worldY, fn.worldZ);
      fn.x = fx;
      fn.y = fy;
    }

    ctx.restore();
    return mobBars;
  }

  private drawMagicCircle(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    r: number,
    ySquash: number,
    color: string,
    rot: number,
    alpha: number,
  ): void {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ySquash);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;

    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
    ctx.stroke();

    // 6-point Japanese Onmyoji star
    for (let k = 0; k < 2; k++) {
      ctx.beginPath();
      for (let i = 0; i <= 3; i++) {
        const a = (i * Math.PI * 2) / 3 + (k * Math.PI) / 3;
        const px = Math.cos(a) * r * 0.92;
        const py = Math.sin(a) * r * 0.92;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawLabel(ctx: CanvasRenderingContext2D, x: number, y: number, text: string, color: string): void {
    ctx.save();
    ctx.font = '800 12px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#3b2416';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    ctx.restore();
  }
}
