import type { Entity } from './types';

export class SpatialHash {
  private readonly cellSize: number;
  private cells = new Map<string, Entity[]>();

  constructor(cellSize = 4) {
    this.cellSize = cellSize;
  }

  private key(cx: number, cz: number): string {
    return `${cx},${cz}`;
  }

  clear(): void {
    this.cells.clear();
  }

  insert(entity: Entity): void {
    const cx = Math.floor(entity.pos.x / this.cellSize);
    const cz = Math.floor(entity.pos.z / this.cellSize);
    const k = this.key(cx, cz);
    let bucket = this.cells.get(k);
    if (!bucket) {
      bucket = [];
      this.cells.set(k, bucket);
    }
    bucket.push(entity);
  }

  queryRadius(x: number, z: number, radius: number): Entity[] {
    const minX = Math.floor((x - radius) / this.cellSize);
    const maxX = Math.floor((x + radius) / this.cellSize);
    const minZ = Math.floor((z - radius) / this.cellSize);
    const maxZ = Math.floor((z + radius) / this.cellSize);
    const out: Entity[] = [];
    for (let cx = minX; cx <= maxX; cx++) {
      for (let cz = minZ; cz <= maxZ; cz++) {
        const bucket = this.cells.get(this.key(cx, cz));
        if (bucket) {
          for (let i = 0; i < bucket.length; i++) {
            out.push(bucket[i]);
          }
        }
      }
    }
    return out;
  }
}
