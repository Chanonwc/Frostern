import { EventQueue } from '../core/events';
import type { InputFrame } from '../core/input';
import { getTerrainHeight, vec3 } from '../core/math';
import { createRng, type Rng } from '../core/rng';
import { loadGameData, type GameData } from '../data';
import { SpatialHash } from './spatialHash';
import { tickMonstersAi } from './systems/ai';
import {
  createStarterInventory,
  recalcPlayerStats,
  useHpPotion,
  type InventoryState,
} from './systems/inventory';
import {
  consumeFood,
  createLifeSkillsState,
  tickLifeSkills,
  type LifeSkillsState,
} from './systems/lifeskills';
import { tickEntityStatesAndMovement } from './systems/movement';
import {
  createProgressionState,
  grantXp,
  rollAutoLoot,
  type ProgressionState,
} from './systems/progression';
import { bufferPlayerInputs, tickPlayerSkills } from './systems/skills';
import type { ComboTracker, DummyDpsTracker, Entity, PlayerIntent } from './types';

export const TOWN_SPAWN = { x: 0, z: 12 };

export interface TownNpc {
  id: string;
  name: string;
  role: 'vendor' | 'blacksmith';
  x: number;
  z: number;
  color: string;
}

export const TOWN_NPCS: TownNpc[] = [
  { id: 'npc_vendor', name: 'Merchant (Shop [B])', role: 'vendor', x: -6, z: 12, color: '#eab308' },
  { id: 'npc_blacksmith', name: 'Blacksmith (Enhance [N])', role: 'blacksmith', x: 6, z: 12, color: '#38bdf8' },
];

export class SimWorld {
  public readonly data: GameData;
  public readonly rng: Rng;
  public readonly events = new EventQueue();
  public readonly hash = new SpatialHash(4);

  public entities: Entity[] = [];
  public player: Entity;
  public inventory: InventoryState;
  public progression: ProgressionState;
  public life: LifeSkillsState;

  public simTime = 0;
  public tickCount = 0;
  public kills = 0;
  public lockedTargetId: number | null = null;

  public combo: ComboTracker = { hits: 0, totalDamage: 0, timer: 0, lastSkillName: '' };
  public dummyDps: DummyDpsTracker = { recentDamage: [], dps: 0 };

  private nextEntityId = 1;
  private processedDeaths = new Set<number>();

  constructor(seed = 1337, populateDefaultArena = true) {
    this.data = loadGameData();
    this.rng = createRng(seed);
    this.inventory = createStarterInventory(this.data);
    this.progression = createProgressionState(1);
    this.life = createLifeSkillsState(this.data);
    this.player = this.createPlayer(0, 0);
    recalcPlayerStats(this.player, this.inventory, this.data, this.life.buffs);
    this.player.stats.hp = this.player.stats.maxHp;
    this.player.stats.sp = this.player.stats.maxSp;
    this.entities.push(this.player);

    if (populateDefaultArena) {
      this.setupDemoArena();
    }
  }

  private createPlayer(x: number, z: number): Entity {
    const y = getTerrainHeight(x, z);
    return {
      id: this.nextEntityId++,
      kind: 'player',
      name: 'Warrior',
      level: 1,
      tier: 'player',
      color: '#3b82f6',
      pos: vec3(x, y, z),
      prevPos: vec3(x, y, z),
      vel: vec3(),
      facing: Math.PI,
      prevFacing: Math.PI,
      radius: 0.55,
      height: 1.85,
      grounded: true,
      team: 1,
      freezeTicks: 0,
      stats: {
        hp: 1400,
        maxHp: 1400,
        sp: 140,
        maxSp: 140,
        stamina: 120,
        maxStamina: 120,
        ap: 125,
        dp: 74,
        accuracy: 78,
        evasion: 32,
        critRate: 0.32,
        moveSpeed: 6.4,
      },
      combat: {
        state: 'idle',
        stance: 'main',
        skillId: null,
        skillTime: 0,
        firedHitIndices: [],
        stateTimer: 0,
        protection: 'none',
        dodgeDir: vec3(0, 0, -1),
        cooldowns: new Map(),
        ccImmunity: new Map(),
        inputBuffer: [],
        flashTicks: 0,
        lastSkillName: '',
        pose: 'idle',
        poseTime: 0,
      },
    };
  }

  public spawnMonster(defId: string, x: number, z: number): Entity {
    const def = this.data.monsterById.get(defId);
    if (!def) throw new Error(`Unknown monster def: ${defId}`);
    const y = getTerrainHeight(x, z);
    const e: Entity = {
      id: this.nextEntityId++,
      kind: 'monster',
      name: def.name,
      level: def.level,
      tier: def.tier,
      color: def.color,
      pos: vec3(x, y, z),
      prevPos: vec3(x, y, z),
      vel: vec3(),
      facing: 0,
      prevFacing: 0,
      radius: def.radius,
      height: def.height,
      grounded: true,
      team: 2,
      freezeTicks: 0,
      stats: {
        hp: def.stats.maxHp,
        maxHp: def.stats.maxHp,
        sp: 0,
        maxSp: 0,
        stamina: 100,
        maxStamina: 100,
        ap: def.stats.ap,
        dp: def.stats.dp,
        accuracy: def.stats.accuracy,
        evasion: def.stats.evasion,
        critRate: 0.08,
        moveSpeed: def.stats.moveSpeed,
      },
      combat: {
        state: 'idle',
        stance: 'main',
        skillId: null,
        skillTime: 0,
        firedHitIndices: [],
        stateTimer: 0,
        protection: 'none',
        dodgeDir: vec3(),
        cooldowns: new Map(),
        ccImmunity: new Map(),
        inputBuffer: [],
        flashTicks: 0,
        lastSkillName: '',
        pose: 'idle',
        poseTime: 0,
      },
      ai: {
        defId: def.id,
        behavior: 'idle',
        spawnPos: vec3(x, y, z),
        targetId: null,
        attackIndex: 0,
        timer: 0,
        hitFired: false,
        cooldowns: def.attacks.map(() => 0),
        respawnTimer: 0,
      },
      monsterDef: def,
    };
    this.entities.push(e);
    return e;
  }

  public setupDemoArena(): void {
    // Training Dummy straight ahead
    this.spawnMonster('training_dummy', 0, -7);

    // Grind Spot 1 (NW): Lv.5 Puglin Scout pack (7 mobs)
    const pack1: [number, number][] = [
      [-14, -18], [-11, -20], [-16, -21], [-13, -23], [-17, -17], [-10, -17], [-15, -24],
    ];
    for (const [x, z] of pack1) this.spawnMonster('test_mob_lv5', x, z);

    // Grind Spot 2 (NE): Lv.5 Puglins + Lv.8 Imp Marauder Elite
    const pack2: [number, number][] = [
      [14, -20], [17, -22], [12, -23], [16, -18], [19, -20], [13, -26], [18, -25],
    ];
    for (const [x, z] of pack2) this.spawnMonster('test_mob_lv5', x, z);
    this.spawnMonster('test_elite_lv8', 16, -23);

    // Grind Spot 3 (Far North): Lv.14 Frost Imp pack + Elite (high GS recommended)
    const pack3: [number, number][] = [
      [-4, -46], [0, -48], [4, -46], [-2, -52], [3, -51], [-6, -50],
    ];
    for (const [x, z] of pack3) this.spawnMonster('frost_imp_lv14', x, z);
    this.spawnMonster('test_elite_lv8', 0, -54);
  }

  private buildIntent(input: InputFrame): PlayerIntent {
    const yaw = input.cameraYaw;
    const fwdX = -Math.sin(yaw);
    const fwdZ = -Math.cos(yaw);
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);

    let localF = 0;
    let localR = 0;
    if (input.held.has('KeyW')) localF += 1;
    if (input.held.has('KeyS')) localF -= 1;
    if (input.held.has('KeyD')) localR += 1;
    if (input.held.has('KeyA')) localR -= 1;

    let moveX = fwdX * localF + rightX * localR;
    let moveZ = fwdZ * localF + rightZ * localR;
    const len = Math.hypot(moveX, moveZ);
    if (len > 0.001) {
      moveX /= len;
      moveZ /= len;
    }

    const shiftHeld = input.held.has('Shift');
    const shiftPressed = input.pressed.has('Shift');
    const sideOrBackHeld = input.held.has('KeyA') || input.held.has('KeyD') || input.held.has('KeyS');
    const sideOrBackPressed = input.pressed.has('KeyA') || input.pressed.has('KeyD') || input.pressed.has('KeyS');
    const dodge = (shiftHeld && sideOrBackPressed) || (shiftPressed && sideOrBackHeld);

    const dodgeDirX = len > 0.001 ? moveX : -fwdX;
    const dodgeDirZ = len > 0.001 ? moveZ : -fwdZ;

    return {
      moveX,
      moveZ,
      sprint: shiftHeld && input.held.has('KeyW') && !sideOrBackHeld,
      jump: input.pressed.has('Space'),
      dodge,
      dodgeDirX,
      dodgeDirZ,
      swapStance: input.pressed.has('KeyC'),
      cameraYaw: yaw,
      aimYaw: input.aimYaw ?? null,
    };
  }

  private processMobDeaths(): void {
    for (const e of this.entities) {
      if (e.kind !== 'monster' || e.tier === 'dummy') continue;
      if (e.combat.state === 'dead') {
        if (!this.processedDeaths.has(e.id)) {
          this.processedDeaths.add(e.id);
          this.kills += 1;
          if (e.monsterDef) {
            const leveled = grantXp(this.player, this.progression, this.inventory, e.monsterDef.xp, this.data, this.events);
            if (leveled > 0) {
              recalcPlayerStats(this.player, this.inventory, this.data, this.life.buffs);
            }
            rollAutoLoot(e.monsterDef, this.data, this.rng, this.inventory, this.events);
          }
        }
      } else {
        this.processedDeaths.delete(e.id);
      }
    }
  }

  public cycleLockTarget(): Entity | null {
    const px = this.player.pos.x;
    const pz = this.player.pos.z;
    const maxDistSq = 26 * 26;
    const candidates = this.entities
      .filter((e) => {
        if (e.kind !== 'monster' || e.combat.state === 'dead') return false;
        const dx = e.pos.x - px;
        const dz = e.pos.z - pz;
        return dx * dx + dz * dz <= maxDistSq;
      })
      .sort((a, b) => {
        const da = (a.pos.x - px) ** 2 + (a.pos.z - pz) ** 2;
        const db = (b.pos.x - px) ** 2 + (b.pos.z - pz) ** 2;
        return da - db;
      });

    if (candidates.length === 0) {
      this.lockedTargetId = null;
      return null;
    }
    if (this.lockedTargetId == null) {
      this.lockedTargetId = candidates[0].id;
      return candidates[0];
    }
    const idx = candidates.findIndex((c) => c.id === this.lockedTargetId);
    const next = candidates[(idx + 1) % candidates.length];
    this.lockedTargetId = next.id;
    return next;
  }

  public getLockedTarget(): Entity | null {
    if (this.lockedTargetId == null) return null;
    const target = this.entities.find((e) => e.id === this.lockedTargetId);
    if (!target || target.combat.state === 'dead') {
      this.lockedTargetId = null;
      return null;
    }
    const dx = target.pos.x - this.player.pos.x;
    const dz = target.pos.z - this.player.pos.z;
    if (dx * dx + dz * dz > 32 * 32) {
      this.lockedTargetId = null;
      return null;
    }
    return target;
  }

  public tick(input: InputFrame, dt: number): void {
    this.simTime += dt;
    this.tickCount++;

    // Rebuild spatial hash
    this.hash.clear();
    for (const e of this.entities) {
      if (e.combat.state !== 'dead') {
        this.hash.insert(e);
      }
    }

    // Player respawn at town_1 if dead
    if (this.player.combat.state === 'dead') {
      this.player.combat.stateTimer += dt;
      if (this.player.combat.stateTimer >= 3 || input.pressed.has('KeyR')) {
        this.player.stats.hp = this.player.stats.maxHp;
        this.player.stats.sp = this.player.stats.maxSp;
        this.player.stats.stamina = this.player.stats.maxStamina;
        this.player.pos = vec3(TOWN_SPAWN.x, getTerrainHeight(TOWN_SPAWN.x, TOWN_SPAWN.z), TOWN_SPAWN.z);
        this.player.prevPos = { ...this.player.pos };
        this.player.combat.state = 'idle';
        this.player.combat.stateTimer = 0;
      }
    }

    // Tab: lock onto nearest / cycle nearby monster target
    if (input.pressed.has('Tab')) {
      this.cycleLockTarget();
    }
    const lockedTarget = this.getLockedTarget();

    // Use HP Potion from inventory on Digit1
    if (input.pressed.has('Digit1')) {
      useHpPotion(this.player, this.inventory, this.data);
    }

    // Eat first available food item on Digit2
    if (input.pressed.has('Digit2')) {
      const ate = consumeFood(this.player, this.inventory, this.life, null, this.data, this.events);
      if (ate.ok) {
        recalcPlayerStats(this.player, this.inventory, this.data, this.life.buffs);
      }
    }

    const wasFishing = this.life.fishing.phase !== 'idle';
    const lifeStatsDirty = tickLifeSkills(
      this.player,
      this.inventory,
      this.life,
      input,
      this.data,
      this.rng,
      this.events,
      dt,
    );
    if (lifeStatsDirty) {
      recalcPlayerStats(this.player, this.inventory, this.data, this.life.buffs);
    }

    const intent = this.buildIntent(input);
    if (wasFishing || this.life.fishing.phase !== 'idle') {
      intent.jump = false;
    }
    bufferPlayerInputs(this.player, input, dt, this.data.tuning.inputBufferSec);

    tickPlayerSkills(
      this.player,
      intent,
      this.data,
      this.hash,
      this.rng,
      this.events,
      this.combo,
      this.dummyDps,
      this.simTime,
      dt,
      lockedTarget ? lockedTarget.pos : null,
    );

    // Process auto-loot + XP immediately on mob deaths
    this.processMobDeaths();

    tickMonstersAi(
      this.entities,
      this.player,
      this.data,
      this.hash,
      this.rng,
      this.events,
      this.combo,
      this.dummyDps,
      this.simTime,
      this.tickCount,
      dt,
    );

    tickEntityStatesAndMovement(this.entities, this.player, intent, this.data.tuning, dt);

    // Update combo timer
    if (this.combo.hits > 0) {
      this.combo.timer -= dt;
      if (this.combo.timer <= 0) {
        this.combo.hits = 0;
        this.combo.totalDamage = 0;
        this.combo.timer = 0;
      }
    }

    // Update 5-second rolling dummy DPS
    const cutoff = this.simTime - 5;
    while (this.dummyDps.recentDamage.length > 0 && this.dummyDps.recentDamage[0].time < cutoff) {
      this.dummyDps.recentDamage.shift();
    }
    let sum = 0;
    for (const d of this.dummyDps.recentDamage) sum += d.amount;
    this.dummyDps.dps = Math.round(sum / 5);
  }
}
