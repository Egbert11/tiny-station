import {
  CITIES,
  findTransferLinesAtStation,
  getCityById,
  getCityUniqueStationNames,
  getLineById,
  getUnlockThresholdForCity,
  type CityInfo,
  type StationNode,
  type TransitLine,
} from '../data/cities.ts';

export type StationEvent =
  | { type: 'arrived'; station: StationNode; line: TransitLine; city: CityInfo }
  | { type: 'doorsOpened'; station: StationNode; delivered: boolean; newlyUnlockedCity?: CityInfo }
  | { type: 'transferred'; toLine: TransitLine; station: StationNode };

export interface RiderQuest {
  animalEmoji: string;
  targetLineId: string;
  targetLineCode: string;
  targetLineColor: string;
  targetStationName: string;
  viaTransferStation?: string;
}

export interface WindowEventState {
  passingTrainLineId: string | null;
  passingTrainClicked: boolean;
  landmarkBonusClicked: boolean;
}

export interface StationSimState {
  cityId: CityInfo['id'];
  lineId: string;
  stationIndex: number;
  direction: 1 | -1;
  segmentProgress: number; // 0 = at stationIndex, 0..1 moving toward next station
  speed: number; // 0..1 throttle
  autoCruise: boolean;
  doorsOpen: boolean;
  arrivedHold: boolean;
  cantoneseEnabled: boolean;
  useSpecialVehicle: boolean;
  riderQuest: RiderQuest;
  unlockedKeys: string[]; // `${cityId}:${stationName}`
  unlockedSpecialCities: string[]; // cityIds where special train is unlocked!
  windowEvents: WindowEventState;
  stars: number;
  lastEvent: StationEvent | null;
}

const RIDER_ANIMALS = ['🐼', '🐰', '🦊', '🐻', '🦁', '🐸'] as const;

export function makeStationKey(cityId: string, stationName: string): string {
  return `${cityId}:${stationName}`;
}

export function getCityCollectionProgress(city: CityInfo, unlockedKeys: readonly string[]): {
  visited: number;
  threshold: number;
  total: number;
  isSpecialUnlocked: boolean;
} {
  const uniqueNames = getCityUniqueStationNames(city);
  const visited = uniqueNames.filter((name) => unlockedKeys.includes(makeStationKey(city.id, name))).length;
  const threshold = getUnlockThresholdForCity(city);
  return {
    visited,
    threshold,
    total: uniqueNames.length,
    isSpecialUnlocked: visited >= threshold,
  };
}

/**
 * Picks either a local-line quest OR a 1-hop real interchange transfer quest!
 */
export function pickQuestForCity(
  city: CityInfo,
  currentLine: TransitLine,
  currentIdx: number,
  seed: number,
  preferTransfer = true,
): RiderQuest {
  const animalEmoji = RIDER_ANIMALS[Math.abs(seed) % RIDER_ANIMALS.length];

  // Collect all 1-transfer reachable stations on OTHER lines of the same city
  if (preferTransfer) {
    const transferOptions: {
      viaStation: string;
      targetLine: TransitLine;
      targetStation: StationNode;
    }[] = [];

    for (const st of currentLine.stations) {
      const otherLines = findTransferLinesAtStation(city, currentLine.id, st.name);
      for (const other of otherLines) {
        for (const dst of other.stations) {
          if (dst.name !== st.name && !currentLine.stations.some((cs) => cs.name === dst.name)) {
            transferOptions.push({ viaStation: st.name, targetLine: other, targetStation: dst });
          }
        }
      }
    }

    if (transferOptions.length > 0) {
      const pick = transferOptions[Math.abs(seed) % transferOptions.length];
      return {
        animalEmoji,
        targetLineId: pick.targetLine.id,
        targetLineCode: pick.targetLine.code,
        targetLineColor: pick.targetLine.color,
        targetStationName: pick.targetStation.name,
        viaTransferStation: pick.viaStation,
      };
    }
  }

  const candidates = currentLine.stations.filter((_, idx) => idx !== currentIdx);
  const chosen = candidates[Math.abs(seed) % Math.max(1, candidates.length)] ?? currentLine.stations[0];
  return {
    animalEmoji,
    targetLineId: currentLine.id,
    targetLineCode: currentLine.code,
    targetLineColor: currentLine.color,
    targetStationName: chosen.name,
  };
}

export function getNextStationIndex(
  line: TransitLine,
  currentIndex: number,
  direction: 1 | -1,
): {
  nextIndex: number;
  nextDirection: 1 | -1;
} {
  const candidate = currentIndex + direction;
  if (candidate >= line.stations.length) {
    return { nextIndex: Math.max(0, currentIndex - 1), nextDirection: -1 };
  }
  if (candidate < 0) {
    return { nextIndex: Math.min(line.stations.length - 1, currentIndex + 1), nextDirection: 1 };
  }
  return { nextIndex: candidate, nextDirection: direction };
}

function syncUnlockedSpecialCities(unlockedKeys: readonly string[]): string[] {
  return CITIES.filter((c) => getCityCollectionProgress(c, unlockedKeys).isSpecialUnlocked).map((c) => c.id);
}

export function createInitialSimState(savedUnlocked: string[] = []): StationSimState {
  const city = CITIES[0];
  const line = city.lines[0];
  const unlockedKeys = Array.from(new Set([...savedUnlocked, makeStationKey(city.id, line.stations[0].name)]));
  const unlockedSpecialCities = syncUnlockedSpecialCities(unlockedKeys);

  return {
    cityId: city.id,
    lineId: line.id,
    stationIndex: 0,
    direction: 1,
    segmentProgress: 0,
    speed: 0,
    autoCruise: false,
    doorsOpen: true,
    arrivedHold: true,
    cantoneseEnabled: true,
    useSpecialVehicle: false,
    riderQuest: pickQuestForCity(city, line, 0, 1, true),
    unlockedKeys,
    unlockedSpecialCities,
    windowEvents: {
      passingTrainLineId: null,
      passingTrainClicked: false,
      landmarkBonusClicked: false,
    },
    stars: 0,
    lastEvent: null,
  };
}

export function stepStationSim(state: StationSimState, dtSeconds: number): StationSimState {
  const dt = Math.min(0.05, Math.max(0, dtSeconds));
  const city = getCityById(state.cityId);
  const line = getLineById(city, state.lineId);

  const activeThrottle = state.doorsOpen ? 0 : state.autoCruise ? 0.72 : state.speed;
  if (activeThrottle <= 0.02) {
    return state.lastEvent ? { ...state, lastEvent: null } : state;
  }

  const specialBoost = state.useSpecialVehicle && state.unlockedSpecialCities.includes(city.id)
    ? city.specialVehicle.speedBoost
    : 1;
  const rate = (line.kind === 'metro' ? 0.095 : 0.078) * activeThrottle * specialBoost;
  const nextProgress = state.segmentProgress + rate * dt;

  // Pick a sibling line for the passing train event mid-journey
  const otherLines = city.lines.filter((l) => l.id !== line.id);
  const passingCandidate = otherLines[(state.stationIndex + state.stars) % Math.max(1, otherLines.length)] ?? line;
  const passingTrainLineId =
    nextProgress >= 0.18 && nextProgress <= 0.62 ? passingCandidate.id : null;

  if (nextProgress >= 1) {
    const { nextIndex, nextDirection } = getNextStationIndex(line, state.stationIndex, state.direction);
    let finalDir = nextDirection;
    if (nextIndex >= line.stations.length - 1) finalDir = -1;
    else if (nextIndex <= 0) finalDir = 1;

    const arrivedStation = line.stations[nextIndex];
    const key = makeStationKey(city.id, arrivedStation.name);
    const unlockedKeys = state.unlockedKeys.includes(key) ? state.unlockedKeys : [...state.unlockedKeys, key];

    return {
      ...state,
      stationIndex: nextIndex,
      direction: finalDir,
      segmentProgress: 0,
      speed: 0,
      autoCruise: false,
      arrivedHold: true,
      unlockedKeys,
      windowEvents: {
        passingTrainLineId: null,
        passingTrainClicked: false,
        landmarkBonusClicked: false,
      },
      lastEvent: { type: 'arrived', station: arrivedStation, line, city },
    };
  }

  return {
    ...state,
    segmentProgress: nextProgress,
    arrivedHold: false,
    windowEvents: {
      ...state.windowEvents,
      passingTrainLineId,
    },
    lastEvent: null,
  };
}

export function toggleStationDoors(state: StationSimState): StationSimState {
  const city = getCityById(state.cityId);
  const line = getLineById(city, state.lineId);
  const currentStation = line.stations[state.stationIndex];

  if (state.doorsOpen) {
    return {
      ...state,
      doorsOpen: false,
      lastEvent: null,
    };
  }

  if (!state.arrivedHold && state.segmentProgress > 0.05) {
    return state;
  }

  const key = makeStationKey(city.id, currentStation.name);
  const unlockedKeys = state.unlockedKeys.includes(key) ? state.unlockedKeys : [...state.unlockedKeys, key];

  const wasCityUnlocked = state.unlockedSpecialCities.includes(city.id);
  const nowCityProgress = getCityCollectionProgress(city, unlockedKeys);
  const unlockedSpecialCities =
    !wasCityUnlocked && nowCityProgress.isSpecialUnlocked
      ? [...state.unlockedSpecialCities, city.id]
      : state.unlockedSpecialCities;
  const newlyUnlockedCity = !wasCityUnlocked && nowCityProgress.isSpecialUnlocked ? city : undefined;

  const delivered =
    state.riderQuest.targetLineId === line.id && state.riderQuest.targetStationName === currentStation.name;
  const nextStars = state.stars + (delivered ? 3 : 0) + (newlyUnlockedCity ? 3 : 0);

  // Alternate between transfer quests and same-line quests for variety!
  const nextQuest = delivered
    ? pickQuestForCity(city, line, state.stationIndex, nextStars + state.stationIndex + 3, (nextStars % 2) === 0)
    : state.riderQuest;

  return {
    ...state,
    doorsOpen: true,
    speed: 0,
    autoCruise: false,
    riderQuest: nextQuest,
    stars: nextStars,
    unlockedKeys,
    unlockedSpecialCities,
    useSpecialVehicle: newlyUnlockedCity ? true : state.useSpecialVehicle,
    lastEvent: { type: 'doorsOpened', station: currentStation, delivered, newlyUnlockedCity },
  };
}

export function clickPassingTrain(state: StationSimState): StationSimState {
  if (!state.windowEvents.passingTrainLineId || state.windowEvents.passingTrainClicked) {
    return state;
  }
  return {
    ...state,
    stars: state.stars + 1,
    windowEvents: {
      ...state.windowEvents,
      passingTrainClicked: true,
    },
  };
}

export function clickWindowLandmark(state: StationSimState): StationSimState {
  if (state.segmentProgress < 0.45 || state.windowEvents.landmarkBonusClicked) {
    return state;
  }
  return {
    ...state,
    stars: state.stars + 1,
    windowEvents: {
      ...state.windowEvents,
      landmarkBonusClicked: true,
    },
  };
}

export function selectCityOrLine(
  state: StationSimState,
  cityId: CityInfo['id'],
  lineId?: string,
  jumpStationName?: string,
): StationSimState {
  const city = getCityById(cityId);
  const line = lineId ? getLineById(city, lineId) : city.lines[0];
  let idx = 0;
  if (jumpStationName) {
    const found = line.stations.findIndex((s) => s.name === jumpStationName);
    if (found >= 0) idx = found;
  }
  const station = line.stations[idx];
  const key = makeStationKey(city.id, station.name);
  const unlockedKeys = state.unlockedKeys.includes(key) ? state.unlockedKeys : [...state.unlockedKeys, key];
  const unlockedSpecialCities = syncUnlockedSpecialCities(unlockedKeys);

  // If transferring in the same city while holding an active cross-line quest for `line.id`, KEEP the quest!
  const keepQuest =
    Boolean(jumpStationName) &&
    cityId === state.cityId &&
    state.riderQuest.targetLineId === line.id;

  const nextQuest = keepQuest
    ? { ...state.riderQuest, viaTransferStation: undefined }
    : pickQuestForCity(city, line, idx, state.stars + idx + 2, true);

  return {
    ...state,
    cityId: city.id,
    lineId: line.id,
    stationIndex: idx,
    direction: idx >= line.stations.length - 1 ? -1 : 1,
    segmentProgress: 0,
    speed: 0,
    autoCruise: false,
    doorsOpen: true,
    arrivedHold: true,
    useSpecialVehicle: unlockedSpecialCities.includes(city.id) ? state.useSpecialVehicle : false,
    riderQuest: nextQuest,
    unlockedKeys,
    unlockedSpecialCities,
    windowEvents: {
      passingTrainLineId: null,
      passingTrainClicked: false,
      landmarkBonusClicked: false,
    },
    lastEvent: jumpStationName ? { type: 'transferred', toLine: line, station } : null,
  };
}
