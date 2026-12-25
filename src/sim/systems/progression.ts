import type { EventQueue } from '../../core/events';
import type { Rng } from '../../core/rng';
import type { GameData } from '../../data';
import type { MonsterDef } from '../../data/schemas';
import type { Entity } from '../types';
import { addItem, recalcPlayerStats, type InventoryState } from './inventory';

export interface ProgressionState {
  xp: number;
  xpToNext: number;
  skillPoints: number;
}

export function xpRequiredForLevel(level: number): number {
  return Math.round(280 * Math.pow(Math.max(1, level), 1.85));
}

export function createProgressionState(startLevel = 1): ProgressionState {
  return {
    xp: 0,
    xpToNext: xpRequiredForLevel(startLevel),
    skillPoints: 0,
  };
}

export function grantXp(
  player: Entity,
  prog: ProgressionState,
  inv: InventoryState,
  amount: number,
  data: GameData,
  events: EventQueue,
): number {
  if (amount <= 0 || player.level >= 60) return 0;
  prog.xp += amount;
  let levelsGained = 0;

  while (player.level < 60 && prog.xp >= prog.xpToNext) {
    prog.xp -= prog.xpToNext;
    player.level += 1;
    prog.skillPoints += 3;
    prog.xpToNext = xpRequiredForLevel(player.level);
    levelsGained += 1;

    recalcPlayerStats(player, inv, data);
    player.stats.hp = player.stats.maxHp;
    player.stats.sp = player.stats.maxSp;

    events.push({ type: 'level_up', level: player.level });
  }

  return levelsGained;
}

/**
 * Auto-loot: rolls silver + drop table entries and adds them directly to inventory.
 */
export function rollAutoLoot(
  mobDef: MonsterDef,
  data: GameData,
  rng: Rng,
  inv: InventoryState,
  events: EventQueue,
): { silver: number; items: { itemId: string; qty: number }[] } {
  const result: { silver: number; items: { itemId: string; qty: number }[] } = {
    silver: 0,
    items: [],
  };
  if (!mobDef.dropTable) return result;
  const table = data.dropTables[mobDef.dropTable];
  if (!table) return result;

  const silver = rng.int(table.silverMin, table.silverMax);
  if (silver > 0) {
    inv.silver += silver;
    result.silver = silver;
    events.push({ type: 'loot', text: `+${silver.toLocaleString()} Silver`, rarity: 'silver' });
  }

  for (const entry of table.entries) {
    if (rng.next() <= entry.chance) {
      const qty = rng.int(entry.min, entry.max);
      const added = addItem(inv, entry.itemId, qty, data);
      const def = data.itemById.get(entry.itemId);
      if (added && def) {
        result.items.push({ itemId: entry.itemId, qty });
        events.push({
          type: 'loot',
          text: `+${qty} ${def.name}`,
          rarity: def.rarity,
        });
      }
    }
  }

  return result;
}
