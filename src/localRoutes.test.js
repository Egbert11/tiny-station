import { describe, expect, it } from 'vitest';
import { LOCAL_ROUTES, createLocalGeo } from './localRoutes.js';

describe('Changlingju local routes', () => {
  it('provides the updated 328 loop with separate repeated stops and no invented reverse service', () => {
    const route = LOCAL_ROUTES.find(r => r.routeNo === '328');
    expect(route.loop).toBe(true);
    expect(Object.keys(route.directions)).toEqual(['1']);
    const names = route.directions[1].stations;
    expect(names).toHaveLength(34);
    expect(names[0]).toBe('天鹅谷总站');
    expect(names.at(-1)).toBe(names[0]);
    expect(names[1]).toBe('天鹅中路（龙眼寨）');
    expect(names[2]).toBe('天鹅谷（鹅山经济社）');
    const geo = createLocalGeo(route, [113.5, 23.2]);
    expect(Object.keys(geo.routes)).toEqual(['1']);
    const data = geo.routes[1];
    expect(data.stations).toHaveLength(34);
    expect(data.edges).toHaveLength(33);
    expect(data.coordinates[0][0]).toBeCloseTo(data.coordinates.at(-1)[0], 8);
    expect(data.coordinates[0][1]).toBeCloseTo(data.coordinates.at(-1)[1], 8);
    const repeated = names.flatMap((n, i) => n === '长岭居小学（岭南林语）' ? [i] : []);
    expect(repeated).toHaveLength(2);
    expect(data.coordinates[repeated[0]]).not.toEqual(data.coordinates[repeated[1]]);
    names.forEach(n => expect(route.stationEN[n], n).toMatch(/[A-Za-z]/));
  });
  it.each([['333', 25, 28], ['327A', 31, 31], ['446', 25, 26], ['夜60', 31, 34]])('supplies complete %s directions', (no, out, back) => {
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
  it('preserves night 60 direction-specific stops', () => {
    const route = LOCAL_ROUTES.find(r => r.routeNo === '夜60');
    const a = route.directions[1].stations, b = route.directions[2].stations;
    expect(a[0]).toBe(b.at(-1));
    expect(a.at(-1)).toBe(b[0]);
    expect(a).toContain('摇田河路中');
    expect(b).not.toContain('摇田河路中');
    expect(b).toContain('天鹿小区');
    expect(a).not.toContain('天鹿小区');
    expect(b).toContain('布岭路（新业路口）');
    expect(a).not.toContain('布岭路（新业路口）');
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
