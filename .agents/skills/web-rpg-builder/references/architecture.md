# Architecture

## Stack (default — `docs/DESIGN.md` override ได้)

| ส่วน | เลือก | เหตุผล |
| :-- | :-- | :-- |
| ภาษา | TypeScript (strict) | AI เขียนผิดน้อยลงเมื่อมี type; ถ้าโปรเจกต์ยังเป็น JS ให้ย้ายใน M0 |
| Build/dev | Vite | มีอยู่แล้วใน package.json |
| 3D | Three.js | มีอยู่แล้ว; เบา, เอกสารเยอะ |
| UI (HUD, inventory, ตีบวก) | Preact + HTML/CSS overlay | หน้าต่าง UI ซับซ้อน เขียนด้วย DOM ง่ายกว่าวาดใน WebGL |
| Data validation | zod | จับ data ผิดตั้งแต่โหลด |
| Test | Vitest | เทสต์ sim แบบ headless |
| Physics | **ไม่ใช้ engine** — heightmap + วงกลมชนกันบนระนาบ XZ | เพียงพอสำหรับ BDO-style; ใช้ Rapier ได้เมื่อผู้ใช้อนุมัติเท่านั้น |
| Save | localStorage (JSON มี `version` + migrations) | single-player ก่อน |
| Multiplayer (อนาคต) | Colyseus / WebSocket authoritative server ที่รัน `src/sim` ตัวเดียวกัน | เหตุผลที่ต้องแยก sim |

## โครงสร้างโฟลเดอร์

```text
src/
  main.ts                 # bootstrap: โหลด data → สร้าง sim → render → UI → loop
  core/
    loop.ts               # fixed-timestep accumulator (60 Hz) + render interpolation
    rng.ts                # seeded RNG (mulberry32 หรือ sfc32)
    events.ts             # typed event queue (sim → render/ui/audio)
    input.ts              # keyboard/mouse → InputFrame ต่อ tick (pressed/held/released, mouse delta)
    math.ts
  sim/                    # ห้าม import three / DOM
    world.ts              # entity store, spatial hash grid, tick order
    types.ts              # Entity, Stats, CombatState, InputFrame ...
    formulas.ts           # damage, hit chance, crit, XP curve — pure functions
    systems/
      playerIntent.ts     # InputFrame → intent (move dir, skill request)
      skills.ts           # combo resolver, phases, cancel windows, input buffer
      movement.ts         # velocity, heightmap, collision, root motion ของสกิล
      hitDetection.ts     # hitbox shapes vs hurt circles
      damage.ts           # damage + CC + protection (SA/FG/iframe)
      ai.ts               # monster FSM
      spawner.ts          # grind spot spawn/respawn
      loot.ts             # drop tables
      progression.ts      # XP, level, skill points
      inventory.ts
      enhancement.ts      # ตีบวก + failstack
      lifeskill.ts        # gathering, processing, cooking
      workers.ts          # node/worker production (รวม offline progress)
  data/
    schemas.ts            # zod schemas ของทุกไฟล์ด้านล่าง
    classes/*.json        # stat base + รายการสกิลของแต่ละคลาส
    skills/*.json
    monsters.json  items.json  dropTables.json  enhancement.json
    recipes.json   zones.json  quests.json  keymap.json  tuning.json
  render/
    scene.ts  camera.ts  terrain.ts  lighting.ts (แสงคงที่ธรรมดา)
    entityViews.ts        # sync จาก sim state; InstancedMesh สำหรับมอนจำนวนมาก
    poses.ts              # combat state → procedural pose ของ capsule (เอียง/ยืด/หมุน/กระพริบ) — ไม่มี animation file
    telegraph.ts          # วาดพื้นที่โจมตีบนพื้น (ทั้งของผู้เล่นและมอน)
    damageNumbers.ts  hitstop.ts  debugDraw.ts (วาด hitbox)
  ui/                     # Preact components
    Hud.tsx SkillBar.tsx Inventory.tsx Equipment.tsx Enhance.tsx Crafting.tsx WorldMap.tsx
  save/  save.ts migrations.ts
  debug/ overlay.ts devApi.ts   # window.__game (dev only)
tests/
  *.test.ts               # unit + scenario tests
# ยังไม่มี public/assets — ไม่ใช้โมเดล/texture/เสียงจนกว่าผู้ใช้สั่ง
```

## Game loop

```text
rAF → accumulator += frameTime (clamp 0.25s)
  while accumulator >= DT (1/60):
      inputFrame = input.sample()
      sim.tick(inputFrame, DT)          # deterministic
      accumulator -= DT
  alpha = accumulator / DT
  render.draw(sim.state, alpha)         # interpolate prev → current transform
  ui.update(sim.state, events.drain())
```

**ลำดับใน `sim.tick`** (ห้ามสลับโดยไม่มีเหตุผล):
input → playerIntent → skills (state machine, buffer) → ai → movement/collision →
hitDetection → damage/CC → death/loot → progression → lifeskill/workers timers → emit events

**Hitstop**: เป็น per-entity freeze (`entity.freezeTicks`) ใน sim ไม่ใช่การหยุด loop ทั้งเกม

## Entity model

ใช้ plain objects + optional components (ไม่ต้องใช้ ECS library):

```ts
interface Entity {
  id: number; kind: 'player' | 'monster' | 'npc' | 'node' | 'projectile';
  pos: Vec3; prevPos: Vec3; vel: Vec3; facing: number; radius: number;
  stats?: Stats; combat?: CombatState; ai?: AiState; inventory?: Inventory;
  freezeTicks: number; team: number;
}
```

ใช้ **spatial hash grid** (cell ~4m) สำหรับ hit query, aggro query และการชนกัน

## Data format rules

- ทุก id เป็น `snake_case` และไม่ซ้ำ, อ้างอิงข้ามไฟล์ด้วย id (เช่น drop table อ้าง item id)
- เวลาในไฟล์ data ใช้ **วินาที** แล้ว sim แปลงเป็น tick ตอนโหลด
- มีเทสต์ที่โหลด data ทุกไฟล์ผ่าน schema + ตรวจ reference ข้ามไฟล์ว่าไม่มี id หาย

## Performance budgets

| รายการ | งบ |
| :-- | :-- |
| FPS | ≥ 55 บน laptop ระดับกลาง (Chrome) |
| มอน active | 100 ตัว (ฟาร์มแบบ BDO ต้องดึงทีละ 10–20) |
| Draw calls | ≤ 200 — ใช้ InstancedMesh / merge static geometry |
| AI tick | มอนไกลกว่า 60m อัปเดตทุก 10 tick, ไกลกว่า 150m หลับ |
| sim tick | ≤ 4 ms |
| Bundle | โหลดแรก ≤ 2 MB (ไม่มี asset) |

## package.json scripts (สร้างใน M0)

```json
{
  "dev": "vite --host 127.0.0.1 --port 5173",
  "build": "vite build",
  "typecheck": "tsc --noEmit",
  "test": "vitest run",
  "check": "npm run typecheck && npm run test && npm run build"
}
```
