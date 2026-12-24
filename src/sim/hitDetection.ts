import type { Vec3 } from '../core/math';
import type { HitShape } from '../data/schemas';
import type { Entity } from './types';

export function getShapeQueryRadius(shape: HitShape): number {
  switch (shape.type) {
    case 'circle':
      return shape.radius;
    case 'arc':
      return shape.radius;
    case 'ring':
      return shape.outerRadius;
    case 'line':
      return Math.hypot(shape.length, shape.width * 0.5);
  }
}

export function isPointInHitShape(
  origin: Vec3,
  facing: number,
  shape: HitShape,
  targetPos: Vec3,
  targetRadius: number,
): boolean {
  const dx = targetPos.x - origin.x;
  const dz = targetPos.z - origin.z;
  const dist = Math.hypot(dx, dz);

  switch (shape.type) {
    case 'circle':
      return dist <= shape.radius + targetRadius;

    case 'ring':
      return dist + targetRadius >= shape.innerRadius && dist - targetRadius <= shape.outerRadius;

    case 'arc': {
      if (dist > shape.radius + targetRadius) return false;
      if (dist <= targetRadius + 0.25) return true;
      const fwdX = Math.sin(facing);
      const fwdZ = Math.cos(facing);
      const dot = (dx * fwdX + dz * fwdZ) / dist;
      const halfAngleRad = ((shape.angleDeg * 0.5) * Math.PI) / 180;
      const cosLimit = Math.cos(halfAngleRad);
      return dot >= cosLimit - targetRadius / Math.max(dist, 0.5);
    }

    case 'line': {
      const fwdX = Math.sin(facing);
      const fwdZ = Math.cos(facing);
      const rightX = fwdZ;
      const rightZ = -fwdX;
      const along = dx * fwdX + dz * fwdZ;
      const across = Math.abs(dx * rightX + dz * rightZ);
      return along >= -targetRadius && along <= shape.length + targetRadius && across <= shape.width * 0.5 + targetRadius;
    }
  }
}

export function findHitTargets(
  attacker: Entity,
  shape: HitShape,
  candidates: Entity[],
  maxTargets: number,
): Entity[] {
  const hits: { entity: Entity; dist: number }[] = [];
  for (const c of candidates) {
    if (c.id === attacker.id || c.team === attacker.team || c.combat.state === 'dead') continue;
    if (isPointInHitShape(attacker.pos, attacker.facing, shape, c.pos, c.radius)) {
      const d = Math.hypot(c.pos.x - attacker.pos.x, c.pos.z - attacker.pos.z);
      hits.push({ entity: c, dist: d });
    }
  }
  hits.sort((a, b) => a.dist - b.dist);
  return hits.slice(0, maxTargets).map((h) => h.entity);
}
