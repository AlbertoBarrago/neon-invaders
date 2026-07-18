import type { Vector2 } from "../core/types";

export class Particle {
  public readonly maxLife: number;

  public constructor(
    public position: Vector2,
    public velocity: Vector2,
    public life: number,
    public readonly size: number,
    public readonly color: string,
    public readonly drag = 0.96,
  ) {
    this.maxLife = life;
  }

  public update(deltaTime: number): void {
    this.position.x += this.velocity.x * deltaTime;
    this.position.y += this.velocity.y * deltaTime;
    this.velocity.x *= this.drag ** (deltaTime * 60);
    this.velocity.y *= this.drag ** (deltaTime * 60);
    this.life -= deltaTime;
  }
}

