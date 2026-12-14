// Real Chromium: install previous candidate, seed synthetic saved history,
// then reopen the same persistent browser profile with the upgraded extension.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const oldExt=path.resolve('ext-test8'),newExt=path.resolve('ext');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'ntpure-upgrade-')), dir=path.join(temp,'extension'),profile=path.join(temp,'profile');
const out=path.resolve('browser-results');fs.mkdirSync(out,{recursive:true});
let context;
const launch=async()=>chromium.launchPersistentContext(profile,{channel:'chromium',headless:true,args:['--disable-extensions-except='+dir,'--load-extension='+dir]});
const getWorker=async c=>c.serviceWorkers()[0]||c.waitForEvent('serviceworker',{timeout:20000});
const fixture='<html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="application-version" content="3.5"></head><body><main><button id="open-settings" style="width:48px;height:48px"><svg viewBox="0 0 24 24"></svg></button></main></body></html>';
(async()=>{
 fs.cpSync(oldExt,dir,{recursive:true});context=await launch();
 let worker=await getWorker(context);const id=new URL(worker.url()).host;
 const seed=await worker.evaluate(async()=>{
  const now=Date.now(),url='https://example.com/article',pin='https://example.org/products/item',pages={
   [url]:{url,title:'Migration article',at:now-10000,position:{x:0,y:321,path:[],sx:0,sy:0}},
   [pin]:{url:pin,title:'Migration product',at:now-20*86400000,pinned:true,position:{x:0,y:203,path:[],sx:0,sy:0},product:{colour:'Red',size:'Large'}}
  };
  await chrome.storage.local.set({resumePages:pages,resumeEnabled:true,resumeScroll:false,quickAccessMode:'recall',ntpureDestination:{mode:'app',official:'app'},ntpureToolbarAppearance:{theme:'dark',reduced:false}});
  return {pages,id:chrome.runtime.id};
 });
 assert.equal(seed.id,id);await context.close();context=null;
 fs.rmSync(dir,{recursive:true,force:true});fs.cpSync(newExt,dir,{recursive:true});
 context=await launch();worker=await getWorker(context);assert.equal(new URL(worker.url()).host,id,'extension ID changed');
 // Unpacked extensions can retain the previous registered worker script in a
 // persisted profile. Reload the unpacked extension as Chrome's reload button does.
 const replacement=context.waitForEvent('serviceworker',{predicate:w=>w!==worker&&new URL(w.url()).host===id,timeout:20000});
 await worker.evaluate(()=>chrome.runtime.reload()).catch(()=>{});
 worker=await replacement;
 const runtime=await worker.evaluate(()=>({version:chrome.runtime.getManifest().version,store:typeof globalThis.RecallStore}));
 assert.equal(runtime.version,'3.5.0.9');assert.equal(runtime.store,'object','upgraded worker did not load RecallStore');
 // Optional website permissions require a real user consent prompt. Do not
 // bypass it in this headless test. Invoke migration on the same persisted
 // synthetic legacy records, then enable the display flag only to inspect UI.
 await worker.evaluate(async()=>{await queue;await globalThis.RecallStore.migrate();await chrome.storage.local.set({resumeScroll:true});});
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
 assert(!stored.resumePages['https://example.com/article'].position,'position was not split from metadata');
 await page.screenshot({path:out+'/storage-upgrade.png'});
 fs.writeFileSync(out+'/storage-upgrade.json',JSON.stringify({result:'PASS',id,keys:Object.keys(stored),pinPreserved:true,positionsVisible:true,contentStorageBlocked:true,themeBridgeWorks:true,migrationInvokedInWorker:true,permissionGrantNotTested:true},null,2));
 console.log('PASS: actual Chromium profile upgrade, explicit worker migration, old pins/positions, restricted storage, authenticated official bridge.');
})().catch(e=>{console.error(e);fs.writeFileSync(out+'/storage-upgrade-error.txt',String(e.stack||e));process.exitCode=1;}).finally(async()=>{await context?.close();fs.rmSync(temp,{recursive:true,force:true});});
