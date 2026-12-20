import { describe, expect, it } from 'vitest';
import { ROUTE_396, create396Geo } from './routes396.js';

describe('396 route configuration', () => {
  it('preserves direction-specific stops and terminal order', () => {
    const a = ROUTE_396.directions[1].stations, b = ROUTE_396.directions[2].stations;
    expect(a).toHaveLength(29);
    expect(b).toHaveLength(28);
    expect(a[0]).toBe(b.at(-1));
    expect(a.at(-1)).toBe(b[0]);
    expect(a).toContain('彩频路');
    expect(b).not.toContain('彩频路');
    expect(b).toContain('玉树新村口');
    expect(a).toContain('黄埔军校小学');
    expect(b).not.toContain('黄埔军校小学');
  });
  it('supplies ordered, distinct positions and English announcements for every stop', () => {
    const geo = create396Geo([113.5180729, 23.1818795]);
    for (const dir of [1, 2]) {
      const route = geo.routes[dir], names = ROUTE_396.directions[dir].stations;
      expect(route.schematic).toBe(true);
      expect(route.stations).toHaveLength(names.length);
      expect(route.edges).toHaveLength(names.length - 1);
      names.forEach((name, i) => {
        expect(ROUTE_396.stationEN[name]).toMatch(/[A-Za-z]/);
        expect(route.stations[i].p.every(Number.isFinite)).toBe(true);
        if (i) expect((route.coordinates[i][1] - route.coordinates[i - 1][1]) * (dir === 1 ? -1 : 1)).toBeGreaterThan(0);
      });
    }
  });
});
