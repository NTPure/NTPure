'use strict';
// Node 20+. Run: NTPURE_EXT_DIR=/path/to/unpacked node --test recall-regression.cjs
// Loads the actual extension scripts; no npm dependencies, browsing or live profile.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = process.env.NTPURE_EXT_DIR || path.join(__dirname, '..');
const script = file => fs.readFileSync(path.join(root, file), 'utf8');
const sample = 'https://shop.test/products/shirt';
const now = 1800000000000, day = 86400000;
const entry = {url:sample, at:now, title:'Shirt', pinned:true, position:{x:0,y:12}, product:{size:'M'}};
const initial = () => ({resumePages:{[sample]:entry},resumeEnabled:true,resumeScroll:true,resumePending:null});
const pending = (tabId,at=now) => ({tabId,url:sample,at,position:entry.position});
const active = {id:17,url:sample,active:true,incognito:false,windowId:1,status:'complete',title:'Shirt'};

function event(){
  const handlers = new Set();
  return {
    addListener:f=>handlers.add(f), removeListener:f=>handlers.delete(f),
    dispatch:(...args)=>Promise.all([...handlers].map(f=>f(...args))),
    send:(message,sender)=>new Promise(resolve=>{
      for(const fn of handlers) if(fn(message,sender,resolve)===true) return;
      resolve(undefined);
    }), size:()=>handlers.size
  };
}
function browser(seed=initial(), tab=active){
  const state=structuredClone(seed), session={}, reads=[], writes=[], queue=[];
  let permission=true, time=now, next=0;
  const timers=new Map();
  const clock={
    Date:class extends Date { static now(){return time;} },
    setTimeout(fn,delay){timers.set(++next,{fn,at:time+delay});return next;},
    clearTimeout(id){timers.delete(id);}
  };
  function tick(ms){
    const end=time+ms;
    while(true){
      const job=[...timers].filter(([,j])=>j.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];
      if(!job)break;
      timers.delete(job[0]);time=job[1].at;job[1].fn();
    }
    time=end;
  }
  function storage(obj){
    return {
      async get(keys){
        keys=Array.isArray(keys)?keys:[keys];
        if(obj===state)reads.push(keys);
        return structuredClone(Object.fromEntries(keys.map(k=>[k,obj[k]])));
      },
      async set(changes){
        if(obj===state)writes.push({keys:Object.keys(changes),bytes:Buffer.byteLength(JSON.stringify(changes))});
        Object.assign(obj,structuredClone(changes));
      },
      async remove(keys){keys.forEach(k=>delete obj[k]);}
    };
  }
  const chrome={
    tabs:{onUpdated:event(),onActivated:event(),onRemoved:event(),query:async()=>[tab]},
    storage:{local:storage(state),session:storage(session),onChanged:event()},
    idle:{onStateChanged:event(),queryState:async()=>'active'},
    windows:{onFocusChanged:event(),getLastFocused:async()=>({id:1,focused:true})},
    permissions:{contains:async()=>permission,remove:async()=>{permission=false;return true;},onRemoved:event()},
    runtime:{id:'example',getURL:k=>'chrome-extension://example/'+k,onMessage:event(),onInstalled:event(),onStartup:event()},
    scripting:{executeScript:async()=>{}}
  };
  const sender={id:chrome.runtime.id,tab,url:tab.url,frameId:0};
  const popup={id:chrome.runtime.id,url:chrome.runtime.getURL('popup.html')};
  const send=(m,s=popup)=>chrome.runtime.onMessage.send(m,s);
  const context=vm.createContext({chrome,URL,console,...clock,importScripts:(...files)=>files.forEach(load)});
  function load(file){vm.runInContext(script(file),context,{filename:file});}
  load('background.js');
  function content(){
    function surface(){
      const listeners=new Map();
      return {
        addEventListener(key,fn){if(!listeners.has(key))listeners.set(key,new Set());listeners.get(key).add(fn);},
        removeEventListener(key,fn){listeners.get(key)?.delete(fn);},
        fire(key,target=this){for(const f of listeners.get(key)||[])f({target});},
        count(){return [...listeners.values()].reduce((sum,set)=>sum+set.size,0);}
      };
    }
    const win=surface(), doc=surface(), messages=[];
    win.top=win;doc.visibilityState='visible';doc.documentElement={};
    const contentChrome={
      storage:chrome.storage,
      runtime:{id:chrome.runtime.id,onMessage:event(),sendMessage:m=>{
        messages.push(m);const response=send(m,sender);queue.push(response);return response;
      }}
    };
    const world=vm.createContext({chrome:contentChrome,document:doc,window:win,location:{href:tab.url},scrollX:0,scrollY:0,...clock});
    vm.runInContext(script('resume-scroll.js'),world,{filename:'resume-scroll.js'});
    return {
      scroll(y){world.scrollY=y;doc.fire('scroll');},
      hide(){doc.visibilityState='hidden';doc.fire('visibilitychange');win.fire('pagehide');},
      count:()=>doc.count()+win.count()+contentChrome.runtime.onMessage.size()+chrome.storage.onChanged.size(),
      messages, drain:()=>Promise.all(queue.splice(0))
    };
  }
  return {state,chrome,reads,writes,send,sender,content,tick,policy:context.SenseResume,
    permitted:()=>permission,timers:()=>timers.size,close:id=>chrome.tabs.onRemoved.dispatch(id)};
}

test('sensitive paths, fragment routes, credentials and malformed encodings are rejected',()=>{
  const {policy}=browser();
  for(const route of ['/login','/payments','/verify-email','/account/verify','/checkout','/order?token=test',
    '/#/payment','/profile#/login','/#/verify-email','/#!account/verify?next=home','/#!%2Fsign-in',
    '/app#/user/checkout;step=2','/app#/oauth2/redirect','/app#/ACCOUNT/verify','/app#%2Fconfirm%2Demail',
    '/app#/home?otp=sample','/app#access_token=test','/app#%E0%A4']){
    assert.equal(policy.pageURL('https://example.test'+route),null,route);
  }
  for(const route of ['/story/how-to-login','/app#/stories/login-guide','/app#/items/123?size=M','/article#section-3','/app#/search?q=checkout']){
    const url='https://example.test'+route;assert.equal(policy.pageURL(url)?.href,url,route);
  }
});

test('upgrade prunes newly excluded pins, preserving safe history, position and product',async()=>{
  const bad='https://example.test/#/verify-email';
  const seed=initial();seed.resumePages[bad]={...entry,url:bad};
  const b=browser(seed,{...active,incognito:true});
  await b.chrome.runtime.onInstalled.dispatch();
  assert.deepEqual(b.state.resumePages,{[sample]:entry});
  assert.equal(b.state.resumePending,null);
});

test('history cap, 14-day expiry, archived pins and distinct product variants',()=>{
  const {policy}=browser(), pages=history();
  const expired='https://news.test/old';
  pages[expired]={url:expired,at:now-14*day};pages[sample]={...entry,at:now-100*day};
  for(let i=200;i<205;i++){const url='https://news.test/a'+i;pages[url]={url,at:now-i};}
  const clean=policy.prune(pages);
  assert.equal(Object.keys(clean).length,201);assert.ok(clean[sample].pinned);assert.ok(!clean[expired]);
  assert.notEqual(policy.identity(sample+'?size=L'),policy.identity(sample+'?size=M'));
  assert.equal(policy.identity(sample+'?utm_source=test'),sample);
});

test('cold close batches tab IDs, purges expired pending entries, preserves another live tab',async()=>{
  const b=browser({...initial(),resumePending:{5:pending(5),6:pending(6),7:pending(7),8:pending(8,now-31000)}});
  await Promise.all([b.close(5),b.close(7)]);
  assert.deepEqual(b.state.resumePending,{'6':pending(6)});
  assert.equal(b.reads.length,1);assert.equal(b.writes.length,1);
  await b.close(99);assert.equal(b.writes.length,1);
  await b.close(6);assert.equal(b.state.resumePending,null);
  assert.ok(!b.reads.flat().includes('resumePages'));assert.ok(!b.writes.flatMap(w=>w.keys).includes('resumePages'));
});

test('legacy pending shape and known-disabled fast path',async()=>{
  const b=browser({...initial(),resumePending:pending(17)});
  await b.close(17);assert.equal(b.state.resumePending,null);
  const disabled=browser({});await disabled.close(77);await disabled.close(78);
  assert.equal(disabled.reads.length,1);assert.equal(disabled.writes.length,0);
});

function history(){
  const pages={[sample]:entry};
  for(let i=0;i<200;i++){
    const url='https://news.test/a'+i;
    pages[url]={url,at:now-i,title:'A'.repeat(140)};
  }
  return pages;
}

test('ten rapid scroll events on 201 pages produce a single latest-value write',async t=>{
  const b=browser({...initial(),resumePages:history()}), c=b.content();
  for(let i=1;i<=10;i++){c.scroll(i);b.tick(100);}
  b.tick(500);await c.drain();
  t.diagnostic('writes: '+b.writes.length+', serialized JSON bytes: '+b.writes.reduce((n,w)=>n+w.bytes,0));
  assert.equal(b.state.resumePages[sample].position.y,10);
  assert.equal(b.writes.length,1);assert.equal(c.messages.length,1);assert.equal(b.timers(),0);
  c.scroll(10);b.tick(500);await c.drain();assert.equal(b.writes.length,1);
});

test('sustained scroll checkpoints; visibility and pagehide share one final flush',async()=>{
  const b=browser(), c=b.content();
  for(let i=1;i<=55;i++){c.scroll(i);b.tick(100);}
  c.hide();b.tick(3000);await c.drain();
  assert.deepEqual(c.messages.map(m=>m.position.y),[24,48,55]);
  assert.equal(c.messages.at(-1).final,true);assert.equal(b.timers(),0);
  assert.equal(b.state.resumePages[sample].position.y,55);
});

test('disabling scroll cancels a pending burst, releases listeners, clears product/position, requests permission removal',async()=>{
  const b=browser(),c=b.content();
  c.scroll(135);
  const result=await b.send({type:'sense-set-scroll',enabled:false});assert.ok(result.ok);
  await b.chrome.storage.onChanged.dispatch({resumeScroll:{newValue:false}},'local');
  b.tick(3000);await c.drain();
  assert.equal(c.messages.length,0);assert.equal(c.count(),0);assert.equal(b.timers(),0);
  assert.equal(b.state.resumePages[sample].position,undefined);
  assert.equal(b.state.resumePages[sample].product,undefined);
  assert.equal(b.permitted(),false);assert.ok(b.state.resumePages[sample].pinned);
});

test('fresh install, incognito, untrusted sender and disabled Recall remain private',async()=>{
  const fresh=browser({});await fresh.chrome.tabs.onActivated.dispatch();assert.equal(fresh.state.resumePages,undefined);
  const privateTab=browser({resumeEnabled:true},{...active,incognito:true});
  await privateTab.chrome.tabs.onActivated.dispatch();assert.equal(privateTab.state.resumePages,undefined);
  const b=browser();
  assert.ok((await b.send({type:'sense-set-resume',enabled:false},b.sender)).error);
  assert.ok(b.state.resumeEnabled);
  assert.ok((await b.send({type:'sense-set-resume',enabled:false})).ok);
  assert.deepEqual(b.state.resumePages,{});assert.equal(b.state.resumePending,null);
  assert.equal(b.state.resumeScroll,false);assert.equal(b.permitted(),false);
  const stale=await b.send({type:'sense-scroll-position-v1',url:sample,position:{x:0,y:402},final:true},b.sender);
  assert.equal(stale.ok,false);assert.deepEqual(b.state.resumePages,{});
});
