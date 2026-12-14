import { describe, expect, it } from 'vitest';
import { CITIES, findTransferLinesAtStation } from '../data/cities.ts';
import { createInitialSimState, selectCityOrLine, stepStationSim, toggleStationDoors } from './stationSim.ts';

describe('tiny-station simulation', () => {
  it('advances between stations when doors are closed and snaps on arrival', () => {
    let state = createInitialSimState();
    state = toggleStationDoors(state); // close doors
    expect(state.doorsOpen).toBe(false);

    state = { ...state, speed: 1 };
    for (let i = 0; i < 240; i++) {
      state = stepStationSim(state, 0.05);
      if (state.stationIndex === 1) break;
    }

    expect(state.stationIndex).toBe(1);
    expect(state.arrivedHold).toBe(true);
    expect(state.speed).toBe(0);
    expect(state.lastEvent?.type).toBe('arrived');
  });

  it('delivers rider quest when opening doors at matching target station', () => {
    const line = CITIES[0].lines[0];
    const targetStation = line.stations[1];
    let state = createInitialSimState();
    state = {
      ...state,
      stationIndex: 1,
      doorsOpen: false,
      arrivedHold: true,
      riderQuest: { animalEmoji: '🐼', targetStationName: targetStation.name },
    };

    state = toggleStationDoors(state);
    expect(state.doorsOpen).toBe(true);
    expect(state.stars).toBe(2);
    expect(state.lastEvent?.type).toBe('doorsOpened');
  });

  it('finds real interchange lines and transfers cleanly to matching station', () => {
    const sz = CITIES[0];
    const transfers = findTransferLinesAtStation(sz, 'sz-1', '会展中心');
    expect(transfers.map((l) => l.id)).toContain('sz-4');

    const transferred = selectCityOrLine(createInitialSimState(), 'shenzhen', 'sz-4', '会展中心');
    expect(transferred.lineId).toBe('sz-4');
    expect(sz.lines[1].stations[transferred.stationIndex].name).toBe('会展中心');
  });
});
