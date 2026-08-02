export type TouchAction = "confirm" | "pause" | "music" | "submitInitials";

export class TouchInput {
  public horizontalAxis = 0;
  public verticalAxis = 0;
  public isFiring = false;

  private readonly joystick: HTMLElement;
  private readonly joystickThumb: HTMLElement;
  private readonly fireButton: HTMLButtonElement;
  private readonly pauseButton: HTMLButtonElement;
  private readonly musicButton: HTMLButtonElement;
  private readonly initialsInput: HTMLInputElement;
  private readonly actions = new Set<TouchAction>();
  private joystickPointerId: number | null = null;
  private firePointerId: number | null = null;
  private pendingInitials: string | null = null;

  public constructor(private readonly root: HTMLElement) {
    this.joystick = this.requireElement("[data-touch-joystick]");
    this.joystickThumb = this.requireElement("[data-touch-thumb]");
    this.fireButton = this.requireElement<HTMLButtonElement>("[data-touch-fire]");
    this.pauseButton = this.requireElement<HTMLButtonElement>("[data-touch-pause]");
    this.musicButton = this.requireElement<HTMLButtonElement>("[data-touch-music]");
    this.initialsInput = this.requireElement<HTMLInputElement>("[data-touch-initials]");

    this.joystick.addEventListener("pointerdown", this.handleJoystickStart);
    this.joystick.addEventListener("pointermove", this.handleJoystickMove);
    this.joystick.addEventListener("pointerup", this.handleJoystickEnd);
    this.joystick.addEventListener("pointercancel", this.handleJoystickEnd);
    this.joystick.addEventListener("lostpointercapture", this.handleJoystickEnd);
    this.fireButton.addEventListener("pointerdown", this.handleFireStart);
    this.fireButton.addEventListener("pointerup", this.handleFireEnd);
    this.fireButton.addEventListener("pointercancel", this.handleFireEnd);
    this.fireButton.addEventListener("lostpointercapture", this.handleFireEnd);
    this.pauseButton.addEventListener("pointerdown", this.handlePause);
    this.musicButton.addEventListener("pointerdown", this.handleMusic);
    this.initialsInput.addEventListener("input", this.handleInitialsInput);
    this.initialsInput.addEventListener("keydown", this.handleInitialsKeyDown);
    window.addEventListener("blur", this.reset);
  }

  public consume(action: TouchAction): boolean {
    if (!this.actions.has(action)) {
      return false;
    }
    this.actions.delete(action);
    return true;
  }

  public consumeInitials(): string | null {
    const initials = this.pendingInitials;
    this.pendingInitials = null;
    return initials;
  }

  public setNameEntry(enabled: boolean, initials = ""): void {
    this.initialsInput.hidden = !enabled;
    this.updateInitials(initials);
    if (enabled) {
      requestAnimationFrame(() => this.initialsInput.focus({ preventScroll: true }));
    } else {
      this.initialsInput.blur();
    }
  }

  public updateInitials(initials: string): void {
    if (this.initialsInput.value !== initials) {
      this.initialsInput.value = initials;
    }
  }

  public endFrame(): void {
    this.actions.clear();
  }

  private readonly handleJoystickStart = (event: PointerEvent): void => {
    if (this.joystickPointerId !== null) {
      return;
    }
    event.preventDefault();
    this.joystickPointerId = event.pointerId;
    this.joystick.setPointerCapture(event.pointerId);
    this.updateJoystick(event);
  };

  private readonly handleJoystickMove = (event: PointerEvent): void => {
    if (event.pointerId !== this.joystickPointerId) {
      return;
    }
    event.preventDefault();
    this.updateJoystick(event);
  };

  private readonly handleJoystickEnd = (event: PointerEvent): void => {
    if (event.pointerId !== this.joystickPointerId) {
      return;
    }
    this.joystickPointerId = null;
    this.horizontalAxis = 0;
    this.verticalAxis = 0;
    this.joystickThumb.style.transform = "translate3d(0, 0, 0)";
  };

  private readonly handleFireStart = (event: PointerEvent): void => {
    if (this.firePointerId !== null) {
      return;
    }
    event.preventDefault();
    this.firePointerId = event.pointerId;
    this.fireButton.setPointerCapture(event.pointerId);
    this.fireButton.dataset.active = "true";
    this.isFiring = true;
    this.actions.add("confirm");
  };

  private readonly handleFireEnd = (event: PointerEvent): void => {
    if (event.pointerId !== this.firePointerId) {
      return;
    }
    this.firePointerId = null;
    delete this.fireButton.dataset.active;
    this.isFiring = false;
  };

  private readonly handlePause = (event: PointerEvent): void => {
    event.preventDefault();
    this.actions.add("pause");
  };

  private readonly handleMusic = (event: PointerEvent): void => {
    event.preventDefault();
    this.actions.add("music");
  };

  private readonly handleInitialsInput = (): void => {
    const sanitized = this.initialsInput.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 3);
    this.initialsInput.value = sanitized;
    this.pendingInitials = sanitized;
  };

  private readonly handleInitialsKeyDown = (event: KeyboardEvent): void => {
    if (event.key === "Enter") {
      event.preventDefault();
      this.actions.add("submitInitials");
    }
  };

  private updateJoystick(event: PointerEvent): void {
    const bounds = this.joystick.getBoundingClientRect();
    const centerX = bounds.left + bounds.width / 2;
    const centerY = bounds.top + bounds.height / 2;
    const radius = Math.max(1, Math.min(bounds.width, bounds.height) * 0.32);
    const offsetX = event.clientX - centerX;
    const offsetY = event.clientY - centerY;
    const distance = Math.hypot(offsetX, offsetY);
    const scale = distance > radius ? radius / distance : 1;
    const x = offsetX * scale;
    const y = offsetY * scale;
    const normalizedDistance = Math.min(distance / radius, 1);
    const deadZone = 0.12;

    if (normalizedDistance <= deadZone || distance === 0) {
      this.horizontalAxis = 0;
      this.verticalAxis = 0;
    } else {
      const magnitude = (normalizedDistance - deadZone) / (1 - deadZone);
      this.horizontalAxis = (offsetX / distance) * magnitude;
      this.verticalAxis = (offsetY / distance) * magnitude;
    }
    this.joystickThumb.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  }

  private readonly reset = (): void => {
    this.joystickPointerId = null;
    this.firePointerId = null;
    this.horizontalAxis = 0;
    this.verticalAxis = 0;
    this.isFiring = false;
    this.actions.clear();
    this.joystickThumb.style.transform = "translate3d(0, 0, 0)";
    delete this.fireButton.dataset.active;
  };

  private requireElement<T extends HTMLElement = HTMLElement>(selector: string): T {
    const element = this.root.querySelector<T>(selector);
    if (element === null) {
      throw new Error(`Missing touch control: ${selector}`);
    }
    return element;
  }
}
