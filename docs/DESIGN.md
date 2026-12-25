# Frostern — Game Design Document (New Direction: 2D Japanese Fantasy Chibi Action MMORPG)

> **วิสัยทัศน์หลัก:** เกม **2D Top-Down Oblique Hand-Drawn Chibi Action MMORPG** บนเว็บ (TypeScript + Vite + Preact) ธีม **แฟนตาซีญี่ปุ่น (ศาลเจ้า · ซากุระ · ป่าหิมะ · โยไค)** ที่ผสมความน่ารักอ่านง่ายแบบ *Ragnarok Online / MapleStory*, ความอิสระในการปั้นสายสกิลแบบ *Path of Exile 2*, และความสะดวกในการฟาร์มไฮบริด (เล่นมือ WASD คอมโบมันส์ + มีโหมด `ออโต้` ช่วยฟาร์ม) แบบ *Vorax Online*

---

## 1. Art Direction & Visual Identity
- **แนวภาพ:** **2D Top-Down Oblique Hand-Drawn Semi-Chibi** (มุมมองเฉียง ~45° แบบ 2D เต็มตัว)
- **ลายเส้นและสี:** ตัวละคร **Semi-Chibi สัดส่วน 3.5–4 หัว** (บาลานซ์ทั้งความน่ารักและความเท่แบบ *Hades / Granblue / Trickster*) ขอบเส้นหนาโทนน้ำตาลเข้ม (**Thick Dark-Brown Outline**), ลงสีสไตล์ Cel-Shading สดใสละมุนตา, เงาวงรีนุ่มใต้เท้า
- **VFX สกิลจริง (5-Layer 2D Action VFX):**
  - Additive Glow Sprite VFX (`lighter` blend) สำหรับคลื่นดาบ วงเวทย์องเมียวจิ พายุซากุระ ผลึกน้ำแข็ง สายฟ้า
  - Dynamic Bezier Slash Arcs & Ribbon Trails พุ่งตามจังหวะฟันคาตานะ
  - Physics Particle Emitters (กลีบซากุระ, สะเก็ดไฟ, เกล็ดน้ำแข็ง, ฝุ่นแดช)
  - Combat Impact Juice: Hitstop Freeze, Shockwave Ring, Directional Screen Shake, Hit Flash
  - Boss Red Telegraph Warning Zones & Rotating Ground Magic Circles
- **ฉากและ Props:** พื้นแบบ Painterly 2D Tile (หินปูทาง, หญ้าเขียว, กลีบซากุระ, หิมะนุ่ม) + Props วาดมือเข้าชุดกัน (ประตูโทริอิ, ต้นซากุระ, น้ำพุ/บ่อน้ำศาลเจ้า, คริสตัลวาร์ป, โคมไฟหิน/ไม้, ม้านั่ง, ป้ายประกาศ)
- **UI & HUD:** ธีม **Parchment Cream & Dark-Brown/Gold Outline** (อบอุ่น อ่านง่าย เป็นมิตร):
  - **ซ้ายบน:** การ์ดโปรไฟล์ Chibi + ชื่อ + Base Lv / Job Lv + Gold + แถบ HP (แดง) / SP (ฟ้า)
  - **ซ้ายกลาง:** กล่องเควส `[หลัก]` / `[รายวัน]` โปร่งแสง
  - **ขวาบน:** ปุ่มเมนูไอคอนน่ารัก + Minimap สี่เหลี่ยม + ป้ายชื่อแผนที่ + นาฬิกากลางวัน/กลางคืน
  - **กลางล่าง:** แถบสกิล `1–6` + สลับแถบ `1/2` + ช่องยา `7–8` (พร้อมตั้งค่าออโต้ปั๊มยา `<35% HP` / `<20% SP`) + แถบ **Base EXP / Job EXP** ยาวสุดขอบล่าง
  - **ขวาล่าง:** ปุ่ม **`ออโต้` (Auto-Hunt)** + ปุ่มลัดกลม (`X` นั่งพัก/โต้ตอบ, `Shift` หลบ/พุ่ง, `Space` กระโดด/สกิลพิเศษ)
  - **ใต้เท้าตัวละคร/มอนสเตอร์:** ชื่อตัวละคร/มอนสเตอร์ + แถบ HP/SP ที่คมชัด

---

## 2. Character System (2 Genders + Visual Paperdoll + POE2-Style Build Freedom)
- **หน้าสร้างตัวละคร (Character Creation):**
  - เลือกเพศได้ **2 เพศ (ชาย / หญิง)** + ตั้งชื่อ + เลือกสีผม/ทรงผมเริ่มต้น
- **Visual Layered 2D Paperdoll:**
  - ตัวละครประกอบจากเลเยอร์ 2D แยกอิสระ (`Shadow` → `Back Hair / Cape` → `Body Base` → `Outfit / Armor` → `Head / Eyes / Front Hair` → `Hat / Ribbon` → `Weapon`)
  - **ใส่อะไรโชว์อันนั้นจริง!** เปลี่ยนชุดเกราะ หมวก/โบว์ หรืออาวุธในกระเป๋า ตัวละครบนหน้าจอเปลี่ยนชุดและอาวุธทันที
- **ระบบสกิลและพาสซีฟสไตล์ POE2 (Classless / Open Build):**
  - อาวุธที่สวมใส่ปลดล็อกสกิลพื้นฐานของอาวุธนั้น (เช่น **คาตานะ** เน้นฟันไว+คริ, **ดาบใหญ่โอดาจิ** เน้น AoE หนัก+Super Armor, **พัดเวท/คทาองเมียวจิ** เน้นเวทน้ำแข็ง/ไฟระยะไกล, **ธนูมิโกะ** เน้นยิงไว+คล่องตัว)
  - ผู้เล่นนำแต้ม **Job / Passive Points** ไปอัปบน **Skill & Passive Tree แบบเปิดอิสระ** (ผสมสายได้ เช่น *นักดาบคาตานะสายน้ำแข็งแช่แข็ง*, *ซามูไรสายคริหลบหลีก*, *นักเวทสายถึกยืนแทงก์*)

---

## 3. Core Gameplay & Controls (Hybrid Action + Auto-Hunt)
- **ควบคุมมือเต็มรูปแบบ (Action Feel):**
  - `WASD` เดิน/วิ่ง 8 ทิศทาง (หรือคลิกเดินบนพื้น)
  - `1–6` / `LMB` / `RMB` กดคอมโบสกิล (มีจังหวะ Windup, Hitstop, Knockback/Knockdown, Forward Guard, Super Armor)
  - `Shift` พุ่งหลบ (Dodge I-frame), `Tab` ล็อคเป้า, `7/8` กดใช้ยา (หรือตั้งออโต้ปั๊มเมื่อ HP/SP ต่ำกว่าเกณฑ์)
- **โหมด `ออโต้` (Auto-Hunt Toggle):**
  - กดปุ่ม `ออโต้` (หรือปุ่มลัด `Z`) เพื่อให้ตัวละครวิ่งหามอนสเตอร์ใกล้สุด วนคอมโบสกิลตามคูลดาวน์ หลบวงแดงบอสเบื้องต้น และเก็บของอัตโนมัติ — ผู้เล่นกด `WASD` แทรกเพื่อคุมเองได้ทันทีทุกเมื่อ

---

## 4. World Structure & Boss Zones (4 Maps via Warp Crystal)
ผู้เล่นเดินทางข้ามแผนที่ผ่าน **คริสตัลวาร์ป (Warp Crystal)** กลางเมืองหรือประตูวาร์ปขอบแมพ:
1. **เมืองหลวงศาลเจ้า (Shrine Capital — Safe Zone):**
   - จุดเกิดปลอดภัย, คริสตัลวาร์ปกลางลาน, NPC แม่ค้ายา/อุปกรณ์, ช่างตีเหล็กตีบวก, กระดานเควสหลัก/รายวัน, บ่อน้ำพุ/ต้นซากุระยักษ์
2. **ป่าซากุระ (Sakura Grove — Lv.1–15):**
   - มอนสเตอร์เริ่มต้น (เช่น สไลม์วิญญาณ, กระต่ายเขาตูม, คัปปะ/ทานุกิ)
   - **Zone Boss:** *จิ้งจอกเก้าหาง (Sakura Kitsune)* — ดรอปอาวุธแรร์ + การ์ดบอส Kitsune
3. **ป่าหิมะฟรอสเทิร์น (Frostern Snow Forest — Lv.15–35):**
   - มอนสเตอร์ระดับกลาง (Puglin, Frost Imp, โยไคหิมะ)
   - **Zone Boss:** *ยูกิอนนะ / ยักษ์น้ำแข็ง (Frost Oni)* — ดรอปเซตเกราะน้ำแข็ง + การ์ดบอส
4. **ศาลเจ้าต้องสาป (Cursed Torii Shrine — Lv.35–60):**
   - มอนสเตอร์ระดับสูง + Elite
   - **Zone Boss:** *โชกุนโยไค (Cursed Shogun)* — ดรอปคาตานะระดับ Epic/Legendary + การ์ดบอส

---

## 5. Progression, Monster Cards & Gear Enhancement
- **Dual Leveling:**
  - **Base Level (Lv.1–60):** เพิ่ม HP/SP พื้นฐานและปลดล็อกโซน/เกียร์
  - **Job / Mastery Level (Job Lv.1–50):** ได้แต้มอัป **Skill & Passive Tree**
- **ระบบการ์ดมอนสเตอร์ (Hybrid RO + Vorax):**
  - มอนสเตอร์ทุกชนิดและบอสมีโอกาสดรอป **การ์ดประจำตัว** (ระดับ Common / Uncommon / Rare / Epic / Boss)
  - **ใส่ช่องในเกียร์ (Card Sockets):** อาวุธ/เกราะ/เครื่องประดับมีช่องใส่การ์ด (`1–2 ช่อง`) เพิ่มเอฟเฟกต์พิเศษ (เช่น +Crit, +ดูดเลือด, +โอกาสแช่แข็ง, +ดาเมจบอส)
  - **สมุดสะสมการ์ด (Card Codex):** ลงทะเบียนการ์ดเข้าสมุดเพื่อรับ **สเตตัสถาวรติดตัว** (AP, DP, HP, Crit, Drop Rate)
- **ระบบตีบวกอุปกรณ์ (`+1` ถึง `+15`) และระดับความแรร์ 4 ระดับ:**
  - ไอเทมและอุปกรณ์ทุกชิ้นแบ่งเป็น **4 ระดับความแรร์**: **ฟ้า (`#38bdf8`) → ม่วง (`#c084fc`) → ทอง (`#facc15`) → แดง (`#ef4444`)**
  - **กรอบสีตามความแรร์ในกระเป๋า `[I]` / ร้านค้า `[B]` / ตีบวก `[N]`:** ช่องไอเทมทุกช่องแสดงกรอบเรืองแสงและป้ายระดับสีตรงตามความแรร์
  - **ออร่าประจำไอเทมเมื่อสวมใส่ (Per-Item Equipped Aura):** เมื่อสวมใส่อุปกรณ์ (อาวุธ, ชุดเกราะ, หมวก/เครื่องหัว, อาวุธรอง) ตัวละครในฉาก 2D และหน้าต่าง Character จะเปล่งออร่าเรืองแสงตามสีความแรร์ของไอเทมแต่ละชิ้นที่ใส่จริง
  - ใช้หินตีบวก + ระบบ **Failstack** (ตีพลาดสะสมแต้มเพิ่มโอกาสติด) + ซ่อม Durability ที่ช่างตีเหล็ก
- **ระบบเควส:** เควสเนื้อเรื่องหลัก (`[หลัก]`) นำทางทีละโซน + เควสรายวัน (`[รายวัน]`) ล่ามอน/ล่าบอสรับทองและหินตีบวก

---

## 6. Future Phases (หลัง Core Loop สมบูรณ์)
- **สัตว์เลี้ยงเดินตาม (Pets):** นกฮูก/ลูกมังกร/จิ้งจอกน้อย เดินตามผู้เล่น + เก็บของ + ให้บัฟติดตัว
- **ปีก & คอสตูม (Wings & Cosmetics):** ปลดล็อกปีก/ชุดแฟชั่นจากบอสและกิจกรรม
- **Life Skills เสริม:** ตกปลา เก็บสมุนไพร ทำอาหารบัฟ (มีโค้ดพื้นฐานพร้อมใน `src/sim/systems/lifeskills.ts` แล้ว)

---

## 7. Technical Architecture (Reuse Proven `src/sim/` Core!)
- **`src/sim/` (Pure TypeScript, Zero Render Dependency):**
  - คงโครงสร้าง Fixed-Timestep Simulation, Combat, AI, Inventory, Enhancement, Save/Load และ Vitest Unit Tests ไว้ทั้งหมด — ขยายเพิ่ม `autoHunt.ts`, `cards.ts`, `skillTree.ts`, `zones.ts`, `quests.ts`
- **`src/render2d/` (New 2D Oblique Canvas / Pixi-like Renderer):**
  - เปลี่ยนจาก 3D Three.js เป็น **2D High-DPI Canvas Renderer** (วาด Painterly Tile Map, Y-Sorted 2D Props, Layered 2D Paperdoll Chibi Sprites, Slash/Magic Circle VFX, Floating Damage, Snow/Sakura Petals ที่ 60–120 FPS ลื่นทุกเครื่อง!)
- **`src/ui/` (Preact):**
  - ยกเครื่อง UI เป็นธีม **Parchment Cream & Thick Dark-Brown Outline** ครบทุกหน้าจอ (HUD, Paperdoll Inventory + Card Sockets, Skill Tree, Card Codex, Warp Crystal Map, Shop, Enhancement)
