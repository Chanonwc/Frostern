import { describe, expect, it } from 'vitest';
import type { InputFrame } from '../src/core/input';
import { deserializeIntoWorld, serializeWorld } from '../src/save/save';
import { addItem, countItem, recalcPlayerStats } from '../src/sim/systems/inventory';
import {
  applyOfflineEnergyRegen,
  consumeFood,
  startCrafting,
} from '../src/sim/systems/lifeskills';
import { SimWorld } from '../src/sim/world';

function makeInput(held: string[] = [], pressed: string[] = []): InputFrame {
  return {
    held: new Set(held),
    pressed: new Set(pressed),
    cameraYaw: 0,
    mouseDeltaX: 0,
    mouseDeltaY: 0,
    pointerLocked: true,
  };
}

describe('M6 — Life Skills (Energy, Gathering, Fishing, Processing, Cooking & Food Buffs)', () => {
  it('gathers from a node by holding R, spends energy, grants XP, and respawns node', () => {
    const world = new SimWorld(101, false);
    const herbNode = world.data.life.gatherNodes.find((n) => n.kind === 'herb')!;
    world.player.pos.x = herbNode.x;
    world.player.pos.z = herbNode.z;

    const energyBefore = world.life.energy;
    const dt = 1 / 60;
    const ticks = Math.ceil((herbNode.gatherSec + 0.1) / dt);
    for (let i = 0; i < ticks; i++) {
      world.tick(makeInput(['KeyR'], i === 0 ? ['KeyR'] : []), dt);
    }

    expect(world.life.energy).toBe(energyBefore - herbNode.energyCost);
    expect(countItem(world.inventory, 'herb_frost')).toBeGreaterThanOrEqual(2);
    expect(world.life.skills.gathering.xp).toBeGreaterThan(0);
    expect(world.life.nodes[herbNode.id].available).toBe(false);

    // Advance past respawn time
    const respawnTicks = Math.ceil((herbNode.respawnSec + 0.5) / dt);
    for (let i = 0; i < respawnTicks; i++) {
      world.tick(makeInput(), dt);
    }
    expect(world.life.nodes[herbNode.id].available).toBe(true);
  });

  it('regenerates energy over time including offline regen capped at maxEnergy', () => {
    const world = new SimWorld(102, false);
    world.life.energy = 80;
    const gained = applyOfflineEnergyRegen(world.life, 180 * 5 + 30, world.data.life);
    expect(gained).toBe(5);
    expect(world.life.energy).toBe(85);
    expect(world.life.energyRegenTimer).toBe(30);

    const capped = applyOfflineEnergyRegen(world.life, 180 * 100, world.data.life);
    expect(capped).toBe(15);
    expect(world.life.energy).toBe(world.life.maxEnergy);
  });

  it('completes fishing minigame when Space is pressed inside the target zone', () => {
    const world = new SimWorld(103, false);
    const spot = world.data.life.fishingSpots[0];
    world.player.pos.x = spot.x;
    world.player.pos.z = spot.z;

    const dt = 1 / 60;
    // Cast rod with KeyR
    world.tick(makeInput([], ['KeyR']), dt);
    expect(world.life.fishing.phase).toBe('waiting');

    // Wait until bite triggers minigame
    for (let i = 0; i < 60 * 10 && world.life.fishing.phase === 'waiting'; i++) {
      world.tick(makeInput(), dt);
    }
    expect(world.life.fishing.phase).toBe('minigame');

    // Tick until cursor enters green zone, then press Space
    let reeled = false;
    for (let i = 0; i < 60 * 3 && world.life.fishing.phase === 'minigame'; i++) {
      const f = world.life.fishing;
      if (f.cursor >= f.zoneStart + 0.02 && f.cursor <= f.zoneEnd - 0.02) {
        world.tick(makeInput([], ['Space']), dt);
        reeled = true;
        break;
      }
      world.tick(makeInput(), dt);
    }
    expect(reeled).toBe(true);
    expect(world.life.fishing.phase).toBe('result');
    expect(['good', 'perfect']).toContain(world.life.fishing.lastOutcome);
    const fishTotal = countItem(world.inventory, 'fish_cod') + countItem(world.inventory, 'fish_salmon');
    expect(fishTotal).toBe(1);
    expect(world.life.skills.fishing.xp).toBeGreaterThan(0);
  });

  it('runs full loop: Process -> Cook at station -> Eat food -> AP buff applies & expires', () => {
    const world = new SimWorld(104, false);
    addItem(world.inventory, 'herb_frost', 3, world.data);
    addItem(world.inventory, 'fish_cod', 2, world.data);

    // 1. Process herb_frost -> powder_herb (anywhere)
    const procStart = startCrafting(world.life, world.inventory, 'proc_herb_powder', 1, world.player.pos, world.data);
    expect(procStart.ok).toBe(true);

    const dt = 1 / 60;
    for (let i = 0; i < 60 * 2; i++) world.tick(makeInput(), dt);
    expect(countItem(world.inventory, 'powder_herb')).toBe(1);
    expect(world.life.skills.processing.xp).toBeGreaterThan(0);

    // 2. Cooking far from station should fail
    world.player.pos.x = 0;
    world.player.pos.z = 0;
    const cookFar = startCrafting(world.life, world.inventory, 'cook_grilled_cod', 1, world.player.pos, world.data);
    expect(cookFar.ok).toBe(false);

    // 3. Move to cooking station and cook Grilled Cod
    const station = world.data.life.cookingStations[0];
    world.player.pos.x = station.x;
    world.player.pos.z = station.z;
    const cookNear = startCrafting(world.life, world.inventory, 'cook_grilled_cod', 1, world.player.pos, world.data);
    expect(cookNear.ok).toBe(true);
    for (let i = 0; i < 60 * 4; i++) world.tick(makeInput(), dt);
    expect(countItem(world.inventory, 'food_grilled_cod')).toBe(1);
    expect(world.life.skills.cooking.xp).toBeGreaterThan(0);

    // 4. Eat Grilled Cod -> AP +8
    const apBefore = world.player.stats.ap;
    const ate = consumeFood(world.player, world.inventory, world.life, 'food_grilled_cod', world.data, world.events);
    expect(ate.ok).toBe(true);
    recalcPlayerStats(world.player, world.inventory, world.data, world.life.buffs);
    expect(world.player.stats.ap).toBe(apBefore + 8);
    expect(world.life.buffs.length).toBe(1);

    // 5. Buff expires -> AP returns to base
    world.life.buffs[0].remainingSec = 0.05;
    for (let i = 0; i < 10; i++) world.tick(makeInput(), dt);
    expect(world.life.buffs.length).toBe(0);
    expect(world.player.stats.ap).toBe(apBefore);
  });

  it('persists life skills, energy, and active buffs through save/load', () => {
    const w1 = new SimWorld(105, false);
    w1.life.energy = 64;
    w1.life.skills.gathering.level = 12;
    w1.life.skills.gathering.xp = 45;
    addItem(w1.inventory, 'food_grilled_cod', 1, w1.data);
    consumeFood(w1.player, w1.inventory, w1.life, 'food_grilled_cod', w1.data, w1.events);
    recalcPlayerStats(w1.player, w1.inventory, w1.data, w1.life.buffs);
    const buffedAp = w1.player.stats.ap;

    const raw = serializeWorld(w1);
    const w2 = new SimWorld(105, false);
    expect(deserializeIntoWorld(w2, raw)).toBe(true);
    expect(w2.life.energy).toBe(64);
    expect(w2.life.skills.gathering.level).toBe(12);
    expect(w2.life.buffs.length).toBe(1);
    expect(w2.player.stats.ap).toBe(buffedAp);
  });
});
