import type { EventQueue } from '../../core/events';
import { distXZ, getTerrainHeight } from '../../core/math';
import type { Rng } from '../../core/rng';
import type { GameData } from '../../data';
import { findHitTargets, getShapeQueryRadius } from '../hitDetection';
import type { SpatialHash } from '../spatialHash';
import type { ComboTracker, DummyDpsTracker, Entity } from '../types';
import { applyHitToTarget } from './damage';

const CC_STATES = new Set(['hitstun', 'knockback', 'knockdown', 'stun', 'float', 'getup']);

export function tickMonstersAi(
  entities: Entity[],
  player: Entity,
  data: GameData,
  hash: SpatialHash,
  rng: Rng,
  events: EventQueue,
  combo: ComboTracker,
  dummyDps: DummyDpsTracker,
  simTime: number,
  tickCount: number,
  dt: number,
): void {
  for (const mob of entities) {
    if (mob.kind !== 'monster' || !mob.ai || !mob.monsterDef) continue;
    const ai = mob.ai;
    const def = mob.monsterDef;

    // Handle respawn
    if (mob.combat.state === 'dead') {
      ai.respawnTimer -= dt;
      if (ai.respawnTimer <= 0) {
        mob.stats.hp = mob.stats.maxHp;
        mob.pos.x = ai.spawnPos.x;
        mob.pos.z = ai.spawnPos.z;
        mob.pos.y = getTerrainHeight(mob.pos.x, mob.pos.z);
        mob.prevPos = { ...mob.pos };
        mob.vel = { x: 0, y: 0, z: 0 };
        mob.combat.state = 'idle';
        mob.combat.pose = 'idle';
        ai.behavior = 'idle';
        ai.targetId = null;
      }
      continue;
    }

    if (mob.tier === 'dummy') continue;
    if (mob.freezeTicks > 0) continue;

    // Tick attack cooldowns
    for (let i = 0; i < ai.cooldowns.length; i++) {
      ai.cooldowns[i] = Math.max(0, ai.cooldowns[i] - dt);
    }

    // If under CC, pause AI
    if (CC_STATES.has(mob.combat.state)) {
      if (ai.behavior === 'telegraph' || ai.behavior === 'attack') {
        ai.behavior = 'chase';
        ai.timer = 0;
      }
      continue;
    }

    const distToPlayer = distXZ(mob.pos, player.pos);
    const distToSpawn = distXZ(mob.pos, ai.spawnPos);

    // M8 Performance LOD: sleep beyond 120m; throttle 50-120m to every 10 ticks
    if (distToPlayer > 120) continue;
    if (distToPlayer > 50 && (tickCount + mob.id) % 10 !== 0) continue;

    switch (ai.behavior) {
      case 'idle': {
        mob.combat.pose = 'idle';
        if (player.combat.state !== 'dead' && distToPlayer <= def.aggroRadius) {
          ai.behavior = 'chase';
          ai.targetId = player.id;
          // Pack alert
          if (def.packAlertRadius > 0) {
            const allies = hash.queryRadius(mob.pos.x, mob.pos.z, def.packAlertRadius);
            for (const ally of allies) {
              if (ally.kind === 'monster' && ally.ai && ally.ai.behavior === 'idle' && ally.tier !== 'dummy') {
                ally.ai.behavior = 'chase';
                ally.ai.targetId = player.id;
              }
            }
          }
        }
        break;
      }

      case 'chase': {
        if (player.combat.state === 'dead' || distToSpawn > def.leashRadius) {
          ai.behavior = 'return';
          ai.targetId = null;
          break;
        }

        const dx = player.pos.x - mob.pos.x;
        const dz = player.pos.z - mob.pos.z;
        const dist = Math.hypot(dx, dz) || 1;
        mob.facing = Math.atan2(dx, dz);

        // Check if ready to attack
        const atk = def.attacks[0];
        if (atk && dist <= atk.range + player.radius && (ai.cooldowns[0] ?? 0) <= 0) {
          ai.behavior = 'telegraph';
          ai.attackIndex = 0;
          ai.timer = 0;
          ai.hitFired = false;
          mob.combat.pose = 'telegraph';
          events.push({
            type: 'telegraph',
            entityId: mob.id,
            pos: { ...mob.pos },
            facing: mob.facing,
            shape: atk.shape,
            duration: atk.telegraph,
          });
          break;
        }

        // Move toward player + separation from nearby mobs
        let moveX = dx / dist;
        let moveZ = dz / dist;
        const neighbors = hash.queryRadius(mob.pos.x, mob.pos.z, mob.radius * 3.2);
        for (const n of neighbors) {
          if (n.id === mob.id || n.kind !== 'monster' || n.combat.state === 'dead') continue;
          const sx = mob.pos.x - n.pos.x;
          const sz = mob.pos.z - n.pos.z;
          const sd = Math.hypot(sx, sz);
          const minSep = mob.radius + n.radius + 0.5;
          if (sd > 0.001 && sd < minSep) {
            const push = (minSep - sd) / minSep;
            moveX += (sx / sd) * push * 1.8;
            moveZ += (sz / sd) * push * 1.8;
          }
        }

        const mLen = Math.hypot(moveX, moveZ) || 1;
        if (dist > mob.radius + player.radius + 0.4) {
          mob.vel.x = (moveX / mLen) * mob.stats.moveSpeed;
          mob.vel.z = (moveZ / mLen) * mob.stats.moveSpeed;
          mob.combat.pose = 'move';
        } else {
          mob.vel.x *= 0.7;
          mob.vel.z *= 0.7;
          mob.combat.pose = 'idle';
        }
        break;
      }

      case 'telegraph': {
        const atk = def.attacks[ai.attackIndex];
        if (!atk) {
          ai.behavior = 'chase';
          break;
        }
        mob.vel.x *= 0.75;
        mob.vel.z *= 0.75;
        ai.timer += dt;
        mob.combat.pose = 'telegraph';
        if (ai.timer >= atk.telegraph) {
          ai.behavior = 'attack';
        }
        break;
      }

      case 'attack': {
        const atk = def.attacks[ai.attackIndex];
        if (!atk) {
          ai.behavior = 'chase';
          break;
        }
        ai.timer += dt;
        mob.combat.pose = 'swing_right';
        if (!ai.hitFired && ai.timer >= atk.hitAt) {
          ai.hitFired = true;
          events.push({
            type: 'hitbox_flash',
            pos: { ...mob.pos },
            facing: mob.facing,
            shape: atk.shape,
            color: '#ef4444',
            duration: 0.2,
            isEnemy: true,
          });
          const qRadius = getShapeQueryRadius(atk.shape) + 2;
          const targets = findHitTargets(mob, atk.shape, hash.queryRadius(mob.pos.x, mob.pos.z, qRadius), 4);
          for (const t of targets) {
            applyHitToTarget(
              mob,
              t,
              {
                damagePct: atk.damagePct,
                hitCount: 1,
                cc: atk.cc,
                hitstop: 0.04,
                knockback: atk.knockback,
                skillName: atk.id,
              },
              data.tuning,
              rng,
              events,
              combo,
              dummyDps,
              simTime,
            );
          }
        }
        if (ai.timer >= atk.duration) {
          ai.cooldowns[ai.attackIndex] = atk.cooldown;
          ai.behavior = 'recover';
          ai.timer = 0;
        }
        break;
      }

      case 'recover': {
        ai.timer += dt;
        mob.combat.pose = 'idle';
        if (ai.timer >= 0.35) {
          ai.behavior = 'chase';
        }
        break;
      }

      case 'return': {
        const dx = ai.spawnPos.x - mob.pos.x;
        const dz = ai.spawnPos.z - mob.pos.z;
        const dist = Math.hypot(dx, dz);
        mob.stats.hp = Math.min(mob.stats.maxHp, mob.stats.hp + mob.stats.maxHp * 0.3 * dt);
        if (dist < 1.2) {
          mob.stats.hp = mob.stats.maxHp;
          ai.behavior = 'idle';
          mob.vel.x = 0;
          mob.vel.z = 0;
        } else {
          mob.facing = Math.atan2(dx, dz);
          mob.vel.x = (dx / dist) * mob.stats.moveSpeed * 1.4;
          mob.vel.z = (dz / dist) * mob.stats.moveSpeed * 1.4;
          mob.combat.pose = 'move';
        }
        break;
      }
    }
  }
}
