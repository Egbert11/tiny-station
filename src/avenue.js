import * as THREE from 'three';

// Draw whole trees with fine branching silhouettes. Each instance faces its
// viewer (including mirrors and the shadow camera), so no intersecting cards.
export function avenueSpecies(canvasTex, random, species) {
  const map = canvasTex(640, 768, g => {
    const sprays = [];
    function limb(x, y, a, length, width, depth) {
      const u=x+Math.sin(a)*length, v=y-Math.cos(a)*length;
      g.strokeStyle=depth>2?'#645749':'#584e39';
      g.lineCap='round'; g.lineWidth=width;
      g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo(x+(u-x)*.3,y+(v-y)*.65,u,v); g.stroke();
      if (!depth) { sprays.push([u,v]); return; }
      for (const sign of [-1,1]) {
        limb(u,v,a*.79+sign*(.25+random()*.55),length*(.62+random()*.21),width*.64,depth-1);
      }
    }
    const fork = 500+species*24;
    g.fillStyle='#685844';
    g.beginPath();g.moveTo(307,768);g.lineTo(314,fork-10);g.lineTo(326,fork-10);g.lineTo(333,768);g.fill();
    for(let i=-3;i<=3;i++) {
      const angle=i*(.39-species*.04);
      limb(320,fork,angle,112+random()*20-Math.abs(i)*9,10,5);
    }
    const tones = [['#264739','#38634b','#60804b','#93aa58'],['#26493c','#3d7051','#6e954e','#aec765'],['#304833','#566e3d','#849746','#b1b85d']][species];
    sprays.sort((a,b)=>b[1]-a[1]);
    for(const [x,y] of sprays) {
      const size=19+random()*36;
      for(let i=0;i<105;i++) {
        const t=random()*Math.PI*2,r=size*Math.sqrt(random()),dy=Math.sin(t)*r;
        const tone=Math.floor(1.2-dy/size+random()*1.5-(y>390?.55:0));
        g.fillStyle=tones[Math.min(3,Math.max(0,tone))];
        g.beginPath();g.ellipse(x+Math.cos(t)*r,y+dy*.8,3+random()*6,2+random()*3,t,0,Math.PI*2);g.fill();
      }
    }
  });
  map.anisotropy=1;
  const mat=new THREE.MeshBasicMaterial({map, alphaTest:.38,side:THREE.DoubleSide});
  const depth=new THREE.MeshDepthMaterial({map,alphaTest:.38,depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});
  mat.onBeforeCompile=depth.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
      vec4 center = modelViewMatrix * instanceMatrix[3];
      vec4 mvPosition = center + vec4(position.x * length(instanceMatrix[0].xyz),0.,0.,0.)
        + modelViewMatrix[1] * (position.y * length(instanceMatrix[1].xyz));
      gl_Position = projectionMatrix * mvPosition;
    `);
  };
  return {geo:new THREE.PlaneGeometry(1,1).translate(0,.5,0),mat,depth};
}

export function plant(inst,x,z,height,spread) {
  const seed=Math.sin(x*.72+z*.61)*4357;
  const variant=Math.floor((seed-Math.floor(seed))*3);
  inst('avenue'+variant,x,0,z,0,spread,height,1);
}
