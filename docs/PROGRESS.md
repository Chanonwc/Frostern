# PROGRESS

## Current milestone
**Phase 1 Complete — 2D Oblique Hand-Drawn Engine + Semi-Chibi Heroes (2 Genders) + 5-Layer Real 2D VFX**
(ดูรายละเอียดแผนฉบับใหม่ทั้งหมดใน `docs/DESIGN.md` และ `docs/ROADMAP.md`)

## Current task
- พร้อมเริ่ม **Phase 2 — ระบบ `ออโต้` (Auto-Hunt AI) + Auto-Potion + Cozy Parchment UI ครบทุกหน้าต่าง**

## Reusable Core (ระบบเดิมใน `src/sim/` ที่ผ่านเทสต์ 24/24 และใช้ต่อได้เลย)
- Fixed-timestep Simulation Loop (`src/core/loop.ts`, `src/sim/world.ts`)
- Combat, Skill Combos, Hitstop, Super Armor / Forward Guard / I-Frame (`src/sim/systems/combat.ts`, `skills.ts`)
- Monster AI + Distance LOD + Tab Target Lock-On (`src/sim/systems/ai.ts`)
- Inventory, Gear Stats (AP/DP/GS), Shop, Enhancement + Failstack (`src/sim/systems/inventory.ts`, `enhancement.ts`)
- Life Skills (Energy, Gathering, Fishing, Processing, Cooking, Food Buffs — `src/sim/systems/lifeskills.ts`)
- Versioned LocalStorage Save/Load (`src/save/save.ts`)
- Unit & Statistical Tests (`tests/combat.test.ts`, `tests/progression.test.ts`, `tests/lifeskills.test.ts` — 24/24 passed)

## Done (ใหม่สุดอยู่บน)
- 2026-12-26 — **4-Tier Item Rarity System (ฟ้า/ม่วง/ทอง/แดง) + Per-Item Equipped Auras + Real Sliced HUD Skill Icons**:
  - เพิ่มระบบความแรร์ **4 ระดับ (ฟ้า `#38bdf8` → ม่วง `#c084fc` → ทอง `#facc15` → แดง `#ef4444`)** ใน `src/ui/itemArt.ts` และเชื่อมต่อครบทั้งกระเป๋า `[I]` (`InventoryPanel.tsx`), ร้านค้า `[B]` (`Modals.tsx`), และ Loot Toast (`Hud.tsx`)
  - ในกระเป๋า `[I]` ช่องไอเทมทั้ง 30 ช่อง, ช่องเกียร์สวมใส่ 5 ช่อง และ Tooltip แสดง **กรอบเรืองแสง + พื้นหลัง + ป้ายระดับสีตรงตามความแรร์**
  - ใน `src/render2d/renderer2d.ts` และพรีวิว Character ของ `InventoryPanel.tsx`: **เมื่อสวมใส่อุปกรณ์ (เกราะ, อาวุธ, อาวุธรอง, หมวก/หน้ากาก) จะเปล่งออร่าเรืองแสงกะพริบที่ตำแหน่งไอเทมชิ้นนั้นตามสีความแรร์** (ฟ้า/ม่วง/ทอง/แดง)
  - ตัดไอคอนสกิลจริง 9 สกิลจากแผ่น 6×6 ของผู้ใช้ลง `public/assets/2d/skills/` และแสดงบนแถบสกิล HUD (`src/ui/Hud.tsx`) พร้อมตัวนับคูลดาวน์
  - ผ่าน `npm run check` (`tsc --noEmit` + **24/24 tests** + `vite build`)
- 2026-12-26 — **Default Unarmed Novice Heroes + Live 2D Visual Paperdoll + Unique Illustrated Shop/Inventory Item Icons**:
  - สร้างตัวละครเริ่มต้น **Novice (ชุดผ้าฝ้ายเรียบๆ มือเปล่า ไม่มีของ)** ทั้งชาย/หญิง (`hero_female_novice.png`, `hero_male_novice.png`) และ **ภาพไอเทมวาดมือเฉพาะตัว 8 ชิ้น** (`item_wpn_katana.png`, `item_wpn_frost_katana.png`, `item_offhand_talisman.png`, `item_armor_kimono.png`, `item_helm_kitsune.png`, `item_helm_ribbon.png`, `item_ring_frost.png`, `item_pot_hp.png`)
  - เชื่อม **Live 2D Visual Paperdoll** ใน `src/render2d/renderer2d.ts` + `src/ui/InventoryPanel.tsx`: ถอดของทั้งหมดจะกลับเป็นตัวละครชุดเริ่มต้นเรียบๆ และเมื่อสวมใส่ **เกราะ / หน้ากากจิ้งจอก / คาตานะ / อาวุธน้ำแข็ง / โล่พัดยันต์** ในกระเป๋า `[I]` ตัวละครในเกมและหน้าต่าง Character จะเปลี่ยนชุดและถือไอเทมนั้นทันที!
  - เพิ่ม `src/ui/itemArt.ts` แสดงภาพไอเทมเฉพาะตัวครบทั้งใน **ร้านค้า `[B]` (`Modals.tsx`)** และ **กระเป๋า `[I]` (`InventoryPanel.tsx`)**
  - ผ่าน `npm run check` (`tsc --noEmit` + **24/24 tests** + `vite build`)
- 2026-12-26 — **360° Mouse/WASD Aim Fix + Multi-Mob Lag Fix + Dragon Nest / RO3 Dark-Glass HUD & Split Inventory**:
  - แก้บั๊ก **ตีขึ้นด้านบนทิศเดียว** ใน `src/core/input.ts` + `src/sim/systems/skills.ts`: ฟันได้ครบ **360° ตามทิศเมาส์ชี้** (หรือทิศ `WASD` / เป้าที่ล็อคด้วย `Tab`)
  - แก้บั๊ก **ค้าง/แลคเวลาโดนมอนรุมตีพร้อมกัน**: ไม่ให้มอนสเตอร์ใส่ `freezeTicks` ใส่ผู้เล่นใน `src/sim/systems/damage.ts` และถอด `ctx.filter` / `ctx.shadowBlur` ที่ทำให้ Canvas 2D กระตุกออกทั้งหมดใน `src/render2d/renderer2d.ts` (ใช้ 2-pass Additive Glow + particle cap ลื่น 120 FPS ตลอด)
  - รีดีไซน์ **HUD (`src/ui/Hud.tsx`)** และ **Inventory (`src/ui/InventoryPanel.tsx`)** ใหม่เป็นสไตล์ **Dragon Nest / RO3 Dark-Glass & Cyan-Steel**: โปรไฟล์กลม + แถบ HP เขียว/SP ฟ้าเพรียวบาง, มินิแมพเรดาร์กลม + ไอคอนเมนูมินิมอล, แถบสกิลด้านล่าง + แถบ EXP ยาวสุดขอบล่าง, หน้ากระเป๋าแยก 2 หน้าต่าง (`Character` + ช่องเกียร์แนวตั้งขวา และ `Inventory` 30 ช่องพร้อมแท็บกรองหมวดหมู่ `ทั้งหมด / เกียร์ / ยา-อาหาร / วัตถุดิบ`)
  - ผ่าน `npm run check` (`tsc --noEmit` + **24/24 tests** + `vite build`)
- 2026-12-26 — **Phase 1 Complete — 2D Oblique Hand-Drawn Engine + Semi-Chibi Heroes + 2D Yokai & Shrine World + 5-Layer VFX**:
  - เจนและตัดพื้นหลังโปร่งใส **10 ภาพ 2D Hand-Drawn ขอบเส้นหนาน้ำตาลเข้ม** (`public/assets/2d/`): ตัวละคร Semi-Chibi 2 เพศ (`hero_female.png`, `hero_male.png`), Props ศาลเจ้า (`prop_torii.png`, `prop_sakura.png`, `prop_crystal.png`, `prop_lantern.png`), มอนสเตอร์โยไค 4 แบบ (`mob_slime.png`, `mob_rabbit.png`, `mob_frost_imp.png`, `mob_kitsune.png`)
  - สร้าง **`src/render2d/renderer2d.ts`**: 2D High-DPI Oblique Canvas Renderer + Y-Sorting + พื้นหญ้า/หิน/หิมะแบบ Painterly + แอนิเมชัน Squash-and-Stretch / Dash Afterimages + **5-Layer Real 2D Anime VFX** (Additive Glow Crescent Slash Arcs, Impact Starbursts & Shockwave Rings, Rotating Onmyoji Magic Circles, Boss Red Telegraphs, Drifting Sakura Petals & Sparks)
  - อัปเกรด `src/ui/Hud.tsx` + `src/core/input.ts`: เมาส์อิสระไม่ต้องล็อกเคอร์เซอร์, รูปโปรไฟล์ Semi-Chibi + ปุ่มสลับเพศ `♀ หญิง / ♂ ชาย` และปุ่มเมนูคลิกได้ (`กระเป๋า / ร้านค้า / ตีบวก / คราฟ`)
  - ผ่าน `npm run check` (`tsc --noEmit` + **24/24 tests** + `vite build`)
- 2026-12-26 — **Game Direction Reset & Full Blueprint (`docs/DESIGN.md` + `docs/ROADMAP.md`)**:
  - สรุปแนวทางเกมใหม่ร่วมกับผู้ใช้: **2D Top-Down Oblique Hand-Drawn Chibi Action MMORPG** ธีม **แฟนตาซีญี่ปุ่น (ศาลเจ้า · ซากุระ · ป่าหิมะ · โยไค)**
  - กำหนดระบบหลักครบ 6 เฟส: สร้างตัวละคร 2 เพศ + 2D Layered Visual Paperdoll, คอมโบ WASD + ปุ่ม `ออโต้` + Auto-Potion, 4 แผนที่เชื่อมด้วยคริสตัลวาร์ป + บอสประจำโซน, สกิลตามอาวุธ + POE2-Style Passive Tree, ระบบการ์ดมอนสเตอร์ (ใส่ช่องเกียร์ + สมุดการ์ด), และตีบวกเกียร์ + Failstack
- 2026-12-26 — ล้างโมเดลตัวละคร 3D เก่าออกทั้งหมด เตรียมพร้อมย้ายไป 2D Oblique Engine

## Next up
1. Phase 1 — 2D Oblique Renderer + 2D Chibi Assets (ชาย/หญิง, เมืองศาลเจ้า, ป่าซากุระ, มอนสเตอร์) + Character Creation
2. Phase 2 — ระบบ `ออโต้` (Auto-Hunt) + Auto-Potion + Cozy Parchment UI เต็มรูปแบบ
3. Phase 3 — 4 แผนที่ (เมืองศาลเจ้า / ป่าซากุระ / ป่าหิมะ / ศาลเจ้าต้องสาป) + คริสตัลวาร์ป + บอสประจำโซน
4. Phase 4 — POE2-Style Passive & Skill Tree + อาวุธหลายสาย
5. Phase 5 — ระบบการ์ดมอนสเตอร์ (Card Sockets + Card Codex)
6. Phase 6 — สัตว์เลี้ยงเดินตาม, ปีก, คอสตูม, เสียง SFX/BGM
