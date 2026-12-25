import type { ItemDef } from '../data/schemas';

/**
 * 4-Tier Rarity System: ฟ้า (Blue) -> ม่วง (Purple) -> ทอง (Gold) -> แดง (Red)
 */
export interface RarityStyle {
  label: string;
  color: string;
  glow: string;
  bg: string;
  auraRgba: string;
}

export const RARITY_STYLES: Record<string, RarityStyle> = {
  common: {
    label: 'ฟ้า',
    color: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.55)',
    bg: 'radial-gradient(circle at 50% 50%, rgba(14, 116, 144, 0.45) 0%, rgba(10, 18, 32, 0.92) 100%)',
    auraRgba: 'rgba(56, 189, 248, 0.55)',
  },
  uncommon: {
    label: 'ม่วง',
    color: '#c084fc',
    glow: 'rgba(192, 132, 252, 0.65)',
    bg: 'radial-gradient(circle at 50% 50%, rgba(107, 33, 168, 0.52) 0%, rgba(15, 12, 30, 0.94) 100%)',
    auraRgba: 'rgba(192, 132, 252, 0.62)',
  },
  rare: {
    label: 'ทอง',
    color: '#facc15',
    glow: 'rgba(250, 204, 21, 0.72)',
    bg: 'radial-gradient(circle at 50% 50%, rgba(161, 98, 7, 0.55) 0%, rgba(22, 16, 8, 0.94) 100%)',
    auraRgba: 'rgba(250, 204, 21, 0.70)',
  },
  epic: {
    label: 'แดง',
    color: '#ef4444',
    glow: 'rgba(239, 68, 68, 0.80)',
    bg: 'radial-gradient(circle at 50% 50%, rgba(153, 27, 27, 0.60) 0%, rgba(26, 8, 12, 0.95) 100%)',
    auraRgba: 'rgba(239, 68, 68, 0.78)',
  },
};

export function getRarityStyle(rarity: string): RarityStyle {
  return RARITY_STYLES[rarity] ?? RARITY_STYLES.common;
}

/**
 * Maps every item ID / slot / category to its unique hand-drawn 2D RPG artwork in /assets/2d/.
 */
export function getItemArtUrl(def: Pick<ItemDef, 'id' | 'category' | 'slot' | 'rarity'>): string | null {
  const id = def.id.toLowerCase();

  if (def.category === 'gear') {
    if (def.slot === 'weapon') {
      if (id.includes('frost') || id.includes('steel') || id.includes('great') || def.rarity === 'rare' || def.rarity === 'epic') {
        return '/assets/2d/item_wpn_frost_katana.png';
      }
      return '/assets/2d/item_wpn_katana.png';
    }
    if (def.slot === 'offhand') return '/assets/2d/item_offhand_talisman.png';
    if (def.slot === 'armor') return '/assets/2d/item_armor_kimono.png';
    if (def.slot === 'helm') {
      if (id.includes('ribbon') || id.includes('cloth') || id.includes('hood')) {
        return '/assets/2d/item_helm_ribbon.png';
      }
      return '/assets/2d/item_helm_kitsune.png';
    }
    if (def.slot === 'ring') return '/assets/2d/item_ring_frost.png';
  }

  if (def.category === 'consumable') return '/assets/2d/item_pot_hp.png';
  return null;
}

export function getSkillIconUrl(skillId: string): string {
  return `/assets/2d/skills/${skillId}.png`;
}
