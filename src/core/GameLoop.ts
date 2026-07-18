const MAX_DELTA_TIME = 0.05;

export class GameLoop {
  private animationFrame = 0;
  private previousTime = 0;

  public constructor(
    private readonly update: (deltaTime: number) => void,
    private readonly render: () => void,
  ) {}

  public start(): void {
    this.previousTime = performance.now();
    this.animationFrame = requestAnimationFrame(this.tick);
  }

  public stop(): void {
    cancelAnimationFrame(this.animationFrame);
  }

  private readonly tick = (time: number): void => {
    const deltaTime = Math.min((time - this.previousTime) / 1000, MAX_DELTA_TIME);
    this.previousTime = time;
    this.update(deltaTime);
    this.render();
    this.animationFrame = requestAnimationFrame(this.tick);
  };
}

