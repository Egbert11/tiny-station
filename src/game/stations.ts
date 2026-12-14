export interface RampInfo {
  id: string;
  x: number;
  z: number;
  heading: number;
  color: string;
}

export interface SkyRingInfo {
  id: number;
  colorZh: string;
  colorEn: string;
  colorHex: string;
  x: number;
  y: number;
  z: number;
  heading: number;
}

export interface ToyPropSpec {
  id: string;
  kind: 'pin' | 'cube' | 'balloon';
  x: number;
  y: number;
  z: number;
  color: string;
}

export const WORLD_RADIUS = 68;
export const POND_POS = { x: -20, z: 18, radius: 6.5 } as const;

export const RAMPS: readonly RampInfo[] = [
  { id: 'ramp-north', x: 0, z: -26, heading: Math.PI / 2, color: '#f43f5e' },
  { id: 'ramp-east', x: 28, z: 6, heading: Math.PI, color: '#8b5cf6' },
  { id: 'ramp-west', x: -28, z: -8, heading: 0, color: '#0ea5e9' },
];

export const SKY_RINGS: readonly SkyRingInfo[] = [
  { id: 1, colorZh: '红色', colorEn: 'Red', colorHex: '#ef4444', x: 14, y: 9.5, z: -26, heading: Math.PI / 2 },
  { id: 2, colorZh: '黄色', colorEn: 'Yellow', colorHex: '#facc15', x: 26, y: 11, z: -18, heading: 0.7 },
  { id: 3, colorZh: '蓝色', colorEn: 'Blue', colorHex: '#38bdf8', x: 28, y: 9.5, z: 22, heading: Math.PI },
  { id: 4, colorZh: '绿色', colorEn: 'Green', colorHex: '#22c55e', x: -8, y: 10.5, z: 28, heading: -Math.PI / 2 },
  { id: 5, colorZh: '紫色', colorEn: 'Purple', colorHex: '#a855f7', x: -28, y: 9.5, z: 6, heading: 0 },
];

export function buildToyProps(): ToyPropSpec[] {
  const props: ToyPropSpec[] = [];
  const colors = ['#f43f5e', '#f59e0b', '#38bdf8', '#22c55e', '#a855f7'];

  // Bowling pin triangle on East straightaway
  let idx = 0;
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col <= row; col++) {
      props.push({
        id: `pin-${idx++}`,
        kind: 'pin',
        x: 28 + (col - row * 0.5) * 1.6,
        y: 0.9,
        z: -12 - row * 1.7,
        color: '#ffffff',
      });
    }
  }

  // Pastel Cube Tower near South Plaza
  for (let layer = 0; layer < 3; layer++) {
    for (let k = 0; k < 3 - layer; k++) {
      props.push({
        id: `cube-${layer}-${k}`,
        kind: 'cube',
        x: -2 + (k - (2 - layer) * 0.5) * 2.1,
        y: 1.0 + layer * 1.9,
        z: 26,
        color: colors[(layer + k) % colors.length],
      });
    }
  }

  // Second Cube Wall near North-West
  for (let k = 0; k < 4; k++) {
    props.push({
      id: `wall-${k}`,
      kind: 'cube',
      x: -16 + k * 2.1,
      y: 1.0,
      z: -24,
      color: colors[k % colors.length],
    });
  }

  // Giant Floating Toy Balloons along road
  const balloonSpot: [number, number][] = [
    [16, 16],
    [19, 14],
    [-14, 4],
    [-18, 0],
    [8, -8],
    [11, -11],
  ];
  balloonSpot.forEach(([bx, bz], i) => {
    props.push({
      id: `balloon-${i}`,
      kind: 'balloon',
      x: bx,
      y: 2.2,
      z: bz,
      color: colors[i % colors.length],
    });
  });

  return props;
}

export const PAINT_COLORS = [
  { id: 'amber', nameZh: '阳光黄', nameEn: 'Yellow', hex: '#f59e0b' },
  { id: 'sky', nameZh: '天空蓝', nameEn: 'Blue', hex: '#0ea5e9' },
  { id: 'rose', nameZh: '草莓粉', nameEn: 'Pink', hex: '#f43f5e' },
  { id: 'emerald', nameZh: '青草绿', nameEn: 'Green', hex: '#10b981' },
  { id: 'violet', nameZh: '葡萄紫', nameEn: 'Purple', hex: '#8b5cf6' },
] as const;

export function distance2D(ax: number, az: number, bx: number, bz: number): number {
  return Math.hypot(ax - bx, az - bz);
}
