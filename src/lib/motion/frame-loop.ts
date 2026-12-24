type Tick = (seconds: number, now: number) => boolean;

/**
 * One frame loop for a moving thing. It sleeps when there is nothing to do and when the tab is hidden, so it costs no battery.
 * The tick returns true while it needs more frames.
 */
export class FrameLoop {
  private frame = 0;
  private last = 0;

  constructor(private readonly tick: Tick) {
    document.addEventListener("visibilitychange", this.onVisibility);
  }

  wake = (): void => {
    if (this.frame || document.hidden) return;
    this.last = 0;
    this.frame = requestAnimationFrame(this.run);
  };

  stop(): void {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  destroy(): void {
    this.stop();
    document.removeEventListener("visibilitychange", this.onVisibility);
  }

  private run = (now: number): void => {
    // After a pause the clock has moved on, but nothing on the page should jump.
    const seconds = this.last ? Math.min(0.1, (now - this.last) / 1000) : 1 / 60;
    this.last = now;
    this.frame = 0;
    if (this.tick(seconds, now)) this.frame = requestAnimationFrame(this.run);
  };

  private onVisibility = (): void => {
    if (document.hidden) this.stop();
    else this.wake();
  };
}
