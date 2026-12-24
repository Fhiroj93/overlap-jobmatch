/** A number that moves like something on a spring. Stiffness pulls it to its target, damping stops the swinging. */
export class Spring {
  velocity = 0;
  target: number;

  constructor(
    public value: number,
    private stiffness = 120,
    private damping = 16,
  ) {
    this.target = value;
  }

  /** Small steps keep a stiff spring calm even when a frame takes long. */
  step(seconds: number): void {
    const steps = Math.max(1, Math.ceil(seconds / 0.008));
    const dt = seconds / steps;
    for (let i = 0; i < steps; i++) {
      this.velocity += ((this.target - this.value) * this.stiffness - this.velocity * this.damping) * dt;
      this.value += this.velocity * dt;
    }
  }

  jump(value: number): void {
    this.value = value;
    this.target = value;
    this.velocity = 0;
  }

  feel(stiffness: number, damping: number): void {
    this.stiffness = stiffness;
    this.damping = damping;
  }

  /** True when nothing will be visible any more. `small` is the distance that nobody sees. */
  isResting(small = 0.001): boolean {
    return Math.abs(this.target - this.value) < small && Math.abs(this.velocity) < small * 10;
  }
}

export const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
export const mix = (a: number, b: number, share: number) => a + (b - a) * share;
/** Mixes sizes the way a camera zoom feels even: 100 to 10000 passes 1000 half way. */
export const mixLog = (a: number, b: number, share: number) => Math.exp(mix(Math.log(a), Math.log(b), share));
/** Starts and ends slowly. */
export const ease = (share: number) => share * share * (3 - 2 * share);
