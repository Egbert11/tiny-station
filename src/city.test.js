import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { LOCAL_ROUTES } from './localRoutes.js';
import { ROUTE_396 } from './routes396.js';
import city from './city327.json';
import services from './services.json';

describe('Shared Huangpu network', () => {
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
