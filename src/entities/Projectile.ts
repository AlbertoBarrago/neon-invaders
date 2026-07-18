import type { Bounds, ProjectileOwner } from "../core/types";

export class Projectile implements Bounds {
  public active = true;
  public hit = false;

  public constructor(
    public x: number,
    public y: number,
    public readonly velocityX: number,
    public readonly velocityY: number,
    public readonly owner: ProjectileOwner,
    public readonly shotId: number,
    public readonly width = 4,
    public readonly height = 14,
    public readonly damage = 1,
    public readonly piercing = false,
    public life = Number.POSITIVE_INFINITY,
  ) {}

  public update(deltaTime: number): void {
    this.x += this.velocityX * deltaTime;
    this.y += this.velocityY * deltaTime;
    this.life -= deltaTime;
    if (this.life <= 0) {
      this.active = false;
    }
  }
}
