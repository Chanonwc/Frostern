import * as THREE from 'three';
import { getTerrainHeight } from '../core/math';

export interface WinterWorldController {
  update(dt: number, playerPos: { x: number; y: number; z: number }): void;
}

/**
 * Generates a high-detail seamless snow + dark slate rock + wind-ripple canvas texture
 */
function createSnowGroundTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Base cold snow gradient
  ctx.fillStyle = '#c8d6e5';
  ctx.fillRect(0, 0, size, size);

  // Layered wind-blown snow drifts & subtle dark slate patches
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Soft snow shading blobs
  for (let i = 0; i < 240; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 18 + rand() * 55;
    const bright = rand() > 0.42;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, bright ? 'rgba(236, 245, 255, 0.28)' : 'rgba(120, 142, 168, 0.24)');
    grad.addColorStop(1, 'rgba(200, 214, 229, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle exposed dark frozen earth / slate patches
  for (let i = 0; i < 38; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 10 + rand() * 26;
    const ry = 6 + rand() * 16;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rand() * Math.PI);
    ctx.fillStyle = 'rgba(62, 74, 92, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Fine frost sparkle grain
  for (let i = 0; i < 2600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(90,110,135,0.14)';
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(28, 28);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a moody European winter sky dome with pale sun glow and subtle northern aurora
 */
function createWinterSkyDome(): THREE.Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Vertical twilight winter sky gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#09111f');
  grad.addColorStop(0.28, '#162740');
  grad.addColorStop(0.52, '#3d5a78');
  grad.addColorStop(0.68, '#7c96b0');
  grad.addColorStop(0.82, '#a9bccf');
  grad.addColorStop(1.0, '#8ba0b5');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle aurora bands in upper sky
  const aurora = ctx.createLinearGradient(150, 40, 820, 180);
  aurora.addColorStop(0, 'rgba(56, 189, 248, 0)');
  aurora.addColorStop(0.35, 'rgba(94, 234, 212, 0.16)');
  aurora.addColorStop(0.65, 'rgba(56, 189, 248, 0.18)');
  aurora.addColorStop(1, 'rgba(129, 140, 248, 0)');
  ctx.fillStyle = aurora;
  ctx.beginPath();
  ctx.moveTo(100, 140);
  ctx.bezierCurveTo(320, 50, 620, 200, 920, 95);
  ctx.lineTo(920, 175);
  ctx.bezierCurveTo(620, 250, 320, 120, 100, 195);
  ctx.closePath();
  ctx.fill();

  // Pale winter sun glow on horizon
  const sun = ctx.createRadialGradient(512, 315, 6, 512, 315, 130);
  sun.addColorStop(0, 'rgba(255, 248, 230, 0.9)');
  sun.addColorStop(0.2, 'rgba(224, 242, 254, 0.45)');
  sun.addColorStop(1, 'rgba(224, 242, 254, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(360, 180, 310, 270);

  // Soft misty winter clouds
  for (let i = 0; i < 42; i++) {
    const cx = ((i * 97) % 1024);
    const cy = 190 + ((i * 53) % 120);
    const rw = 65 + ((i * 29) % 90);
    const rh = 12 + ((i * 13) % 18);
    ctx.fillStyle = 'rgba(215, 228, 242, 0.12)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.SphereGeometry(210, 36, 24);
  const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false });
  const mesh = new THREE.Mesh(geo, mat);

  // Upgrade skybox seamlessly with generated Frostern alpine winter panorama
  new THREE.TextureLoader().load('/assets/world/frostern_skybox.jpg', (skyTex) => {
    skyTex.colorSpace = THREE.SRGBColorSpace;
    skyTex.wrapS = THREE.MirroredRepeatWrapping;
    skyTex.repeat.set(2, 1);
    mat.map = skyTex;
    mat.needsUpdate = true;
  });

  return mesh;
}

/**
 * Builds the entire Frostern European Ice Age world backdrop:
 * snow terrain, sky dome, distant alpine mountain ring, instanced pine trees,
 * dark slate rocks, ruined Gothic stone pillars, and live falling snow!
 */
export function buildWinterWorld(scene: THREE.Scene): WinterWorldController {
  scene.background = new THREE.Color('#6a829c');
  scene.fog = new THREE.FogExp2('#7c93ab', 0.0085);

  // Sky Dome
  scene.add(createWinterSkyDome());

  // Snow & Slate Heightmap Terrain
  const size = 240;
  const segs = 104;
  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, getTerrainHeight(x, z));
  }
  geo.computeVertexNormals();

  const groundMat = new THREE.MeshStandardMaterial({
    map: createSnowGroundTexture(),
    roughness: 0.88,
    metalness: 0.05,
  });
  const terrain = new THREE.Mesh(geo, groundMat);
  terrain.receiveShadow = true;
  scene.add(terrain);

  // Distant Jagged Snow-Capped Alpine Mountain Ring (surrounding horizon)
  const mountainGroup = new THREE.Group();
  const peakMat = new THREE.MeshStandardMaterial({
    color: '#475569',
    roughness: 0.95,
    flatShading: true,
  });
  const snowCapMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.85,
    flatShading: true,
  });

  const mountainCount = 28;
  for (let i = 0; i < mountainCount; i++) {
    const a = (i / mountainCount) * Math.PI * 2;
    const dist = 128 + (i % 3) * 14;
    const height = 34 + ((i * 19) % 36);
    const radius = 24 + ((i * 11) % 18);
    const mx = Math.cos(a) * dist;
    const mz = Math.sin(a) * dist;

    const baseCone = new THREE.Mesh(new THREE.ConeGeometry(radius, height, 6), peakMat);
    baseCone.position.set(mx, height * 0.42 - 3, mz);
    baseCone.rotation.y = i * 0.7;
    mountainGroup.add(baseCone);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.48, height * 0.46, 6), snowCapMat);
    cap.position.set(mx, height * 0.68 - 3, mz);
    cap.rotation.y = i * 0.7;
    mountainGroup.add(cap);
  }
  scene.add(mountainGroup);

  // Instanced Snow-Dusted Nordic Pine Trees (keeps draw calls tiny!)
  const treePositions: { x: number; z: number; scale: number }[] = [];
  let seed = 9001;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 110; i++) {
    const a = rand() * Math.PI * 2;
    const dist = 26 + rand() * 76;
    const x = Math.cos(a) * dist;
    const z = Math.sin(a) * dist;
    // Keep clear of town, dummy, and main grind spot centers
    if (Math.hypot(x, z) < 15) continue;
    if (Math.hypot(x, z - 12) < 12) continue;
    if (Math.hypot(x + 14, z + 20) < 10) continue;
    if (Math.hypot(x - 16, z + 22) < 10) continue;
    if (Math.hypot(x, z + 49) < 11) continue;
    treePositions.push({ x, z, scale: 0.85 + rand() * 0.75 });
  }

  const count = treePositions.length;
  const trunkInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.18, 0.3, 2.2, 6),
    new THREE.MeshStandardMaterial({ color: '#3b2f2f', roughness: 0.95 }),
    count,
  );
  const foliageLowInst = new THREE.InstancedMesh(
    new THREE.ConeGeometry(1.7, 3.6, 7),
    new THREE.MeshStandardMaterial({ color: '#1e3a34', roughness: 0.9, flatShading: true }),
    count,
  );
  const foliageHighInst = new THREE.InstancedMesh(
    new THREE.ConeGeometry(1.2, 2.8, 7),
    new THREE.MeshStandardMaterial({ color: '#d8e6f2', roughness: 0.85, flatShading: true }),
    count,
  );
  trunkInst.castShadow = true;
  foliageLowInst.castShadow = true;
  foliageHighInst.castShadow = true;

  const dummy = new THREE.Object3D();
  treePositions.forEach((tp, idx) => {
    const y = getTerrainHeight(tp.x, tp.z);
    dummy.scale.setScalar(tp.scale);
    dummy.rotation.set(0, idx * 1.1, 0);

    dummy.position.set(tp.x, y + 1.1 * tp.scale, tp.z);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tp.x, y + 3.2 * tp.scale, tp.z);
    dummy.updateMatrix();
    foliageLowInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tp.x, y + 5.0 * tp.scale, tp.z);
    dummy.updateMatrix();
    foliageHighInst.setMatrixAt(idx, dummy.matrix);
  });
  scene.add(trunkInst, foliageLowInst, foliageHighInst);

  // Instanced Dark Slate Boulders
  const rockCount = 45;
  const rockInst = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(1.2, 0),
    new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.92, flatShading: true }),
    rockCount,
  );
  rockInst.castShadow = true;
  rockInst.receiveShadow = true;
  for (let i = 0; i < rockCount; i++) {
    const a = rand() * Math.PI * 2;
    const dist = 20 + rand() * 72;
    const x = Math.cos(a) * dist;
    const z = Math.sin(a) * dist;
    const y = getTerrainHeight(x, z);
    dummy.position.set(x, y + 0.35, z);
    dummy.rotation.set(rand() * 2, rand() * 3, rand() * 2);
    dummy.scale.set(0.7 + rand() * 1.3, 0.5 + rand() * 0.9, 0.7 + rand() * 1.3);
    dummy.updateMatrix();
    rockInst.setMatrixAt(i, dummy.matrix);
  }
  scene.add(rockInst);

  // Ruined Gothic Stone Archway & Pillars marking Town_1 and North Ruins
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.92, flatShading: true });
  const ruinPillars: [number, number, number][] = [
    [-9, 10, 4.6], [9, 10, 4.6], [-9, 16, 3.8], [9, 16, 4.2],
    [-8, -42, 5.2], [8, -42, 4.4], [-10, -56, 3.5], [10, -56, 5.0],
  ];
  for (const [rx, rz, rh] of ruinPillars) {
    const ry = getTerrainHeight(rx, rz);
    const col = new THREE.Mesh(new THREE.BoxGeometry(1.1, rh, 1.1), stoneMat);
    col.position.set(rx, ry + rh * 0.5, rz);
    col.castShadow = true;
    col.receiveShadow = true;
    scene.add(col);
  }

  // Falling Snow Particle System (drifts around player)
  const snowCount = 700;
  const snowGeo = new THREE.BufferGeometry();
  const snowPositions = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i++) {
    snowPositions[i * 3] = (rand() - 0.5) * 60;
    snowPositions[i * 3 + 1] = rand() * 24;
    snowPositions[i * 3 + 2] = (rand() - 0.5) * 60;
  }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
  const snowMat = new THREE.PointsMaterial({
    color: '#f1f5f9',
    size: 0.16,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  scene.add(snowPoints);

  return {
    update(dt: number, playerPos: { x: number; y: number; z: number }): void {
      const attr = snowGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < snowCount; i++) {
        let x = attr.getX(i) + Math.sin(i + performance.now() * 0.0008) * 0.8 * dt;
        let y = attr.getY(i) - (2.4 + (i % 3) * 0.5) * dt;
        let z = attr.getZ(i) + 0.6 * dt;

        // Wrap particles in a 60x24x60 box centered on player
        if (y < playerPos.y - 2) y = playerPos.y + 22;
        if (x - playerPos.x > 30) x -= 60;
        if (x - playerPos.x < -30) x += 60;
        if (z - playerPos.z > 30) z -= 60;
        if (z - playerPos.z < -30) z += 60;

        attr.setXYZ(i, x, y, z);
      }
      attr.needsUpdate = true;
    },
  };
}
