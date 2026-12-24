import { z } from 'zod';
import {
  MonsterDefSchema,
  SkillDefSchema,
  TuningSchema,
  type MonsterDef,
  type SkillDef,
  type Tuning,
} from './schemas';
import tuningRaw from './tuning.json';
import warriorSkillsRaw from './skills/warrior.json';
import monstersRaw from './monsters.json';

export interface GameData {
  tuning: Tuning;
  skills: SkillDef[];
  skillById: Map<string, SkillDef>;
  monsters: MonsterDef[];
  monsterById: Map<string, MonsterDef>;
}

export function loadGameData(): GameData {
  const tuning = TuningSchema.parse(tuningRaw);
  const skills = z.array(SkillDefSchema).parse(warriorSkillsRaw);
  const monsters = z.array(MonsterDefSchema).parse(monstersRaw);

  const skillById = new Map<string, SkillDef>();
  for (const s of skills) {
    if (skillById.has(s.id)) throw new Error(`Duplicate skill id: ${s.id}`);
    skillById.set(s.id, s);
  }

  const monsterById = new Map<string, MonsterDef>();
  for (const m of monsters) {
    if (monsterById.has(m.id)) throw new Error(`Duplicate monster id: ${m.id}`);
    monsterById.set(m.id, m);
  }

  return { tuning, skills, skillById, monsters, monsterById };
}
