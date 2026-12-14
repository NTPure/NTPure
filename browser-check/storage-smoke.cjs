// Real Chromium: install previous candidate, seed synthetic saved history,
// then reopen the same persistent browser profile with the upgraded extension.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const oldExt=path.resolve('ext-test8'),newExt=path.resolve('ext');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'ntpure-upgrade-')), dir=path.join(temp,'extension'),profile=path.join(temp,'profile');
const normal=process.env.NTPURE_NORMAL_UPGRADE==='1';
const out=path.resolve(normal?'browser-results/normal-upgrade':'browser-results');fs.mkdirSync(out,{recursive:true});
let context;
const launch=async()=>chromium.launchPersistentContext(profile,{channel:'chromium',headless:true,args:['--disable-extensions-except='+dir,'--load-extension='+dir]});
const getWorker=async c=>c.serviceWorkers()[0]||c.waitForEvent('serviceworker',{timeout:20000});
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function bounded(task,ms=2000){
 let timer;
 try{return await Promise.race([task,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Probe timed out')),ms);})]);}
 finally{clearTimeout(timer);}
}
const probes=[];
function note(value){
 probes.push(value);console.log('Upgrade probe:',value);
 fs.writeFileSync(out+'/storage-probes.json',JSON.stringify(probes,null,2));
}
// Chromium can preserve the service-worker registration across a restart.
// Equally, Playwright can re-use a Worker object after a reload. Prove we have
// the right *executing code*, not just a new target or an updated manifest.
async function upgradedWorker(id){
 const expected='3.5.0.9';
 const action='chrome-extension://'+id+'/action.html';
 let tab,previous='',reloaded=false;
 const started=Date.now();
 while(Date.now()-started<30000){
  const info={reloaded};
  try{
   if(!tab||tab.isClosed())tab=await context.newPage();
   if(tab.url()!==action)await tab.goto(action,{waitUntil:'domcontentloaded',timeout:2500});
   // A normal extension runtime message wakes a dormant worker. Both versions
   // reject dashboard auth from this non-embedded toolbar page, as expected.
   info.wake=await bounded(tab.evaluate(async()=>{
    const reply=await chrome.runtime.sendMessage('sense-widget-authorise-v1');
    return {version:chrome.runtime.getManifest().version,answered:reply?.allowed===false};
   }));
  }catch(e){info.wakeError=e.message.slice(0,150);await tab?.close().catch(()=>{});tab=null;}
  const workers=context.serviceWorkers().filter(w=>w.url()==='chrome-extension://'+id+'/background.js');
  info.workers=workers.length;
  for(const w of workers.reverse()){
   try{
    const status=info.status=await bounded(w.evaluate(()=>({
     id:chrome.runtime.id,version:chrome.runtime.getManifest().version,
     migrate:typeof globalThis.RecallStore?.migrate,notify:typeof globalThis.notifyMenuChange
    })));
    if(status.id===id&&status.version===expected&&status.migrate==='function'&&status.notify==='function'&&info.wake?.answered){
     note(info);await tab.close();return w;
    }
   }catch(e){info.workerError=e.message.slice(0,150);}
  }
  if(JSON.stringify(info)!==previous){note(info);previous=JSON.stringify(info);}
  if(!normal&&!reloaded&&Date.now()-started>1200&&tab&&!tab.isClosed()){
   reloaded=true;
   // Reload through a live extension page, not a possibly stale worker.
   // Losing this page's execution context during reload is normal.
   try{await bounded(tab.evaluate(()=>chrome.runtime.reload()));}catch(e){note({reload:e.message.slice(0,150)});}
   await pause(600);await tab.close().catch(()=>{});tab=null;
  }
  await pause(250);
 }
 throw Error('Test 9 worker did not become ready. See storage-probes.json.');
}
const fixture='<html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="application-version" content="3.5"></head><body><main><button id="open-settings" style="width:48px;height:48px"><svg viewBox="0 0 24 24"></svg></button></main></body></html>';
(async()=>{
 fs.cpSync(oldExt,dir,{recursive:true});context=await launch();
 let worker=await getWorker(context);const id=new URL(worker.url()).host;
 const seed=await worker.evaluate(async()=>{
  await queue;
  if(chrome.runtime.getManifest().version!=='3.5.0.8'||globalThis.RecallStore)throw Error('Test 8 worker not loaded at seed time');
  const now=Date.now(),url='https://example.com/article',pin='https://example.org/products/item',pages={
   [url]:{url,title:'Migration article',at:now-10000,position:{x:0,y:321,path:[],sx:0,sy:0}},
   [pin]:{url:pin,title:'Migration product',at:now-20*86400000,pinned:true,position:{x:0,y:203,path:[],sx:0,sy:0},product:{colour:'Red',size:'Large'}}
  };
  await chrome.storage.local.set({resumePages:pages,resumeEnabled:true,resumeScroll:false,quickAccessMode:'recall',ntpureDestination:{mode:'app',official:'app'},ntpureToolbarAppearance:{theme:'dark',reduced:false}});
  return {pages,id:chrome.runtime.id};
 });
 assert.equal(seed.id,id);
 if(normal){
  const page=await context.newPage();await page.goto('chrome://extensions/');
  fs.cpSync(newExt,dir,{recursive:true,force:true});
  const card=page.locator('extensions-item').filter({hasText:'NTPure'}).first();
  await card.locator('#dev-reload-button').click({timeout:10000});
  await page.close();worker=await upgradedWorker(id);
 }else{
 await context.close();context=null;
 fs.rmSync(dir,{recursive:true,force:true});fs.cpSync(newExt,dir,{recursive:true});
 // Diagnostic only: invalidate cached worker registration, preserve extension local storage.
 fs.rmSync(path.join(profile,'Default','Service Worker'),{recursive:true,force:true});
 context=await launch();worker=await upgradedWorker(id);
 }
 const persisted=await worker.evaluate(async()=>{await queue;return chrome.storage.local.get(['resumePages','resumeEnabled','resumeScroll','quickAccessMode']);});
 assert.deepEqual(persisted,{resumePages:seed.pages,resumeEnabled:true,resumeScroll:false,quickAccessMode:'recall'},'Test 8 seed was not carried across the profile restart');
 // Optional website permissions require a real user consent prompt. Do not
 // bypass it in this headless test. Invoke migration on the same persisted
 // synthetic legacy records, then enable the display flag only to inspect UI.
 if(normal) await worker.evaluate(async()=>{await queue;await chrome.storage.local.set({resumeScroll:true});});
 else await worker.evaluate(async()=>{await queue;await globalThis.RecallStore.migrate();await chrome.storage.local.set({resumeScroll:true});});
 // Exercise actual official-host content script and extension dashboard with
 // an isolated, synthetic fixture; no real history or external host required.
 await context.route('https://ntpure.app/**',route=>route.fulfill({status:200,contentType:'text/html',body:fixture}));
 const page=await context.newPage();await page.setViewportSize({width:414,height:850});
 const cdp=await context.newCDPSession(page),contexts=[];
 cdp.on('Runtime.executionContextCreated',e=>contexts.push(e.context));await cdp.send('Runtime.enable');
 await page.goto('https://ntpure.app/');await page.waitForFunction(()=>document.getElementById('open-settings')?.getAttribute('aria-label')==='Open Recall');
 // Confirm restricted storage from the actual extension isolated world.
 let isolated;
 for(const c of contexts.slice().reverse()){
  try{const r=await cdp.send('Runtime.evaluate',{expression:'typeof chrome !== "undefined" && chrome.runtime?.id',contextId:c.id,returnByValue:true});if(r.result?.value===id){isolated=c.id;break;}}catch{}
 }
 assert(isolated,'could not locate NTPure content-script isolated world');
 const access=await cdp.send('Runtime.evaluate',{contextId:isolated,expression:'(async()=>{try{await chrome.storage.local.get("resumePages");return true;}catch{return false;}})()',awaitPromise:true,returnByValue:true});
 assert.equal(access.result.value,false,'content script can still read local Recall storage');
 // Theme updates must still get through the narrow bridge.
 await page.evaluate(()=>document.documentElement.dataset.ntpureMenuTheme='light');
 await worker.evaluate(async()=>{for(let i=0;i<30;i++){const s=await chrome.storage.local.get('ntpureToolbarAppearance');if(s.ntpureToolbarAppearance?.theme==='light')return;await new Promise(r=>setTimeout(r,100));}throw Error('Theme bridge did not persist preference');});
 await page.locator('#open-settings').click();
 const frame=page.frameLocator('iframe[src^="chrome-extension://"]');
 await frame.getByText('Reading position saved',{exact:true}).waitFor({timeout:15000});
 await frame.getByText('Migration article',{exact:false}).first().waitFor();
 await frame.getByText('Migration product',{exact:false}).first().waitFor();
 const stored=await worker.evaluate(()=>chrome.storage.local.get(null));
 assert(stored.resumePages['https://example.org/products/item'].pinned,'pin lost during migration');
 for(const [url,entry] of Object.entries(seed.pages)){
  const meta=stored.resumePages[url],detail=stored['recallDetail:'+meta.slot];
  assert(!meta.position&&!meta.product,'details were not split from metadata');
  assert.deepEqual(detail.position,entry.position,'reading position changed');
  assert.deepEqual(detail.product,entry.product,'product label changed');
 }
 assert.equal(await frame.locator('.resume-position').count(),2,'both positions should be visible');
 await page.screenshot({path:out+'/storage-upgrade.png'});
 fs.writeFileSync(out+'/storage-upgrade.json',JSON.stringify({result:'PASS',id,from:'3.5.0.8',to:'3.5.0.9',persistedSeedVerified:true,productPreserved:true,keys:Object.keys(stored),pinPreserved:true,positionsVisible:true,contentStorageBlocked:true,themeBridgeWorks:true,migrationInvokedInWorker:!normal,permissionGrantNotTested:true},null,2));
 console.log('PASS: actual Chromium profile upgrade, explicit worker migration, old pins/positions, restricted storage, authenticated official bridge.');
})().catch(e=>{console.error(e);fs.writeFileSync(out+'/storage-upgrade-error.txt',String(e.stack||e));process.exitCode=1;}).finally(async()=>{await context?.close();fs.rmSync(temp,{recursive:true,force:true});});
