import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { LOCAL_ROUTES } from './localRoutes.js';
import { ROUTE_396 } from './routes396.js';
import city from './cityData.js';
import services from './services.json';

describe('Shared Huangpu network', () => {
  it('runs 329 via the northbound Yufengwei stop once and returns to Yuzhu', () => {
    const route=LOCAL_ROUTES.find(r=>r.routeNo==='329');
    expect(route.loop).toBe(true);
    expect(Object.keys(route.directions)).toEqual(['1']);
    const out='地铁鱼珠站总站 茅岗路南 坑田 坑头 东苑小区 港湾市场（广医五院） 港湾路口 大沙西 大沙东 丰乐路 怡港花园'.split(' ');
    const names=route.directions[1].stations;
    expect(names).toEqual([...out,'地铁裕丰围站',...out.reverse()]);
    const manifest=JSON.parse(readFileSync('public/voice/manifest.json','utf8'));
    for(const name of ['329',...names]){
      if(name!=='329')expect(route.stationEN[name]).toMatch(/[A-Za-z]/);
      expect(readFileSync('public'+manifest[name]).length).toBeGreaterThan(44);
    }
    const {coordinates,stations}=services['329'][1];
    expect(coordinates[0]).toEqual(coordinates.at(-1));
    const turn=stations[11];
    expect(turn.p[0]).toBeCloseTo(113.45052,4);
    expect(coordinates[turn.vertex-1][1]).toBeLessThan(turn.p[1]);
    expect(coordinates[turn.vertex+1][1]).toBeGreaterThan(turn.p[1]);
    expect(coordinates.filter(p=>String(p)===String(turn.p))).toHaveLength(1);
  });
  it('keeps the published order and every repeated stop on the regional road graph', () => {
    for (const route of [ROUTE_396, ...LOCAL_ROUTES]) {
      const service=services[route.routeNo];
      expect(Object.keys(service)).toEqual(Object.keys(route.directions));
      for (const [dir,data] of Object.entries(service)) {
        expect(data.edges).toHaveLength(data.coordinates.length-1);
        expect(data.stations).toHaveLength(route.directions[dir].stations.length);
        expect(data.edges.every(e=>Number.isInteger(e[1]))).toBe(true);
        data.stations.forEach((stop,i)=>{
          expect(stop.p).toEqual(data.coordinates[stop.vertex]);
          if(i) expect(stop.vertex).toBeGreaterThan(data.stations[i-1].vertex);
        });
      }
    }
  });
  it('uses the same mapped vertices on the 396 and night 60 common section', () => {
    const points=new Set(services['396'][1].coordinates.map(String));
    expect(services['夜60'][1].coordinates.filter(p=>points.has(String(p))).length).toBeGreaterThan(300);
  });
  it('loads each district from a unique file with valid rings and elevations', () => {
    const names=new Set();
    for(const [name,left,top,right,bottom] of city.tiles){
      expect(names.has(name)).toBe(false);
      names.add(name);
      expect(left<right && top<bottom).toBe(true);
      const tile=JSON.parse(readFileSync('public/districts/'+name,'utf8'));
      for(const [h,,points] of [...tile.buildings,...tile.inferred]) {
        expect(h>0 && points.length>=6 && points.length%2===0).toBe(true);
      }
      for(const [,ring] of tile.surfaces) expect(ring.length>=6 && ring.length%2===0).toBe(true);
    }
  });
});
