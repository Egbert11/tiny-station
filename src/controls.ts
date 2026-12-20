export const DRIVING_CONTROLS = ['left', 'right', 'thr', 'brk'] as const;

export type DrivingControlKey = (typeof DRIVING_CONTROLS)[number];

export type DrivingHoldState = Record<DrivingControlKey, boolean>;

export interface PointerEventLike {
  pointerId?: number;
  pointerType?: string;
  button?: number;
  preventDefault?: () => void;
  stopPropagation?: () => void;
}

export interface ControlButtonLike {
  dataset: { hold?: string };
  classList: {
    toggle: (token: string, force?: boolean) => void;
    add: (token: string) => void;
    remove: (token: string) => void;
  };
  setAttribute: (name: string, value: string) => void;
  addEventListener: (
    type: string,
    listener: (event: PointerEventLike) => void,
    options?: boolean | AddEventListenerOptions,
  ) => void;
  removeEventListener: (
    type: string,
    listener: (event: PointerEventLike) => void,
    options?: boolean | EventListenerOptions,
  ) => void;
  setPointerCapture?: (pointerId: number) => void;
  releasePointerCapture?: (pointerId: number) => void;
  hasPointerCapture?: (pointerId: number) => boolean;
}

export interface ControlRootLike {
  querySelectorAll: (selector: string) => Iterable<ControlButtonLike>;
}

export interface WindowTargetLike {
  addEventListener: (
    type: string,
    listener: (event: PointerEventLike) => void,
    options?: boolean | AddEventListenerOptions,
  ) => void;
  removeEventListener: (
    type: string,
    listener: (event: PointerEventLike) => void,
    options?: boolean | EventListenerOptions,
  ) => void;
  document?: { hidden?: boolean };
}

function isDrivingControlKey(value: string | undefined): value is DrivingControlKey {
  return value === 'left' || value === 'right' || value === 'thr' || value === 'brk';
}

export function createDrivingHoldState(): DrivingHoldState {
  return { left: false, right: false, thr: false, brk: false };
}

export interface BindDrivingControlsOptions {
  onInteract?: () => void;
}

/**
 * Binds multi-touch pointer events for the 4 tablet driving buttons
 * (left, right, thr, brk) using pointerId-tracked sets and pointer capture,
 * allowing simultaneous two-handed hold (e.g. left hand turn + right hand gas/brake)
 * without interference or stuck states when a finger lifts, cancels, or slides off.
 */
export function bindDrivingControls(
  root: ControlRootLike,
  hold: Record<string, boolean>,
  targetWindow?: WindowTargetLike,
  options?: BindDrivingControlsOptions,
) {
  const pointerSets: Record<DrivingControlKey, Set<number>> = {
    left: new Set<number>(),
    right: new Set<number>(),
    thr: new Set<number>(),
    brk: new Set<number>(),
  };

  const buttonsByKey: Partial<Record<DrivingControlKey, ControlButtonLike[]>> = {};

  for (const key of DRIVING_CONTROLS) {
    hold[key] = false;
  }

  const syncControl = (key: DrivingControlKey) => {
    const active = pointerSets[key].size > 0;
    hold[key] = active;
    const btns = buttonsByKey[key] || [];
    for (const btn of btns) {
      btn.classList.toggle('on', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
  };

  const releasePointerEverywhere = (pointerId: number) => {
    for (const key of DRIVING_CONTROLS) {
      if (pointerSets[key].delete(pointerId)) {
        syncControl(key);
      }
    }
  };

  const releaseAll = () => {
    for (const key of DRIVING_CONTROLS) {
      if (pointerSets[key].size > 0 || hold[key]) {
        pointerSets[key].clear();
        syncControl(key);
      }
    }
  };

  const cleanups: Array<() => void> = [];
  const buttons = Array.from(root.querySelectorAll('#btns button[data-hold]'));

  for (const btn of buttons) {
    const key = btn.dataset.hold;
    if (!isDrivingControlKey(key)) {
      continue;
    }

    (buttonsByKey[key] ||= []).push(btn);
    btn.setAttribute('aria-pressed', 'false');

    const onPointerDown = (e: PointerEventLike) => {
      if (e.pointerType === 'mouse' && typeof e.button === 'number' && e.button !== 0) {
        return;
      }
      e.preventDefault?.();
      e.stopPropagation?.();
      options?.onInteract?.();

      const pid = typeof e.pointerId === 'number' ? e.pointerId : 0;
      releasePointerEverywhere(pid);
      pointerSets[key].add(pid);

      if (typeof btn.setPointerCapture === 'function') {
        try {
          btn.setPointerCapture(pid);
        } catch {
          // Synthetic PointerEvents in unit tests may not register as active hardware pointers.
        }
      }

      syncControl(key);
    };

    const onPointerEnd = (e: PointerEventLike) => {
      e.preventDefault?.();
      e.stopPropagation?.();
      const pid = typeof e.pointerId === 'number' ? e.pointerId : 0;
      if (pointerSets[key].delete(pid)) {
        syncControl(key);
      }
      if (typeof btn.releasePointerCapture === 'function') {
        try {
          if (typeof btn.hasPointerCapture !== 'function' || btn.hasPointerCapture(pid)) {
            btn.releasePointerCapture(pid);
          }
        } catch {
          // Ignore if already released.
        }
      }
    };

    const onLostCapture = (e: PointerEventLike) => {
      const pid = typeof e.pointerId === 'number' ? e.pointerId : 0;
      if (pointerSets[key].delete(pid)) {
        syncControl(key);
      }
    };

    const onPointerLeave = (e: PointerEventLike) => {
      const pid = typeof e.pointerId === 'number' ? e.pointerId : 0;
      const captured =
        typeof btn.hasPointerCapture === 'function' && btn.hasPointerCapture(pid);
      if (!captured && pointerSets[key].delete(pid)) {
        syncControl(key);
      }
    };

    const onContextMenu = (e: PointerEventLike) => {
      e.preventDefault?.();
    };

    btn.addEventListener('pointerdown', onPointerDown);
    btn.addEventListener('pointerup', onPointerEnd);
    btn.addEventListener('pointercancel', onPointerEnd);
    btn.addEventListener('lostpointercapture', onLostCapture);
    btn.addEventListener('pointerleave', onPointerLeave);
    btn.addEventListener('contextmenu', onContextMenu);

    cleanups.push(() => {
      btn.removeEventListener('pointerdown', onPointerDown);
      btn.removeEventListener('pointerup', onPointerEnd);
      btn.removeEventListener('pointercancel', onPointerEnd);
      btn.removeEventListener('lostpointercapture', onLostCapture);
      btn.removeEventListener('pointerleave', onPointerLeave);
      btn.removeEventListener('contextmenu', onContextMenu);
    });
  }

  if (targetWindow) {
    const onGlobalPointerEnd = (e: PointerEventLike) => {
      const pid = typeof e.pointerId === 'number' ? e.pointerId : 0;
      releasePointerEverywhere(pid);
    };
    const onBlur = () => {
      releaseAll();
    };
    const onVisibilityChange = () => {
      if (targetWindow.document?.hidden) {
        releaseAll();
      }
    };

    targetWindow.addEventListener('pointerup', onGlobalPointerEnd);
    targetWindow.addEventListener('pointercancel', onGlobalPointerEnd);
    targetWindow.addEventListener('blur', onBlur);
    targetWindow.addEventListener('visibilitychange', onVisibilityChange);

    cleanups.push(() => {
      targetWindow.removeEventListener('pointerup', onGlobalPointerEnd);
      targetWindow.removeEventListener('pointercancel', onGlobalPointerEnd);
      targetWindow.removeEventListener('blur', onBlur);
      targetWindow.removeEventListener('visibilitychange', onVisibilityChange);
    });
  }

  return {
    releaseAll,
    dispose() {
      releaseAll();
      for (const fn of cleanups) {
        fn();
      }
    },
  };
}
