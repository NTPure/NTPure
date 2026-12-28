const api=chrome; let queue=Promise.resolve(),scrollCache=false,recallCache=null,lastForeground=null;
// Only the worker owns the index. Persist fingerprints across suspension.
const ShortcutIndex=(()=>{
 const key='recallShortcutKeys',encoder=new TextEncoder();
 let keys=null;
 async function fingerprint(url){
  const bytes=await crypto.subtle.digest('SHA-256',encoder.encode(url));
  return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
 }
 async function load(){
  if(!keys)keys=new Set((await api.storage.local.get(key))[key]||[]);
  return keys;
 }
 async function replace(urls){
  if(!Array.isArray(urls)||urls.length>2160||urls.some(u=>typeof u!=='string'||u.length>4096))return {ok:false};
  if((await api.storage.local.get('resumeEnabled')).resumeEnabled!==true)return {ok:false};
  const valid=new Set();
  for(const raw of urls){const u=SenseResume.pageURL(raw);if(u)valid.add(u.href);}
  const next=new Set(await Promise.all([...valid].map(fingerprint))),old=await load();
  if(next.size!==old.size||[...next].some(k=>!old.has(k))){
   await api.storage.local.set({[key]:[...next]});keys=next;
  }
  return {ok:true};
 }
 async function skip(raw){
  const u=SenseResume.pageURL(raw);if(!u)return false;
  const set=await load();
  return set.size>0&&set.has(await fingerprint(u.href))&&!await RecallStore.pinned(u.href);
 }
 return {replace,skip,reset(){keys=new Set();},key};
})();
// Session-only suppression stops a removed page reappearing merely because the
// extension samples the same foreground tab. Explicit navigation allows it again.
let removedCache;
async function removedPages(){
 if(!removedCache){let entries=[];try{entries=(await api.storage.session?.get('recallRemoved'))?.recallRemoved||[];}catch{}
 removedCache=new Set(Array.isArray(entries)?entries.slice(-200):[]);}
 return removedCache;
}
async function persistRemoved(set){try{await api.storage.session?.set({recallRemoved:[...set]});}catch{}}
async function forgetRemoved(id){if(!id)return;const set=await removedPages();if(set.delete(id))await persistRemoved(set);}
function enqueue(fn){queue=queue.catch(()=>{}).then(fn);return queue;}
// Preserve pinned records when storage is full; discard only oldest ordinary
// entries if necessary. A session warning remains visible even if local is full.
let storageWarning=null;
async function reportStorageWarning(message){
 if(storageWarning===message)return;
 storageWarning=message;
 try{if(api.storage.session?.set)await api.storage.session.set({recallStorageWarning:message});else await api.storage.local.set({recallStorageWarning:message});}catch{}
}
function persistRecallPages(pages,extra={}){return RecallStore.save(pages,extra,scrollCache);}
// Title changes are metadata, not new visits. Update a saved exact URL at
// most once per burst; never recapture foreground history merely for a title.
const pendingTitles=new Map();
function flushTitle(id){
 const item=pendingTitles.get(id);if(!item)return;
 clearTimeout(item.timer);pendingTitles.delete(id);
 return enqueue(async()=>{
  if(recallCache===false)return;
  const {resumeEnabled,resumePages={},[NTPureDestination.KEY]:destination}=await RecallStore.read(['resumeEnabled',NTPureDestination.KEY]);
  if(resumeEnabled!==true||NTPureDestination.isSelected(item.tab.url,destination))return;
  try{
   const w=await api.windows.getLastFocused();
   if(!w.focused||w.id!==item.tab.windowId||await api.idle.queryState(60)!=='active')return;
  }catch{return;}
  const key=SenseResume.identity(item.tab.url),entry=key&&resumePages[key];
  if(!entry||await ShortcutIndex.skip(item.tab.url)||entry.url!==item.tab.url||!SenseResume.valid(entry)||entry.at>item.at)return;
  const title=String(item.tab.title||'').trim().slice(0,160);
  if(title&&title!==entry.title)await persistRecallPages({...resumePages,[key]:{...entry,title}});
 }).catch(()=>{});
}
function scheduleTitle(id,tab,title){
 if(recallCache===false||!SenseResume.pageURL(tab.url)||typeof title!=='string')return;
 const old=pendingTitles.get(id);
 if(old&&old.tab.url!==tab.url)flushTitle(id);
 else if(old)clearTimeout(old.timer);
 if(!pendingTitles.has(id)&&pendingTitles.size>=16)flushTitle(pendingTitles.keys().next().value);
 const at=Date.now(),started=old?.tab.url===tab.url?old.started:at;
 pendingTitles.set(id,{tab:{...tab,title},at,started,timer:setTimeout(()=>flushTitle(id),Math.max(0,Math.min(1000,2000-(at-started))))});
}
function flushTitles(){for(const id of [...pendingTitles.keys()])flushTitle(id);}
function clearTitles(){for(const item of pendingTitles.values())clearTimeout(item.timer);pendingTitles.clear();}
async function collect(reason,navigation=null){
 const now=Date.now();
 const {resumeEnabled,resumePages={},resumeScroll,[NTPureDestination.KEY]:destination}=await RecallStore.read(['resumeEnabled','resumeScroll',NTPureDestination.KEY]);
 recallCache=resumeEnabled===true;scrollCache=!!(recallCache&&resumeScroll);
 if(!recallCache){lastForeground=null;return;}
 const isDestination=raw=>NTPureDestination.isSelected(raw,destination);
 let idle='unknown',focus='unknown',resumeTab=null,focusedWindowId=null;
 try{idle=await api.idle.queryState(60);}catch{}
 try{
  const w=await api.windows.getLastFocused();focusedWindowId=w.id;focus=w.focused?'focused':'unfocused';
  if(w.focused&&idle==='active'){
   const [t]=await api.tabs.query({active:true,windowId:w.id});
   if(t&&t.incognito===false&&SenseResume.pageURL(t.url)&&!isDestination(t.url))resumeTab=t;
  }
 }catch{}
 if(resumeTab&&await ShortcutIndex.skip(resumeTab.url))resumeTab=null;
 let pages=SenseResume.prune(resumePages,now);
 const removed=await removedPages();
 // Preserve the foreground navigation snapshot if the active tab has already changed.
 if(navigation&&!isDestination(navigation.tab.url)&&navigation.tab.active===true&&navigation.tab.incognito===false&&focus==='focused'&&navigation.tab.windowId===focusedWindowId&&idle==='active'){
  const u=SenseResume.pageURL(navigation.tab.url),prior=u&&pages[SenseResume.identity(u.href)];
  if(u&&(navigation.tab.url===resumeTab?.url||!await ShortcutIndex.skip(navigation.tab.url))&&!removed.has(SenseResume.identity(navigation.tab.url))&&(!prior||prior.at<=navigation.at))pages=SenseResume.rememberPruned(pages,navigation.tab,navigation.at);
 }
 if(resumeTab&&reason==='tab activated')await forgetRemoved(SenseResume.identity(resumeTab.url));
 const foreground=resumeTab?resumeTab.id+'|'+resumeTab.url:null;
 const ambient=reason==='ambient';
 // Focus/idle notifications are not new visits unless the foreground actually changed.
 if(resumeTab&&(!ambient||foreground!==lastForeground)){
  const id=SenseResume.identity(resumeTab.url);if(!removed.has(id))pages=SenseResume.rememberPruned(pages,resumeTab,now);
 }
 lastForeground=foreground;
 if(!SenseResume.samePages(pages,resumePages))await persistRecallPages(pages);
 if(scrollCache&&resumeTab&&resumeTab.status!=='loading'){const loaded=await SenseScroll.loaded(resumeTab);if(loaded&&resumeTab.status==='complete')return {id:resumeTab.id,url:resumeTab.url};}
}
function run(reason,navigation=null){if(recallCache===false)return Promise.resolve();return enqueue(()=>collect(reason,navigation));}
function listen(event,fn){try{event?.addListener(fn);}catch(e){console.warn(e);}}
listen(api.tabs.onActivated,()=>{flushTitles();return run('tab activated');});
listen(api.tabs.onUpdated,(id,c,t)=>{
 if(c.url||c.status==='loading')SenseScroll.forget(id);
 // Background and private tab activity must not repeatedly refresh the foreground entry.
 const active=t?.active===true&&t.incognito===false;
 const at=Date.now();
 if(c.url||c.status==='loading'||c.status==='complete')flushTitle(id);
 if(active&&c.title&&!c.url&&c.status!=='complete'&&c.status!=='loading')scheduleTitle(id,t,c.title);
 const task=recallCache!==false&&c.url&&t?.active!==false&&t?.incognito===false?enqueue(async()=>{await forgetRemoved(SenseResume.identity(c.url));if(recallCache!==false)return collect('navigation',active?{tab:{...t,url:c.url},at}:null);})
  :active&&c.status==='complete'?run('page ready',{tab:t,at}):undefined;
 if(c.status==='complete'&&t&&t.incognito===false&&(scrollCache||recallCache===null)){
  // The collection may already have handled this exact completed tab.
  enqueue(async()=>{const done=await Promise.resolve(task).catch(()=>null);
   if(recallCache===null){
    const {resumeEnabled,resumeScroll}=await api.storage.local.get(['resumeEnabled','resumeScroll']);
    recallCache=resumeEnabled===true;scrollCache=!!(recallCache&&resumeScroll);
   }
   if(scrollCache&&(done?.id!==id||done?.url!==t.url))await SenseScroll.loaded(t);
  });
 }
 return task;
});
// Closing an unrelated tab is not a foreground visit. Active-tab closures are
// followed by onActivated (or a window focus change). Batch pending-position cleanup.
const closedTabs=new Set();let closeQueued=false;
listen(api.tabs.onRemoved,id=>{
 flushTitle(id);SenseScroll.forget(id);
 if(!scrollCache&&recallCache!==null)return;
 closedTabs.add(id);
 if(!closeQueued){closeQueued=true;return enqueue(async()=>{
  const ids=[...closedTabs];closedTabs.clear();closeQueued=false;
  // A tab close may be the first event to wake a suspended worker. Read
  // only the small flags and pending map, never the full page history.
  if(recallCache===null){
   const snapshot=await api.storage.local.get(['resumeEnabled','resumeScroll','resumePending']);
   recallCache=snapshot.resumeEnabled===true;scrollCache=!!(recallCache&&snapshot.resumeScroll);
   await SenseScroll.removePendingMany(ids,snapshot);
  }else if(scrollCache)await SenseScroll.removePendingMany(ids);
 }).catch(()=>{});}
});
let ambientQueued=false;
function ambient(){
 if(recallCache===false||ambientQueued)return;
 ambientQueued=true;
 return enqueue(()=>{ambientQueued=false;return collect('ambient');});
}
listen(api.windows?.onFocusChanged,ambient);
listen(api.idle?.onStateChanged,ambient);

// Remove retired statistics on upgrade/startup without touching Recall or appearance.
function start(){
 return enqueue(async()=>{
  await api.storage.local.remove(['sense','senseEnabled']);
  const {resumeEnabled,resumeScroll}=await api.storage.local.get(['resumeEnabled','resumeScroll']);
  lastForeground=null;recallCache=resumeEnabled===true;scrollCache=!!(recallCache&&resumeScroll);
  await api.storage.local.remove(['resumePending']);
  if(scrollCache){
   const permitted=await SenseScroll.granted();
   if(permitted===true)await RecallStore.migrate();
   else if(permitted===false){await SenseScroll.clear();scrollCache=false;}
  }
  if(recallCache)await collect('startup');
 });
}
listen(api.permissions?.onRemoved,()=>enqueue(async()=>{const {resumeScroll}=await api.storage.local.get('resumeScroll');if(resumeScroll&&(await SenseScroll.granted())===false){scrollCache=false;await SenseScroll.clear();}}));
// Only the destination preference changes. Reads also normalize before this event.
listen(api.runtime.onInstalled,async details=>{
 try{
  if(details.reason==='install'||details.reason==='update'){
   const d=NTPureDestination, saved=(await api.storage.local.get(d.KEY))[d.KEY];
   const next=d.normalize(saved);
   if(saved?.mode!==next.mode||saved.official!==next.official||saved.custom!==next.custom)
    await api.storage.local.set({[d.KEY]:next});
  }
 }catch{console.warn('NTPure: could not save the new tab preference.');}
 return start();
});
listen(api.runtime.onStartup,start);
// The user-triggered website initialization can take seconds. Keep it outside
// the serialized Recall writes so ordinary browsing and scroll saves can proceed.
async function deliverShortcut(message){
 const home=NTPureDestination.APP;
 const tabs=await api.tabs.query({});
 let tab=tabs.find(t=>t.incognito===false&&(t.url===home||t.url===home+'index.html'));
 if(!tab)tab=await api.tabs.create({url:home,active:true});
 if(tab?.incognito!==false)throw Error('Open NTPure in a normal tab and try saving again.');
 for(let i=0;i<16;i++){
  try{const result=await api.tabs.sendMessage(tab.id,message,{frameId:0});if(result){await api.tabs.update(tab.id,{active:true});return result;}}catch{}
  await new Promise(resolve=>setTimeout(resolve,250));
 }
 throw Error('Open NTPure and try saving again.');
}
async function canSet(sender){
 if(sender?.id!==api.runtime.id||sender.tab&&sender.tab.incognito!==false)return false;
 try{
  if(sender.url===api.runtime.getURL('popup.html')){
   const tab=await NTPureManagement.normalTab();
   return !!tab&&(!sender.tab||sender.tab.id===tab.id);
  }
  return authorisedDashboard(sender); // Public pages cannot change recording preferences.
 }catch{return false;}
}
listen(api.runtime.onMessage,(m,sender,reply)=>{
 if(m?.type==='sense-product-v1'){
  enqueue(()=>SenseScroll.captureProduct(m,sender)).then(reply,()=>reply({ok:false}));return true;
 }
 if(m?.type==='sense-scroll-position-v1'){
  enqueue(()=>SenseScroll.capture(m,sender)).then(reply,()=>reply({ok:false}));return true;
 }
 const management=['ntpure-recall-remove-group','ntpure-recall-action','sense-resume-open','sense-set-scroll','ntpure-set-quick-access','sense-set-resume'];
 if(m!=='refresh'&&!management.includes(m?.type))return;
 canSet(sender).then(allowed=>{
  if(!allowed){reply({error:'Not authorised'});return;}
  handleManagement(m,sender,reply);
 },()=>reply({error:'Not authorised'}));
 return true;
});
function handleManagement(m,sender,reply){
 if(m?.type==='ntpure-recall-remove-group'){
  if(typeof m.host!=='string'||!Array.isArray(m.urls)||m.urls.length<1||m.urls.length>200||m.urls.some(url=>typeof url!=='string'||url.length>4096)){reply({error:'Not authorised'});return;}
  enqueue(async()=>{
   const {resumeEnabled,resumePages,resumePending}=await RecallStore.read(['resumeEnabled','resumePending']);
   if(!resumeEnabled)throw Error('Recall is off.');
   const wanted=new Set(m.urls),pages={...resumePages},ids=new Set();
   // Recheck the current records inside the queue: pins added after the
   // confirmation, other websites, and newly saved URLs must be preserved.
   const pinned=new Set(Object.values(pages).filter(p=>p?.pinned===true).map(p=>SenseResume.identity(p.url)));
   for(const [id,entry] of Object.entries(pages)){
    if(!entry||entry.pinned||!wanted.has(entry.url))continue;
    const url=SenseResume.pageURL(entry.url),identity=SenseResume.identity(entry.url);
    if(!url||!identity||pinned.has(identity)||SenseResume.hostKey(url.hostname)!==m.host)continue;
    delete pages[id];ids.add(identity);
   }
   if(!ids.size)return {ok:true};
   const pending=SenseScroll.withoutPagesPending(resumePending,ids);
   await RecallStore.saveDeletion(pages,{resumePending:pending});
   const removed=await removedPages();
   for(const id of ids)removed.add(id);
   while(removed.size>200)removed.delete(removed.values().next().value);
   await persistRemoved(removed);await reportStorageWarning('');
   return {ok:true};
  }).then(reply,e=>reply({error:e.message||'Could not delete saved pages'}));return true;
 }
 if(m?.type==='ntpure-recall-action'){
  if(!['pin','unpin','remove','shortcut'].includes(m.action)){reply({error:'Not authorised'});return;}
  enqueue(async()=>{
   const {resumeEnabled,resumePages={},resumePending}=await RecallStore.read(['resumeEnabled','resumePending']);
   const id=SenseResume.identity(m.url),pages=SenseResume.prune(resumePages),entry=id&&pages[id];
   if(!resumeEnabled||!entry||entry.url!==m.url)throw Error('This page is no longer saved.');
   if(m.action==='shortcut'){
    // Only a chosen URL and title are passed to the official home page.
    const message={type:'ntpure-save-recall-shortcut',url:entry.url,title:entry.title||SenseResume.fallback(entry)};
    if(sender.tab?.id!=null&&sender.frameId>0)return {ok:true,shortcut:message};
    return {handoff:message};
   }
   if(m.action==='remove'){
    delete pages[id];const removed=await removedPages();removed.add(id);if(removed.size>200)removed.delete(removed.values().next().value);await persistRemoved(removed);
    const pending=SenseScroll.withoutPagePending(resumePending,id);
    await persistRecallPages(pages,{resumePending:pending});
    await reportStorageWarning('');
   }else{
    const {pinned,...rest}=entry;pages[id]=m.action==='pin'?{...rest,pinned:true}:rest;
    await persistRecallPages(SenseResume.prune(pages));
   }
   return {ok:true};
  }).then(result=>result.handoff?deliverShortcut(result.handoff):result).then(reply,e=>reply({error:e.message}));return true;
 }
 if(m?.type==='sense-resume-open'){
  enqueue(()=>SenseScroll.open(m.url)).then(reply,e=>reply({error:e.message}));return true;
 }
 if(m?.type==='sense-set-scroll'){
  if(typeof m.enabled!=='boolean'){reply({error:'Not authorised'});return;}
  enqueue(async()=>{
   if(!m.enabled){scrollCache=false;await SenseScroll.clear();return;}
   const {resumeEnabled}=await api.storage.local.get('resumeEnabled');
   if(!resumeEnabled||!await SenseScroll.granted())throw Error('Permission unavailable');
   await api.storage.local.set({resumeScroll:true});scrollCache=true;await RecallStore.migrate();await collect('Scroll memory enabled');
  }).then(()=>reply({ok:true}),e=>reply({error:e.message}));return true;
 }
 if(m?.type==='ntpure-set-quick-access'){
  if(!['menu','recall'].includes(m.mode)){reply({error:'Not authorised'});return;}
  enqueue(async()=>{await api.storage.local.set({quickAccessMode:m.mode});await notifyMenuChange();}).then(()=>reply({ok:true}),e=>reply({error:e.message}));return true;
 }
 if(m?.type==='sense-set-resume'){
  if(typeof m.enabled!=='boolean'){reply({error:'Not authorised'});return;}
  enqueue(async()=>{
   if(m.enabled)await api.storage.local.set({resumeEnabled:true});else {await SenseScroll.clear(true);ShortcutIndex.reset();}
   recallCache=m.enabled;lastForeground=null;await notifyMenuChange();
   if(m.enabled)await collect('Recall enabled');else{clearTitles();await reportStorageWarning('');scrollCache=false;(await removedPages()).clear();await persistRemoved(removedCache);}
  }).then(()=>reply({ok:true}),e=>reply({error:e.message}));return true;
 }
 if(m==='refresh'){run(m).then(()=>reply({ok:true}),e=>reply({error:e.message}));return true;}
}
