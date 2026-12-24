export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export function vec3(x = 0, y = 0, z = 0): Vec3 {
  return { x, y, z };
}

export function copyVec3(dst: Vec3, src: Vec3): void {
  dst.x = src.x;
  dst.y = src.y;
  dst.z = src.z;
}

export function distXZ(a: Vec3, b: Vec3): number {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  return Math.hypot(dx, dz);
}

export function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function wrapAngle(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function lerpAngle(a: number, b: number, t: number): number {
  return a + wrapAngle(b - a) * t;
}

/** Deterministic heightmap: flat near origin (town/dummy), gentle rolling terrain outward */
export function getTerrainHeight(x: number, z: number): number {
  const r = Math.hypot(x, z);
  const flatBlend = clamp((r - 14) / 18, 0, 1);
  const hill =
    Math.sin(x * 0.045) * Math.cos(z * 0.045) * 2.2 +
    Math.sin((x + z) * 0.025) * 1.4;
  return hill * flatBlend;
}
