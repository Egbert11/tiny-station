import { describe, expect, it } from 'vitest';
import { SKY_RINGS, STATIONS, ZONES } from './stations.ts';
import {
  createInitialTransitState,
  getContextAction,
  stepTransit,
  toggleFlyMode,
  triggerContextAction,
} from './transitState.ts';

describe('transitState V2', () => {
  it('moves freely with joystick input and resets auto-cruise', () => {
    const start = { ...createInitialTransitState(), isAutoCruise: true };
    const next = stepTransit(start, 0.25, { x: 1, y: 0 }, 0);
    expect(next.isAutoCruise).toBe(false);
    expect(next.x).toBeGreaterThan(start.x);
  });

  it('launches into flying mode on rainbow ramp and collects sky rings', () => {
    const nearRamp = {
      ...createInitialTransitState(),
      x: ZONES.ramp.x - 1,
      z: ZONES.ramp.z,
      speed: 8,
    };
    const launched = stepTransit(nearRamp, 0.1, { x: 1, y: 0 }, 0);
    expect(launched.isFlying).toBe(true);
    expect(launched.lastEvent?.type).toBe('ramp');

    const ring = SKY_RINGS[0];
    const atRing = {
      ...launched,
      x: ring.x,
      z: ring.z,
      altitude: ring.y,
    };
    const collected = stepTransit(atRing, 0.05, { x: 0, y: 1 }, 0);
    expect(collected.collectedRings).toContain(ring.id);
    expect(collected.lastEvent?.type).toBe('ring');
  });

  it('gets muddy in mud puddle and cleans up in car wash', () => {
    const atMud = {
      ...createInitialTransitState(),
      x: ZONES.mud.x,
      z: ZONES.mud.z,
    };
    const muddy = stepTransit(atMud, 0.05, { x: 0, y: 0 }, 0);
    expect(muddy.dirtLevel).toBe(1);

    const atWash = {
      ...muddy,
      x: ZONES.carwash.x,
      z: ZONES.carwash.z,
    };
    const clean = stepTransit(atWash, 0.05, { x: 0, y: 0 }, 0);
    expect(clean.dirtLevel).toBe(0);
    expect(clean.washEffectTimer).toBeGreaterThan(0);
  });

  it('provides context-sensitive actions for station boarding and fire rescue', () => {
    const atFire = {
      ...createInitialTransitState(),
      x: ZONES.burningHouse.x,
      z: ZONES.burningHouse.z,
      fireActive: true,
    };
    expect(getContextAction(atFire).kind).toBe('water');
    const saved = triggerContextAction(atFire);
    expect(saved.fireActive).toBe(false);
    expect(saved.starsEarned).toBe(2);

    const atZoo = {
      ...createInitialTransitState(),
      x: STATIONS[0].x,
      z: STATIONS[0].z,
      fireActive: false,
    };
    expect(getContextAction(atZoo).kind).toBe('door');

    const flying = toggleFlyMode(atZoo);
    expect(flying.isFlying).toBe(true);
  });
});
