import { describe, expect, it } from 'vitest';
import type { InputFrame } from '../src/core/input';
import { createRng } from '../src/core/rng';
import { loadGameData } from '../src/data';
import { computeHitDamage } from '../src/sim/formulas';
import { SimWorld } from '../src/sim/world';

const DT = 1 / 60;

function makeInput(pressed: string[] = [], held: string[] = [], cameraYaw = 0): InputFrame {
  return {
    pressed: new Set(pressed),
    held: new Set([...held, ...pressed]),
    cameraYaw,
    mouseDeltaX: 0,
    mouseDeltaY: 0,
    pointerLocked: true,
  };
}

function runTicks(world: SimWorld, count: number, held: string[] = [], cameraYaw = 0): void {
  for (let i = 0; i < count; i++) {
    world.tick(makeInput([], held, cameraYaw), DT);
    world.events.drain();
  }
}

describe('Data validation', () => {
  it('loads and validates all game data files cleanly', () => {
    const data = loadGameData();
    expect(data.skills.length).toBeGreaterThanOrEqual(10);
    expect(data.monsters.length).toBeGreaterThanOrEqual(3);
    expect(data.tuning.tickRate).toBe(60);
  });
});

describe('BDO Combat scenarios', () => {
  it('chains LMB x3 from Slash I -> Slash II -> Heavy Cleave', () => {
    const world = new SimWorld(42, false);
    world.spawnMonster('training_dummy', 0, -2.5);

    world.tick(makeInput(['LMB']), DT);
    expect(world.player.combat.skillId).toBe('warrior_slash_1');

    runTicks(world, 14); // 0.23s -> inside cancel/chain window
    world.tick(makeInput(['LMB']), DT);
    expect(world.player.combat.skillId).toBe('warrior_slash_2');

    runTicks(world, 16);
    world.tick(makeInput(['LMB']), DT);
    expect(world.player.combat.skillId).toBe('warrior_slash_3');
  });

  it('cancels Slash I into Shift+RMB Charging Slash with Super Armor and inflicts Knockdown', () => {
    const world = new SimWorld(7, false);
    const mob = world.spawnMonster('test_mob_lv5', 0, -4.5);

    world.tick(makeInput(['LMB']), DT);
    expect(world.player.combat.skillId).toBe('warrior_slash_1');

    runTicks(world, 15); // 0.25s -> inside cancelWindow
    world.tick(makeInput(['RMB'], ['Shift']), DT);
    expect(world.player.combat.skillId).toBe('warrior_charging_slash');
    expect(world.player.combat.protection).toBe('superArmor');

    runTicks(world, 25);
    expect(mob.combat.state).toBe('knockdown');
    expect(world.combo.hits).toBeGreaterThanOrEqual(3);
  });

  it('grants i-frame on Shift+A dodge and negates incoming damage', () => {
    const world = new SimWorld(11, false);
    const mob = world.spawnMonster('test_mob_lv5', 0, -2);

    world.tick(makeInput(['KeyA'], ['Shift']), DT);
    expect(world.player.combat.state).toBe('dodge');
    expect(world.player.combat.protection).toBe('iframe');

    const dmg = computeHitDamage(mob, world.player, 150, world.data.tuning, createRng(1));
    expect(dmg.hit).toBe(false);
    expect(dmg.damage).toBe(0);
  });

  it('swaps stance with C during cancel window and uses Greatsword skills', () => {
    const world = new SimWorld(99, false);
    world.spawnMonster('training_dummy', 0, -3);

    world.tick(makeInput(['LMB']), DT);
    runTicks(world, 14);
    world.tick(makeInput(['KeyC']), DT);
    expect(world.player.combat.stance).toBe('secondary');

    world.tick(makeInput(['LMB'], ['Shift']), DT);
    expect(world.player.combat.skillId).toBe('gs_grave_digging');
    expect(world.player.combat.protection).toBe('superArmor');
  });

  it('applies back attack and down attack damage bonuses', () => {
    const world = new SimWorld(5, false);
    const mob = world.spawnMonster('test_mob_lv5', 0, -3);
    world.player.stats.critRate = 0;

    // Front standing
    mob.facing = 0; // faces +Z (towards player at 0,0)
    const front = computeHitDamage(world.player, mob, 100, world.data.tuning, createRng(10));
    expect(front.tags).not.toContain('back');
    expect(front.tags).not.toContain('down');

    // Back + Knockdown
    mob.facing = Math.PI; // faces -Z (away from player)
    mob.combat.state = 'knockdown';
    const backDown = computeHitDamage(world.player, mob, 100, world.data.tuning, createRng(10));
    expect(backDown.tags).toContain('back');
    expect(backDown.tags).toContain('down');
    expect(backDown.damage).toBeGreaterThan(front.damage * 1.5);
  });

  it('clears a pack of 15 mobs with AoE Spinning Slash and tracks combo counter', () => {
    const world = new SimWorld(123, false);
    for (let i = 0; i < 15; i++) {
      const a = (i / 15) * Math.PI * 2;
      world.spawnMonster('test_mob_lv5', Math.cos(a) * 3.0, Math.sin(a) * 3.0);
    }

    world.tick(makeInput(['LMB'], ['Shift']), DT);
    expect(world.player.combat.skillId).toBe('warrior_spinning_slash');

    runTicks(world, 45);
    expect(world.combo.hits).toBeGreaterThanOrEqual(40);
    expect(world.combo.totalDamage).toBeGreaterThan(5000);
  });

  it('locks onto nearest monster with Tab, cycles targets, and auto-faces locked target on attack', () => {
    const world = new SimWorld(77, false);
    const m1 = world.spawnMonster('test_mob_lv5', 4, 0); // +X (right of player)
    const m2 = world.spawnMonster('test_mob_lv5', 0, 8); // +Z (behind player)

    // Press Tab -> locks nearest (m1)
    world.tick(makeInput(['Tab']), DT);
    expect(world.lockedTargetId).toBe(m1.id);

    // Attack with cameraYaw = 0 (facing -Z), should auto-turn toward m1 (+X -> facing ~ +PI/2)
    world.tick(makeInput(['LMB']), DT);
    expect(Math.abs(world.player.facing - Math.PI / 2)).toBeLessThan(0.15);

    // Press Tab again -> cycles to m2
    world.tick(makeInput(['Tab']), DT);
    expect(world.lockedTargetId).toBe(m2.id);
  });

  it('keeps player grounded on terrain slopes without floating when walking downhill', () => {
    const world = new SimWorld(88, false);
    // Walk across undulating terrain for 120 ticks
    for (let i = 0; i < 120; i++) {
      world.tick(makeInput([], ['KeyW']), DT);
      expect(world.player.grounded).toBe(true);
      // Player Y must stay firmly on terrain (no floating gap!)
      expect(Math.abs(world.player.pos.y - world.player.prevPos.y)).toBeLessThan(0.2);
    }
  });
});
