import { plant } from './avenue.js';
import * as THREE from 'three';
import city, { guide, linkLines } from './cityData.js';

// WGS84 east/south coordinates packed in decimetres. Keep geometry in local
// batches so the two mirror cameras can cull blocks independently.
const buckets=new Map();
for(const line of city.network) {
  const keys=new Set();
  for(let i=0;i<line.length;i+=2) keys.add(Math.floor(line[i]/10000)+','+Math.floor(line[i+1]/10000));
  for(const key of keys) {
    if (!buckets.has(key)) buckets.set(key,[]);
    buckets.get(key).push(line);
  }
}
export function roadsNear(x,z) {
  const result=new Set();
  for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++) {
    const key=(Math.floor(x/1000)+i)+','+(Math.floor(z/1000)+j);
    for(const line of buckets.get(key)||[]) result.add(line);
  }
  return result;
}
const palette = {
  school:[0xb2a896,-.015], hospital:[0xb2b9bb,-.014], parking:[0x898d90,-.013],
  residential:[0x8c9878,-.017], industrial:[0x95958d,-.018], commercial:[0xaba49a,-.016],
  construction:[0xa38c73,-.019], pitch:[0x519064,-.011], farmland:[0xaab270,-.012], green: [0x84a46b, -.013], wood: [0x486e53, -.01],
  crosswalk:[0xd1d5cb,.014], water: [0x408799, -.006], road: [0x50565b, .005], roof: [0x969690, 0],
};
function ring(data) {
  const points = [];
  for (let i=0; i<data.length; i+=2) points.push(new THREE.Vector2(data[i]/10, data[i+1]/10));
  return points;
}

export function intersections(route, step, crossings=false) {
  const result = [];
  for (const [x,z,signal,name] of crossings ? city.crossings : city.junctions) {
    let best = 25, index = -1;
    for (let i=10;i<route.n-10;i++) {
      const d = (route.SX[i]-x/10)**2 + (route.SZ[i]-z/10)**2;
      if (d<best) { best=d; index=i; }
    }
    if (index>=0) result.push({s:index*step,signal,name});
  }
  return result.sort((a,b)=>a.s-b.s);
}

function windows(canvasTex) {
  const tex = canvasTex(512,512,(g,w,h)=>{
    g.fillStyle='#d7d5cf'; g.fillRect(0,0,w,h);
    for (let y=0;y<h;y+=64) {
      g.fillStyle='#999c9e'; g.fillRect(0,y,w,5);
      for (let x=0;x<w;x+=64) {
        g.fillStyle='#666e78'; g.fillRect(x+6,y+11,52,44);
        const glass=g.createLinearGradient(0,y,0,y+54);
        glass.addColorStop(0,'#203747');
        glass.addColorStop(1,(x*3+y*5)%448?'#7897ae':'#c9c5ae');
        g.fillStyle=glass; g.fillRect(x+8,y+14,48,38);
        g.fillStyle='#374657'; g.fillRect(x+29,y+14,3,38);
        g.fillRect(x+8,y+25,48,2);
        g.fillStyle='#fbf8ec'; g.fillRect(x+4,y+55,56,3);
      }
    }
  });
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  tex.anisotropy=4;
  return tex;
}

export function buildCity(scene, canvasTex, addTrees) {
  const flat = new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  const wall = new THREE.MeshLambertMaterial({map:windows(canvasTex),vertexColors:true,side:THREE.DoubleSide});
  // Shared street markings belong to the OSM segment's cell, regardless
  // of which service is currently active. Trim both ends at intersections.
  const stripe=new THREE.MeshLambertMaterial({color:0xe5ded0,side:THREE.DoubleSide});
  function district(city,name) {
    const trees=[];
    const inst=(...args)=>trees.push(args);
    const batches=new Map();
    function batch(x,z,material) {
      const key=[Math.floor(x/360),Math.floor(z/360),material.id].join('/');
      if (!batches.has(key)) batches.set(key,{material,position:[],color:[],uv:[]});
      return batches.get(key);
    }
    function vertex(b,p,h,c,u=0,v=0) {
      b.position.push(p.x,h,p.y);
      b.color.push(c.r,c.g,c.b);
      b.uv.push(u,v);
    }
    function horizontal(kind,outer,holes=[],height=palette[kind][1]) {
      const points=outer.concat(...holes);
      const b=batch(outer[0].x,outer[0].y,flat);
      const color=new THREE.Color(palette[kind][0]);
      for (const triangle of THREE.ShapeUtils.triangulateShape(outer,holes)) {
        for (const i of triangle) vertex(b,points[i],height,color);
      }
    }
    for (const [kind,outline,...holes] of city.surfaces) horizontal(kind,ring(outline),holes.map(ring));
    if(name) {
      const [cx,cz]=name.split('.')[0].split('_').map(Number);
      for(const line of buckets.get(cx+','+cz)||[]) {
        let run=0;
        for(let i=2;i<line.length;i+=2) {
          const x=line[i-2]/10,z=line[i-1]/10;
          const dx=line[i]/10-x,dz=line[i+1]/10-z,length=Math.hypot(dx,dz);
          const start=run; run+=length;
          if(Math.floor(x/1000)!==cx || Math.floor(z/1000)!==cz || length<1) continue;
          // The north and link files share part of grid row 4.
          if(name.endsWith('.link.json') !== linkLines.has(line)) continue;
          const b=batch(x,z,stripe);
          function mark(d,off) {
            vertex(b,{x:x+(dx*d-dz*off)/length,y:z+(dz*d+dx*off)/length},.011,{r:1,g:1,b:1});
          }
          for(let j=Math.floor(start/9)*9-start;j<length;j+=9) {
            const a=Math.max(i===2?4:0,j),end=Math.min(j+3.8,i===line.length-2?length-4:length);
            if(end<=a)continue;
            mark(a,-.09);mark(end,-.09);mark(end,.09);mark(end,.09);mark(a,.09);mark(a,-.09);
          }
        }
      }
    }
    for (const [h,kind,data] of [...city.buildings,...city.inferred]) {
      const outline=ring(data);
      horizontal('roof',outline,[],h);
      const b=batch(outline[0].x,outline[0].y,wall);
      const c=new THREE.Color(({commercial:0xa0c6e0,industrial:0xc4ccce,school:0xffcfaa,apartments:0xfff1da})[kind]??0xe6e3da);
      const v=Math.max(1,Math.round(h/3.2))/8;
      outline.forEach((p,i)=>{
        const q=outline[(i+1)%outline.length];
        const u=Math.max(1,Math.round(p.distanceTo(q)/3))/8;
        function band(bottom,top,color,repeats,rows) {
          vertex(b,p,bottom,color); vertex(b,q,bottom,color,repeats); vertex(b,p,top,color,0,rows);
          vertex(b,p,top,color,0,rows); vertex(b,q,bottom,color,repeats); vertex(b,q,top,color,repeats,rows);
        }
        const base=Math.min(h*.4,4.2);
        band(0,base,new THREE.Color(0x88a3af),u*.67,.125);
        band(base,base+.34,new THREE.Color(0x6a7074),0,0);
        band(base+.34,h,c,kind==='commercial'?u*1.6:u,Math.max(.125,v-.125));
        if (h>12) band(h,h+.55,new THREE.Color(0xf4eee1),0,0);
      });
    }
    const hills = city.relief || [];
    let tile;
    function hill(i,j) {
      const h=hills[i][j];
      const p=new THREE.Vector2(i*40-5000,j*40-5500);
      const c=new THREE.Color(0x436952).lerp(new THREE.Color(0x769066),Math.min(1,h/180));
      vertex(tile,p,h-.12,c);
    }
    for(let i=1;i<hills.length;i++) for(let j=1;j<hills[i].length;j++) {
      if (!(hills[i][j]||hills[i-1][j]||hills[i][j-1]||hills[i-1][j-1])) continue;
      tile=batch(i*40-5000,j*40-5500,flat);
      hill(i-1,j-1); hill(i-1,j); hill(i,j); hill(i,j); hill(i,j-1); hill(i-1,j-1);
    }
    const meshes=[];
    for(const b of batches.values()) {
      const geo=new THREE.BufferGeometry();
      for(const name of ['position','color','uv']) geo.setAttribute(name,new THREE.Float32BufferAttribute(b[name],name==='uv'?2:3));
      geo.computeVertexNormals(); geo.computeBoundingSphere();
      const mesh=new THREE.Mesh(geo,b.material);
      mesh.receiveShadow=true;
      mesh.castShadow=b.material===wall;
      scene.add(mesh); meshes.push([mesh,950]);
    }
    for(let i=0;i<city.trees.length;i+=2) {
      const x=city.trees[i],z=city.trees[i+1];
      for(let k=0;k<6;k++) {
        const a=k*2.4+x, d=3+1.9*k;
        plant(inst,x+Math.sin(a)*d,z+Math.cos(a)*d,12+4*Math.cos(a),12+2*Math.sin(a));
      }
    }
    for(let i=0;i<city.avenues.length;i+=2) {
      const x=city.avenues[i], z=city.avenues[i+1];
      plant(inst,x,z,9+2*Math.sin(x),8+1.5*Math.cos(z));
    }
    for(const m of addTrees(trees)) meshes.push([m,620]);
    return meshes;
  }

  // A single shared draw call. The beads mark the road in both directions.
  const curve=new THREE.CurvePath();
  const points=guide.map(p=>new THREE.Vector3(p.x,.06,p.z));
  for(let i=1;i<points.length;i++) curve.add(new THREE.LineCurve3(points[i-1],points[i]));
  const spacing=12;
  const count=Math.ceil(curve.getLength()/spacing);
  const markers=new THREE.InstancedMesh(
    new THREE.CircleGeometry(.48,8).rotateX(-Math.PI/2),
    new THREE.MeshBasicMaterial({color:0xffdf52}), count);
  for(let i=0;i<count;i++) {
    markers.setMatrixAt(i,new THREE.Matrix4().makeTranslation(curve.getPoint(i/count)));
  }
  scene.add(markers);
  const staticMeshes=district({surfaces:[],buildings:[],inferred:[],avenues:[],trees:[],relief:city.relief});
  const loaded=new Map(), pending=new Set(), desired=new Set();
  let lastX=Infinity, lastZ=Infinity;
  async function request(name) {
    pending.add(name);
    try {
      const response=await fetch(import.meta.env.BASE_URL+'districts/'+name);
      if (!response.ok) throw new Error('Missing '+name);
      const data=await response.json();
      if(desired.has(name)) loaded.set(name,district(data,name));
    } catch(error) {
      console.warn('Could not load city district',name,error);
    } finally {pending.delete(name)}
  }
  const overlay=[];
  function visibility(list,bus) {
    for(const [mesh,range] of list) {
      const {center,radius}=mesh.boundingSphere ?? mesh.geometry.boundingSphere;
      mesh.visible=(bus.x-center.x)**2+(bus.z-center.z)**2<(range+radius)**2;
    }
  }
  const update=(bus,free)=>{
    markers.visible=free;
    if(Math.abs(bus.x-lastX)+Math.abs(bus.z-lastZ)>70) {
      lastX=bus.x;lastZ=bus.z;
      desired.clear();
      for(const [name,l,t,r,b] of city.tiles) {
        const distance=Math.hypot(Math.max(0,l-bus.x,bus.x-r),Math.max(0,t-bus.z,bus.z-b));
        if(distance<1200) {
          desired.add(name);
          if (!loaded.has(name)&&!pending.has(name)) request(name);
        } else if(distance>1550 && loaded.has(name)) {
          for(const [mesh] of loaded.get(name)){
            scene.remove(mesh);
            if(mesh.isInstancedMesh)mesh.dispose();else mesh.geometry.dispose();
          }
          loaded.delete(name);
        }
      }
    }
    visibility(overlay,bus);visibility(staticMeshes,bus);
    for(const list of loaded.values())visibility(list,bus);
  };
  update.track=(mesh,range)=>overlay.push([mesh,range]);
  update.clear=()=>{overlay.length=0};
  return update;
}
