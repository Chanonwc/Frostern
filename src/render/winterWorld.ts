import * as THREE from 'three';
import { getTerrainHeight } from '../core/math';

export interface WinterWorldController {
  update(dt: number, playerPos: { x: number; y: number; z: number }): void;
}

/**
 * Painterly Cozy Snow-Forest ground texture inspired by Vorax Online:
 * Soft bright snow blended organically with warm forest earth & mossy grass patches.
 */
function createCozySnowForestTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Soft warm winter snow base
  ctx.fillStyle = '#e9eef4';
  ctx.fillRect(0, 0, size, size);

  let seed = 8821;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Soft painterly snow drifts & shadow variation
  for (let i = 0; i < 95; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 28 + rand() * 78;
    const grad = ctx.createRadialGradient(x, y, 4, x, y, r);
    const bright = rand() > 0.42;
    grad.addColorStop(0, bright ? 'rgba(255, 255, 255, 0.55)' : 'rgba(196, 212, 228, 0.34)');
    grad.addColorStop(1, 'rgba(233, 238, 244, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Organic earthy soil & mossy grass patches peeking through the snow (Vorax East Forest vibe!)
  for (let i = 0; i < 24; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 24 + rand() * 54;
    const isMoss = rand() > 0.48;
    const grad = ctx.createRadialGradient(x, y, 4, x, y, r);
    if (isMoss) {
      grad.addColorStop(0, 'rgba(116, 138, 86, 0.46)');
      grad.addColorStop(0.55, 'rgba(146, 132, 98, 0.24)');
      grad.addColorStop(1, 'rgba(233, 238, 244, 0)');
    } else {
      grad.addColorStop(0, 'rgba(164, 136, 102, 0.44)');
      grad.addColorStop(0.6, 'rgba(186, 162, 130, 0.20)');
      grad.addColorStop(1, 'rgba(233, 238, 244, 0)');
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine organic snow grain & tiny pebbles
  for (let i = 0; i < 1400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const sz = 1 + rand() * 2.2;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255, 255, 255, 0.55)' : 'rgba(165, 180, 198, 0.22)';
    ctx.fillRect(x, y, sz, sz);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTownStoneTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#c4b8a6';
  ctx.fillRect(0, 0, size, size);

  const tiles = ['#dfd5c5', '#d5c9b6', '#e7dfd1', '#cbbda8'];
  for (let row = 0; row < 8; row++) {
    const offset = (row % 2) * 16;
    for (let col = -1; col < 8; col++) {
      ctx.fillStyle = tiles[(row * 3 + col * 5 + 16) % tiles.length];
      ctx.fillRect(col * 32 + offset + 2, row * 32 + 2, 28, 28);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Glowing golden-cream geometric magic rune circle texture (used in town plaza & level-up VFX!)
 */
export function createMagicCircleTexture(strokeHex = '#f5d061', glowHex = '#fef08a'): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;

  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.translate(c, c);
  ctx.strokeStyle = strokeHex;
  ctx.shadowColor = glowHex;
  ctx.shadowBlur = 14;

  // Outer double rings
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, 224, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 204, 0, Math.PI * 2);
  ctx.stroke();

  // Inner circle
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 146, 0, Math.PI * 2);
  ctx.stroke();

  // 6-point fantasy star (two triangles)
  ctx.lineWidth = 4;
  for (let k = 0; k < 2; k++) {
    ctx.beginPath();
    for (let i = 0; i <= 3; i++) {
      const a = (i * Math.PI * 2) / 3 + (k * Math.PI) / 3 - Math.PI / 2;
      const px = Math.cos(a) * 200;
      const py = Math.sin(a) * 200;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  // Small rune dots around ring
  ctx.fillStyle = glowHex;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 214, Math.sin(a) * 214, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSoftSnowflakeTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.45, 'rgba(240, 248, 255, 0.85)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

/**
 * Lush clustered Vorax-style forest tree (warm leafy olive-green + sunlit moss + snow dust).
 */
function buildCozyForestTree(scale: number, seedVal: number): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#6b4c35', roughness: 0.92 });
  const leafDark = new THREE.MeshStandardMaterial({ color: '#3b572f', roughness: 0.82 });
  const leafMid = new THREE.MeshStandardMaterial({ color: '#53733c', roughness: 0.78 });
  const leafLight = new THREE.MeshStandardMaterial({ color: '#708f4c', roughness: 0.74 });
  const snowMat = new THREE.MeshStandardMaterial({ color: '#f4f8fc', roughness: 0.88 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * scale, 0.42 * scale, 2.5 * scale, 8), trunkMat);
  trunk.position.y = 1.2 * scale;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  // Clustered painterly foliage blobs (looks lush & organic from 52-deg isometric view!)
  const clusters: [number, number, number, number, THREE.Material][] = [
    [0, 3.1, 0, 1.55, leafDark],
    [-0.95, 2.7, 0.55, 1.15, leafMid],
    [0.95, 2.65, -0.45, 1.2, leafMid],
    [0.35, 2.75, 0.9, 1.1, leafDark],
    [-0.4, 2.8, -0.85, 1.05, leafMid],
    [0.15, 4.05, 0.1, 1.18, leafLight],
    [-0.45, 3.7, 0.35, 0.85, leafLight],
  ];
  for (const [cx, cy, cz, r, mat] of clusters) {
    const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(r * scale, 1), mat);
    blob.position.set(cx * scale, cy * scale, cz * scale);
    blob.scale.set(1.08, 0.86, 1.08);
    blob.rotation.y = seedVal * 0.7;
    blob.castShadow = true;
    blob.receiveShadow = true;
    g.add(blob);
  }

  // Soft snow cap on crown
  const cap = new THREE.Mesh(new THREE.IcosahedronGeometry(0.92 * scale, 1), snowMat);
  cap.position.set(0.1 * scale, 4.55 * scale, 0.08 * scale);
  cap.scale.set(1.15, 0.45, 1.15);
  g.add(cap);

  return g;
}

/**
 * Cute Vorax-style 3D Snowman with red scarf, carrot nose, and top hat!
 */
function buildSnowman(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const snow = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.75 });
  const red = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.65 });
  const dark = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.55 });
  const carrot = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.6 });

  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.65 * scale, 14, 12), snow);
  b1.position.y = 0.58 * scale;
  b1.castShadow = true;
  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.46 * scale, 14, 12), snow);
  b2.position.y = 1.42 * scale;
  b2.castShadow = true;
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.38 * scale, 0.09 * scale, 8, 16), red);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.1 * scale;
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.08 * scale, 0.34 * scale, 8), carrot);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 1.42 * scale, 0.52 * scale);

  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.055 * scale, 8, 8), dark);
  eyeL.position.set(-0.16 * scale, 1.54 * scale, 0.4 * scale);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.16 * scale;

  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.42 * scale, 0.42 * scale, 0.06 * scale, 12), dark);
  brim.position.y = 1.84 * scale;
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.26 * scale, 0.3 * scale, 0.44 * scale, 12), dark);
  hat.position.y = 2.06 * scale;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.31 * scale, 0.31 * scale, 0.08 * scale, 12), red);
  band.position.y = 1.91 * scale;

  g.add(b1, b2, scarf, nose, eyeL, eyeR, brim, hat, band);
  return g;
}

/**
 * Cozy medieval timber-and-stone fantasy cottage with warm glowing windows & snow roof.
 */
function buildCozyCottage(): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: '#f3ead8', roughness: 0.85 });
  const timberMat = new THREE.MeshStandardMaterial({ color: '#6b4226', roughness: 0.88 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#5c3a21', roughness: 0.8 });
  const snowMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.85 });
  const glowWin = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#f59e0b',
    emissiveIntensity: 0.85,
    roughness: 0.3,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.4, 4.8), wallMat);
  base.position.y = 1.7;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  // Corner timber posts
  for (const sx of [-2.75, 2.75]) {
    for (const sz of [-2.35, 2.35]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.5, 0.28), timberMat);
      post.position.set(sx, 1.75, sz);
      g.add(post);
    }
  }

  // Steep fantasy roof + thick snow layer
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.6, 2.8, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 4.65;
  roof.castShadow = true;
  g.add(roof);

  const roofSnow = new THREE.Mesh(new THREE.ConeGeometry(4.45, 2.55, 4), snowMat);
  roofSnow.rotation.y = Math.PI / 4;
  roofSnow.position.y = 4.84;
  g.add(roofSnow);

  // Wooden door + warm glowing windows
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.05, 0.16), timberMat);
  door.position.set(0, 1.02, 2.42);
  g.add(door);

  for (const wx of [-1.7, 1.7]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.14), glowWin);
    w.position.set(wx, 1.95, 2.42);
    g.add(w);
  }

  return g;
}

/**
 * Wooden fantasy forest lamppost with warm amber lantern (Vorax East Forest style!).
 */
function buildWoodenLamppost(): THREE.Group {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#5c3d28', roughness: 0.88 });
  const metal = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.6, roughness: 0.4 });
  const glow = new THREE.MeshStandardMaterial({
    color: '#fef3c7',
    emissive: '#fbbf24',
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 3.2, 7), wood);
  post.position.y = 1.6;
  post.castShadow = true;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 0.12), wood);
  arm.position.set(0.38, 3.05, 0);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.2, 6), metal);
  cap.position.set(0.76, 2.86, 0);
  const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.34, 6), glow);
  bulb.position.set(0.76, 2.62, 0);

  g.add(post, arm, cap, bulb);
  return g;
}

export function buildWinterWorld(scene: THREE.Scene): WinterWorldController {
  // Bright cozy daytime winter atmosphere (Vorax Online East Forest lighting!)
  scene.background = new THREE.Color('#dbeafe');
  scene.fog = new THREE.FogExp2('#e2ecf7', 0.0052);

  // 1. Painterly Snow-Forest Terrain (exact height match with sim getTerrainHeight!)
  const groundSize = 240;
  const segs = 128;
  const groundGeo = new THREE.PlaneGeometry(groundSize, groundSize, segs, segs);
  groundGeo.rotateX(-Math.PI / 2);
  const posAttr = groundGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    posAttr.setY(i, getTerrainHeight(x, z));
  }
  groundGeo.computeVertexNormals();

  const groundMat = new THREE.MeshStandardMaterial({
    map: createCozySnowForestTexture(),
    roughness: 0.92,
    metalness: 0.0,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.receiveShadow = true;
  scene.add(ground);

  // 2. Cozy Town Plaza (town_1 at x=0, z=12) — warm cream cobblestones + glowing golden rune circle!
  const townX = 0;
  const townZ = 12;
  const townY = getTerrainHeight(townX, townZ);
  const plaza = new THREE.Mesh(
    new THREE.CircleGeometry(10.5, 40),
    new THREE.MeshStandardMaterial({
      map: createTownStoneTexture(),
      roughness: 0.88,
      metalness: 0.02,
    }),
  );
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(townX, townY + 0.04, townZ);
  plaza.receiveShadow = true;
  scene.add(plaza);

  const plazaBorder = new THREE.Mesh(
    new THREE.RingGeometry(10.2, 10.9, 40),
    new THREE.MeshStandardMaterial({ color: '#d4b483', roughness: 0.75 }),
  );
  plazaBorder.rotation.x = -Math.PI / 2;
  plazaBorder.position.set(townX, townY + 0.055, townZ);
  scene.add(plazaBorder);

  // Glowing golden town rune circle (rotates gently!)
  const townRune = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 7.2),
    new THREE.MeshBasicMaterial({
      map: createMagicCircleTexture('#f5d061', '#fef08a'),
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  townRune.rotation.x = -Math.PI / 2;
  townRune.position.set(townX, townY + 0.07, townZ);
  scene.add(townRune);

  // 3. Cozy Town Cottages
  const cottages: [number, number, number][] = [
    [-14.5, 16.5, 0.55],
    [14.5, 16.0, -0.52],
  ];
  for (const [cx, cz, ry] of cottages) {
    const c = buildCozyCottage();
    c.position.set(cx, getTerrainHeight(cx, cz), cz);
    c.rotation.y = ry;
    scene.add(c);
  }

  // 4. Cute 3D Snowmen welcoming players around town & forest edge!
  const snowmen: [number, number, number, number][] = [
    [9.2, 8.8, -0.5, 0.95],
    [-9.5, 9.2, 0.55, 0.9],
    [11.0, -8.0, -0.8, 1.05],
  ];
  for (const [sx, sz, ry, sc] of snowmen) {
    const sm = buildSnowman(sc);
    sm.position.set(sx, getTerrainHeight(sx, sz), sz);
    sm.rotation.y = ry;
    scene.add(sm);
  }

  // 5. Wooden Lampposts along town & hunting trails
  const lampSpots: [number, number, number][] = [
    [-6.2, 5.2, 0.3],
    [6.2, 5.2, Math.PI - 0.3],
    [-8.5, -10.5, 0.2],
    [8.5, -16.5, Math.PI - 0.2],
    [-16.0, -24.0, 0.4],
    [16.0, -28.0, Math.PI - 0.4],
  ];
  for (const [lx, lz, ry] of lampSpots) {
    const lp = buildWoodenLamppost();
    lp.position.set(lx, getTerrainHeight(lx, lz), lz);
    lp.rotation.y = ry;
    scene.add(lp);
  }

  // 6. Warm Stepping-Stone Paths leading from town to hunting grounds & life skill zones
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#d6cbb8', roughness: 0.85 });
  const addPath = (x0: number, z0: number, x1: number, z1: number, steps: number) => {
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const px = x0 + (x1 - x0) * t + Math.sin(t * 7) * 0.45;
      const pz = z0 + (z1 - z0) * t;
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, 0.1, 7), stoneMat);
      st.position.set(px, getTerrainHeight(px, pz) + 0.03, pz);
      st.receiveShadow = true;
      scene.add(st);
    }
  };
  addPath(0, 2, 0, -28, 11);
  addPath(-9, 12, -24, 6, 6);
  addPath(9, 12, 22, 6, 6);

  // 7. Lush Clustered Cozy Forest Trees framing the hunting zones (keep combat arenas open!)
  let seed = 13379;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const clearZones: [number, number, number][] = [
    [0, 12, 16.5],
    [0, -18, 13.5],
    [-18, -32, 11.5],
    [20, -34, 12.5],
    [0, -54, 14.5],
    [22, 12, 8.5],
    [-22, 12, 8.5],
  ];
  const isClear = (x: number, z: number) =>
    clearZones.every(([cx, cz, r]) => (x - cx) * (x - cx) + (z - cz) * (z - cz) > r * r);

  let treesPlaced = 0;
  for (let tries = 0; tries < 240 && treesPlaced < 62; tries++) {
    const x = (rand() - 0.5) * 145;
    const z = (rand() - 0.5) * 145 - 12;
    if (!isClear(x, z)) continue;
    const sc = 0.85 + rand() * 0.65;
    const tree = buildCozyForestTree(sc, tries);
    tree.position.set(x, getTerrainHeight(x, z), z);
    tree.rotation.y = rand() * Math.PI * 2;
    scene.add(tree);
    treesPlaced++;
  }

  // 8. Smooth Mossy Forest Boulders
  const rockMat = new THREE.MeshStandardMaterial({ color: '#7c8594', roughness: 0.9 });
  for (let i = 0; i < 26; i++) {
    const x = (rand() - 0.5) * 125;
    const z = (rand() - 0.5) * 125 - 10;
    if (!isClear(x, z)) continue;
    const r = 0.6 + rand() * 1.1;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), rockMat);
    rock.scale.set(1.2, 0.72, 1.0);
    rock.position.set(x, getTerrainHeight(x, z) + r * 0.25, z);
    rock.rotation.y = rand() * Math.PI * 2;
    rock.castShadow = true;
    rock.receiveShadow = true;
    scene.add(rock);
  }

  // 9. Soft Continuous Falling Snow Particles (gentle Vorax winter ambience!)
  const snowCount = 520;
  const snowPos = new Float32Array(snowCount * 3);
  const snowVel = new Float32Array(snowCount);
  const snowSpan = 48;
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (rand() - 0.5) * snowSpan;
    snowPos[i * 3 + 1] = rand() * 18 + 1;
    snowPos[i * 3 + 2] = (rand() - 0.5) * snowSpan;
    snowVel[i] = 1.4 + rand() * 1.4;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowPoints = new THREE.Points(
    snowGeo,
    new THREE.PointsMaterial({
      map: createSoftSnowflakeTexture(),
      color: '#ffffff',
      size: 0.34,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    }),
  );
  scene.add(snowPoints);

  let elapsed = 0;

  return {
    update(dt: number, playerPos: { x: number; y: number; z: number }): void {
      elapsed += dt;
      townRune.rotation.z = elapsed * 0.22;

      const arr = snowGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < snowCount; i++) {
        let sx = arr.getX(i) + Math.sin(elapsed * 0.7 + i * 0.3) * dt * 0.55;
        let sy = arr.getY(i) - snowVel[i] * dt;
        let sz = arr.getZ(i) + Math.cos(elapsed * 0.5 + i * 0.2) * dt * 0.35;

        if (sy < playerPos.y - 1) sy = playerPos.y + 17;
        if (sx < playerPos.x - snowSpan / 2) sx += snowSpan;
        if (sx > playerPos.x + snowSpan / 2) sx -= snowSpan;
        if (sz < playerPos.z - snowSpan / 2) sz += snowSpan;
        if (sz > playerPos.z + snowSpan / 2) sz -= snowSpan;

        arr.setXYZ(i, sx, sy, sz);
      }
      arr.needsUpdate = true;
    },
  };
}
