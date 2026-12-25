import type { EventQueue } from '../../core/events';
import type { InputFrame } from '../../core/input';
import type { Vec3 } from '../../core/math';
import type { Rng } from '../../core/rng';
import type { GameData } from '../../data';
import type { LifeSkillConfig, LifeSkillId, RecipeDef } from '../../data/schemas';
import type { Entity } from '../types';
import { addItem, countItem, removeItemById, type InventoryState } from './inventory';

export const LIFE_SKILL_IDS: LifeSkillId[] = ['gathering', 'fishing', 'processing', 'cooking'];

export interface LifeSkillProgress {
  level: number;
  xp: number;
  xpToNext: number;
}

export interface GatherNodeRuntime {
  id: string;
  available: boolean;
  respawnTimer: number;
}

export interface ActiveBuff {
  itemId: string;
  name: string;
  group: string;
  remainingSec: number;
  durationSec: number;
  ap: number;
  dp: number;
  critRate: number;
  moveSpeedPct: number;
}

export interface GatherAction {
  nodeId: string;
  nodeName: string;
  elapsed: number;
  duration: number;
}

export interface CraftQueue {
  recipeId: string;
  recipeName: string;
  skill: 'processing' | 'cooking';
  remainingCount: number;
  totalCount: number;
  elapsed: number;
  duration: number;
}

export type FishingPhase = 'idle' | 'waiting' | 'minigame' | 'result';

export interface FishingState {
  phase: FishingPhase;
  spotId: string | null;
  spotName: string;
  timer: number;
  maxTimer: number;
  cursor: number;
  cursorDir: 1 | -1;
  zoneStart: number;
  zoneEnd: number;
  perfectStart: number;
  perfectEnd: number;
  lastOutcome: 'none' | 'perfect' | 'good' | 'miss';
  lastCatchName: string;
}

export interface NearbyPrompt {
  kind: 'gather' | 'fish' | 'cook';
  id: string;
  name: string;
  hint: string;
  available: boolean;
}

export interface LifeSkillsState {
  energy: number;
  maxEnergy: number;
  energyRegenTimer: number;
  skills: Record<LifeSkillId, LifeSkillProgress>;
  nodes: Record<string, GatherNodeRuntime>;
  buffs: ActiveBuff[];
  gathering: GatherAction | null;
  crafting: CraftQueue | null;
  fishing: FishingState;
  nearbyPrompt: NearbyPrompt | null;
}

export function lifeXpRequired(level: number, cfg: LifeSkillConfig): number {
  return Math.round(cfg.skillLevels.xpBase * Math.pow(Math.max(1, level), cfg.skillLevels.xpExponent));
}

export function getLifeRankName(level: number, cfg: LifeSkillConfig): string {
  let rank = cfg.ranks[0]?.name ?? 'Beginner';
  for (const r of cfg.ranks) {
    if (level >= r.minLevel) rank = r.name;
  }
  return rank;
}

export function createLifeSkillsState(data: GameData): LifeSkillsState {
  const cfg = data.life;
  const skills = {} as Record<LifeSkillId, LifeSkillProgress>;
  for (const id of LIFE_SKILL_IDS) {
    skills[id] = { level: 1, xp: 0, xpToNext: lifeXpRequired(1, cfg) };
  }
  const nodes: Record<string, GatherNodeRuntime> = {};
  for (const n of cfg.gatherNodes) {
    nodes[n.id] = { id: n.id, available: true, respawnTimer: 0 };
  }
  return {
    energy: cfg.energy.max,
    maxEnergy: cfg.energy.max,
    energyRegenTimer: 0,
    skills,
    nodes,
    buffs: [],
    gathering: null,
    crafting: null,
    fishing: {
      phase: 'idle',
      spotId: null,
      spotName: '',
      timer: 0,
      maxTimer: 0,
      cursor: 0.5,
      cursorDir: 1,
      zoneStart: 0.39,
      zoneEnd: 0.61,
      perfectStart: 0.47,
      perfectEnd: 0.53,
      lastOutcome: 'none',
      lastCatchName: '',
    },
    nearbyPrompt: null,
  };
}

export function grantLifeXp(
  life: LifeSkillsState,
  skill: LifeSkillId,
  amount: number,
  cfg: LifeSkillConfig,
  events: EventQueue,
): number {
  const prog = life.skills[skill];
  if (amount <= 0 || prog.level >= cfg.skillLevels.maxLevel) return 0;
  prog.xp += amount;
  let gained = 0;
  while (prog.level < cfg.skillLevels.maxLevel && prog.xp >= prog.xpToNext) {
    prog.xp -= prog.xpToNext;
    prog.level += 1;
    prog.xpToNext = lifeXpRequired(prog.level, cfg);
    gained += 1;
    events.push({
      type: 'life_level_up',
      skill,
      level: prog.level,
      rank: getLifeRankName(prog.level, cfg),
    });
  }
  return gained;
}

export function applyOfflineEnergyRegen(
  life: LifeSkillsState,
  elapsedSec: number,
  cfg: LifeSkillConfig,
): number {
  if (elapsedSec <= 0 || life.energy >= life.maxEnergy) return 0;
  const totalSec = life.energyRegenTimer + elapsedSec;
  const gained = Math.floor(totalSec / cfg.energy.regenIntervalSec);
  if (gained <= 0) {
    life.energyRegenTimer = totalSec;
    return 0;
  }
  const actual = Math.min(life.maxEnergy - life.energy, gained);
  life.energy += actual;
  life.energyRegenTimer = life.energy >= life.maxEnergy ? 0 : totalSec % cfg.energy.regenIntervalSec;
  return actual;
}

export function isNearCookingStation(pos: Vec3, cfg: LifeSkillConfig): boolean {
  const r2 = cfg.stationRange * cfg.stationRange;
  for (const st of cfg.cookingStations) {
    const dx = pos.x - st.x;
    const dz = pos.z - st.z;
    if (dx * dx + dz * dz <= r2) return true;
  }
  return false;
}

export function getMaxCraftable(inv: InventoryState, recipe: RecipeDef): number {
  let maxBatch = Infinity;
  for (const inp of recipe.inputs) {
    const have = countItem(inv, inp.itemId);
    maxBatch = Math.min(maxBatch, Math.floor(have / inp.qty));
  }
  return Number.isFinite(maxBatch) ? Math.max(0, maxBatch) : 0;
}

export function startCrafting(
  life: LifeSkillsState,
  inv: InventoryState,
  recipeId: string,
  count: number,
  playerPos: Vec3,
  data: GameData,
): { ok: boolean; reason?: string } {
  const recipe = data.life.recipes.find((r) => r.id === recipeId);
  if (!recipe) return { ok: false, reason: 'ไม่พบสูตรคราฟ' };
  if (recipe.skill === 'cooking' && !isNearCookingStation(playerPos, data.life)) {
    return { ok: false, reason: 'ต้องยืนใกล้กองไฟทำอาหาร (Cooking Fire ทางใต้เมือง)' };
  }
  const maxBatch = getMaxCraftable(inv, recipe);
  if (maxBatch <= 0) return { ok: false, reason: 'วัตถุดิบไม่พอ' };
  const batch = Math.max(1, Math.min(count, maxBatch));

  life.gathering = null;
  if (life.fishing.phase !== 'idle') resetFishing(life);
  life.crafting = {
    recipeId: recipe.id,
    recipeName: recipe.name,
    skill: recipe.skill,
    remainingCount: batch,
    totalCount: batch,
    elapsed: 0,
    duration: recipe.craftSec,
  };
  return { ok: true };
}

export function cancelCrafting(life: LifeSkillsState): void {
  life.crafting = null;
}

export function consumeFood(
  player: Entity,
  inv: InventoryState,
  life: LifeSkillsState,
  itemId: string | null,
  data: GameData,
  events: EventQueue,
): { ok: boolean; name?: string } {
  if (player.combat.state === 'dead') return { ok: false };
  const entry = itemId
    ? inv.items.find((i) => i.itemId === itemId)
    : inv.items.find((i) => data.itemById.get(i.itemId)?.category === 'food');
  if (!entry) return { ok: false };
  const def = data.itemById.get(entry.itemId);
  if (!def || def.category !== 'food' || !def.buff) return { ok: false };

  if (!removeItemById(inv, def.id, 1)) return { ok: false };

  // Replace existing buff in the same group (e.g. 'meal')
  life.buffs = life.buffs.filter((b) => b.group !== def.buff!.group);
  life.buffs.push({
    itemId: def.id,
    name: def.name,
    group: def.buff.group,
    remainingSec: def.buff.durationSec,
    durationSec: def.buff.durationSec,
    ap: def.buff.ap,
    dp: def.buff.dp,
    critRate: def.buff.critRate,
    moveSpeedPct: def.buff.moveSpeedPct,
  });

  events.push({ type: 'notice', text: `กิน ${def.name} — ได้รับบัฟอาหาร!`, tone: 'good' });
  return { ok: true, name: def.name };
}

export function resetFishing(life: LifeSkillsState): void {
  life.fishing.phase = 'idle';
  life.fishing.spotId = null;
  life.fishing.spotName = '';
  life.fishing.timer = 0;
  life.fishing.maxTimer = 0;
  life.fishing.lastOutcome = 'none';
  life.fishing.lastCatchName = '';
}

function findNearbyInteractable(
  playerPos: Vec3,
  life: LifeSkillsState,
  cfg: LifeSkillConfig,
): NearbyPrompt | null {
  let bestDistSq = Infinity;
  let best: NearbyPrompt | null = null;

  const r2 = cfg.interactRange * cfg.interactRange;
  for (const n of cfg.gatherNodes) {
    const dx = playerPos.x - n.x;
    const dz = playerPos.z - n.z;
    const d2 = dx * dx + dz * dz;
    if (d2 <= r2 && d2 < bestDistSq) {
      const rt = life.nodes[n.id];
      const avail = rt?.available ?? false;
      bestDistSq = d2;
      best = {
        kind: 'gather',
        id: n.id,
        name: n.name,
        available: avail,
        hint: avail
          ? `กด [R] ค้างเพื่อเก็บ (${n.gatherSec}s · Energy -${n.energyCost})`
          : `กำลังเกิดใหม่ (${Math.ceil(rt?.respawnTimer ?? 0)}s)`,
      };
    }
  }

  for (const spot of cfg.fishingSpots) {
    const dx = playerPos.x - spot.x;
    const dz = playerPos.z - spot.z;
    const maxR = spot.radius + 1.8;
    const d2 = dx * dx + dz * dz;
    if (d2 <= maxR * maxR && d2 < bestDistSq) {
      bestDistSq = d2;
      best = {
        kind: 'fish',
        id: spot.id,
        name: spot.name,
        available: true,
        hint: 'กด [R] เพื่อเหวี่ยงเบ็ดตกปลา',
      };
    }
  }

  const stR2 = cfg.stationRange * cfg.stationRange;
  for (const st of cfg.cookingStations) {
    const dx = playerPos.x - st.x;
    const dz = playerPos.z - st.z;
    const d2 = dx * dx + dz * dz;
    if (d2 <= stR2 && d2 < bestDistSq) {
      bestDistSq = d2;
      best = {
        kind: 'cook',
        id: st.id,
        name: st.name,
        available: true,
        hint: 'กด [L] เพื่อเปิดหน้าต่างทำอาหาร',
      };
    }
  }

  return best;
}

export function tickLifeSkills(
  player: Entity,
  inv: InventoryState,
  life: LifeSkillsState,
  input: InputFrame,
  data: GameData,
  rng: Rng,
  events: EventQueue,
  dt: number,
): boolean {
  const cfg = data.life;
  let statsDirty = false;

  // 1. Energy regen
  if (life.energy < life.maxEnergy) {
    life.energyRegenTimer += dt;
    while (life.energyRegenTimer >= cfg.energy.regenIntervalSec && life.energy < life.maxEnergy) {
      life.energyRegenTimer -= cfg.energy.regenIntervalSec;
      life.energy += 1;
    }
    if (life.energy >= life.maxEnergy) life.energyRegenTimer = 0;
  }

  // 2. Active food buffs countdown
  for (let i = life.buffs.length - 1; i >= 0; i--) {
    life.buffs[i].remainingSec -= dt;
    if (life.buffs[i].remainingSec <= 0) {
      events.push({ type: 'notice', text: `บัฟ ${life.buffs[i].name} หมดเวลาแล้ว`, tone: 'info' });
      life.buffs.splice(i, 1);
      statsDirty = true;
    }
  }

  // 3. Gather node respawn timers
  for (const rt of Object.values(life.nodes)) {
    if (!rt.available) {
      rt.respawnTimer -= dt;
      if (rt.respawnTimer <= 0) {
        rt.available = true;
        rt.respawnTimer = 0;
      }
    }
  }

  // 4. Nearby interactable prompt
  life.nearbyPrompt = findNearbyInteractable(player.pos, life, cfg);

  const playerMoved =
    input.held.has('KeyW') ||
    input.held.has('KeyA') ||
    input.held.has('KeyS') ||
    input.held.has('KeyD') ||
    input.pressed.has('LMB') ||
    input.pressed.has('RMB');

  const canAct = player.combat.state === 'idle' || player.combat.state === 'move';

  // 5. Crafting queue (runs while idle/modal open; cancels if player moves/attacks)
  if (life.crafting) {
    if (playerMoved || player.combat.state === 'dead') {
      life.crafting = null;
    } else {
      const recipe = cfg.recipes.find((r) => r.id === life.crafting!.recipeId);
      if (!recipe || getMaxCraftable(inv, recipe) <= 0) {
        life.crafting = null;
      } else {
        life.crafting.elapsed += dt;
        if (life.crafting.elapsed >= life.crafting.duration) {
          life.crafting.elapsed -= life.crafting.duration;
          for (const inp of recipe.inputs) {
            removeItemById(inv, inp.itemId, inp.qty);
          }
          addItem(inv, recipe.output.itemId, recipe.output.qty, data);
          const outDef = data.itemById.get(recipe.output.itemId);
          events.push({
            type: 'loot',
            text: `คราฟสำเร็จ: +${recipe.output.qty} ${outDef?.name ?? recipe.output.itemId}`,
            rarity: outDef?.rarity ?? 'common',
          });
          grantLifeXp(life, recipe.skill, recipe.xp, cfg, events);
          life.crafting.remainingCount -= 1;
          if (life.crafting.remainingCount <= 0 || getMaxCraftable(inv, recipe) <= 0) {
            life.crafting = null;
          }
        }
      }
    }
  }

  // 6. Fishing state machine
  if (life.fishing.phase !== 'idle') {
    if (playerMoved || player.combat.state === 'dead') {
      resetFishing(life);
    } else if (life.fishing.phase === 'waiting') {
      life.fishing.timer -= dt;
      if (life.fishing.timer <= 0) {
        const fCfg = cfg.fishing;
        const center = rng.range(0.25, 0.75);
        life.fishing.phase = 'minigame';
        life.fishing.timer = fCfg.reactSec;
        life.fishing.maxTimer = fCfg.reactSec;
        life.fishing.cursor = 0.05;
        life.fishing.cursorDir = 1;
        life.fishing.zoneStart = Math.max(0.05, center - fCfg.zoneWidth / 2);
        life.fishing.zoneEnd = Math.min(0.95, center + fCfg.zoneWidth / 2);
        life.fishing.perfectStart = center - fCfg.perfectWidth / 2;
        life.fishing.perfectEnd = center + fCfg.perfectWidth / 2;
      }
    } else if (life.fishing.phase === 'minigame') {
      const fCfg = cfg.fishing;
      life.fishing.timer -= dt;
      life.fishing.cursor += life.fishing.cursorDir * fCfg.cursorSpeed * dt;
      if (life.fishing.cursor >= 1) {
        life.fishing.cursor = 1;
        life.fishing.cursorDir = -1;
      } else if (life.fishing.cursor <= 0) {
        life.fishing.cursor = 0;
        life.fishing.cursorDir = 1;
      }

      const reelPressed = input.pressed.has('Space') || input.pressed.has('KeyR');
      if (reelPressed || life.fishing.timer <= 0) {
        const c = life.fishing.cursor;
        let outcome: 'perfect' | 'good' | 'miss' = 'miss';
        if (reelPressed) {
          if (c >= life.fishing.perfectStart && c <= life.fishing.perfectEnd) {
            outcome = 'perfect';
          } else if (c >= life.fishing.zoneStart && c <= life.fishing.zoneEnd) {
            outcome = 'good';
          }
        }
        life.fishing.lastOutcome = outcome;
        life.fishing.phase = 'result';
        life.fishing.timer = fCfg.resultSec;
        life.fishing.maxTimer = fCfg.resultSec;

        if (outcome !== 'miss') {
          const lvBonus = (life.skills.fishing.level - 1) * cfg.skillLevels.rareBonusPerLevel;
          const rareChance = Math.min(
            0.9,
            fCfg.rareChance + (outcome === 'perfect' ? fCfg.perfectRareBonus : 0) + lvBonus,
          );
          const catchId = rng.next() < rareChance ? fCfg.rareCatch : fCfg.commonCatch;
          const def = data.itemById.get(catchId);
          addItem(inv, catchId, 1, data);
          life.fishing.lastCatchName = def?.name ?? catchId;
          events.push({
            type: 'loot',
            text: `ตกได้ ${outcome === 'perfect' ? '★ PERFECT ' : ''}${life.fishing.lastCatchName}`,
            rarity: def?.rarity ?? 'common',
          });
          grantLifeXp(life, 'fishing', fCfg.xp, cfg, events);
        } else {
          life.fishing.lastCatchName = '';
          events.push({ type: 'notice', text: 'ปลาหลุดไป! ลองกด Space ตอนขีดอยู่ในแถบสีเขียว', tone: 'warn' });
        }
      }
    } else if (life.fishing.phase === 'result') {
      life.fishing.timer -= dt;
      if (life.fishing.timer <= 0) {
        resetFishing(life);
      }
    }
    return statsDirty;
  }

  // 7. Start fishing on KeyR press near fishing spot
  if (canAct && !playerMoved && input.pressed.has('KeyR') && life.nearbyPrompt?.kind === 'fish') {
    const spot = cfg.fishingSpots.find((s) => s.id === life.nearbyPrompt!.id);
    if (spot) {
      life.gathering = null;
      life.crafting = null;
      const wait = rng.range(cfg.fishing.biteMinSec, cfg.fishing.biteMaxSec);
      life.fishing.phase = 'waiting';
      life.fishing.spotId = spot.id;
      life.fishing.spotName = spot.name;
      life.fishing.timer = wait;
      life.fishing.maxTimer = wait;
      life.fishing.lastOutcome = 'none';
      life.fishing.lastCatchName = '';
      return statsDirty;
    }
  }

  // 8. Gathering (hold KeyR near available gather node)
  if (canAct && !playerMoved && input.held.has('KeyR') && life.nearbyPrompt?.kind === 'gather' && life.nearbyPrompt.available) {
    const nodeDef = cfg.gatherNodes.find((n) => n.id === life.nearbyPrompt!.id);
    const rt = nodeDef ? life.nodes[nodeDef.id] : null;
    if (nodeDef && rt && rt.available) {
      if (life.energy < nodeDef.energyCost) {
        if (input.pressed.has('KeyR')) {
          events.push({ type: 'notice', text: `Energy ไม่พอ (ต้องการ ${nodeDef.energyCost})`, tone: 'warn' });
        }
        life.gathering = null;
      } else {
        if (!life.gathering || life.gathering.nodeId !== nodeDef.id) {
          life.gathering = {
            nodeId: nodeDef.id,
            nodeName: nodeDef.name,
            elapsed: 0,
            duration: nodeDef.gatherSec,
          };
        }
        life.gathering.elapsed += dt;
        if (life.gathering.elapsed >= life.gathering.duration) {
          life.energy = Math.max(0, life.energy - nodeDef.energyCost);
          rt.available = false;
          rt.respawnTimer = nodeDef.respawnSec;
          life.gathering = null;

          const rareBonus = (life.skills.gathering.level - 1) * cfg.skillLevels.rareBonusPerLevel;
          for (const y of nodeDef.yields) {
            const chance = Math.min(1, y.chance + (y.rare ? rareBonus : 0));
            if (rng.next() <= chance) {
              const qty = rng.int(y.min, y.max);
              addItem(inv, y.itemId, qty, data);
              const def = data.itemById.get(y.itemId);
              events.push({
                type: 'loot',
                text: `เก็บได้ +${qty} ${def?.name ?? y.itemId}`,
                rarity: def?.rarity ?? 'common',
              });
            }
          }
          grantLifeXp(life, 'gathering', nodeDef.xp, cfg, events);
        }
      }
    }
  } else {
    life.gathering = null;
  }

  return statsDirty;
}
