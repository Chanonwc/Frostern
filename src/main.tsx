import './style.css';
import { render } from 'preact';
import { InputManager } from './core/input';
import { GameLoop } from './core/loop';
import { getTerrainHeight } from './core/math';
import { GameRenderer } from './render/renderer';
import { SimWorld } from './sim/world';
import { Hud, type HudSnapshot } from './ui/Hud';

const canvasRoot = document.getElementById('canvas-root')!;
const hudRoot = document.getElementById('hud-root')!;

const world = new SimWorld(1337, true);
const input = new InputManager(canvasRoot);
const renderer = new GameRenderer(canvasRoot);

let showControls = true;

// F3 toggles persistent hitbox visualization; H toggles controls panel; 5/6 switch player model
window.addEventListener('keydown', (e) => {
  if (e.code === 'F3') {
    e.preventDefault();
    renderer.showHitboxes = !renderer.showHitboxes;
  } else if (e.code === 'KeyH') {
    showControls = !showControls;
  } else if (e.code === 'Digit5') {
    renderer.setPlayerModel('mixamo');
  } else if (e.code === 'Digit6') {
    renderer.setPlayerModel('capsule');
  }
});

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
    const frame = input.sample();
    world.tick(frame, dt);
    const events = world.events.drain();
    for (const ev of events) {
      if (ev.type === 'mob_death') world.kills++;
    }
    renderer.consumeEvents(events);
  },
  (alpha) => {
    const now = performance.now();
    const dtReal = Math.min((now - lastRenderTime) / 1000, 0.1);
    lastRenderTime = now;

    const mobBars = renderer.render(world, alpha, input.cameraYaw, input.cameraPitch, dtReal);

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

    const minimapBlips = world.entities
      .filter((e) => e.kind === 'monster' && e.combat.state !== 'dead')
      .map((e) => ({
        id: e.id,
        dx: e.pos.x - p.pos.x,
        dz: e.pos.z - p.pos.z,
        tier: e.tier as 'normal' | 'elite' | 'dummy',
      }));

    const snap: HudSnapshot = {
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
      activeModel: renderer.activePlayerModel,
      loadingModelLabel: renderer.loadingModelLabel,
      cameraYaw: input.cameraYaw,
      minimapBlips,
      skills,
      mobBars,
      floatingNumbers: renderer.floatingNumbers,
    };

    render(<Hud snap={snap} />, hudRoot);
  },
);

loop.start();

// Dev API for automated browser verification & tuning
declare global {
  interface Window {
    __game: {
      spawn: (defId: string, count?: number, opts?: { near?: 'player'; radius?: number }) => number;
      teleport: (x: number, z: number) => void;
      setTimeScale: (scale: number) => void;
      toggleHitboxes: () => boolean;
      state: () => unknown;
      perf: () => { fps: number; simMs: number; drawCalls: number; entities: number };
      triggerKey: (key: string, hold?: string[], ticks?: number) => void;
    };
  }
}

window.__game = {
  spawn(defId, count = 1, opts) {
    const r = opts?.radius ?? 8;
    const cx = opts?.near === 'player' ? world.player.pos.x : 0;
    const cz = opts?.near === 'player' ? world.player.pos.z - 8 : -16;
    for (let i = 0; i < count; i++) {
      const a = (i / Math.max(1, count)) * Math.PI * 2;
      const dist = 2.5 + (i % 4) * (r / 4);
      world.spawnMonster(defId, cx + Math.cos(a) * dist, cz + Math.sin(a) * dist);
    }
    return world.entities.length;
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
      player: {
        pos: world.player.pos,
        hp: world.player.stats.hp,
        stance: world.player.combat.stance,
        state: world.player.combat.state,
        skillId: world.player.combat.skillId,
        protection: world.player.combat.protection,
      },
      combo: world.combo,
      dummyDps: world.dummyDps.dps,
      kills: world.kills,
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
  triggerKey(key, hold = [], ticks = 1) {
    const dt = 1 / world.data.tuning.tickRate;
    for (let i = 0; i < ticks; i++) {
      world.tick(
        {
          held: new Set([...hold, key]),
          pressed: i === 0 ? new Set([key]) : new Set(),
          cameraYaw: input.cameraYaw,
          mouseDeltaX: 0,
          mouseDeltaY: 0,
          pointerLocked: true,
        },
        dt,
      );
      const events = world.events.drain();
      for (const ev of events) {
        if (ev.type === 'mob_death') world.kills++;
      }
      renderer.consumeEvents(events);
    }
  },
};
