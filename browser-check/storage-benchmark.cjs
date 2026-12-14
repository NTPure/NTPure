// Measure serialized payload bytes sent to storage.local.set per scroll save.
// This is a deterministic I/O benchmark, not browser RAM or battery profiling.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const count=200,now=Date.now(),url='https://example.com/articles/0';
const seed=()=>Object.fromEntries(Array.from({length:count},(_,i)=>{const u='https://example.com/articles/'+i;return [u,{url:u,title:'Article '+i+' — sample reading position',at:now-i*1000,position:{x:0,y:i*10,path:[],sx:0,sy:0}}];}));
const event=()=>({addListener(fn){this.handler=fn;},removeListener(){}});
async function measure(dir){
 const state={resumeEnabled:true,resumeScroll:true,resumePages:seed(),ntpureDestination:{mode:'app',official:'app'}},writes=[];
 const storage={
  get:async keys=>Object.fromEntries((keys==null?Object.keys(state):Array.isArray(keys)?keys:typeof keys==='string'?[keys]:Object.keys(keys)).map(k=>[k,state[k]])),
  set:async data=>{writes.push({keys:Object.keys(data),bytes:Buffer.byteLength(JSON.stringify(data))});Object.assign(state,structuredClone(data));},
  remove:async keys=>{for(const k of Array.isArray(keys)?keys:[keys])delete state[k];},
  getKeys:async()=>Object.keys(state),
  getBytesInUse:async()=>Buffer.byteLength(JSON.stringify(state)),
  setAccessLevel:async()=>{}
 };
 const chrome={
  runtime:{id:'test-id',getURL:p=>'chrome-extension://test-id/'+p,onInstalled:event(),onStartup:event(),onMessage:event()},
  tabs:{onActivated:event(),onUpdated:event(),onRemoved:event(),query:async()=>[],sendMessage:async()=>{},get:async()=>null},
  windows:{onFocusChanged:event(),getLastFocused:async()=>({id:1,focused:false})},
  idle:{onStateChanged:event(),queryState:async()=>'active'},
  permissions:{onRemoved:event(),contains:async()=>true},storage:{local:storage,onChanged:event()},scripting:{executeScript:async()=>{}}
 };
 const c=vm.createContext({chrome,URL,Date,Set,Map,setTimeout,clearTimeout,console,structuredClone,TextEncoder,TextDecoder});
 c.importScripts=(...files)=>files.forEach(f=>vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),c,{filename:f}));
 c.importScripts('background.js');await chrome.runtime.onStartup.handler?.();await vm.runInContext('queue',c);
 writes.length=0;
 const sender={id:'test-id',frameId:0,url,tab:{id:1,url,active:true,incognito:false}};
 for(let i=1;i<=20;i++){const r=await c.SenseScroll.capture({url,position:{x:0,y:1000+i}},sender);assert(r.ok,'capture failed at '+i);}
 return {writes: writes.length,bytes:writes.reduce((n,w)=>n+w.bytes,0),fullMapWrites:writes.filter(w=>w.keys.includes('resumePages')).length,keys:[...new Set(writes.flatMap(w=>w.keys))]};
}
(async()=>{const before=await measure('ext-test8'),after=await measure('ext');assert(after.fullMapWrites<before.fullMapWrites);assert(after.bytes<before.bytes);console.log(JSON.stringify({entries:count,scrollSamples:20,before,after,reductionPercent:Math.round(100*(1-after.bytes/before.bytes)*100)/100},null,2));})().catch(e=>{console.error(e);process.exitCode=1;});
