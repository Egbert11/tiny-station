import {
  BUS_STOPS,
  MAX_PASSENGERS,
  ROAD_SPOTS,
  circularProgressDiff,
  findNearbyBusStop,
  pickNextTargetStop,
  type BusStopInfo,
  type Passenger,
} from './stations.ts';

export type WeatherMode = 'sunny' | 'rainy' | 'night';

export type BusEvent =
  | { type: 'boarded'; stop: BusStopInfo; droppedCount: number; boardedCount: number }
  | { type: 'mudSplat' }
  | { type: 'washedClean' }
  | { type: 'fueledFull' }
  | { type: 'bridgeOpened' }
  | { type: 'duckHonked' }
  | { type: 'flyToggle'; flying: boolean };

export interface BusState {
  progress: number;
  laneOffset: number; // -2.8 .. 2.8 inside road
  speed: number; // progress units per second (~0.025 cruise)
  steer: number; // -1 .. 1
  throttle: number; // -1 .. 1 (pedal held or cruise)
  autoDrive: boolean;
  doorsOpen: boolean;
  wipersOn: boolean;
  wiperPhase: number;
  headlightsOn: boolean;
  weather: WeatherMode;
  isFlying: boolean;
  altitude: number;
  fuel: number; // 0..100
  mudSpots: number; // 0..3
  washProgress: number; // 0..100 while at wash
  bridgeDown: boolean;
  duckJumpingTimer: number;
  passengers: Passenger[];
  waitingAtStops: Record<BusStopInfo['id'], Passenger[]>;
  stars: number;
  activeSpot: 'none' | 'stop' | 'gas' | 'bridge' | 'wash' | 'crosswalk';
  nearbyStop: BusStopInfo | null;
  passengerSeed: number;
  lastEvent: BusEvent | null;
}

function createInitialWaiting(): Record<BusStopInfo['id'], Passenger[]> {
  return {
    zoo: [
      { id: 'w-zoo-1', animalEmoji: '🐼', targetStopId: 'icecream' },
      { id: 'w-zoo-2', animalEmoji: '🦁', targetStopId: 'park' },
    ],
    hospital: [{ id: 'w-hosp-1', animalEmoji: '🐰', targetStopId: 'zoo' }],
    park: [{ id: 'w-park-1', animalEmoji: '🦊', targetStopId: 'hospital' }],
    icecream: [{ id: 'w-ice-1', animalEmoji: '🐻', targetStopId: 'zoo' }],
  };
}

export function createInitialBusState(): BusState {
  return {
    progress: BUS_STOPS[0].progress,
    laneOffset: 0,
    speed: 0,
    steer: 0,
    throttle: 0,
    autoDrive: false,
    doorsOpen: false,
    wipersOn: false,
    wiperPhase: 0,
    headlightsOn: false,
    weather: 'sunny',
    isFlying: false,
    altitude: 0,
    fuel: 85,
    mudSpots: 0,
    washProgress: 0,
    bridgeDown: false,
    duckJumpingTimer: 0,
    passengers: [{ id: 'p-init', animalEmoji: '🐸', targetStopId: 'hospital' }],
    waitingAtStops: createInitialWaiting(),
    stars: 0,
    activeSpot: 'stop',
    nearbyStop: BUS_STOPS[0],
    passengerSeed: 1,
    lastEvent: null,
  };
}

export function stepBus(state: BusState, dtSeconds: number): BusState {
  const dt = Math.min(0.05, Math.max(0, dtSeconds));

  let speed = state.speed;
  let progress = state.progress;
  let laneOffset = state.laneOffset;
  let fuel = state.fuel;
  let mudSpots = state.mudSpots;
  let washProgress = state.washProgress;
  let bridgeDown = state.bridgeDown;
  let lastEvent: BusEvent | null = null;

  const effectiveThrottle = state.doorsOpen ? 0 : state.throttle !== 0 ? state.throttle : state.autoDrive ? 0.72 : 0;
  const maxRate = (state.isFlying ? 0.036 : 0.025) * (fuel < 12 ? 0.65 : 1);

  if (effectiveThrottle > 0) {
    const target = maxRate * effectiveThrottle;
    speed += (target - speed) * Math.min(1, dt * 3.5);
  } else if (effectiveThrottle < 0) {
    speed = Math.max(0, speed + effectiveThrottle * 0.06 * dt);
  } else {
    speed *= Math.max(0, 1 - dt * 2.8);
    if (speed < 0.0005) speed = 0;
  }

  // Bridge blocking on ground if raised!
  const distToBridge = ROAD_SPOTS.bridge.progress - progress;
  const blockedByBridge = !state.isFlying && !bridgeDown && distToBridge > 0 && distToBridge < 0.024;
  if (blockedByBridge) {
    speed = 0;
  }

  // Reset bridge far behind so next lap it's an interactive event again!
  if (bridgeDown && circularProgressDiff(progress, ROAD_SPOTS.bridge.progress) > 0.25) {
    bridgeDown = false;
  }

  progress = (progress + speed * dt) % 1;

  // Gentle lane steering inside the road (auto-recenters slightly so kids never get lost!)
  if (Math.abs(state.steer) > 0.05 && speed > 0.002) {
    laneOffset += state.steer * 3.6 * dt;
  } else {
    laneOffset *= Math.max(0, 1 - dt * 1.4);
  }
  laneOffset = Math.max(-2.6, Math.min(2.6, laneOffset));

  // Fuel gentle usage
  if (speed > 0.002) {
    fuel = Math.max(8, fuel - dt * 1.2);
  }

  // Flying altitude spring
  const targetAlt = state.isFlying ? 4.8 : 0;
  const altitude = state.altitude + (targetAlt - state.altitude) * Math.min(1, dt * 4.5);

  // Wipers sweep (also slowly wipes windshield mud!)
  let wiperPhase = state.wiperPhase;
  if (state.wipersOn) {
    wiperPhase += dt * 5.5;
    if (mudSpots > 0 && Math.sin(wiperPhase) > 0.95) {
      mudSpots = Math.max(0, mudSpots - 1);
    }
  }

  // Mud puddle splash on windshield
  const atMud =
    !state.isFlying &&
    speed > 0.004 &&
    circularProgressDiff(progress, ROAD_SPOTS.mud.progress) <= ROAD_SPOTS.mud.range;
  if (atMud && mudSpots < 3) {
    mudSpots = 3;
    lastEvent = { type: 'mudSplat' };
  }

  // Detect active interactive spot
  const nearbyStop = findNearbyBusStop(progress);
  let activeSpot: BusState['activeSpot'] = 'none';
  if (nearbyStop) activeSpot = 'stop';
  else if (!state.isFlying && circularProgressDiff(progress, ROAD_SPOTS.gas.progress) <= ROAD_SPOTS.gas.range) activeSpot = 'gas';
  else if (!state.isFlying && !bridgeDown && circularProgressDiff(progress, ROAD_SPOTS.bridge.progress) <= ROAD_SPOTS.bridge.range + 0.01) activeSpot = 'bridge';
  else if (!state.isFlying && circularProgressDiff(progress, ROAD_SPOTS.wash.progress) <= ROAD_SPOTS.wash.range) activeSpot = 'wash';
  else if (!state.isFlying && circularProgressDiff(progress, ROAD_SPOTS.crosswalk.progress) <= ROAD_SPOTS.crosswalk.range) activeSpot = 'crosswalk';

  if (activeSpot !== 'wash') {
    washProgress = 0;
  }

  const duckJumpingTimer = Math.max(0, state.duckJumpingTimer - dt);

  return {
    ...state,
    progress,
    laneOffset,
    speed,
    altitude,
    fuel,
    mudSpots,
    washProgress,
    bridgeDown,
    wiperPhase,
    duckJumpingTimer,
    activeSpot,
    nearbyStop,
    lastEvent,
  };
}

export function toggleBusDoors(state: BusState): BusState {
  if (state.doorsOpen) {
    return { ...state, doorsOpen: false, lastEvent: null };
  }

  const stop = findNearbyBusStop(state.progress);
  if (!stop) {
    return { ...state, doorsOpen: true, speed: 0, autoDrive: false, lastEvent: null };
  }

  // Alight passengers whose target is this stop
  const remaining = state.passengers.filter((p) => p.targetStopId !== stop.id);
  const droppedCount = state.passengers.length - remaining.length;

  // Board waiting passengers up to MAX_PASSENGERS
  const waiting = state.waitingAtStops[stop.id] ?? [];
  const spaceLeft = Math.max(0, MAX_PASSENGERS - remaining.length);
  const boarding = waiting.slice(0, spaceLeft);
  const leftoverWaiting = waiting.slice(spaceLeft);

  let nextSeed = state.passengerSeed;
  const refreshedWaiting: Passenger[] =
    leftoverWaiting.length > 0
      ? leftoverWaiting
      : [
          {
            id: `w-${stop.id}-${nextSeed++}`,
            animalEmoji: stop.animalEmoji,
            targetStopId: pickNextTargetStop(stop.id, nextSeed),
          },
        ];

  const nextPassengers = [...remaining, ...boarding];
  const earned = droppedCount * 2 + boarding.length;

  return {
    ...state,
    doorsOpen: true,
    speed: 0,
    autoDrive: false,
    passengers: nextPassengers,
    waitingAtStops: {
      ...state.waitingAtStops,
      [stop.id]: refreshedWaiting,
    },
    stars: state.stars + earned,
    passengerSeed: nextSeed,
    lastEvent: {
      type: 'boarded',
      stop,
      droppedCount,
      boardedCount: boarding.length,
    },
  };
}

export function pumpFuel(state: BusState, amount = 25): BusState {
  const nextFuel = Math.min(100, state.fuel + amount);
  const reachedFull = state.fuel < 100 && nextFuel >= 100;
  return {
    ...state,
    fuel: nextFuel,
    stars: state.stars + (reachedFull ? 1 : 0),
    lastEvent: reachedFull ? { type: 'fueledFull' } : null,
  };
}

export function scrubCarWash(state: BusState, amount = 34): BusState {
  const nextWash = Math.min(100, state.washProgress + amount);
  const finished = nextWash >= 100;
  return {
    ...state,
    washProgress: finished ? 100 : nextWash,
    mudSpots: finished ? 0 : Math.max(0, state.mudSpots - 1),
    stars: state.stars + (finished ? 1 : 0),
    lastEvent: finished ? { type: 'washedClean' } : null,
  };
}

export function lowerDrawbridge(state: BusState): BusState {
  if (state.bridgeDown) return state;
  return {
    ...state,
    bridgeDown: true,
    stars: state.stars + 1,
    lastEvent: { type: 'bridgeOpened' },
  };
}

export function honkAtCrosswalk(state: BusState): BusState {
  const nearCrosswalk = circularProgressDiff(state.progress, ROAD_SPOTS.crosswalk.progress) <= 0.05;
  if (!nearCrosswalk) return state;
  return {
    ...state,
    duckJumpingTimer: 1.5,
    stars: state.stars + 1,
    lastEvent: { type: 'duckHonked' },
  };
}
