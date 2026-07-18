import type { Bounds, PowerUpKind } from "../core/types";

export class PowerUp implements Bounds {
  public readonly width = 24;
  public readonly height = 24;
  public active = true;
  public age = 0;

  public constructor(
    public x: number,
    public y: number,
    public readonly kind: PowerUpKind,
  ) {}

  public update(deltaTime: number): void {
    this.age += deltaTime;
    this.y += 100 * deltaTime;
    this.x += Math.sin(this.age * 5) * 28 * deltaTime;
  }
}

