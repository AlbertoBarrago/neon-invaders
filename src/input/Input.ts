const PREVENT_DEFAULT_KEYS = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"]);

export class Input {
  private readonly held = new Set<string>();
  private readonly pressed = new Set<string>();

  public constructor(private readonly target: Window = window) {
    target.addEventListener("keydown", this.handleKeyDown);
    target.addEventListener("keyup", this.handleKeyUp);
    target.addEventListener("blur", this.clear);
  }

  public get horizontalAxis(): number {
    const left = this.held.has("ArrowLeft") || this.held.has("KeyA");
    const right = this.held.has("ArrowRight") || this.held.has("KeyD");
    return Number(right) - Number(left);
  }

  public get verticalAxis(): number {
    const up = this.held.has("ArrowUp") || this.held.has("KeyW");
    const down = this.held.has("ArrowDown") || this.held.has("KeyS");
    return Number(down) - Number(up);
  }

  public isHeld(code: string): boolean {
    return this.held.has(code);
  }

  public consume(code: string): boolean {
    if (!this.pressed.has(code)) {
      return false;
    }
    this.pressed.delete(code);
    return true;
  }

  public destroy(): void {
    this.target.removeEventListener("keydown", this.handleKeyDown);
    this.target.removeEventListener("keyup", this.handleKeyUp);
    this.target.removeEventListener("blur", this.clear);
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (PREVENT_DEFAULT_KEYS.has(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) {
      this.pressed.add(event.code);
    }
    this.held.add(event.code);
  };

  private readonly handleKeyUp = (event: KeyboardEvent): void => {
    this.held.delete(event.code);
  };

  private readonly clear = (): void => {
    this.held.clear();
    this.pressed.clear();
  };
}
