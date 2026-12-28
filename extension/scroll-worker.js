/* Optional scroll restoration, using temporary page scripts only after opt-in. */
globalThis.SenseScroll=(()=>{
 const permission={permissions:['scripting'],origins:['https://*/*','http://*/*']};
 const injected=new Map();
 const forget=id=>injected.delete(id);
 function pendingMap(raw,now=Date.now()){
  const entries=Number.isInteger(raw?.tabId)?[[String(raw.tabId),raw]]:Object.entries(raw||{});
  return Object.fromEntries(entries.filter(([key,p])=>p&&String(p.tabId)===key&&Number.isInteger(p.tabId)&&Number.isFinite(p.at)&&now-p.at>=-60000&&now-p.at<30000&&SenseResume.pageURL(p.url)&&position(p.position)).sort((a,b)=>b[1].at-a[1].at).slice(0,16));
 }
 const pendingValue=map=>Object.keys(map).length?map:null;
 async function removePendingMany(tabIds,snapshot){
  const {resumePending}=snapshot??await chrome.storage.local.get('resumePending'),map=pendingMap(resumePending);
  for(const id of tabIds)delete map[id];const next=pendingValue(map);
  if(JSON.stringify(next)!==JSON.stringify(resumePending??null))await chrome.storage.local.set({resumePending:next});
 }
 const removePending=tabId=>removePendingMany([tabId]);
 function withoutPagesPending(raw,ids){const map=pendingMap(raw);for(const [k,p] of Object.entries(map))if(ids.has(SenseResume.identity(p.url)))delete map[k];return pendingValue(map);}
 function withoutPagePending(raw,id){return withoutPagesPending(raw,new Set([id]));}
 function position(p){
  if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.y<0||p.x>1e8||p.y>1e8)return null;
  const path=Array.isArray(p.path)&&p.path.length<=40&&p.path.every(x=>Number.isInteger(x)&&x>=0&&x<10000)?p.path:[];
  const n=v=>Number.isFinite(v)&&v>=0&&v<=1e8?Math.round(v):0;
  return {x:n(p.x),y:n(p.y),path,sx:n(p.sx),sy:n(p.sy)};
 }
 async function granted(){try{return await chrome.permissions.contains(permission);}catch{return null;}}
 async function inject(tab,destination){
  if(!Number.isInteger(tab?.id)||tab.incognito!==false||!SenseResume.pageURL(tab.url)||NTPureDestination.isSelected(tab.url,destination)||!await granted())return false;
  if(injected.get(tab.id)===tab.url)return true;
  try{await chrome.scripting.executeScript({target:{tabId:tab.id},files:['resume-scroll.js','resume-product.js']});injected.set(tab.id,tab.url);if(injected.size>200)injected.delete(injected.keys().next().value);return true;}catch{return false;}
 }
 async function capture(msg,sender){
  if(sender?.id!==chrome.runtime.id||sender.frameId!==0||sender.tab?.incognito!==false||msg.url!==sender.url||!SenseResume.pageURL(msg.url))return {ok:false};
  // Reject stale/background updates before reading the entire Recall history.
  if(!msg.final&&(sender.tab.active!==true||sender.tab.url!==msg.url))return {ok:false};
  const p=position(msg.position);if(!p)return {ok:false};
  return RecallStore.update(msg.url,'position',p,sender.tab.id);
 }
 async function captureProduct(msg,sender){
  if(sender?.id!==chrome.runtime.id||sender.frameId!==0||sender.tab?.incognito!==false||sender.tab?.active!==true||msg.url!==sender.url||msg.url!==sender.tab.url||!SenseResume.pageURL(msg.url))return {ok:false};
  return RecallStore.update(msg.url,'product',SenseResume.cleanProduct(msg.product));
 }
 async function open(url){
  const {resumeEnabled,resumeScroll,resumePages={}}=await RecallStore.read(['resumeEnabled','resumeScroll']);
  const u=SenseResume.pageURL(url);if(!u||!resumeEnabled)throw Error('Resume is unavailable');
  const pages=SenseResume.prune(resumePages),id=SenseResume.identity(u.href),page=pages[id];
  if(!SenseResume.valid(page)||page.url!==url)throw Error('This page is no longer saved');
  // Prefer the already-open page, keeping its live scroll state. Never reuse private tabs.
  try{
   const tabs=await chrome.tabs.query({});
   const matching=tabs.filter(t=>t.incognito===false&&Number.isInteger(t.id)&&SenseResume.identity(t.url)===id);
   const existing=matching.find(t=>t.url===url&&t.active)||matching.find(t=>t.url===url)||matching.find(t=>t.active)||matching[0];
   if(existing){
    await chrome.tabs.update(existing.id,{active:true});
    try{if(Number.isInteger(existing.windowId))await chrome.windows.update(existing.windowId,{focused:true});}catch{}
    try{await persistRecallPages({...pages,[id]:{...page,at:Date.now()}});}catch{}
    return {ok:true,reused:true};
   }
  }catch{}
  const detail=SenseResume.detailKey(page);
  const p=position(detail?(await chrome.storage.local.get(detail))[detail]?.position:page.position),restore=resumeScroll===true&&p&&await granted();
  const tab=await chrome.tabs.create({url,active:true});
  try{await persistRecallPages({...pages,[id]:{...page,at:Date.now()}});}catch{}
  if(restore&&Number.isInteger(tab?.id)){
   const {resumePending}=await chrome.storage.local.get('resumePending');
   const pending=pendingMap({...pendingMap(resumePending),[tab.id]:{tabId:tab.id,url,position:p,at:Date.now()}});
   try{await chrome.storage.local.set({resumePending:pendingValue(pending)});
    if(tab.status==='complete')await loaded(tab);
   }catch{await reportStorageWarning('Page opened, but reading-position memory could not be restored.');}
  }
  return {ok:true};
 }
 async function loaded(tab){
  if(!tab||tab.incognito!==false||!Number.isInteger(tab.id))return;
  const {resumeEnabled,resumeScroll,resumePending,[NTPureDestination.KEY]:destination}=await chrome.storage.local.get(['resumeEnabled','resumeScroll','resumePending',NTPureDestination.KEY]);
  if(!resumeEnabled||!resumeScroll)return;
  const pending=pendingMap(resumePending)[tab.id];
  if(NTPureDestination.isSelected(tab.url,destination)){if(pending)await removePending(tab.id);return;}
  // An explicit Recall open may restore an existing reading position even if
  // its exact address has since become a shortcut. Automatic capture stays filtered.
  if(pending){
   if(tab.url!==pending.url){await removePending(tab.id);return;}
   if(!await inject(tab,destination))return;
   try{
    const answer=await chrome.tabs.sendMessage(tab.id,{type:'sense-scroll-restore-v1',url:pending.url,position:pending.position},{frameId:0});
    if(answer?.ok){await removePending(tab.id);return true;}else forget(tab.id);
   }catch{forget(tab.id);}
  }else if(tab.active&&tab.status==='complete'&&!await ShortcutIndex.skip(tab.url))return inject(tab,destination);
 }
 function resetInjection(){injected.clear();}
 // Worker memory isn't a reliable list of injected tabs after suspension.
 // Target only top frames in regular web tabs. Unloaded/frozen documents
 // also self-detach on a rejected capture after memory has been turned off.
 async function stopScripts(){
  resetInjection();
  try{
   const tabs=await chrome.tabs.query({});
   await Promise.all(tabs.filter(t=>t.incognito===false&&Number.isInteger(t.id)&&/^https?:/.test(t.url)).map(async t=>{
    try{await chrome.tabs.sendMessage(t.id,{type:'ntpure-stop-capture'},{frameId:0});}catch{}
   }));
  }catch{}
 }
 async function clear(disableRecall=false){
  await RecallStore.clear(disableRecall);
  await stopScripts();
  try{await chrome.permissions.remove(permission);}catch{}
 }
 return {permission,position,granted,inject,capture,captureProduct,open,loaded,clear,forget,resetInjection,removePending,removePendingMany,withoutPagePending,withoutPagesPending,pendingMap};
})();
