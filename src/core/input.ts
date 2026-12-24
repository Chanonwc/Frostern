export interface InputFrame {
  held: ReadonlySet<string>;
  pressed: ReadonlySet<string>;
  cameraYaw: number;
  mouseDeltaX: number;
  mouseDeltaY: number;
  pointerLocked: boolean;
}

export class InputManager {
  private held = new Set<string>();
  private pressed = new Set<string>();
  private mouseDeltaX = 0;
  private mouseDeltaY = 0;
  public cameraYaw = 0;
  public cameraPitch = 0.32;
  public pointerLocked = false;
  public cursorMode = false;
  private targetEl: HTMLElement;

  constructor(targetEl: HTMLElement) {
    this.targetEl = targetEl;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('contextmenu', this.onContextMenu);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
  }

  private normalizeKey(code: string): string {
    if (code === 'ShiftLeft' || code === 'ShiftRight') return 'Shift';
    if (code === 'ControlLeft' || code === 'ControlRight') return 'Control';
    return code;
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    const key = this.normalizeKey(e.code);
    if (key === 'Control' && !e.repeat) {
      this.cursorMode = !this.cursorMode;
      if (this.cursorMode && document.pointerLockElement) {
        document.exitPointerLock();
      } else if (!this.cursorMode) {
        this.requestLock();
      }
      return;
    }
    if (!this.held.has(key)) {
      this.pressed.add(key);
    }
    this.held.add(key);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    const key = this.normalizeKey(e.code);
    this.held.delete(key);
  };

  private onMouseDown = (e: MouseEvent): void => {
    if (this.cursorMode) return;
    if (!this.pointerLocked) {
      this.requestLock();
    }
    const key = e.button === 0 ? 'LMB' : e.button === 2 ? 'RMB' : `MB${e.button}`;
    if (!this.held.has(key)) {
      this.pressed.add(key);
    }
    this.held.add(key);
  };

  private onMouseUp = (e: MouseEvent): void => {
    const key = e.button === 0 ? 'LMB' : e.button === 2 ? 'RMB' : `MB${e.button}`;
    this.held.delete(key);
  };

  private onMouseMove = (e: MouseEvent): void => {
    if (!this.pointerLocked) return;
    this.mouseDeltaX += e.movementX;
    this.mouseDeltaY += e.movementY;
    this.cameraYaw -= e.movementX * 0.0024;
    this.cameraPitch = Math.max(-0.35, Math.min(1.1, this.cameraPitch + e.movementY * 0.0022));
  };

  private onContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private onBlur = (): void => {
    this.held.clear();
    this.pressed.clear();
  };

  private onPointerLockChange = (): void => {
    this.pointerLocked = document.pointerLockElement === this.targetEl;
  };

  public requestLock(): void {
    if (this.targetEl.requestPointerLock) {
      try {
        const res = this.targetEl.requestPointerLock() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      } catch {
        // Ignore pointer lock rejection in embedded/unfocused contexts
      }
    }
  }

  public sample(): InputFrame {
    const frame: InputFrame = {
      held: new Set(this.held),
      pressed: new Set(this.pressed),
      cameraYaw: this.cameraYaw,
      mouseDeltaX: this.mouseDeltaX,
      mouseDeltaY: this.mouseDeltaY,
      pointerLocked: this.pointerLocked,
    };
    this.pressed.clear();
    this.mouseDeltaX = 0;
    this.mouseDeltaY = 0;
    return frame;
  }

  public dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('contextmenu', this.onContextMenu);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
  }
}
