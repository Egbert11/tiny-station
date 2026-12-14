import { describe, expect, it } from 'vitest';
import { BUS_STOPS, ROAD_SPOTS } from './stations.ts';
import {
  createInitialBusState,
  lowerDrawbridge,
  pumpFuel,
  scrubCarWash,
  stepBus,
  toggleBusDoors,
} from './transitState.ts';

describe('Dr. Panda style Bus Driver state', () => {
  it('starts at Zoo stop with 1 frog passenger wanting to go to Hospital', () => {
    const state = createInitialBusState();
    expect(state.nearbyStop?.id).toBe('zoo');
    expect(state.passengers[0].targetStopId).toBe('hospital');
  });

  it('drops off passengers at destination stop and boards waiting animals', () => {
    let state = createInitialBusState();
    state = toggleBusDoors(state); // board pandas at Zoo
    expect(state.passengers.length).toBeGreaterThan(1);

    // Move to Hospital
    state = { ...state, doorsOpen: false, progress: BUS_STOPS[1].progress };
    state = toggleBusDoors(state);
    expect(state.lastEvent?.type).toBe('boarded');
    if (state.lastEvent?.type === 'boarded') {
      expect(state.lastEvent.droppedCount).toBe(1);
    }
  });

  it('stops before raised drawbridge until lowered, then crosses', () => {
    const approaching = {
      ...createInitialBusState(),
      progress: ROAD_SPOTS.bridge.progress - 0.01,
      speed: 0.02,
      throttle: 1,
      bridgeDown: false,
    };
    const stopped = stepBus(approaching, 0.05);
    expect(stopped.speed).toBe(0);

    const lowered = lowerDrawbridge(stopped);
    expect(lowered.bridgeDown).toBe(true);
    const crossed = stepBus({ ...lowered, throttle: 1 }, 0.2);
    expect(crossed.speed).toBeGreaterThan(0);
  });

  it('supports mud splat, car wash cleaning, and gas pumping', () => {
    const muddy = stepBus(
      { ...createInitialBusState(), progress: ROAD_SPOTS.mud.progress, speed: 0.02, throttle: 1 },
      0.05,
    );
    expect(muddy.mudSpots).toBe(3);

    let washed = scrubCarWash(muddy, 50);
    washed = scrubCarWash(washed, 60);
    expect(washed.mudSpots).toBe(0);
    expect(washed.lastEvent?.type).toBe('washedClean');

    const fueled = pumpFuel({ ...washed, fuel: 80 }, 25);
    expect(fueled.fuel).toBe(100);
    expect(fueled.lastEvent?.type).toBe('fueledFull');
  });
});
