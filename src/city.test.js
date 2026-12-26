import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { LOCAL_ROUTES } from './localRoutes.js';
import { ROUTE_396 } from './routes396.js';
import city, { guide, guideStreet } from './cityData.js';
import { roadsNear } from './city327.js';
import services from './services.json';

describe('Shared Huangpu network', () => {
  it('connects the 329 and 396 roads with continuous free-drive coverage', () => {
    const project=([lon,lat])=>{
      const ky=Math.PI*6378137/180;
      return {x:(lon-113.5180729)*ky*Math.cos(23.1818795*Math.PI/180),z:(23.1818795-lat)*ky};
    };
    const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
    expect(distance(guide[0],project(services[329][1].stations[1].p))).toBeLessThan(.1);
    expect(distance(guide.at(-1),project(services[396][2].coordinates[9]))).toBeLessThan(.1);
    expect(guideStreet(guide[0])).toBe('茅岗路');
    expect(guideStreet(guide.at(-1))).toBe('玉树北路');
    let length=0,worst=0;
    for(let i=1;i<guide.length;i++){
      const a=guide[i-1],b=guide[i],len=distance(a,b);
      length+=len;
      for(let m=0;m<len;m+=5){
        const x=a.x+(b.x-a.x)*m/len,z=a.z+(b.z-a.z)*m/len;
        let closest=Infinity;
        for(const line of roadsNear(x,z))for(let j=2;j<line.length;j+=2){
          const u=line[j-2]/10,v=line[j-1]/10;
          const dx=line[j]/10-u,dz=line[j+1]/10-v;
          const t=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)));
          closest=Math.min(closest,(x-u-t*dx)**2+(z-v-t*dz)**2);
        }
        worst=Math.max(worst,Math.sqrt(closest));
      }
    }
    expect(worst).toBeLessThan(2.2);
    expect(length).toBeGreaterThan(7100);
    expect(length).toBeLessThan(7300);
  });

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
