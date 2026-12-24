# Combat Spec (หัวใจของความเป็น Black Desert)

สิ่งที่ทำให้ BDO "ฟีล" ต่างจาก RPG ทั่วไป และต้องมีให้ครบ:

1. **Non-target** — ทุกการโจมตีคือ hitbox ในโลก ไม่มีการล็อกเป้า
2. **Combo ด้วยการกดปุ่มผสม** — เช่น `Shift+LMB`, `S+RMB`, `W+F` แทนการกดสกิลบาร์อย่างเดียว
3. **Animation cancel / flow** — สกิลมี cancel window ที่ต่อไปสกิลอื่นได้ทันที ทำให้คอมโบไหลลื่น
4. **Protection** — Super Armor (SA), Forward Guard (FG), i-frame จากการหลบ
5. **CC ที่มีผลจริง** — ล้ม, กระเด็น, สตัน, ลอย แล้วตีซ้ำได้ดาเมจโบนัส (down/air/back attack)
6. **ฟาร์มเป็นฝูง** — สกิล AoE กวาดมอน 10–20 ตัวพร้อมกัน
7. **Hit feel หนัก** — hitstop, กล้องสั่น, ตัวเลขดาเมจหลายฮิต, เอฟเฟกต์

## Keymap (default, เก็บใน `data/keymap.json`)

| ปุ่ม | การกระทำ |
| :-- | :-- |
| WASD | เดิน (ทิศสัมพันธ์กับกล้อง) |
| Mouse | หมุนกล้อง (pointer lock ใน combat mode) |
| Ctrl | สลับ cursor mode / combat mode |
| LMB / RMB | โจมตีพื้นฐาน / โจมตีหนัก |
| Shift (ค้าง) + W | วิ่งเร็ว (ใช้ stamina) |
| Shift + A/D/S | หลบ (i-frame) |
| Space | กระโดด |
| Q, E, F, Z, X | สกิล (ผสมกับ Shift / ทิศทาง / LMB / RMB ได้) |
| C | สลับสแตนซ์ / ชุดสกิล (Main ↔ Secondary/Awakening) |
| 1–0 | Quickslot (ยา, สกิล) |
| R | Interact / เก็บของ / คุย NPC |
| I, K, M, Esc | Inventory, Skills, Map, Menu |

## Combat state machine (ตัวละครและมอน)

```text
Idle ⇄ Move ⇄ Sprint
  │  → Skill(id, t)  → (จบ / cancel) → Idle หรือ Skill อื่น
  │  → Dodge          (i-frame บางช่วง)
  │  → Jump/Air
ถูกโจมตี → Hitstun | Knockback | Knockdown | Stun | Float | Grabbed
Knockdown → Getup (i-frame สั้น) → Idle
HP = 0 → Dead
```

## SkillDef (ตัวอย่าง `data/skills/warrior.json`)

```json
{
  "id": "warrior_slash_1",
  "name": "Slash I",
  "input": { "keys": ["LMB"], "hold": [], "context": "ground" },
  "chainFrom": [],
  "cost": { "mp": 0, "stamina": 0 },
  "cooldown": 0,
  "duration": 0.55,
  "cancelWindow": [0.25, 0.55],
  "cancelInto": ["any"],
  "protection": [{ "type": "none" }],
  "rootMotion": { "forward": 1.0, "from": 0.05, "to": 0.2 },
  "hits": [
    {
      "at": 0.15,
      "shape": { "type": "arc", "radius": 3.0, "angleDeg": 120 },
      "damagePct": 120, "hitCount": 1, "maxTargets": 8,
      "cc": null, "hitstop": 0.05, "knockback": 0.5
    }
  ],
  "pose": "swing_right"
}
```

```json
{
  "id": "warrior_charging_slash",
  "name": "Charging Slash",
  "input": { "keys": ["RMB"], "hold": ["Shift"], "context": "ground" },
  "chainFrom": [{ "skill": "warrior_slash_*", "window": [0.2, 0.55] }],
  "cost": { "mp": 40, "stamina": 0 },
  "cooldown": 6,
  "duration": 0.9,
  "cancelWindow": [0.6, 0.9],
  "cancelInto": ["any"],
  "protection": [{ "type": "superArmor", "from": 0.0, "to": 0.7 }],
  "rootMotion": { "forward": 5.0, "from": 0.1, "to": 0.4 },
  "hits": [
    {
      "at": 0.35,
      "shape": { "type": "line", "length": 6, "width": 2 },
      "damagePct": 380, "hitCount": 3, "maxTargets": 10,
      "cc": { "type": "knockdown", "duration": 1.5 }, "hitstop": 0.08, "knockback": 1.5
    }
  ],
  "pose": "lunge"
}
```

Shape ที่รองรับ: `arc` (พัด), `circle` (รอบตัว), `line` (กล่องยาวด้านหน้า), `ring`, `projectile`

`pose` = ชื่อ procedural pose ของ capsule placeholder (เอียง/ยืด/หมุน) — ช่อง `animation`/`vfx`/`sfx`
จะเพิ่มทีหลังเมื่อผู้ใช้สั่งให้ทำงานภาพ/เสียง

## Input resolution (combo resolver)

1. เก็บ input ลง **buffer 0.2 วินาที**
2. หาสกิลที่ `input` ตรงกับปุ่มใน buffer + ปุ่มที่ค้างอยู่ + `context` (ground/air/mounted)
3. เลือกสกิลที่ **specific ที่สุด** (จำนวนปุ่มผสมมากกว่าชนะ) → `chainFrom` ที่ตรงชนะสกิลทั่วไป
4. เปลี่ยนสกิลได้ถ้า: อยู่ใน Idle/Move **หรือ** อยู่ใน `cancelWindow` ของสกิลปัจจุบัน และ cooldown/resource พร้อม
5. Dodge cancel ได้ตลอดใน `cancelWindow` (และสกิลที่ระบุ `"dodgeCancel": true` ได้ทุกเวลา)
6. Hold สกิล (ชาร์จ) และ chain ต่อเนื่อง (กด LMB ซ้ำ → slash_1 → slash_2 → slash_3)

## Damage & CC

ค่าเริ่มต้นใน `formulas.ts` (ปรับตัวเลขใน `data/tuning.json`):

```text
hit chance  = clamp(0.75 + (accuracy - evasion) * 0.003, 0.3, 1.0)
base        = AP * damagePct/100 * random(0.95, 1.05)
afterDP     = max(base * 0.1, base - DP * 0.6)
multipliers = crit(×1.6) × back(×1.25) × down(×1.3) × air(×1.2) × speciesBonus
damage/hit  = afterDP × multipliers        (แสดงตัวเลขทีละฮิตตาม hitCount)
```

- **Back attack**: attacker อยู่ด้านหลัง target (dot(forward_target, dir_to_attacker) < -0.3)
- **Down attack**: target อยู่ใน Knockdown; **Air attack**: target อยู่ใน Float
- **Protection**: SA = โดนดาเมจแต่ไม่โดน CC/hitstun; FG = กันดาเมจ+CC จากด้านหน้า; i-frame = ไม่โดนอะไรเลย
- **CC immunity**: หลังโดน CC แล้วลุก ให้ i-frame 0.5s และ CC ประเภทเดียวกันซ้ำภายใน 2s ไม่ติด
- **มอนทั่วไป** โดน CC ทุกชนิด; **elite** มี CC resist 50%
  (ระบบ CC gauge ของบอส — ทำเมื่อผู้ใช้สั่งให้ทำบอส)

## Hit feedback checklist (ทุกฮิตต้องมี)

- [ ] hitstop 0.03–0.1s ตามน้ำหนักฮิต (ทั้งผู้ตีและผู้โดน)
- [ ] target กระพริบขาว 1–2 เฟรม + knockback impulse
- [ ] กล้องสั่นเล็กน้อย (แรงขึ้นเมื่อ crit / ฮิตหนัก)
- [ ] ตัวเลขดาเมจลอย (crit สีส้ม, back/down attack มีป้ายกำกับ) + **Combo Counter & ยอดดาเมจรวม** (`24 HITS / รวม 23,131`) ที่รีเซ็ตเมื่อหยุดตีเกิน 3s
- [ ] **หลอด HP + ชื่อ/เลเวล** ลอยเหนือหัวมอน (billboard)
- [ ] วาด hitbox ของสกิลบนพื้นแวบสั้นๆ ระหว่าง active frames (แทน trail/VFX)
- (เสียงและ particle จริงทำทีหลัง)

## Monster AI (`sim/systems/ai.ts`)

```text
Idle/Patrol → (ผู้เล่นเข้า aggroRadius หรือโดนตี) → Alert ฝูง (มอนกลุ่มเดียวกันในรัศมี 10m aggro ตาม)
Chase → อยู่ในระยะโจมตี → Telegraph (0.4–0.8s: capsule เปลี่ยนสี + วาดพื้นที่โจมตีบนพื้น) → Attack (hitbox) → Recover
ห่างจาก spawn เกิน leashRadius → Return (วิ่งกลับ + ฟื้น HP เต็ม)
```

- MonsterDef ใน `monsters.json`: stats, aggroRadius, leashRadius, attacks[] (ใช้ format เดียวกับ SkillDef), dropTable, xp
- มอนรอบตัวผู้เล่นต้องเว้นระยะกัน (separation) ไม่ซ้อนเป็นก้อนเดียว
- **Grind spot**: spawner วางมอนเป็นกลุ่มๆ 3–6 ตัว, respawn 15–30s, ความหนาแน่นให้ผู้เล่นดึงได้ 10–20 ตัวต่อรอบ
- **Boss**: ไม่ทำตอนนี้ (ทำเมื่อผู้ใช้สั่ง)

## คลาสแรก

เริ่มด้วย **1 คลาส melee** (Warrior: ดาบ+โล่) ประมาณ 10–12 สกิล ให้คอมโบและ AoE ฟาร์มได้ดีก่อน
แล้วค่อยเพิ่มคลาสที่ 2 (ranged เช่น Ranger) เพื่อพิสูจน์ว่า data-driven จริง
