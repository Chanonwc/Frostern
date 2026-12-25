import type { SkillDef } from '../data/schemas';
import type { FloatingNumber, ScreenMobBar } from '../render2d/renderer2d';
import type { ActiveModal } from './Modals';
import { getSkillIconUrl } from './itemArt';
import type {
  ActiveBuff,
  CraftQueue,
  FishingState,
  GatherAction,
  NearbyPrompt,
} from '../sim/systems/lifeskills';

export interface MinimapBlip {
  id: string | number;
  dx: number;
  dz: number;
  tier: 'normal' | 'elite' | 'dummy' | 'gather' | 'fish' | 'cook';
}

export interface LootToast {
  id: number;
  text: string;
  rarity: 'silver' | 'common' | 'uncommon' | 'rare' | 'epic' | 'level';
  life: number;
}

export interface HudSnapshot {
  level: number;
  xp: number;
  xpToNext: number;
  ap: number;
  dp: number;
  silver: number;
  potionCount: number;
  foodCount: number;
  failstack: number;
  energy: number;
  maxEnergy: number;
  buffs: ActiveBuff[];
  nearbyPrompt: NearbyPrompt | null;
  gathering: GatherAction | null;
  crafting: CraftQueue | null;
  fishing: FishingState;
  lockedTarget: { name: string; level: number; hp: number; maxHp: number; tier: string } | null;
  hp: number;
  maxHp: number;
  sp: number;
  maxSp: number;
  stamina: number;
  maxStamina: number;
  stance: 'main' | 'secondary';
  protection: string;
  state: string;
  kills: number;
  comboHits: number;
  comboDamage: number;
  comboSkill: string;
  dummyDps: number;
  fps: number;
  simMs: number;
  drawCalls: number;
  entityCount: number;
  pointerLocked: boolean;
  showHitboxes: boolean;
  showControls: boolean;
  activeModel: string;
  loadingModelLabel: string | null;
  cameraYaw: number;
  minimapBlips: MinimapBlip[];
  lootToasts: LootToast[];
  skills: { def: SkillDef; cd: number; keyLabel: string }[];
  mobBars: ScreenMobBar[];
  floatingNumbers: FloatingNumber[];
}

// Dragon Nest + RO3 Sleek Dark Glass & Cyan-Steel Trim
const DN_GLASS: Record<string, string | number> = {
  background: 'rgba(10, 16, 26, 0.78)',
  backdropFilter: 'blur(6px)',
  border: '1px solid rgba(56, 189, 248, 0.35)',
  boxShadow: '0 4px 16px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(186, 230, 253, 0.14)',
  color: '#e2e8f0',
};

function RadarMinimap({ blips }: { blips: MinimapBlip[] }) {
  const size = 112;
  const half = size / 2;
  const mapRange = 46;

  return (
    <div
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '50%',
        border: '2px solid rgba(56, 189, 248, 0.55)',
        background: 'radial-gradient(circle, rgba(15, 25, 42, 0.88) 0%, rgba(6, 10, 18, 0.96) 100%)',
        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.55), inset 0 0 14px rgba(56, 189, 248, 0.15)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <svg width="100%" height="100%" viewBox={`0 0 ${size} ${size}`}>
        <circle cx={half} cy={half} r={half * 0.58} fill="none" stroke="rgba(148, 163, 184, 0.18)" strokeWidth="1" />
        <line x1={half} y1="6" x2={half} y2={size - 6} stroke="rgba(148, 163, 184, 0.12)" strokeWidth="1" />
        <line x1="6" y1={half} x2={size - 6} y2={half} stroke="rgba(148, 163, 184, 0.12)" strokeWidth="1" />

        {blips.map((b) => {
          const sx = half + (b.dx / mapRange) * (half - 10);
          const sy = half + (b.dz / mapRange) * (half - 10);
          if (Math.hypot(sx - half, sy - half) > half - 7) return null;
          if (b.tier === 'dummy') {
            return <rect key={b.id} x={sx - 2.5} y={sy - 2.5} width="5" height="5" fill="#fbbf24" transform={`rotate(45 ${sx} ${sy})`} />;
          }
          if (b.tier === 'elite') {
            return <circle key={b.id} cx={sx} cy={sy} r="4" fill="#c084fc" stroke="#fff" strokeWidth="1" />;
          }
          if (b.tier === 'gather') {
            return <circle key={b.id} cx={sx} cy={sy} r="2.5" fill="#4ade80" />;
          }
          if (b.tier === 'fish') {
            return <circle key={b.id} cx={sx} cy={sy} r="3.5" fill="#38bdf8" />;
          }
          if (b.tier === 'cook') {
            return <rect key={b.id} x={sx - 2.5} y={sy - 2.5} width="5" height="5" fill="#fb923c" />;
          }
          return <circle key={b.id} cx={sx} cy={sy} r="2.8" fill="#f87171" />;
        })}

        <circle cx={half} cy={half} r="3.5" fill="#38bdf8" stroke="#ffffff" strokeWidth="1.5" />
      </svg>
      <span style={{ position: 'absolute', top: '2px', left: '50%', transform: 'translateX(-50%)', fontSize: '9px', fontWeight: 900, color: '#7dd3fc' }}>N</span>
    </div>
  );
}

const TOAST_COLORS: Record<LootToast['rarity'], string> = {
  silver: '#facc15',
  common: '#38bdf8',
  uncommon: '#c084fc',
  rare: '#facc15',
  epic: '#ef4444',
  level: '#fde047',
};

export function Hud({
  snap,
  onToggleGender,
  onOpenModal,
}: {
  snap: HudSnapshot;
  onToggleGender?: () => void;
  onOpenModal?: (m: ActiveModal) => void;
}) {
  const hpPct = (snap.hp / Math.max(1, snap.maxHp)) * 100;
  const spPct = (snap.sp / Math.max(1, snap.maxSp)) * 100;
  const stamPct = (snap.stamina / Math.max(1, snap.maxStamina)) * 100;
  const xpPct = Math.min(100, (snap.xp / Math.max(1, snap.xpToNext)) * 100);
  const gs = Math.round(snap.ap + snap.dp);

  const questGoal = Math.max(20, Math.ceil((snap.kills + 1) / 20) * 20);
  const questProg = snap.kills - (questGoal - 20);

  return (
    <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', userSelect: 'none' }}>
      {/* World-projected Monster Nameplates & Slim HP Bars */}
      {snap.mobBars.map((m) => (
        <div
          key={m.id}
          style={{
            position: 'fixed',
            left: `${m.x}px`,
            top: `${m.y}px`,
            transform: 'translate(-50%, -100%)',
            width: m.tier === 'elite' ? '118px' : '90px',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              fontSize: m.tier === 'elite' ? '11px' : '10px',
              fontWeight: 800,
              color: m.tier === 'elite' ? '#e9d5ff' : '#f8fafc',
              textShadow: '0 1px 3px #000, 0 0 2px #000',
              marginBottom: '2px',
              whiteSpace: 'nowrap',
            }}
          >
            {m.name} Lv.{m.level}
          </div>
          <div
            style={{
              height: m.tier === 'elite' ? '6px' : '4px',
              background: 'rgba(6, 10, 18, 0.8)',
              borderRadius: '2px',
              overflow: 'hidden',
              border: `1px solid ${m.tier === 'elite' ? 'rgba(192,132,252,0.7)' : 'rgba(255,255,255,0.28)'}`,
            }}
          >
            <div
              style={{
                width: `${Math.max(0, (m.hp / m.maxHp) * 100)}%`,
                height: '100%',
                background: m.tier === 'elite' ? 'linear-gradient(90deg,#9333ea,#e879f9)' : 'linear-gradient(90deg,#dc2626,#f87171)',
              }}
            />
          </div>
        </div>
      ))}

      {/* Floating Damage Numbers */}
      {snap.floatingNumbers.map((f) => {
        const opacity = Math.min(1, f.life / (f.maxLife * 0.45));
        return (
          <div
            key={f.id}
            style={{
              position: 'fixed',
              left: `${f.x}px`,
              top: `${f.y}px`,
              transform: `translate(-50%, -50%) scale(${f.isCrit ? 1.24 : 1})`,
              opacity,
              textAlign: 'center',
              fontWeight: 900,
              fontSize: f.isCrit ? '24px' : '17px',
              color: f.isGuard ? '#38bdf8' : f.isCrit ? '#fde047' : '#ffffff',
              textShadow: f.isCrit ? '0 2px 6px rgba(180,83,9,0.95), 0 0 3px #000' : '0 2px 4px rgba(0,0,0,0.95)',
            }}
          >
            {f.text}
            {f.subTag && (
              <div style={{ fontSize: '10px', letterSpacing: '0.8px', color: '#bae6fd', textShadow: '0 1px 3px #000' }}>
                {f.subTag}
              </div>
            )}
          </div>
        );
      })}

      {/* TOP-LEFT: Dragon Nest / RO3 Sleek Dark-Glass Portrait + Slim HP / SP Bars */}
      <div style={{ position: 'fixed', top: '12px', left: '14px', display: 'flex', alignItems: 'flex-start', gap: '8px', pointerEvents: 'auto' }}>
        <div
          style={{
            width: '56px',
            height: '56px',
            borderRadius: '50%',
            border: '2px solid #38bdf8',
            background: 'radial-gradient(circle, #1e293b 0%, #090d16 100%)',
            boxShadow: '0 0 12px rgba(56, 189, 248, 0.35), 0 4px 10px rgba(0,0,0,0.5)',
            overflow: 'hidden',
            position: 'relative',
            flexShrink: 0,
          }}
        >
          <img
            src={snap.activeModel === 'male' ? '/assets/2d/hero_male.png' : '/assets/2d/hero_female.png'}
            alt="Hero"
            style={{ width: '138%', height: '138%', objectFit: 'cover', objectPosition: '50% 8%', transform: 'translate(-13%, 2%)' }}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: '216px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', textShadow: '0 1px 4px #000' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '11px', fontWeight: 900, color: '#38bdf8', background: 'rgba(10,16,26,0.82)', padding: '1px 6px', borderRadius: '4px', border: '1px solid rgba(56,189,248,0.45)' }}>
                Lv.{snap.level}
              </span>
              <span style={{ fontSize: '12.5px', fontWeight: 800, color: '#f8fafc' }}>Frostern</span>
              {onToggleGender && (
                <button
                  onClick={onToggleGender}
                  style={{
                    cursor: 'pointer',
                    fontSize: '9.5px',
                    fontWeight: 800,
                    padding: '1px 6px',
                    borderRadius: '4px',
                    border: '1px solid rgba(148,163,184,0.4)',
                    background: 'rgba(15, 23, 42, 0.78)',
                    color: snap.activeModel === 'male' ? '#7dd3fc' : '#f9a8d4',
                  }}
                >
                  {snap.activeModel === 'male' ? '♂ ชาย' : '♀ หญิง'}
                </button>
              )}
            </div>
            <span style={{ fontSize: '11px', fontWeight: 800, color: '#fbbf24' }}>
              {snap.silver.toLocaleString()} G
            </span>
          </div>

          {/* Slim Emerald HP Bar (Dragon Nest style!) */}
          <div style={{ position: 'relative', height: '13px', background: 'rgba(6, 10, 18, 0.85)', borderRadius: '3px', overflow: 'hidden', border: '1px solid rgba(148, 163, 184, 0.35)' }}>
            <div style={{ width: `${hpPct}%`, height: '100%', background: 'linear-gradient(90deg, #16a34a, #4ade80)', transition: 'width 80ms linear' }} />
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', paddingRight: '6px', fontSize: '9.5px', fontWeight: 900, color: '#fff', textShadow: '0 1px 2px #000' }}>
              {Math.round(snap.hp)} / {snap.maxHp}
            </div>
          </div>

          {/* Slim Cyan SP Bar */}
          <div style={{ position: 'relative', height: '11px', background: 'rgba(6, 10, 18, 0.85)', borderRadius: '3px', overflow: 'hidden', border: '1px solid rgba(148, 163, 184, 0.35)' }}>
            <div style={{ width: `${spPct}%`, height: '100%', background: 'linear-gradient(90deg, #0284c7, #38bdf8)', transition: 'width 80ms linear' }} />
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', paddingRight: '6px', fontSize: '9px', fontWeight: 800, color: '#fff', textShadow: '0 1px 2px #000' }}>
              {Math.round(snap.sp)} / {snap.maxSp}
            </div>
          </div>

          {/* Minimal Stat Strip + Buffs */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '10px', fontWeight: 700, color: '#cbd5e1', textShadow: '0 1px 3px #000' }}>
            <span>AP <b style={{ color: '#f87171' }}>{snap.ap}</b></span>
            <span>DP <b style={{ color: '#60a5fa' }}>{snap.dp}</b></span>
            <span>GS <b style={{ color: '#fbbf24' }}>{gs}</b></span>
            <span>EN <b style={{ color: '#4ade80' }}>{snap.energy}</b></span>
          </div>

          {snap.buffs.length > 0 && (
            <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginTop: '2px' }}>
              {snap.buffs.map((b) => (
                <div
                  key={b.itemId}
                  style={{
                    ...DN_GLASS,
                    padding: '2px 7px',
                    borderRadius: '4px',
                    fontSize: '10px',
                    color: '#4ade80',
                  }}
                >
                  🍲 {b.name} {Math.ceil(b.remainingSec)}s
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* TOP-CENTER: Locked Target Enemy Frame + Protection Pill */}
      <div
        style={{
          position: 'fixed',
          top: '12px',
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '5px',
        }}
      >
        {snap.lockedTarget && (
          <div style={{ ...DN_GLASS, borderRadius: '6px', padding: '5px 14px', minWidth: '240px', textAlign: 'center' }}>
            <div style={{ fontSize: '11.5px', fontWeight: 800, color: '#f8fafc', marginBottom: '3px' }}>
              🎯 {snap.lockedTarget.name} <span style={{ color: '#38bdf8' }}>Lv.{snap.lockedTarget.level}</span>
            </div>
            <div style={{ position: 'relative', height: '10px', background: '#090d16', borderRadius: '2px', overflow: 'hidden', border: '1px solid rgba(248,113,113,0.45)' }}>
              <div
                style={{
                  width: `${Math.max(0, (snap.lockedTarget.hp / Math.max(1, snap.lockedTarget.maxHp)) * 100)}%`,
                  height: '100%',
                  background: snap.lockedTarget.tier === 'elite' ? 'linear-gradient(90deg,#9333ea,#e879f9)' : 'linear-gradient(90deg,#b91c1c,#f87171)',
                }}
              />
              <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '9px', fontWeight: 900, color: '#fff' }}>
                {Math.ceil(snap.lockedTarget.hp)} / {snap.lockedTarget.maxHp}
              </div>
            </div>
          </div>
        )}

        {snap.protection !== 'none' && (
          <div
            style={{
              padding: '2px 10px',
              borderRadius: '4px',
              fontSize: '10.5px',
              fontWeight: 900,
              letterSpacing: '0.8px',
              background: snap.protection === 'superArmor' ? 'rgba(217,119,6,0.9)' : snap.protection === 'forwardGuard' ? 'rgba(2,132,199,0.9)' : 'rgba(13,148,136,0.9)',
              color: '#fff',
              border: '1px solid rgba(255,255,255,0.45)',
            }}
          >
            {snap.protection === 'superArmor' ? '◆ SUPER ARMOR' : snap.protection === 'forwardGuard' ? '◈ FORWARD GUARD' : '◇ INVINCIBLE'}
          </div>
        )}
      </div>

      {/* TOP-RIGHT: Minimalist Icon Bar + Circular Radar Minimap + Dark Translucent Quest List (RO3 / Dragon Nest style!) */}
      <div style={{ position: 'fixed', top: '12px', right: '14px', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
          {onOpenModal && (
            <div style={{ display: 'flex', gap: '5px', pointerEvents: 'auto', marginTop: '4px' }}>
              {(
                [
                  ['inventory', '🎒', 'กระเป๋า'],
                  ['shop', '🏪', 'ร้านค้า'],
                  ['enhance', '⚒️', 'ตีบวก'],
                  ['life', '🍲', 'คราฟ'],
                ] as const
              ).map(([m, icon, label]) => (
                <button
                  key={m}
                  onClick={() => onOpenModal(m)}
                  style={{
                    ...DN_GLASS,
                    cursor: 'pointer',
                    width: '42px',
                    height: '42px',
                    borderRadius: '8px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '2px',
                  }}
                >
                  <span style={{ fontSize: '15px', lineHeight: 1 }}>{icon}</span>
                  <span style={{ fontSize: '8.5px', fontWeight: 700, color: '#cbd5e1', marginTop: '2px' }}>{label}</span>
                </button>
              ))}
            </div>
          )}
          <RadarMinimap blips={snap.minimapBlips} />
        </div>

        <div style={{ ...DN_GLASS, padding: '2px 10px', borderRadius: '4px', fontSize: '10.5px', fontWeight: 700, color: '#bae6fd' }}>
          เมืองศาลเจ้า · ป่าซากุระ · {snap.fps} FPS
        </div>

        {/* Sleek Dark Translucent Quest Tracker (RO3 / Dragon Nest right edge) */}
        <div style={{ ...DN_GLASS, width: '196px', borderRadius: '6px', padding: '7px 10px', marginTop: '4px' }}>
          <div style={{ fontSize: '10.5px', fontWeight: 800, color: '#fbbf24', marginBottom: '3px', display: 'flex', justifyContent: 'space-between' }}>
            <span>[หลัก] ล่าโยไคป่าซากุระ</span>
            <span style={{ color: '#38bdf8' }}>{questProg}/20</span>
          </div>
          <div style={{ fontSize: '10px', color: '#cbd5e1', marginBottom: '4px' }}>
            กำจัดมอนสเตอร์ครบ {questGoal} ตัว (สะสม {snap.kills})
          </div>
          <div style={{ height: '4px', background: 'rgba(255,255,255,0.1)', borderRadius: '2px', overflow: 'hidden' }}>
            <div style={{ width: `${Math.min(100, (questProg / 20) * 100)}%`, height: '100%', background: 'linear-gradient(90deg, #38bdf8, #4ade80)' }} />
          </div>
        </div>
      </div>

      {/* Combo Counter */}
      {snap.comboHits > 0 && (
        <div style={{ position: 'fixed', right: '22px', top: '52%', textAlign: 'right' }}>
          <div style={{ fontSize: '34px', fontWeight: 900, color: '#38bdf8', lineHeight: 1, textShadow: '0 2px 10px rgba(2,132,199,0.85), 0 0 3px #000' }}>
            {snap.comboHits} HITS
          </div>
          <div style={{ fontSize: '13px', fontWeight: 800, color: '#f8fafc', textShadow: '0 2px 4px #000' }}>
            {snap.comboDamage.toLocaleString()} DMG
          </div>
          <div style={{ fontSize: '10.5px', fontWeight: 700, color: '#bae6fd', textShadow: '0 1px 3px #000' }}>
            {snap.comboSkill}
          </div>
        </div>
      )}

      {/* Loot Toasts (Bottom-Left Dark Translucent Feed) */}
      <div style={{ position: 'fixed', left: '14px', bottom: '64px', display: 'flex', flexDirection: 'column', gap: '3px', maxWidth: '280px' }}>
        {snap.lootToasts.map((t) => (
          <div
            key={t.id}
            style={{
              background: 'rgba(10, 16, 26, 0.72)',
              borderLeft: `3px solid ${TOAST_COLORS[t.rarity]}`,
              padding: '3px 9px',
              borderRadius: '0 4px 4px 0',
              fontSize: '11px',
              fontWeight: 700,
              color: TOAST_COLORS[t.rarity],
              opacity: Math.min(1, t.life),
            }}
          >
            {t.text}
          </div>
        ))}
      </div>

      {/* Life Skill Prompt / Gathering / Fishing */}
      {snap.nearbyPrompt && !snap.gathering && snap.fishing.phase === 'idle' && (
        <div style={{ ...DN_GLASS, position: 'fixed', bottom: '88px', left: '50%', transform: 'translateX(-50%)', padding: '5px 14px', borderRadius: '6px', fontSize: '11.5px', fontWeight: 800, color: '#fde047' }}>
          {snap.nearbyPrompt.name} · {snap.nearbyPrompt.hint}
        </div>
      )}

      {snap.gathering && (
        <div style={{ ...DN_GLASS, position: 'fixed', bottom: '92px', left: '50%', transform: 'translateX(-50%)', width: '240px', padding: '7px 12px', borderRadius: '6px', textAlign: 'center' }}>
          <div style={{ fontSize: '11.5px', fontWeight: 800, color: '#4ade80', marginBottom: '4px' }}>
            ⛏️ กำลังเก็บ {snap.gathering.nodeName}...
          </div>
          <div style={{ height: '7px', background: '#090d16', borderRadius: '3px', overflow: 'hidden' }}>
            <div style={{ width: `${Math.min(100, (snap.gathering.elapsed / Math.max(0.1, snap.gathering.duration)) * 100)}%`, height: '100%', background: '#4ade80' }} />
          </div>
        </div>
      )}

      {snap.fishing.phase !== 'idle' && (
        <div style={{ ...DN_GLASS, position: 'fixed', bottom: '92px', left: '50%', transform: 'translateX(-50%)', width: '280px', padding: '8px 12px', borderRadius: '6px', textAlign: 'center' }}>
          <div style={{ fontSize: '12px', fontWeight: 800, color: '#38bdf8', marginBottom: '5px' }}>
            {snap.fishing.phase === 'waiting' ? '🎣 กำลังรอปลากินเบ็ด...' : '🐟 กด [Space] ตอนเข็มเข้าแถบเขียว!'}
          </div>
          {snap.fishing.phase === 'minigame' && (
            <div style={{ position: 'relative', height: '14px', background: '#090d16', borderRadius: '4px', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', left: `${snap.fishing.zoneStart * 100}%`, width: `${(snap.fishing.zoneEnd - snap.fishing.zoneStart) * 100}%`, top: 0, bottom: 0, background: '#22c55e' }} />
              <div style={{ position: 'absolute', left: `${snap.fishing.cursor * 100}%`, top: 0, bottom: 0, width: '4px', background: '#fde047', transform: 'translateX(-50%)' }} />
            </div>
          )}
        </div>
      )}

      {/* BOTTOM-CENTER: Dragon Nest / RO3 Sleek Dark-Glass Beveled Skill Bar */}
      <div
        style={{
          position: 'fixed',
          bottom: '16px',
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '4px',
        }}
      >
        <div style={{ width: '280px', height: '4px', background: 'rgba(6,10,18,0.7)', borderRadius: '2px', overflow: 'hidden' }}>
          <div style={{ width: `${stamPct}%`, height: '100%', background: 'linear-gradient(90deg, #10b981, #38bdf8)' }} />
        </div>

        <div style={{ ...DN_GLASS, display: 'flex', alignItems: 'center', gap: '5px', padding: '5px 8px', borderRadius: '8px' }}>
          {/* [1] Potion */}
          <div style={{ width: '44px', height: '44px', borderRadius: '6px', background: 'rgba(20, 28, 42, 0.95)', border: '1px solid rgba(244, 63, 94, 0.55)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
            <span style={{ position: 'absolute', top: '1px', left: '4px', fontSize: '8.5px', fontWeight: 800, color: '#fda4af' }}>1</span>
            <span style={{ fontSize: '16px', lineHeight: 1 }}>🧪</span>
            <span style={{ fontSize: '9px', fontWeight: 800, color: '#f8fafc' }}>{snap.potionCount}</span>
          </div>

          {/* [2] Food */}
          <div style={{ width: '44px', height: '44px', borderRadius: '6px', background: 'rgba(20, 28, 42, 0.95)', border: '1px solid rgba(251, 191, 36, 0.55)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
            <span style={{ position: 'absolute', top: '1px', left: '4px', fontSize: '8.5px', fontWeight: 800, color: '#fde68a' }}>2</span>
            <span style={{ fontSize: '16px', lineHeight: 1 }}>🍲</span>
            <span style={{ fontSize: '9px', fontWeight: 800, color: '#f8fafc' }}>{snap.foodCount}</span>
          </div>

          <div style={{ width: '1px', height: '32px', background: 'rgba(148,163,184,0.25)', margin: '0 2px' }} />

          {/* Skill Slots with real sliced 6x6 Glowing Skill Icons! */}
          {snap.skills.map((s) => {
            const onCd = s.cd > 0.05;
            return (
              <div
                key={s.def.id}
                title={s.def.name}
                style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '7px',
                  background: '#090d16',
                  border: `1.5px solid ${onCd ? 'rgba(100,116,139,0.45)' : 'rgba(56,189,248,0.7)'}`,
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                <img
                  src={getSkillIconUrl(s.def.id)}
                  alt={s.def.name}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    opacity: onCd ? 0.35 : 1,
                    filter: onCd ? 'grayscale(0.8)' : 'none',
                  }}
                />
                <span
                  style={{
                    position: 'absolute',
                    top: '1px',
                    left: '3px',
                    fontSize: '8px',
                    fontWeight: 900,
                    color: '#e0f2fe',
                    textShadow: '0 1px 3px #000, 0 0 2px #000',
                  }}
                >
                  {s.keyLabel}
                </span>
                {onCd && (
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '13px',
                      fontWeight: 900,
                      color: '#fde047',
                      textShadow: '0 1px 4px #000',
                    }}
                  >
                    {s.cd.toFixed(1)}
                  </div>
                )}
              </div>
            );
          })}

          <div style={{ width: '1px', height: '32px', background: 'rgba(148,163,184,0.25)', margin: '0 2px' }} />

          {/* [C] Stance */}
          <div style={{ width: '44px', height: '44px', borderRadius: '6px', background: 'rgba(15, 35, 58, 0.95)', border: '1px solid rgba(56, 189, 248, 0.65)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontSize: '9.5px', fontWeight: 900, color: '#38bdf8' }}>C</span>
            <span style={{ fontSize: '8.5px', fontWeight: 700, color: '#e2e8f0' }}>{snap.stance === 'main' ? 'Sword' : 'GS'}</span>
          </div>
        </div>
      </div>

      {/* Slim Controls Strip (Bottom-Left) */}
      {snap.showControls && (
        <div style={{ position: 'fixed', bottom: '16px', left: '14px', fontSize: '10px', color: 'rgba(226, 232, 240, 0.78)', textShadow: '0 1px 3px #000', lineHeight: 1.4 }}>
          <div><b>WASD</b> เดิน · <b>Shift</b> แดช · <b>เมาส์ชี้ทิศ+LMB/RMB/Q/E</b> ฟัน 360° · <b>Tab</b> ล็อคเป้า · <b>H</b> ซ่อน</div>
        </div>
      )}

      {/* Full-Width Ultra-Slim EXP Bar along bottom edge (Dragon Nest style!) */}
      <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, height: '7px', background: 'rgba(6, 10, 18, 0.9)', borderTop: '1px solid rgba(56, 189, 248, 0.3)' }}>
        <div style={{ width: `${xpPct}%`, height: '100%', background: 'linear-gradient(90deg, #0284c7, #38bdf8, #a78bfa)' }} />
      </div>
    </div>
  );
}
