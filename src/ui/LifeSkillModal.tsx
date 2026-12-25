import type { GameData } from '../data';
import type { LifeSkillId, RecipeDef } from '../data/schemas';
import { countItem, type InventoryState } from '../sim/systems/inventory';
import {
  getLifeRankName,
  getMaxCraftable,
  LIFE_SKILL_IDS,
  type LifeSkillsState,
} from '../sim/systems/lifeskills';

const SKILL_LABEL: Record<LifeSkillId, string> = {
  gathering: 'Gathering (เก็บของ)',
  fishing: 'Fishing (ตกปลา)',
  processing: 'Processing (แปรรูป)',
  cooking: 'Cooking (ทำอาหาร)',
};

function RecipeCard({
  recipe,
  inv,
  data,
  disabled,
  onCraft,
}: {
  recipe: RecipeDef;
  inv: InventoryState;
  data: GameData;
  disabled: boolean;
  onCraft: (recipeId: string, count: number) => void;
}) {
  const maxBatch = getMaxCraftable(inv, recipe);
  const outDef = data.itemById.get(recipe.output.itemId);
  const canCraft = !disabled && maxBatch > 0;

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '7px 10px',
        background: 'rgba(15,23,42,0.78)',
        border: '1px solid rgba(148,163,184,0.22)',
        borderRadius: '4px',
        gap: '8px',
      }}
    >
      <div>
        <div style={{ fontWeight: 700, fontSize: '12px', color: '#f8fafc' }}>
          {recipe.name}{' '}
          <span style={{ color: '#94a3b8', fontWeight: 400, fontSize: '10.5px' }}>
            ({recipe.craftSec}s · +{recipe.xp} XP)
          </span>
        </div>
        <div style={{ fontSize: '10.5px', color: '#cbd5e1', marginTop: '2px' }}>
          ใช้:{' '}
          {recipe.inputs.map((inp, idx) => {
            const def = data.itemById.get(inp.itemId);
            const have = countItem(inv, inp.itemId);
            const enough = have >= inp.qty;
            return (
              <span key={inp.itemId} style={{ color: enough ? '#86efac' : '#f87171', marginRight: '8px' }}>
                {idx > 0 ? '+ ' : ''}
                {def?.name ?? inp.itemId} {have}/{inp.qty}
              </span>
            );
          })}
        </div>
        {outDef?.description && (
          <div style={{ fontSize: '10px', color: '#94a3b8', marginTop: '1px' }}>{outDef.description}</div>
        )}
      </div>
      <div style={{ display: 'flex', gap: '4px', flexShrink: 0 }}>
        <button class="rpg-btn" disabled={!canCraft} onClick={() => onCraft(recipe.id, 1)}>
          ×1
        </button>
        <button class="rpg-btn" disabled={!canCraft || maxBatch < 2} onClick={() => onCraft(recipe.id, Math.min(5, maxBatch))}>
          ×{Math.min(5, Math.max(2, maxBatch))}
        </button>
        <button class="rpg-btn" disabled={!canCraft} onClick={() => onCraft(recipe.id, maxBatch)}>
          ทั้งหมด ({maxBatch})
        </button>
      </div>
    </div>
  );
}

export function LifeSkillTab({
  life,
  inv,
  data,
  nearCookStation,
  onStartCraft,
  onCancelCraft,
}: {
  life: LifeSkillsState;
  inv: InventoryState;
  data: GameData;
  nearCookStation: boolean;
  onStartCraft: (recipeId: string, count: number) => void;
  onCancelCraft: () => void;
}) {
  const procRecipes = data.life.recipes.filter((r) => r.skill === 'processing');
  const cookRecipes = data.life.recipes.filter((r) => r.skill === 'cooking');
  const regenMin = Math.round(data.life.energy.regenIntervalSec / 60);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', overflowY: 'auto', maxHeight: '62vh' }}>
      {/* Energy & Skill Levels */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: '8px',
        }}
      >
        <div style={{ padding: '8px 10px', background: 'rgba(15,23,42,0.82)', border: '1px solid rgba(74,222,128,0.35)', borderRadius: '5px' }}>
          <div style={{ fontSize: '10px', color: '#94a3b8' }}>ENERGY (ฟื้น 1/{regenMin} นาที รวม offline)</div>
          <div style={{ fontSize: '18px', fontWeight: 900, color: '#4ade80' }}>
            {life.energy} / {life.maxEnergy}
          </div>
          <div style={{ fontSize: '10px', color: '#cbd5e1' }}>
            ใช้กับ Gathering ([R] ค้างที่แร่/ไม้/สมุนไพร)
          </div>
        </div>

        {LIFE_SKILL_IDS.map((id) => {
          const s = life.skills[id];
          const rank = getLifeRankName(s.level, data.life);
          const pct = Math.min(100, Math.round((s.xp / Math.max(1, s.xpToNext)) * 100));
          return (
            <div key={id} style={{ padding: '8px 10px', background: 'rgba(15,23,42,0.82)', border: '1px solid rgba(148,163,184,0.22)', borderRadius: '5px' }}>
              <div style={{ fontSize: '11px', fontWeight: 700, color: '#e5c47a' }}>{SKILL_LABEL[id]}</div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: '#f8fafc', margin: '2px 0' }}>
                {rank} Lv.{s.level}
              </div>
              <div class="rpg-bar-track" style={{ height: '5px' }}>
                <div class="rpg-bar-fill-tex rpg-bar-fill-xp" style={{ width: `${pct}%` }} />
              </div>
              <div style={{ fontSize: '9.5px', color: '#94a3b8', marginTop: '2px' }}>
                XP {s.xp} / {s.xpToNext}
              </div>
            </div>
          );
        })}
      </div>

      {/* Active crafting progress */}
      {life.crafting && (
        <div
          style={{
            padding: '8px 12px',
            background: 'rgba(180,83,9,0.2)',
            border: '1px solid rgba(251,191,36,0.5)',
            borderRadius: '5px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: '12px', fontWeight: 700, color: '#fde68a', marginBottom: '4px' }}>
              กำลังคราฟ {life.crafting.recipeName} — เหลือ {life.crafting.remainingCount}/{life.crafting.totalCount} ชิ้น
            </div>
            <div class="rpg-bar-track" style={{ height: '7px' }}>
              <div
                class="rpg-bar-fill-tex rpg-bar-fill-xp"
                style={{ width: `${Math.min(100, (life.crafting.elapsed / life.crafting.duration) * 100)}%` }}
              />
            </div>
          </div>
          <button class="rpg-btn" onClick={onCancelCraft}>
            ยกเลิก
          </button>
        </div>
      )}

      {/* Processing */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <div style={{ fontSize: '12px', fontWeight: 800, color: '#bae6fd' }}>
          Processing — แปรรูปวัตถุดิบ (ทำได้ทุกที่)
        </div>
        {procRecipes.map((r) => (
          <RecipeCard key={r.id} recipe={r} inv={inv} data={data} disabled={false} onCraft={onStartCraft} />
        ))}
      </div>

      {/* Cooking */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '12px', fontWeight: 800, color: '#fdba74' }}>
            Cooking — ทำอาหารบัฟ (กดปุ่ม [2] เพื่อกินระหว่างฟาร์ม)
          </span>
          <span style={{ fontSize: '11px', fontWeight: 700, color: nearCookStation ? '#4ade80' : '#f87171' }}>
            {nearCookStation ? '✓ ใกล้กองไฟทำอาหาร' : '⚠ เดินไปที่กองไฟทำอาหาร (0, 19) ทางใต้เมือง'}
          </span>
        </div>
        {cookRecipes.map((r) => (
          <RecipeCard key={r.id} recipe={r} inv={inv} data={data} disabled={!nearCookStation} onCraft={onStartCraft} />
        ))}
      </div>
    </div>
  );
}
