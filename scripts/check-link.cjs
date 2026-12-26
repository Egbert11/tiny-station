// Exercise the actual steering and traction inputs. Only the local test server
// exposes the physics step, so the round trip can run faster than wall time.
const { chromium }=require('playwright');
const assert=require('node:assert/strict');
const services=require('../src/services.json');
const link=require('../src/cityLink.json');

async function check(){
  const {createServer}=await import('vite');
  const server=await createServer({
    server:{host:'127.0.0.1',port:0},
    plugins:[{name:'trip-test',transform(code,id){
      if(id.endsWith('/src/bus327.js'))return code.replace('updateBus(dt); updateRules()', 'if(!window.testing) updateBus(dt); updateRules()')+
        '\nwindow.driveTest={updateBus,toMeters};';
    }}],
  });
  await server.listen();
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge'});
  try{
    const page=await browser.newPage({viewport:{width:1180,height:820},hasTouch:true});
    const errors=[],tiles=new Set();
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{
      if(r.url().includes('/districts/')){
        if(!r.ok())errors.push(r.url());
        if(r.url().endsWith('.link.json'))tiles.add(r.url());
      }
    });
    await page.goto(server.resolvedUrls.local[0]);
    await page.locator('#pickBus').tap();
    await page.getByRole('button',{name:'329',exact:true}).tap();
    await page.locator('#driveTrip').tap();
    await page.locator('#assist').tap();
    const north=services[396];
    // Continue west at Guangpu, around the Shenzhou / Caipin / Kezhu block.
    const block=[...north[2].coordinates.slice(1,9).reverse(),
      ...north[1].coordinates.slice(-12,-2).reverse(),
      ...north[2].coordinates.slice(11,15).reverse()];
    await page.evaluate(({guide,block})=>{
      window.testing=true;
      const {R,B,G,hold}=window.__BUS327__;
      const {updateBus,toMeters}=window.driveTest;
      const road=[];
      for(let i=0;i<guide.length;i+=2)road.push({x:guide[i]/10,z:guide[i+1]/10});
      const path=[...R.raw.slice(0,40),...road,...block.map(toMeters),...road.reverse(),...R.raw.slice(425)];
      const samples=[];
      for(let i=1;i<path.length;i++){
        const a=path[i-1],b=path[i],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z));
        for(let j=0;j<n;j++)samples.push({x:a.x+(b.x-a.x)*j/n,z:a.z+(b.z-a.z)*j/n});
      }
      let k=0,maxError=0,steps=0,minZ=B.z;
      window.advance=()=>{
        for(let tick=0;tick<4000 && k<samples.length-15;tick++){
          let best=Infinity,index=k;
          for(let j=k;j<Math.min(k+40,samples.length);j++){
            const d=Math.hypot(samples[j].x-B.rx,samples[j].z-B.rz);
            if(d<best){best=d;index=j}
          }
          k=index;
          maxError=Math.max(best,maxError);
          if(best>18 || !G.free || ++steps>400000)throw Error(JSON.stringify({k,best,x:B.x,z:B.z,steps}));
          const p=samples[k+12];
          const dx=p.x-B.rx,dz=p.z-B.rz;
          const steer=Math.atan2(11.6*(dx*Math.cos(B.h)-dz*Math.sin(B.h)),dx*dx+dz*dz);
          hold.left=B.steer<steer-.008;
          hold.right=B.steer>steer+.008;
          hold.thr=B.v<4;
          const x=B.x,z=B.z;
          updateBus(1/30);
          if(Math.hypot(B.x-x,B.z-z)>.4)throw Error('discontinuous motion');
          minZ=Math.min(minZ,B.z);
        }
        return {k,maxError,minZ,z:B.z,steps,done:k>=samples.length-15};
      };
    },{guide:link.guide,block});
    let result;
    do {
      result=await page.evaluate(()=>window.advance());
      if(result.done)console.log(result);
      await page.waitForTimeout(220);
      if(process.argv[2] && result.z>5400 && result.z<6000)
        await page.screenshot({path:process.argv[2]+'/link'+(result.minZ<3000?'South':'North')+'.png'});
    }while(!result.done);
    assert.ok(result.z>8500 && result.minZ<2000 && tiles.size>=3);
    assert.deepEqual(errors,[]);
  }finally{
    await browser.close();
    await server.close();
  }
}
check().catch(e=>{console.error(e);process.exitCode=1});
