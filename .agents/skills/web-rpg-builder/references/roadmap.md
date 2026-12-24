# Roadmap

กฎ: ห้ามข้าม milestone ถ้าเกณฑ์ "Done when" ของ milestone ก่อนหน้ายังไม่ผ่าน
(ยกเว้นผู้ใช้สั่ง — ให้บันทึกใน Decisions log ของ PROGRESS)

ทุก milestone ใช้ **placeholder graphics** เท่านั้น — เกณฑ์ "Done when" วัดจาก gameplay ไม่ใช่ความสวย

## M0 — Bootstrap
- TypeScript + Vite + Three.js + Preact + zod + Vitest, scripts `check`
- `core/loop.ts` fixed timestep, `core/rng.ts`, `core/events.ts`, `core/input.ts`
- debug overlay (FPS, tick time, entity count) + `window.__game` dev API
- **Done when**: `npm run check` ผ่าน, เปิดเบราว์เซอร์เห็นฉาก + พื้น + overlay FPS, ไม่มี console error

## M1 — Movement & Camera
- heightmap terrain, ตัวละคร capsule, WASD สัมพันธ์กล้อง, กล้อง third-person (pointer lock + Ctrl สลับ cursor)
- วิ่ง (Shift+W) + stamina, หลบ (Shift+A/D/S) มี i-frame, กระโดด
- กล้องไม่ทะลุพื้น/สิ่งกีดขวาง
- **Done when**: เดิน/วิ่ง/หลบบนพื้นขรุขระได้ลื่น, scenario test ของ dodge i-frame ผ่าน

## M2 — Combat Core ⭐ (สำคัญที่สุด ใช้เวลาตรงนี้ให้คุ้ม)
- SkillDef จาก data, combo resolver + input buffer + cancel windows + chain
- hitbox shapes, damage formula, protection (SA/FG/iframe), CC (knockdown, knockback, stun, float)
- hit feedback ครบตาม checklist (รวม Combo Counter + ยอดดาเมจรวม), training dummy ที่โชว์ DPS
- Warrior 6+ สกิล รวม AoE อย่างน้อย 2 สกิล + สลับสแตนซ์ด้วยปุ่ม `C` (Main ↔ Secondary)
- toggle วาด hitbox (F3)
- **Done when**: ตี dummy ต่อคอมโบ 5+ ท่าได้ไหลลื่นโดยไม่ค้าง, scenario tests ของ cancel/CC/back attack ผ่าน
  และ**ผู้ใช้ลองเล่นแล้วบอกว่าฟีลโอเค** (ถามผู้ใช้ก่อนปิด milestone นี้)

## M3 — Monsters & Grind Spot
- MonsterDef, AI FSM + telegraph + leash + pack aggro + separation + หลอด HP/เลเวลเหนือหัวมอน
- spawner/respawn, drop table, XP/level, ตาย/เกิดใหม่ที่เมือง
- **Done when**: ดึงมอน 15 ตัวแล้วกวาดด้วย AoE ได้ ที่ ≥ 55 FPS, ของดรอปเก็บได้, เลเวลขึ้นได้

## M4 — Inventory, Gear & Town
- inventory (น้ำหนัก/ช่อง), equipment slots, stats/Gear Score, tooltip
- เมือง + NPC ร้านค้า (ซื้อยา, ขายของขยะ), quickslot ยา
- save/load (localStorage + version)
- **Done when**: ฟาร์ม → ขายของ → ซื้อยา → ใส่เกียร์ที่ดรอป → AP เพิ่มเห็นผลในดาเมจ, รีเฟรชแล้วเซฟยังอยู่

## M5 — Enhancement
- ตีบวกตาม game-design.md, failstack, durability + ซ่อม, UI ลุ้น
- **Done when**: unit test สถิติอัตราสำเร็จ (seeded, 10k ครั้ง) อยู่ในช่วง ±1% ของค่าที่ตั้ง, UI ใช้งานจริงได้

## M6 — Life Skills
- energy, gathering nodes, fishing minigame, processing, cooking (อาหารบัฟ)
- **Done when**: เก็บของ → แปรรูป → ทำอาหาร → กินแล้วได้บัฟระหว่างฟาร์ม

## M7 — World & Systems
- grind spot 2–3, objective/task เชิงกลไก (ไม่มีบทพูด), contribution points, node/worker (offline progress), ม้า
- **Done when**: เล่นต่อเนื่องจาก Lv1 ถึง grind spot ที่ 3 ได้ด้วย loop ฟาร์ม → ตีบวก → ไปจุดที่ยากขึ้น

## M8 — Gameplay balance & optimize
- ปรับ XP curve, drop rate, silver/hour, ความยากแต่ละ grind spot; perf budget ผ่านทุกข้อ
- **Done when**: ผู้ใช้ลองเล่น loop หลักแล้วพอใจ

## Deferred — ทำเมื่อผู้ใช้สั่งเท่านั้น
- กราฟิก/โมเดล/อนิเมชันจริง, ธีมโลก, เนื้อเรื่อง, บอส, VFX/เสียง/เพลง, day/night/weather
- Multiplayer (authoritative server รัน `src/sim`, client prediction, party)
