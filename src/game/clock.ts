// 時間の進み方（設計書 5.1）。requestAnimationFrame で経過時間を足し、msPerMonth÷倍速ごとに1か月進める

export class Clock {
  speed = 1;
  paused = false;
  private acc = 0;
  private last = 0;
  private raf = 0;

  constructor(
    private readonly msPerMonth: number,
    /** 1か月進める。false を返したら時計を止める */
    private readonly onTick: () => boolean,
  ) {}

  start(): void {
    if (this.raf) return;
    this.last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(now - this.last, 250); // 裏から戻ったときに一気に進まない
      this.last = now;
      if (!this.paused) {
        this.acc += dt * this.speed;
        if (this.acc >= this.msPerMonth) {
          this.acc -= this.msPerMonth;
          if (!this.onTick()) {
            this.raf = 0;
            return;
          }
        }
      }
      this.raf = requestAnimationFrame(frame);
    };
    this.raf = requestAnimationFrame(frame);
  }

  stop(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }
}
