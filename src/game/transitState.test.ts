import { describe, expect, it } from 'vitest';
import { CROSSWALK_PROGRESS, MAX_PASSENGERS, STATIONS } from './stations.ts';
import { createInitialTransitState, stepTransit, toggleDoors, toggleDriving } from './transitState.ts';

describe('transitState', () => {
  it('starts at Zoo with 1 passenger and doors open', () => {
    const state = createInitialTransitState();
    expect(state.currentStationId).toBe('zoo');
    expect(state.passengers).toHaveLength(1);
    expect(state.doorsOpen).toBe(true);
  });

  it('closes doors automatically when starting to drive and advances progress', () => {
    const initial = createInitialTransitState();
    const driving = toggleDriving(initial);
    expect(driving.isDriving).toBe(true);
    expect(driving.doorsOpen).toBe(false);

    const moved = stepTransit(driving, 0.5, 1);
    expect(moved.progress).toBeGreaterThan(initial.progress);
  });

  it('boards passengers up to MAX_PASSENGERS and wraps cleanly', () => {
    let state = createInitialTransitState();
    state = toggleDoors(state); // close
    for (let i = 0; i < MAX_PASSENGERS; i++) {
      state = toggleDoors(state); // open & board
      state = toggleDoors(state); // close
    }
    expect(state.passengers.length).toBeLessThanOrEqual(MAX_PASSENGERS);
    expect(STATIONS.length).toBe(4);
  });

  it('stops automatically and awards a star when red light is on near crosswalk', () => {
    const driving = {
      ...createInitialTransitState(),
      isDriving: true,
      doorsOpen: false,
      progress: CROSSWALK_PROGRESS - 0.02,
      speed: 0.036,
    };
    const stepped = stepTransit(driving, 0.2, 12); // elapsed 12s -> red light
    expect(stepped.trafficLightRed).toBe(true);
    expect(stepped.yieldedToDuck).toBe(true);
    expect(stepped.starsEarned).toBe(1);
  });
});
