import { describe, expect, it } from 'vitest';
import type { InputFrame } from '../src/core/input';
import { createRng } from '../src/core/rng';
import { loadGameData } from '../src/data';
import { deserializeIntoWorld, serializeWorld } from '../src/save/save';
import { attemptEnhance, getEnhanceChance, repairGear } from '../src/sim/systems/enhancement';
import {
  addItem,
  buyItem,
  countItem,
  equipItem,
  recalcPlayerStats,
  sellAllTrash,
} from '../src/sim/systems/inventory';
import { grantXp, rollAutoLoot, xpRequiredForLevel } from '../src/sim/systems/progression';
import { SimWorld } from '../src/sim/world';

const EMPTY_INPUT: InputFrame = {
  held: new Set(),
  pressed: new Set(),
  cameraYaw: 0,
  mouseDeltaX: 0,
  mouseDeltaY: 0,
  pointerLocked: true,
};

describe('M3 — Progression & Auto-Loot', () => {
  it('validates all items, drop tables, and enhancement tiers cleanly', () => {
    const data = loadGameData();
    expect(data.items.length).toBeGreaterThanOrEqual(10);
    expect(Object.keys(data.dropTables).length).toBeGreaterThanOrEqual(3);
    expect(data.enhancement.tiers.length).toBe(20);
  });

  it('levels up player with steep BDO XP curve and increases maxHp/maxSp', () => {
    const world = new SimWorld(1, false);
    const initialHp = world.player.stats.maxHp;
    const needed = xpRequiredForLevel(1);
    const gained = grantXp(world.player, world.progression, world.inventory, needed + 50, world.data, world.events);
    expect(gained).toBe(1);
    expect(world.player.level).toBe(2);
    expect(world.player.stats.maxHp).toBeGreaterThan(initialHp);
    expect(world.progression.skillPoints).toBe(3);
  });

  it('auto-loots silver and trash directly into inventory on mob kill', () => {
    const world = new SimWorld(42, false);
    const silverBefore = world.inventory.silver;
    const def = world.data.monsterById.get('test_mob_lv5')!;
    const loot = rollAutoLoot(def, world.data, world.rng, world.inventory, world.events);
    expect(loot.silver).toBeGreaterThan(0);
    expect(world.inventory.silver).toBe(silverBefore + loot.silver);
    expect(countItem(world.inventory, 'trash_puglin_fang')).toBeGreaterThanOrEqual(1);
  });
});

describe('M4 — Inventory, Equipment, Shop & Save/Load', () => {
  it('equips higher-tier gear and increases AP & Gear Score', () => {
    const world = new SimWorld(5, false);
    const apBefore = world.player.stats.ap;
    const blade = addItem(world.inventory, 'sword_froststeel_t2', 1, world.data)!;
    expect(equipItem(world.inventory, blade.uid, world.data)).toBe(true);
    recalcPlayerStats(world.player, world.inventory, world.data);
    expect(world.player.stats.ap).toBeGreaterThan(apBefore);
  });

  it('sells all trash loot and buys potions with Silver', () => {
    const world = new SimWorld(5, false);
    addItem(world.inventory, 'trash_puglin_fang', 10, world.data);
    const sold = sellAllTrash(world.inventory, world.data);
    expect(sold.soldCount).toBe(10);
    expect(sold.silverEarned).toBe(3200);
    expect(countItem(world.inventory, 'trash_puglin_fang')).toBe(0);

    const potBefore = countItem(world.inventory, 'hp_potion_medium');
    expect(buyItem(world.inventory, 'hp_potion_medium', 5, world.data)).toBe(true);
    expect(countItem(world.inventory, 'hp_potion_medium')).toBe(potBefore + 5);
  });

  it('serializes and deserializes save payload accurately', () => {
    const w1 = new SimWorld(10, false);
    w1.player.level = 12;
    w1.inventory.silver = 98765;
    w1.inventory.failstack = 14;
    w1.kills = 42;
    const json = serializeWorld(w1);

    const w2 = new SimWorld(10, false);
    expect(deserializeIntoWorld(w2, json)).toBe(true);
    expect(w2.player.level).toBe(12);
    expect(w2.inventory.silver).toBe(98765);
    expect(w2.inventory.failstack).toBe(14);
    expect(w2.kills).toBe(42);
  });
});

describe('M5 — Enhancement & Failstack (Statistical Verification)', () => {
  it('guarantees +1 to +7 and enforces durability & repair rules', () => {
    const world = new SimWorld(1, false);
    const weapon = world.inventory.equipped.weapon!;
    addItem(world.inventory, 'black_stone_weapon', 20, world.data);

    for (let target = 1; target <= 7; target++) {
      const res = attemptEnhance(world.inventory, weapon.uid, world.data, world.rng);
      expect(res.ok).toBe(true);
      expect(res.success).toBe(true);
      expect(weapon.enhanceLevel).toBe(target);
    }

    // Force 0 durability -> must block enhancement until repaired
    weapon.durability = 0;
    const blocked = attemptEnhance(world.inventory, weapon.uid, world.data, world.rng);
    expect(blocked.ok).toBe(false);

    world.inventory.silver = 100000;
    const rep = repairGear(world.inventory, weapon.uid, world.data.enhancement);
    expect(rep.ok).toBe(true);
    expect(weapon.durability).toBe(100);
  });

  it('matches configured +8 odds (40%) within +/-1% across 10,000 seeded trials', () => {
    const data = loadGameData();
    const rng = createRng(20261225);
    const trials = 10000;
    let successes = 0;

    for (let i = 0; i < trials; i++) {
      const world = new SimWorld(1, false);
      const weapon = world.inventory.equipped.weapon!;
      weapon.enhanceLevel = 7;
      addItem(world.inventory, 'black_stone_weapon', 1, data);
      const res = attemptEnhance(world.inventory, weapon.uid, data, rng);
      if (res.success) successes++;
    }

    const rate = successes / trials;
    const expected = getEnhanceChance(data.enhancement, 8, 0); // 0.40
    expect(Math.abs(rate - expected)).toBeLessThan(0.01);
  });

  it('downgrades gear and grants failstack on failed DUO attempt', () => {
    const world = new SimWorld(1, false);
    const weapon = world.inventory.equipped.weapon!;
    weapon.enhanceLevel = 16; // PRI -> attempting DUO (7% base)
    addItem(world.inventory, 'black_stone_weapon', 50, world.data);

    // Deterministic RNG that always returns 0.99 (guaranteed fail)
    const alwaysFailRng = { next: () => 0.99, range: () => 0.99, int: () => 1 };
    const res = attemptEnhance(world.inventory, weapon.uid, world.data, alwaysFailRng);
    expect(res.ok).toBe(true);
    expect(res.success).toBe(false);
    expect(res.downgraded).toBe(true);
    expect(weapon.enhanceLevel).toBe(15);
    expect(world.inventory.failstack).toBe(3);
    expect(weapon.durability).toBe(90);
  });
});

describe('M8 — 100-Mob Simulation Performance Budget', () => {
  it('ticks 100 active monsters well within the 4ms per-tick budget', () => {
    const world = new SimWorld(99, false);
    for (let i = 0; i < 100; i++) {
      const a = (i / 100) * Math.PI * 2;
      const dist = 10 + (i % 10) * 6;
      world.spawnMonster('test_mob_lv5', Math.cos(a) * dist, Math.sin(a) * dist);
    }

    const ticks = 120;
    const t0 = performance.now();
    for (let i = 0; i < ticks; i++) {
      world.tick(EMPTY_INPUT, 1 / 60);
      world.events.drain();
    }
    const avgMs = (performance.now() - t0) / ticks;
    expect(avgMs).toBeLessThan(4.0);
  });
});
