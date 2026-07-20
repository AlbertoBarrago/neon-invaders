const PREVENT_DEFAULT_KEYS = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Backspace", "Space"]);

export class Input {
  private readonly held = new Set<string>();
  private readonly pressed = new Set<string>();
  private readonly textInput: string[] = [];
  private capturesText = false;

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

  public consumeText(): string | null {
    return this.textInput.shift() ?? null;
  }

  public setTextCapture(enabled: boolean): void {
    this.capturesText = enabled;
    this.textInput.length = 0;
  }

  public endFrame(): void {
    this.pressed.clear();
  }

  public destroy(): void {
    this.target.removeEventListener("keydown", this.handleKeyDown);
    this.target.removeEventListener("keyup", this.handleKeyUp);
    this.target.removeEventListener("blur", this.clear);
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (event.target instanceof HTMLInputElement) {
      return;
    }
    if (PREVENT_DEFAULT_KEYS.has(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) {
      this.pressed.add(event.code);
      if (this.capturesText && event.key.length === 1 && /^[a-z0-9]$/i.test(event.key)) {
        this.textInput.push(event.key.toUpperCase());
      }
    }
    this.held.add(event.code);
  };

  private readonly handleKeyUp = (event: KeyboardEvent): void => {
    this.held.delete(event.code);
  };

  private readonly clear = (): void => {
    this.held.clear();
    this.pressed.clear();
    this.textInput.length = 0;
  };
}
