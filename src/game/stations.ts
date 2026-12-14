export interface StationInfo {
  id: 'zoo' | 'hospital' | 'fire' | 'park';
  nameZh: string;
  nameEn: string;
  emoji: string;
  animalEmoji: string;
  color: string;
  progress: number;
}

export const STATIONS: readonly StationInfo[] = [
  {
    id: 'zoo',
    nameZh: '动物园',
    nameEn: 'Zoo',
    emoji: '🦁',
    animalEmoji: '🐼',
    color: '#f59e0b',
    progress: 0.05,
  },
  {
    id: 'hospital',
    nameZh: '医院',
    nameEn: 'Hospital',
    emoji: '🏥',
    animalEmoji: '🐰',
    color: '#3b82f6',
    progress: 0.30,
  },
  {
    id: 'fire',
    nameZh: '消防局',
    nameEn: 'Fire Station',
    emoji: '🚒',
    animalEmoji: '🐻',
    color: '#ef4444',
    progress: 0.55,
  },
  {
    id: 'park',
    nameZh: '公园',
    nameEn: 'Park',
    emoji: '🌳',
    animalEmoji: '🦊',
    color: '#10b981',
    progress: 0.80,
  },
] as const;

export const CROSSWALK_PROGRESS = 0.42;
export const TUNNEL_RANGE: readonly [number, number] = [0.66, 0.74];
export const MAX_PASSENGERS = 5;

export function circularDistance(a: number, b: number): number {
  const diff = Math.abs(a - b) % 1;
  return diff > 0.5 ? 1 - diff : diff;
}

export function findNearestStation(progress: number, threshold = 0.032): StationInfo | null {
  for (const station of STATIONS) {
    if (circularDistance(progress, station.progress) <= threshold) {
      return station;
    }
  }
  return null;
}

export function findNextStation(progress: number): StationInfo {
  for (const station of STATIONS) {
    if (station.progress > progress + 0.02) {
      return station;
    }
  }
  return STATIONS[0];
}
