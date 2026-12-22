// Run from the repo root with Playwright provisioned through NODE_PATH.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const path = require('node:path');

async function check() {
  const { createServer } = await import('vite');
  const server = await createServer({ server: { host: '127.0.0.1' } });
  await server.listen();
  const out = process.argv[2] || 'dist/check-city';
  mkdirSync(out, { recursive: true });
  let browser;
  try {
    browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' });
    const page = await browser.newPage({ viewport: {width:1180,height:820}, hasTouch:true });
    const errors=[];
    page.on('pageerror', error=>errors.push(error.message));
    page.on('response', res=>{
      if(res.url().includes('/districts/')&&!res.ok())errors.push(res.url());
    });
    page.setDefaultTimeout(12000);
    const shot = name=>page.screenshot({path:path.join(out,name+'.png')});
    await page.goto(server.resolvedUrls.local[0]);
    await page.locator('#pickBus').tap();
    await shot('map');
    // Tap the 328 bus on the region overview, then test zoom and pan.
    await page.touchscreen.tap(232,107);
    assert.match(await page.locator('.selectedTrip').innerText(),/^328/);
    await page.locator('.networkZoom button').first().tap();
    await page.mouse.move(400,300);
    await page.mouse.down();
    await page.mouse.move(460,320);
    await page.mouse.up();
    await shot('zoom');
    let first=true;
    for(const id of ['327','396','夜60','333','446','327A','328']) {
      for(const dir of id==='328'?[1]:[1,2]) {
        if(!first) await page.locator('#changeBus').tap();
        first=false;
        await page.getByRole('button',{name:id,exact:true}).tap();
        if(dir===2)await page.locator('#otherWay').tap();
        await page.locator('#driveTrip').tap();
        await page.keyboard.down('w');
        await page.waitForTimeout(1400);
        await page.keyboard.up('w');
        const state=await page.evaluate(()=>{
          const {R,B}=window.__BUS327__;
          return {id:document.getElementById('routeNo').innerText,dir:R.dir,v:B.v,count:R.stations.length,
            ordered:R.stations.every((st,i)=>!i||st.s>R.stations[i-1].s)};
        });
        console.log(state);
        assert.equal(state.id,id);
        assert.equal(state.dir,dir);
        assert.ok(state.v>0 && state.ordered);
        if(dir===1)await shot('route'+id);
        if(dir===1 && ['396','夜60'].includes(id)) {
          await page.locator('#assist').tap();
          await page.evaluate(()=>{
            // Match position and camera orientation on the same OSM segment.
            const {R,B}=window.__BUS327__;
            const i=R.data.coordinates.findIndex(([x,y])=>x===113.5024642&&y===23.2192461);
            const p=R.raw[i],q=R.raw[i+1];
            const h=Math.atan2(q.x-p.x,q.z-p.z);
            const x=p.x-4*Math.cos(h),z=p.z+4*Math.sin(h);
            Object.assign(B,{x,z,h,rx:x-2.4*Math.sin(h),rz:z-2.4*Math.cos(h),v:0});
          });
          await page.waitForTimeout(1800);
          await shot('same'+id);
        }
      }
    }
    assert.deepEqual(errors,[]);
  } finally {
    await browser?.close();
    await server.close();
  }
}
check().catch(error=>{console.error(error);process.exitCode=1});
