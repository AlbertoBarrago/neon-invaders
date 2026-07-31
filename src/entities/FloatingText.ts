export class FloatingText {
  public readonly maxLife: number;
  public life: number;

  public constructor(
    public x: number,
    public y: number,
    public readonly text: string,
    public readonly color: string,
    life = 1.1,
  ) {
    this.life = life;
    this.maxLife = life;
  }

  public update(deltaTime: number): void {
    this.y -= 42 * deltaTime;
    this.life -= deltaTime;
  }
}
