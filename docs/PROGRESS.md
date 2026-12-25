# PROGRESS

## Current milestone
M6 Complete — Life Skills (Energy, Gathering, Fishing, Processing, Cooking & Food Buffs)

## Current task
- พร้อมเริ่ม M7 — Contribution Points, Objective/Task, Node & Worker (offline progress), และระบบม้า (Mount)

## Done (ใหม่สุดอยู่บน)
- 2026-12-25 — **M6 Life Skills Complete**:
  - **Energy & Offline Regen:** Energy 100/100 ฟื้น 1 ทุก 3 นาที (คำนวณ offline regen ตอนโหลดเซฟด้วย)
  - **Gathering (`[R]` ค้าง):** จุดเก็บแร่ (`Iron Ore Vein`), ไม้ (`Pine Tree`), สมุนไพร (`Frost Herb Patch`) มีเวลาเก็บ, หัก Energy, ดรอปของหายากตามเลเวล Gathering และเกิดใหม่ตามเวลา
  - **Fishing (`[R]` + มินิเกม `[Space]`):** บ่อตกปลา (`Frozen Pond`) เหวี่ยงเบ็ด → รอปลากินเบ็ด → แถบจังหวะ Green/Gold (Perfect เพิ่มโอกาสปลาหายาก `Silver Salmon`)
  - **Processing & Cooking (`[L]`):** แปรรูปวัตถุดิบเป็นแบตช์ (`Iron Ingot`, `Pine Plank`, `Herb Powder`) ทำได้ทุกที่ และทำอาหารที่กองไฟ (`Cooking Fire` จุด `(0, 19)`) ได้ `Grilled Cod`, `Frost Herb Stew`, `Salmon Feast`
  - **Food Buffs (`[2]` หรือกดกินในกระเป๋า):** บัฟ AP/DP/Crit/Move Speed มีผลจริงใน `recalcPlayerStats`, แสดงไอคอนนับเวลาถอยหลังบน HUD และเซฟ/โหลดผ่าน `localStorage`
  - **Life Skill Levels & Ranks:** เลเวล + แรงค์แยก 4 สาย (`Beginner` → `Apprentice` → `Skilled` → `Professional` → `Artisan` → `Master`)
  - **Verify:** ผ่าน `npm run check` (`tsc --noEmit` + 22/22 tests + `vite build` exit 0) และทดสอบลูปจริงในเบราว์เซอร์ครบตั้งแต่เก็บของ → ตกปลา → แปรรูป → ทำอาหาร → กินอาหารได้บัฟ AP +8 (0 console errors)
- 2026-12-25 — **M3, M4, M5 & M8 Core Loop Complete**:
  - **M3 (Grind Loop):** Auto-loot (Silver, Trash loot, Black Stone, Gear, Potions), XP curve & Level up (Lv.1–60), Town respawn (`town_1`)
  - **M4 (Inventory, Gear, Town & Save):** กระเป๋า (32 ช่อง/น้ำหนัก), ช่องสวมใส่เกียร์คำนวณ AP/DP/GS จริง, ร้านค้าเมือง (`[B]` ขายของขยะทั้งหมด/ซื้อยา/ซื้อหิน/เกียร์), Auto-save & Load (`localStorage` versioned)
  - **M5 (Enhancement + Failstack):** ตีบวก `+1` ถึง `PEN (V)` (`[N]`), Failstack, Durability & ซ่อมเกียร์, Downgrade ระดับ DUO+, ผ่านเทสต์สถิติ 10,000 ครั้งแบบ seeded (±1%)
  - **M8 (Balance & Optimization):** 3 จุดฟาร์ม (`Lv.5 Puglin`, `Lv.8 Imp Elite`, `Lv.14 Frost Imp`), Distance AI LOD (>50m throttle 10 ticks, >120m sleep), ผ่านเทสต์ sim 100 มอน (< 4ms/tick)
  - ผ่าน `npm run check`: `tsc --noEmit` + 17/17 unit/scenario/statistical tests + `vite build`
- 2026-12-25 — เชื่อมมอนสเตอร์มีกระดูก (`Puglin.glb`, `Imp.glb`) + อนิเมชันจริงจาก `UAL2_Standard.glb` (43 คลิป) + Mixamo animated character + เคลียร์ไฟล์ที่ไม่ใช้ทั้งหมด

## Next up
1. M7 — Objective/Task, Contribution Points, Node & Worker (offline progress), Mount (ม้า)
2. Art & Content (เมื่อผู้ใช้พร้อม): โมเดลตัวละครหลักจาก Blender, อาชีพที่ 2–3, UI อาร์ตจริง, ฉาก Frostern, เสียง/VFX, บอส

## Known issues
- (ยังไม่มี)

## Perf snapshots
| วันที่ | Milestone | FPS | sim ms | draw calls |
| :-- | :-- | :-- | :-- | :-- |
| 2026-12-25 | M3–M5–M8 (24 entities in arena, 100-mob headless <4ms) | ~50+ | 0.1–0.2 | ~56 |

## Decisions log
- 2026-12-25 — ใช้ Auto-loot (ของเข้าตัวอัตโนมัติ), พักงานภาพ/UI อาร์ตไว้ทำทีหลังเมื่อลง Blender
