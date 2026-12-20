import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  bindDrivingControls,
  createDrivingHoldState,
  type ControlButtonLike,
  type PointerEventLike,
  type WindowTargetLike,
} from './controls.ts';
import {
  applySoftCorridor,
  evadeBusObstacle,
  type BusPoseState,
  type RouteGeometryCallbacks,
  type TrafficVehicleLike,
} from './freeDrive.ts';

const root = resolve(__dirname, '..');
const html = readFileSync(resolve(root, 'index.html'), 'utf8');
const script = readFileSync(resolve(root, 'src/bus327.js'), 'utf8');

class MockButton implements ControlButtonLike {
  dataset: { hold?: string };
  attrs = new Map<string, string>();
  classes = new Set<string>();
  captured = new Set<number>();
  listeners = new Map<string, Set<(event: PointerEventLike) => void>>();

  classList = {
    toggle: (token: string, force?: boolean) => {
      const next = force ?? !this.classes.has(token);
      if (next) this.classes.add(token);
      else this.classes.delete(token);
    },
    add: (token: string) => {
      this.classes.add(token);
    },
    remove: (token: string) => {
      this.classes.delete(token);
    },
  };

  constructor(holdKey: string) {
    this.dataset = { hold: holdKey };
  }

  setAttribute(name: string, value: string) {
    this.attrs.set(name, value);
  }

  addEventListener(type: string, listener: (event: PointerEventLike) => void) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type)!.add(listener);
  }

  removeEventListener(type: string, listener: (event: PointerEventLike) => void) {
    this.listeners.get(type)?.delete(listener);
  }

  setPointerCapture(pointerId: number) {
    this.captured.add(pointerId);
  }

  releasePointerCapture(pointerId: number) {
    this.captured.delete(pointerId);
  }

  hasPointerCapture(pointerId: number) {
    return this.captured.has(pointerId);
  }

  dispatch(type: string, event: PointerEventLike = {}) {
    for (const fn of this.listeners.get(type) ?? []) {
      fn(event);
    }
  }
}

class MockWindow implements WindowTargetLike {
  document = { hidden: false };
  listeners = new Map<string, Set<(event: PointerEventLike) => void>>();

  addEventListener(type: string, listener: (event: PointerEventLike) => void) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type)!.add(listener);
  }

  removeEventListener(type: string, listener: (event: PointerEventLike) => void) {
    this.listeners.get(type)?.delete(listener);
  }

  dispatch(type: string, event: PointerEventLike = {}) {
    for (const fn of this.listeners.get(type) ?? []) {
      fn(event);
    }
  }
}

describe('327 bus simulator integration', () => {
  it('loads the app through Vite without external CDN importmap', () => {
    expect(html).toContain('<title>广州公交 327 / 396 路模拟驾驶</title>');
    expect(html).toContain('<script type="module" src="/src/main.ts"></script>');
    expect(html).not.toContain('cdn.jsdelivr.net');
    expect(html).not.toContain('importmap');
  });

  it('contains all required HUD and menu element IDs', () => {
    for (const id of [
      'gl',
      'drops',
      'menu',
      'dirOpts',
      'wxOpts',
      'startBtn',
      'hud',
      'muteBtn',
      'routeMap',
      'gauge',
      'result',
    ]) {
      expect(html).toContain(`id="${id}"`);
    }

    // Mute toggle lives strictly inside the top HUD bar, never crowding the 4 bottom driving buttons
    const topBlockMatch = html.match(/<div id="top"[\s\S]*?<div id="prog"/);
    expect(topBlockMatch?.[0]).toContain('id="muteBtn"');
  });

  it('wires Guangzhou Bus voice announcer and gesture unlock into bus327 runtime', () => {
    expect(script).toContain("import { createBusAnnouncer } from './announcer.ts';");
    expect(script).toContain('unlockAudioAndSpeech');
    expect(script).toContain('announceDeparture');
    expect(script).toContain('announceArrival');
    expect(script).toContain('announceNextStop');
  });

  it('embeds Three.js module import, route geodata, and both directions', () => {
    expect(script).toContain("import * as THREE from 'three';");
    expect(script).toContain('let ROUTE_GEO =');
    expect(script).toContain("routeNo: '327'");
    expect(script).toContain('萝岗香雪（梅花世界）总站');
    expect(script).toContain('长岭路（贤江西）总站');
  });
});

describe('tablet two-handed 4-button driving controls', () => {
  it('keeps ONLY Left, Right, Brake, and Accelerate in ergonomic left/right clusters', () => {
    const btnsBlockMatch = html.match(/<div id="btns"[\s\S]*?<div id="dash"/);
    expect(btnsBlockMatch).not.toBeNull();
    const btnsBlock = btnsBlockMatch![0];

    const holdMatches = [...btnsBlock.matchAll(/<button\b[^>]*data-hold="([^"]+)"[^>]*>/g)].map(
      (m) => m[1],
    );
    expect(holdMatches).toEqual(['left', 'right', 'brk', 'thr']);
    expect(btnsBlock).not.toContain('data-tap=');

    for (const removed of ['door0', 'door1', 'sigL', 'sigR', 'horn', 'wiper', 'gear', 'view']) {
      expect(btnsBlock).not.toContain(`"${removed}"`);
    }

    const leftPadMatch = btnsBlock.match(/<div id="leftPad"[\s\S]*?<\/div>/);
    const rightPadMatch = btnsBlock.match(/<div id="rightPad"[\s\S]*?<\/div>/);
    expect(leftPadMatch?.[0]).toContain('左转');
    expect(leftPadMatch?.[0]).toContain('右转');
    expect(rightPadMatch?.[0]).toContain('刹车');
    expect(rightPadMatch?.[0]).toContain('加速');

    expect(html).toContain('touch-action:none');
    expect(html).toContain('select-none');
    expect(html).toContain('-webkit-touch-callout:none');
  });

  it('supports simultaneous two-handed multi-touch hold, independent release, pointercancel, and slide-off', () => {
    const btnLeft = new MockButton('left');
    const btnRight = new MockButton('right');
    const btnBrake = new MockButton('brk');
    const btnAccel = new MockButton('thr');
    const win = new MockWindow();
    const hold = createDrivingHoldState();
    const onInteract = vi.fn();

    const controller = bindDrivingControls(
      {
        querySelectorAll: () => [btnLeft, btnRight, btnBrake, btnAccel],
      },
      hold,
      win,
      { onInteract },
    );

    // Left thumb holds Left (pointerId 1), Right thumb simultaneously holds Accelerate (pointerId 2)
    btnLeft.dispatch('pointerdown', { pointerId: 1, pointerType: 'touch' });
    btnAccel.dispatch('pointerdown', { pointerId: 2, pointerType: 'touch' });
    expect(onInteract).toHaveBeenCalledTimes(2);

    expect(hold).toEqual({ left: true, right: false, thr: true, brk: false });
    expect(btnLeft.classes.has('on')).toBe(true);
    expect(btnAccel.classes.has('on')).toBe(true);
    expect(btnLeft.attrs.get('aria-pressed')).toBe('true');
    expect(btnAccel.attrs.get('aria-pressed')).toBe('true');

    // Releasing Left (pointerId 1) keeps Accelerate (pointerId 2) active
    btnLeft.dispatch('pointerup', { pointerId: 1, pointerType: 'touch' });
    expect(hold).toEqual({ left: false, right: false, thr: true, brk: false });
    expect(btnLeft.classes.has('on')).toBe(false);
    expect(btnAccel.classes.has('on')).toBe(true);

    // Left thumb presses Right (pointerId 3) while Accelerate (pointerId 2) is still held
    btnRight.dispatch('pointerdown', { pointerId: 3, pointerType: 'touch' });
    expect(hold).toEqual({ left: false, right: true, thr: true, brk: false });

    // pointercancel on Accelerate (pointerId 2) cleanly releases Accelerate without dropping Right (pointerId 3)
    btnAccel.dispatch('pointercancel', { pointerId: 2, pointerType: 'touch' });
    expect(hold).toEqual({ left: false, right: true, thr: false, brk: false });
    expect(btnAccel.classes.has('on')).toBe(false);
    expect(btnAccel.attrs.get('aria-pressed')).toBe('false');

    // Finger sliding off Right and lifting outside (window pointerup / lostpointercapture) releases cleanly
    win.dispatch('pointerup', { pointerId: 3, pointerType: 'touch' });
    expect(hold).toEqual({ left: false, right: false, thr: false, brk: false });

    // Long-press contextmenu is prevented; window blur clears any active hold
    const preventDefault = vi.fn();
    btnBrake.dispatch('contextmenu', { preventDefault });
    expect(preventDefault).toHaveBeenCalledTimes(1);

    btnBrake.dispatch('pointerdown', { pointerId: 9, pointerType: 'touch' });
    expect(hold.brk).toBe(true);
    win.dispatch('blur');
    expect(hold.brk).toBe(false);

    controller.dispose();
  });
});

describe('obstacle-free continuous driving', () => {
  const makeStraightRoute = (routeLen = 400): RouteGeometryCallbacks => ({
    routeLen,
    rearAxleZ: -2.4,
    posAt: (s: number, off = 0) => ({
      x: -off,
      z: s,
      h: 0,
      tx: 0,
      tz: 1,
    }),
    project: (x: number, z: number) => ({
      s: Math.max(0, Math.min(routeLen, z)),
      off: -x,
      idx: Math.max(0, Math.floor(z / 2)),
      distance: Math.abs(x),
    }),
  });

  it('never reduces bus speed or deadlocks when hitting roadside boundaries at steep angles', () => {
    const route = makeStraightRoute(500);
    const bus: BusPoseState = {
      x: -16.5,
      z: 120,
      rx: -16.5,
      rz: 117.6,
      h: -1.3, // angled sharply outward toward right curb/buildings
      v: 13.5,
      s: 120,
      off: 16.5,
      idx: 60,
    };

    const res = applySoftCorridor(bus, route);
    expect(res.wrapped).toBe(false);
    expect(bus.v).toBe(13.5); // zero speed loss
    expect(bus.off).toBeLessThanOrEqual(11.4);
    // Heading is smoothly guided forward along the road corridor so forward motion continues
    expect(Math.cos(bus.h)).toBeGreaterThan(0.5);
  });

  it('loops seamlessly at route end instead of stopping against an invisible dead-end wall', () => {
    const route = makeStraightRoute(300);
    const bus: BusPoseState = {
      x: -3.5,
      z: 285,
      rx: -3.5,
      rz: 282.6,
      h: 0,
      v: 14.0,
      s: 285,
      off: 3.5,
      idx: 142,
    };

    const res = applySoftCorridor(bus, route);
    expect(res.wrapped).toBe(true);
    expect(bus.v).toBe(14.0); // keeps full cruising velocity across lap boundary
    expect(bus.s).toBeCloseTo(24, 1);
  });

  it('pushes blocking or stationary AI vehicles aside without slowing the bus', () => {
    const bus = {
      s: 150,
      off: 3.5,
      v: 12.8,
      x: -3.5,
      z: 150,
      h: 0,
    };
    const stoppedCarAhead: TrafficVehicleLike = {
      s: 153,
      off: 3.5,
      v: 0, // e.g. stopped at a red light directly in front of the bus
      v0: 11,
      dir: 1,
      len: 4.5,
      wid: 1.95,
      x: -3.5,
      z: 153,
    };

    const dodged = evadeBusObstacle(bus, stoppedCarAhead, 0.016);
    expect(dodged).toBe(true);
    expect(bus.v).toBe(12.8); // bus velocity is completely untouched
    expect(Math.abs(stoppedCarAhead.off - bus.off)).toBeGreaterThan(2.5);
  });

  it('removes rigid curb rollback and collision speed penalties from bus327 runtime', () => {
    expect(script).not.toContain('B.v *= 0.3');
    expect(script).not.toContain('B.v*=.55');
    expect(script).not.toContain('if (B.s > R.len - 15 && B.v > 0) B.v = 0');
  });
});
