import { z } from 'zod';

export const HitShapeSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('arc'), radius: z.number().positive(), angleDeg: z.number().positive() }),
  z.object({ type: z.literal('circle'), radius: z.number().positive() }),
  z.object({ type: z.literal('line'), length: z.number().positive(), width: z.number().positive() }),
  z.object({ type: z.literal('ring'), innerRadius: z.number().nonnegative(), outerRadius: z.number().positive() }),
]);

export const CcTypeSchema = z.enum(['hitstun', 'knockback', 'knockdown', 'stun', 'float']);

export const ProtectionTypeSchema = z.enum(['none', 'superArmor', 'forwardGuard', 'iframe']);

export const SkillHitSchema = z.object({
  at: z.number().nonnegative(),
  shape: HitShapeSchema,
  damagePct: z.number().positive(),
  hitCount: z.number().int().positive(),
  maxTargets: z.number().int().positive(),
  cc: z.object({ type: CcTypeSchema, duration: z.number().positive() }).nullable(),
  hitstop: z.number().nonnegative(),
  knockback: z.number().nonnegative(),
});

export const SkillDefSchema = z.object({
  id: z.string().regex(/^[a-z0-9_]+$/),
  name: z.string().min(1),
  stance: z.enum(['main', 'secondary', 'any']).default('main'),
  input: z.object({
    keys: z.array(z.string()).min(1),
    hold: z.array(z.string()).default([]),
    context: z.enum(['ground', 'air', 'any']).default('ground'),
  }),
  altInput: z
    .object({
      keys: z.array(z.string()).min(1),
      hold: z.array(z.string()).default([]),
    })
    .optional(),
  chainFrom: z
    .array(
      z.object({
        skill: z.string(),
        window: z.tuple([z.number().nonnegative(), z.number().positive()]),
      }),
    )
    .default([]),
  cost: z.object({
    sp: z.number().nonnegative().default(0),
    stamina: z.number().nonnegative().default(0),
  }),
  cooldown: z.number().nonnegative(),
  duration: z.number().positive(),
  cancelWindow: z.tuple([z.number().nonnegative(), z.number().positive()]),
  cancelInto: z.array(z.string()).default(['any']),
  dodgeCancel: z.boolean().default(false),
  protection: z
    .array(
      z.object({
        type: ProtectionTypeSchema,
        from: z.number().nonnegative(),
        to: z.number().positive(),
      }),
    )
    .default([]),
  rootMotion: z
    .object({
      forward: z.number(),
      from: z.number().nonnegative(),
      to: z.number().positive(),
    })
    .optional(),
  hits: z.array(SkillHitSchema).min(1),
  pose: z.string(),
  color: z.string().default('#38bdf8'),
});

export const MonsterAttackSchema = z.object({
  id: z.string().regex(/^[a-z0-9_]+$/),
  telegraph: z.number().positive(),
  duration: z.number().positive(),
  hitAt: z.number().positive(),
  range: z.number().positive(),
  cooldown: z.number().positive(),
  shape: HitShapeSchema,
  damagePct: z.number().positive(),
  cc: z.object({ type: CcTypeSchema, duration: z.number().positive() }).nullable(),
  knockback: z.number().nonnegative(),
});

export const MonsterDefSchema = z.object({
  id: z.string().regex(/^[a-z0-9_]+$/),
  name: z.string().min(1),
  level: z.number().int().positive(),
  tier: z.enum(['normal', 'elite', 'dummy']),
  radius: z.number().positive(),
  height: z.number().positive(),
  color: z.string(),
  xp: z.number().nonnegative().default(0),
  dropTable: z.string().nullable().default(null),
  stats: z.object({
    maxHp: z.number().positive(),
    ap: z.number().nonnegative(),
    dp: z.number().nonnegative(),
    accuracy: z.number().nonnegative(),
    evasion: z.number().nonnegative(),
    moveSpeed: z.number().nonnegative(),
  }),
  aggroRadius: z.number().nonnegative(),
  leashRadius: z.number().positive(),
  packAlertRadius: z.number().nonnegative(),
  ccResist: z.number().min(0).max(1),
  attacks: z.array(MonsterAttackSchema),
});

export const TuningSchema = z.object({
  tickRate: z.number().int().positive(),
  inputBufferSec: z.number().positive(),
  comboResetSec: z.number().positive(),
  critMultiplier: z.number().positive(),
  backAttackMultiplier: z.number().positive(),
  downAttackMultiplier: z.number().positive(),
  airAttackMultiplier: z.number().positive(),
  dodgeDurationSec: z.number().positive(),
  dodgeIframeEndSec: z.number().positive(),
  dodgeDistance: z.number().positive(),
  dodgeStaminaCost: z.number().nonnegative(),
  sprintSpeedMultiplier: z.number().positive(),
  sprintStaminaPerSec: z.number().nonnegative(),
  staminaRegenPerSec: z.number().nonnegative(),
  spRegenPerSec: z.number().nonnegative(),
  ccImmunitySec: z.number().nonnegative(),
  getupDurationSec: z.number().positive(),
});

export const GearSlotSchema = z.enum(['weapon', 'offhand', 'armor', 'helm', 'ring']);

export const GearStatsSchema = z.object({
  ap: z.number().nonnegative(),
  dp: z.number().nonnegative(),
  accuracy: z.number().nonnegative(),
  evasion: z.number().nonnegative(),
});

export const FoodBuffSchema = z.object({
  group: z.string().min(1),
  durationSec: z.number().positive(),
  ap: z.number().default(0),
  dp: z.number().default(0),
  critRate: z.number().default(0),
  moveSpeedPct: z.number().default(0),
});

export const ItemDefSchema = z.object({
  id: z.string().regex(/^[a-z0-9_]+$/),
  name: z.string().min(1),
  category: z.enum(['trash', 'consumable', 'material', 'gear', 'food']),
  buff: FoodBuffSchema.optional(),
  rarity: z.enum(['common', 'uncommon', 'rare', 'epic']),
  stackable: z.boolean(),
  weight: z.number().nonnegative(),
  sellPrice: z.number().nonnegative(),
  buyPrice: z.number().nonnegative(),
  description: z.string(),
  healAmount: z.number().positive().optional(),
  slot: GearSlotSchema.optional(),
  enhanceGroup: z.enum(['weapon', 'armor']).optional(),
  baseStats: GearStatsSchema.optional(),
  perEnhance: GearStatsSchema.optional(),
});

export const DropEntrySchema = z.object({
  itemId: z.string().regex(/^[a-z0-9_]+$/),
  chance: z.number().min(0).max(1),
  min: z.number().int().positive(),
  max: z.number().int().positive(),
});

export const DropTableSchema = z.object({
  silverMin: z.number().nonnegative(),
  silverMax: z.number().nonnegative(),
  entries: z.array(DropEntrySchema),
});

export const EnhancementTierSchema = z.object({
  targetLevel: z.number().int().min(1).max(20),
  label: z.string(),
  baseChance: z.number().min(0).max(1),
  perFailstack: z.number().nonnegative(),
  failstackGain: z.number().int().nonnegative(),
  durabilityLoss: z.number().int().nonnegative(),
  downgradeOnFail: z.boolean(),
});

export const EnhancementConfigSchema = z.object({
  maxChance: z.number().min(0).max(1),
  maxDurability: z.number().int().positive(),
  repairSilverPerDurability: z.number().nonnegative(),
  tiers: z.array(EnhancementTierSchema).min(1),
});

export const LifeSkillIdSchema = z.enum(['gathering', 'fishing', 'processing', 'cooking']);

const ItemQtySchema = z.object({
  itemId: z.string().regex(/^[a-z0-9_]+$/),
  qty: z.number().int().positive(),
});

export const GatherYieldSchema = z.object({
  itemId: z.string().regex(/^[a-z0-9_]+$/),
  chance: z.number().min(0).max(1),
  min: z.number().int().positive(),
  max: z.number().int().positive(),
  rare: z.boolean().default(false),
});

export const GatherNodeDefSchema = z.object({
  id: z.string().regex(/^[a-z0-9_]+$/),
  name: z.string().min(1),
  kind: z.enum(['ore', 'tree', 'herb']),
  x: z.number(),
  z: z.number(),
  gatherSec: z.number().positive(),
  energyCost: z.number().int().nonnegative(),
  respawnSec: z.number().positive(),
  xp: z.number().nonnegative(),
  yields: z.array(GatherYieldSchema).min(1),
});

export const RecipeDefSchema = z.object({
  id: z.string().regex(/^[a-z0-9_]+$/),
  name: z.string().min(1),
  skill: z.enum(['processing', 'cooking']),
  inputs: z.array(ItemQtySchema).min(1),
  output: ItemQtySchema,
  craftSec: z.number().positive(),
  xp: z.number().nonnegative(),
});

export const LifeSkillConfigSchema = z.object({
  energy: z.object({
    max: z.number().int().positive(),
    regenIntervalSec: z.number().positive(),
  }),
  interactRange: z.number().positive(),
  stationRange: z.number().positive(),
  skillLevels: z.object({
    xpBase: z.number().positive(),
    xpExponent: z.number().positive(),
    maxLevel: z.number().int().positive(),
    rareBonusPerLevel: z.number().nonnegative(),
  }),
  ranks: z.array(z.object({ name: z.string(), minLevel: z.number().int().positive() })).min(1),
  gatherNodes: z.array(GatherNodeDefSchema).min(1),
  fishingSpots: z.array(z.object({ id: z.string(), name: z.string(), x: z.number(), z: z.number(), radius: z.number().positive() })).min(1),
  fishing: z.object({
    biteMinSec: z.number().positive(),
    biteMaxSec: z.number().positive(),
    reactSec: z.number().positive(),
    cursorSpeed: z.number().positive(),
    zoneWidth: z.number().positive().max(0.8),
    perfectWidth: z.number().positive(),
    resultSec: z.number().positive(),
    xp: z.number().nonnegative(),
    commonCatch: z.string(),
    rareCatch: z.string(),
    rareChance: z.number().min(0).max(1),
    perfectRareBonus: z.number().min(0).max(1),
  }),
  cookingStations: z.array(z.object({ id: z.string(), name: z.string(), x: z.number(), z: z.number() })).min(1),
  recipes: z.array(RecipeDefSchema).min(1),
});

export type FoodBuff = z.infer<typeof FoodBuffSchema>;
export type LifeSkillId = z.infer<typeof LifeSkillIdSchema>;
export type GatherNodeDef = z.infer<typeof GatherNodeDefSchema>;
export type RecipeDef = z.infer<typeof RecipeDefSchema>;
export type LifeSkillConfig = z.infer<typeof LifeSkillConfigSchema>;
export type HitShape = z.infer<typeof HitShapeSchema>;
export type CcType = z.infer<typeof CcTypeSchema>;
export type ProtectionType = z.infer<typeof ProtectionTypeSchema>;
export type SkillHit = z.infer<typeof SkillHitSchema>;
export type SkillDef = z.infer<typeof SkillDefSchema>;
export type MonsterAttack = z.infer<typeof MonsterAttackSchema>;
export type MonsterDef = z.infer<typeof MonsterDefSchema>;
export type Tuning = z.infer<typeof TuningSchema>;
export type GearSlot = z.infer<typeof GearSlotSchema>;
export type GearStats = z.infer<typeof GearStatsSchema>;
export type ItemDef = z.infer<typeof ItemDefSchema>;
export type DropTable = z.infer<typeof DropTableSchema>;
export type EnhancementTier = z.infer<typeof EnhancementTierSchema>;
export type EnhancementConfig = z.infer<typeof EnhancementConfigSchema>;
