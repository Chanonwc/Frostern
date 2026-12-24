import { EventQueue } from '../core/events';
import type { InputFrame } from '../core/input';
import { getTerrainHeight, vec3 } from '../core/math';
import { createRng, type Rng } from '../core/rng';
import { loadGameData, type GameData } from '../data';
import { SpatialHash } from './spatialHash';
import { tickMonstersAi } from './systems/ai';
import { tickEntityStatesAndMovement } from './systems/movement';
import { bufferPlayerInputs, tickPlayerSkills } from './systems/skills';
import type { ComboTracker, DummyDpsTracker, Entity, PlayerIntent } from './types';

export class SimWorld {
  public readonly data: GameData;
  public readonly rng: Rng;
  public readonly events = new EventQueue();
  public readonly hash = new SpatialHash(4);

  public entities: Entity[] = [];
  public player: Entity;
  public simTime = 0;
  public tickCount = 0;
  public kills = 0;

  public combo: ComboTracker = { hits: 0, totalDamage: 0, timer: 0, lastSkillName: '' };
  public dummyDps: DummyDpsTracker = { recentDamage: [], dps: 0 };

  private nextEntityId = 1;

  constructor(seed = 1337, populateDefaultArena = true) {
    this.data = loadGameData();
    this.rng = createRng(seed);
    this.player = this.createPlayer(0, 0);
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
      level: 10,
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
        hp: 2400,
        maxHp: 2400,
        sp: 200,
        maxSp: 200,
        stamina: 120,
        maxStamina: 120,
        ap: 145,
        dp: 65,
        accuracy: 85,
        evasion: 25,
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
    // 1 Training Dummy straight ahead of player
    this.spawnMonster('training_dummy', 0, -7);

    // Pack 1: 7 normal mobs to the north-west
    const pack1: [number, number][] = [
      [-14, -18], [-11, -20], [-16, -21], [-13, -23], [-17, -17], [-10, -17], [-15, -24],
    ];
    for (const [x, z] of pack1) this.spawnMonster('test_mob_lv5', x, z);

    // Pack 2: 7 normal mobs + 1 elite to the north-east
    const pack2: [number, number][] = [
      [14, -20], [17, -22], [12, -23], [16, -18], [19, -20], [13, -26], [18, -25],
    ];
    for (const [x, z] of pack2) this.spawnMonster('test_mob_lv5', x, z);
    this.spawnMonster('test_elite_lv8', 16, -23);
  }

  private buildIntent(input: InputFrame): PlayerIntent {
    const yaw = input.cameraYaw;
    // Camera forward in XZ when looking along yaw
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
    };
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

    // Player respawn if dead (press R or auto after 3s)
    if (this.player.combat.state === 'dead') {
      this.player.combat.stateTimer += dt;
      if (this.player.combat.stateTimer >= 3 || input.pressed.has('KeyR')) {
        this.player.stats.hp = this.player.stats.maxHp;
        this.player.stats.sp = this.player.stats.maxSp;
        this.player.stats.stamina = this.player.stats.maxStamina;
        this.player.pos = vec3(0, getTerrainHeight(0, 0), 0);
        this.player.combat.state = 'idle';
        this.player.combat.stateTimer = 0;
      }
    }

    // Quick heal potion on Key1
    if (input.pressed.has('Digit1') && this.player.combat.state !== 'dead') {
      this.player.stats.hp = Math.min(this.player.stats.maxHp, this.player.stats.hp + 900);
    }

    const intent = this.buildIntent(input);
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
    );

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
