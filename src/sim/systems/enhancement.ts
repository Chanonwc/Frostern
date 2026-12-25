import type { Rng } from '../../core/rng';
import type { GameData } from '../../data';
import type { EnhancementConfig, EnhancementTier } from '../../data/schemas';
import {
  countItem,
  findGearByUid,
  formatEnhancePrefix,
  removeItemById,
  type InventoryState,
} from './inventory';

export interface EnhanceOutcome {
  ok: boolean;
  reason?: string;
  success: boolean;
  chance: number;
  oldLevel: number;
  newLevel: number;
  failstackAfter: number;
  durabilityAfter: number;
  downgraded: boolean;
  label: string;
}

export function getTierForTarget(config: EnhancementConfig, targetLevel: number): EnhancementTier | null {
  return config.tiers.find((t) => t.targetLevel === targetLevel) ?? null;
}

export function getEnhanceChance(config: EnhancementConfig, targetLevel: number, failstack: number): number {
  const tier = getTierForTarget(config, targetLevel);
  if (!tier) return 0;
  if (tier.baseChance >= 1) return 1;
  return Math.min(config.maxChance, tier.baseChance + failstack * tier.perFailstack);
}

export function getRequiredStoneId(enhanceGroup: 'weapon' | 'armor' | undefined): string {
  return enhanceGroup === 'armor' ? 'black_stone_armor' : 'black_stone_weapon';
}

export function attemptEnhance(
  inv: InventoryState,
  gearUid: number,
  data: GameData,
  rng: Rng,
): EnhanceOutcome {
  const found = findGearByUid(inv, gearUid);
  if (!found) {
    return {
      ok: false,
      reason: 'ไม่พบไอเทมที่เลือก',
      success: false,
      chance: 0,
      oldLevel: 0,
      newLevel: 0,
      failstackAfter: inv.failstack,
      durabilityAfter: 0,
      downgraded: false,
      label: '',
    };
  }

  const { item } = found;
  const def = data.itemById.get(item.itemId);
  if (!def || def.category !== 'gear') {
    return {
      ok: false,
      reason: 'ไอเทมนี้ไม่สามารถตีบวกได้',
      success: false,
      chance: 0,
      oldLevel: item.enhanceLevel,
      newLevel: item.enhanceLevel,
      failstackAfter: inv.failstack,
      durabilityAfter: item.durability,
      downgraded: false,
      label: '',
    };
  }

  const targetLevel = item.enhanceLevel + 1;
  const tier = getTierForTarget(data.enhancement, targetLevel);
  if (!tier) {
    return {
      ok: false,
      reason: 'ตีบวกถึงระดับสูงสุด (PEN) แล้ว',
      success: false,
      chance: 0,
      oldLevel: item.enhanceLevel,
      newLevel: item.enhanceLevel,
      failstackAfter: inv.failstack,
      durabilityAfter: item.durability,
      downgraded: false,
      label: 'PEN (V)',
    };
  }

  if (item.durability <= 0) {
    return {
      ok: false,
      reason: 'Durability หมด! กรุณาซ่อมที่ช่างตีเหล็กก่อน',
      success: false,
      chance: 0,
      oldLevel: item.enhanceLevel,
      newLevel: item.enhanceLevel,
      failstackAfter: inv.failstack,
      durabilityAfter: item.durability,
      downgraded: false,
      label: tier.label,
    };
  }

  const stoneId = getRequiredStoneId(def.enhanceGroup);
  if (countItem(inv, stoneId) < 1) {
    const stoneDef = data.itemById.get(stoneId);
    return {
      ok: false,
      reason: `ต้องใช้ ${stoneDef?.name ?? stoneId} อย่างน้อย 1 ชิ้น`,
      success: false,
      chance: 0,
      oldLevel: item.enhanceLevel,
      newLevel: item.enhanceLevel,
      failstackAfter: inv.failstack,
      durabilityAfter: item.durability,
      downgraded: false,
      label: tier.label,
    };
  }

  removeItemById(inv, stoneId, 1);

  const oldLevel = item.enhanceLevel;
  const chance = getEnhanceChance(data.enhancement, targetLevel, inv.failstack);
  const roll = rng.next();
  const success = roll < chance;

  if (success) {
    item.enhanceLevel = targetLevel;
    // BDO rule: failstack resets on success (safe +1..+7 doesn't consume failstack)
    if (tier.baseChance < 1) {
      inv.failstack = 0;
    }
    return {
      ok: true,
      success: true,
      chance,
      oldLevel,
      newLevel: item.enhanceLevel,
      failstackAfter: inv.failstack,
      durabilityAfter: item.durability,
      downgraded: false,
      label: `${formatEnhancePrefix(item.enhanceLevel)}${def.name}`,
    };
  }

  // Failed enhancement
  item.durability = Math.max(0, item.durability - tier.durabilityLoss);
  inv.failstack += tier.failstackGain;
  let downgraded = false;
  if (tier.downgradeOnFail && item.enhanceLevel > 0) {
    item.enhanceLevel -= 1;
    downgraded = true;
  }

  return {
    ok: true,
    success: false,
    chance,
    oldLevel,
    newLevel: item.enhanceLevel,
    failstackAfter: inv.failstack,
    durabilityAfter: item.durability,
    downgraded,
    label: `${formatEnhancePrefix(item.enhanceLevel)}${def.name}`,
  };
}

export function repairGear(inv: InventoryState, gearUid: number, config: EnhancementConfig): { ok: boolean; cost: number } {
  const found = findGearByUid(inv, gearUid);
  if (!found) return { ok: false, cost: 0 };
  const missing = config.maxDurability - found.item.durability;
  if (missing <= 0) return { ok: false, cost: 0 };
  const cost = missing * config.repairSilverPerDurability;
  if (inv.silver < cost) return { ok: false, cost };
  inv.silver -= cost;
  found.item.durability = config.maxDurability;
  return { ok: true, cost };
}
