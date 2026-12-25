import type { SkillDef } from '../data/schemas';
import type { FloatingNumber, ScreenMobBar } from '../render/renderer';

export interface MinimapBlip {
  id: number;
  dx: number; // world X offset from player
  dz: number; // world Z offset from player
  tier: 'normal' | 'elite' | 'dummy';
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
  failstack: number;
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

function SkillIcon({ id, color }: { id: string; color: string }) {
  // Crisp frost-forged inline SVG icon per skill
  if (id.includes('shield')) {
    return (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <path d="M12 3L4 6.5V12.5C4 17 7.4 20.5 12 22C16.6 20.5 20 17 20 12.5V6.5L12 3Z" stroke={color} strokeWidth="1.8" fill="rgba(251,191,36,0.16)" />
        <path d="M12 7V16M8.5 11.5H15.5" stroke="#fef08a" strokeWidth="1.6" />
      </svg>
    );
  }
  if (id.includes('spinning') || id.includes('grave')) {
    return (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="7.5" stroke={color} strokeWidth="1.8" strokeDasharray="4 2" />
        <path d="M7 17L17 7M14 7H17V10" stroke="#e0f2fe" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (id.includes('charging') || id.includes('slashing_dead')) {
    return (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <path d="M4 18L19 5M19 5L13 5.5M19 5L17.5 11" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M5 12L11 7" stroke="#fde68a" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (id.includes('slam') || id.includes('reckless')) {
    return (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <path d="M12 3V15M12 15L8 11M12 15L16 11" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <ellipse cx="12" cy="18.5" rx="7.5" ry="2.5" stroke="#e0f2fe" strokeWidth="1.5" />
      </svg>
    );
  }
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
      <path d="M5 19L18 6M15 5L19 9M6 15L9 18" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </svg>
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
  // Heading in degrees [0, 360): yaw = 0 faces -Z (North)
  const rawDeg = ((-cameraYaw * 180) / Math.PI) % 360;
  const heading = (rawDeg + 360) % 360;
  const pxPerDeg = 2.4;

  return (
    <div
      style={{
        position: 'fixed',
        top: '12px',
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
          height: '26px',
          background: 'linear-gradient(90deg, transparent 0%, rgba(8,14,26,0.82) 18%, rgba(8,14,26,0.82) 82%, transparent 100%)',
          borderBottom: '1px solid rgba(186, 230, 253, 0.28)',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {COMPASS_POINTS.map((pt) => {
          let diff = pt.deg - heading;
          if (diff > 180) diff -= 360;
          if (diff < -180) diff += 360;
          if (Math.abs(diff) > 75) return null;
          const leftPct = 50 + (diff * pxPerDeg) / 3.2;
          return (
            <div
              key={pt.label}
              style={{
                position: 'absolute',
                left: `${leftPct}%`,
                top: '4px',
                transform: 'translateX(-50%)',
                fontSize: pt.major ? '12px' : '10px',
                fontWeight: pt.major ? 800 : 600,
                color: pt.label === 'N' ? '#7dd3fc' : pt.major ? '#e5c784' : '#94a3b8',
                letterSpacing: '0.8px',
                textShadow: '0 1px 4px #000',
              }}
            >
              {pt.label}
            </div>
          );
        })}
        {/* Center Frost Diamond Indicator */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            bottom: '-3px',
            width: '6px',
            height: '6px',
            marginLeft: '-3px',
            background: '#e5c784',
            transform: 'rotate(45deg)',
          }}
        />
      </div>
      <div
        style={{
          fontSize: '10px',
          letterSpacing: '2px',
          color: 'rgba(186, 230, 253, 0.72)',
          marginTop: '3px',
          textShadow: '0 1px 4px #000',
        }}
      >
        FROSTERN · TRAINING GROUNDS
      </div>
    </div>
  );
}

function CircularMinimap({ blips, cameraYaw }: { blips: MinimapBlip[]; cameraYaw: number }) {
  const size = 122;
  const r = size / 2;
  const mapRange = 36; // meters visible to edge
  const arrowDeg = (-cameraYaw * 180) / Math.PI;

  return (
    <div
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '50%',
        background: 'radial-gradient(circle at 50% 50%, rgba(16, 28, 46, 0.9) 0%, rgba(6, 10, 18, 0.95) 100%)',
        border: '2px solid rgba(229, 199, 132, 0.65)',
        boxShadow: '0 6px 20px rgba(0,0,0,0.65), inset 0 0 14px rgba(125,211,252,0.18)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* Radar rings & crosshair */}
        <circle cx={r} cy={r} r={r * 0.62} fill="none" stroke="rgba(186,230,253,0.12)" strokeWidth="1" />
        <circle cx={r} cy={r} r={r * 0.3} fill="none" stroke="rgba(186,230,253,0.1)" strokeWidth="1" />
        <line x1={r} y1={6} x2={r} y2={size - 6} stroke="rgba(186,230,253,0.08)" strokeWidth="1" />
        <line x1={6} y1={r} x2={size - 6} y2={r} stroke="rgba(186,230,253,0.08)" strokeWidth="1" />

        {/* Mob & Dummy blips */}
        {blips.map((b) => {
          const sx = r + (b.dx / mapRange) * (r - 10);
          const sy = r + (b.dz / mapRange) * (r - 10);
          const dist = Math.hypot(sx - r, sy - r);
          if (dist > r - 7) return null;
          if (b.tier === 'dummy') {
            return <rect key={b.id} x={sx - 3} y={sy - 3} width="6" height="6" fill="#e5c784" transform={`rotate(45 ${sx} ${sy})`} />;
          }
          if (b.tier === 'elite') {
            return <circle key={b.id} cx={sx} cy={sy} r="4.2" fill="#c084fc" stroke="#f5d0fe" strokeWidth="1" />;
          }
          return <circle key={b.id} cx={sx} cy={sy} r="2.7" fill="#ef4444" />;
        })}

        {/* Player directional arrow */}
        <g transform={`translate(${r}, ${r}) rotate(${arrowDeg})`}>
          <polygon points="0,-7 5,5 0,2 -5,5" fill="#7dd3fc" stroke="#0f172a" strokeWidth="1" />
        </g>
      </svg>
      <div
        style={{
          position: 'absolute',
          top: '3px',
          left: '50%',
          transform: 'translateX(-50%)',
          fontSize: '9px',
          fontWeight: 800,
          color: '#7dd3fc',
        }}
      >
        N
      </div>
    </div>
  );
}

export function Hud({ snap }: { snap: HudSnapshot }) {
  const hpPct = Math.max(0, Math.min(100, (snap.hp / snap.maxHp) * 100));
  const spPct = Math.max(0, Math.min(100, (snap.sp / snap.maxSp) * 100));
  const stPct = Math.max(0, Math.min(100, (snap.stamina / snap.maxStamina) * 100));

  return (
    <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none' }}>
      <div class="frost-vignette" />

      {/* Floating Mob HP Bars */}
      {snap.mobBars.map((m) => (
        <div
          key={m.id}
          style={{
            position: 'fixed',
            left: `${m.x}px`,
            top: `${m.y}px`,
            transform: 'translate(-50%, -100%)',
            width: m.tier === 'elite' ? '138px' : '98px',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              fontSize: '11px',
              fontWeight: 700,
              color: m.tier === 'elite' ? '#e9d5ff' : m.tier === 'dummy' ? '#fde68a' : '#f1f5f9',
              textShadow: '0 1px 4px #000',
              whiteSpace: 'nowrap',
            }}
          >
            {m.tier === 'elite' ? '★ ' : ''}
            {m.name} <span style={{ color: '#94a3b8', fontSize: '10px' }}>Lv.{m.level}</span>
          </div>
          {m.tier !== 'dummy' && (
            <div class="rpg-bar-track" style={{ height: '6px', marginTop: '2px', borderColor: m.tier === 'elite' ? 'rgba(192,132,252,0.55)' : 'rgba(248,113,113,0.4)' }}>
              <div
                class="rpg-bar-fill"
                style={{
                  width: `${(m.hp / m.maxHp) * 100}%`,
                  background:
                    m.tier === 'elite'
                      ? 'linear-gradient(90deg, #9333ea 0%, #c084fc 100%)'
                      : 'linear-gradient(90deg, #b91c1c 0%, #ef4444 100%)',
                }}
              />
            </div>
          )}
          {m.ccState && (
            <div
              style={{
                display: 'inline-block',
                marginTop: '2px',
                padding: '1px 5px',
                fontSize: '9px',
                fontWeight: 800,
                background: 'rgba(15, 23, 42, 0.85)',
                border: '1px solid #fde047',
                borderRadius: '2px',
                color: '#fde047',
                letterSpacing: '0.6px',
              }}
            >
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
            <div style={{ fontSize: '10px', fontWeight: 800, color: '#fde68a', letterSpacing: '0.8px' }}>
              {fn.subTag}
            </div>
          )}
          <div
            style={{
              fontSize: fn.isCrit ? '25px' : '17px',
              fontWeight: 900,
              color: fn.isGuard ? '#7dd3fc' : fn.isCrit ? '#fb923c' : '#f8fafc',
            }}
          >
            {fn.text}
          </div>
        </div>
      ))}

      {/* Diamond Crosshair */}
      <div class="crosshair" />

      {/* Top-Center: Live Compass & Zone Name */}
      <CompassBar cameraYaw={snap.cameraYaw} />

      {/* Top-Left: Character Crest & Vitals */}
      <div class="frost-panel" style={{ position: 'fixed', top: '14px', left: '14px', width: '286px', padding: '10px 12px' }}>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '8px' }}>
          <div class="level-crest">
            <span style={{ fontSize: '8px', color: '#94a3b8', letterSpacing: '0.5px', lineHeight: 1 }}>LV</span>
            <span style={{ fontSize: '16px', fontWeight: 900, color: '#e5c784', lineHeight: 1.05 }}>{snap.level}</span>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 800, fontSize: '14px', letterSpacing: '0.6px', color: '#f8fafc' }}>
                WARRIOR
              </span>
              <span
                style={{
                  fontSize: '10px',
                  fontWeight: 700,
                  padding: '2px 6px',
                  borderRadius: '2px',
                  border: snap.stance === 'main' ? '1px solid #38bdf8' : '1px solid #fb7185',
                  background: snap.stance === 'main' ? 'rgba(2,132,199,0.28)' : 'rgba(190,18,60,0.32)',
                  color: snap.stance === 'main' ? '#bae6fd' : '#fecdd3',
                }}
              >
                {snap.stance === 'main' ? 'Sword & Shield' : 'Greatsword'}
              </span>
            </div>
            <div style={{ fontSize: '10px', color: '#94a3b8', marginTop: '2px' }}>
              AP {snap.ap} · DP {snap.dp} · GS <b style={{ color: '#e5c784' }}>{snap.ap + snap.dp}</b> · FS +{snap.failstack}
            </div>
          </div>
        </div>

        {/* HP */}
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', marginBottom: '2px' }}>
          <span style={{ color: '#fca5a5', fontWeight: 700 }}>HP</span>
          <span style={{ color: '#e2e8f0' }}>{Math.round(snap.hp)} / {snap.maxHp}</span>
        </div>
        <div class="rpg-bar-track" style={{ marginBottom: '5px' }}>
          <div class="rpg-bar-fill" style={{ width: `${hpPct}%`, background: 'linear-gradient(90deg, #991b1b 0%, #ef4444 100%)' }} />
        </div>

        {/* SP */}
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', marginBottom: '2px' }}>
          <span style={{ color: '#93c5fd', fontWeight: 700 }}>SP</span>
          <span style={{ color: '#e2e8f0' }}>{Math.round(snap.sp)} / {snap.maxSp}</span>
        </div>
        <div class="rpg-bar-track" style={{ marginBottom: '5px', height: '9px' }}>
          <div class="rpg-bar-fill" style={{ width: `${spPct}%`, background: 'linear-gradient(90deg, #1d4ed8 0%, #38bdf8 100%)' }} />
        </div>

        {/* ST */}
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', marginBottom: '2px' }}>
          <span style={{ color: '#86efac', fontWeight: 700 }}>STAMINA</span>
          <span style={{ color: '#e2e8f0' }}>{Math.round(snap.stamina)} / {snap.maxStamina}</span>
        </div>
        <div class="rpg-bar-track" style={{ height: '8px', marginBottom: '5px' }}>
          <div class="rpg-bar-fill" style={{ width: `${stPct}%`, background: 'linear-gradient(90deg, #15803d 0%, #4ade80 100%)' }} />
        </div>

        {/* XP */}
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9.5px', marginBottom: '2px', color: '#cbd5e1' }}>
          <span style={{ color: '#e5c784', fontWeight: 700 }}>XP</span>
          <span>{snap.xp} / {snap.xpToNext} ({Math.floor((snap.xp / Math.max(1, snap.xpToNext)) * 100)}%)</span>
        </div>
        <div class="rpg-bar-track" style={{ height: '6px' }}>
          <div class="rpg-bar-fill" style={{ width: `${Math.min(100, (snap.xp / Math.max(1, snap.xpToNext)) * 100)}%`, background: 'linear-gradient(90deg, #b45309 0%, #facc15 100%)' }} />
        </div>

        {snap.protection !== 'none' && (
          <div
            style={{
              marginTop: '7px',
              textAlign: 'center',
              fontSize: '10px',
              fontWeight: 800,
              letterSpacing: '1.2px',
              padding: '3px 6px',
              borderRadius: '2px',
              border: '1px solid rgba(229,199,132,0.55)',
              background:
                snap.protection === 'superArmor'
                  ? 'rgba(217, 119, 6, 0.34)'
                  : snap.protection === 'forwardGuard'
                    ? 'rgba(2, 132, 199, 0.34)'
                    : 'rgba(6, 182, 212, 0.38)',
              color: '#fef08a',
            }}
          >
            ◈ {snap.protection === 'superArmor' ? 'SUPER ARMOR' : snap.protection === 'forwardGuard' ? 'FORWARD GUARD' : 'EVADE · I-FRAME'}
          </div>
        )}
      </div>

      {/* Top-Right: Circular Frost Minimap + Compact Stats */}
      <div
        style={{
          position: 'fixed',
          top: '14px',
          right: '14px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: '8px',
        }}
      >
        <CircularMinimap blips={snap.minimapBlips} cameraYaw={snap.cameraYaw} />

        <div class="frost-panel" style={{ padding: '6px 10px', fontSize: '11px', minWidth: '158px', textAlign: 'right' }}>
          <div style={{ color: '#cbd5e1' }}>
            FPS <b style={{ color: '#7dd3fc' }}>{snap.fps}</b> · <b style={{ color: '#e2e8f0' }}>{snap.simMs}ms</b>
          </div>
          <div style={{ color: '#94a3b8', fontSize: '10px' }}>
            Kills <b style={{ color: '#f8fafc' }}>{snap.kills}</b> · Hitbox [F3] <b>{snap.showHitboxes ? 'ON' : 'OFF'}</b>
          </div>
          <div style={{ marginTop: '3px', paddingTop: '3px', borderTop: '1px solid rgba(186,230,253,0.18)', color: '#e5c784', fontSize: '11px' }}>
            DPS (5s): <b>{snap.dummyDps.toLocaleString()}</b>
          </div>
        </div>
      </div>

      {/* Right-Center: Frostern BDO Combo Counter */}
      {snap.comboHits > 0 && (
        <div
          key={snap.comboHits}
          class="combo-pop"
          style={{
            position: 'fixed',
            right: '36px',
            top: '42%',
            textAlign: 'right',
            textShadow: '0 2px 12px rgba(0,0,0,0.95)',
          }}
        >
          <div style={{ fontSize: '46px', fontWeight: 900, color: '#e5c784', lineHeight: 0.95, letterSpacing: '-1px' }}>
            {snap.comboHits} <span style={{ fontSize: '16px', color: '#bae6fd', letterSpacing: '2px' }}>HITS</span>
          </div>
          <div
            style={{
              height: '2px',
              margin: '4px 0',
              background: 'linear-gradient(90deg, transparent 0%, #7dd3fc 50%, #e5c784 100%)',
            }}
          />
          <div style={{ fontSize: '15px', fontWeight: 800, color: '#f8fafc' }}>
            รวม {snap.comboDamage.toLocaleString()}
          </div>
          <div style={{ fontSize: '11px', color: '#94a3b8', letterSpacing: '0.6px' }}>{snap.comboSkill}</div>
        </div>
      )}

      {/* Bottom-Left: Collapsible Controls Guide */}
      <div
        class="frost-panel"
        style={{
          position: 'fixed',
          bottom: '14px',
          left: '14px',
          padding: snap.showControls ? '8px 11px' : '5px 10px',
          fontSize: '11px',
          lineHeight: 1.5,
          color: '#cbd5e1',
          maxWidth: '285px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontWeight: 800, color: '#e5c784', fontSize: '11px', letterSpacing: '0.5px' }}>
            ปุ่มควบคุม
          </span>
          <span style={{ fontSize: '10px', color: '#7dd3fc' }}>[H] {snap.showControls ? 'ซ่อน' : 'แสดง'}</span>
        </div>
        {snap.showControls && (
          <div style={{ marginTop: '3px', fontSize: '10.5px' }}>
            <div><b>คลิกจอ</b> หมุนกล้อง · <b>Ctrl</b> ปลดเมาส์</div>
            <div><b>WASD</b> เดิน · <b>Shift+W</b> วิ่ง · <b>Shift+A/D/S</b> หลบ</div>
            <div><b>LMB×3</b> คอมโบ · <b>RMB/F</b> หนัก · <b>Shift+LMB/Q</b> AoE</div>
            <div><b>Shift+RMB/E</b> พุ่ง/ลอย · <b>C</b> สลับอาวุธ · <b>1</b> ฮีล</div>
            <div style={{ color: '#fde68a' }}><b>I</b> กระเป๋า/เกียร์ · <b>B</b> ร้านค้า · <b>N</b> ตีบวก</div>
            <div style={{ color: '#94a3b8' }}><b>5</b> Mixamo · <b>6</b> Capsule · <b>F3</b> Hitbox</div>
          </div>
        )}
      </div>

      {/* Bottom-Center: Frostern Ornate Skill Bar */}
      <div
        style={{
          position: 'fixed',
          bottom: '14px',
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '6px',
        }}
      >
        {/* Frost Emblem Accent */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', opacity: 0.85 }}>
          <div style={{ width: '48px', height: '1px', background: 'linear-gradient(90deg, transparent, #7dd3fc)' }} />
          <div
            style={{
              width: '8px',
              height: '8px',
              background: '#e5c784',
              transform: 'rotate(45deg)',
              boxShadow: '0 0 8px rgba(125,211,252,0.8)',
            }}
          />
          <div style={{ width: '48px', height: '1px', background: 'linear-gradient(90deg, #7dd3fc, transparent)' }} />
        </div>

        <div style={{ display: 'flex', alignItems: 'flex-end', gap: '6px' }}>
          {/* Quick Potion Slot */}
          <div class="skill-slot ready" style={{ width: '54px', height: '54px', borderColor: 'rgba(248,113,113,0.5)' }}>
            <span class="keycap">1</span>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M9 3H15M10 3V7L6 13.5C5.2 14.8 6.1 17 7.8 17H16.2C17.9 17 18.8 14.8 18 13.5L14 7V3" stroke="#fca5a5" strokeWidth="1.7" fill="rgba(239,68,68,0.28)" />
            </svg>
            <div style={{ fontSize: '9px', color: '#fca5a5', fontWeight: 700 }}>Pot ×{snap.potionCount}</div>
          </div>

          {/* Active Stance Skills */}
          {snap.skills.map(({ def, cd, keyLabel }) => (
            <div key={def.id} class={`skill-slot ${cd > 0 ? 'on-cd' : 'ready'}`}>
              <span class="keycap">{keyLabel}</span>
              <SkillIcon id={def.id} color={def.color} />
              <div
                style={{
                  fontSize: '9.5px',
                  fontWeight: 600,
                  color: '#e2e8f0',
                  textAlign: 'center',
                  lineHeight: 1.05,
                  maxWidth: '100%',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {def.name}
              </div>
              {cd > 0 && (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'rgba(6, 10, 18, 0.78)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '18px',
                    fontWeight: 900,
                    color: '#bae6fd',
                    borderRadius: '3px',
                  }}
                >
                  {cd.toFixed(1)}
                </div>
              )}
            </div>
          ))}

          {/* Stance Swap Slot */}
          <div class="skill-slot ready" style={{ width: '54px', height: '54px', borderColor: 'rgba(125,211,252,0.55)' }}>
            <span class="keycap">C</span>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M5 19L19 5M19 19L5 5" stroke="#7dd3fc" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
            <div style={{ fontSize: '9px', color: '#bae6fd', fontWeight: 700 }}>Swap</div>
          </div>
        </div>
      </div>

      {/* Bottom-Right: Silver + Auto-Loot Toast Feed */}
      <div
        style={{
          position: 'fixed',
          bottom: '14px',
          right: '14px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: '4px',
        }}
      >
        {snap.lootToasts.map((t) => (
          <div
            key={t.id}
            style={{
              padding: '3px 9px',
              background: 'rgba(8, 13, 22, 0.85)',
              border: '1px solid rgba(186,230,253,0.25)',
              borderRadius: '3px',
              fontSize: '11px',
              fontWeight: 700,
              color:
                t.rarity === 'level'
                  ? '#fde047'
                  : t.rarity === 'epic'
                    ? '#c084fc'
                    : t.rarity === 'rare'
                      ? '#38bdf8'
                      : t.rarity === 'silver'
                        ? '#e5c784'
                        : '#e2e8f0',
              opacity: Math.min(1, t.life),
            }}
          >
            {t.text}
          </div>
        ))}
        <div class="frost-panel" style={{ padding: '6px 12px', fontSize: '12px', fontWeight: 800, color: '#e5c784' }}>
          {snap.silver.toLocaleString()} Silver
        </div>
      </div>

      {/* Loading model banner */}
      {snap.loadingModelLabel && (
        <div
          class="frost-panel"
          style={{
            position: 'fixed',
            top: '106px',
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '7px 18px',
            fontSize: '12px',
            fontWeight: 700,
            color: '#7dd3fc',
            letterSpacing: '0.5px',
          }}
        >
          {snap.loadingModelLabel}
        </div>
      )}

      {/* Click-to-lock prompt */}
      {!snap.pointerLocked && (
        <div
          class="frost-panel"
          style={{
            position: 'fixed',
            top: '64px',
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '6px 18px',
            fontSize: '12px',
            fontWeight: 700,
            color: '#e5c784',
            letterSpacing: '0.4px',
          }}
        >
          คลิกที่หน้าจอเพื่อเริ่มเล่น · กด Ctrl หรือ Esc เพื่อปลดเมาส์
        </div>
      )}
    </div>
  );
}
