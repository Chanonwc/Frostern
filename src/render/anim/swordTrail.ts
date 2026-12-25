import * as THREE from 'three';

interface TrailSample {
  base: THREE.Vector3;
  tip: THREE.Vector3;
  age: number;
}

/**
 * Real-time 3D Sword Ribbon Trail that tracks the weapon bone's base & tip in world space.
 */
export class SwordRibbonTrail {
  public readonly mesh: THREE.Mesh;
  private readonly maxSamples = 14;
  private readonly maxAge = 0.16;
  private samples: TrailSample[] = [];
  private positions: Float32Array;
  private colors: Float32Array;
  private geometry: THREE.BufferGeometry;
  private material: THREE.MeshBasicMaterial;
  private baseColor = new THREE.Color('#7dd3fc');
  private tmpBase = new THREE.Vector3();
  private tmpTip = new THREE.Vector3();

  constructor(scene: THREE.Scene) {
    const vertCount = this.maxSamples * 2;
    this.positions = new Float32Array(vertCount * 3);
    this.colors = new Float32Array(vertCount * 3);
    const indices: number[] = [];
    for (let i = 0; i < this.maxSamples - 1; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));
    this.geometry.setIndex(indices);

    this.material = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    scene.add(this.mesh);
  }

  public update(weaponBone: THREE.Bone | undefined, active: boolean, hexColor: string, dt: number): void {
    for (let i = this.samples.length - 1; i >= 0; i--) {
      this.samples[i].age += dt;
      if (this.samples[i].age >= this.maxAge) {
        this.samples.splice(i, 1);
      }
    }

    if (active && weaponBone) {
      this.baseColor.set(hexColor);
      weaponBone.updateWorldMatrix(true, false);
      // Sample hilt base and extended glowing blade tip along weapon bone local Y
      this.tmpBase.set(0, 0.08, 0).applyMatrix4(weaponBone.matrixWorld);
      this.tmpTip.set(0, 1.35, 0).applyMatrix4(weaponBone.matrixWorld);
      this.samples.unshift({
        base: this.tmpBase.clone(),
        tip: this.tmpTip.clone(),
        age: 0,
      });
      if (this.samples.length > this.maxSamples) {
        this.samples.pop();
      }
    }

    if (this.samples.length < 2) {
      this.mesh.visible = false;
      return;
    }

    this.mesh.visible = true;
    const count = this.samples.length;
    for (let i = 0; i < this.maxSamples; i++) {
      const s = this.samples[Math.min(i, count - 1)];
      const fade = Math.max(0, 1 - s.age / this.maxAge);
      const vi = i * 2;
      this.positions[vi * 3] = s.base.x;
      this.positions[vi * 3 + 1] = s.base.y;
      this.positions[vi * 3 + 2] = s.base.z;

      this.positions[(vi + 1) * 3] = s.tip.x;
      this.positions[(vi + 1) * 3 + 1] = s.tip.y;
      this.positions[(vi + 1) * 3 + 2] = s.tip.z;

      // Base is softer, tip is bright glowing white-cyan!
      this.colors[vi * 3] = this.baseColor.r * fade * 0.45;
      this.colors[vi * 3 + 1] = this.baseColor.g * fade * 0.45;
      this.colors[vi * 3 + 2] = this.baseColor.b * fade * 0.45;

      this.colors[(vi + 1) * 3] = Math.min(1, (this.baseColor.r + 0.35) * fade);
      this.colors[(vi + 1) * 3 + 1] = Math.min(1, (this.baseColor.g + 0.35) * fade);
      this.colors[(vi + 1) * 3 + 2] = Math.min(1, (this.baseColor.b + 0.35) * fade);
    }

    this.geometry.setDrawRange(0, (count - 1) * 6);
    (this.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.geometry.attributes.color as THREE.BufferAttribute).needsUpdate = true;
  }
}

interface SparkParticle {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

/**
 * Lightweight Pixel Hit-Sparks & Footstep Snow-Dust VFX system.
 */
export class PixelVfxSystem {
  private particles: SparkParticle[] = [];
  private geo = new THREE.BoxGeometry(0.11, 0.11, 0.11);
  private scene: THREE.Scene;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }

  public spawnHitSparks(pos: { x: number; y: number; z: number }, color: string, count = 7): void {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(this.geo, mat);
      mesh.position.set(pos.x, pos.y + 0.75, pos.z);
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const spd = 2.6 + Math.random() * 3.4;
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        mat,
        vel: new THREE.Vector3(Math.cos(a) * spd, 1.8 + Math.random() * 3.0, Math.sin(a) * spd),
        life: 0.28 + Math.random() * 0.12,
        maxLife: 0.36,
      });
    }
  }

  public spawnSnowPuff(pos: { x: number; y: number; z: number }, count = 3): void {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.8 });
      const mesh = new THREE.Mesh(this.geo, mat);
      mesh.scale.setScalar(1.3);
      mesh.position.set(pos.x + (Math.random() - 0.5) * 0.35, pos.y + 0.08, pos.z + (Math.random() - 0.5) * 0.35);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        mat,
        vel: new THREE.Vector3((Math.random() - 0.5) * 0.9, 0.6 + Math.random() * 0.6, (Math.random() - 0.5) * 0.9),
        life: 0.28,
        maxLife: 0.28,
      });
    }
  }

  public update(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        p.mat.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= 9.8 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      const r = p.life / p.maxLife;
      p.mat.opacity = r;
      p.mesh.scale.setScalar(0.4 + r * 0.9);
    }
  }
}
