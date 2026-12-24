import type { AttackTag } from '../core/events';
import { clamp } from '../core/math';
import type { Rng } from '../core/rng';
import type { ProtectionType, Tuning } from '../data/schemas';
import type { Entity } from './types';

export interface DamageResult {
  damage: number;
  tags: AttackTag[];
  blockedCc: boolean;
  hit: boolean;
}

export function isBackAttack(attacker: Entity, target: Entity): boolean {
  const dx = attacker.pos.x - target.pos.x;
  const dz = attacker.pos.z - target.pos.z;
  const len = Math.hypot(dx, dz);
  if (len < 0.001) return false;
  const dirX = dx / len;
  const dirZ = dz / len;
  const fwdX = Math.sin(target.facing);
  const fwdZ = Math.cos(target.facing);
  const dot = fwdX * dirX + fwdZ * dirZ;
  return dot < -0.3;
}

export function isFrontAttack(attacker: Entity, target: Entity): boolean {
  const dx = attacker.pos.x - target.pos.x;
  const dz = attacker.pos.z - target.pos.z;
  const len = Math.hypot(dx, dz);
  if (len < 0.001) return true;
  const dirX = dx / len;
  const dirZ = dz / len;
  const fwdX = Math.sin(target.facing);
  const fwdZ = Math.cos(target.facing);
  const dot = fwdX * dirX + fwdZ * dirZ;
  return dot > 0.2;
}

export function computeHitDamage(
  attacker: Entity,
  target: Entity,
  damagePct: number,
  tuning: Tuning,
  rng: Rng,
): DamageResult {
  const prot: ProtectionType = target.combat.protection;

  if (prot === 'iframe') {
    return { damage: 0, tags: ['miss'], blockedCc: true, hit: false };
  }

  if (prot === 'forwardGuard' && isFrontAttack(attacker, target)) {
    return { damage: 0, tags: ['guarded'], blockedCc: true, hit: true };
  }

  const hitChance = clamp(0.75 + (attacker.stats.accuracy - target.stats.evasion) * 0.003, 0.3, 1.0);
  if (rng.next() > hitChance) {
    return { damage: 0, tags: ['miss'], blockedCc: true, hit: false };
  }

  const variance = rng.range(0.95, 1.05);
  const base = attacker.stats.ap * (damagePct / 100) * variance;
  const afterDp = Math.max(base * 0.12, base - target.stats.dp * 0.6);

  let mult = 1.0;
  const tags: AttackTag[] = [];

  if (rng.next() < attacker.stats.critRate) {
    mult *= tuning.critMultiplier;
    tags.push('crit');
  }

  if (isBackAttack(attacker, target)) {
    mult *= tuning.backAttackMultiplier;
    tags.push('back');
  }

  if (target.combat.state === 'knockdown') {
    mult *= tuning.downAttackMultiplier;
    tags.push('down');
  } else if (target.combat.state === 'float') {
    mult *= tuning.airAttackMultiplier;
    tags.push('air');
  }

  const damage = Math.max(1, Math.round(afterDp * mult));
  const blockedCc = prot === 'superArmor';
  return { damage, tags, blockedCc, hit: true };
}
