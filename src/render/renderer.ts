import * as THREE from 'three';
import type { GameEvent } from '../core/events';
import { getTerrainHeight, lerp, lerpAngle } from '../core/math';
import type { HitShape } from '../data/schemas';
import type { Entity } from '../sim/types';
import { SimWorld, TOWN_NPCS } from '../sim/world';
import { PixelVfxSystem } from './anim/swordTrail';
import { createMobRig, type MobRigController } from './mobRig';
import { loadNormalizedGlb, SWORD_MODEL_URL } from './modelLoader';
import { buildWinterWorld, createMagicCircleTexture, type WinterWorldController } from './winterWorld';

interface EntityView {
  group: THREE.Group;
  body: THREE.Mesh;
  bodyMat: THREE.MeshStandardMaterial;
  placeholderGroup?: THREE.Group;
  mobRig?: MobRigController;
  mainWeapon?: THREE.Group;
  gsWeapon?: THREE.Group;
  baseColor: THREE.Color;
}

interface FloorEffect {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
  isTelegraph: boolean;
}

export interface ScreenMobBar {
  id: number;
  name: string;
  level: number;
  tier: string;
  hp: number;
  maxHp: number;
  ccState: string | null;
  locked: boolean;
  x: number;
  y: number;
}

export interface FloatingNumber {
  id: number;
  x: number;
  y: number;
  worldPos: THREE.Vector3;
  text: string;
  subTag: string;
  isCrit: boolean;
  isGuard: boolean;
  life: number;
  maxLife: number;
}

export class GameRenderer {
  public readonly renderer: THREE.WebGLRenderer;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public showHitboxes = false;
  public pixelMode = false;
  private pixelScale = 2.0;
  public loadingModelLabel: string | null = null;
  private magicCircleTex: THREE.CanvasTexture;
  private lastPlayerPos = { x: 0, y: 0, z: 12 };

  private views = new Map<number, EntityView>();
  private gatherNodeMeshes = new Map<string, THREE.Object3D>();
  private lifePropsBuilt = false;
  private floorEffects: FloorEffect[] = [];
  public floatingNumbers: FloatingNumber[] = [];
  private nextFloatId = 1;
  private shakeIntensity = 0;
  private winterWorld: WinterWorldController | null = null;
  private pixelVfx: PixelVfxSystem;
  private lockRing: THREE.Mesh;

  private tmpVec = new THREE.Vector3();

  constructor(container: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 260);
    this.applyResolution();

    // Bright cozy fantasy daytime lighting (Vorax Online style)
    const hemi = new THREE.HemisphereLight('#fffdf7', '#b8d4e8', 1.45);
    this.scene.add(hemi);

    const dir = new THREE.DirectionalLight('#fff8e6', 1.65);
    dir.position.set(28, 46, 22);
    dir.castShadow = true;
    dir.shadow.mapSize.set(1024, 1024);
    dir.shadow.camera.left = -48;
    dir.shadow.camera.right = 48;
    dir.shadow.camera.top = 48;
    dir.shadow.camera.bottom = -48;
    this.scene.add(dir);

    this.magicCircleTex = createMagicCircleTexture('#f5d061', '#fef08a');
    this.winterWorld = buildWinterWorld(this.scene);
    this.pixelVfx = new PixelVfxSystem(this.scene);

    // 3D Target Lock-On ground ring (visible when locked via [Tab])
    const lockGeo = new THREE.RingGeometry(0.85, 1.15, 24);
    lockGeo.rotateX(-Math.PI / 2);
    this.lockRing = new THREE.Mesh(
      lockGeo,
      new THREE.MeshBasicMaterial({
        color: '#facc15',
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.lockRing.visible = false;
    this.scene.add(this.lockRing);

    this.buildTownMarkers();
    window.addEventListener('resize', this.onResize);
  }

  private buildTownMarkers(): void {
    // Town NPC placeholder pillars (Merchant & Blacksmith)
    for (const npc of TOWN_NPCS) {
      const y = getTerrainHeight(npc.x, npc.z);
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.55, 2.2, 10),
        new THREE.MeshStandardMaterial({ color: npc.color, roughness: 0.45, metalness: 0.3 }),
      );
      pillar.position.set(npc.x, y + 1.1, npc.z);
      pillar.castShadow = true;
      this.scene.add(pillar);
    }
  }

  private ensureLifeSkillProps(world: SimWorld): void {
    if (this.lifePropsBuilt) return;
    this.lifePropsBuilt = true;
    const cfg = world.data.life;

    // Gather nodes (placeholder geometry: green/teal/metal)
    for (const n of cfg.gatherNodes) {
      const y = getTerrainHeight(n.x, n.z);
      const group = new THREE.Group();
      group.position.set(n.x, y, n.z);

      if (n.kind === 'ore') {
        const rock = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.75, 0),
          new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.65, roughness: 0.35, emissive: '#0284c7', emissiveIntensity: 0.2 }),
        );
        rock.position.y = 0.55;
        rock.castShadow = true;
        group.add(rock);
      } else if (n.kind === 'tree') {
        const trunk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.28, 0.4, 1.8, 8),
          new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.9 }),
        );
        trunk.position.y = 0.9;
        const crown = new THREE.Mesh(
          new THREE.ConeGeometry(1.15, 2.6, 8),
          new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.75, emissive: '#15803d', emissiveIntensity: 0.15 }),
        );
        crown.position.y = 2.6;
        trunk.castShadow = true;
        crown.castShadow = true;
        group.add(trunk, crown);
      } else {
        const bush = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.55, 0),
          new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.5, emissive: '#10b981', emissiveIntensity: 0.3 }),
        );
        bush.position.y = 0.4;
        bush.castShadow = true;
        group.add(bush);
      }

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.85, 1.05, 20),
        new THREE.MeshBasicMaterial({ color: '#4ade80', side: THREE.DoubleSide, transparent: true, opacity: 0.45 }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.06;
      group.add(ring);

      this.scene.add(group);
      this.gatherNodeMeshes.set(n.id, group);
    }

    // Fishing spots (icy water pond + wooden post)
    for (const spot of cfg.fishingSpots) {
      const y = getTerrainHeight(spot.x, spot.z);
      const water = new THREE.Mesh(
        new THREE.CircleGeometry(spot.radius, 28),
        new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.15, metalness: 0.25, emissive: '#0369a1', emissiveIntensity: 0.25 }),
      );
      water.rotation.x = -Math.PI / 2;
      water.position.set(spot.x, y + 0.06, spot.z);
      this.scene.add(water);

      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.16, 1.6, 8),
        new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.85 }),
      );
      post.position.set(spot.x + spot.radius - 0.3, y + 0.8, spot.z);
      post.castShadow = true;
      this.scene.add(post);
    }

    // Cooking stations (stone ring + glowing fire cone)
    for (const st of cfg.cookingStations) {
      const y = getTerrainHeight(st.x, st.z);
      const fireGroup = new THREE.Group();
      fireGroup.position.set(st.x, y, st.z);
      const base = new THREE.Mesh(
        new THREE.TorusGeometry(0.75, 0.18, 6, 12),
        new THREE.MeshStandardMaterial({ color: '#57534e', roughness: 0.9 }),
      );
      base.rotation.x = Math.PI / 2;
      base.position.y = 0.15;
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.42, 1.05, 8),
        new THREE.MeshStandardMaterial({ color: '#f97316', emissive: '#ea580c', emissiveIntensity: 0.85, roughness: 0.3 }),
      );
      flame.position.y = 0.55;
      fireGroup.add(base, flame);
      this.scene.add(fireGroup);
    }
  }

  private createEntityView(e: Entity): EntityView {
    const group = new THREE.Group();
    const baseColor = new THREE.Color(e.color);
    const bodyMat = new THREE.MeshStandardMaterial({ color: baseColor, roughness: 0.55, metalness: 0.15 });

    let body: THREE.Mesh;
    if (e.tier === 'dummy') {
      const geo = new THREE.CylinderGeometry(0.32, 0.38, e.height, 12);
      body = new THREE.Mesh(geo, bodyMat);
      body.position.y = e.height * 0.5;
      const cross = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 0.22), bodyMat);
      cross.position.y = e.height * 0.72;
      group.add(cross);
    } else {
      const capHeight = Math.max(0.2, e.height - e.radius * 2);
      const geo = new THREE.CapsuleGeometry(e.radius, capHeight, 6, 12);
      body = new THREE.Mesh(geo, bodyMat);
      body.position.y = e.height * 0.5;
    }
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Facing visor indicator
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(e.radius * 0.9, 0.2, 0.24),
      new THREE.MeshStandardMaterial({ color: '#e2e8f0' }),
    );
    visor.position.set(0, e.height * 0.78, e.radius * 0.75);
    group.add(visor);

    let mainWeapon: THREE.Group | undefined;
    let gsWeapon: THREE.Group | undefined;

    if (e.kind === 'player') {
      const placeholderGroup = new THREE.Group();
      placeholderGroup.add(body);
      placeholderGroup.add(visor);

      // Subtle golden ground aura ring under hero (Vorax style!)
      const auraRing = new THREE.Mesh(
        new THREE.RingGeometry(0.62, 0.76, 28),
        new THREE.MeshBasicMaterial({
          color: '#f5d061',
          transparent: true,
          opacity: 0.65,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      auraRing.rotation.x = -Math.PI / 2;
      auraRing.position.y = 0.05;
      placeholderGroup.add(auraRing);

      // Main stance: Sword + Shield (loads real 3D sword GLB into mainWeapon!)
      mainWeapon = new THREE.Group();
      const fallbackSword = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 1.35, 0.2),
        new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.35 }),
      );
      fallbackSword.position.set(0.68, 1.15, 0.45);
      fallbackSword.rotation.x = 0.5;
      mainWeapon.add(fallbackSword);

      loadNormalizedGlb(SWORD_MODEL_URL, 1.45)
        .then((swordGlb) => {
          fallbackSword.visible = false;
          swordGlb.position.set(0.68, 0.9, 0.45);
          swordGlb.rotation.x = 0.55;
          mainWeapon!.add(swordGlb);
        })
        .catch(() => {});

      const shield = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.95, 0.65),
        new THREE.MeshStandardMaterial({ color: '#fbbf24', metalness: 0.4, roughness: 0.4 }),
      );
      shield.position.set(-0.62, 1.0, 0.35);
      mainWeapon.add(shield);
      placeholderGroup.add(mainWeapon);

      // Secondary stance: Greatsword
      gsWeapon = new THREE.Group();
      const gs = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 2.25, 0.34),
        new THREE.MeshStandardMaterial({ color: '#f43f5e', emissive: '#be123c', emissiveIntensity: 0.45 }),
      );
      gs.position.set(0.75, 1.35, 0.55);
      gs.rotation.x = 0.42;
      gsWeapon.add(gs);
      gsWeapon.visible = false;
      placeholderGroup.add(gsWeapon);

      group.add(placeholderGroup);
      this.scene.add(group);
      return {
        group,
        body,
        bodyMat,
        placeholderGroup,
        mainWeapon,
        gsWeapon,
        baseColor,
      };
    }

    this.scene.add(group);
    const view: EntityView = { group, body, bodyMat, baseColor };

    if (e.kind === 'monster' && e.monsterDef && e.tier !== 'dummy') {
      createMobRig(e.monsterDef.id)
        .then((mobRig) => {
          if (!mobRig) return;
          view.mobRig = mobRig;
          body.visible = false;
          visor.visible = false;
          group.add(mobRig.root);
        })
        .catch(() => {});
    }

    return view;
  }

  private createShapeMesh(shape: HitShape, color: string, opacity: number): { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial } {
    let geo: THREE.BufferGeometry;
    switch (shape.type) {
      case 'circle':
        geo = new THREE.CircleGeometry(shape.radius, 32);
        geo.rotateX(-Math.PI / 2);
        break;
      case 'ring':
        geo = new THREE.RingGeometry(shape.innerRadius, shape.outerRadius, 32);
        geo.rotateX(-Math.PI / 2);
        break;
      case 'arc': {
        const rad = (shape.angleDeg * Math.PI) / 180;
        // Three.js CircleGeometry starts at +X; rotate so center points +Z
        geo = new THREE.CircleGeometry(shape.radius, 24, -rad / 2, rad);
        geo.rotateX(-Math.PI / 2);
        geo.rotateY(-Math.PI / 2);
        break;
      }
      case 'line':
        geo = new THREE.PlaneGeometry(shape.width, shape.length);
        geo.rotateX(-Math.PI / 2);
        geo.translate(0, 0, shape.length / 2);
        break;
    }
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    return { mesh, mat };
  }

  public consumeEvents(events: GameEvent[]): void {
    for (const ev of events) {
      if (ev.type === 'level_up') {
        const mat = new THREE.MeshBasicMaterial({
          map: this.magicCircleTex,
          transparent: true,
          opacity: 0.95,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.6), mat);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(this.lastPlayerPos.x, this.lastPlayerPos.y + 0.12, this.lastPlayerPos.z);
        this.scene.add(mesh);
        this.floorEffects.push({ mesh, mat, life: 1.8, maxLife: 1.8, isTelegraph: false });
      } else if (ev.type === 'hitbox_flash') {
        const dur = this.showHitboxes ? Math.max(ev.duration, 0.45) : ev.duration;
        const { mesh, mat } = this.createShapeMesh(ev.shape, ev.color, this.showHitboxes ? 0.42 : 0.28);
        mesh.position.set(ev.pos.x, ev.pos.y + 0.08, ev.pos.z);
        mesh.rotation.y = ev.facing;
        this.scene.add(mesh);
        this.floorEffects.push({ mesh, mat, life: dur, maxLife: dur, isTelegraph: false });
      } else if (ev.type === 'telegraph') {
        const { mesh, mat } = this.createShapeMesh(ev.shape, '#ef4444', 0.34);
        mesh.position.set(ev.pos.x, ev.pos.y + 0.07, ev.pos.z);
        mesh.rotation.y = ev.facing;
        this.scene.add(mesh);
        this.floorEffects.push({ mesh, mat, life: ev.duration, maxLife: ev.duration, isTelegraph: true });
      } else if (ev.type === 'hit') {
        if (ev.heavy) {
          this.shakeIntensity = Math.min(0.42, this.shakeIntensity + 0.16);
        } else {
          this.shakeIntensity = Math.min(0.25, this.shakeIntensity + 0.05);
        }
        const isCrit = ev.tags.includes('crit');
        const isGuard = ev.tags.includes('guarded');
        const isMiss = ev.tags.includes('miss');
        if (!isMiss) {
          this.pixelVfx.spawnHitSparks(
            ev.pos,
            isCrit ? '#fb923c' : isGuard ? '#7dd3fc' : '#e0f2fe',
            isCrit ? 10 : 6,
          );
        }
        const subParts: string[] = [];
        if (ev.tags.includes('back')) subParts.push('BACK');
        if (ev.tags.includes('down')) subParts.push('DOWN');
        if (ev.tags.includes('air')) subParts.push('AIR');
        if (isCrit) subParts.push('CRIT!');

        const jitterX = (Math.random() - 0.5) * 0.9;
        const jitterY = ev.hitIndex * 0.32;
        this.floatingNumbers.push({
          id: this.nextFloatId++,
          x: 0,
          y: 0,
          worldPos: new THREE.Vector3(ev.pos.x + jitterX, ev.pos.y + 0.4 + jitterY, ev.pos.z),
          text: isGuard ? 'GUARD' : isMiss ? 'MISS' : `${ev.damage}`,
          subTag: subParts.join(' · '),
          isCrit,
          isGuard,
          life: 0.85,
          maxLife: 0.85,
        });
      }
    }
  }

  private applyPose(view: EntityView, e: Entity): void {
    const g = view.group;
    g.rotation.x = 0;
    g.rotation.z = 0;
    g.scale.set(1, 1, 1);

    const p = e.combat.pose;
    const t = e.combat.poseTime;

    if (p === 'knockdown') {
      g.rotation.x = -Math.PI * 0.48;
      g.position.y += 0.3;
    } else if (p === 'dodge') {
      g.rotation.x = 0.45;
      g.scale.set(1.08, 0.72, 1.08);
    } else if (p === 'lunge') {
      g.rotation.x = 0.35;
      g.scale.set(0.92, 0.92, 1.2);
    } else if (p === 'spin') {
      g.rotation.y += t * 24;
    } else if (p === 'slam' || p === 'overhead') {
      g.rotation.x = Math.sin(Math.min(1, t * 4) * Math.PI) * 0.42;
      g.scale.set(1.08, 0.92, 1.08);
    } else if (p === 'swing_right') {
      g.rotation.z = -0.22;
      g.rotation.y += 0.35;
    } else if (p === 'swing_left') {
      g.rotation.z = 0.22;
      g.rotation.y -= 0.35;
    } else if (p === 'bash') {
      g.rotation.x = 0.22;
    } else if (p === 'stun') {
      g.rotation.z = Math.sin(performance.now() * 0.025) * 0.16;
    } else if (p === 'telegraph') {
      const pulse = 1 + Math.sin(performance.now() * 0.03) * 0.08;
      g.scale.set(pulse, 1.06, pulse);
    }

    // Color feedback: flash white on hit, orange on telegraph, cyan tint on Super Armor
    if (e.combat.flashTicks > 0) {
      view.bodyMat.color.set('#ffffff');
      view.bodyMat.emissive.set('#ffffff');
      view.bodyMat.emissiveIntensity = 0.5;
    } else if (p === 'telegraph') {
      view.bodyMat.color.set('#fb923c');
      view.bodyMat.emissive.set('#ea580c');
      view.bodyMat.emissiveIntensity = 0.4;
    } else if (e.combat.protection === 'superArmor') {
      view.bodyMat.color.copy(view.baseColor);
      view.bodyMat.emissive.set('#f59e0b');
      view.bodyMat.emissiveIntensity = 0.35;
    } else if (e.combat.protection === 'forwardGuard') {
      view.bodyMat.color.copy(view.baseColor);
      view.bodyMat.emissive.set('#38bdf8');
      view.bodyMat.emissiveIntensity = 0.35;
    } else if (e.combat.protection === 'iframe') {
      view.bodyMat.color.set('#a5f3fc');
      view.bodyMat.emissive.set('#22d3ee');
      view.bodyMat.emissiveIntensity = 0.45;
    } else {
      view.bodyMat.color.copy(view.baseColor);
      view.bodyMat.emissive.set('#000000');
      view.bodyMat.emissiveIntensity = 0;
    }
  }

  public render(
    world: SimWorld,
    alpha: number,
    cameraYaw: number,
    cameraPitch: number,
    dtReal: number,
    cameraDist = 11.5,
  ): ScreenMobBar[] {
    this.ensureLifeSkillProps(world);
    this.lastPlayerPos = { x: world.player.pos.x, y: world.player.pos.y, z: world.player.pos.z };
    for (const [nodeId, mesh] of this.gatherNodeMeshes) {
      const rt = world.life.nodes[nodeId];
      mesh.visible = rt ? rt.available : true;
    }

    // Sync entity views
    for (const e of world.entities) {
      let view = this.views.get(e.id);
      if (!view) {
        view = this.createEntityView(e);
        this.views.set(e.id, view);
      }

      if (e.combat.state === 'dead') {
        view.group.visible = false;
        continue;
      }
      view.group.visible = true;

      const x = lerp(e.prevPos.x, e.pos.x, alpha);
      const y = lerp(e.prevPos.y, e.pos.y, alpha);
      const z = lerp(e.prevPos.z, e.pos.z, alpha);
      const facing = lerpAngle(e.prevFacing, e.facing, alpha);

      view.group.position.set(x, y, z);
      view.group.rotation.y = facing;

      if (view.mainWeapon && view.gsWeapon) {
        view.mainWeapon.visible = e.combat.stance === 'main';
        view.gsWeapon.visible = e.combat.stance === 'secondary';
      }

      if (view.mobRig) {
        view.group.rotation.x = e.combat.pose === 'knockdown' ? -Math.PI * 0.48 : 0;
        view.group.rotation.z = 0;
        view.group.scale.set(1, 1, 1);
        if (e.combat.pose === 'knockdown') {
          view.group.position.y += 0.32;
        }
        view.mobRig.update(dtReal, e.combat.pose);
        // Hit flash & telegraph glow on cloned mob materials
        for (let mi = 0; mi < view.mobRig.materials.length; mi++) {
          const mat = view.mobRig.materials[mi];
          if (e.combat.flashTicks > 0) {
            mat.emissive.set('#ffffff');
            mat.emissiveIntensity = 0.65;
          } else if (e.combat.pose === 'telegraph') {
            mat.emissive.set('#ea580c');
            mat.emissiveIntensity = 0.5;
          } else {
            mat.emissive.set('#000000');
            mat.emissiveIntensity = 0;
          }
        }
      } else {
        this.applyPose(view, e);
      }
    }

    // Update floor effects
    for (let i = this.floorEffects.length - 1; i >= 0; i--) {
      const fx = this.floorEffects[i];
      fx.life -= dtReal;
      if (fx.life <= 0) {
        this.scene.remove(fx.mesh);
        fx.mesh.geometry.dispose();
        fx.mat.dispose();
        this.floorEffects.splice(i, 1);
      } else if (!fx.isTelegraph) {
        fx.mat.opacity = (fx.life / fx.maxLife) * (this.showHitboxes ? 0.45 : 0.3);
      } else {
        fx.mat.opacity = 0.22 + (1 - fx.life / fx.maxLife) * 0.32;
      }
    }

    // Update Ragnarok-style angled rotating camera
    const px = lerp(world.player.prevPos.x, world.player.pos.x, alpha);
    const py = lerp(world.player.prevPos.y, world.player.pos.y, alpha);
    const pz = lerp(world.player.prevPos.z, world.player.pos.z, alpha);

    const camDist = cameraDist;
    const horiz = Math.cos(cameraPitch) * camDist;
    const vert = Math.sin(cameraPitch) * camDist;

    let cx = px + Math.sin(cameraYaw) * horiz;
    let cz = pz + Math.cos(cameraYaw) * horiz;
    let cy = py + 1.2 + vert;
    const minGroundY = getTerrainHeight(cx, cz) + 0.85;
    if (cy < minGroundY) cy = minGroundY;

    if (this.shakeIntensity > 0.001) {
      cx += (Math.random() - 0.5) * this.shakeIntensity;
      cy += (Math.random() - 0.5) * this.shakeIntensity;
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dtReal * 2.2);
    }

    this.camera.position.set(cx, cy, cz);
    this.camera.lookAt(px, py + 0.85, pz);

    // Update 3D Target Lock-On ring under locked monster
    const locked = world.getLockedTarget();
    if (locked) {
      const lx = lerp(locked.prevPos.x, locked.pos.x, alpha);
      const ly = lerp(locked.prevPos.y, locked.pos.y, alpha);
      const lz = lerp(locked.prevPos.z, locked.pos.z, alpha);
      this.lockRing.visible = true;
      this.lockRing.position.set(lx, ly + 0.09, lz);
      const pulse = 1 + Math.sin(performance.now() * 0.008) * 0.08;
      this.lockRing.scale.setScalar(Math.max(0.85, locked.radius * 1.45) * pulse);
      this.lockRing.rotation.y += dtReal * 2.2;
    } else {
      this.lockRing.visible = false;
    }

    // Update falling snow particles & pixel combat VFX
    this.winterWorld?.update(dtReal, { x: px, y: py, z: pz });
    this.pixelVfx.update(dtReal);

    this.renderer.render(this.scene, this.camera);

    // Project floating damage numbers
    const w = window.innerWidth;
    const h = window.innerHeight;
    for (let i = this.floatingNumbers.length - 1; i >= 0; i--) {
      const fn = this.floatingNumbers[i];
      fn.life -= dtReal;
      if (fn.life <= 0) {
        this.floatingNumbers.splice(i, 1);
        continue;
      }
      fn.worldPos.y += dtReal * 1.4;
      this.tmpVec.copy(fn.worldPos).project(this.camera);
      fn.x = (this.tmpVec.x * 0.5 + 0.5) * w;
      fn.y = (-this.tmpVec.y * 0.5 + 0.5) * h;
    }

    // Project mob HP bars
    const bars: ScreenMobBar[] = [];
    for (const e of world.entities) {
      if (e.kind !== 'monster' || e.combat.state === 'dead') continue;
      const dx = e.pos.x - px;
      const dz = e.pos.z - pz;
      if (dx * dx + dz * dz > 38 * 38) continue;

      this.tmpVec.set(e.pos.x, e.pos.y + e.height + 0.55, e.pos.z).project(this.camera);
      if (this.tmpVec.z > 1) continue;
      const sx = (this.tmpVec.x * 0.5 + 0.5) * w;
      const sy = (-this.tmpVec.y * 0.5 + 0.5) * h;
      if (sx < -80 || sx > w + 80 || sy < -40 || sy > h + 40) continue;

      const cc = ['knockdown', 'stun', 'float', 'knockback'].includes(e.combat.state)
        ? e.combat.state.toUpperCase()
        : null;

      bars.push({
        id: e.id,
        name: e.name,
        level: e.level,
        tier: e.tier,
        hp: e.stats.hp,
        maxHp: e.stats.maxHp,
        ccState: cc,
        locked: e.id === world.lockedTargetId,
        x: sx,
        y: sy,
      });
    }

    return bars;
  }

  public togglePixelMode(): boolean {
    this.pixelMode = !this.pixelMode;
    this.renderer.domElement.classList.toggle('pixel-art', this.pixelMode);
    this.applyResolution();
    return this.pixelMode;
  }

  private applyResolution(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (this.pixelMode) {
      this.renderer.setPixelRatio(1);
      this.renderer.setSize(Math.max(320, Math.round(w / this.pixelScale)), Math.max(180, Math.round(h / this.pixelScale)), false);
    } else {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.setSize(w, h, false);
    }
  }

  public getDrawCalls(): number {
    return this.renderer.info.render.calls;
  }

  private onResize = (): void => {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.applyResolution();
  };
}
