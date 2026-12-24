# Verification

ทุกงานต้องผ่าน 3 ชั้น ตามประเภทงาน — และรายงานผู้ใช้ตามจริงว่าผ่านชั้นไหนบ้าง

## ชั้นที่ 1: `npm run check` (ทุกงาน)

typecheck + vitest + build ต้องผ่านทั้งหมด ถ้า fail ให้แก้ให้ครบก่อนรันซ้ำ

## ชั้นที่ 2: Unit & Scenario tests (งาน sim ทุกงาน)

**ต้องมีเทสต์สำหรับ**: formulas, combo resolver, cancel windows, protection/CC rules,
enhancement odds (เชิงสถิติแบบ seeded), drop tables, XP curve, save migrations,
และ data validation (schema + cross-reference ทุกไฟล์ใน `src/data/`)

**Scenario test** = ขับ sim แบบ headless ด้วย InputFrame ที่เขียนไว้ล่วงหน้า แล้วเช็ค state:

```ts
import { createTestWorld, press, hold, runTicks } from './helpers';

test('Shift+RMB after Slash I chains into Charging Slash with super armor', () => {
  const w = createTestWorld({ seed: 1, player: 'warrior', dummies: [{ at: [0, 0, 3] }] });
  press(w, 'LMB');
  runTicks(w, 18);                       // 0.3s → อยู่ใน cancelWindow ของ slash_1
  hold(w, 'Shift'); press(w, 'RMB');
  runTicks(w, 2);
  expect(w.player.combat.skillId).toBe('warrior_charging_slash');
  expect(w.player.combat.protection).toBe('superArmor');
  runTicks(w, 30);
  expect(w.dummy(0).combat.state).toBe('knockdown');
});
```

ข้อดี: agent ตรวจ "ฟีล" เชิงตัวเลข (timing, cancel, CC) ได้เองโดยไม่ต้องเปิดเบราว์เซอร์

## ชั้นที่ 3: Browser check (งาน gameplay / render / UI)

1. รัน `npm run dev` เป็น background/daemon process (port 5173) — ต้องรันแบบที่ browser เข้าถึงได้
2. ใช้ browser เปิด `http://127.0.0.1:5173`
3. ตรวจ **console ต้องไม่มี error** และ overlay แสดง FPS
4. ทำ scenario ของงานนั้นจริง (เช่น กดคอมโบใส่ dummy) — ใช้ dev API ช่วยตั้งฉาก:

```js
__game.spawn('test_mob_lv5', 15, { near: 'player' });
__game.give('black_stone_weapon', 50);
__game.teleport('grind_spot_1');
__game.setTimeScale(0.25);       // ดู cancel/hitstop แบบ slow-mo
__game.toggleHitboxes();
__game.state();                  // dump state ที่สำคัญเป็น JSON
__game.perf();                   // { fps, simMs, drawCalls, entities }
```

5. ถ่าย screenshot เป็นหลักฐาน แล้วดูภาพจริงว่าไม่มีอะไรแปลก (ตัวละครจมดิน, UI ทับกัน, ฉากดำ)
6. ปิด dev server เมื่อเสร็จ

## Perf check (ทุก milestone ตั้งแต่ M3)

`__game.spawn(<monster>, 100)` แล้วเช็ค `__game.perf()` เทียบกับ budget ใน architecture.md
บันทึกตัวเลขลง PROGRESS ทุกครั้งที่ปิด milestone

## สิ่งที่ห้ามทำ

- ห้ามลบ/skip เทสต์ที่ fail เพื่อให้ check ผ่าน — แก้โค้ดหรือแก้เทสต์ที่ผิดจริง พร้อมอธิบาย
- ห้ามรายงานว่าทดสอบในเบราว์เซอร์แล้ว ถ้าไม่ได้เปิดจริง
