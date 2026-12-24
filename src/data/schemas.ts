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

export type HitShape = z.infer<typeof HitShapeSchema>;
export type CcType = z.infer<typeof CcTypeSchema>;
export type ProtectionType = z.infer<typeof ProtectionTypeSchema>;
export type SkillHit = z.infer<typeof SkillHitSchema>;
export type SkillDef = z.infer<typeof SkillDefSchema>;
export type MonsterAttack = z.infer<typeof MonsterAttackSchema>;
export type MonsterDef = z.infer<typeof MonsterDefSchema>;
export type Tuning = z.infer<typeof TuningSchema>;
