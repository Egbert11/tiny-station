import { describe, expect, it } from 'vitest';
import { POND_POS, RAMPS, SKY_RINGS } from './stations.ts';
import { createInitialStuntState, stepStunt, toggleFly, triggerResetProps, triggerTurbo } from './transitState.ts';

describe('stunt transit V3', () => {
  it('accelerates smoothly with joystick and banks into turns', () => {
    const start = createInitialStuntState();
    const next = stepStunt(start, 0.2, { x: 0, y: 1 });
    expect(next.speed).toBeGreaterThan(2);
    expect(next.z).toBeLessThan(start.z);
  });

  it('auto-launches into flight when hitting a rainbow ramp at speed', () => {
    const ramp = RAMPS[0];
    const approaching = {
      ...createInitialStuntState(),
      x: ramp.x,
      z: ramp.z,
      vx: 10,
      vz: 0,
      speed: 10,
    };
    const launched = stepStunt(approaching, 0.05, { x: 1, y: 0 });
    expect(launched.isFlying).toBe(true);
    expect(launched.stars).toBe(1);
    expect(launched.lastEvent?.type).toBe('rampLaunch');
  });

  it('collects aerial sky rings while flying and splashes in duck pond', () => {
    const ring = SKY_RINGS[0];
    const flyingAtRing = {
      ...toggleFly(createInitialStuntState()),
      x: ring.x,
      z: ring.z,
      altitude: ring.y,
    };
    const hitRing = stepStunt(flyingAtRing, 0.05, { x: 1, y: 0 });
    expect(hitRing.collectedRings).toContain(ring.id);
    expect(hitRing.lastEvent?.type).toBe('skyRing');

    const atPond = {
      ...createInitialStuntState(),
      x: POND_POS.x,
      z: POND_POS.z,
      vx: 8,
      speed: 8,
    };
    const splashed = stepStunt(atPond, 0.05, { x: 1, y: 0 });
    expect(splashed.lastEvent?.type).toBe('splash');
  });

  it('supports turbo boost and toy prop reset counter', () => {
    const boosted = triggerTurbo(createInitialStuntState());
    expect(boosted.turboTimer).toBeGreaterThan(1);
    const reset = triggerResetProps(boosted);
    expect(reset.resetCounter).toBe(1);
  });
});
