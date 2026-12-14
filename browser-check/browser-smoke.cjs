const {chromium}=require('playwright');
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
(async()=>{
 const dir=path.resolve('ext'), out=path.resolve('browser-results');fs.mkdirSync(out,{recursive:true});
 const context=await chromium.launchPersistentContext('',{channel:'chromium',headless:true,args:['--disable-extensions-except='+dir,'--load-extension='+dir]});
 try{
  const worker=context.serviceWorkers()[0]||await context.waitForEvent('serviceworker',{timeout:20000});const id=new URL(worker.url()).host;
  const page=await context.newPage();
  for(const theme of ['dark','light'])for(const size of [{width:414,height:222},{width:800,height:500}]){
   await worker.evaluate(async t=>chrome.storage.local.set({ntpureToolbarAppearance:{theme:t},ntpureDestination:{mode:'app',official:'app'},resumeEnabled:true}),theme);
   await page.setViewportSize(size);await page.goto('chrome-extension://'+id+'/action.html');
   await page.locator('#destination-trigger').waitFor();await page.waitForFunction(()=>!document.getElementById('destination-trigger').disabled);
   const results=await page.evaluate(()=>{const d=document.getElementById('details').getBoundingClientRect(),a=getComputedStyle(document.querySelector('#destination-trigger svg'));return {bottom:d.bottom,viewport:innerHeight,stroke:a.stroke,width:a.width}});
   assert.equal(results.width,'18px');assert.equal(results.stroke,theme==='light'?'rgb(24, 35, 52)':'rgb(242, 242, 242)');assert(results.bottom<=size.height,'details not fully visible: '+JSON.stringify(results));
   await page.screenshot({path:out+'/'+theme+'-'+size.width+'.png'});
   await page.locator('#destination-trigger').click();
   const choices=await page.locator('#destination-choices').boundingBox();
   await page.screenshot({path:out+'/'+theme+'-'+size.width+'-dropdown.png'});
   fs.writeFileSync(out+'/'+theme+'-'+size.width+'.json',JSON.stringify({results,choices},null,2));
   assert(choices.y+choices.height<=size.height,'dropdown clipped: '+JSON.stringify(choices));
   await page.locator('label.destination-choice').filter({hasText:'Custom'}).click();
   await page.locator('#custom-url').fill('https://example.com/');
   await page.locator('#save-destination').click();
   await page.waitForFunction(()=>document.getElementById('status').textContent==='New tab page saved.');
   assert.equal((await worker.evaluate(()=>chrome.storage.local.get('ntpureDestination'))).ntpureDestination.custom,'https://example.com/');
  }
  console.log('PASS: actual extension popup viewport, themes, options and custom save');
 }finally{await context.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
