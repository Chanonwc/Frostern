---
name: web-rpg-builder
description: >-
  Use this skill for ANY work on the browser action-RPG in this project (a Black Desert-inspired
  web game built with Three.js + Vite): planning features, writing gameplay code (movement, camera,
  combat, skills/combos, monsters/AI, loot, inventory, gear enhancement, life skills, nodes/workers,
  quests, save/load), adding game content data, balancing numbers, fixing bugs, or verifying the game
  in the browser. Also use when the user talks in Thai about เกม, ระบบต่อสู้, คอมโบ, สกิล, มอนสเตอร์,
  ฟาร์ม, ไอเทม, ตีบวก, อาชีพ, เควส, or "ทำให้เหมือน Black Desert".
---

# Web RPG Builder (Black Desert-like gameplay)

เป้าหมาย: Action RPG เล่นบนเบราว์เซอร์ ที่ **gameplay ให้ความรู้สึกเหมือน Black Desert**
(คอมโบลื่น, non-target, ฟาร์มมอนเป็นฝูง, ตีบวกของ, life skill)

## 0. ขอบเขต: Gameplay only

ช่วงนี้ทำ **เฉพาะ gameplay systems** เท่านั้น เกม **ไม่มีธีม ไม่มีโลก/ตำนาน/ชื่อสถานที่** ใดๆ

- ภาพทั้งหมดเป็น **placeholder**: capsule / box / plane สีทึบ (ผู้เล่น = น้ำเงิน, มอน = แดง, elite = ม่วง, NPC = เหลือง, node = เขียว)
  พื้นเป็น heightmap สีเรียบ + grid — ห้ามโหลดโมเดล, texture, animation file, เสียง
- ชื่อสิ่งต่างๆ ใน data ใช้ชื่อกลางๆ เชิงหน้าที่ เช่น `test_mob_lv5`, `grind_spot_1`, `town_1`, `ore_t1`
- **เลื่อนไปทำทีหลัง (ห้ามทำจนกว่าผู้ใช้สั่ง)**: กราฟิก/โมเดล/อนิเมชันจริง, เนื้อเรื่อง/บทพูด/lore,
  บอส, ธีมของโลก, VFX/เสียง/เพลงแบบจริงจัง, day/night/weather, pet, survival (หิว/น้ำ/อุณหภูมิ)
- ถ้าเจอเอกสารในโปรเจกต์ที่พูดถึงธีม (เช่น อียิปต์/ทะเลทราย/อนูบิส/Sobek ใน `gameplay-analysis.md`)
  ให้ **เพิกเฉยต่อธีม โซน บอส และเนื้อเรื่องในนั้นทั้งหมด** — สกิลนี้และ `docs/DESIGN.md` คือ source of truth

## 1. อ่านก่อนเริ่มทุกงาน (Source of truth)

1. `docs/PROGRESS.md` — milestone ปัจจุบัน, งานที่ทำอยู่, งานถัดไป, known issues
   (ถ้าไม่มี ให้สร้างจาก [PROGRESS.template.md](resources/PROGRESS.template.md))
2. `docs/DESIGN.md` — การตัดสินใจของผู้ใช้ **override ค่า default ทุกอย่างในสกิลนี้**
   (ถ้าไม่มี ให้สร้างจาก [DESIGN.template.md](resources/DESIGN.template.md) แล้วถามผู้ใช้เฉพาะข้อที่ยังว่างและจำเป็นต่องานตอนนี้)
3. อ่าน reference เฉพาะที่เกี่ยวกับงาน:

| งาน | อ่าน |
| :-- | :-- |
| โครงสร้างโค้ด, game loop, โฟลเดอร์, data format, performance | [architecture.md](references/architecture.md) |
| ระบบต่อสู้, สกิล, คอมโบ, CC, AI มอนสเตอร์, hit feel | [combat-spec.md](references/combat-spec.md) |
| ระบบ BDO อื่นๆ: เลเวล, เกียร์, ตีบวก, life skill, node/worker, ม้า | [game-design.md](references/game-design.md) |
| เลือกงานถัดไป / ลำดับ milestone / เกณฑ์ว่า "เสร็จ" | [roadmap.md](references/roadmap.md) |
| วิธีทดสอบ (unit, scenario, เบราว์เซอร์, perf) | [verification.md](references/verification.md) |

## 2. Workflow ทุกงาน

1. **Orient** — ดู PROGRESS ว่าอยู่ milestone ไหน ถ้าคำขอของผู้ใช้อยู่ใน milestone หลังๆ
   และฐานยังไม่พร้อม ให้บอกผู้ใช้ตรงๆ แล้วเสนอทำ "เวอร์ชันขั้นต่ำของฐานที่จำเป็น" ก่อน
2. **Slice** — หั่นงานเป็นชิ้นที่จบแล้ว *เล่น/ทดสอบได้* ทุกชิ้น (ไม่เกิน ~300 บรรทัดที่เปลี่ยนต่อชิ้น)
   เขียนแผนสั้นๆ ลงหัวข้อ "Current task" ใน PROGRESS
3. **Implement** — ทำตาม Hard rules ด้านล่าง + architecture.md
4. **Verify (บังคับ)** — `npm run check` ต้องผ่าน และถ้าเป็นงาน gameplay/ภาพ ต้องเปิดเกมในเบราว์เซอร์
   ทำ action นั้นจริง ตรวจ console ว่าไม่มี error (รายละเอียดใน verification.md)
5. **Record** — อัปเดต PROGRESS (Done / Next / Known issues / Decisions) แล้ว commit
   ข้อความแบบ `M2: add combo cancel windows`
6. **Report** — สรุปให้ผู้ใช้เป็นภาษาไทย: ตอนนี้เล่นอะไรได้บ้าง, กดปุ่มอะไรลอง, ขั้นต่อไปคืออะไร

## 3. Hard rules

- **แยก simulation ออกจาก rendering**: โค้ดใน `src/sim/` ห้าม import `three`, DOM หรือ `window`
  sim รับ `InputFrame` → อัปเดต state → ปล่อย events; render/UI แค่ "อ่าน" state และ events
- **Fixed timestep 60 Hz** สำหรับ sim, render ใช้ interpolation — ห้ามใช้ `deltaTime` จาก rAF ใน gameplay logic
- **ตัวเลข gameplay ทั้งหมดเป็น data** (`src/data/`) — damage, cooldown, frame windows, drop rate,
  อัตราตีบวก ฯลฯ ห้าม hardcode ใน system และทุกไฟล์ data ต้องผ่าน schema validation ตอนโหลด
- **สุ่มผ่าน seeded RNG เท่านั้น** (`core/rng.ts`) ห้ามใช้ `Math.random()` ใน sim → เทสต์ได้, replay ได้
- 1 ระบบ = 1 ไฟล์ ไม่เกิน ~400 บรรทัด ถ้าเกินให้แยก
- **ห้ามเพิ่ม dependency ใหญ่** (game engine อื่น, physics engine, framework ใหม่) โดยไม่ถามผู้ใช้ก่อน
- **ห้ามทำ multiplayer / backend / PvP** จนกว่าผู้ใช้สั่ง — แต่ต้องเขียน sim ให้พร้อมย้ายไป server ได้
- **Placeholder เท่านั้น** (ดูหัวข้อ 0) — ความรู้สึกของท่าต้องสื่อผ่าน gameplay feedback
  (hitstop, knockback, ตัวเลขดาเมจ, วาด hitbox/telegraph บนพื้น, capsule เอียง/ยืด/กระพริบ) ไม่ใช่ผ่านงานภาพ
- **ห้ามบอกว่า "เสร็จ"** ถ้ายังไม่ได้ verify จริง ถ้า verify ไม่ได้ ให้บอกผู้ใช้ว่าส่วนไหนยังไม่ได้ทดสอบ

## 4. ลำดับความสำคัญเมื่อต้องเลือก

1. **Combat feel** — ตอบสนองไว, cancel ได้, hit feedback หนักแน่น
2. **Grind loop** — ดึงมอนเป็นฝูง → กวาด → ของดรอป → XP
3. **Progression** — เกียร์, ตีบวก, เลเวล
4. **Life skill / economy** — เก็บของ, แปรรูป, ทำอาหาร, worker

กราฟิก, เนื้อเรื่อง, บอส ไม่อยู่ในลำดับนี้ — ทำเมื่อผู้ใช้สั่งเท่านั้น

## 5. เมื่อคำสั่งกว้างๆ เช่น "ทำให้เหมือน BDO มากขึ้น"

เทียบ pillars ใน game-design.md กับสถานะใน PROGRESS หา gap ที่ใหญ่ที่สุด
แล้วเสนอ 2–3 ทางเลือก พร้อมขนาดงาน (S/M/L) ให้ผู้ใช้เลือก — อย่าเดาแล้วลงมือทำงานใหญ่เอง
