export interface BusPoseState {
  x: number;
  z: number;
  rx: number;
  rz: number;
  h: number;
  v: number;
  s: number;
  off: number;
  idx: number;
}

export interface RoadSample {
  x: number;
  z: number;
  h: number;
  tx?: number;
  tz?: number;
}

export interface RoadProjection {
  s: number;
  off: number;
  idx: number;
  distance: number;
}

export interface RouteGeometryCallbacks {
  routeLen: number;
  rearAxleZ: number;
  posAt: (s: number, off?: number) => RoadSample;
  project: (x: number, z: number, hint: number) => RoadProjection;
}

export interface SoftCorridorOptions {
  leftSoftOff?: number;
  leftMaxOff?: number;
  rightSoftOff?: number;
  rightMaxOff?: number;
  maxHeadingDev?: number;
  wrapEndMargin?: number;
  wrapStartS?: number;
}

export interface SoftCorridorResult {
  wrapped: boolean;
}

export interface TrafficVehicleLike {
  s: number;
  off: number;
  v: number;
  v0: number;
  dir: number;
  len: number;
  wid: number;
  x?: number;
  z?: number;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const angleDiff = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

/**
 * Keeps the bus moving freely without rigid curb/wall rollbacks or dead-end stops:
 * - Never reverts position to oldPose and never reduces bus speed `v`.
 * - Applies a smooth soft corridor near the outer visible street edges so the bus
 *   glides along bends and boundaries instead of getting wedged or driving out of the world.
 * - Seamlessly wraps at the end of the route so continuous forward driving never hits a dead end.
 */
export function applySoftCorridor(
  bus: BusPoseState,
  route: RouteGeometryCallbacks,
  options: SoftCorridorOptions = {},
): SoftCorridorResult {
  const leftSoftOff = options.leftSoftOff ?? 7.5;
  const leftMaxOff = options.leftMaxOff ?? 10.5;
  const rightSoftOff = options.rightSoftOff ?? 9.2;
  const rightMaxOff = options.rightMaxOff ?? 11.4;
  const maxHeadingDev = options.maxHeadingDev ?? 0.95;
  const wrapEndMargin = options.wrapEndMargin ?? 22;
  const wrapStartS = options.wrapStartS ?? 24;
  const axleForwardOffset = -route.rearAxleZ;

  // Seamless continuous route loop instead of a hard dead-end invisible wall at route end.
  if (route.routeLen > wrapStartS + wrapEndMargin + 20 && bus.s >= route.routeLen - wrapEndMargin && bus.v > 0) {
    const wrappedOff = clamp(bus.off, -leftMaxOff, rightMaxOff);
    const startPose = route.posAt(wrapStartS, wrappedOff);
    bus.x = startPose.x;
    bus.z = startPose.z;
    bus.h = startPose.h;
    bus.rx = bus.x - Math.sin(bus.h) * axleForwardOffset;
    bus.rz = bus.z - Math.cos(bus.h) * axleForwardOffset;
    const pr = route.project(bus.x, bus.z, Math.floor(wrapStartS / 2));
    bus.s = pr.s;
    bus.off = pr.off;
    bus.idx = pr.idx;
    return { wrapped: true };
  }

  // Prevent reversing past world origin without blocking forward motion.
  if (bus.s < 8 && bus.v < 0) {
    bus.v = 0;
  }

  const road = route.posAt(bus.s, 0);
  let dh = angleDiff(bus.h, road.h);
  let minDh = -maxHeadingDev;
  let maxDh = maxHeadingDev;

  // Right outer corridor (off > 0; dh < 0 points further right).
  if (bus.off > rightSoftOff) {
    const t = clamp((bus.off - rightSoftOff) / Math.max(0.1, rightMaxOff - rightSoftOff), 0, 1);
    minDh = lerp(-maxHeadingDev, 0.05, t);
  }

  // Left outer corridor (off < 0; dh > 0 points further left).
  if (bus.off < -leftSoftOff) {
    const t = clamp((-bus.off - leftSoftOff) / Math.max(0.1, leftMaxOff - leftSoftOff), 0, 1);
    maxDh = lerp(maxHeadingDev, -0.05, t);
  }

  const clampedDh = clamp(dh, minDh, maxDh);
  const clampedOff = clamp(bus.off, -leftMaxOff, rightMaxOff);

  if (Math.abs(clampedDh - dh) > 1e-5 || Math.abs(clampedOff - bus.off) > 1e-5) {
    bus.h = road.h + clampedDh;
    if (Math.abs(clampedOff - bus.off) > 1e-5) {
      const snapped = route.posAt(bus.s, clampedOff);
      bus.x = snapped.x;
      bus.z = snapped.z;
      bus.off = clampedOff;
    }
    bus.rx = bus.x - Math.sin(bus.h) * axleForwardOffset;
    bus.rz = bus.z - Math.cos(bus.h) * axleForwardOffset;
  }

  return { wrapped: false };
}

/**
 * Ensures AI traffic vehicles yield/slide aside instead of blocking or slowing down the bus.
 * Never mutates `bus.v` or stops the bus; shifts overlapping or blocking AI vehicles laterally clear.
 */
export function evadeBusObstacle(
  bus: Pick<BusPoseState, 's' | 'off' | 'v' | 'x' | 'z' | 'h'>,
  car: TrafficVehicleLike,
  dt: number,
  busHalfLen = 5.25,
  busHalfWid = 1.25,
): boolean {
  const relS = car.s - bus.s;
  const minLatClear = busHalfWid + car.wid / 2 + 0.55;
  const minLonClear = busHalfLen + car.len / 2 + 0.4;

  // Proactive lateral lane-yield when the bus approaches a vehicle ahead in the same corridor.
  if (relS > -minLonClear && relS < 24 && Math.abs(car.off - bus.off) < minLatClear + 0.7) {
    const pushDir = car.off >= bus.off ? (bus.off > 8.5 ? -1 : 1) : bus.off < -8.5 ? 1 : -1;
    car.off = clamp(car.off + pushDir * 7.5 * dt, -11.5, 11.5);
  }

  // World-space or arc-space overlap check: push the AI vehicle clear immediately so the bus never stalls.
  let overlapped = false;
  if (typeof car.x === 'number' && typeof car.z === 'number') {
    const fx = Math.sin(bus.h);
    const fz = Math.cos(bus.h);
    const dx = car.x - bus.x;
    const dz = car.z - bus.z;
    const lon = dx * fx + dz * fz;
    const lat = -dx * fz + dz * fx;
    overlapped = Math.abs(lon) < minLonClear && Math.abs(lat) < minLatClear;
  } else {
    overlapped = Math.abs(relS) < minLonClear && Math.abs(car.off - bus.off) < minLatClear;
  }

  if (overlapped) {
    const side = car.off >= bus.off ? (bus.off > 8.0 ? -1 : 1) : bus.off < -8.0 ? 1 : -1;
    car.off = clamp(bus.off + side * (minLatClear + 0.35), -12.0, 12.0);
    if (car.dir > 0 && relS >= -1) {
      car.v = Math.max(car.v, Math.abs(bus.v) + 2, car.v0);
    }
    return true;
  }

  return false;
}
