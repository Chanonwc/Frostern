import type { GearSlot, LifeSkillId } from '../data/schemas';
import { getTerrainHeight, vec3 } from '../core/math';
import { GEAR_SLOTS, recalcPlayerStats, type InventoryItem } from '../sim/systems/inventory';
import {
  applyOfflineEnergyRegen,
  LIFE_SKILL_IDS,
  lifeXpRequired,
  type ActiveBuff,
  type LifeSkillProgress,
} from '../sim/systems/lifeskills';
import { xpRequiredForLevel } from '../sim/systems/progression';
import type { SimWorld } from '../sim/world';

export const SAVE_KEY = 'frostern_save_v1';
export const SAVE_VERSION = 1;

export interface SavePayloadV1 {
  version: 1;
  savedAt: number;
  player: {
    level: number;
    xp: number;
    skillPoints: number;
    hp: number;
    sp: number;
    stance: 'main' | 'secondary';
    pos: { x: number; z: number };
    kills: number;
  };
  inventory: {
    silver: number;
    failstack: number;
    nextUid: number;
    items: InventoryItem[];
    equipped: Partial<Record<GearSlot, InventoryItem>>;
  };
  life?: {
    energy: number;
    energyRegenTimer: number;
    skills: Record<LifeSkillId, LifeSkillProgress>;
    buffs: ActiveBuff[];
  };
}

export function serializeWorld(world: SimWorld): string {
  const payload: SavePayloadV1 = {
    version: SAVE_VERSION,
    savedAt: Date.now(),
    player: {
      level: world.player.level,
      xp: world.progression.xp,
      skillPoints: world.progression.skillPoints,
      hp: Math.round(world.player.stats.hp),
      sp: Math.round(world.player.stats.sp),
      stance: world.player.combat.stance,
      pos: { x: Number(world.player.pos.x.toFixed(2)), z: Number(world.player.pos.z.toFixed(2)) },
      kills: world.kills,
    },
    inventory: {
      silver: world.inventory.silver,
      failstack: world.inventory.failstack,
      nextUid: world.inventory.nextUid,
      items: world.inventory.items.map((i) => ({ ...i })),
      equipped: Object.fromEntries(
        GEAR_SLOTS.filter((s) => world.inventory.equipped[s]).map((s) => [s, { ...world.inventory.equipped[s]! }]),
      ),
    },
    life: {
      energy: world.life.energy,
      energyRegenTimer: Number(world.life.energyRegenTimer.toFixed(2)),
      skills: Object.fromEntries(
        LIFE_SKILL_IDS.map((id) => [id, { ...world.life.skills[id] }]),
      ) as Record<LifeSkillId, LifeSkillProgress>,
      buffs: world.life.buffs.map((b) => ({ ...b })),
    },
  };
  return JSON.stringify(payload);
}

export function deserializeIntoWorld(world: SimWorld, raw: string): boolean {
  try {
    const parsed = JSON.parse(raw) as Partial<SavePayloadV1>;
    if (!parsed || parsed.version !== SAVE_VERSION || !parsed.player || !parsed.inventory) {
      return false;
    }

    world.player.level = Math.max(1, Math.min(60, Math.floor(parsed.player.level ?? 1)));
    world.progression.xp = Math.max(0, Math.floor(parsed.player.xp ?? 0));
    world.progression.skillPoints = Math.max(0, Math.floor(parsed.player.skillPoints ?? 0));
    world.progression.xpToNext = xpRequiredForLevel(world.player.level);
    world.player.combat.stance = parsed.player.stance === 'secondary' ? 'secondary' : 'main';
    world.kills = Math.max(0, Math.floor(parsed.player.kills ?? 0));

    world.inventory.silver = Math.max(0, Math.floor(parsed.inventory.silver ?? 0));
    world.inventory.failstack = Math.max(0, Math.floor(parsed.inventory.failstack ?? 0));
    world.inventory.nextUid = Math.max(1, Math.floor(parsed.inventory.nextUid ?? 1));
    world.inventory.items = Array.isArray(parsed.inventory.items)
      ? parsed.inventory.items.filter((it) => world.data.itemById.has(it.itemId))
      : [];
    world.inventory.equipped = {};
    if (parsed.inventory.equipped) {
      for (const slot of GEAR_SLOTS) {
        const eq = parsed.inventory.equipped[slot];
        if (eq && world.data.itemById.has(eq.itemId)) {
          world.inventory.equipped[slot] = { ...eq };
        }
      }
    }

    if (parsed.life) {
      world.life.energy = Math.max(0, Math.min(world.life.maxEnergy, Math.floor(parsed.life.energy ?? world.life.maxEnergy)));
      world.life.energyRegenTimer = Math.max(0, parsed.life.energyRegenTimer ?? 0);
      if (parsed.life.skills) {
        for (const id of LIFE_SKILL_IDS) {
          const s = parsed.life.skills[id];
          if (s) {
            const lv = Math.max(1, Math.min(world.data.life.skillLevels.maxLevel, Math.floor(s.level ?? 1)));
            world.life.skills[id] = {
              level: lv,
              xp: Math.max(0, Math.floor(s.xp ?? 0)),
              xpToNext: lifeXpRequired(lv, world.data.life),
            };
          }
        }
      }
      if (Array.isArray(parsed.life.buffs)) {
        world.life.buffs = parsed.life.buffs
          .filter((b) => b && b.remainingSec > 0 && world.data.itemById.has(b.itemId))
          .map((b) => ({ ...b }));
      }
      if (typeof parsed.savedAt === 'number' && parsed.savedAt > 0) {
        const offlineSec = Math.max(0, (Date.now() - parsed.savedAt) / 1000);
        applyOfflineEnergyRegen(world.life, offlineSec, world.data.life);
      }
    }

    recalcPlayerStats(world.player, world.inventory, world.data, world.life.buffs);
    world.player.stats.hp = Math.min(world.player.stats.maxHp, Math.max(1, parsed.player.hp ?? world.player.stats.maxHp));
    world.player.stats.sp = Math.min(world.player.stats.maxSp, Math.max(0, parsed.player.sp ?? world.player.stats.maxSp));

    if (parsed.player.pos) {
      const x = parsed.player.pos.x;
      const z = parsed.player.pos.z;
      const y = getTerrainHeight(x, z);
      world.player.pos = vec3(x, y, z);
      world.player.prevPos = vec3(x, y, z);
    }

    return true;
  } catch {
    return false;
  }
}

export function saveToLocalStorage(world: SimWorld): boolean {
  try {
    if (typeof localStorage === 'undefined') return false;
    localStorage.setItem(SAVE_KEY, serializeWorld(world));
    return true;
  } catch {
    return false;
  }
}

export function loadFromLocalStorage(world: SimWorld): boolean {
  try {
    if (typeof localStorage === 'undefined') return false;
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    return deserializeIntoWorld(world, raw);
  } catch {
    return false;
  }
}

export function clearLocalStorageSave(): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(SAVE_KEY);
  } catch {
    // ignore
  }
}
