import type { EventQueue } from '../../core/events';
import type { Rng } from '../../core/rng';
import type { CcType, Tuning } from '../../data/schemas';
import { computeHitDamage } from '../formulas';
import type { ComboTracker, DummyDpsTracker, Entity } from '../types';

export interface HitSpec {
  damagePct: number;
  hitCount: number;
  cc: { type: CcType; duration: number } | null;
  hitstop: number;
  knockback: number;
  skillName: string;
}

export function applyHitToTarget(
  attacker: Entity,
  target: Entity,
  spec: HitSpec,
  tuning: Tuning,
  rng: Rng,
  events: EventQueue,
  combo: ComboTracker,
  dummyDps: DummyDpsTracker,
  simTime: number,
): void {
  let anyConnected = false;
  let blockedCc = false;

  for (let i = 0; i < spec.hitCount; i++) {
    const res = computeHitDamage(attacker, target, spec.damagePct, tuning, rng);
    if (res.blockedCc) blockedCc = true;

    events.push({
      type: 'hit',
      attackerId: attacker.id,
      targetId: target.id,
      pos: { x: target.pos.x, y: target.pos.y + target.height * 0.85, z: target.pos.z },
      damage: res.damage,
      hitIndex: i,
      tags: res.tags,
      heavy: spec.hitstop >= 0.06 || res.tags.includes('crit'),
    });

    if (!res.hit || res.damage <= 0) continue;
    anyConnected = true;

    if (target.tier === 'dummy') {
      dummyDps.recentDamage.push({ time: simTime, amount: res.damage });
    } else {
      target.stats.hp = Math.max(0, target.stats.hp - res.damage);
    }

    if (attacker.kind === 'player') {
      combo.hits += 1;
      combo.totalDamage += res.damage;
      combo.timer = tuning.comboResetSec;
      combo.lastSkillName = spec.skillName;
    }
  }

  if (!anyConnected) return;

  target.combat.flashTicks = 5;
  // Only apply brief hitstop on player attacks (NEVER freeze-lock player when multiple monsters hit simultaneously!)
  const freezeTicks = Math.min(3, Math.round(spec.hitstop * tuning.tickRate));
  if (freezeTicks > 0 && attacker.kind === 'player') {
    attacker.freezeTicks = Math.max(attacker.freezeTicks, Math.min(2, freezeTicks));
    target.freezeTicks = Math.max(target.freezeTicks, freezeTicks);
  }

  if (spec.knockback > 0 && target.tier !== 'dummy') {
    const dx = target.pos.x - attacker.pos.x;
    const dz = target.pos.z - attacker.pos.z;
    const len = Math.hypot(dx, dz) || 1;
    target.vel.x += (dx / len) * spec.knockback * 3.2;
    target.vel.z += (dz / len) * spec.knockback * 3.2;
  }

  if (target.stats.hp <= 0 && target.tier !== 'dummy') {
    target.combat.state = 'dead';
    target.combat.skillId = null;
    target.combat.protection = 'none';
    target.combat.stateTimer = 0;
    if (target.ai) {
      target.ai.respawnTimer = 14;
    }
    events.push({
      type: 'mob_death',
      entityId: target.id,
      pos: { ...target.pos },
      name: target.name,
      defId: target.monsterDef?.id ?? '',
    });
    return;
  }

  if (spec.cc && !blockedCc) {
    const resist = target.monsterDef?.ccResist ?? 0;
    const immuneUntil = target.combat.ccImmunity.get(spec.cc.type) ?? 0;
    const canApply = simTime >= immuneUntil && rng.next() >= resist;
    if (canApply) {
      target.combat.state = spec.cc.type;
      target.combat.skillId = null;
      target.combat.stateTimer = spec.cc.duration;
      target.combat.protection = 'none';
      if (spec.cc.type === 'float' && target.tier !== 'dummy') {
        target.vel.y = 7.5;
        target.grounded = false;
      }
      target.combat.ccImmunity.set(spec.cc.type, simTime + spec.cc.duration + tuning.ccImmunitySec);
      events.push({
        type: 'cc_applied',
        targetId: target.id,
        cc: spec.cc.type,
        pos: { x: target.pos.x, y: target.pos.y + target.height + 0.3, z: target.pos.z },
      });
    }
  }
}
