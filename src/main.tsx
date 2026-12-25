import './style.css';
import { render } from 'preact';
import { InputManager } from './core/input';
import { GameLoop } from './core/loop';
import { getTerrainHeight } from './core/math';
import { GameRenderer2D, type HeroGender } from './render2d/renderer2d';
import { clearLocalStorageSave, loadFromLocalStorage, saveToLocalStorage } from './save/save';
import { attemptEnhance, repairGear, type EnhanceOutcome } from './sim/systems/enhancement';
import {
  addItem,
  buyItem,
  countItem,
  equipItem,
  recalcPlayerStats,
  sellAllTrash,
  sellSingleItem,
  unequipItem,
  useHpPotion,
} from './sim/systems/inventory';
import {
  cancelCrafting,
  consumeFood,
  isNearCookingStation,
  startCrafting,
} from './sim/systems/lifeskills';
import { SimWorld } from './sim/world';
import { Hud, type HudSnapshot, type LootToast } from './ui/Hud';
import { Modals, type ActiveModal, type ModalActions } from './ui/Modals';

const canvasRoot = document.getElementById('canvas-root')!;
const hudRoot = document.getElementById('hud-root')!;

const world = new SimWorld(1337, true);
loadFromLocalStorage(world);

const input = new InputManager(canvasRoot);
const renderer = new GameRenderer2D(canvasRoot);
const savedGender = localStorage.getItem('frostern_hero_gender');
if (savedGender === 'male' || savedGender === 'female') {
  renderer.heroGender = savedGender;
}

function toggleHeroGender(): void {
  const next: HeroGender = renderer.heroGender === 'female' ? 'male' : 'female';
  renderer.heroGender = next;
  localStorage.setItem('frostern_hero_gender', next);
}

let showControls = true;
let activeModal: ActiveModal = 'none';
let selectedEnhanceUid: number | null = null;
let lastEnhanceOutcome: EnhanceOutcome | null = null;
let statusMsg: string | null = null;
const lootToasts: LootToast[] = [];
let nextToastId = 1;
let autoSaveTimer = 0;

function pushToast(text: string, rarity: LootToast['rarity']): void {
  lootToasts.push({ id: nextToastId++, text, rarity, life: 4.0 });
  if (lootToasts.length > 6) lootToasts.shift();
}

function setModal(m: ActiveModal): void {
  activeModal = m;
  statusMsg = null;
  if (m !== 'none' && document.pointerLockElement) {
    document.exitPointerLock();
  }
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'F3') {
    e.preventDefault();
    renderer.showHitboxes = !renderer.showHitboxes;
  } else if (e.code === 'KeyH') {
    showControls = !showControls;
  } else if (e.code === 'KeyI') {
    setModal(activeModal === 'inventory' ? 'none' : 'inventory');
  } else if (e.code === 'KeyB') {
    setModal(activeModal === 'shop' ? 'none' : 'shop');
  } else if (e.code === 'KeyN') {
    setModal(activeModal === 'enhance' ? 'none' : 'enhance');
  } else if (e.code === 'KeyL') {
    setModal(activeModal === 'life' ? 'none' : 'life');
  } else if (e.code === 'Escape' && activeModal !== 'none') {
    setModal('none');
  } else if (e.code === 'KeyP') {
    renderer.togglePixelMode();
  }
});

const modalActions: ModalActions = {
  close: () => setModal('none'),
  setModal,
  equip(uid) {
    if (equipItem(world.inventory, uid, world.data)) {
      recalcPlayerStats(world.player, world.inventory, world.data, world.life.buffs);
      saveToLocalStorage(world);
      statusMsg = 'สวมใส่อุปกรณ์แล้ว (อัปเดต AP/DP)';
    }
  },
  unequip(slot) {
    if (unequipItem(world.inventory, slot)) {
      recalcPlayerStats(world.player, world.inventory, world.data, world.life.buffs);
      saveToLocalStorage(world);
      statusMsg = 'ถอดอุปกรณ์แล้ว';
    }
  },
  usePotion() {
    const healed = useHpPotion(world.player, world.inventory, world.data);
    statusMsg = healed > 0 ? `ฟื้นฟู HP +${healed}` : 'HP เต็มแล้วหรือยาหมด';
  },
  eatFood(itemId) {
    const res = consumeFood(world.player, world.inventory, world.life, itemId, world.data, world.events);
    if (res.ok) {
      recalcPlayerStats(world.player, world.inventory, world.data, world.life.buffs);
      saveToLocalStorage(world);
      statusMsg = `กิน ${res.name} แล้ว (อัปเดตสเตตัส)`;
    } else {
      statusMsg = 'ไม่สามารถกินอาหารได้';
    }
  },
  startCraft(recipeId, count) {
    const res = startCrafting(world.life, world.inventory, recipeId, count, world.player.pos, world.data);
    statusMsg = res.ok ? `เริ่มคราฟ ×${count}...` : res.reason ?? 'คราฟไม่ได้';
  },
  cancelCraft() {
    cancelCrafting(world.life);
    statusMsg = 'ยกเลิกการคราฟแล้ว';
  },
  sellAllTrash() {
    const res = sellAllTrash(world.inventory, world.data);
    if (res.silverEarned > 0) {
      saveToLocalStorage(world);
      statusMsg = `ขายของขยะ ${res.soldCount} ชิ้น ได้ +${res.silverEarned.toLocaleString()} Silver`;
    }
  },
  sellItem(uid) {
    const earned = sellSingleItem(world.inventory, uid, world.data);
    if (earned > 0) {
      saveToLocalStorage(world);
      statusMsg = `ขายไอเทมได้ +${earned.toLocaleString()} Silver`;
    }
  },
  buyItem(itemId, qty) {
    const ok = buyItem(world.inventory, itemId, qty, world.data);
    if (ok) {
      saveToLocalStorage(world);
      const def = world.data.itemById.get(itemId);
      statusMsg = `ซื้อ ${def?.name ?? itemId} ×${qty} สำเร็จ`;
    } else {
      statusMsg = 'Silver ไม่พอ หรือกระเป๋าเต็ม';
    }
  },
  selectEnhanceUid(uid) {
    selectedEnhanceUid = uid;
    lastEnhanceOutcome = null;
  },
  enhance(uid) {
    const out = attemptEnhance(world.inventory, uid, world.data, world.rng);
    lastEnhanceOutcome = out;
    if (out.ok) {
      recalcPlayerStats(world.player, world.inventory, world.data, world.life.buffs);
      saveToLocalStorage(world);
    }
  },
  repair(uid) {
    const res = repairGear(world.inventory, uid, world.data.enhancement);
    if (res.ok) {
      saveToLocalStorage(world);
      statusMsg = `ซ่อมอุปกรณ์เต็ม 100/100 (-${res.cost.toLocaleString()} Silver)`;
    } else {
      statusMsg = 'Silver ไม่พอซ่อม หรือ Durability เต็มแล้ว';
    }
  },
  saveNow() {
    saveToLocalStorage(world);
    statusMsg = 'บันทึกเกมลง localStorage เรียบร้อย';
  },
  resetSave() {
    clearLocalStorageSave();
    window.location.reload();
  },
};

function formatSkillKeyLabel(id: string): string {
  const map: Record<string, string> = {
    warrior_slash_1: 'LMB×3',
    warrior_shield_bash: 'RMB / F',
    warrior_charging_slash: 'Shift+RMB',
    warrior_spinning_slash: 'Shift+LMB',
    warrior_ground_slam: 'E / S+RMB',
    gs_cleave_1: 'LMB×2',
    gs_reckless_blow: 'RMB / F',
    gs_grave_digging: 'Shift+LMB',
    gs_slashing_dead: 'Shift+RMB',
  };
  return map[id] ?? '';
}

const DISPLAY_SKILL_IDS: Record<'main' | 'secondary', string[]> = {
  main: [
    'warrior_slash_1',
    'warrior_shield_bash',
    'warrior_spinning_slash',
    'warrior_charging_slash',
    'warrior_ground_slam',
  ],
  secondary: ['gs_cleave_1', 'gs_reckless_blow', 'gs_grave_digging', 'gs_slashing_dead'],
};

let lastRenderTime = performance.now();

const loop = new GameLoop(
  world.data.tuning.tickRate,
  (dt) => {
    // Pause combat input when a modal window is open
    const frame =
      activeModal === 'none'
        ? input.sample()
        : {
            held: new Set<string>(),
            pressed: new Set<string>(),
            cameraYaw: input.cameraYaw,
            mouseDeltaX: 0,
            mouseDeltaY: 0,
            pointerLocked: false,
          };

    world.tick(frame, dt);
    const events = world.events.drain();
    for (const ev of events) {
      if (ev.type === 'loot') {
        pushToast(ev.text, ev.rarity);
      } else if (ev.type === 'level_up') {
        pushToast(`★ LEVEL UP! Lv.${ev.level}`, 'level');
        saveToLocalStorage(world);
      } else if (ev.type === 'life_level_up') {
        pushToast(`★ ${ev.skill.toUpperCase()} ${ev.rank} Lv.${ev.level}!`, 'level');
        saveToLocalStorage(world);
      } else if (ev.type === 'notice') {
        pushToast(ev.text, ev.tone === 'good' ? 'uncommon' : ev.tone === 'warn' ? 'rare' : 'common');
      }
    }
    renderer.consumeEvents(events);

    autoSaveTimer += dt;
    if (autoSaveTimer >= 10) {
      autoSaveTimer = 0;
      saveToLocalStorage(world);
    }
  },
  (alpha) => {
    const now = performance.now();
    const dtReal = Math.min((now - lastRenderTime) / 1000, 0.1);
    lastRenderTime = now;

    for (let i = lootToasts.length - 1; i >= 0; i--) {
      lootToasts[i].life -= dtReal;
      if (lootToasts[i].life <= 0) lootToasts.splice(i, 1);
    }

    const mobBars = renderer.render(world, alpha, input.cameraYaw, input.cameraPitch, dtReal, input.cameraDist);

    const p = world.player;
    const skillIds = DISPLAY_SKILL_IDS[p.combat.stance];
    const skills = skillIds
      .map((id) => world.data.skillById.get(id))
      .filter((s): s is NonNullable<typeof s> => Boolean(s))
      .map((def) => ({
        def,
        cd: p.combat.cooldowns.get(def.id) ?? 0,
        keyLabel: formatSkillKeyLabel(def.id),
      }));

    const minimapBlips = [
      ...world.entities
        .filter((e) => e.kind === 'monster' && e.combat.state !== 'dead')
        .map((e) => ({
          id: e.id as string | number,
          dx: e.pos.x - p.pos.x,
          dz: e.pos.z - p.pos.z,
          tier: e.tier as 'normal' | 'elite' | 'dummy' | 'gather' | 'fish' | 'cook',
        })),
      ...world.data.life.gatherNodes
        .filter((n) => world.life.nodes[n.id]?.available)
        .map((n) => ({
          id: `node_${n.id}`,
          dx: n.x - p.pos.x,
          dz: n.z - p.pos.z,
          tier: 'gather' as const,
        })),
      ...world.data.life.fishingSpots.map((s) => ({
        id: `fish_${s.id}`,
        dx: s.x - p.pos.x,
        dz: s.z - p.pos.z,
        tier: 'fish' as const,
      })),
      ...world.data.life.cookingStations.map((c) => ({
        id: `cook_${c.id}`,
        dx: c.x - p.pos.x,
        dz: c.z - p.pos.z,
        tier: 'cook' as const,
      })),
    ];

    const foodCount = world.inventory.items.reduce((sum, it) => {
      const def = world.data.itemById.get(it.itemId);
      return def?.category === 'food' ? sum + it.qty : sum;
    }, 0);

    const snap: HudSnapshot = {
      level: p.level,
      xp: world.progression.xp,
      xpToNext: world.progression.xpToNext,
      ap: p.stats.ap,
      dp: p.stats.dp,
      silver: world.inventory.silver,
      potionCount: countItem(world.inventory, 'hp_potion_medium'),
      foodCount,
      failstack: world.inventory.failstack,
      energy: world.life.energy,
      maxEnergy: world.life.maxEnergy,
      buffs: world.life.buffs,
      nearbyPrompt: world.life.nearbyPrompt,
      gathering: world.life.gathering,
      crafting: world.life.crafting,
      fishing: world.life.fishing,
      lockedTarget: (() => {
        const lt = world.getLockedTarget();
        return lt ? { name: lt.name, level: lt.level, hp: lt.stats.hp, maxHp: lt.stats.maxHp, tier: lt.tier } : null;
      })(),
      hp: p.stats.hp,
      maxHp: p.stats.maxHp,
      sp: p.stats.sp,
      maxSp: p.stats.maxSp,
      stamina: p.stats.stamina,
      maxStamina: p.stats.maxStamina,
      stance: p.combat.stance,
      protection: p.combat.protection,
      state: p.combat.state,
      kills: world.kills,
      comboHits: world.combo.hits,
      comboDamage: world.combo.totalDamage,
      comboSkill: world.combo.lastSkillName,
      dummyDps: world.dummyDps.dps,
      fps: loop.metrics.fps,
      simMs: loop.metrics.simMs,
      drawCalls: renderer.getDrawCalls(),
      entityCount: world.entities.filter((e) => e.combat.state !== 'dead').length,
      pointerLocked: input.pointerLocked,
      showHitboxes: renderer.showHitboxes,
      showControls,
      activeModel: renderer.heroGender,
      loadingModelLabel: null,
      cameraYaw: input.cameraYaw,
      minimapBlips,
      lootToasts: [...lootToasts],
      skills,
      mobBars,
      floatingNumbers: renderer.floatingNumbers,
    };

    render(
      <>
        <Hud snap={snap} onToggleGender={toggleHeroGender} onOpenModal={setModal} />
        <Modals
          active={activeModal}
          inv={world.inventory}
          life={world.life}
          nearCookStation={isNearCookingStation(p.pos, world.data.life)}
          data={world.data}
          stats={{
            level: p.level,
            stance: p.combat.stance,
            hp: p.stats.hp,
            maxHp: p.stats.maxHp,
            sp: p.stats.sp,
            maxSp: p.stats.maxSp,
            ap: p.stats.ap,
            dp: p.stats.dp,
            accuracy: p.stats.accuracy,
            evasion: p.stats.evasion,
            critRate: p.stats.critRate,
            energy: world.life.energy,
            maxEnergy: world.life.maxEnergy,
          }}
          selectedEnhanceUid={selectedEnhanceUid}
          lastEnhanceOutcome={lastEnhanceOutcome}
          statusMsg={statusMsg}
          actions={modalActions}
        />
      </>,
      hudRoot,
    );
  },
);

loop.start();

// Dev API for automated verification & tuning
declare global {
  interface Window {
    __game: {
      spawn: (defId: string, count?: number, opts?: { near?: 'player'; radius?: number }) => number;
      give: (itemId: string, qty?: number) => boolean;
      teleport: (x: number, z: number) => void;
      setTimeScale: (scale: number) => void;
      toggleHitboxes: () => boolean;
      state: () => unknown;
      perf: () => { fps: number; simMs: number; drawCalls: number; entities: number };
    };
  }
}

window.__game = {
  spawn(defId, count = 1, opts) {
    const r = opts?.radius ?? 12;
    const cx = opts?.near === 'player' ? world.player.pos.x : 0;
    const cz = opts?.near === 'player' ? world.player.pos.z - 10 : -20;
    for (let i = 0; i < count; i++) {
      const a = (i / Math.max(1, count)) * Math.PI * 2;
      const dist = 3 + (i % 5) * (r / 5);
      world.spawnMonster(defId, cx + Math.cos(a) * dist, cz + Math.sin(a) * dist);
    }
    return world.entities.length;
  },
  give(itemId, qty = 1) {
    return Boolean(addItem(world.inventory, itemId, qty, world.data));
  },
  teleport(x, z) {
    world.player.pos.x = x;
    world.player.pos.z = z;
    world.player.pos.y = getTerrainHeight(x, z);
    world.player.prevPos = { ...world.player.pos };
  },
  setTimeScale(scale) {
    loop.timeScale = scale;
  },
  toggleHitboxes() {
    renderer.showHitboxes = !renderer.showHitboxes;
    return renderer.showHitboxes;
  },
  state() {
    return {
      level: world.player.level,
      xp: world.progression.xp,
      ap: world.player.stats.ap,
      dp: world.player.stats.dp,
      silver: world.inventory.silver,
      failstack: world.inventory.failstack,
      kills: world.kills,
      energy: world.life.energy,
      buffs: world.life.buffs.map((b) => b.itemId),
      lifeSkills: world.life.skills,
      aliveEntities: world.entities.filter((e) => e.combat.state !== 'dead').length,
    };
  },
  perf() {
    return {
      fps: loop.metrics.fps,
      simMs: loop.metrics.simMs,
      drawCalls: renderer.getDrawCalls(),
      entities: world.entities.filter((e) => e.combat.state !== 'dead').length,
    };
  },
};
