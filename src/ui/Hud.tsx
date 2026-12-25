import type { SkillDef } from '../data/schemas';
import type { FloatingNumber, ScreenMobBar } from '../render/renderer';

export interface HudSnapshot {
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
  activeModel: string;
  loadingModelLabel: string | null;
  skills: { def: SkillDef; cd: number; keyLabel: string }[];
  mobBars: ScreenMobBar[];
  floatingNumbers: FloatingNumber[];
}

export function Hud({ snap }: { snap: HudSnapshot }) {
  const hpPct = Math.max(0, Math.min(100, (snap.hp / snap.maxHp) * 100));
  const spPct = Math.max(0, Math.min(100, (snap.sp / snap.maxSp) * 100));
  const stPct = Math.max(0, Math.min(100, (snap.stamina / snap.maxStamina) * 100));

  return (
    <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none' }}>
      {/* Floating Mob HP Bars */}
      {snap.mobBars.map((m) => (
        <div
          key={m.id}
          style={{
            position: 'fixed',
            left: `${m.x}px`,
            top: `${m.y}px`,
            transform: 'translate(-50%, -100%)',
            width: m.tier === 'elite' ? '130px' : '96px',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: '11px', fontWeight: 700, textShadow: '0 1px 3px #000', whiteSpace: 'nowrap' }}>
            {m.tier === 'elite' ? '★ ' : ''}
            {m.name} Lv.{m.level}
          </div>
          {m.tier !== 'dummy' && (
            <div class="bar-track" style={{ height: '6px', marginTop: '2px' }}>
              <div
                class="bar-fill"
                style={{
                  width: `${(m.hp / m.maxHp) * 100}%`,
                  background: m.tier === 'elite' ? '#c084fc' : '#ef4444',
                }}
              />
            </div>
          )}
          {m.ccState && (
            <div
              style={{
                fontSize: '10px',
                fontWeight: 800,
                color: '#fde047',
                textShadow: '0 1px 3px #000',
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
            textShadow: '0 2px 4px rgba(0,0,0,0.9)',
          }}
        >
          {fn.subTag && (
            <div style={{ fontSize: '10px', fontWeight: 800, color: '#fde047', letterSpacing: '0.5px' }}>
              {fn.subTag}
            </div>
          )}
          <div
            style={{
              fontSize: fn.isCrit ? '24px' : '17px',
              fontWeight: 900,
              color: fn.isGuard ? '#38bdf8' : fn.isCrit ? '#fb923c' : '#ffffff',
            }}
          >
            {fn.text}
          </div>
        </div>
      ))}

      {/* Crosshair */}
      <div class="crosshair" />

      {/* Top-Left: Player Status */}
      <div class="panel" style={{ position: 'fixed', top: '14px', left: '14px', width: '250px', padding: '10px 12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
          <span style={{ fontWeight: 800, fontSize: '14px' }}>Warrior Lv.10</span>
          <span
            style={{
              fontSize: '11px',
              fontWeight: 700,
              padding: '2px 7px',
              borderRadius: '4px',
              background: snap.stance === 'main' ? '#0284c7' : '#be123c',
            }}
          >
            {snap.stance === 'main' ? 'MAIN: Sword+Shield' : 'AWK: Greatsword'}
          </span>
        </div>

        <div style={{ fontSize: '11px', display: 'flex', justifyContent: 'space-between' }}>
          <span>HP</span>
          <span>
            {Math.round(snap.hp)} / {snap.maxHp}
          </span>
        </div>
        <div class="bar-track" style={{ marginBottom: '5px' }}>
          <div class="bar-fill" style={{ width: `${hpPct}%`, background: '#ef4444' }} />
        </div>

        <div style={{ fontSize: '11px', display: 'flex', justifyContent: 'space-between' }}>
          <span>SP</span>
          <span>
            {Math.round(snap.sp)} / {snap.maxSp}
          </span>
        </div>
        <div class="bar-track" style={{ marginBottom: '5px' }}>
          <div class="bar-fill" style={{ width: `${spPct}%`, background: '#3b82f6' }} />
        </div>

        <div style={{ fontSize: '11px', display: 'flex', justifyContent: 'space-between' }}>
          <span>ST</span>
          <span>
            {Math.round(snap.stamina)} / {snap.maxStamina}
          </span>
        </div>
        <div class="bar-track">
          <div class="bar-fill" style={{ width: `${stPct}%`, background: '#22c55e' }} />
        </div>

        {snap.protection !== 'none' && (
          <div
            style={{
              marginTop: '6px',
              textAlign: 'center',
              fontSize: '11px',
              fontWeight: 800,
              padding: '2px 6px',
              borderRadius: '4px',
              background:
                snap.protection === 'superArmor'
                  ? 'rgba(245,158,11,0.3)'
                  : snap.protection === 'forwardGuard'
                    ? 'rgba(56,189,248,0.3)'
                    : 'rgba(34,211,238,0.35)',
              color: '#fef08a',
            }}
          >
            {snap.protection === 'superArmor'
              ? 'SUPER ARMOR'
              : snap.protection === 'forwardGuard'
                ? 'FORWARD GUARD'
                : 'I-FRAME'}
          </div>
        )}
      </div>

      {/* Top-Right: Debug & Dummy DPS */}
      <div
        class="panel"
        style={{ position: 'fixed', top: '14px', right: '14px', padding: '8px 12px', fontSize: '12px', minWidth: '175px' }}
      >
        <div>
          FPS: <b>{snap.fps}</b> · sim: <b>{snap.simMs}ms</b>
        </div>
        <div>
          Entities: <b>{snap.entityCount}</b> · Draws: <b>{snap.drawCalls}</b>
        </div>
        <div>
          Kills: <b>{snap.kills}</b> · Hitbox [F3]: <b>{snap.showHitboxes ? 'ON' : 'OFF'}</b>
        </div>
        <div style={{ marginTop: '4px', paddingTop: '4px', borderTop: '1px solid rgba(148,163,184,0.25)', color: '#fde047' }}>
          Dummy DPS (5s): <b>{snap.dummyDps.toLocaleString()}</b>
        </div>
      </div>

      {/* Right-Center: Combo Counter + Total Damage */}
      {snap.comboHits > 0 && (
        <div
          key={snap.comboHits}
          class="combo-pop"
          style={{
            position: 'fixed',
            right: '36px',
            top: '38%',
            textAlign: 'right',
            textShadow: '0 2px 10px rgba(0,0,0,0.9)',
          }}
        >
          <div style={{ fontSize: '42px', fontWeight: 900, color: '#fbbf24', lineHeight: 1 }}>
            {snap.comboHits} <span style={{ fontSize: '18px' }}>HITS</span>
          </div>
          <div style={{ fontSize: '15px', fontWeight: 700, color: '#f8fafc', marginTop: '2px' }}>
            รวม {snap.comboDamage.toLocaleString()}
          </div>
          <div style={{ fontSize: '12px', color: '#94a3b8' }}>{snap.comboSkill}</div>
        </div>
      )}

      {/* Bottom-Left: Controls Cheat-Sheet */}
      <div
        class="panel"
        style={{
          position: 'fixed',
          bottom: '14px',
          left: '14px',
          padding: '8px 10px',
          fontSize: '11px',
          lineHeight: 1.55,
          color: '#cbd5e1',
        }}
      >
        <div style={{ fontWeight: 800, color: '#fff', marginBottom: '2px' }}>ปุ่มควบคุม (สไตล์ BDO)</div>
        <div><b>คลิกจอ</b> ล็อกเมาส์หมุนกล้อง · <b>Ctrl</b> สลับเมาส์</div>
        <div><b>WASD</b> เดิน · <b>Shift+W</b> วิ่ง · <b>Shift+A/D/S</b> หลบ (i-frame)</div>
        <div><b>LMB×3</b> คอมโบฟัน · <b>RMB / F</b> สกิลหนัก</div>
        <div><b>Shift+LMB / Q</b> AoE กวาดฝูง · <b>Shift+RMB / E</b> พุ่ง/กระแทก</div>
        <div><b>C</b> สลับอาวุธ (ตัดท่าได้) · <b>1</b> ฮีล · <b>F3</b> โชว์ Hitbox</div>
        <div><b>5</b> Mixamo (มีท่า!) · <b>6</b> Capsule · <b>7</b> Paladin · <b>8</b> Archer · <b>9</b> Priestess</div>
      </div>

      {/* Bottom-Center: Skill Bar */}
      <div
        style={{
          position: 'fixed',
          bottom: '14px',
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          gap: '6px',
        }}
      >
        {snap.skills.map(({ def, cd, keyLabel }) => (
          <div
            key={def.id}
            class="panel"
            style={{
              width: '74px',
              height: '62px',
              padding: '5px',
              position: 'relative',
              borderColor: cd > 0 ? 'rgba(148,163,184,0.2)' : def.color,
              opacity: cd > 0 ? 0.55 : 1,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ fontSize: '10px', fontWeight: 800, color: '#fde047' }}>{keyLabel}</div>
            <div style={{ fontSize: '10px', fontWeight: 600, lineHeight: 1.15 }}>{def.name}</div>
            {cd > 0 && (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'rgba(15,23,42,0.72)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '18px',
                  fontWeight: 900,
                  borderRadius: '7px',
                }}
              >
                {cd.toFixed(1)}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Loading model banner */}
      {snap.loadingModelLabel && (
        <div
          class="panel"
          style={{
            position: 'fixed',
            top: '112px',
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '7px 16px',
            fontSize: '13px',
            fontWeight: 700,
            color: '#38bdf8',
          }}
        >
          {snap.loadingModelLabel}
        </div>
      )}

      {/* Click-to-lock prompt */}
      {!snap.pointerLocked && (
        <div
          class="panel"
          style={{
            position: 'fixed',
            top: '68px',
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '7px 16px',
            fontSize: '13px',
            fontWeight: 700,
            color: '#fde047',
          }}
        >
          คลิกที่หน้าจอเพื่อเริ่มเล่น (กด Ctrl หรือ Esc เพื่อปลดเมาส์)
        </div>
      )}
    </div>
  );
}
