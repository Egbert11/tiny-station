import {
  MAX_PASSENGERS,
  PAINT_COLORS,
  SKY_RINGS,
  STATIONS,
  WORLD_BOUNDARY,
  ZONES,
  distance2D,
  findNearestStationByPos,
  sampleLoopPoint,
  type SkyRingInfo,
  type StationInfo,
} from './stations.ts';

export type VehicleMode = 'bus' | 'metro' | 'hotdog' | 'firebus';
export type WeatherMode = 'sunny' | 'rainy' | 'night';

export interface JoystickInput {
  x: number; // -1..1 (left..right)
  y: number; // -1..1 (down..up on screen)
}

export type ContextActionKind = 'door' | 'wash' | 'charge' | 'water' | 'bridge' | 'horn';

export interface ContextAction {
  kind: ContextActionKind;
  label: string;
  emoji: string;
}

export type GameFeedbackEvent =
  | { type: 'ring'; ring: SkyRingInfo }
  | { type: 'ramp' }
  | { type: 'mud' }
  | { type: 'washed' }
  | { type: 'charged' }
  | { type: 'extinguished' }
  | { type: 'yielded' }
  | { type: 'boarded'; count: number; station: StationInfo };

export interface TransitState {
  x: number;
  z: number;
  heading: number;
  speed: number;
  altitude: number;
  targetAltitude: number;
  isFlying: boolean;
  isAutoCruise: boolean;
  loopProgress: number;
  useShortcutBranch: boolean;
  doorsOpen: boolean;
  vehicleMode: VehicleMode;
  bodyColor: string;
  carCount: 1 | 2 | 3;
  weather: WeatherMode;
  wipersOn: boolean;
  headlightsOn: boolean;
  dirtLevel: number;
  battery: number;
  fireActive: boolean;
  bridgeDown: boolean;
  trafficLightRed: boolean;
  passengers: string[];
  currentStationId: StationInfo['id'] | null;
  collectedRings: number[];
  starsEarned: number;
  washEffectTimer: number;
  sprayEffectTimer: number;
  bannerText: string;
  lastEvent: GameFeedbackEvent | null;
}

function normalizeAngle(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function lerpAngle(from: number, to: number, t: number): number {
  return from + normalizeAngle(to - from) * t;
}

export function createInitialTransitState(): TransitState {
  const start = STATIONS[0];
  return {
    x: start.x,
    z: start.z,
    heading: Math.PI / 2,
    speed: 0,
    altitude: 0,
    targetAltitude: 0,
    isFlying: false,
    isAutoCruise: false,
    loopProgress: start.progress,
    useShortcutBranch: false,
    doorsOpen: false,
    vehicleMode: 'bus',
    bodyColor: PAINT_COLORS[0].hex,
    carCount: 1,
    weather: 'sunny',
    wipersOn: false,
    headlightsOn: false,
    dirtLevel: 0,
    battery: 100,
    fireActive: true,
    bridgeDown: false,
    trafficLightRed: false,
    passengers: ['🐼'],
    currentStationId: start.id,
    collectedRings: [],
    starsEarned: 0,
    washEffectTimer: 0,
    sprayEffectTimer: 0,
    bannerText: '🕹️ 拖动左下摇杆开走，或点 🚀 飞上天！',
    lastEvent: null,
  };
}

export function getContextAction(state: TransitState): ContextAction {
  if (state.fireActive && distance2D(state.x, state.z, ZONES.burningHouse.x, ZONES.burningHouse.z) <= ZONES.burningHouse.radius + 1.5) {
    return { kind: 'water', label: '喷水灭火', emoji: '💦' };
  }
  if (!state.isFlying && !state.bridgeDown && distance2D(state.x, state.z, ZONES.bridge.x, ZONES.bridge.z) <= ZONES.bridge.radius + 1.5) {
    return { kind: 'bridge', label: '放下吊桥', emoji: '🌉' };
  }
  if (!state.isFlying && state.dirtLevel > 0 && distance2D(state.x, state.z, ZONES.carwash.x, ZONES.carwash.z) <= ZONES.carwash.radius + 1.2) {
    return { kind: 'wash', label: '泡泡洗车', emoji: '🫧' };
  }
  if (!state.isFlying && state.battery < 95 && distance2D(state.x, state.z, ZONES.charger.x, ZONES.charger.z) <= ZONES.charger.radius + 1.2) {
    return { kind: 'charge', label: '插枪充电', emoji: '⚡' };
  }
  if (!state.isFlying && findNearestStationByPos(state.x, state.z)) {
    return { kind: 'door', label: state.doorsOpen ? '关门' : '开门上车', emoji: '🚪' };
  }
  return { kind: 'horn', label: '喇叭报站', emoji: '📢' };
}

export function stepTransit(
  state: TransitState,
  dtSeconds: number,
  joystick: JoystickInput,
  autoTrafficTimerSeconds: number,
): TransitState {
  const dt = Math.min(0.05, Math.max(0, dtSeconds));
  const joyMag = Math.min(1, Math.hypot(joystick.x, joystick.y));
  const manualActive = joyMag > 0.12;
  const isAutoCruise = manualActive ? false : state.isAutoCruise;

  let x = state.x;
  let z = state.z;
  let heading = state.heading;
  let speed = state.speed;
  let loopProgress = state.loopProgress;
  let isFlying = state.isFlying;
  let targetAltitude = isFlying ? Math.max(4.5, state.targetAltitude || 7.6) : 0;
  let dirtLevel = state.dirtLevel;
  let battery = state.battery;
  let starsEarned = state.starsEarned;
  let collectedRings = state.collectedRings;
  let bannerText = state.bannerText;
  let lastEvent: GameFeedbackEvent | null = null;
  let doorsOpen = state.doorsOpen;

  const trafficLightRed = Math.floor(autoTrafficTimerSeconds / 12) % 2 === 1;
  const speedFactor = battery < 20 ? 0.72 : 1;
  const baseMaxSpeed = (isFlying ? 15.5 : state.vehicleMode === 'metro' ? 12.5 : 10.5) * speedFactor;

  if (manualActive) {
    doorsOpen = false;
    const moveDirX = joystick.x;
    const moveDirZ = -joystick.y; // up on stick -> -Z in 3D world
    const desiredHeading = Math.atan2(moveDirX, moveDirZ);
    heading = lerpAngle(heading, desiredHeading, Math.min(1, dt * 8));
    const targetSpeed = baseMaxSpeed * joyMag;
    speed = speed + (targetSpeed - speed) * Math.min(1, dt * 6);
    x += Math.sin(heading) * speed * dt;
    z += Math.cos(heading) * speed * dt;
  } else if (isAutoCruise && !doorsOpen) {
    // Check crosswalk stop on ground
    const nearCrosswalk = !isFlying && distance2D(x, z, ZONES.crosswalk.x, ZONES.crosswalk.z) < 3.6;
    const nearRaisedBridge = !isFlying && !state.bridgeDown && distance2D(x, z, ZONES.bridge.x, ZONES.bridge.z) < 3.8;

    if (nearCrosswalk && trafficLightRed) {
      speed = 0;
      bannerText = '🦆 红灯停，小鸭子先过马路！Thank you!';
    } else if (nearRaisedBridge) {
      speed = 0;
      bannerText = '🌉 吊桥还没放下！点 🌉 放桥或点 🚀 飞过去！';
    } else {
      const rate = (isFlying ? 0.085 : 0.065) * speedFactor;
      loopProgress = (loopProgress + rate * dt) % 1;
      const sample = sampleLoopPoint(loopProgress, state.useShortcutBranch);
      x += (sample.x - x) * Math.min(1, dt * 5);
      z += (sample.z - z) * Math.min(1, dt * 5);
      heading = lerpAngle(heading, sample.heading, Math.min(1, dt * 6));
      speed = baseMaxSpeed * 0.75;
    }
  } else {
    speed = speed * Math.max(0, 1 - dt * 7);
    if (speed < 0.05) speed = 0;
    x += Math.sin(heading) * speed * dt;
    z += Math.cos(heading) * speed * dt;
  }

  // Soft boundary clamp (never gets stuck)
  const distFromCenter = Math.hypot(x, z);
  if (distFromCenter > WORLD_BOUNDARY) {
    const scale = WORLD_BOUNDARY / distFromCenter;
    x *= scale;
    z *= scale;
  }

  // Ground obstacle check for raised drawbridge (blocks crossing unless flying)
  if (!isFlying && !state.bridgeDown && distance2D(x, z, ZONES.bridge.x, ZONES.bridge.z) < 2.6 && manualActive) {
    const awayAngle = Math.atan2(x - ZONES.bridge.x, z - ZONES.bridge.z);
    x = ZONES.bridge.x + Math.sin(awayAngle) * 2.7;
    z = ZONES.bridge.z + Math.cos(awayAngle) * 2.7;
    bannerText = '🌉 吊桥升起来啦！点 🌉 放下或点 🚀 飞过去！';
  }

  // Rainbow ramp auto-launch!
  if (!isFlying && speed > 3.5 && distance2D(x, z, ZONES.ramp.x, ZONES.ramp.z) <= ZONES.ramp.radius) {
    isFlying = true;
    targetAltitude = 7.8;
    starsEarned += 1;
    bannerText = '🌈 冲上彩虹跳台起飞啦！Fly High!';
    lastEvent = { type: 'ramp' };
  }

  const altitude = state.altitude + (targetAltitude - state.altitude) * Math.min(1, dt * 5);

  // Battery gentle drain (clamped at 10% so kid is never stuck)
  if (speed > 0.5) {
    battery = Math.max(10, battery - dt * 0.85);
  }

  // Mud puddle
  if (altitude < 1.5 && dirtLevel < 1 && distance2D(x, z, ZONES.mud.x, ZONES.mud.z) <= ZONES.mud.radius) {
    dirtLevel = 1;
    bannerText = '💩 踩到泥坑啦！开去 🫧 泡泡洗车房洗一洗！';
    lastEvent = { type: 'mud' };
  }

  // Auto-wash when driving into Car Wash while dirty
  let washEffectTimer = Math.max(0, state.washEffectTimer - dt);
  if (altitude < 1.5 && dirtLevel > 0 && distance2D(x, z, ZONES.carwash.x, ZONES.carwash.z) <= ZONES.carwash.radius) {
    dirtLevel = 0;
    washEffectTimer = 2.4;
    starsEarned += 1;
    bannerText = '🫧 泡泡冲冲冲，车身亮晶晶！Clean!';
    lastEvent = { type: 'washed' };
  }

  // Auto-charge when visiting Charger while below 90%
  if (altitude < 1.5 && battery < 90 && distance2D(x, z, ZONES.charger.x, ZONES.charger.z) <= ZONES.charger.radius) {
    battery = 100;
    starsEarned += 1;
    bannerText = '⚡ 闪电充电完成，满电出发！Full Power!';
    lastEvent = { type: 'charged' };
  }

  // Sky Rings collection while flying!
  if (isFlying && altitude > 3.2) {
    for (const ring of SKY_RINGS) {
      if (!collectedRings.includes(ring.id) && distance2D(x, z, ring.x, ring.z) <= 3.8 && Math.abs(altitude - ring.y) <= 4.2) {
        const nextCollected = [...collectedRings, ring.id];
        collectedRings = nextCollected.length >= SKY_RINGS.length ? [] : nextCollected;
        starsEarned += 1;
        bannerText = `🌈 穿过${ring.colorZh}圆环 ${ring.id}！${ring.colorEn}, ${ring.numberEn}!`;
        lastEvent = { type: 'ring', ring };
        break;
      }
    }
  }

  const station = altitude < 1.5 ? findNearestStationByPos(x, z) : null;
  const sprayEffectTimer = Math.max(0, state.sprayEffectTimer - dt);

  return {
    ...state,
    x,
    z,
    heading,
    speed,
    altitude,
    targetAltitude,
    isFlying,
    isAutoCruise,
    loopProgress,
    doorsOpen,
    dirtLevel,
    battery,
    trafficLightRed,
    currentStationId: station ? station.id : null,
    collectedRings,
    starsEarned,
    washEffectTimer,
    sprayEffectTimer,
    bannerText,
    lastEvent,
  };
}

export function toggleFlyMode(state: TransitState): TransitState {
  if (!state.isFlying) {
    return {
      ...state,
      isFlying: true,
      doorsOpen: false,
      targetAltitude: 7.8,
      bannerText: '🚀 展开机翼飞上天空啦！Fly in the Sky!',
      lastEvent: { type: 'ramp' },
    };
  }
  return {
    ...state,
    isFlying: false,
    targetAltitude: 0,
    bannerText: '🛬 稳稳降落回地面！Safe Landing!',
    lastEvent: null,
  };
}

export function nudgeAltitude(state: TransitState, delta: number): TransitState {
  if (!state.isFlying) return state;
  const nextAlt = Math.max(4.5, Math.min(12.5, state.targetAltitude + delta));
  return {
    ...state,
    targetAltitude: nextAlt,
  };
}

export function triggerContextAction(state: TransitState): TransitState {
  const action = getContextAction(state);
  if (action.kind === 'water') {
    return {
      ...state,
      fireActive: false,
      sprayEffectTimer: 2.2,
      starsEarned: state.starsEarned + 2,
      bannerText: '💦 大火扑灭啦，小动物得救了！Hero!',
      lastEvent: { type: 'extinguished' },
    };
  }
  if (action.kind === 'bridge') {
    return {
      ...state,
      bridgeDown: true,
      starsEarned: state.starsEarned + 1,
      bannerText: '🌉 吊桥放下啦，可以顺利过河！',
      lastEvent: null,
    };
  }
  if (action.kind === 'wash') {
    return {
      ...state,
      dirtLevel: 0,
      washEffectTimer: 2.4,
      starsEarned: state.starsEarned + 1,
      bannerText: '🫧 泡泡洗得亮晶晶！Clean!',
      lastEvent: { type: 'washed' },
    };
  }
  if (action.kind === 'charge') {
    return {
      ...state,
      battery: 100,
      starsEarned: state.starsEarned + 1,
      bannerText: '⚡ 充电完成，满电出发！',
      lastEvent: { type: 'charged' },
    };
  }
  if (action.kind === 'door') {
    const station = findNearestStationByPos(state.x, state.z);
    const nextOpen = !state.doorsOpen;
    if (nextOpen && station) {
      const nextPassengers =
        state.passengers.length >= MAX_PASSENGERS ? [station.animalEmoji] : [...state.passengers, station.animalEmoji];
      return {
        ...state,
        doorsOpen: true,
        isAutoCruise: false,
        passengers: nextPassengers,
        starsEarned: state.starsEarned + 1,
        bannerText: `${station.animalEmoji} 上车啦！现在共 ${nextPassengers.length} 位小乘客`,
        lastEvent: { type: 'boarded', count: nextPassengers.length, station },
      };
    }
    return {
      ...state,
      doorsOpen: nextOpen,
      bannerText: nextOpen ? '🚪 车门打开啦' : '🚪 车门关好啦，可以出发！',
      lastEvent: null,
    };
  }
  return state;
}
