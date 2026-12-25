import type { CcType, MonsterDef, ProtectionType } from '../data/schemas';
import type { Vec3 } from '../core/math';

export type ActionState =
  | 'idle'
  | 'move'
  | 'sprint'
  | 'jump'
  | 'dodge'
  | 'skill'
  | 'hitstun'
  | 'knockback'
  | 'knockdown'
  | 'stun'
  | 'float'
  | 'getup'
  | 'dead';

export interface Stats {
  hp: number;
  maxHp: number;
  sp: number;
  maxSp: number;
  stamina: number;
  maxStamina: number;
  ap: number;
  dp: number;
  accuracy: number;
  evasion: number;
  critRate: number;
  moveSpeed: number;
}

export interface BufferedInput {
  key: string;
  held: ReadonlySet<string>;
  age: number;
}

export interface CombatState {
  state: ActionState;
  stance: 'main' | 'secondary';
  skillId: string | null;
  skillTime: number;
  firedHitIndices: number[];
  stateTimer: number;
  protection: ProtectionType;
  dodgeDir: Vec3;
  cooldowns: Map<string, number>;
  ccImmunity: Map<CcType, number>;
  inputBuffer: BufferedInput[];
  flashTicks: number;
  lastSkillName: string;
  pose: string;
  poseTime: number;
}

export type AiBehavior = 'idle' | 'chase' | 'telegraph' | 'attack' | 'recover' | 'return';

export interface AiState {
  defId: string;
  behavior: AiBehavior;
  spawnPos: Vec3;
  targetId: number | null;
  attackIndex: number;
  timer: number;
  hitFired: boolean;
  cooldowns: number[];
  respawnTimer: number;
}

export interface Entity {
  id: number;
  kind: 'player' | 'monster';
  name: string;
  level: number;
  tier: 'player' | 'normal' | 'elite' | 'dummy';
  color: string;
  pos: Vec3;
  prevPos: Vec3;
  vel: Vec3;
  facing: number;
  prevFacing: number;
  radius: number;
  height: number;
  grounded: boolean;
  team: number;
  freezeTicks: number;
  stats: Stats;
  combat: CombatState;
  ai?: AiState;
  monsterDef?: MonsterDef;
}

export interface ComboTracker {
  hits: number;
  totalDamage: number;
  timer: number;
  lastSkillName: string;
}

export interface DummyDpsTracker {
  recentDamage: { time: number; amount: number }[];
  dps: number;
}

export interface PlayerIntent {
  moveX: number;
  moveZ: number;
  sprint: boolean;
  jump: boolean;
  dodge: boolean;
  dodgeDirX: number;
  dodgeDirZ: number;
  swapStance: boolean;
  cameraYaw: number;
  aimYaw?: number | null;
}
