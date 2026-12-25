import type { GameData } from '../data';
import type { GearSlot } from '../data/schemas';
import {
  getEnhanceChance,
  getRequiredStoneId,
  getTierForTarget,
  type EnhanceOutcome,
} from '../sim/systems/enhancement';
import {
  countItem,
  formatEnhancePrefix,
  GEAR_SLOTS,
  type InventoryItem,
  type InventoryState,
} from '../sim/systems/inventory';
import type { LifeSkillsState } from '../sim/systems/lifeskills';
import { InventoryPanel, type PlayerStatsSummary } from './InventoryPanel';
import { getItemArtUrl } from './itemArt';
import { LifeSkillTab } from './LifeSkillModal';

export type ActiveModal = 'none' | 'inventory' | 'shop' | 'enhance' | 'life';

export interface ModalActions {
  close: () => void;
  setModal: (m: ActiveModal) => void;
  equip: (uid: number) => void;
  unequip: (slot: GearSlot) => void;
  usePotion: () => void;
  eatFood: (itemId: string) => void;
  startCraft: (recipeId: string, count: number) => void;
  cancelCraft: () => void;
  sellAllTrash: () => void;
  sellItem: (uid: number) => void;
  buyItem: (itemId: string, qty: number) => void;
  selectEnhanceUid: (uid: number) => void;
  enhance: (uid: number) => void;
  repair: (uid: number) => void;
  saveNow: () => void;
  resetSave: () => void;
}

const RARITY_COLOR: Record<string, string> = {
  common: '#38bdf8',
  uncommon: '#c084fc',
  rare: '#facc15',
  epic: '#ef4444',
};

export function Modals({
  active,
  inv,
  life,
  nearCookStation,
  data,
  stats,
  selectedEnhanceUid,
  lastEnhanceOutcome,
  statusMsg,
  actions,
}: {
  active: ActiveModal;
  inv: InventoryState;
  life: LifeSkillsState;
  nearCookStation: boolean;
  data: GameData;
  stats: PlayerStatsSummary;
  selectedEnhanceUid: number | null;
  lastEnhanceOutcome: EnhanceOutcome | null;
  statusMsg: string | null;
  actions: ModalActions;
}) {
  if (active === 'none') return null;

  const allGear: { item: InventoryItem; label: string; equipped: boolean }[] = [];
  for (const slot of GEAR_SLOTS) {
    const eq = inv.equipped[slot];
    if (eq) {
      const def = data.itemById.get(eq.itemId);
      if (def) allGear.push({ item: eq, label: `${formatEnhancePrefix(eq.enhanceLevel)}${def.name} [ใส่]`, equipped: true });
    }
  }
  for (const it of inv.items) {
    const def = data.itemById.get(it.itemId);
    if (def?.category === 'gear') {
      allGear.push({ item: it, label: `${formatEnhancePrefix(it.enhanceLevel)}${def.name}`, equipped: false });
    }
  }

  const activeGear = allGear.find((g) => g.item.uid === selectedEnhanceUid)?.item ?? allGear[0]?.item ?? null;
  const activeGearDef = activeGear ? data.itemById.get(activeGear.itemId) ?? null : null;
  const targetLv = activeGear ? activeGear.enhanceLevel + 1 : 1;
  const nextTier = activeGear ? getTierForTarget(data.enhancement, targetLv) : null;
  const enhanceChance = activeGear ? getEnhanceChance(data.enhancement, targetLv, inv.failstack) : 0;
  const reqStoneId = activeGearDef ? getRequiredStoneId(activeGearDef.enhanceGroup) : 'black_stone_weapon';
  const reqStoneDef = data.itemById.get(reqStoneId);
  const reqStoneCount = countItem(inv, reqStoneId);
  const repairCost = activeGear
    ? (data.enhancement.maxDurability - activeGear.durability) * data.enhancement.repairSilverPerDurability
    : 0;

  const trashValue = inv.items.reduce((sum, it) => {
    const def = data.itemById.get(it.itemId);
    return def?.category === 'trash' ? sum + def.sellPrice * it.qty : sum;
  }, 0);

  const shopItems = data.items.filter((i) => i.buyPrice > 0);

  const btnClass = 'rpg-btn';

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(5, 9, 16, 0.62)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'auto',
        zIndex: 50,
      }}
    >
      <div
        class="rpg-window"
        style={{
          width: '780px',
          maxWidth: '95vw',
          maxHeight: '86vh',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          overflow: 'hidden',
        }}
      >
        {/* Header tabs */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(205,169,98,0.35)', paddingBottom: '8px', flexWrap: 'wrap', gap: '6px' }}>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button class={btnClass} style={{ opacity: active === 'inventory' ? 1 : 0.72 }} onClick={() => actions.setModal('inventory')}>
              กระเป๋า & เกียร์ [I]
            </button>
            <button class={btnClass} style={{ opacity: active === 'shop' ? 1 : 0.72 }} onClick={() => actions.setModal('shop')}>
              ร้านค้าเมือง [B]
            </button>
            <button class={btnClass} style={{ opacity: active === 'enhance' ? 1 : 0.72 }} onClick={() => actions.setModal('enhance')}>
              ตีบวก & ซ่อม [N]
            </button>
            <button class={btnClass} style={{ opacity: active === 'life' ? 1 : 0.72 }} onClick={() => actions.setModal('life')}>
              Life Skill [L]
            </button>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span class="rpg-title" style={{ fontSize: '13px', fontWeight: 800, color: '#e5c47a' }}>
              {inv.silver.toLocaleString()} Silver
            </span>
            <button class={btnClass} onClick={actions.saveNow}>Save</button>
            <button class={btnClass} onClick={actions.resetSave}>Reset</button>
            <button class={btnClass} onClick={actions.close}>✕</button>
          </div>
        </div>

        {statusMsg && (
          <div style={{ padding: '6px 10px', background: 'rgba(14,165,233,0.18)', border: '1px solid rgba(56,189,248,0.4)', borderRadius: '4px', fontSize: '12px', color: '#bae6fd' }}>
            {statusMsg}
          </div>
        )}

        {/* INVENTORY & EQUIPMENT TAB (WoW/RO Paperdoll + Grid Bag Style) */}
        {active === 'inventory' && (
          <InventoryPanel inv={inv} data={data} stats={stats} actions={actions} />
        )}

        {/* TOWN SHOP TAB */}
        {active === 'shop' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', overflowY: 'auto', maxHeight: '60vh' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px', background: 'rgba(180,83,9,0.18)', border: '1px solid rgba(251,191,36,0.35)', borderRadius: '6px' }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: '13px', color: '#fde68a' }}>ขายของขยะทั้งหมด (Trash Loot)</div>
                <div style={{ fontSize: '11px', color: '#cbd5e1' }}>มูลค่าในกระเป๋าตอนนี้: <b>{trashValue.toLocaleString()} Silver</b></div>
              </div>
              <button class={btnClass} onClick={actions.sellAllTrash} disabled={trashValue <= 0}>
                ขายทั้งหมด (+{trashValue.toLocaleString()})
              </button>
            </div>

            <div style={{ fontSize: '12px', fontWeight: 800, color: '#bae6fd' }}>ซื้อไอเทมจากร้านค้าเมือง</div>
            {shopItems.map((def) => (
              <div
                key={def.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '7px 10px',
                  background: 'rgba(15,23,42,0.75)',
                  border: '1px solid rgba(148,163,184,0.2)',
                  borderRadius: '4px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div
                    style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '6px',
                      background: 'rgba(6, 10, 18, 0.85)',
                      border: `1.5px solid ${RARITY_COLOR[def.rarity]}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {getItemArtUrl(def) ? (
                      <img src={getItemArtUrl(def)!} alt={def.name} style={{ width: '32px', height: '32px', objectFit: 'contain' }} />
                    ) : (
                      <span style={{ fontSize: '18px' }}>📦</span>
                    )}
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '12px', color: RARITY_COLOR[def.rarity] }}>{def.name}</div>
                    <div style={{ fontSize: '10px', color: '#94a3b8' }}>
                      {def.description} · ราคา <b style={{ color: '#e5c784' }}>{def.buyPrice.toLocaleString()}</b> Silver
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '5px' }}>
                  <button class={btnClass} onClick={() => actions.buyItem(def.id, 1)}>ซื้อ ×1</button>
                  {def.stackable && (
                    <button class={btnClass} onClick={() => actions.buyItem(def.id, 5)}>×5</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ENHANCEMENT TAB (M5) */}
        {active === 'enhance' && (
          <div style={{ display: 'grid', gridTemplateColumns: '230px 1fr', gap: '12px' }}>
            {/* Gear selector */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', maxHeight: '56vh', overflowY: 'auto' }}>
              <div style={{ fontSize: '12px', fontWeight: 800, color: '#e5c784' }}>เลือกอุปกรณ์ที่จะตีบวก</div>
              {allGear.map((g) => (
                <button
                  key={g.item.uid}
                  class={btnClass}
                  style={{
                    height: 'auto',
                    lineHeight: '1.3',
                    padding: '6px 4px',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    opacity: activeGear?.uid === g.item.uid ? 1 : 0.72,
                  }}
                  onClick={() => actions.selectEnhanceUid(g.item.uid)}
                >
                  {g.label}
                  <div style={{ fontSize: '10px', color: '#94a3b8' }}>Dur {g.item.durability}/100</div>
                </button>
              ))}
            </div>

            {/* Enhancement forge panel */}
            <div style={{ padding: '12px', background: 'rgba(15,23,42,0.8)', border: '1px solid rgba(167,139,250,0.35)', borderRadius: '6px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {activeGear && activeGearDef ? (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: '16px', fontWeight: 900, color: RARITY_COLOR[activeGearDef.rarity] }}>
                        {formatEnhancePrefix(activeGear.enhanceLevel)}{activeGearDef.name}
                      </div>
                      <div style={{ fontSize: '11px', color: '#94a3b8' }}>
                        เป้าหมายถัดไป: <b style={{ color: '#fde047' }}>{nextTier ? nextTier.label : 'MAX (PEN)'}</b>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '11px', color: '#94a3b8' }}>Failstack</div>
                      <div style={{ fontSize: '22px', fontWeight: 900, color: '#fb923c' }}>+{inv.failstack}</div>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '12px' }}>
                    <div style={{ padding: '8px', background: 'rgba(6,10,18,0.8)', borderRadius: '4px' }}>
                      <div style={{ color: '#94a3b8', fontSize: '10px' }}>โอกาสสำเร็จ</div>
                      <div style={{ fontSize: '20px', fontWeight: 900, color: enhanceChance >= 0.5 ? '#4ade80' : '#fbbf24' }}>
                        {nextTier ? `${(enhanceChance * 100).toFixed(1)}%` : '—'}
                      </div>
                    </div>
                    <div style={{ padding: '8px', background: 'rgba(6,10,18,0.8)', borderRadius: '4px' }}>
                      <div style={{ color: '#94a3b8', fontSize: '10px' }}>วัสดุที่ใช้</div>
                      <div style={{ fontSize: '12px', fontWeight: 700, color: reqStoneCount > 0 ? '#bae6fd' : '#f87171' }}>
                        {reqStoneDef?.name} (มี {reqStoneCount})
                      </div>
                    </div>
                  </div>

                  <div style={{ fontSize: '11px', color: '#cbd5e1' }}>
                    Durability: <b style={{ color: activeGear.durability <= 20 ? '#f87171' : '#4ade80' }}>{activeGear.durability} / {data.enhancement.maxDurability}</b>
                    {nextTier?.downgradeOnFail && (
                      <span style={{ color: '#f87171', marginLeft: '10px', fontWeight: 700 }}>⚠ หากล้มเหลวระดับจะลดลง 1 ขั้น!</span>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      class={btnClass}
                      style={{ flex: 1, height: '40px', fontSize: '14px' }}
                      onClick={() => actions.enhance(activeGear.uid)}
                      disabled={!nextTier}
                    >
                      ตีบวก → {nextTier ? nextTier.label : 'MAX'}
                    </button>
                    <button
                      class={btnClass}
                      style={{ height: '40px' }}
                      onClick={() => actions.repair(activeGear.uid)}
                      disabled={repairCost <= 0}
                    >
                      ซ่อม ({repairCost.toLocaleString()} Silver)
                    </button>
                  </div>

                  {lastEnhanceOutcome && (
                    <div
                      style={{
                        padding: '8px 10px',
                        borderRadius: '4px',
                        fontSize: '12px',
                        fontWeight: 700,
                        background: !lastEnhanceOutcome.ok
                          ? 'rgba(185,28,28,0.28)'
                          : lastEnhanceOutcome.success
                            ? 'rgba(21,128,61,0.32)'
                            : 'rgba(194,65,12,0.32)',
                        color: lastEnhanceOutcome.success ? '#86efac' : '#fde68a',
                      }}
                    >
                      {!lastEnhanceOutcome.ok
                        ? lastEnhanceOutcome.reason
                        : lastEnhanceOutcome.success
                          ? `★ ตีบวกสำเร็จ! ได้ ${lastEnhanceOutcome.label}`
                          : `✗ ตีบวกล้มเหลว! Failstack → +${lastEnhanceOutcome.failstackAfter}, Dur → ${lastEnhanceOutcome.durabilityAfter}${lastEnhanceOutcome.downgraded ? ' (ระดับลดลง!)' : ''}`}
                    </div>
                  )}
                </>
              ) : (
                <div style={{ color: '#64748b' }}>ไม่มีอุปกรณ์ให้ตีบวก</div>
              )}
            </div>
          </div>
        )}

        {/* LIFE SKILLS TAB (M6) */}
        {active === 'life' && (
          <LifeSkillTab
            life={life}
            inv={inv}
            data={data}
            nearCookStation={nearCookStation}
            onStartCraft={actions.startCraft}
            onCancelCraft={actions.cancelCraft}
          />
        )}
      </div>
    </div>
  );
}
