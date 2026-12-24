# DESIGN — การตัดสินใจของผู้ใช้

## ขอบเขตตอนนี้
- **ชื่อเกม**: Frostern
- **ธีม (สำหรับทำทีหลังเมื่อสั่ง)**: เมืองหนาวแถบยุโรปยุคน้ำแข็ง — ตัวเอกคนเอเชียหลุดเข้าไปในดินแดนยุโรปยุคน้ำแข็ง
- **Gameplay only** — ตอนนี้ยังเป็น placeholder (capsule/box สีทึบ + พื้น grid) ยังไม่ทำกราฟิก โมเดล เนื้อเรื่อง บอส จนกว่าผู้ใช้สั่ง

## Gameplay
- คลาสแรก: Warrior (Main: ดาบ+โล่ / Secondary: ดาบใหญ่ สลับด้วยปุ่ม `C`)
- โมเดลตัวละครหลัก: เพศหญิง (จะปั้นใน Blender เป็น `.glb` ทีหลัง ช่วงนี้ใช้ capsule placeholder ก่อน)
- ระบบเก็บของ: **Auto-loot** (ของดรอปเข้าตัวอัตโนมัติ ไม่ต้องกด `R`)
- มุมกล้อง: Third-person หลังไหล่ (Pointer Lock + `Ctrl` สลับ cursor)
- Single-player ก่อน
- เพิ่มจากคลิปตัวอย่าง: Combo Counter + ยอดดาเมจรวม, หลอด HP/เลเวลเหนือหัวมอน, สลับสแตนซ์ (`C`)

## Technical
- Stack: TypeScript (strict) + Vite + Three.js + Preact + zod + Vitest
- Browser เป้าหมาย: Chrome บน PC คีย์บอร์ด+เมาส์
