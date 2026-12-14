// Actual consent and update in an isolated, headed Chromium profile.
// No browser cache deletion, direct migration invocation, permission override, or production edits.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ntpure-actual-upgrade-')), dir=path.join(tmp,'extension'),profile=path.join(tmp,'profile');
const from=process.env.NTPURE_FROM||'8';assert(['7','8'].includes(from));
const out=path.resolve('browser-results/automatic-upgrade-'+from+'-to-9');fs.mkdirSync(out,{recursive:true});
const report={stages:[]}, note=(stage,data={})=>{report.stages.push({stage,...data});fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log(stage,data);};
let context;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const permission={permissions:['scripting'],origins:['https://*/*','http://*/*']};
const capture=(name)=>execFileSync('import',['-window','root',path.join(out,name+'.png')]);
async function workerReady(id,version,isNew){
 const end=Date.now()+30000;
 while(Date.now()<end){
  for(const w of context.serviceWorkers().filter(w=>w.url()==='chrome-extension://'+id+'/background.js')){
   try{
    const result=await Promise.race([w.evaluate(()=>({id:chrome.runtime.id,version:chrome.runtime.getManifest().version,store:typeof globalThis.RecallStore?.migrate})),pause(2000).then(()=>null)]);
    if(result?.id===id&&result.version===version&&result.store===(isNew?'function':'undefined'))return w;
   }catch{}
  }
  await pause(250);
 }
 throw Error('Worker not ready: '+version);
}
async function consent(buttonWord,name){
 // OCR the native browser dialog, then click its actual button on Xvfb.
 // The screenshot and OCR text are evidence; no blind keyboard acceptance.
 for(let i=0;i<20;i++){
  capture(name);
  const source=path.join(out,name+'.png'), dialog=path.join(out,name+'-dialog.png'), buttons=path.join(out,name+'-buttons.png');
  // Fixed Xvfb screen; crop the actual dialog and button row for OCR contrast.
  execFileSync('convert',[source,'-crop','456x222+416+78','+repage','-resize','300%','-colorspace','Gray',dialog]);
  execFileSync('convert',[source,'-crop','220x60+650+225','+repage','-resize','400%','-colorspace','Gray',buttons]);
  const all=execFileSync('tesseract',[dialog,'stdout','--psm','6'],{encoding:'utf8',stdio:['ignore','pipe','ignore']});
  const tsv=execFileSync('tesseract',[buttons,'stdout','--psm','11','tsv'],{encoding:'utf8',stdio:['ignore','pipe','ignore']});
  fs.writeFileSync(path.join(out,name+'.tsv'),all+'\n'+tsv);
  const lines=tsv.split('\n').map(s=>s.split('\t')).filter(a=>a.length===12&&a[0]==='5');
  if(/NTPure/i.test(all)&&/permissions/i.test(all)&&/read and change/i.test(all)){
   const button=lines.find(a=>buttonWord.test(a[11])&&+a[10]>=30);
   if(button){const x=650+Math.round((+button[6]+ +button[8]/2)/4),y=225+Math.round((+button[7]+ +button[9]/2)/4);note('native permission prompt',{button:button[11],x,y});execFileSync('xdotool',['mousemove',String(x),String(y),'click','1']);return;}
  }
  await pause(400);
 }
 throw Error('Could not identify native permission dialog button: '+buttonWord);
}
(async()=>{
 fs.cpSync('ext-test'+from,dir,{recursive:true});
 context=await chromium.launchPersistentContext(profile,{channel:'chromium',headless:false,ignoreDefaultArgs:['--disable-extensions'],args:['--enable-unsafe-extension-debugging','--window-size=1100,850','--window-position=0,0','--no-first-run']});
 const cdp=await context.browser().newBrowserCDPSession();
 const install=await cdp.send('Extensions.loadUnpacked',{path:dir});
 const id=install.id;assert.equal(id,'alneclhfofpbbhjjkahmemkojoichibj');note('CDP install Test '+from,{id});
 const popup=await context.newPage();await popup.goto('chrome-extension://'+id+'/popup.html');await popup.bringToFront();
 let worker=await workerReady(id,'3.5.0.'+from,false);
 assert.equal(await worker.evaluate(p=>chrome.permissions.contains(p),permission),false);
 await popup.locator('#smart-enabled').check();await popup.locator('#scroll-enabled').waitFor();
 await popup.waitForFunction(()=>!document.querySelector('#scroll-enabled').disabled);
 await popup.locator('#scroll-enabled').click();
 await consent(/^(allow|add)$/i,'consent');
 await popup.waitForFunction(async()=>document.querySelector('#scroll-enabled').checked&&!document.querySelector('#scroll-enabled').disabled,{},{timeout:15000});
 assert.equal(await worker.evaluate(p=>chrome.permissions.contains(p),permission),true);
 assert.equal((await worker.evaluate(()=>chrome.storage.local.get('resumeScroll'))).resumeScroll,true);
 note('Test '+from+' optional permission granted through UI');
 const seed=await worker.evaluate(async()=>{
  await queue;const now=Date.now(),pages={
   'https://example.com/article':{url:'https://example.com/article',title:'Migration article',at:now-10000,position:{x:0,y:321,path:[],sx:0,sy:0}},
   'https://example.org/products/item':{url:'https://example.org/products/item',title:'Migration product',at:now-20*86400000,pinned:true,position:{x:0,y:203,path:[],sx:0,sy:0},product:{colour:'Red',size:'Large'}}
  };
  await chrome.storage.local.set({resumePages:pages,quickAccessMode:'recall'});return pages;
 });
 assert.deepEqual((await worker.evaluate(()=>chrome.storage.local.get('resumePages'))).resumePages,seed);
 note('Pre-update records verified',{from:'3.5.0.'+from,to:'3.5.0.9'});
 await popup.close();fs.cpSync('ext',dir,{recursive:true,force:true});
 // Updating an extension installed through CDP (not command line) avoids temporary
 // command-line registration being disabled by developer reload.
 const updated=await cdp.send('Extensions.loadUnpacked',{path:dir});assert.equal(updated.id,id);note('CDP in-place update',{id});
 const page=await context.newPage();await page.goto('chrome-extension://'+id+'/action.html');
 await page.evaluate(()=>chrome.runtime.sendMessage('sense-widget-authorise-v1'));
 worker=await workerReady(id,'3.5.0.9',true);note('Test 9 worker executing');
 assert.equal(await worker.evaluate(p=>chrome.permissions.contains(p),permission),true,'permission did not survive upgrade');
 // No migration call; inspect state after onInstalled/startup queue settles.
 let state;
 for(let i=0;i<30;i++){
  state=await worker.evaluate(async()=>{await queue;return chrome.storage.local.get(null);});
  if(Object.values(state.resumePages||{}).length===2&&Object.values(state.resumePages).every(p=>p.slot))break;
  await pause(250);
 }
 assert.equal(state.resumeEnabled,true);assert.equal(state.resumeScroll,true);
 assert.equal(state.quickAccessMode,'recall');assert.equal(Object.keys(state.resumePages).length,2);
 for(const [url,entry] of Object.entries(seed)){
  const m=state.resumePages[url];assert(m?.slot);assert.equal(m.title,entry.title);assert.equal(m.at,entry.at);assert.equal(m.pinned,entry.pinned);assert(!m.position&&!m.product);
  assert.deepEqual(state['recallDetail:'+m.slot].position,entry.position);assert.deepEqual(state['recallDetail:'+m.slot].product,entry.product);
 }
 note('Automatic migration and retained permissions verified');
 // Actual permission revocation makes worker clear position/product details.
 assert.equal(await worker.evaluate(p=>chrome.permissions.remove(p),permission),true);
 for(let i=0;i<30;i++){state=await worker.evaluate(async()=>{await queue;return chrome.storage.local.get(null);});if(state.resumeScroll===false&&!Object.keys(state).some(k=>k.startsWith('recallDetail:')))break;await pause(250);}
 assert.equal(state.resumeScroll,false);assert(!Object.keys(state).some(k=>k.startsWith('recallDetail:')));assert.equal(Object.keys(state.resumePages).length,2);assert(state.resumePages['https://example.org/products/item'].pinned);
 note('Real permission revocation cleared details and retained pin');
 report.result='PASS';fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));
})().catch(e=>{report.result='FAIL';report.error=String(e.stack||e);fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.error(e);try{capture('failure')}catch{}process.exitCode=1;}).finally(async()=>{await context?.close();fs.rmSync(tmp,{recursive:true,force:true});});
