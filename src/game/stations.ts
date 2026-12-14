export type StopId = 'zoo' | 'hospital' | 'park' | 'icecream';

export interface BusStopInfo {
  id: StopId;
  nameZh: string;
  nameEn: string;
  emoji: string;
  animalEmoji: string;
  color: string;
  progress: number;
}

export interface RoadEventSpot {
  id: 'gas' | 'bridge' | 'mud' | 'wash' | 'crosswalk';
  nameZh: string;
  nameEn: string;
  emoji: string;
  progress: number;
  range: number;
}

export interface Passenger {
  id: string;
  animalEmoji: string;
  targetStopId: StopId;
}

export const BUS_STOPS: readonly BusStopInfo[] = [
  {
    id: 'zoo',
    nameZh: '动物园',
    nameEn: 'Zoo',
    emoji: '🦁',
    animalEmoji: '🐼',
    color: '#f59e0b',
    progress: 0.04,
  },
  {
    id: 'hospital',
    nameZh: '医院',
    nameEn: 'Hospital',
    emoji: '🏥',
    animalEmoji: '🐰',
    color: '#3b82f6',
    progress: 0.28,
  },
  {
    id: 'park',
    nameZh: '游乐公园',
    nameEn: 'Park',
    emoji: '🌳',
    animalEmoji: '🦊',
    color: '#10b981',
    progress: 0.54,
  },
  {
    id: 'icecream',
    nameZh: '冰淇淋店',
    nameEn: 'Ice Cream',
    emoji: '🍦',
    animalEmoji: '🐻',
    color: '#ec4899',
    progress: 0.80,
  },
] as const;

export const ROAD_SPOTS: Record<RoadEventSpot['id'], RoadEventSpot> = {
  gas: { id: 'gas', nameZh: '加油站', nameEn: 'Gas Station', emoji: '⛽', progress: 0.16, range: 0.025 },
  bridge: { id: 'bridge', nameZh: '跨河吊桥', nameEn: 'Drawbridge', emoji: '🌉', progress: 0.41, range: 0.025 },
  mud: { id: 'mud', nameZh: '泥坑', nameEn: 'Mud Puddle', emoji: '💩', progress: 0.64, range: 0.016 },
  wash: { id: 'wash', nameZh: '泡泡洗车房', nameEn: 'Car Wash', emoji: '🫧', progress: 0.70, range: 0.026 },
  crosswalk: { id: 'crosswalk', nameZh: '斑马线', nameEn: 'Crosswalk', emoji: '🦆', progress: 0.91, range: 0.022 },
};

export const MAX_PASSENGERS = 4;

export function circularProgressDiff(a: number, b: number): number {
  const diff = Math.abs(a - b) % 1;
  return diff > 0.5 ? 1 - diff : diff;
}

export function sampleScenicRoad(progress: number): {
  x: number;
  z: number;
  heading: number;
  tangentX: number;
  tangentZ: number;
  normalX: number;
  normalZ: number;
} {
  const t = ((progress % 1) + 1) % 1;
  const theta = t * Math.PI * 2;
  const r = 48 + 6 * Math.sin(theta * 3);
  const dr = 18 * Math.cos(theta * 3);

  const x = Math.sin(theta) * r;
  const z = -Math.cos(theta) * r;

  const dx = Math.cos(theta) * r + Math.sin(theta) * dr;
  const dz = Math.sin(theta) * r - Math.cos(theta) * dr;
  const len = Math.hypot(dx, dz) || 1;
  const tangentX = dx / len;
  const tangentZ = dz / len;
  const normalX = -tangentZ;
  const normalZ = tangentX;
  const heading = Math.atan2(tangentX, tangentZ);

  return { x, z, heading, tangentX, tangentZ, normalX, normalZ };
}

export function findNearbyBusStop(progress: number, threshold = 0.028): BusStopInfo | null {
  for (const stop of BUS_STOPS) {
    if (circularProgressDiff(progress, stop.progress) <= threshold) {
      return stop;
    }
  }
  return null;
}

export function pickNextTargetStop(currentId: StopId, seedIndex: number): StopId {
  const others = BUS_STOPS.filter((s) => s.id !== currentId);
  return others[seedIndex % others.length].id;
}
