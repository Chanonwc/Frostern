export interface LoopMetrics {
  fps: number;
  simMs: number;
}

export class GameLoop {
  private rafId = 0;
  private lastTime = 0;
  private accumulator = 0;
  private readonly dt: number;
  public timeScale = 1;

  private fpsFrames = 0;
  private fpsTimer = 0;
  private simMsAccum = 0;
  private simMsCount = 0;
  public metrics: LoopMetrics = { fps: 60, simMs: 0 };

  private onTick: (dt: number) => void;
  private onRender: (alpha: number) => void;

  constructor(tickRate: number, onTick: (dt: number) => void, onRender: (alpha: number) => void) {
    this.dt = 1 / tickRate;
    this.onTick = onTick;
    this.onRender = onRender;
  }

  start(): void {
    this.lastTime = performance.now();
    const frame = (now: number): void => {
      this.rafId = requestAnimationFrame(frame);
      const rawDt = Math.min((now - this.lastTime) / 1000, 0.25);
      this.lastTime = now;

      this.accumulator += rawDt * this.timeScale;
      while (this.accumulator >= this.dt) {
        const t0 = performance.now();
        this.onTick(this.dt);
        this.simMsAccum += performance.now() - t0;
        this.simMsCount++;
        this.accumulator -= this.dt;
      }

      const alpha = this.accumulator / this.dt;
      this.onRender(alpha);

      this.fpsFrames++;
      this.fpsTimer += rawDt;
      if (this.fpsTimer >= 0.5) {
        this.metrics.fps = Math.round(this.fpsFrames / this.fpsTimer);
        this.metrics.simMs =
          this.simMsCount > 0 ? Number((this.simMsAccum / this.simMsCount).toFixed(2)) : 0;
        this.fpsFrames = 0;
        this.fpsTimer = 0;
        this.simMsAccum = 0;
        this.simMsCount = 0;
      }
    };
    this.rafId = requestAnimationFrame(frame);
  }

  stop(): void {
    cancelAnimationFrame(this.rafId);
  }
}
