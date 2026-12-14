import {
  PAINT_COLORS,
  POND_POS,
  RAMPS,
  SKY_RINGS,
  WORLD_RADIUS,
  distance2D,
  type SkyRingInfo,
} from './stations.ts';

export type VehicleMode = 'bus' | 'metro' | 'hotdog' | 'rocket';

export interface JoystickInput {
  x: number;
  y: number;
}

export type StuntEvent =
  | { type: 'rampLaunch' }
  | { type: 'skyRing'; ring: SkyRingInfo }
  | { type: 'splash' }
  | { type: 'landed' }
  | { type: 'turbo' };

export interface StuntState {
  x: number;
  z: number;
  vx: number;
  vz: number;
  heading: number;
  speed: number;
  turnBank: number; // body roll when turning
  pitchTilt: number; // nose up/down when boosting/braking
  altitude: number;
  vy: number;
  isFlying: boolean;
  targetCruiseAlt: number;
  turboTimer: number;
  vehicleMode: VehicleMode;
  bodyColor: string;
  collectedRings: number[];
  stars: number;
  resetCounter: number;
  celebrateBurstCounter: number;
  inPondCooldown: number;
  rampCooldown: number;
  lastEvent: StuntEvent | null;
}

function normalizeAngle(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function createInitialStuntState(): StuntState {
  return {
    x: -14,
    z: -26,
    vx: 0,
    vz: 0,
    heading: Math.PI / 2,
    speed: 0,
    turnBank: 0,
    pitchTilt: 0,
    altitude: 0,
    vy: 0,
    isFlying: false,
    targetCruiseAlt: 9.5,
    turboTimer: 0,
    vehicleMode: 'bus',
    bodyColor: PAINT_COLORS[0].hex,
    collectedRings: [],
    stars: 0,
    resetCounter: 0,
    celebrateBurstCounter: 0,
    inPondCooldown: 0,
    rampCooldown: 0,
    lastEvent: null,
  };
}

export function stepStunt(state: StuntState, dtSeconds: number, joystick: JoystickInput): StuntState {
  const dt = Math.min(0.05, Math.max(0, dtSeconds));
  const joyMag = Math.min(1, Math.hypot(joystick.x, joystick.y));
  const hasInput = joyMag > 0.1;

  let x = state.x;
  let z = state.z;
  let vx = state.vx;
  let vz = state.vz;
  let heading = state.heading;
  let altitude = state.altitude;
  let vy = state.vy;
  let isFlying = state.isFlying;
  let turboTimer = Math.max(0, state.turboTimer - dt);
  let stars = state.stars;
  let collectedRings = state.collectedRings;
  let inPondCooldown = Math.max(0, state.inPondCooldown - dt);
  let rampCooldown = Math.max(0, state.rampCooldown - dt);
  let lastEvent: StuntEvent | null = null;

  const isTurbo = turboTimer > 0;
  const maxSpeed = (isFlying ? 24 : 18) * (isTurbo ? 1.55 : 1);

  let turnDelta = 0;
  if (hasInput || isTurbo) {
    const dirX = hasInput ? joystick.x : Math.sin(heading);
    const dirZ = hasInput ? -joystick.y : Math.cos(heading);
    const desiredHeading = Math.atan2(dirX, dirZ);
    turnDelta = normalizeAngle(desiredHeading - heading);
    heading = heading + turnDelta * Math.min(1, dt * 8.5);

    const targetVx = Math.sin(heading) * maxSpeed * (isTurbo ? 1 : joyMag);
    const targetVz = Math.cos(heading) * maxSpeed * (isTurbo ? 1 : joyMag);
    const accelRate = isFlying ? 5.0 : 7.0;
    vx += (targetVx - vx) * Math.min(1, dt * accelRate);
    vz += (targetVz - vz) * Math.min(1, dt * accelRate);
  } else {
    const drag = isFlying ? 2.0 : 4.2;
    vx *= Math.max(0, 1 - dt * drag);
    vz *= Math.max(0, 1 - dt * drag);
  }

  x += vx * dt;
  z += vz * dt;
  const speed = Math.hypot(vx, vz);

  // Soft circular toy-park bounce boundary
  const distFromCenter = Math.hypot(x, z);
  if (distFromCenter > WORLD_RADIUS) {
    const nx = x / distFromCenter;
    const nz = z / distFromCenter;
    x = nx * WORLD_RADIUS;
    z = nz * WORLD_RADIUS;
    const dot = vx * nx + vz * nz;
    if (dot > 0) {
      vx -= 1.5 * dot * nx;
      vz -= 1.5 * dot * nz;
    }
  }

  // Ramp launch check!
  if (!isFlying && rampCooldown <= 0 && speed > 5.5) {
    for (const ramp of RAMPS) {
      if (distance2D(x, z, ramp.x, ramp.z) <= 3.6) {
        isFlying = true;
        vy = 11.5;
        turboTimer = Math.max(turboTimer, 1.3);
        rampCooldown = 1.6;
        stars += 1;
        lastEvent = { type: 'rampLaunch' };
        break;
      }
    }
  }

  // Vertical spring / flight physics
  if (isFlying) {
    const altError = state.targetCruiseAlt - altitude;
    vy += (altError * 5.2 - vy * 2.8) * dt;
    altitude = Math.max(0.5, altitude + vy * dt);
  } else if (altitude > 0) {
    vy -= 26 * dt;
    altitude += vy * dt;
    if (altitude <= 0) {
      altitude = 0;
      vy = 0;
      lastEvent = { type: 'landed' };
    }
  }

  // Duck Pond splash!
  if (altitude < 1.5 && speed > 2.5 && inPondCooldown <= 0 && distance2D(x, z, POND_POS.x, POND_POS.z) <= POND_POS.radius) {
    inPondCooldown = 1.4;
    stars += 1;
    lastEvent = { type: 'splash' };
  }

  // Sky Rings collection!
  if (isFlying && altitude > 3.5) {
    for (const ring of SKY_RINGS) {
      if (!collectedRings.includes(ring.id) && distance2D(x, z, ring.x, ring.z) <= 4.6 && Math.abs(altitude - ring.y) <= 5.0) {
        const nextCollected = [...collectedRings, ring.id];
        collectedRings = nextCollected.length >= SKY_RINGS.length ? [] : nextCollected;
        stars += 1;
        lastEvent = { type: 'skyRing', ring };
        break;
      }
    }
  }

  const targetBank = Math.max(-0.42, Math.min(0.42, -turnDelta * 0.45));
  const turnBank = state.turnBank + (targetBank - state.turnBank) * Math.min(1, dt * 10);
  const targetPitch = isFlying ? -vy * 0.035 : isTurbo ? -0.14 : 0;
  const pitchTilt = state.pitchTilt + (targetPitch - state.pitchTilt) * Math.min(1, dt * 8);

  return {
    ...state,
    x,
    z,
    vx,
    vz,
    heading,
    speed,
    turnBank,
    pitchTilt,
    altitude,
    vy,
    isFlying,
    turboTimer,
    collectedRings,
    stars,
    inPondCooldown,
    rampCooldown,
    lastEvent,
  };
}

export function toggleFly(state: StuntState): StuntState {
  if (!state.isFlying) {
    return {
      ...state,
      isFlying: true,
      vy: 9.0,
      targetCruiseAlt: 9.5,
      lastEvent: { type: 'rampLaunch' },
    };
  }
  return {
    ...state,
    isFlying: false,
    vy: -4.0,
    lastEvent: null,
  };
}

export function triggerTurbo(state: StuntState): StuntState {
  return {
    ...state,
    turboTimer: 1.8,
    lastEvent: { type: 'turbo' },
  };
}

export function nudgeFlightHeight(state: StuntState, delta: number): StuntState {
  if (!state.isFlying) return state;
  return {
    ...state,
    targetCruiseAlt: Math.max(5.5, Math.min(15.5, state.targetCruiseAlt + delta)),
  };
}

export function triggerResetProps(state: StuntState): StuntState {
  return {
    ...state,
    resetCounter: state.resetCounter + 1,
  };
}
