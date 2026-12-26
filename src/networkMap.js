import city, { drawGuide } from './cityData.js';

const colors=['#ffcb64','#6ae0cf','#ef92bc','#aaafff','#93d97a','#62bdff','#ff9776','#5af2ff'];
export function networkMap(routes, geodata, project, pick, current) {
  const dialog=document.createElement('dialog');
  dialog.id='cityPicker';
  dialog.innerHTML=`<canvas aria-label="区域路网与可选公交"></canvas>
    <header><strong>黄埔 · 公交漫游</strong><button id="mapClose">关闭 ×</button></header>
    <div class="networkZoom"><button>＋</button><button>－</button><button>全域</button></div>
    <aside><div class="routeChoices"></div><div class="selectedTrip"></div>
      <button id="otherWay">切换方向</button><button id="driveTrip">驾驶这辆车 →</button></aside>
    <small>© OpenStreetMap contributors · ODbL　黄线为鱼珠 ⇄ 科学城示意通道</small>`;
  document.body.append(dialog);
  const canvas=dialog.querySelector('canvas'),g=canvas.getContext('2d');
  const $=s=>dialog.querySelector(s);
  const trips=[];
  for(const [id,r] of Object.entries(routes)) for(const [dir,d] of Object.entries(r.directions)){
    const geo=geodata[id].routes[dir];
    trips.push({id,dir,color:colors[Object.keys(routes).indexOf(id)],name:d.name,names:d.stations,
      points:geo.coordinates.map(project),stops:geo.stations.map(st=>project(st.p))});
  }
  let selected=trips[0],center,scale,w,h,markers=[];
  const pointers=new Map();
  function fit(items){
    const points=items.flatMap(t=>t.points),xs=points.map(p=>p.x),zs=points.map(p=>p.z);
    const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...zs),b=Math.max(...zs);
    scale=Math.min((w-132)/(r-l),(h-(h<500?208:320))/(b-t));
    center={x:(l+r)/2,z:(t+b)/2+32/scale};
    draw();
  }
  function screen(p){return [w/2+(p.x-center.x)*scale,h/2+(p.z-center.z)*scale]}
  function draw(){
    g.fillStyle='#0b202a';g.fillRect(0,0,w,h);
    g.lineJoin=g.lineCap='round';
    g.strokeStyle='#28434c';g.lineWidth=1.3;g.beginPath();
    for(const line of city.network){
      for(let j=0;j<line.length;j+=2) {
        const x=w/2+(line[j]/10-center.x)*scale,y=h/2+(line[j+1]/10-center.z)*scale;
        if(j)g.lineTo(x,y);else g.moveTo(x,y);
      }
    }
    g.stroke();
    drawGuide(g,screen);
    for(const t of [...trips.filter(t=>t!==selected),selected]){
      g.strokeStyle=t.color;g.globalAlpha=t===selected?1:.55;
      g.lineWidth=t===selected?5:2.5;g.beginPath();
      t.points.forEach((p,i)=>i?g.lineTo(...screen(p)):g.moveTo(...screen(p)));g.stroke();
    }
    g.globalAlpha=1;
    selected.stops.forEach((p,i)=>{
      const [x,y]=screen(p);
      g.beginPath();g.arc(x,y,4,0,Math.PI*2);g.fillStyle='#fff';g.fill();g.strokeStyle='#112c35';g.lineWidth=1.5;g.stroke();
      if(scale>.19||i===0||i===selected.stops.length-1){
        g.font='bold 12px sans-serif';g.lineWidth=4;g.strokeText(selected.names[i],x+8,y-8);g.fillText(selected.names[i],x+8,y-8);
      }
    });
    const bus=current();
    if(bus){g.fillStyle='#fff';g.beginPath();g.arc(...screen(bus),8,0,Math.PI*2);g.fill()}
    markers=[];
    for(const t of trips.filter(t=>t===selected||(t.id!==selected.id&&t.dir==='1'))){
      const [x,y]=screen(t.stops[0]);
      let top=y-38;
      while(markers.some(m=>Math.abs(m.x-x)<77&&Math.abs(m.top-top)<42)) top+=42;
      markers.push({x,top,t});
      g.strokeStyle=t.color;g.beginPath();g.moveTo(x,y);g.lineTo(x,top+16);g.stroke();
      g.fillStyle=t.color;g.beginPath();g.roundRect(x-36,top,72,36,10);g.fill();
      g.fillStyle='#09202c';g.fillRect(x-28,top+9,14,16);g.fillStyle=t.color;g.fillRect(x-26,top+11,10,7);
      g.fillStyle='#09202c';g.font='bold 14px sans-serif';g.fillText(t.id,x-9,top+23);
    }
  }
  function choose(t,focus=true){
    selected=t;
    $('.selectedTrip').textContent=t.id+' 路 · '+t.name+'　'+t.names[0]+' → '+t.names.at(-1)+'　'+t.names.length+' 站';
    $('#otherWay').disabled=!trips.some(o=>o.id===t.id&&o!==t);
    for(const b of dialog.querySelectorAll('.routeChoices button'))b.classList.toggle('chosen',b.textContent===t.id);
    if(focus)fit([t]);else draw();
  }
  for(const t of trips.filter(t=>t.dir==='1')){
    const b=document.createElement('button');b.textContent=t.id;b.style.color=t.color;
    b.onclick=()=>choose(t);$('.routeChoices').append(b);
  }
  function zoom(f,x=w/2,y=h/2){
    const k=Math.max(.012,Math.min(2,scale*f));
    center.x+=(x-w/2)*(1/scale-1/k);center.z+=(y-h/2)*(1/scale-1/k);scale=k;draw();
  }
  const [plus,minus,all]=dialog.querySelectorAll('.networkZoom button');
  plus.onclick=()=>zoom(1.6);minus.onclick=()=>zoom(.625);all.onclick=()=>fit(trips);
  canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.002),e.clientX,e.clientY)};
  let dragged=false;
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,e);dragged=pointers.size>1;
  };
  canvas.onpointermove=e=>{
    const a=pointers.get(e.pointerId);if(!a)return;
    const dx=e.clientX-a.clientX,dy=e.clientY-a.clientY;
    if(!dragged&&Math.hypot(dx,dy)<4)return;
    dragged=true;
    const other=[...pointers.values()].find(o=>o!==a);
    if(other){
      const dist=p=>Math.hypot(other.clientX-p.clientX,other.clientY-p.clientY);
      zoom(dist(e)/Math.max(1,dist(a)),other.clientX,other.clientY);
    }else{center.x-=dx/scale;center.z-=dy/scale;draw()}
    pointers.set(e.pointerId,e);
  };
  canvas.onpointercancel=e=>pointers.delete(e.pointerId);
  canvas.onpointerup=e=>{
    pointers.delete(e.pointerId);
    if(!dragged){
      const marker=markers.find(m=>Math.abs(e.clientX-m.x)<38&&Math.abs(e.clientY-m.top-18)<20);
      if(marker)choose(marker.t);
    }
  };
  $('#otherWay').onclick=()=>choose(trips.find(t=>t.id===selected.id&&t!==selected));
  $('#mapClose').onclick=()=>dialog.close();
  $('#driveTrip').onclick=()=>{dialog.close();pick(selected.id,selected.dir)};
  function resize(){
    w=canvas.width=innerWidth;h=canvas.height=innerHeight;fit(trips);
  }
  window.addEventListener('resize',()=>{if(dialog.open)resize()});
  return (id,dir)=>{dialog.showModal();resize();choose(trips.find(t=>t.id===id&&t.dir===String(dir))||trips[0],false)};
}
