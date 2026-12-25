import type { GameData } from '../../data';
import type { GearSlot, GearStats, ItemDef } from '../../data/schemas';
import type { Entity } from '../types';

export interface InventoryItem {
  uid: number;
  itemId: string;
  qty: number;
  enhanceLevel: number;
  durability: number;
}

export interface InventoryState {
  silver: number;
  maxSlots: number;
  maxWeight: number;
  failstack: number;
  nextUid: number;
  items: InventoryItem[];
  equipped: Partial<Record<GearSlot, InventoryItem>>;
}

export const GEAR_SLOTS: GearSlot[] = ['weapon', 'offhand', 'armor', 'helm', 'ring'];

export function formatEnhancePrefix(level: number): string {
  if (level <= 0) return '';
  if (level <= 15) return `+${level} `;
  const roman = ['PRI', 'DUO', 'TRI', 'TET', 'PEN'][level - 16] ?? `+${level}`;
  return `${roman} `;
}

export function createStarterInventory(data: GameData): InventoryState {
  const inv: InventoryState = {
    silver: 15000,
    maxSlots: 32,
    maxWeight: 180,
    failstack: 0,
    nextUid: 1,
    items: [],
    equipped: {},
  };

  // Equip starter gear
  const starterGear: [GearSlot, string][] = [
    ['weapon', 'sword_iron_t1'],
    ['offhand', 'shield_iron_t1'],
    ['armor', 'armor_leather_t1'],
    ['helm', 'helm_iron_t1'],
  ];
  for (const [slot, itemId] of starterGear) {
    if (data.itemById.has(itemId)) {
      inv.equipped[slot] = {
        uid: inv.nextUid++,
        itemId,
        qty: 1,
        enhanceLevel: 0,
        durability: data.enhancement.maxDurability,
      };
    }
  }

  // Starter consumables & black stones so player can test right away
  addItem(inv, 'hp_potion_medium', 10, data);
  addItem(inv, 'black_stone_weapon', 5, data);
  addItem(inv, 'black_stone_armor', 5, data);

  return inv;
}

export function getTotalWeight(inv: InventoryState, data: GameData): number {
  let w = 0;
  for (const it of inv.items) {
    const def = data.itemById.get(it.itemId);
    if (def) w += def.weight * it.qty;
  }
  for (const slot of GEAR_SLOTS) {
    const eq = inv.equipped[slot];
    if (eq) {
      const def = data.itemById.get(eq.itemId);
      if (def) w += def.weight;
    }
  }
  return Number(w.toFixed(1));
}

export function addItem(inv: InventoryState, itemId: string, qty: number, data: GameData): InventoryItem | null {
  const def = data.itemById.get(itemId);
  if (!def || qty <= 0) return null;

  if (def.stackable) {
    const existing = inv.items.find((i) => i.itemId === itemId);
    if (existing) {
      existing.qty += qty;
      return existing;
    }
  }

  if (inv.items.length >= inv.maxSlots) return null;
  const created: InventoryItem = {
    uid: inv.nextUid++,
    itemId,
    qty: def.stackable ? qty : 1,
    enhanceLevel: 0,
    durability: data.enhancement.maxDurability,
  };
  inv.items.push(created);
  return created;
}

export function countItem(inv: InventoryState, itemId: string): number {
  let total = 0;
  for (const it of inv.items) {
    if (it.itemId === itemId) total += it.qty;
  }
  return total;
}

export function removeItemById(inv: InventoryState, itemId: string, qty: number): boolean {
  if (countItem(inv, itemId) < qty) return false;
  let remaining = qty;
  for (let i = inv.items.length - 1; i >= 0 && remaining > 0; i--) {
    const it = inv.items[i];
    if (it.itemId !== itemId) continue;
    const take = Math.min(it.qty, remaining);
    it.qty -= take;
    remaining -= take;
    if (it.qty <= 0) inv.items.splice(i, 1);
  }
  return true;
}

export function findGearByUid(inv: InventoryState, uid: number): { item: InventoryItem; equippedSlot: GearSlot | null } | null {
  for (const slot of GEAR_SLOTS) {
    const eq = inv.equipped[slot];
    if (eq && eq.uid === uid) return { item: eq, equippedSlot: slot };
  }
  const bag = inv.items.find((i) => i.uid === uid);
  if (bag) return { item: bag, equippedSlot: null };
  return null;
}

export function equipItem(inv: InventoryState, uid: number, data: GameData): boolean {
  const idx = inv.items.findIndex((i) => i.uid === uid);
  if (idx === -1) return false;
  const item = inv.items[idx];
  const def = data.itemById.get(item.itemId);
  if (!def || def.category !== 'gear' || !def.slot) return false;

  const prev = inv.equipped[def.slot];
  inv.items.splice(idx, 1);
  inv.equipped[def.slot] = item;
  if (prev) {
    inv.items.push(prev);
  }
  return true;
}

export function unequipItem(inv: InventoryState, slot: GearSlot): boolean {
  const prev = inv.equipped[slot];
  if (!prev || inv.items.length >= inv.maxSlots) return false;
  delete inv.equipped[slot];
  inv.items.push(prev);
  return true;
}

export function useHpPotion(player: Entity, inv: InventoryState, data: GameData): number {
  if (player.combat.state === 'dead') return 0;
  if (player.stats.hp >= player.stats.maxHp) return 0;
  const pot = inv.items.find((i) => {
    const def = data.itemById.get(i.itemId);
    return def?.category === 'consumable' && (def.healAmount ?? 0) > 0;
  });
  if (!pot) return 0;
  const def = data.itemById.get(pot.itemId)!;
  const heal = def.healAmount ?? 900;
  pot.qty -= 1;
  if (pot.qty <= 0) {
    inv.items = inv.items.filter((i) => i.uid !== pot.uid);
  }
  player.stats.hp = Math.min(player.stats.maxHp, player.stats.hp + heal);
  return heal;
}

export function sellAllTrash(inv: InventoryState, data: GameData): { soldCount: number; silverEarned: number } {
  let soldCount = 0;
  let silverEarned = 0;
  for (let i = inv.items.length - 1; i >= 0; i--) {
    const it = inv.items[i];
    const def = data.itemById.get(it.itemId);
    if (def?.category === 'trash') {
      soldCount += it.qty;
      silverEarned += def.sellPrice * it.qty;
      inv.items.splice(i, 1);
    }
  }
  inv.silver += silverEarned;
  return { soldCount, silverEarned };
}

export function sellSingleItem(inv: InventoryState, uid: number, data: GameData): number {
  const idx = inv.items.findIndex((i) => i.uid === uid);
  if (idx === -1) return 0;
  const it = inv.items[idx];
  const def = data.itemById.get(it.itemId);
  if (!def) return 0;
  const earned = def.sellPrice * it.qty;
  inv.silver += earned;
  inv.items.splice(idx, 1);
  return earned;
}

export function buyItem(inv: InventoryState, itemId: string, qty: number, data: GameData): boolean {
  const def = data.itemById.get(itemId);
  if (!def || def.buyPrice <= 0 || qty <= 0) return false;
  const cost = def.buyPrice * qty;
  if (inv.silver < cost) return false;
  if (!def.stackable && inv.items.length + qty > inv.maxSlots) return false;
  if (def.stackable && !inv.items.some((i) => i.itemId === itemId) && inv.items.length >= inv.maxSlots) {
    return false;
  }
  inv.silver -= cost;
  if (def.stackable) {
    addItem(inv, itemId, qty, data);
  } else {
    for (let i = 0; i < qty; i++) addItem(inv, itemId, 1, data);
  }
  return true;
}

export function getItemEffectiveStats(def: ItemDef, enhanceLevel: number): GearStats {
  const base = def.baseStats ?? { ap: 0, dp: 0, accuracy: 0, evasion: 0 };
  const per = def.perEnhance ?? { ap: 0, dp: 0, accuracy: 0, evasion: 0 };
  return {
    ap: base.ap + per.ap * enhanceLevel,
    dp: base.dp + per.dp * enhanceLevel,
    accuracy: base.accuracy + per.accuracy * enhanceLevel,
    evasion: base.evasion + per.evasion * enhanceLevel,
  };
}

export function computeGearStats(inv: InventoryState, data: GameData): GearStats {
  const total: GearStats = { ap: 0, dp: 0, accuracy: 0, evasion: 0 };
  for (const slot of GEAR_SLOTS) {
    const eq = inv.equipped[slot];
    if (!eq) continue;
    const def = data.itemById.get(eq.itemId);
    if (!def) continue;
    const s = getItemEffectiveStats(def, eq.enhanceLevel);
    total.ap += s.ap;
    total.dp += s.dp;
    total.accuracy += s.accuracy;
    total.evasion += s.evasion;
  }
  return total;
}

export interface StatBuffBonus {
  ap: number;
  dp: number;
  critRate: number;
  moveSpeedPct: number;
}

export function recalcPlayerStats(
  player: Entity,
  inv: InventoryState,
  data: GameData,
  buffs: readonly StatBuffBonus[] = [],
): void {
  const gear = computeGearStats(inv, data);
  const lv = player.level;
  const newMaxHp = 1400 + (lv - 1) * 140;
  const newMaxSp = 140 + (lv - 1) * 12;

  player.stats.maxHp = newMaxHp;
  player.stats.hp = Math.min(player.stats.hp, newMaxHp);
  player.stats.maxSp = newMaxSp;
  player.stats.sp = Math.min(player.stats.sp, newMaxSp);

  let buffAp = 0;
  let buffDp = 0;
  let buffCrit = 0;
  let buffMovePct = 0;
  for (const b of buffs) {
    buffAp += b.ap;
    buffDp += b.dp;
    buffCrit += b.critRate;
    buffMovePct += b.moveSpeedPct;
  }

  // Base character stats + gear + food buffs (BDO-style: AP/DP primarily from gear)
  player.stats.ap = 65 + gear.ap + buffAp;
  player.stats.dp = 10 + gear.dp + buffDp;
  player.stats.accuracy = 50 + gear.accuracy;
  player.stats.evasion = 10 + gear.evasion;
  player.stats.critRate = 0.32 + buffCrit;
  player.stats.moveSpeed = Number((6.4 * (1 + buffMovePct)).toFixed(2));
}
