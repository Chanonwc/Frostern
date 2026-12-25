import { clamp, getTerrainHeight, lerpAngle } from '../../core/math';
import type { Tuning } from '../../data/schemas';
import type { Entity, PlayerIntent } from '../types';

const GRAVITY = -24;
const JUMP_SPEED = 9.2;
const WORLD_BOUND = 110;

export function tickEntityStatesAndMovement(
  entities: Entity[],
  player: Entity,
  intent: PlayerIntent,
  tuning: Tuning,
  dt: number,
): void {
  for (const e of entities) {
    e.prevPos.x = e.pos.x;
    e.prevPos.y = e.pos.y;
    e.prevPos.z = e.pos.z;
    e.prevFacing = e.facing;

    if (e.combat.flashTicks > 0) e.combat.flashTicks--;
    if (e.freezeTicks > 0) {
      e.freezeTicks--;
      continue;
    }
    if (e.combat.state === 'dead') continue;

    // Resource regen for player
    if (e.kind === 'player') {
      const sprinting = e.combat.state === 'sprint';
      if (!sprinting && e.combat.state !== 'dodge') {
        e.stats.stamina = Math.min(e.stats.maxStamina, e.stats.stamina + tuning.staminaRegenPerSec * dt);
      }
      e.stats.sp = Math.min(e.stats.maxSp, e.stats.sp + tuning.spRegenPerSec * dt);
    }

    // Timed states (dodge, CC, getup)
    const st = e.combat.state;
    if (st === 'dodge') {
      e.combat.stateTimer -= dt;
      const elapsed = tuning.dodgeDurationSec - e.combat.stateTimer;
      e.combat.protection = elapsed <= tuning.dodgeIframeEndSec ? 'iframe' : 'none';
      const speed = tuning.dodgeDistance / tuning.dodgeDurationSec;
      e.vel.x = e.combat.dodgeDir.x * speed;
      e.vel.z = e.combat.dodgeDir.z * speed;
      if (e.combat.stateTimer <= 0) {
        e.combat.state = 'idle';
        e.combat.protection = 'none';
        e.combat.pose = 'idle';
      }
    } else if (st === 'hitstun' || st === 'knockback' || st === 'stun' || st === 'float') {
      e.combat.stateTimer -= dt;
      e.combat.pose = st;
      e.vel.x *= 0.86;
      e.vel.z *= 0.86;
      if (e.combat.stateTimer <= 0 && e.grounded) {
        e.combat.state = 'idle';
        e.combat.pose = 'idle';
      }
    } else if (st === 'knockdown') {
      e.combat.stateTimer -= dt;
      e.combat.pose = 'knockdown';
      e.vel.x *= 0.82;
      e.vel.z *= 0.82;
      if (e.combat.stateTimer <= 0) {
        e.combat.state = 'getup';
        e.combat.stateTimer = tuning.getupDurationSec;
        e.combat.protection = 'iframe';
        e.combat.pose = 'idle';
      }
    } else if (st === 'getup') {
      e.combat.stateTimer -= dt;
      if (e.combat.stateTimer <= 0) {
        e.combat.state = 'idle';
        e.combat.protection = 'none';
      }
    } else if (e.id === player.id && (st === 'idle' || st === 'move' || st === 'sprint' || st === 'jump')) {
      const hasMove = Math.hypot(intent.moveX, intent.moveZ) > 0.01;
      if (hasMove) {
        const canSprint = intent.sprint && e.stats.stamina > 1 && e.grounded;
        const speed = e.stats.moveSpeed * (canSprint ? tuning.sprintSpeedMultiplier : 1);
        if (canSprint) {
          e.stats.stamina = Math.max(0, e.stats.stamina - tuning.sprintStaminaPerSec * dt);
          e.combat.state = 'sprint';
          e.combat.pose = 'sprint';
        } else {
          e.combat.state = e.grounded ? 'move' : 'jump';
          e.combat.pose = e.grounded ? 'move' : 'jump';
        }
        e.vel.x = intent.moveX * speed;
        e.vel.z = intent.moveZ * speed;
        const targetFacing = Math.atan2(intent.moveX, intent.moveZ);
        e.facing = lerpAngle(e.facing, targetFacing, Math.min(1, dt * 16));
      } else {
        e.vel.x *= 0.72;
        e.vel.z *= 0.72;
        if (e.grounded) {
          e.combat.state = 'idle';
          e.combat.pose = 'idle';
        }
      }

      if (intent.jump && e.grounded) {
        e.vel.y = JUMP_SPEED;
        e.grounded = false;
        e.combat.state = 'jump';
        e.combat.pose = 'jump';
      }
    } else if (st === 'skill') {
      // Friction when not in root motion
      e.vel.x *= 0.8;
      e.vel.z *= 0.8;
    }

    // Gravity & integration
    if (!e.grounded || e.vel.y > 0) {
      e.vel.y += GRAVITY * dt;
    }

    e.pos.x = clamp(e.pos.x + e.vel.x * dt, -WORLD_BOUND, WORLD_BOUND);
    e.pos.z = clamp(e.pos.z + e.vel.z * dt, -WORLD_BOUND, WORLD_BOUND);
    e.pos.y += e.vel.y * dt;

    const groundY = getTerrainHeight(e.pos.x, e.pos.z);
    if (e.grounded && e.vel.y <= 0) {
      // Snap firmly to terrain slope when walking downhill so character never floats!
      e.pos.y = groundY;
      e.vel.y = 0;
    } else if (e.pos.y <= groundY) {
      e.pos.y = groundY;
      e.vel.y = 0;
      e.grounded = true;
    }

    // Damping for mobs when idle
    if (e.kind === 'monster' && e.ai?.behavior === 'idle') {
      e.vel.x *= 0.8;
      e.vel.z *= 0.8;
    }
  }
}
