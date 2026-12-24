const WAVES = [2, 3, 4, 5, 6, 7] as const;

/**
 * The edge of a disc of ink. It bulges when something hits it and swings back.
 * The bulge is a sum of waves around the circle. Waves go as far out as in, so the area of the disc stays the same,
 * and the overlap stays equal to the match.
 */
export class SoftEdge {
  private readonly size = WAVES.map(() => ({ cos: 0, sin: 0, cosSpeed: 0, sinSpeed: 0 }));

  /** Push the edge outwards at an angle. A strength of 1 is a touch, 12 is a hard throw. */
  hit(angle: number, strength: number): void {
    // An edge that already swings takes less, so that many hits at once never turn the disc into a potato.
    const swing = this.size.reduce((sum, part) => sum + Math.abs(part.cosSpeed) + Math.abs(part.sinSpeed), 0);
    const taken = strength / (1 + swing / 90);
    WAVES.forEach((wave, index) => {
      const share = (taken * 5) / (index + 2);
      this.size[index].cosSpeed += share * Math.cos(wave * angle);
      this.size[index].sinSpeed += share * Math.sin(wave * angle);
    });
  }

  /** Small steps, because the short waves are stiff and would explode when a frame takes long. */
  step(seconds: number): boolean {
    const steps = Math.max(1, Math.ceil(seconds / 0.02));
    let moves = false;
    for (let step = 0; step < steps; step++) moves = this.swing(seconds / steps);
    return moves;
  }

  private swing(seconds: number): boolean {
    let energy = 0;
    WAVES.forEach((wave, index) => {
      const part = this.size[index];
      // Short waves are stiffer, like on a drop of water.
      const pull = 60 + wave * wave * 14;
      const drag = 3.4 + wave * 0.5;
      part.cosSpeed += (-part.cos * pull - part.cosSpeed * drag) * seconds;
      part.sinSpeed += (-part.sin * pull - part.sinSpeed * drag) * seconds;
      part.cos += part.cosSpeed * seconds;
      part.sin += part.sinSpeed * seconds;
      energy += Math.abs(part.cos) + Math.abs(part.sin) + (Math.abs(part.cosSpeed) + Math.abs(part.sinSpeed)) * 0.05;
    });
    if (energy < 0.05) this.calm();
    return energy >= 0.05;
  }

  calm(): void {
    for (const part of this.size) part.cos = part.sin = part.cosSpeed = part.sinSpeed = 0;
  }

  /** How far the edge stands out at an angle, in pixels. */
  at(angle: number): number {
    let total = 0;
    for (let index = 0; index < WAVES.length; index++) {
      const { cos, sin } = this.size[index];
      if (cos || sin) total += cos * Math.cos(WAVES[index] * angle) + sin * Math.sin(WAVES[index] * angle);
    }
    return total;
  }

  get isCalm(): boolean {
    return this.size.every((part) => !part.cos && !part.sin && !part.cosSpeed && !part.sinSpeed);
  }
}
