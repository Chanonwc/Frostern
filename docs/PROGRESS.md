# PROGRESS

## Current milestone
M0–M2 + Mini-M3 — Playable Combat & Mob Pack Demo (Verified)

## Current task
- รอผู้ใช้ลองเล่นเดโม่บน `http://127.0.0.1:5173` และให้ฟีดแบ็กเรื่อง combat feel

## Done (ใหม่สุดอยู่บน)
- 2026-12-25 — เชื่อมมอนสเตอร์มีกระดูก (`Puglin.glb`, `Imp.glb`) + อนิเมชันจริงจาก `UAL2_Standard.glb` (43 คลิป) + เคลียร์ไฟล์ที่ไม่ใช้ทั้งหมดให้คลีนพร้อมย้ายเครื่อง
- 2026-12-25 — เชื่อม Mixamo FBX animated character (`Sword And Shield Idle/Running/Running Slide/Slash`) + ดาบ 3D GLB และเก็บภาพ A-pose 3 มุมของตัวละครหลักไว้ใน `docs/references/`
- 2026-12-24 — สร้างและทดสอบ Playable Combat Demo (M0–M2 + Mini-M3):
  - แยก `src/sim/` ออกจาก Three.js/DOM, fixed timestep 60 Hz, seeded RNG, Zod data validation
  - ระบบต่อสู้สไตล์ BDO: 12 สกิล (Main Sword+Shield 7 สกิล + AWK Greatsword 5 สกิล สลับด้วย `C` ตัดท่าได้), input buffer 0.2s, cancel windows, Super Armor / Forward Guard / Dodge i-frame, CC (Knockdown/Float/Stun/Knockback), Back/Down/Air Attack bonus
  - 3D placeholder renderer (heightmap + grid, capsule poses, hitbox flash + enemy telegraph, camera shake) + HUD (HP/SP/ST, Combo Counter + ยอดดาเมจรวม, หลอด HP/CC เหนือหัวมอน, Dummy 5s DPS, Debug overlay)
  - ผ่าน `npm run check` (typecheck + 7/7 scenario tests + build) และทดสอบจริงในเบราว์เซอร์ (sim ~0.26ms, 28 draw calls)

## Next up
1. ปรับ combat feel ตามฟีดแบ็กผู้ใช้ (จังหวะ cancel, hitstop, ระยะกล้อง, ดาเมจ)
2. ขยาย M3 เต็ม (drop table, trash loot, XP/level, respawn) → M4 (Inventory/Gear/Town/Save)

## Known issues
- (ยังไม่มี)

## Perf snapshots
| วันที่ | Milestone | FPS | sim ms | draw calls |
| :-- | :-- | :-- | :-- | :-- |
| 2026-12-24 | Combat Demo (17 entities) | ~48–60 | 0.26 | 28 |

## Decisions log
- 2026-12-24 — ทำเฉพาะ gameplay placeholder (ไม่มีธีม, กราฟิก, เนื้อเรื่อง, บอส) และเพิ่ม Combo Counter + Stance Swap + Floating Mob HP
