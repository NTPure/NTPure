/* Portable Recall data. Only the authorised extension-owned backup frame can
 * request these operations. No Recall payload crosses into the hosted page. */
(()=>{
 'use strict';
 const MAX_ENTRIES=10000,MAX_BYTES=8*1024*1024;
 const size=value=>new TextEncoder().encode(JSON.stringify(value)).length;
 function authorised(sender){
  try{return sender.id===chrome.runtime.id&&sender.tab?.incognito===false&&
   Number.isInteger(sender.tab.id)&&Number.isInteger(sender.frameId)&&sender.frameId>0&&
   sender.url===chrome.runtime.getURL('backup.html')&&NTPureDestination.isHome(sender.tab.url);}
  catch{return false;}
 }
 function portable(page,destination,now){
  if(!page||typeof page!=='object'||Array.isArray(page)||!SenseResume.pageURL(page.url)||
     NTPureDestination.isSelected(page.url,destination)||!Number.isFinite(page.at)||page.at<0||
     page.at>now+60000||!SenseResume.valid(page,now))return null;
  const p={url:page.url,title:typeof page.title==='string'?page.title.trim().slice(0,160):'',at:page.at};
  if(page.pinned===true)p.pinned=true;
  const position=SenseScroll.position(page.position),product=SenseResume.cleanProduct(page.product);
  if(position)p.position=position;
  if(Object.keys(product).length)p.product=product;
  return p;
 }
 function mergeEntry(a,b){
  if(!a)return b;
  // Local record wins a tie. Pins are a union; keep a valid saved detail
  // when the newer record does not contain one, without refreshing visit time.
  const [newer,older]=b.at>a.at?[b,a]:[a,b];
  return {...newer,...(older.pinned===true?{pinned:true}:{}),
   ...(!newer.title&&older.title?{title:older.title}:{}),
   ...(!newer.position&&older.position?{position:older.position}:{}),
   ...(!newer.product&&older.product?{product:older.product}:{})};
 }
 function dedupe(entries){
  const map=new Map();
  for(const p of entries){const id=SenseResume.identity(p.url);map.set(id,mergeEntry(map.get(id),p));}
  return Object.fromEntries([...map].sort((a,b)=>b[1].at-a[1].at));
 }
 function decode(data,destination,now){
  if(!data||typeof data!=='object'||data.version!==1||!['pinned','all'].includes(data.scope)||
     !Array.isArray(data.entries)||data.entries.length>MAX_ENTRIES||size(data)>MAX_BYTES)
   throw Error('Invalid or oversized Recall backup.');
  const entries=[];let skipped=0;
  for(const p of data.entries){
   const item=portable(p,destination,now);
   if(!item||(data.scope==='pinned'&&item.pinned!==true)){skipped++;continue;}
   entries.push(item);
  }
  return {pages:dedupe(entries),skipped};
 }
 async function exported(scope){
  if(!['pinned','all'].includes(scope))throw Error('Invalid Recall backup choice.');
  const {resumeEnabled,resumePages,[NTPureDestination.KEY]:destination}=await RecallStore.read(['resumeEnabled',NTPureDestination.KEY]);
  if(resumeEnabled!==true)throw Error('Recall is off. Enable it before exporting.');
  const now=Date.now(),selected=Object.fromEntries(Object.entries(resumePages).filter(([,p])=>SenseResume.valid(p,now)&&(scope==='all'||p.pinned===true)));
  const hydrated=await SenseResume.withDetails(selected);
  const entries=Object.values(dedupe(Object.values(hydrated).map(p=>portable(p,destination,now)).filter(Boolean)));
  const recall={version:1,scope,entries};
  if(entries.length>MAX_ENTRIES||size(recall)>MAX_BYTES)throw Error('Recall backup is too large. Remove unused pages or choose pinned pages only.');
  return {ok:true,recall};
 }
 async function restore(data,apply){
  const snapshot=await RecallStore.read(['resumeEnabled','resumeScroll','resumePending',NTPureDestination.KEY]);
  const destination=snapshot[NTPureDestination.KEY],now=Date.now();
  const {pages:imported,skipped}=decode(data,destination,now);
  const incoming=Object.values(imported);
  const count=incoming.length;
  if(!apply)return {ok:true,count,skipped,enabled:snapshot.resumeEnabled===true,scroll:snapshot.resumeScroll===true,hasPositions:incoming.some(p=>!!p.position)};
  if(!count)return {ok:true,count:0,skipped,limited:0};
  // Hydrate before coalescing; portable records never carry device-local
  // slot numbers, permission flags, pending tabs or other storage keys.
  const existing=Object.values(SenseResume.prune(await SenseResume.withDetails(snapshot.resumePages),now)).map(p=>portable(p,null,now)).filter(Boolean);
  const merged=dedupe([...existing,...incoming]);
  const pages=SenseResume.prune(merged,now);
  const limited=Object.keys(merged).length-Object.keys(pages).length;
  await RecallStore.restoreBackup(pages,{resumeEnabled:true,resumePending:SenseScroll.withoutPagesPending(snapshot.resumePending,new Set(Object.keys(imported)))});
  recallCache=true;scrollCache=snapshot.resumeScroll===true;lastForeground=null;
  // Imported entries should not remain marked as manually removed.
  const removed=await removedPages();let changed=false;
  for(const id of Object.keys(imported))if(removed.delete(id))changed=true;
  if(changed)await persistRemoved(removed);
  await reportStorageWarning('');await notifyMenuChange();
  return {ok:true,count,skipped,limited};
 }
 chrome.runtime.onMessage.addListener((message,sender,reply)=>{
  const type=message?.type;
  if(!['ntpure-backup-state','ntpure-backup-export','ntpure-backup-check','ntpure-backup-restore'].includes(type))return;
  if(!authorised(sender)){reply({ok:false,error:'Not authorised.'});return;}
  enqueue(async()=>{
   if(type==='ntpure-backup-state'){const {resumeEnabled}=await chrome.storage.local.get('resumeEnabled');return {ok:true,enabled:resumeEnabled===true};}
   if(type==='ntpure-backup-export')return exported(message.scope);
   return restore(message.recall,type==='ntpure-backup-restore');
  }).then(reply,e=>reply({ok:false,error:e?.message||'Recall backup failed.'}));return true;
 });
})();
