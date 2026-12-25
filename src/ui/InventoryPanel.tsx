import { useState } from 'preact/hooks';
import type { GameData } from '../data';
import type { GearSlot, ItemDef } from '../data/schemas';
import {
  formatEnhancePrefix,
  getItemEffectiveStats,
  getTotalWeight,
  type InventoryItem,
  type InventoryState,
} from '../sim/systems/inventory';
import type { ModalActions } from './Modals';
import { getItemArtUrl, getRarityStyle } from './itemArt';

export interface PlayerStatsSummary {
  level: number;
  stance: 'main' | 'secondary';
  hp: number;
  maxHp: number;
  sp: number;
  maxSp: number;
  ap: number;
  dp: number;
  accuracy: number;
  evasion: number;
  critRate: number;
  energy: number;
  maxEnergy: number;
}

function getItemGlyph(def: ItemDef): string {
  if (def.category === 'gear') {
    if (def.slot === 'weapon') return '⚔️';
    if (def.slot === 'offhand') return '🛡️';
    if (def.slot === 'armor') return '👘';
    if (def.slot === 'helm') return '🎀';
    if (def.slot === 'ring') return '💍';
    return '🗡️';
  }
  if (def.category === 'consumable') return '🧪';
  if (def.category === 'food') return '🍲';
  if (def.category === 'material') return def.id.includes('stone') ? '💎' : '🌿';
  return '📦';
}

const EQUIP_SLOTS: { slot: GearSlot; label: string; icon: string }[] = [
  { slot: 'helm', label: 'ศีรษะ', icon: '🎀' },
  { slot: 'armor', label: 'ชุดเกราะ', icon: '👘' },
  { slot: 'weapon', label: 'อาวุธหลัก', icon: '⚔️' },
  { slot: 'offhand', label: 'อาวุธรอง', icon: '🛡️' },
  { slot: 'ring', label: 'เครื่องประดับ', icon: '💍' },
];

type BagFilter = 'all' | 'gear' | 'consumable' | 'material';

export function InventoryPanel({
  inv,
  data,
  stats,
  actions,
}: {
  inv: InventoryState;
  data: GameData;
  stats: PlayerStatsSummary;
  actions: ModalActions;
}) {
  const [selectedUid, setSelectedUid] = useState<number | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<GearSlot | null>(null);
  const [filter, setFilter] = useState<BagFilter>('all');

  const heroGender = localStorage.getItem('frostern_hero_gender') === 'male' ? 'male' : 'female';
  const weight = getTotalWeight(inv, data);
  const gs = Math.round(stats.ap + stats.dp);

  // Filtered bag items (RO / Dragon Nest category tabs!)
  const filteredItems = inv.items.filter((it) => {
    const def = data.itemById.get(it.itemId);
    if (!def) return false;
    if (filter === 'all') return true;
    if (filter === 'gear') return def.category === 'gear';
    if (filter === 'consumable') return def.category === 'consumable' || def.category === 'food';
    return def.category === 'material' || def.category === 'trash';
  });

  const bagSlots: (InventoryItem | null)[] = Array.from({ length: 30 }, (_, i) => filteredItems[i] ?? null);

  let inspectedItem: InventoryItem | null = null;
  let inspectedFromSlot: GearSlot | null = null;
  if (selectedSlot && inv.equipped[selectedSlot]) {
    inspectedItem = inv.equipped[selectedSlot];
    inspectedFromSlot = selectedSlot;
  } else if (selectedUid !== null) {
    inspectedItem = inv.items.find((it) => it.uid === selectedUid) ?? null;
  }
  const inspectedDef = inspectedItem ? data.itemById.get(inspectedItem.itemId) ?? null : null;
  const inspectedEff = inspectedItem && inspectedDef ? getItemEffectiveStats(inspectedDef, inspectedItem.enhanceLevel) : null;

  const dnWindow: Record<string, string | number> = {
    background: 'linear-gradient(180deg, rgba(14, 22, 36, 0.96) 0%, rgba(8, 13, 22, 0.98) 100%)',
    border: '1.5px solid rgba(56, 189, 248, 0.45)',
    borderRadius: '10px',
    boxShadow: '0 8px 28px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(186, 230, 253, 0.16)',
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '14px', alignItems: 'start' }}>
      {/* LEFT WINDOW: Dragon Nest-style Character Sheet + Vertical Right Gear Column */}
      <div style={{ ...dnWindow, padding: '12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(56,189,248,0.25)', paddingBottom: '7px', marginBottom: '10px' }}>
          <div>
            <div style={{ fontSize: '13.5px', fontWeight: 900, color: '#f8fafc' }}>Character</div>
            <div style={{ fontSize: '10.5px', color: '#7dd3fc' }}>
              Lv.{stats.level} · {stats.stance === 'main' ? 'Katana' : 'Odachi'} · GS {gs}
            </div>
          </div>
          <span style={{ fontSize: '11px', fontWeight: 800, color: '#fbbf24', background: 'rgba(251,191,36,0.12)', border: '1px solid rgba(251,191,36,0.4)', borderRadius: '6px', padding: '2px 8px' }}>
            FS +{inv.failstack}
          </span>
        </div>

        {/* Center-Left Hero Preview + Right Vertical Gear Socket Column (Dragon Nest layout!) */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 56px', gap: '10px', marginBottom: '10px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div
              style={{
                height: '164px',
                borderRadius: '8px',
                background: 'radial-gradient(circle at 50% 60%, rgba(56, 189, 248, 0.18) 0%, rgba(8, 13, 22, 0.9) 75%)',
                border: '1px solid rgba(148, 163, 184, 0.22)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                position: 'relative',
              }}
            >
              <img
                src={
                  inv.equipped.armor
                    ? heroGender === 'male'
                      ? '/assets/2d/hero_male.png'
                      : '/assets/2d/hero_female.png'
                    : heroGender === 'male'
                      ? '/assets/2d/hero_male_novice.png'
                      : '/assets/2d/hero_female_novice.png'
                }
                alt="Character"
                style={{ height: '148px', width: 'auto', objectFit: 'contain', filter: 'drop-shadow(0 6px 10px rgba(0,0,0,0.65))' }}
              />
              {inv.equipped.helm && (() => {
                const hd = data.itemById.get(inv.equipped.helm!.itemId)!;
                const rs = getRarityStyle(hd.rarity);
                return (
                  <img
                    src={getItemArtUrl(hd) ?? '/assets/2d/item_helm_kitsune.png'}
                    alt="Helm"
                    style={{ position: 'absolute', top: '6px', left: '42%', width: '38px', height: '38px', objectFit: 'contain', filter: `drop-shadow(0 0 8px ${rs.color})` }}
                  />
                );
              })()}
              {inv.equipped.weapon && !inv.equipped.armor && (() => {
                const wd = data.itemById.get(inv.equipped.weapon!.itemId)!;
                const rs = getRarityStyle(wd.rarity);
                return (
                  <img
                    src={getItemArtUrl(wd) ?? '/assets/2d/item_wpn_katana.png'}
                    alt="Weapon"
                    style={{ position: 'absolute', top: '34%', right: '18%', width: '68px', height: '68px', objectFit: 'contain', filter: `drop-shadow(0 0 10px ${rs.color})` }}
                  />
                );
              })()}
            </div>

            {/* Dragon Nest Clean Stats Info Table */}
            <div
              style={{
                background: 'rgba(6, 10, 18, 0.72)',
                border: '1px solid rgba(148, 163, 184, 0.2)',
                borderRadius: '6px',
                padding: '7px 9px',
                fontSize: '11px',
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '4px 10px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#94a3b8' }}>HP</span><b style={{ color: '#4ade80' }}>{Math.round(stats.maxHp)}</b></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#94a3b8' }}>SP</span><b style={{ color: '#38bdf8' }}>{Math.round(stats.maxSp)}</b></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#94a3b8' }}>AP</span><b style={{ color: '#f87171' }}>{stats.ap}</b></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#94a3b8' }}>DP</span><b style={{ color: '#60a5fa' }}>{stats.dp}</b></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#94a3b8' }}>Crit</span><b style={{ color: '#fbbf24' }}>{Math.round(stats.critRate * 100)}%</b></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#94a3b8' }}>Acc/Eva</span><b style={{ color: '#e2e8f0' }}>{stats.accuracy}/{stats.evasion}</b></div>
            </div>
          </div>

          {/* Vertical Equipment Socket Column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {EQUIP_SLOTS.map(({ slot, label, icon }) => {
              const item = inv.equipped[slot];
              const def = item ? data.itemById.get(item.itemId) : null;
              const rs = def ? getRarityStyle(def.rarity) : null;
              const isSelected = selectedSlot === slot;
              const borderCol = isSelected ? '#ffffff' : rs ? rs.color : 'rgba(148, 163, 184, 0.25)';
              return (
                <button
                  key={slot}
                  title={def ? `${formatEnhancePrefix(item!.enhanceLevel)}${def.name} [ระดับ${rs!.label}]` : label}
                  onClick={() => {
                    setSelectedSlot(slot);
                    setSelectedUid(null);
                  }}
                  style={{
                    width: '52px',
                    height: '52px',
                    borderRadius: '7px',
                    background: rs ? rs.bg : 'rgba(6, 10, 18, 0.85)',
                    border: `2px solid ${borderCol}`,
                    boxShadow: rs ? `0 0 10px ${rs.glow}, inset 0 0 8px ${rs.glow}` : 'none',
                    cursor: 'pointer',
                    position: 'relative',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: 0,
                  }}
                >
                  {def && getItemArtUrl(def) ? (
                    <img src={getItemArtUrl(def)!} alt={def.name} style={{ width: '34px', height: '34px', objectFit: 'contain' }} />
                  ) : (
                    <span style={{ fontSize: '20px', opacity: def ? 1 : 0.35 }}>{def ? getItemGlyph(def) : icon}</span>
                  )}
                  {item && item.enhanceLevel > 0 && (
                    <span style={{ position: 'absolute', top: '2px', left: '3px', fontSize: '9px', fontWeight: 900, color: '#fde047', textShadow: '0 1px 2px #000' }}>
                      +{item.enhanceLevel}
                    </span>
                  )}
                  <span style={{ position: 'absolute', bottom: '1px', fontSize: '7.5px', color: '#94a3b8', fontWeight: 700 }}>{label.slice(0, 4)}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* RIGHT WINDOW: Dragon Nest + RO Category-Filtered Bag Grid + RPG Tooltip */}
      <div style={{ ...dnWindow, padding: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {/* Header + Category Filter Tabs */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', borderBottom: '1px solid rgba(56,189,248,0.25)', paddingBottom: '8px' }}>
          <div style={{ display: 'flex', gap: '5px' }}>
            {(
              [
                ['all', 'ทั้งหมด'],
                ['gear', 'เกียร์'],
                ['consumable', 'ยา/อาหาร'],
                ['material', 'วัตถุดิบ'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setFilter(key)}
                style={{
                  cursor: 'pointer',
                  padding: '4px 10px',
                  borderRadius: '6px',
                  fontSize: '11px',
                  fontWeight: 800,
                  border: `1px solid ${filter === key ? '#38bdf8' : 'rgba(148,163,184,0.28)'}`,
                  background: filter === key ? 'rgba(56, 189, 248, 0.22)' : 'rgba(15, 23, 42, 0.7)',
                  color: filter === key ? '#e0f2fe' : '#94a3b8',
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <div style={{ fontSize: '11px', color: '#94a3b8', display: 'flex', gap: '12px', alignItems: 'center' }}>
            <span>น้ำหนัก <b style={{ color: weight > inv.maxWeight ? '#f87171' : '#e2e8f0' }}>{weight.toFixed(1)}/{inv.maxWeight} LT</b></span>
            <span style={{ color: '#fbbf24', fontWeight: 900 }}>🪙 {inv.silver.toLocaleString()}</span>
          </div>
        </div>

        {/* 6x5 (30-Slot) Dark Beveled Square Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '6px' }}>
          {bagSlots.map((it, idx) => {
            const def = it ? data.itemById.get(it.itemId) : null;
            const rs = def ? getRarityStyle(def.rarity) : null;
            const isSelected = it !== null && selectedUid === it.uid && selectedSlot === null;
            const borderCol = isSelected ? '#ffffff' : rs ? rs.color : 'rgba(148, 163, 184, 0.16)';
            return (
              <button
                key={it ? it.uid : `empty-${idx}`}
                onClick={() => {
                  if (it) {
                    setSelectedUid(it.uid);
                    setSelectedSlot(null);
                  }
                }}
                style={{
                  aspectRatio: '1 / 1',
                  minHeight: '50px',
                  borderRadius: '7px',
                  background: rs ? rs.bg : 'rgba(6, 10, 18, 0.72)',
                  border: `2px solid ${borderCol}`,
                  boxShadow: rs ? `0 0 8px ${rs.glow}, inset 0 0 6px ${rs.glow}` : 'none',
                  cursor: it ? 'pointer' : 'default',
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 0,
                }}
              >
                {def && (getItemArtUrl(def) ? (
                  <img src={getItemArtUrl(def)!} alt={def.name} style={{ width: '36px', height: '36px', objectFit: 'contain' }} />
                ) : (
                  <span style={{ fontSize: '21px' }}>{getItemGlyph(def)}</span>
                ))}
                {it && it.enhanceLevel > 0 && (
                  <span style={{ position: 'absolute', top: '2px', left: '4px', fontSize: '9.5px', fontWeight: 900, color: '#fde047', textShadow: '0 1px 2px #000' }}>
                    +{it.enhanceLevel}
                  </span>
                )}
                {it && it.qty > 1 && (
                  <span style={{ position: 'absolute', bottom: '2px', right: '4px', fontSize: '10px', fontWeight: 900, color: '#f8fafc', textShadow: '0 1px 2px #000' }}>
                    {it.qty}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Sleek Dark-Glass RPG Item Tooltip & Actions */}
        <div
          style={{
            minHeight: '84px',
            borderRadius: '8px',
            background: 'rgba(6, 10, 18, 0.90)',
            border: `1.5px solid ${inspectedDef ? getRarityStyle(inspectedDef.rarity).color : 'rgba(148, 163, 184, 0.2)'}`,
            boxShadow: inspectedDef ? `0 0 12px ${getRarityStyle(inspectedDef.rarity).glow}` : 'none',
            padding: '10px 12px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          {inspectedItem && inspectedDef ? (
            <>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '13px', fontWeight: 900, color: getRarityStyle(inspectedDef.rarity).color }}>
                  {getItemGlyph(inspectedDef)} {formatEnhancePrefix(inspectedItem.enhanceLevel)}
                  {inspectedDef.name}{' '}
                  <span style={{ fontSize: '10px', padding: '1px 6px', borderRadius: '4px', border: `1px solid ${getRarityStyle(inspectedDef.rarity).color}`, marginLeft: '4px' }}>
                    ระดับ{getRarityStyle(inspectedDef.rarity).label}
                  </span>
                </div>
                <div style={{ fontSize: '10.5px', color: '#94a3b8', marginTop: '2px' }}>
                  {inspectedDef.category.toUpperCase()} · {inspectedDef.rarity.toUpperCase()}
                  {inspectedEff && inspectedEff.ap > 0 ? ` · AP +${inspectedEff.ap}` : ''}
                  {inspectedEff && inspectedEff.dp > 0 ? ` · DP +${inspectedEff.dp}` : ''}
                  {inspectedDef.category === 'gear' ? ` · DUR ${inspectedItem.durability}/100` : ''}
                </div>
                <div style={{ fontSize: '11px', color: '#cbd5e1', marginTop: '3px' }}>{inspectedDef.description}</div>
              </div>

              <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                {inspectedFromSlot ? (
                  <button
                    onClick={() => {
                      actions.unequip(inspectedFromSlot!);
                      setSelectedSlot(null);
                    }}
                    style={{ cursor: 'pointer', padding: '6px 12px', borderRadius: '6px', border: '1px solid #f87171', background: 'rgba(127, 29, 29, 0.6)', color: '#fecaca', fontWeight: 800, fontSize: '11.5px' }}
                  >
                    ถอดออก
                  </button>
                ) : (
                  <>
                    {inspectedDef.category === 'gear' && (
                      <button
                        onClick={() => {
                          actions.equip(inspectedItem!.uid);
                          setSelectedUid(null);
                        }}
                        style={{ cursor: 'pointer', padding: '6px 12px', borderRadius: '6px', border: '1px solid #38bdf8', background: 'rgba(12, 74, 110, 0.75)', color: '#e0f2fe', fontWeight: 800, fontSize: '11.5px' }}
                      >
                        สวมใส่
                      </button>
                    )}
                    {inspectedDef.category === 'consumable' && (
                      <button
                        onClick={() => actions.usePotion()}
                        style={{ cursor: 'pointer', padding: '6px 12px', borderRadius: '6px', border: '1px solid #4ade80', background: 'rgba(20, 83, 45, 0.75)', color: '#dcfce7', fontWeight: 800, fontSize: '11.5px' }}
                      >
                        ดื่มยา
                      </button>
                    )}
                    {inspectedDef.category === 'food' && (
                      <button
                        onClick={() => actions.eatFood(inspectedDef.id)}
                        style={{ cursor: 'pointer', padding: '6px 12px', borderRadius: '6px', border: '1px solid #fbbf24', background: 'rgba(120, 53, 15, 0.75)', color: '#fef3c7', fontWeight: 800, fontSize: '11.5px' }}
                      >
                        กินอาหาร
                      </button>
                    )}
                    {inspectedDef.sellPrice > 0 && (
                      <button
                        onClick={() => {
                          actions.sellItem(inspectedItem!.uid);
                          setSelectedUid(null);
                        }}
                        style={{ cursor: 'pointer', padding: '6px 10px', borderRadius: '6px', border: '1px solid rgba(251,191,36,0.45)', background: 'rgba(30, 41, 59, 0.85)', color: '#fde68a', fontWeight: 800, fontSize: '11px' }}
                      >
                        ขาย (+{inspectedDef.sellPrice.toLocaleString()})
                      </button>
                    )}
                  </>
                )}
              </div>
            </>
          ) : (
            <div style={{ fontSize: '11.5px', color: '#64748b' }}>
              คลิกที่ไอเทมในกระเป๋า หรือช่องอุปกรณ์ด้านซ้ายเพื่อดูรายละเอียด สวมใส่ หรือใช้งาน
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
