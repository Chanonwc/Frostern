import type { EventQueue } from '../../core/events';
import type { InputFrame } from '../../core/input';
import type { Rng } from '../../core/rng';
import type { GameData } from '../../data';
import type { ProtectionType, SkillDef } from '../../data/schemas';
import { findHitTargets, getShapeQueryRadius } from '../hitDetection';
import type { SpatialHash } from '../spatialHash';
import type { ComboTracker, DummyDpsTracker, Entity, PlayerIntent } from '../types';
import { applyHitToTarget } from './damage';

const SKILL_TRIGGER_KEYS = new Set(['LMB', 'RMB', 'KeyQ', 'KeyE', 'KeyF']);

function matchesWildcard(pattern: string, value: string): boolean {
  if (pattern === 'any' || pattern === '*') return true;
  if (pattern.endsWith('*')) {
    return value.startsWith(pattern.slice(0, -1));
  }
  return pattern === value;
}

function getActiveProtection(skill: SkillDef, t: number): ProtectionType {
  for (const p of skill.protection) {
    if (t >= p.from && t <= p.to) return p.type;
  }
  return 'none';
}

function matchesInputSpec(
  spec: { keys: string[]; hold: string[] },
  key: string,
  held: ReadonlySet<string>,
): { matched: boolean; specificity: number } {
  if (!spec.keys.includes(key)) return { matched: false, specificity: 0 };
  for (const h of spec.hold) {
    if (!held.has(h)) return { matched: false, specificity: 0 };
  }
  return { matched: true, specificity: 1 + spec.hold.length * 10 };
}

export function bufferPlayerInputs(entity: Entity, input: InputFrame, dt: number, bufferSec: number): void {
  const buf = entity.combat.inputBuffer;
  for (let i = buf.length - 1; i >= 0; i--) {
    buf[i].age += dt;
    if (buf[i].age > bufferSec) {
      buf.splice(i, 1);
    }
  }
  for (const k of input.pressed) {
    if (SKILL_TRIGGER_KEYS.has(k)) {
      buf.push({ key: k, held: new Set(input.held), age: 0 });
    }
  }
}

function canCancelCurrentState(entity: Entity, skillById: Map<string, SkillDef>, forDodge: boolean): boolean {
  const st = entity.combat.state;
  if (st === 'idle' || st === 'move' || st === 'sprint') return true;
  if (st === 'skill' && entity.combat.skillId) {
    const cur = skillById.get(entity.combat.skillId);
    if (!cur) return true;
    if (forDodge && cur.dodgeCancel) return true;
    return entity.combat.skillTime >= cur.cancelWindow[0] && entity.combat.skillTime <= cur.cancelWindow[1];
  }
  return false;
}

function tryResolveSkill(entity: Entity, data: GameData): SkillDef | null {
  const buf = entity.combat.inputBuffer;
  if (buf.length === 0) return null;

  const curSkillId = entity.combat.state === 'skill' ? entity.combat.skillId : null;
  const curSkillTime = entity.combat.skillTime;
  const curSkill = curSkillId ? data.skillById.get(curSkillId) ?? null : null;

  let best: { skill: SkillDef; score: number; bufIdx: number } | null = null;

  for (let bi = buf.length - 1; bi >= 0; bi--) {
    const entry = buf[bi];
    for (const skill of data.skills) {
      if (skill.stance !== 'any' && skill.stance !== entity.combat.stance) continue;

      const primary = matchesInputSpec(skill.input, entry.key, entry.held);
      const alt = skill.altInput ? matchesInputSpec(skill.altInput, entry.key, entry.held) : { matched: false, specificity: 0 };
      const specificity = Math.max(primary.specificity, alt.specificity);
      if (specificity === 0) continue;

      const cd = entity.combat.cooldowns.get(skill.id) ?? 0;
      if (cd > 0) continue;
      if (entity.stats.sp < skill.cost.sp || entity.stats.stamina < skill.cost.stamina) continue;

      let chainMatched = false;
      if (curSkillId) {
        for (const ch of skill.chainFrom) {
          if (matchesWildcard(ch.skill, curSkillId) && curSkillTime >= ch.window[0] && curSkillTime <= ch.window[1]) {
            chainMatched = true;
            break;
          }
        }
        const inCancel = curSkill ? curSkillTime >= curSkill.cancelWindow[0] && curSkillTime <= curSkill.cancelWindow[1] : false;
        if (!chainMatched && !inCancel) continue;
        // Don't restart the exact same non-chaining skill mid-swing
        if (skill.id === curSkillId && !chainMatched) continue;
      } else {
        // Skills that require a chainFrom (like Slash II / III) shouldn't fire from idle
        if (skill.chainFrom.length > 0 && skill.input.hold.length === 0 && skill.cooldown === 0) {
          continue;
        }
      }

      const score = (chainMatched ? 100 : 0) + specificity;
      if (!best || score > best.score) {
        best = { skill, score, bufIdx: bi };
      }
    }
  }

  if (best) {
    buf.splice(best.bufIdx, 1);
    return best.skill;
  }
  return null;
}

export function startSkill(
  entity: Entity,
  skill: SkillDef,
  cameraYaw: number,
  events: EventQueue,
  lockedTargetPos?: { x: number; z: number } | null,
  aimYaw?: number | null,
  moveDir?: { x: number; z: number } | null,
): void {
  entity.combat.state = 'skill';
  entity.combat.skillId = skill.id;
  entity.combat.skillTime = 0;
  entity.combat.firedHitIndices = [];
  entity.combat.lastSkillName = skill.name;
  entity.combat.pose = skill.pose;
  entity.combat.poseTime = 0;
  entity.combat.protection = getActiveProtection(skill, 0);

  entity.stats.sp = Math.max(0, entity.stats.sp - skill.cost.sp);
  entity.stats.stamina = Math.max(0, entity.stats.stamina - skill.cost.stamina);
  if (skill.cooldown > 0) {
    entity.combat.cooldowns.set(skill.id, skill.cooldown);
  }

  // Face locked target if Tab-locked, else face 360-deg mouse aimYaw, else WASD move dir, else keep current facing!
  if (lockedTargetPos) {
    const dx = lockedTargetPos.x - entity.pos.x;
    const dz = lockedTargetPos.z - entity.pos.z;
    if (dx * dx + dz * dz > 0.001) {
      entity.facing = Math.atan2(dx, dz);
    }
  } else if (aimYaw != null) {
    entity.facing = aimYaw;
  } else if (moveDir && moveDir.x * moveDir.x + moveDir.z * moveDir.z > 0.01) {
    entity.facing = Math.atan2(moveDir.x, moveDir.z);
  } else if (Math.abs(cameraYaw) > 0.001) {
    entity.facing = cameraYaw + Math.PI;
  }

  events.push({
    type: 'skill_start',
    entityId: entity.id,
    skillId: skill.id,
    skillName: skill.name,
  });
}

export function tickPlayerSkills(
  player: Entity,
  intent: PlayerIntent,
  data: GameData,
  hash: SpatialHash,
  rng: Rng,
  events: EventQueue,
  combo: ComboTracker,
  dummyDps: DummyDpsTracker,
  simTime: number,
  dt: number,
  lockedTargetPos?: { x: number; z: number } | null,
): void {
  // Cooldowns tick even during hitstop? Better: tick normally
  for (const [id, cd] of player.combat.cooldowns) {
    const next = cd - dt;
    if (next <= 0) player.combat.cooldowns.delete(id);
    else player.combat.cooldowns.set(id, next);
  }

  if (player.freezeTicks > 0 || player.combat.state === 'dead') return;

  // Stance swap (C) — allowed in idle/move or during cancelWindow
  if (intent.swapStance && canCancelCurrentState(player, data.skillById, false)) {
    player.combat.stance = player.combat.stance === 'main' ? 'secondary' : 'main';
    if (player.combat.state === 'skill') {
      player.combat.state = 'idle';
      player.combat.skillId = null;
      player.combat.protection = 'none';
    }
    events.push({ type: 'stance_swap', entityId: player.id, stance: player.combat.stance });
  }

  // Dodge cancel
  if (
    intent.dodge &&
    player.stats.stamina >= data.tuning.dodgeStaminaCost &&
    canCancelCurrentState(player, data.skillById, true)
  ) {
    player.combat.state = 'dodge';
    player.combat.skillId = null;
    player.combat.stateTimer = data.tuning.dodgeDurationSec;
    player.combat.protection = 'iframe';
    player.combat.pose = 'dodge';
    player.combat.poseTime = 0;
    player.combat.dodgeDir = { x: intent.dodgeDirX, y: 0, z: intent.dodgeDirZ };
    player.stats.stamina -= data.tuning.dodgeStaminaCost;
    if (Math.hypot(intent.dodgeDirX, intent.dodgeDirZ) > 0.01) {
      player.facing = Math.atan2(intent.dodgeDirX, intent.dodgeDirZ);
    }
    events.push({ type: 'dodge', entityId: player.id });
    return;
  }

  // Try resolving buffered skill
  if (
    player.combat.state === 'idle' ||
    player.combat.state === 'move' ||
    player.combat.state === 'sprint' ||
    player.combat.state === 'skill'
  ) {
    const nextSkill = tryResolveSkill(player, data);
    if (nextSkill) {
      startSkill(
        player,
        nextSkill,
        intent.cameraYaw,
        events,
        lockedTargetPos,
        intent.aimYaw,
        { x: intent.moveX, z: intent.moveZ },
      );
    }
  }

  // Advance active skill
  if (player.combat.state === 'skill' && player.combat.skillId) {
    const skill = data.skillById.get(player.combat.skillId);
    if (!skill) {
      player.combat.state = 'idle';
      player.combat.skillId = null;
      return;
    }

    player.combat.skillTime += dt;
    player.combat.poseTime = player.combat.skillTime;
    const t = player.combat.skillTime;
    player.combat.protection = getActiveProtection(skill, t);

    // Root motion
    if (skill.rootMotion && t >= skill.rootMotion.from && t <= skill.rootMotion.to) {
      const span = Math.max(0.01, skill.rootMotion.to - skill.rootMotion.from);
      const speed = skill.rootMotion.forward / span;
      player.vel.x = Math.sin(player.facing) * speed;
      player.vel.z = Math.cos(player.facing) * speed;
    }

    // Fire hitboxes
    for (let i = 0; i < skill.hits.length; i++) {
      const hit = skill.hits[i];
      if (t >= hit.at && !player.combat.firedHitIndices.includes(i)) {
        player.combat.firedHitIndices.push(i);
        events.push({
          type: 'hitbox_flash',
          pos: { ...player.pos },
          facing: player.facing,
          shape: hit.shape,
          color: skill.color,
          duration: 0.22,
          isEnemy: false,
        });

        const qRadius = getShapeQueryRadius(hit.shape) + 2;
        const candidates = hash.queryRadius(player.pos.x, player.pos.z, qRadius);
        const targets = findHitTargets(player, hit.shape, candidates, hit.maxTargets);
        for (const target of targets) {
          applyHitToTarget(
            player,
            target,
            {
              damagePct: hit.damagePct,
              hitCount: hit.hitCount,
              cc: hit.cc,
              hitstop: hit.hitstop,
              knockback: hit.knockback,
              skillName: skill.name,
            },
            data.tuning,
            rng,
            events,
            combo,
            dummyDps,
            simTime,
          );
          // Aggro target + alert pack on hit
          if (target.ai && target.ai.behavior === 'idle') {
            target.ai.behavior = 'chase';
            target.ai.targetId = player.id;
          }
        }
      }
    }

    if (t >= skill.duration) {
      player.combat.state = 'idle';
      player.combat.skillId = null;
      player.combat.protection = 'none';
      player.combat.pose = 'idle';
    }
  }
}
