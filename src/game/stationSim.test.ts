import { describe, expect, it } from 'vitest';
import { CITIES, findTransferLinesAtStation } from '../data/cities.ts';
import {
  clickPassingTrain,
  clickWindowLandmark,
  createInitialSimState,
  makeStationKey,
  pickQuestForCity,
  selectCityOrLine,
  stepStationSim,
  toggleStationDoors,
} from './stationSim.ts';

describe('tiny-station V2 transfer, collection & window events', () => {
  it('generates real 1-transfer quests and preserves quest after transferring at interchange', () => {
    const sz = CITIES[0];
    const line1 = sz.lines[0];
    const quest = pickQuestForCity(sz, line1, 0, 1, true);
    expect(quest.targetLineId).not.toBe(line1.id);
    expect(quest.viaTransferStation).toBeTruthy();

    const transfers = findTransferLinesAtStation(sz, line1.id, quest.viaTransferStation!);
    expect(transfers.some((t) => t.id === quest.targetLineId)).toBe(true);

    let state = { ...createInitialSimState(), riderQuest: quest };
    state = selectCityOrLine(state, 'shenzhen', quest.targetLineId, quest.viaTransferStation);
    expect(state.lineId).toBe(quest.targetLineId);
    expect(state.riderQuest.targetStationName).toBe(quest.targetStationName);
    expect(state.riderQuest.viaTransferStation).toBeUndefined();
  });

  it('unlocks special vehicle when collecting enough unique stations in a city', () => {
    const sz = CITIES[0];
    const preUnlocked = sz.lines[0].stations.slice(0, 4).map((s) => makeStationKey(sz.id, s.name));
    let state = createInitialSimState(preUnlocked);
    expect(state.unlockedSpecialCities).not.toContain('shenzhen');

    // Open doors at the 5th station -> unlocks Shenzhen Sky Express!
    state = { ...state, stationIndex: 4, doorsOpen: false, arrivedHold: true };
    state = toggleStationDoors(state);
    expect(state.unlockedSpecialCities).toContain('shenzhen');
    expect(state.useSpecialVehicle).toBe(true);
    if (state.lastEvent?.type === 'doorsOpened') {
      expect(state.lastEvent.newlyUnlockedCity?.id).toBe('shenzhen');
    }
  });

  it('triggers passing train and landmark bonus interactions mid-journey', () => {
    let state = toggleStationDoors(createInitialSimState());
    state = { ...state, speed: 1 };

    for (let i = 0; i < 60; i++) {
      state = stepStationSim(state, 0.05);
    }
    expect(state.segmentProgress).toBeGreaterThan(0.18);
    expect(state.windowEvents.passingTrainLineId).toBeTruthy();

    const afterTrainClick = clickPassingTrain(state);
    expect(afterTrainClick.stars).toBe(state.stars + 1);
    expect(afterTrainClick.windowEvents.passingTrainClicked).toBe(true);

    let later = afterTrainClick;
    for (let i = 0; i < 70; i++) {
      later = stepStationSim(later, 0.05);
      if (later.segmentProgress >= 0.5) break;
    }
    const afterLandmark = clickWindowLandmark(later);
    expect(afterLandmark.stars).toBe(later.stars + 1);
    expect(afterLandmark.windowEvents.landmarkBonusClicked).toBe(true);
  });
});
