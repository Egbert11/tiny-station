export interface StationInfo {
  id: 'zoo' | 'hospital' | 'fire' | 'park';
  nameZh: string;
  nameEn: string;
  emoji: string;
  animalEmoji: string;
  color: string;
  x: number;
  z: number;
  progress: number;
}

export interface ZonePoint {
  id: 'mud' | 'carwash' | 'charger' | 'burningHouse' | 'bridge' | 'ramp' | 'crosswalk' | 'switch';
  nameZh: string;
  nameEn: string;
  emoji: string;
  x: number;
  z: number;
  radius: number;
}

export interface SkyRingInfo {
  id: number;
  numberZh: string;
  numberEn: string;
  colorZh: string;
  colorEn: string;
  colorHex: string;
  x: number;
  y: number;
  z: number;
}

export interface DestructibleProp {
  id: string;
  kind: 'box' | 'cone' | 'leaves';
  x: number;
  z: number;
}

export const STATIONS: readonly StationInfo[] = [
  {
    id: 'zoo',
    nameZh: '动物园',
    nameEn: 'Zoo',
    emoji: '🦁',
    animalEmoji: '🐼',
    color: '#f59e0b',
    x: 0,
    z: -24,
    progress: 0.0,
  },
  {
    id: 'hospital',
    nameZh: '医院',
    nameEn: 'Hospital',
    emoji: '🏥',
    animalEmoji: '🐰',
    color: '#3b82f6',
    x: 24,
    z: 0,
    progress: 0.25,
  },
  {
    id: 'fire',
    nameZh: '消防局',
    nameEn: 'Fire Station',
    emoji: '🚒',
    animalEmoji: '🐻',
    color: '#ef4444',
    x: 0,
    z: 24,
    progress: 0.5,
  },
  {
    id: 'park',
    nameZh: '公园',
    nameEn: 'Park',
    emoji: '🌳',
    animalEmoji: '🦊',
    color: '#10b981',
    x: -24,
    z: 0,
    progress: 0.75,
  },
] as const;

export const ZONES: Record<ZonePoint['id'], ZonePoint> = {
  mud: { id: 'mud', nameZh: '泥巴坑', nameEn: 'Mud Puddle', emoji: '💩', x: 17, z: -17, radius: 3.4 },
  carwash: { id: 'carwash', nameZh: '泡泡洗车房', nameEn: 'Car Wash', emoji: '🫧', x: 17, z: 17, radius: 4.0 },
  charger: { id: 'charger', nameZh: '闪电充电站', nameEn: 'Charger', emoji: '⚡', x: -17, z: -17, radius: 3.8 },
  burningHouse: { id: 'burningHouse', nameZh: '着火小屋', nameEn: 'Rescue House', emoji: '🔥', x: -15, z: 16, radius: 4.5 },
  bridge: { id: 'bridge', nameZh: '跨河吊桥', nameEn: 'Drawbridge', emoji: '🌉', x: 18, z: 8, radius: 4.2 },
  ramp: { id: 'ramp', nameZh: '彩虹跳台', nameEn: 'Rainbow Ramp', emoji: '🌈', x: -10, z: -22, radius: 3.2 },
  crosswalk: { id: 'crosswalk', nameZh: '斑马线', nameEn: 'Crosswalk', emoji: '🦆', x: 9, z: 22, radius: 3.6 },
  switch: { id: 'switch', nameZh: '轨道道岔', nameEn: 'Track Switch', emoji: '🔀', x: -8, z: 4, radius: 3.5 },
};

export const SKY_RINGS: readonly SkyRingInfo[] = [
  { id: 1, numberZh: '一', numberEn: 'One', colorZh: '红色', colorEn: 'Red', colorHex: '#ef4444', x: 10, y: 7.5, z: -18 },
  { id: 2, numberZh: '二', numberEn: 'Two', colorZh: '黄色', colorEn: 'Yellow', colorHex: '#facc15', x: 20, y: 8.5, z: 0 },
  { id: 3, numberZh: '三', numberEn: 'Three', colorZh: '蓝色', colorEn: 'Blue', colorHex: '#38bdf8', x: 6, y: 7.8, z: 19 },
  { id: 4, numberZh: '四', numberEn: 'Four', colorZh: '绿色', colorEn: 'Green', colorHex: '#22c55e', x: -18, y: 8.5, z: 8 },
  { id: 5, numberZh: '五', numberEn: 'Five', colorZh: '紫色', colorEn: 'Purple', colorHex: '#a855f7', x: -15, y: 7.5, z: -14 },
];

export const DESTRUCTIBLE_PROPS: readonly DestructibleProp[] = [
  { id: 'box-1', kind: 'box', x: 11, z: -20 },
  { id: 'box-2', kind: 'box', x: 12.2, z: -19.2 },
  { id: 'cone-1', kind: 'cone', x: 22, z: -9 },
  { id: 'cone-2', kind: 'cone', x: 22, z: -6 },
  { id: 'leaves-1', kind: 'leaves', x: -21, z: 9 },
  { id: 'leaves-2', kind: 'leaves', x: -19, z: 12 },
  { id: 'box-3', kind: 'box', x: -7, z: 22 },
  { id: 'cone-3', kind: 'cone', x: 6, z: -10 },
];

export const PAINT_COLORS = [
  { id: 'amber', nameZh: '阳光黄', nameEn: 'Yellow', hex: '#f59e0b' },
  { id: 'sky', nameZh: '天空蓝', nameEn: 'Blue', hex: '#0ea5e9' },
  { id: 'rose', nameZh: '草莓粉', nameEn: 'Pink', hex: '#f43f5e' },
  { id: 'emerald', nameZh: '森林绿', nameEn: 'Green', hex: '#10b981' },
  { id: 'violet', nameZh: '葡萄紫', nameEn: 'Purple', hex: '#8b5cf6' },
] as const;

export const MAX_PASSENGERS = 5;
export const WORLD_BOUNDARY = 34;

export function distance2D(ax: number, az: number, bx: number, bz: number): number {
  return Math.hypot(ax - bx, az - bz);
}

export function findNearestStationByPos(x: number, z: number, threshold = 4.6): StationInfo | null {
  let closest: StationInfo | null = null;
  let minDist = threshold;
  for (const s of STATIONS) {
    const d = distance2D(x, z, s.x, s.z);
    if (d <= minDist) {
      minDist = d;
      closest = s;
    }
  }
  return closest;
}

export function sampleLoopPoint(progress: number, useShortcutBranch = false): { x: number; z: number; heading: number } {
  const t = ((progress % 1) + 1) % 1;
  const theta = t * Math.PI * 2;
  const rx = useShortcutBranch ? 18 : 24;
  const rz = useShortcutBranch ? 18 : 24;
  const x = Math.sin(theta) * rx;
  const z = -Math.cos(theta) * rz;
  const dx = Math.cos(theta) * rx;
  const dz = Math.sin(theta) * rz;
  const heading = Math.atan2(dx, dz);
  return { x, z, heading };
}
