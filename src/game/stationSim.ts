import {
  CITIES,
  getCityById,
  getLineById,
  type CityInfo,
  type StationNode,
  type TransitLine,
} from '../data/cities.ts';

export type StationEvent =
  | { type: 'arrived'; station: StationNode; line: TransitLine; city: CityInfo }
  | { type: 'doorsOpened'; station: StationNode; delivered: boolean }
  | { type: 'transferred'; toLine: TransitLine; station: StationNode };

export interface RiderQuest {
  animalEmoji: string;
  targetStationName: string;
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
  arrivedHold: boolean; // snaps cleanly at station until doors open & depart
  cantoneseEnabled: boolean;
  riderQuest: RiderQuest;
  unlockedKeys: string[]; // `${cityId}:${stationName}`
  stars: number;
  lastEvent: StationEvent | null;
}

const RIDER_ANIMALS = ['🐼', '🐰', '🦊', '🐻', '🦁', '🐸'] as const;

export function makeStationKey(cityId: string, stationName: string): string {
  return `${cityId}:${stationName}`;
}

export function pickQuestForLine(line: TransitLine, currentIdx: number, seed: number): RiderQuest {
  const candidates = line.stations
    .map((s, idx) => ({ s, idx }))
    .filter(({ idx }) => idx !== currentIdx);
  const chosen = candidates[Math.abs(seed) % Math.max(1, candidates.length)] ?? { s: line.stations[0], idx: 0 };
  return {
    animalEmoji: RIDER_ANIMALS[Math.abs(seed) % RIDER_ANIMALS.length],
    targetStationName: chosen.s.name,
  };
}

export function getNextStationIndex(line: TransitLine, currentIndex: number, direction: 1 | -1): {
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

export function createInitialSimState(savedUnlocked: string[] = []): StationSimState {
  const city = CITIES[0];
  const line = city.lines[0];
  const initialUnlocked = Array.from(new Set([...savedUnlocked, makeStationKey(city.id, line.stations[0].name)]));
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
    riderQuest: pickQuestForLine(line, 0, 1),
    unlockedKeys: initialUnlocked,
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

  // Depart from station hold once doors are closed and throttle is up (~11-14s per station)
  const rate = (line.kind === 'metro' ? 0.095 : 0.078) * activeThrottle;
  const nextProgress = state.segmentProgress + rate * dt;

  if (nextProgress >= 1) {
    const { nextIndex, nextDirection } = getNextStationIndex(line, state.stationIndex, state.direction);
    // Flip direction automatically if we just reached either terminus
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
      lastEvent: { type: 'arrived', station: arrivedStation, line, city },
    };
  }

  return {
    ...state,
    segmentProgress: nextProgress,
    arrivedHold: false,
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

  // Can only open doors safely when snapped at a station
  if (!state.arrivedHold && state.segmentProgress > 0.05) {
    return state;
  }

  const delivered = state.riderQuest.targetStationName === currentStation.name;
  const nextStars = state.stars + (delivered ? 2 : 0);
  const nextQuest = delivered ? pickQuestForLine(line, state.stationIndex, nextStars + state.stationIndex + 3) : state.riderQuest;
  const key = makeStationKey(city.id, currentStation.name);
  const unlockedKeys = state.unlockedKeys.includes(key) ? state.unlockedKeys : [...state.unlockedKeys, key];

  return {
    ...state,
    doorsOpen: true,
    speed: 0,
    autoCruise: false,
    riderQuest: nextQuest,
    stars: nextStars,
    unlockedKeys,
    lastEvent: { type: 'doorsOpened', station: currentStation, delivered },
  };
}

export function selectCityOrLine(state: StationSimState, cityId: CityInfo['id'], lineId?: string, jumpStationName?: string): StationSimState {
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
    riderQuest: pickQuestForLine(line, idx, state.stars + idx + 2),
    unlockedKeys,
    lastEvent: jumpStationName ? { type: 'transferred', toLine: line, station } : null,
  };
}
