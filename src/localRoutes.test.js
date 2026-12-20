import { describe, expect, it } from 'vitest';
import { LOCAL_ROUTES, createLocalGeo } from './localRoutes.js';

describe('Changlingju local routes', () => {
  it.each([['333', 25, 28], ['327A', 31, 31], ['446', 25, 26]])('supplies complete %s directions', (no, out, back) => {
    const route = LOCAL_ROUTES.find(r => r.routeNo === no);
    expect(route.directions[1].stations).toHaveLength(out);
    expect(route.directions[2].stations).toHaveLength(back);
    const geo = createLocalGeo(route, [113.5180729, 23.1818795]);
    for (const dir of [1, 2]) {
      const names = route.directions[dir].stations, data = geo.routes[dir];
      expect(data.schematic).toBe(true);
      expect(data.source).toMatch(/^https:\/\//);
      expect(data.stations).toHaveLength(names.length);
      expect(data.edges).toHaveLength(names.length - 1);
      names.forEach((name, i) => {
        expect(route.stationEN[name], name).toMatch(/[A-Za-z]/);
        expect(data.stations[i].p.every(Number.isFinite)).toBe(true);
        if (i) expect((data.coordinates[i][1] - data.coordinates[i - 1][1]) * (dir === 1 ? -1 : 1)).toBeGreaterThan(0);
      });
    }
  });
  it('keeps repeated Huasha stops and direction-specific stops distinct', () => {
    const r = LOCAL_ROUTES.find(r => r.routeNo === '333');
    expect(r.directions[1].stations).not.toContain('黄埔军校小学');
    expect(r.directions[2].stations).toContain('黄埔军校小学');
    const data = createLocalGeo(r, [113.5, 23.2]).routes[2];
    const indices = r.directions[2].stations.flatMap((n, i) => n === '华沙村' ? [i] : []);
    expect(indices).toHaveLength(2);
    expect(data.coordinates[indices[0]]).not.toEqual(data.coordinates[indices[1]]);
  });
});
