import type { SkillDef } from '../data/schemas';
import type { FloatingNumber, ScreenMobBar } from '../render/renderer';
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

const UI_BASE = '/assets/ui/Photoreal_RPG_UI_Kit_Free';

function ResourceOrb({
  pct,
  label,
  value,
  max,
  blue = false,
}: {
  pct: number;
  label: string;
  value: number;
  max: number;
  blue?: boolean;
}) {
  return (
    <div class="rpg-orb">
      <img class="rpg-orb-layer" src={`${UI_BASE}/dark_iron_gold/1x/orbs/orb_back.png`} alt="" />
      <div class="rpg-orb-liquid-clip">
        <div
          class={`rpg-orb-liquid-fill ${blue ? 'rpg-bar-fill-sp' : ''}`}
          style={{ height: `${Math.max(0, Math.min(100, pct))}%` }}
        />
      </div>
      <img
        class="rpg-orb-layer"
        src={`${UI_BASE}/shared/liquid/1x/glass.png`}
        alt=""
        style={{ left: '18.2%', top: '18.2%', width: '63.6%', height: '63.6%' }}
      />
      <img class="rpg-orb-layer" src={`${UI_BASE}/dark_iron_gold/1x/orbs/orb_frame.png`} alt="" />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textShadow: '0 2px 5px #000',
        }}
      >
        <div class="rpg-title" style={{ fontSize: '9px', color: '#e5c47a', fontWeight: 800 }}>
          {label}
        </div>
        <div style={{ fontSize: '12px', fontWeight: 900, color: '#fff' }}>{Math.round(value)}</div>
        <div style={{ fontSize: '9px', color: 'rgba(255,255,255,0.68)' }}>/ {max}</div>
      </div>
    </div>
  );
}

const COMPASS_POINTS: { deg: number; label: string; major: boolean }[] = [
  { deg: 0, label: 'N', major: true },
  { deg: 45, label: 'NE', major: false },
  { deg: 90, label: 'E', major: true },
  { deg: 135, label: 'SE', major: false },
  { deg: 180, label: 'S', major: true },
  { deg: 225, label: 'SW', major: false },
  { deg: 270, label: 'W', major: true },
  { deg: 315, label: 'NW', major: false },
];

function CompassBar({ cameraYaw }: { cameraYaw: number }) {
  const rawDeg = ((-cameraYaw * 180) / Math.PI) % 360;
  const heading = (rawDeg + 360) % 360;

  return (
    <div
      style={{
        position: 'fixed',
        top: '10px',
        left: '50%',
        transform: 'translateX(-50%)',
        width: '320px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
      }}
    >
      <div
        style={{
          width: '100%',
          height: '24px',
          background: 'linear-gradient(90deg, transparent 0%, rgba(12,10,9,0.72) 20%, rgba(12,10,9,0.72) 80%, transparent 100%)',
          borderBottom: '1px solid rgba(205, 169, 98, 0.45)',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {COMPASS_POINTS.map((pt) => {
          let diff = pt.deg - heading;
          if (diff > 180) diff -= 360;
          if (diff < -180) diff += 360;
          if (Math.abs(diff) > 75) return null;
          const leftPct = 50 + (diff * 2.4) / 3.2;
          return (
            <div
              key={pt.label}
              class="rpg-title"
              style={{
                position: 'absolute',
                left: `${leftPct}%`,
                top: '4px',
                transform: 'translateX(-50%)',
                fontSize: pt.major ? '12px' : '9.5px',
                fontWeight: pt.major ? 800 : 600,
                color: pt.label === 'N' ? '#bae6fd' : pt.major ? '#e5c47a' : '#a8a29e',
                textShadow: '0 1px 4px #000',
              }}
            >
              {pt.label}
            </div>
          );
        })}
      </div>
      <div
        class="rpg-title"
        style={{
          fontSize: '10px',
          letterSpacing: '2.5px',
          color: 'rgba(241, 224, 186, 0.85)',
          marginTop: '3px',
          textShadow: '0 1px 5px #000',
        }}
      >
        FROSTERN · NORTHERN REACHES
      </div>
    </div>
  );
}

function CircularMinimap({ blips, cameraYaw }: { blips: MinimapBlip[]; cameraYaw: number }) {
  const size = 114;
  const r = size / 2;
  const mapRange = 42;
  const arrowDeg = (-cameraYaw * 180) / Math.PI;

  return (
    <div style={{ width: `${size}px`, height: `${size}px`, position: 'relative' }}>
      <div
        style={{
          position: 'absolute',
          inset: '14%',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(20, 28, 38, 0.88) 0%, rgba(8, 12, 18, 0.96) 100%)',
          overflow: 'hidden',
        }}
      >
        <svg width="100%" height="100%" viewBox={`0 0 ${size} ${size}`}>
          <circle cx={r} cy={r} r={r * 0.55} fill="none" stroke="rgba(229,196,122,0.14)" strokeWidth="1" />
          {blips.map((b) => {
            const sx = r + (b.dx / mapRange) * (r - 12);
            const sy = r + (b.dz / mapRange) * (r - 12);
            if (Math.hypot(sx - r, sy - r) > r - 8) return null;
            if (b.tier === 'dummy') {
              return <rect key={b.id} x={sx - 3} y={sy - 3} width="6" height="6" fill="#e5c47a" transform={`rotate(45 ${sx} ${sy})`} />;
            }
            if (b.tier === 'elite') {
              return <circle key={b.id} cx={sx} cy={sy} r="4.5" fill="#c084fc" stroke="#fff" strokeWidth="1" />;
            }
            if (b.tier === 'gather') {
              return <circle key={b.id} cx={sx} cy={sy} r="2.6" fill="#4ade80" />;
            }
            if (b.tier === 'fish') {
              return <circle key={b.id} cx={sx} cy={sy} r="4" fill="#38bdf8" stroke="#bae6fd" strokeWidth="1" />;
            }
            if (b.tier === 'cook') {
              return <rect key={b.id} x={sx - 2.5} y={sy - 2.5} width="5" height="5" fill="#fb923c" />;
            }
            return <circle key={b.id} cx={sx} cy={sy} r="2.8" fill="#ef4444" />;
          })}
          <g transform={`translate(${r}, ${r}) rotate(${arrowDeg})`}>
            <polygon points="0,-7 5,5 0,2 -5,5" fill="#e5c47a" stroke="#000" strokeWidth="1" />
          </g>
        </svg>
      </div>
      {/* Real Photoreal Iron & Gold Orb Frame around Minimap! */}
      <img
        src={`${UI_BASE}/dark_iron_gold/1x/orbs/orb_frame.png`}
        alt=""
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none' }}
      />
    </div>
  );
}

export function Hud({ snap }: { snap: HudSnapshot }) {
  const hpPct = Math.max(0, Math.min(100, (snap.hp / snap.maxHp) * 100));
  const spPct = Math.max(0, Math.min(100, (snap.sp / snap.maxSp) * 100));
  const stPct = Math.max(0, Math.min(100, (snap.stamina / snap.maxStamina) * 100));
  const xpPct = Math.max(0, Math.min(100, (snap.xp / Math.max(1, snap.xpToNext)) * 100));

  return (
    <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none' }}>
      <div class="frost-vignette" />

      {/* Floating Mob Nameplates */}
      {snap.mobBars.map((m) => (
        <div
          key={m.id}
          style={{
            position: 'fixed',
            left: `${m.x}px`,
            top: `${m.y}px`,
            transform: 'translate(-50%, -100%)',
            width: m.tier === 'elite' ? '138px' : '96px',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              fontSize: '11px',
              fontWeight: 700,
              color: m.tier === 'elite' ? '#f0abfc' : m.tier === 'dummy' ? '#fde68a' : '#f8fafc',
              textShadow: '0 1px 4px #000',
              whiteSpace: 'nowrap',
            }}
          >
            {m.tier === 'elite' ? '★ ' : ''}
            {m.name} <span style={{ color: '#cbd5e1', fontSize: '9.5px' }}>Lv.{m.level}</span>
          </div>
          {m.tier !== 'dummy' && (
            <div class="rpg-bar-track" style={{ height: '6px', marginTop: '2px' }}>
              <div
                class="rpg-bar-fill-tex"
                style={{
                  width: `${(m.hp / m.maxHp) * 100}%`,
                  filter: m.tier === 'elite' ? 'hue-rotate(275deg) saturate(1.3)' : undefined,
                }}
              />
            </div>
          )}
          {m.ccState && (
            <div style={{ fontSize: '9.5px', fontWeight: 900, color: '#fde047', textShadow: '0 1px 4px #000', letterSpacing: '0.8px' }}>
              {m.ccState}
            </div>
          )}
        </div>
      ))}

      {/* Floating Damage Numbers */}
      {snap.floatingNumbers.map((fn) => (
        <div
          key={fn.id}
          style={{
            position: 'fixed',
            left: `${fn.x}px`,
            top: `${fn.y}px`,
            transform: 'translate(-50%, -50%)',
            opacity: Math.min(1, (fn.life / fn.maxLife) * 1.6),
            textAlign: 'center',
            textShadow: '0 2px 6px rgba(0,0,0,0.95)',
          }}
        >
          {fn.subTag && (
            <div class="rpg-title" style={{ fontSize: '10px', fontWeight: 800, color: '#fde68a' }}>
              {fn.subTag}
            </div>
          )}
          <div
            style={{
              fontSize: fn.isCrit ? '26px' : '17px',
              fontWeight: 900,
              color: fn.isGuard ? '#7dd3fc' : fn.isCrit ? '#fb923c' : '#fff',
            }}
          >
            {fn.text}
          </div>
        </div>
      ))}

      <div class="crosshair" />
      <CompassBar cameraYaw={snap.cameraYaw} />

      {/* Top-Left: BDO-Minimalist Character Header (NO clunky box!) */}
      <div style={{ position: 'fixed', top: '14px', left: '18px', width: '250px', textShadow: '0 2px 5px rgba(0,0,0,0.95)' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginBottom: '4px' }}>
          <span class="rpg-title" style={{ fontSize: '20px', fontWeight: 800, color: '#e5c47a' }}>
            LV.{snap.level}
          </span>
          <span class="rpg-title" style={{ fontSize: '13px', fontWeight: 700, color: '#f8fafc' }}>
            WARRIOR
          </span>
          <span style={{ fontSize: '10px', color: '#cbd5e1', marginLeft: 'auto' }}>
            {snap.stance === 'main' ? 'Sword & Shield' : 'Greatsword'}
          </span>
        </div>
        <div style={{ fontSize: '10.5px', color: '#e2e8f0', marginBottom: '5px' }}>
          AP <b>{snap.ap}</b> · DP <b>{snap.dp}</b> · GS <b style={{ color: '#e5c47a' }}>{snap.ap + snap.dp}</b> · FS <b style={{ color: '#fb923c' }}>+{snap.failstack}</b> · EN <b style={{ color: '#4ade80' }}>{snap.energy}/{snap.maxEnergy}</b>
        </div>

        {/* Slim Textured XP Bar */}
        <div class="rpg-bar-track" style={{ height: '6px', marginBottom: '3px' }}>
          <div class="rpg-bar-fill-tex rpg-bar-fill-xp" style={{ width: `${xpPct}%` }} />
        </div>
        <div style={{ fontSize: '9.5px', color: '#cbd5e1', display: 'flex', justifyContent: 'space-between' }}>
          <span>XP {xpPct.toFixed(0)}%</span>
          <span>{snap.xp} / {snap.xpToNext}</span>
        </div>

        {snap.buffs.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '6px' }}>
            {snap.buffs.map((b) => {
              const mins = Math.floor(b.remainingSec / 60);
              const secs = Math.floor(b.remainingSec % 60).toString().padStart(2, '0');
              return (
                <div
                  key={b.group}
                  style={{
                    fontSize: '10px',
                    padding: '2px 7px',
                    background: 'rgba(20, 45, 28, 0.85)',
                    border: '1px solid rgba(74, 222, 128, 0.55)',
                    borderRadius: '3px',
                    color: '#bbf7d0',
                  }}
                >
                  🍲 {b.name} ({mins}:{secs})
                </div>
              );
            })}
          </div>
        )}

        {snap.protection !== 'none' && (
          <div
            class="rpg-title"
            style={{
              marginTop: '6px',
              display: 'inline-block',
              fontSize: '10px',
              fontWeight: 800,
              padding: '2px 8px',
              background: 'rgba(18, 12, 8, 0.85)',
              border: '1px solid #e5c47a',
              color: '#fde68a',
            }}
          >
            ◈ {snap.protection === 'superArmor' ? 'SUPER ARMOR' : snap.protection === 'forwardGuard' ? 'FORWARD GUARD' : 'I-FRAME'}
          </div>
        )}
      </div>

      {/* Top-Right: Photoreal Iron-Framed Minimap + Minimal Stats */}
      <div style={{ position: 'fixed', top: '12px', right: '14px', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
        <CircularMinimap blips={snap.minimapBlips} cameraYaw={snap.cameraYaw} />
        <div style={{ fontSize: '10.5px', textAlign: 'right', textShadow: '0 1px 4px #000', color: '#e2e8f0', lineHeight: 1.4 }}>
          <div>FPS <b>{snap.fps}</b> · {snap.simMs}ms · Kills <b>{snap.kills}</b></div>
          <div style={{ color: '#e5c47a' }}>DPS (5s): <b>{snap.dummyDps.toLocaleString()}</b></div>
        </div>
      </div>

      {/* Right-Center: BDO Combo Counter */}
      {snap.comboHits > 0 && (
        <div
          key={snap.comboHits}
          class="combo-pop"
          style={{
            position: 'fixed',
            right: '36px',
            top: '42%',
            textAlign: 'right',
            textShadow: '0 3px 12px rgba(0,0,0,0.95)',
          }}
        >
          <div class="rpg-title" style={{ fontSize: '46px', fontWeight: 900, color: '#e5c47a', lineHeight: 0.95 }}>
            {snap.comboHits} <span style={{ fontSize: '15px', color: '#bae6fd' }}>HITS</span>
          </div>
          <div style={{ height: '2px', margin: '4px 0', background: 'linear-gradient(90deg, transparent, #e5c47a)' }} />
          <div style={{ fontSize: '15px', fontWeight: 800, color: '#fff' }}>รวม {snap.comboDamage.toLocaleString()}</div>
          <div style={{ fontSize: '11px', color: '#cbd5e1' }}>{snap.comboSkill}</div>
        </div>
      )}

      {/* Bottom-Left: Minimal Controls Hint (H to toggle) */}
      <div
        style={{
          position: 'fixed',
          bottom: '12px',
          left: '16px',
          fontSize: '10.5px',
          lineHeight: 1.5,
          color: '#e2e8f0',
          textShadow: '0 1px 4px #000',
        }}
      >
        <div style={{ color: '#e5c47a', fontWeight: 700 }}>
          [H] {snap.showControls ? 'ซ่อนปุ่ม' : 'ดูปุ่มควบคุม'} · [I] กระเป๋า · [B] ร้านค้า · [N] ตีบวก · [L] Life Skill
        </div>
        {snap.showControls && (
          <div style={{ opacity: 0.88 }}>
            <div>WASD เดิน · Shift+W วิ่ง · Shift+A/D/S หลบ · [R] เก็บของ/ตกปลา · Ctrl ปลดเมาส์</div>
            <div>LMB×3 คอมโบ · RMB/F หนัก · Shift+LMB/Q AoE · Shift+RMB/E พุ่ง · C สลับ</div>
          </div>
        )}
      </div>

      {/* Bottom-Center: DIABLO / DARK FANTASY ORBS + SKILL BAR + STAMINA */}
      <div
        style={{
          position: 'fixed',
          bottom: '10px',
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          alignItems: 'flex-end',
          gap: '10px',
        }}
      >
        {/* Left: Real Photoreal HP Orb */}
        <ResourceOrb pct={hpPct} label="HP" value={snap.hp} max={snap.maxHp} />

        {/* Center: Stamina Bar + Iron-Framed Skill Slots */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', paddingBottom: '6px' }}>
          <div style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span class="rpg-title" style={{ fontSize: '9px', color: '#86efac', textShadow: '0 1px 3px #000' }}>ST</span>
            <div class="rpg-bar-track" style={{ flex: 1, height: '8px' }}>
              <div class="rpg-bar-fill-tex rpg-bar-fill-st" style={{ width: `${stPct}%` }} />
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '5px' }}>
            <div class="skill-slot" style={{ width: '50px', height: '50px', borderColor: '#b91c1c' }}>
              <span class="keycap">1</span>
              <div style={{ fontSize: '10px', fontWeight: 800, color: '#fca5a5' }}>Pot</div>
              <div style={{ fontSize: '9px', color: '#e2e8f0' }}>×{snap.potionCount}</div>
            </div>
            <div class="skill-slot" style={{ width: '50px', height: '50px', borderColor: '#16a34a' }}>
              <span class="keycap">2</span>
              <div style={{ fontSize: '10px', fontWeight: 800, color: '#86efac' }}>Food</div>
              <div style={{ fontSize: '9px', color: '#e2e8f0' }}>×{snap.foodCount}</div>
            </div>

            {snap.skills.map(({ def, cd, keyLabel }) => (
              <div key={def.id} class={`skill-slot ${cd > 0 ? 'on-cd' : ''}`}>
                <span class="keycap">{keyLabel}</span>
                <div
                  style={{
                    fontSize: '10px',
                    fontWeight: 700,
                    color: '#f3efe6',
                    textAlign: 'center',
                    lineHeight: 1.15,
                    textShadow: '0 1px 3px #000',
                  }}
                >
                  {def.name}
                </div>
                {cd > 0 && (
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: 'rgba(8, 6, 5, 0.78)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '18px',
                      fontWeight: 900,
                      color: '#fde68a',
                    }}
                  >
                    {cd.toFixed(1)}
                  </div>
                )}
              </div>
            ))}

            <div class="skill-slot" style={{ width: '50px', height: '50px', borderColor: '#38bdf8' }}>
              <span class="keycap">C</span>
              <div style={{ fontSize: '10px', fontWeight: 800, color: '#bae6fd' }}>Swap</div>
              <div style={{ fontSize: '8.5px', color: '#94a3b8' }}>Stance</div>
            </div>
          </div>
        </div>

        {/* Right: Real Photoreal SP Orb (Glacial Blue) */}
        <ResourceOrb pct={spPct} label="SP" value={snap.sp} max={snap.maxSp} blue />
      </div>

      {/* Bottom-Right: Silver + Auto-Loot Feed */}
      <div style={{ position: 'fixed', bottom: '12px', right: '16px', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '3px' }}>
        {snap.lootToasts.map((t) => (
          <div
            key={t.id}
            style={{
              padding: '2px 8px',
              background: 'rgba(10, 8, 7, 0.78)',
              borderLeft: '2px solid #e5c47a',
              fontSize: '11px',
              fontWeight: 700,
              color:
                t.rarity === 'level'
                  ? '#fde047'
                  : t.rarity === 'epic'
                    ? '#c084fc'
                    : t.rarity === 'rare'
                      ? '#7dd3fc'
                      : t.rarity === 'silver'
                        ? '#e5c47a'
                        : '#f1f5f9',
              opacity: Math.min(1, t.life),
            }}
          >
            {t.text}
          </div>
        ))}
        <div class="rpg-title" style={{ fontSize: '13px', fontWeight: 800, color: '#e5c47a', textShadow: '0 2px 5px #000' }}>
          {snap.silver.toLocaleString()} SILVER
        </div>
      </div>

      {snap.loadingModelLabel && (
        <div
          style={{
            position: 'fixed',
            top: '96px',
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '5px 14px',
            background: 'rgba(12, 10, 9, 0.85)',
            border: '1px solid #8a7042',
            fontSize: '12px',
            color: '#bae6fd',
          }}
        >
          {snap.loadingModelLabel}
        </div>
      )}

      {/* Life Skill Center-Bottom Overlay: Nearby Prompt, Gathering, Crafting, Fishing Minigame */}
      {(snap.nearbyPrompt || snap.gathering || snap.crafting || snap.fishing.phase !== 'idle') && (
        <div
          style={{
            position: 'fixed',
            bottom: '132px',
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '6px',
            minWidth: '280px',
          }}
        >
          {snap.fishing.phase !== 'idle' && (
            <div
              style={{
                width: '320px',
                padding: '10px 14px',
                background: 'rgba(8, 15, 26, 0.9)',
                border: '1px solid rgba(56, 189, 248, 0.65)',
                borderRadius: '6px',
                textAlign: 'center',
              }}
            >
              {snap.fishing.phase === 'waiting' && (
                <div style={{ fontSize: '12px', color: '#bae6fd', fontWeight: 700 }}>
                  🎣 กำลังรอปลากินเบ็ดที่ {snap.fishing.spotName}... (ขยับตัวเพื่อยกเลิก)
                </div>
              )}
              {snap.fishing.phase === 'minigame' && (
                <>
                  <div style={{ fontSize: '12px', color: '#fde047', fontWeight: 800, marginBottom: '6px' }}>
                    🐟 ปลากินเบ็ด! กด [Space] หรือ [R] ในแถบสีเขียว!
                  </div>
                  <div
                    style={{
                      position: 'relative',
                      height: '18px',
                      background: '#0f172a',
                      border: '1px solid #475569',
                      borderRadius: '4px',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        position: 'absolute',
                        top: 0,
                        bottom: 0,
                        left: `${snap.fishing.zoneStart * 100}%`,
                        width: `${(snap.fishing.zoneEnd - snap.fishing.zoneStart) * 100}%`,
                        background: 'rgba(34, 197, 94, 0.55)',
                      }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        top: 0,
                        bottom: 0,
                        left: `${snap.fishing.perfectStart * 100}%`,
                        width: `${(snap.fishing.perfectEnd - snap.fishing.perfectStart) * 100}%`,
                        background: 'rgba(250, 204, 21, 0.85)',
                      }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        top: 0,
                        bottom: 0,
                        left: `${snap.fishing.cursor * 100}%`,
                        width: '4px',
                        transform: 'translateX(-50%)',
                        background: '#ffffff',
                        boxShadow: '0 0 8px #fff',
                      }}
                    />
                  </div>
                </>
              )}
              {snap.fishing.phase === 'result' && (
                <div
                  style={{
                    fontSize: '13px',
                    fontWeight: 800,
                    color: snap.fishing.lastOutcome === 'miss' ? '#f87171' : '#86efac',
                  }}
                >
                  {snap.fishing.lastOutcome === 'perfect'
                    ? `★ PERFECT! ตกได้ ${snap.fishing.lastCatchName}`
                    : snap.fishing.lastOutcome === 'good'
                      ? `✓ ตกได้ ${snap.fishing.lastCatchName}`
                      : '✗ ปลาหลุดไป!'}
                </div>
              )}
            </div>
          )}

          {snap.gathering && (
            <div style={{ width: '280px', padding: '8px 12px', background: 'rgba(10, 18, 14, 0.88)', border: '1px solid rgba(74, 222, 128, 0.55)', borderRadius: '6px' }}>
              <div style={{ fontSize: '11px', fontWeight: 700, color: '#86efac', marginBottom: '4px', display: 'flex', justifyContent: 'space-between' }}>
                <span>กำลังเก็บ {snap.gathering.nodeName}</span>
                <span>{Math.min(100, Math.round((snap.gathering.elapsed / snap.gathering.duration) * 100))}%</span>
              </div>
              <div class="rpg-bar-track" style={{ height: '7px' }}>
                <div class="rpg-bar-fill-tex rpg-bar-fill-st" style={{ width: `${Math.min(100, (snap.gathering.elapsed / snap.gathering.duration) * 100)}%` }} />
              </div>
            </div>
          )}

          {snap.crafting && (
            <div style={{ width: '280px', padding: '8px 12px', background: 'rgba(20, 14, 8, 0.88)', border: '1px solid rgba(251, 191, 36, 0.55)', borderRadius: '6px' }}>
              <div style={{ fontSize: '11px', fontWeight: 700, color: '#fde68a', marginBottom: '4px', display: 'flex', justifyContent: 'space-between' }}>
                <span>กำลังคราฟ {snap.crafting.recipeName}</span>
                <span>เหลือ {snap.crafting.remainingCount}/{snap.crafting.totalCount}</span>
              </div>
              <div class="rpg-bar-track" style={{ height: '7px' }}>
                <div class="rpg-bar-fill-tex rpg-bar-fill-xp" style={{ width: `${Math.min(100, (snap.crafting.elapsed / snap.crafting.duration) * 100)}%` }} />
              </div>
            </div>
          )}

          {snap.nearbyPrompt && snap.fishing.phase === 'idle' && !snap.gathering && (
            <div
              style={{
                padding: '5px 14px',
                background: 'rgba(12, 10, 9, 0.84)',
                border: '1px solid rgba(229, 196, 122, 0.6)',
                borderRadius: '5px',
                fontSize: '11.5px',
                color: '#f3e3be',
                textAlign: 'center',
              }}
            >
              <b style={{ color: '#4ade80' }}>{snap.nearbyPrompt.name}</b> · {snap.nearbyPrompt.hint}
            </div>
          )}
        </div>
      )}

      {!snap.pointerLocked && (
        <div
          style={{
            position: 'fixed',
            top: '58px',
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '4px 14px',
            background: 'rgba(12, 10, 9, 0.72)',
            borderBottom: '1px solid rgba(229, 196, 122, 0.5)',
            fontSize: '11.5px',
            color: '#f3e3be',
            textShadow: '0 1px 3px #000',
          }}
        >
          คลิกที่หน้าจอเพื่อเริ่มเล่น · กด Ctrl หรือ Esc เพื่อปลดเมาส์
        </div>
      )}
    </div>
  );
}
