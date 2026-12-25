import type { CcType, HitShape, LifeSkillId } from '../data/schemas';
import type { Vec3 } from './math';

export type AttackTag = 'crit' | 'back' | 'down' | 'air' | 'guarded' | 'miss';

export type GameEvent =
  | {
      type: 'hit';
      attackerId: number;
      targetId: number;
      pos: Vec3;
      damage: number;
      hitIndex: number;
      tags: AttackTag[];
      heavy: boolean;
    }
  | {
      type: 'hitbox_flash';
      pos: Vec3;
      facing: number;
      shape: HitShape;
      color: string;
      duration: number;
      isEnemy: boolean;
    }
  | {
      type: 'telegraph';
      entityId: number;
      pos: Vec3;
      facing: number;
      shape: HitShape;
      duration: number;
    }
  | {
      type: 'skill_start';
      entityId: number;
      skillId: string;
      skillName: string;
    }
  | {
      type: 'stance_swap';
      entityId: number;
      stance: 'main' | 'secondary';
    }
  | {
      type: 'dodge';
      entityId: number;
    }
  | {
      type: 'cc_applied';
      targetId: number;
      cc: CcType;
      pos: Vec3;
    }
  | {
      type: 'mob_death';
      entityId: number;
      pos: Vec3;
      name: string;
      defId: string;
    }
  | {
      type: 'loot';
      text: string;
      rarity: 'silver' | 'common' | 'uncommon' | 'rare' | 'epic';
    }
  | {
      type: 'level_up';
      level: number;
    }
  | {
      type: 'life_level_up';
      skill: LifeSkillId;
      level: number;
      rank: string;
    }
  | {
      type: 'notice';
      text: string;
      tone: 'info' | 'warn' | 'good';
    };

export class EventQueue {
  private items: GameEvent[] = [];

  push(ev: GameEvent): void {
    this.items.push(ev);
  }

  drain(): GameEvent[] {
    if (this.items.length === 0) return [];
    const out = this.items;
    this.items = [];
    return out;
  }
}
