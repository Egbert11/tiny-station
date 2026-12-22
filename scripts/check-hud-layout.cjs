// Run with Playwright available through NODE_PATH or a local install.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
(async () => {
 const browser = await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE || undefined,headless:true});
 const html=fs.readFileSync(path.resolve(__dirname, '../index.html'),'utf8').replace(/<script[\s\S]*?<\/script>/g,'');
 let bad=0;
 for(const [width,height] of [[320,568],[360,640],[390,844],[568,320],[667,375],[844,390],[740,360],[1024,768],[768,1024],[1280,800]]) {
  const page=await browser.newPage({viewport:{width,height}});
  await page.setContent(html);
  await page.evaluate(()=>{document.getElementById('menu').style.display='none';document.getElementById('hud').style.display='block';document.getElementById('soundStatus').textContent='声音通道已启动，请调高媒体音量';document.getElementById('sub').style.display='block';document.getElementById('subYue').textContent='下一站，长岭居小学（岭南林语），请准备落车。';document.getElementById('subEn').textContent='Next stop, Changlingju Primary School, Lingnan Linyu.';document.getElementById('subCn').textContent='下一站，长岭居小学（岭南林语），请准备下车。';});
  const errors=await page.evaluate(()=>{
   const rect=id=>document.getElementById(id).getBoundingClientRect();
   const ids=['dash','leftPad','rightPad','sub','top','prog','journey'];const errors=[];
   for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
    const a=rect(ids[i]),b=rect(ids[j]);
    if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)errors.push(ids[i]+' overlaps '+ids[j]);
   }
   if(rect('journey').width && rect('journey').right > rect('navmap').left) errors.push('journey overlaps navmap');
   for(const id of ['routeNo','nextSt','nextDist','soundRetry','muteBtn']) {const a=rect(id),top=rect('top');if(a.right>top.right+1||a.left<top.left-1)errors.push(id+' clipped in top');}
   return errors;
  });
  console.log(width+'x'+height,errors);bad+=errors.length;

  await page.close();
 }
 await browser.close();process.exitCode=bad?1:0;
})();

