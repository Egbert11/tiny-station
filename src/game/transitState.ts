import {
  CROSSWALK_PROGRESS,
  MAX_PASSENGERS,
  STATIONS,
  TUNNEL_RANGE,
  circularDistance,
  findNearestStation,
  findNextStation,
  type StationInfo,
} from './stations.ts';

export type VehicleMode = 'bus' | 'metro';
export type WeatherMode = 'sunny' | 'rainy' | 'night';

export interface TransitState {
  progress: number;
  speed: number;
  isDriving: boolean;
  doorsOpen: boolean;
  vehicleMode: VehicleMode;
  weather: WeatherMode;
  wipersOn: boolean;
  headlightsOn: boolean;
  passengers: string[];
  currentStationId: StationInfo['id'] | null;
  nextStationId: StationInfo['id'];
  trafficLightRed: boolean;
  yieldedToDuck: boolean;
  inTunnel: boolean;
  starsEarned: number;
  bannerText: string;
}

export function createInitialTransitState(): TransitState {
  return {
    progress: STATIONS[0].progress,
    speed: 0,
    isDriving: false,
    doorsOpen: true,
    vehicleMode: 'bus',
    weather: 'sunny',
    wipersOn: false,
    headlightsOn: false,
    passengers: ['🐼'],
    currentStationId: STATIONS[0].id,
    nextStationId: STATIONS[1].id,
    trafficLightRed: false,
    yieldedToDuck: false,
    inTunnel: false,
    starsEarned: 0,
    bannerText: '🦁 动物园 Zoo · 点击关门出发吧！',
  };
}

export function stepTransit(state: TransitState, dtSeconds: number, elapsedSeconds: number): TransitState {
  const trafficLightRed = Math.floor(elapsedSeconds / 10) % 2 === 1;
  const nearCrosswalk = circularDistance(state.progress, CROSSWALK_PROGRESS) < 0.045;
  const approachingCrosswalk =
    trafficLightRed && state.progress < CROSSWALK_PROGRESS && CROSSWALK_PROGRESS - state.progress < 0.045;

  const canMove = state.isDriving && !state.doorsOpen && !approachingCrosswalk;
  const targetSpeed = canMove ? (state.vehicleMode === 'metro' ? 0.048 : 0.036) : 0;
  const nextSpeed = state.speed + (targetSpeed - state.speed) * Math.min(1, dtSeconds * 6);
  const nextProgress = (state.progress + nextSpeed * dtSeconds) % 1;

  const station = nextSpeed < 0.01 ? findNearestStation(nextProgress) : findNearestStation(nextProgress, 0.018);
  const inTunnel = nextProgress >= TUNNEL_RANGE[0] && nextProgress <= TUNNEL_RANGE[1];
  const nextStation = findNextStation(nextProgress);

  let yieldedToDuck = state.yieldedToDuck;
  let starsEarned = state.starsEarned;
  let bannerText = state.bannerText;

  if (approachingCrosswalk && !state.yieldedToDuck) {
    yieldedToDuck = true;
    starsEarned += 1;
    bannerText = '🦆 红灯停，小鸭子先过马路！Thank you!';
  } else if (!nearCrosswalk && !trafficLightRed && state.yieldedToDuck) {
    yieldedToDuck = false;
  } else if (station && station.id !== state.currentStationId && !state.isDriving) {
    bannerText = `${station.emoji} 到站啦：${station.nameZh} ${station.nameEn}`;
  }

  return {
    ...state,
    progress: nextProgress,
    speed: nextSpeed,
    currentStationId: station ? station.id : null,
    nextStationId: nextStation.id,
    trafficLightRed,
    yieldedToDuck,
    inTunnel,
    starsEarned,
    bannerText,
  };
}

export function toggleDriving(state: TransitState): TransitState {
  if (!state.isDriving) {
    return {
      ...state,
      isDriving: true,
      doorsOpen: false,
      bannerText: `出发前往 ${getStationById(state.nextStationId).emoji} ${getStationById(state.nextStationId).nameZh}！`,
    };
  }
  const station = findNearestStation(state.progress);
  return {
    ...state,
    isDriving: false,
    currentStationId: station ? station.id : null,
    bannerText: station ? `${station.emoji} 停稳啦！可以点“开门”接小动物` : '🛑 已安全刹车！',
  };
}

export function toggleDoors(state: TransitState): TransitState {
  if (state.isDriving) {
    return {
      ...state,
      isDriving: false,
      doorsOpen: true,
      bannerText: '🚪 先停稳再开门！',
    };
  }
  const nextOpen = !state.doorsOpen;
  if (!nextOpen) {
    return {
      ...state,
      doorsOpen: false,
      bannerText: '🚪 车门关好啦，准备出发！',
    };
  }

  const station = findNearestStation(state.progress);
  if (!station) {
    return {
      ...state,
      doorsOpen: true,
      bannerText: '🚪 车门已打开！',
    };
  }

  const nextPassengers =
    state.passengers.length >= MAX_PASSENGERS
      ? [station.animalEmoji]
      : [...state.passengers, station.animalEmoji];

  return {
    ...state,
    doorsOpen: true,
    passengers: nextPassengers,
    starsEarned: state.starsEarned + 1,
    bannerText: `${station.animalEmoji} 上车啦！现在车上有 ${nextPassengers.length} 位乘客`,
  };
}

export function getStationById(id: StationInfo['id']): StationInfo {
  return STATIONS.find((s) => s.id === id) ?? STATIONS[0];
}
