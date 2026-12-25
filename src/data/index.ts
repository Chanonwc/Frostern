import { z } from 'zod';
import {
  DropTableSchema,
  EnhancementConfigSchema,
  ItemDefSchema,
  MonsterDefSchema,
  SkillDefSchema,
  TuningSchema,
  type DropTable,
  type EnhancementConfig,
  type ItemDef,
  type MonsterDef,
  type SkillDef,
  type Tuning,
} from './schemas';
import tuningRaw from './tuning.json';
import warriorSkillsRaw from './skills/warrior.json';
import monstersRaw from './monsters.json';
import itemsRaw from './items.json';
import dropTablesRaw from './dropTables.json';
import enhancementRaw from './enhancement.json';

export interface GameData {
  tuning: Tuning;
  skills: SkillDef[];
  skillById: Map<string, SkillDef>;
  monsters: MonsterDef[];
  monsterById: Map<string, MonsterDef>;
  items: ItemDef[];
  itemById: Map<string, ItemDef>;
  dropTables: Record<string, DropTable>;
  enhancement: EnhancementConfig;
}

export function loadGameData(): GameData {
  const tuning = TuningSchema.parse(tuningRaw);
  const skills = z.array(SkillDefSchema).parse(warriorSkillsRaw);
  const monsters = z.array(MonsterDefSchema).parse(monstersRaw);
  const items = z.array(ItemDefSchema).parse(itemsRaw);
  const dropTables = z.record(z.string(), DropTableSchema).parse(dropTablesRaw);
  const enhancement = EnhancementConfigSchema.parse(enhancementRaw);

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

  const itemById = new Map<string, ItemDef>();
  for (const it of items) {
    if (itemById.has(it.id)) throw new Error(`Duplicate item id: ${it.id}`);
    itemById.set(it.id, it);
  }

  // Cross-reference validation: every drop table entry must reference an existing item
  for (const [tableId, table] of Object.entries(dropTables)) {
    for (const entry of table.entries) {
      if (!itemById.has(entry.itemId)) {
        throw new Error(`Drop table "${tableId}" references missing item "${entry.itemId}"`);
      }
    }
  }

  // Every monster dropTable must exist
  for (const m of monsters) {
    if (m.dropTable && !dropTables[m.dropTable]) {
      throw new Error(`Monster "${m.id}" references missing dropTable "${m.dropTable}"`);
    }
  }

  return { tuning, skills, skillById, monsters, monsterById, items, itemById, dropTables, enhancement };
}
