import north from './city327.json';
import south from './city329.json';
import link from './cityLink.json';

export const linkLines=new Set(link.network);
export const guide = [];
let street = 0;
for(let i=0;i<link.guide.length;i+=2){
  if(link.streets[street+1]?.[0]===i/2) street++;
  guide.push({x:link.guide[i]/10,z:link.guide[i+1]/10,name:link.streets[street][1]});
}

// Match against segments, as even a straight stretch can span 200 metres.
export function guideStreet(bus){
  let best=35*35,street='';
  for(let i=1;i<guide.length;i++){
    const a=guide[i-1],b=guide[i];
    const dx=b.x-a.x,dz=b.z-a.z;
    const t=Math.max(0,Math.min(1,((bus.x-a.x)*dx+(bus.z-a.z)*dz)/(dx*dx+dz*dz||1)));
    const d=(a.x+t*dx-bus.x)**2+(a.z+t*dz-bus.z)**2;
    if(d<best){best=d;street=a.name}
  }
  return street;
}

// Draw the identical world-space path on both maps.
export function drawGuide(g, screen) {
  g.save();
  g.strokeStyle='#ffdf52';
  g.lineWidth=3;
  g.lineJoin='round';
  g.beginPath();
  guide.forEach((point,i)=>{
    const [x,y]=screen(point);
    if(i)g.lineTo(x,y);else g.moveTo(x,y);
  });
  g.stroke();
  g.restore();
}

export default {
  relief: north.relief,
  network: north.network.concat(south.network,link.network),
  junctions: north.junctions.concat(south.junctions,link.junctions),
  crossings: north.crossings.concat(south.crossings,link.crossings),
  tiles: north.tiles.concat(south.tiles,link.tiles),
};
