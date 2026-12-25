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
  getItemEffectiveStats,
  getTotalWeight,
  type InventoryItem,
  type InventoryState,
} from '../sim/systems/inventory';

export type ActiveModal = 'none' | 'inventory' | 'shop' | 'enhance';

export interface ModalActions {
  close: () => void;
  setModal: (m: ActiveModal) => void;
  equip: (uid: number) => void;
  unequip: (slot: GearSlot) => void;
  usePotion: () => void;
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
  common: '#e2e8f0',
  uncommon: '#4ade80',
  rare: '#38bdf8',
  epic: '#c084fc',
};

export function Modals({
  active,
  inv,
  data,
  ap,
  dp,
  selectedEnhanceUid,
  lastEnhanceOutcome,
  statusMsg,
  actions,
}: {
  active: ActiveModal;
  inv: InventoryState;
  data: GameData;
  ap: number;
  dp: number;
  selectedEnhanceUid: number | null;
  lastEnhanceOutcome: EnhanceOutcome | null;
  statusMsg: string | null;
  actions: ModalActions;
}) {
  if (active === 'none') return null;

  const weight = getTotalWeight(inv, data);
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

  const btnStyle = (accent = '#334155') => ({
    pointerEvents: 'auto' as const,
    cursor: 'pointer',
    background: accent,
    color: '#f8fafc',
    border: '1px solid rgba(186,230,253,0.35)',
    borderRadius: '4px',
    padding: '5px 10px',
    fontSize: '12px',
    fontWeight: 700,
  });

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
        class="frost-panel"
        style={{
          width: '740px',
          maxWidth: '94vw',
          maxHeight: '84vh',
          display: 'flex',
          flexDirection: 'column',
          padding: '14px 16px',
          gap: '10px',
          overflow: 'hidden',
        }}
      >
        {/* Header tabs */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(186,230,253,0.2)', paddingBottom: '8px' }}>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button style={btnStyle(active === 'inventory' ? '#0284c7' : '#1e293b')} onClick={() => actions.setModal('inventory')}>
              กระเป๋า & เกียร์ [I]
            </button>
            <button style={btnStyle(active === 'shop' ? '#b45309' : '#1e293b')} onClick={() => actions.setModal('shop')}>
              ร้านค้าเมือง [B]
            </button>
            <button style={btnStyle(active === 'enhance' ? '#7c3aed' : '#1e293b')} onClick={() => actions.setModal('enhance')}>
              ตีบวก & ซ่อม [N]
            </button>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '13px', fontWeight: 800, color: '#e5c784' }}>
              {inv.silver.toLocaleString()} Silver
            </span>
            <button style={btnStyle('#0f766e')} onClick={actions.saveNow}>Save</button>
            <button style={btnStyle('#7f1d1d')} onClick={actions.resetSave}>Reset</button>
            <button style={btnStyle('#334155')} onClick={actions.close}>✕</button>
          </div>
        </div>

        {statusMsg && (
          <div style={{ padding: '6px 10px', background: 'rgba(14,165,233,0.18)', border: '1px solid rgba(56,189,248,0.4)', borderRadius: '4px', fontSize: '12px', color: '#bae6fd' }}>
            {statusMsg}
          </div>
        )}

        {/* INVENTORY & EQUIPMENT TAB */}
        {active === 'inventory' && (
          <div style={{ display: 'grid', gridTemplateColumns: '250px 1fr', gap: '12px', overflow: 'auto' }}>
            {/* Equipped */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ fontSize: '12px', fontWeight: 800, color: '#e5c784' }}>
                อุปกรณ์ที่ใส่ (AP {ap} · DP {dp} · GS {ap + dp})
              </div>
              {GEAR_SLOTS.map((slot) => {
                const eq = inv.equipped[slot];
                const def = eq ? data.itemById.get(eq.itemId) : null;
                const eff = eq && def ? getItemEffectiveStats(def, eq.enhanceLevel) : null;
                return (
                  <div
                    key={slot}
                    style={{
                      padding: '6px 8px',
                      background: 'rgba(15,23,42,0.75)',
                      border: '1px solid rgba(148,163,184,0.25)',
                      borderRadius: '4px',
                      fontSize: '11px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ color: '#94a3b8', textTransform: 'uppercase', fontSize: '10px' }}>{slot}</span>
                      {eq && (
                        <button style={{ ...btnStyle('#334155'), padding: '2px 6px', fontSize: '10px' }} onClick={() => actions.unequip(slot)}>
                          ถอด
                        </button>
                      )}
                    </div>
                    {eq && def && eff ? (
                      <>
                        <div style={{ fontWeight: 700, color: RARITY_COLOR[def.rarity] }}>
                          {formatEnhancePrefix(eq.enhanceLevel)}{def.name}
                        </div>
                        <div style={{ color: '#cbd5e1', fontSize: '10px' }}>
                          AP +{eff.ap} · DP +{eff.dp} · Dur {eq.durability}/100
                        </div>
                      </>
                    ) : (
                      <div style={{ color: '#475569' }}>— ว่าง —</div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Bag */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', overflowY: 'auto', maxHeight: '58vh' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 700 }}>
                <span>ช่องเก็บของ ({inv.items.length}/{inv.maxSlots})</span>
                <span style={{ color: weight > inv.maxWeight ? '#f87171' : '#94a3b8' }}>
                  น้ำหนัก {weight} / {inv.maxWeight} LT
                </span>
              </div>
              {inv.items.length === 0 && <div style={{ color: '#64748b', fontSize: '12px' }}>กระเป๋าว่าง</div>}
              {inv.items.map((it) => {
                const def = data.itemById.get(it.itemId);
                if (!def) return null;
                return (
                  <div
                    key={it.uid}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '6px 8px',
                      background: 'rgba(15,23,42,0.72)',
                      border: '1px solid rgba(148,163,184,0.2)',
                      borderRadius: '4px',
                      fontSize: '12px',
                    }}
                  >
                    <div>
                      <span style={{ fontWeight: 700, color: RARITY_COLOR[def.rarity] }}>
                        {formatEnhancePrefix(it.enhanceLevel)}{def.name}
                      </span>
                      {it.qty > 1 && <span style={{ color: '#fde047', marginLeft: '6px' }}>×{it.qty}</span>}
                      <div style={{ fontSize: '10px', color: '#94a3b8' }}>
                        {def.description} · ขายได้ {(def.sellPrice * it.qty).toLocaleString()} Silver
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      {def.category === 'gear' && (
                        <button style={btnStyle('#0284c7')} onClick={() => actions.equip(it.uid)}>ใส่</button>
                      )}
                      {def.category === 'consumable' && (
                        <button style={btnStyle('#15803d')} onClick={actions.usePotion}>ใช้</button>
                      )}
                      <button style={btnStyle('#475569')} onClick={() => actions.sellItem(it.uid)}>ขาย</button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TOWN SHOP TAB */}
        {active === 'shop' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', overflowY: 'auto', maxHeight: '60vh' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px', background: 'rgba(180,83,9,0.18)', border: '1px solid rgba(251,191,36,0.35)', borderRadius: '6px' }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: '13px', color: '#fde68a' }}>ขายของขยะทั้งหมด (Trash Loot)</div>
                <div style={{ fontSize: '11px', color: '#cbd5e1' }}>มูลค่าในกระเป๋าตอนนี้: <b>{trashValue.toLocaleString()} Silver</b></div>
              </div>
              <button style={btnStyle(trashValue > 0 ? '#b45309' : '#334155')} onClick={actions.sellAllTrash} disabled={trashValue <= 0}>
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
                <div>
                  <div style={{ fontWeight: 700, fontSize: '12px', color: RARITY_COLOR[def.rarity] }}>{def.name}</div>
                  <div style={{ fontSize: '10px', color: '#94a3b8' }}>
                    {def.description} · ราคา <b style={{ color: '#e5c784' }}>{def.buyPrice.toLocaleString()}</b> Silver
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '5px' }}>
                  <button style={btnStyle('#0369a1')} onClick={() => actions.buyItem(def.id, 1)}>ซื้อ ×1</button>
                  {def.stackable && (
                    <button style={btnStyle('#0f766e')} onClick={() => actions.buyItem(def.id, 5)}>×5</button>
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
                  style={{
                    ...btnStyle(activeGear?.uid === g.item.uid ? '#5b21b6' : '#1e293b'),
                    textAlign: 'left',
                    fontWeight: 600,
                    fontSize: '11px',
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
                      style={{ ...btnStyle('#7c3aed'), flex: 1, padding: '10px', fontSize: '14px' }}
                      onClick={() => actions.enhance(activeGear.uid)}
                      disabled={!nextTier}
                    >
                      ตีบวก → {nextTier ? nextTier.label : 'MAX'}
                    </button>
                    <button
                      style={{ ...btnStyle(repairCost > 0 ? '#0369a1' : '#334155'), padding: '10px 14px' }}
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
      </div>
    </div>
  );
}
