# Frostern — 2D Asset List & Image-Generation Prompt Bible

> เอกสารรวบรวมรายการ Asset 2D ทั้งหมดของเกม **Frostern** (ตัวละคร, ทรงผม, สีผม, อาวุธ, ชุดเกราะ, หมวก, ไอคอนสกิล, การ์ดมอนสเตอร์, ยา/อาหาร, มอนสเตอร์/บอส, NPC, ฉาก, VFX) พร้อม **Prompt มาตรฐาน** ที่คุมลายเส้นให้เข้าชุดกัน 100%

---

## 0. Master Style Prompt (ใช้ต่อท้ายทุก Prompt เพื่อให้ลายเส้นตรงกัน 100%)

```text
Art style: Cozy hand-drawn 2D anime RPG game art with crisp thick dark-brown outlines, vibrant clean cel-shading, MapleStory / Ragnarok / Granblue Fantasy 2D sprite quality.
Background: Pure solid bright magenta (#FF00FF) flat uniform background with ZERO shadows, ZERO floor, ZERO frames, ZERO text, ZERO labels.
```

> **กฎการเจนภาพให้ตัดพื้นหลังเนียน:**
> - ใช้พื้นหลังสีชมพูสด `#FF00FF` (Magenta) ล้วนๆ เสมอ ยกเว้นภาพ **ไอคอนสกิลสี่เหลี่ยม** (ใช้พื้นหลังสีเข้มหรือกรอบสกิลเต็มช่องได้เลย)
> - เจนเป็น **2×2 Grid (4 ชิ้นต่อภาพ)** สำหรับไอเทม/มอนสเตอร์/Props เพื่อประหยัดเวลาและคุมสไตล์ให้เหมือนกันทั้ง 4 ชิ้น
> - วางไฟล์ที่ตัดพื้นหลังใสแล้วไว้ใน `public/assets/2d/`

> **ระบบความแรร์ 4 ระดับ (Item Rarity Tiers & Equipped Auras):**
> - **ระดับฟ้า (Blue):** `#38bdf8` — ไอเทมพื้นฐาน / เริ่มต้น
> - **ระดับม่วง (Purple):** `#c084fc` — ไอเทมหายาก / ขั้นกลาง
> - **ระดับทอง (Gold):** `#facc15` — ไอเทมแรร์สูง / บอสโซน
> - **ระดับแดง (Red):** `#ef4444` — ไอเทมระดับตำนาน / มหากาพย์
> - กรอบในกระเป๋า `[I]` และออร่าที่เปล่งรอบไอเทมแต่ละชิ้นเมื่อสวมใส่จะใช้สีทั้ง 4 ระดับนี้โดยอัตโนมัติในโค้ด (`src/ui/itemArt.ts`, `src/render2d/renderer2d.ts`)

---

## 1. Character Creation (ตอนเริ่มเกม — เพศ / ทรงผม / สีผม / หน้าตา)

### 1.1 ตัวละครพื้นฐาน Default (ชุดผ้าฝ้ายเริ่มต้น มือเปล่า ไม่มีของ)
- [x] `hero_female_novice.png` — ตัวละครหญิงเริ่มต้น (3.5 หัว, เสื้อผ้าฝ้ายครีม, กางเกงสั้นเทา, บูทหนัง, มือเปล่า)
- [x] `hero_male_novice.png` — ตัวละครชายเริ่มต้น (3.5 หัว, เสื้อผ้าฝ้ายครีม, กางเกงเทา, บูทหนัง, มือเปล่า)

### 1.2 ทรงผมเริ่มต้น (Hairstyles — แยกเป็นเลเยอร์หัวหรือเลือกตอนสร้างตัวละคร)
**ฝั่งหญิง (4 ทรง):**
- [ ] `hair_f_long.png` — ผมยาวตรงปล่อยสยาย + หน้าม้าซอย *(Prompt: long straight anime hair with soft bangs)*
- [ ] `hair_f_ponytail.png` — หางม้าสูงพริ้ว *(Prompt: high flowing anime ponytail hairstyle)*
- [ ] `hair_f_bob.png` — ผมบ๊อบสั้นประบ่าดัดปลาย *(Prompt: cute shoulder-length anime bob haircut with side locks)*
- [ ] `hair_f_twintails.png` — ทวินเทลคู่ *(Prompt: cute anime twin-tails hairstyle)*

**ฝั่งชาย (4 ทรง):**
- [ ] `hair_m_spiky.png` — ผมชี้สไตล์พระเอกซามูไร *(Prompt: spiky energetic anime swordsman hair)*
- [ ] `hair_m_samurai_bun.png` — ผมมัดจุกซามูไร + ปอยหน้า *(Prompt: Japanese samurai topknot ponytail with messy front bangs)*
- [ ] `hair_m_messy.png` — ผมซอยปรกตานิดๆ สไตล์นินจา *(Prompt: cool messy layered anime boy hair covering one eyebrow)*
- [ ] `hair_m_short.png` — ผมสั้นเรียบเท่ *(Prompt: neat short tousled anime adventurer hair)*

### 1.3 จานสีผมเริ่มต้น (Hair Color Swatches — ใช้ Tint / Recolor ในโค้ดได้ทันที ไม่ต้องเจนซ้ำ!)
| ชื่อสี | Hex Code | ฟีลลิ่ง |
| :--- | :--- | :--- |
| Silver Frost (เงิน-ขาว) | `#e2e8f0` | เอกลักษณ์ Frostern |
| Midnight Black (ดำสนิท) | `#1e293b` | ซามูไรคลาสสิก |
| Sakura Pink (ชมพูซากุระ) | `#f9a8d4` | น่ารักสดใส |
| Crimson Flame (แดงเพลิง) | `#ef4444` | ดุดันสายต่อสู้ |
| Azure Sky (ฟ้าคราม) | `#38bdf8` | สายเวทน้ำแข็ง |
| Golden Sun (ทองอ่อน) | `#fde047` | อัศวินแฟนตาซี |
| Lavender Mist (ม่วงอ่อน) | `#c084fc` | ลึกลับองเมียวจิ |
| Chestnut Brown (น้ำตาลเกาลัด) | `#92400e` | นักผจญภัยอบอุ่น |

### 1.4 สีตา & อารมณ์หน้า (Eye Colors & Portrait Expressions)
- สีตา 6 สี (Tint ในโค้ด): ม่วงลาเวนเดอร์, ทองอำพัน, ฟ้าไพลิน, แดงทับทิม, เขียวมรกต, ดำ
- สีผิว 3 โทน: ขาวอมชมพู, ขาวนวล, ผิวแทนอ่อน

---

## 2. อาวุธ (Weapons — 4 สาย POE2 Build Freedom + โชว์บนตัวละครจริง + ไอคอนร้านค้า)

### 2.1 สายคาตานะ (Katana — ฟันไว, คริสูง, คอมโบพริ้ว)
- [x] `item_wpn_katana.png` — **Iron Katana (คาตานะเหล็ก)** — Tier 1 (ร้านค้า/เริ่มต้น)
- [x] `item_wpn_frost_katana.png` — **Frostfang Katana (คาตานะคมน้ำแข็ง)** — Tier 2 (ป่าหิมะ/ร้านค้า)
- [ ] `item_wpn_sakura_katana.png` — **Sakura Blossom Katana (คาตานะกลีบซากุระ)** — Tier 2 (ดรอปบอสจิ้งจอกเก้าหาง)
- [ ] `item_wpn_muramasa.png` — **Cursed Muramasa (คาตานะมุรามาสะเพลิงแดง)** — Tier 3 Epic (ดรอปบอสโชกุนโยไค)

### 2.2 สายดาบใหญ่โอดาจิ (Odachi / Greatsword — AoE กว้าง, Super Armor, ดาเมจหนัก)
- [ ] `item_wpn_odachi_steel.png` — **Steel Odachi (ดาบใหญ่เหล็กกล้า)** — Tier 1
- [ ] `item_wpn_odachi_glacier.png` — **Glacier Cleaver (โอดาจิผลึกน้ำแข็งยักษ์)** — Tier 2
- [ ] `item_wpn_odachi_shogun.png` — **Shogun's Crimson Odachi (ดาบใหญ่โชกุนสีชาด)** — Tier 3 Epic

### 2.3 สายพัดเวท / คทาองเมียวจิ (Spirit Fan / Staff — เวทธาตุระยะไกล + วงเวทย์)
- [ ] `item_wpn_fan_bamboo.png` — **Bamboo Talisman Fan (พัดไม้ไผ่ติดยันต์)** — Tier 1
- [ ] `item_wpn_staff_kitsune.png` — **Kitsune Shrine Staff (คทาศาลเจ้าจิ้งจอก)** — Tier 2
- [ ] `item_wpn_fan_frostmoon.png` — **Frost Moon War Fan (พัดศึกจันทราหิมะ)** — Tier 3 Epic

### 2.4 สายธนูมิโกะ (Yumi Bow — ยิงไว, ระยะไกล, คล่องตัว)
- [ ] `item_wpn_bow_cedar.png` — **Shrine Cedar Yumi (ธนูไม้สนศาลเจ้า)** — Tier 1
- [ ] `item_wpn_bow_sakura.png` — **Sakura Wind Bow (ธนูสายลมซากุระ)** — Tier 2
- [ ] `item_wpn_bow_starlight.png` — **Starlight Spirit Yumi (ธนูวิญญาณดารา)** — Tier 3 Epic

### 2.5 อาวุธรอง (Offhands)
- [x] `item_offhand_talisman.png` — **Shrine Buckler & Talisman Fan (โล่พัดยันต์ศาลเจ้า)**
- [ ] `item_offhand_wakizashi.png` — **Wakizashi Short Blade (ดาบสั้นวากิซาชิ)** — เพิ่ม Crit + Attack Speed
- [ ] `item_offhand_orb.png` — **Frost Spirit Orb (ลูกแก้ววิญญาณน้ำแข็ง)** — เพิ่ม SP + Magic AP
- [ ] `item_offhand_quiver.png` — **Sacred Arrow Quiver (กระบอกธนูศักดิ์สิทธิ์)** — เพิ่ม Accuracy + Bow DMG

---

## 3. ชุดเกราะ หมวก และเครื่องประดับ (Armor, Headgear & Accessories)

### 3.1 ชุดเกราะ / คอสตูม (Armor — ไอคอนในร้านค้า + Sprite สวมใส่บนตัวละคร)
- [x] `item_armor_kimono.png` + `hero_female.png` / `hero_male.png` — **Black Samurai Kimono (กิโมโนซามูไรดำ)**
- [ ] `item_armor_leather.png` — **Ronin Leather Haori (เสื้อฮาโอริหนังโรนิน)** — Tier 1 ร้านค้า
- [ ] `item_armor_frost_plate.png` — **Frostern Samurai Plate (เกราะซามูไรเหมันต์สีน้ำเงิน-เงิน)** — Tier 2 ป่าหิมะ
- [ ] `item_armor_miko.png` — **Crimson Shrine Miko / Onmyoji Robe (ชุดมิโกะ/องเมียวจิขาว-แดง)** — สายเวท
- [ ] `item_armor_shinobi.png` — **Shadow Shinobi Garb (ชุดนินจาเงา)** — สายคริ/หลบหลีก
- [ ] `item_armor_shogun.png` — **Cursed Shogun Yoroi (เกราะโชกุนดำ-ทอง-แดง)** — Tier 3 Epic

### 3.2 หมวก & เครื่องหัว (Headgear — ไอคอน + วาดซ้อนบนหัวตัวละครจริง!)
- [x] `item_helm_kitsune.png` — **Kitsune Fox Mask (หน้ากากจิ้งจอกศาลเจ้า)**
- [x] `item_helm_ribbon.png` — **Black Silk Ribbon Bow (โบว์ผ้าไหมดำ)**
- [ ] `item_helm_kasa.png` — **Ronin Straw Hat (หมวกสานซามูไร Kasa)**
- [ ] `item_helm_kabuto.png` — **Samurai Kabuto Helmet (หมวกเกราะซามูไรเขาจันทร์เสี้ยว)**
- [ ] `item_helm_sakura_pin.png` — **Sakura Blossom Hairpin (ปิ่นดอกซากุระ)**
- [ ] `item_helm_oni_horns.png` — **Frost Oni Horn Band (ที่คาดผมเขายักษ์น้ำแข็ง)**

### 3.3 เครื่องประดับ (Rings & Charms)
- [x] `item_ring_frost.png` — **Ring of Eternal Frost (แหวนเหมันต์นิรันดร์)**
- [ ] `item_ring_sakura.png` — **Sakura Petal Ring (แหวนกลีบซากุระ)**
- [ ] `item_amulet_omamori.png` — **Sacred Omamori Charm (เครื่องรางโอมาโมริ)**
- [ ] `item_neck_bell.png` — **Kitsune Gold Bell (กระดิ่งทองจิ้งจอก)**

---

## 4. ไอคอนสกิล (Skill Icons — สำหรับแถบสกิล `1–6` และ POE2 Passive Tree)

> **Prompt สำหรับเจน Skill Icon (เจนเป็น Grid 2×2 หรือ 4×4 พื้นหลังเข้มเรืองแสง):**
> `Generate a 2x2 grid of 4 square RPG skill icons in hand-drawn anime fantasy style with vibrant glowing elemental energy, dark navy background, crisp readable silhouettes, NO text:`

### 4.1 ชุดสกิลที่ตัดใช้งานจริงแล้วใน HUD (`public/assets/2d/skills/`)
- [x] `warrior_slash_1.png` — **Slash Combo** (ดาบฟันคลื่นแสงสีฟ้า)
- [x] `warrior_shield_bash.png` — **Shield Bash** (โล่แสงสีทองกระแทก)
- [x] `warrior_spinning_slash.png` — **Spinning Slash** (คลื่นจันทร์เสี้ยวหมุน)
- [x] `warrior_charging_slash.png` — **Charging Slash** (เงาพุ่งทะลวง)
- [x] `warrior_ground_slam.png` — **Ground Slam** (เปลวไฟระเบิดพื้น)
- [x] `gs_cleave_1.png` — **Greatsword Cleave** (คลื่นดาบหนักสีฟ้า)
- [x] `gs_reckless_blow.png` — **Reckless Blow** (เปลวเพลิงชาดฟาดหนัก)
- [x] `gs_grave_digging.png` — **Grave Digging** (ระเบิดเสาแสงสีทอง)
- [x] `gs_slashing_dead.png` — **Slashing the Dead** (คลื่นวิญญาณสีม่วง-แดง)

### 4.2 ชุดสกิลเพิ่มเติมสำหรับอาวุธสายอื่น & POE2 Passive Tree
- [ ] `skill_slash_combo.png` — **Iaido Triple Slash** (คลื่นดาบสีขาว-ฟ้าตัดเฉียง 3 เส้น)
- [ ] `skill_sakura_cleave.png` — **Sakura Crescent** (เสี้ยวคลื่นดาบสีชมพูซากุระพร้อมกลีบดอกไม้)
- [ ] `skill_whirlwind.png` — **Spinning Tempest** (พายุวงดาบหมุน 360° สีฟ้า-ทอง)
- [ ] `skill_ground_slam.png` — **Earthshatter Odachi** (ดาบฟาดพื้นแตกเป็นคลื่นกระแทกสีแดง-ส้ม)
- [ ] `skill_frost_nova.png` — **Frost Nova** (ผลึกน้ำแข็งระเบิดรอบตัว)
- [ ] `skill_flame_wave.png` — **Kitsune Fire Wave** (เปลวไฟวิญญาณสีส้ม-ชมพูพุ่งไปข้างหน้า)
- [ ] `skill_thunder_strike.png` — **Raijin Lightning** (สายฟ้าสีทองฟาดลงมาจากฟ้า)
- [ ] `skill_onmyoji_seal.png` — **Spirit Seal Circle** (ยันต์กระดาษและวงเวทย์องเมียวจิเรืองแสง)
- [ ] `skill_shadow_dash.png` — **Shadow Step** (เงาร่างพุ่งหลบความเร็วสูง)
- [ ] `skill_iron_guard.png` — **Forward Guard** (โล่แสงสีฟ้าป้องกันด้านหน้า)
- [ ] `skill_battle_aura.png` — **Samurai Focus** (ออร่าดาบสีทองเพิ่ม AP/Crit)
- [ ] `skill_auto_hunt.png` — **Auto-Hunt Emblem** (ดาบไขว้เรืองแสงสำหรับปุ่ม `ออโต้`)

---

## 5. ยา อาหาร หินตีบวก และวัตถุดิบ (Consumables, Enhance & Materials)

### 5.1 ยาฟื้นฟู (Potions)
- [x] `item_pot_hp.png` — **Ruby HP Potion (ยาฟื้น HP)**
- [ ] `item_pot_sp.png` — **Sapphire SP Potion (ยาฟื้น SP สีฟ้า)**
- [ ] `item_pot_elixir.png` — **Golden Spirit Elixir (ยาบัฟสีทอง)**

### 5.2 อาหารบัฟสไตล์ญี่ปุ่น (Japanese Food Buffs)
- [ ] `item_food_onigiri.png` — **Onigiri (ข้าวปั้นสาหร่าย)** — ฟื้นฟู + Move Speed
- [ ] `item_food_dango.png` — **Tri-Color Dango (ดังโงะสามสี)** — +Crit Rate
- [ ] `item_food_ramen.png` — **Hot Frostern Ramen (ราเมนร้อน)** — +AP +Max HP
- [ ] `item_food_salmon.png` — **Grilled Silver Salmon (ปลาแซลมอนย่าง)** — +AP +DP

### 5.3 หินตีบวก & วัตถุดิบ (Enhancement & Life Skills)
- [ ] `item_stone_weapon.png` — **Crimson Weapon Stone (หินตีบวกอาวุธสีแดงเรืองแสง)**
- [ ] `item_stone_armor.png` — **Azure Armor Stone (หินตีบวกเกราะสีฟ้าเรืองแสง)**
- [ ] `item_mat_ore.png` — **Frost Iron Ore (แร่เหล็กน้ำแข็ง)**
- [ ] `item_mat_wood.png` — **Sakura Timber (ไม้ซากุระ)**
- [ ] `item_mat_herb.png` — **Spirit Frost Herb (สมุนไพรวิญญาณ)**
- [ ] `item_trash_fang.png` — **Yokai Spirit Core / Fang (ลูกแก้ววิญญาณ/เขี้ยวมอนสำหรับขาย)**

---

## 6. การ์ดมอนสเตอร์ & การ์ดบอส (Monster Cards — ใส่ช่องเกียร์ & สมุดการ์ด)

> **Prompt สำหรับกรอบการ์ด / ไอคอนการ์ด:**
> `Hand-drawn 2D RPG collectible monster card illustration in thick dark-brown outline cel-shaded anime style:`
- [ ] `card_frame_common.png` — กรอบการ์ดสีเงิน-เทา (Common)
- [ ] `card_frame_rare.png` — กรอบการ์ดสีฟ้าไพลิน-ทอง (Rare)
- [ ] `card_frame_boss.png` — กรอบการ์ดบอสสีม่วง-ทองประดับลวดลายญี่ปุ่น (Epic/Boss)
- [ ] ภาพการ์ดประจำมอนสเตอร์ (ใช้ภาพมอนสเตอร์ที่เจนแล้วมาคอมโพสลงกรอบการ์ดได้อัตโนมัติในโค้ด!)

---

## 7. มอนสเตอร์ บอส และ NPC (Monsters, Zone Bosses & Town NPCs)

### 7.1 มอนสเตอร์ทั่วไป & มินิบอส
- [x] `mob_slime.png` — **Spirit Slime (สไลม์วิญญาณ)** — ป่าซากุระ
- [x] `mob_rabbit.png` — **Horned Sakura Rabbit (กระต่ายเขาตูมซากุระ)** — ป่าซากุระ
- [x] `mob_frost_imp.png` — **Frost Oni Imp (โยไคน้ำแข็ง)** — ป่าหิมะ
- [x] `mob_kitsune.png` — **Sakura Kitsune (บอสจิ้งจอกเก้าหาง)** — บอสโซน 1 ป่าซากุระ
- [ ] `mob_tanuki.png` — **Lantern Tanuki (ทานุกิถือโคมไฟ)** — ป่าซากุระ
- [ ] `mob_snow_wolf.png` — **Frostern Snow Wolf (หมาป่าหิมะ)** — ป่าหิมะ
- [ ] `mob_cursed_samurai.png` — **Cursed Ghost Samurai (ซามูไรวิญญาณ)** — ศาลเจ้าต้องสาป

### 7.2 Zone Bosses (ขนาดใหญ่กว่ามอนทั่วไป 1.6x–2x)
- [ ] `boss_frost_oni.png` — **Frost Oni Warlord (ยักษ์น้ำแข็งถือกระบองเหล็ก)** — บอสโซน 2 ป่าหิมะ
- [ ] `boss_cursed_shogun.png` — **Cursed Shogun Yokai (โชกุนโยไคเกราะดำ-เปลวไฟม่วง)** — บอสโซน 3 ศาลเจ้าต้องสาป

### 7.3 NPC เมืองหลวงศาลเจ้า
- [ ] `npc_merchant.png` — **แม่ค้ายา/ไอเทม** (ชุดกิโมโนส้ม-ครีม ถือตะกร้าขวดยา)
- [ ] `npc_blacksmith.png` — **ช่างตีเหล็ก** (ลุงช่างตีดาบญี่ปุ่น ถือค้อนตีเหล็ก ผ้าคาดหัว)
- [ ] `npc_miko_quest.png` — **มิโกะผู้ดูแลศาลเจ้า** (ชุดมิโกะขาว-แดง ให้เควสหลัก/รายวัน)

---

## 8. ฉาก Props และ 2D VFX Sprite Sheets

### 8.1 Environment Props
- [x] `prop_torii.png` — ประตูโทริอิสีชาด
- [x] `prop_sakura.png` — ต้นซากุระบานสะพรั่ง
- [x] `prop_crystal.png` — คริสตัลวาร์ปกลางลานศาลเจ้า
- [x] `prop_lantern.png` — โคมไฟศาลเจ้าไม้-หิน
- [ ] `prop_shrine_house.png` — อาคารศาลเจ้า/ร้านค้าไม้สไตล์ญี่ปุ่น
- [ ] `prop_snow_pine.png` — ต้นสนหิมะ (สำหรับโซน 2 ป่าหิมะ)
- [ ] `prop_cursed_torii.png` — ประตูโทริอิผุพังมีไฟวิญญาณม่วง (สำหรับโซน 3 ศาลเจ้าต้องสาป)
- [ ] `prop_bench_flower.png` — ม้านั่งไม้ + กระถางดอกไม้เมืองหลวง

### 8.2 2D VFX Sprite Sheets (พื้นหลังดำสนิท `#000000` สำหรับเรนเดอร์โหมด Additive `lighter`)
- [ ] `vfx_katana_slash.png` — คลื่นฟันดาบเสี้ยวพระจันทร์เรืองแสง (4 เฟรม)
- [ ] `vfx_ice_burst.png` — ผลึกน้ำแข็งระเบิดจากพื้น (4 เฟรม)
- [ ] `vfx_sakura_storm.png` — พายุกลีบซากุระหมุนวนเรืองแสง (4 เฟรม)
- [ ] `vfx_magic_circle.png` — วงเวทย์องเมียวจิสีทอง-ฟ้าละเอียดสูง

---

## 9. เฟสอนาคต (Phase 6 — สัตว์เลี้ยง, ปีก & คอสตูม)
- [ ] `pet_mini_kitsune.png` — ลูกจิ้งจอกน้อยเดินตามเก็บของ
- [ ] `pet_snow_owl.png` — นกฮูกหิมะบินตาม
- [ ] `pet_spirit_dragon.png` — ลูกมังกรฟ้าตัวจิ๋ว
- [ ] `wing_sakura.png` — ปีกกลีบซากุระ
- [ ] `wing_frost.png` — ปีกผลึกน้ำแข็ง
