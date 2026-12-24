# Game Design — ระบบแบบ Black Desert ที่จะทำ

## Pillars (ใช้ตัดสินใจทุกครั้งที่ไม่แน่ใจ)

1. **Combat ที่สนุกแม้จะตีมอนธรรมดา** — ถ้าตี dummy แล้วไม่สนุก อย่าเพิ่งทำระบบอื่น
2. **Grind → Loot → Enhance loop** — ความก้าวหน้ามาจากการฟาร์มและเสี่ยงตีบวก
3. **โลกที่ทำอย่างอื่นได้นอกจากต่อสู้** — life skill, worker, ม้า (ทำหลัง loop หลักเสร็จ)
4. **เล่นได้ในเบราว์เซอร์ทันที** — โหลดเร็ว, ไม่ต้องติดตั้ง, เซฟอัตโนมัติ

## Feature mapping

| ระบบใน BDO | เวอร์ชันของเรา | Milestone | Priority |
| :-- | :-- | :-- | :-- |
| Action combat, combo, CC | ตาม combat-spec.md | M2 | MVP |
| Grind spot, ฝูงมอน | spawner + AI FSM + ดึงฝูง | M3 | MVP |
| Trash loot + เงิน (silver) | ดรอปขยะ → ขาย NPC | M3–M4 | MVP |
| เลเวล / XP | Lv 1–60, XP curve ชันขึ้นเรื่อยๆ | M3 | MVP |
| Gear + AP/DP | weapon, offhand, helm, armor, gloves, shoes, ring×2, earring×2, necklace, belt | M4 | MVP |
| Enhancement + Failstack | ดูตารางด้านล่าง | M5 | MVP |
| Gathering / Fishing | กด R ที่ node ใช้ energy / fishing timing minigame | M6 | Later |
| Processing / Cooking / Alchemy | recipe + เวลาคราฟ + อาหารบัฟ/ยา | M6 | Later |
| Node & Worker | ลงทุน contribution point เชื่อม node, worker ผลิตของตามเวลาจริง (รวม offline) | M7 | Later |
| ม้า | เรียก/ขี่, วิ่งเร็ว, stamina | M7 | Later |
| Objective / task | ระบบภารกิจเชิงกลไก (ฆ่า X ตัว, เก็บ Y ชิ้น) ให้ contribution points — ไม่มีบทพูด | M7 | Later |
| Marketplace | ตลาด NPC จำลองราคา | M7 | Optional |

### เลื่อนไปทำทีหลัง (ห้ามทำจนกว่าผู้ใช้สั่ง)

กราฟิก/โมเดล/อนิเมชัน, ธีมของโลก, เนื้อเรื่อง/เควสเนื้อเรื่อง/Black Spirit, บอส, VFX/เสียง/เพลง,
day/night/weather, pet, survival, Knowledge/Amity, PvP/Guild/Node war, multiplayer

## Stats

- **AP** (พลังโจมตี), **DP** (ป้องกัน), **Accuracy**, **Evasion**, **Crit rate**,
  **Attack speed / Cast speed**, **Move speed**, HP, MP (หรือ WP/SP ตามคลาส), Stamina
- AP/DP มาจากเกียร์เป็นหลัก เลเวลให้แค่ HP/MP + skill points (เหมือน BDO)
- แสดง **Gear Score = AP + DP** ใน UI

## Enhancement (ค่าเริ่มต้นใน `data/enhancement.json`)

| ระดับเป้าหมาย | โอกาสพื้นฐาน | +ต่อ 1 failstack | เมื่อล้มเหลว |
| :-- | :-- | :-- | :-- |
| +1 ถึง +7 | 100% | — | — |
| +8 ถึง +10 | 40% → 20% | +2% | failstack +1, durability −5 |
| +11 ถึง +15 | 15% → 7% | +1.0% | failstack +1, durability −5 |
| PRI (I) | 12% | +1.0% | failstack +2, durability −10 |
| DUO (II) | 7% | +0.6% | ลดระดับลง 1, failstack +3 |
| TRI (III) | 4% | +0.4% | ลดระดับลง 1, failstack +4 |
| TET (IV) | 2% | +0.2% | ลดระดับลง 1, failstack +5 |
| PEN (V) | 0.5% | +0.05% | ลดระดับลง 1, failstack +6 |

- โอกาสสูงสุด cap ที่ 90%; ใช้ **Black Stone (weapon/armor)** เป็นวัสดุ
- failstack เป็นของตัวละคร (ไม่ใช่ของไอเทม) และรีเซ็ตเมื่อตีสำเร็จ — เก็บ/ขายเป็น "Advice" ทีหลังได้
- durability = 0 ห้ามตีบวก ต้องซ่อม (เงินหรือของซ้ำ)
- UI ตีบวกต้องโชว์: โอกาส %, failstack ปัจจุบัน, วัสดุที่ใช้ และผลสำเร็จ/ล้มเหลวชัดเจน (HTML/CSS ธรรมดาพอ)

## Economy

- รายได้หลัก = **trash loot** ขาย NPC + ของดรอปหายาก (Black Stone, accessory)
- เงินใช้กับ: ซ่อมเกียร์, ซื้อยา, จ้าง worker, ซื้อวัสดุ
- ระวังเงินเฟ้อ: บันทึก silver/hour ของแต่ละ grind spot ใน PROGRESS เมื่อปรับ drop rate

## Life skill (M6)

- **Energy**: max 100, ฟื้น 1 ต่อ 3 นาที (รวม offline) ใช้กับ gathering
- **Gathering**: กด R ค้างที่ node (แร่, ไม้, สมุนไพร) 2–4s, มีโอกาสได้ของหายาก
- **Fishing**: เหวี่ยงเบ็ด → รอ → minigame กดตามจังหวะ
- **Processing**: แปรรูปวัตถุดิบ (บด, ตัด, หลอม) เป็นแบตช์
- **Cooking / Alchemy**: recipe ใน `recipes.json`, ใช้เวลาต่อชิ้น, ได้อาหาร/ยาบัฟ
- แต่ละสายมีเลเวลของตัวเอง (Beginner → Apprentice → Skilled → Professional → Artisan → Master)

## Node & Worker (M7)

- แผนที่มี node (หมู่บ้าน, เหมือง, ฟาร์ม) เชื่อมกันเป็น graph
- ใช้ **Contribution Points** (ได้จากเควส) เชื่อม node จากเมือง
- จ้าง worker ในเมือง → ส่งไปทำงานที่ node → ได้ของทุก N นาทีจริง
- คำนวณ offline progress ตอนโหลดเซฟ (cap ไว้ เช่น 12 ชั่วโมง)

## พื้นที่ทดสอบ (ไม่มีธีม)

- แผนที่ heightmap ~1×1 km สีเรียบ + grid, ไม่มีชื่อสถานที่เชิงเนื้อเรื่อง
- `town_1`: บล็อก NPC placeholder (ร้านยา, ซ่อม/ตีบวก, คลัง) + จุดเกิด
- `grind_spot_1..3`: ฝูงมอนเลเวลไล่กัน + training dummy ใกล้ town
- ไม่มี boss field
