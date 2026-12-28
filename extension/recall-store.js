/* Single writer: every mutation runs on the worker's Recall queue. The map
 * owns stable numeric slots; hot updates touch one tiny key, never the map.
 * A worker wake loads the index lazily, not on unrelated messages/tab closes.
 */
globalThis.RecallStore=(()=>{
 'use strict';
 const local=chrome.storage.local;
 let index=null;
 const quota=e=>/quota|storage.*(?:full|limit)|MAX_WRITE/i.test(String(e?.message||e));
 async function read(keys=[]){
  const data=await local.get([...keys,'resumePages']);
  index=data.resumePages||{};
  return {...data,resumePages:index};
 }
 // Allocate slots in the same write as the metadata. No copy of a page URL
 // goes into a detail key. Never reuse a retired slot within the same commit.
 async function commit(pages,extra={},split=false){
  if(!index)await read();
  const retired=new Set(Object.values(index).map(SenseResume.detailKey).filter(Boolean));
  const metadata={},changes={};
  let next=1;
  const allocated=new Set(retired);
  for(const [id,page] of Object.entries(pages)){
   let key=SenseResume.detailKey(page);
   if(key)retired.delete(key);
   if(split&&(!key||page.position||page.product)){
    const {position,product,...rest}=page;
    if(!key){
     while(allocated.has(SenseResume.detailPrefix+next))next++;
     rest.slot=next++;key=SenseResume.detailKey(rest);allocated.add(key);
    }
    metadata[id]=rest;
    if(position||product)changes[key]={...(position?{position}:{}),...(product?{product}:{})};
   }else metadata[id]=page;
  }
  // Overwrite retired data in the SAME batch. If suspended before remove(),
  // only empty placeholders remain, containing neither URLs nor detail data.
  if(retired.size){
   const previous=await local.get([...retired]);
   for(const key of retired)if(previous[key]!=null)changes[key]=null;
  }
  await local.set({...extra,resumePages:metadata,...changes});
  index=metadata;
  if(retired.size)try{await local.remove([...retired]);}catch{}
 }
 async function save(pages,extra={},split=false){
  try{await commit(pages,extra,split);return;}
  catch(e){if(!quota(e))throw e;}
  // A packed legacy profile may lack space for new slot keys. Keep the
  // inline format rather than evicting history just to change its layout.
  if(split){
   try{await commit(pages,extra);return;}catch(e){if(!quota(e))throw e;}
  }
  const ordinary=Object.entries(pages).filter(([,p])=>p.pinned!==true).sort((a,b)=>a[1].at-b[1].at);
  const reduced={...pages};let removed=0;
  while(removed<ordinary.length){
   const count=Math.min(ordinary.length-removed,Math.max(1,removed));
   for(let i=0;i<count;i++)delete reduced[ordinary[removed++][0]];
   try{await commit(reduced,extra);}catch(e){if(!quota(e))throw e;continue;}
   await reportStorageWarning('Recall storage was full. Older unpinned pages were removed; pinned pages were kept.');return;
  }
  await full();
 }
 async function full(){
  await reportStorageWarning('Recall storage is full. Remove saved pages to make space. Existing pins have not been removed.');
  throw Error('Recall storage is full. Free some saved pages and try again.');
 }
 async function migrate(snapshot){
  const {resumePages}=snapshot||await read();
  let pages=SenseResume.prune(resumePages);
  if(SenseResume.samePages(pages,resumePages)&&Object.values(pages).every(SenseResume.detailKey))return;
  // A changed identity rule can coalesce two records. Join old details
  // first so prune's existing pin/position/product merge rules still apply.
  if(Object.keys(pages).length<Object.keys(resumePages).length)
   pages=SenseResume.prune(await SenseResume.withDetails(resumePages));
  // Migration alone must never trigger eviction. A failed batch leaves the
  // original map intact; it remains readable and a later save can retry.
  try{await commit(pages,{},true);}catch(e){if(!quota(e))throw e;await reportStorageWarning('Recall storage is full. Existing pages were kept. Free space to optimise reading positions.');}
 }
 async function update(url,field,value,tabId){
  const id=SenseResume.identity(url);
  if(!id)return {ok:false};
  const keys=['resumeEnabled','resumeScroll',NTPureDestination.KEY];
  if(tabId!==undefined)keys.push('resumePending');
  let data;
  if(!index){
   data=await read(keys);
   // A restarted worker may receive a capture before onInstalled/startup.
   if(data.resumeEnabled&&data.resumeScroll&&!SenseResume.detailKey(index[id]))await migrate(data);
  }
  const page=index[id],key=SenseResume.detailKey(page);
  if(!data)data=await local.get(key?[...keys,key]:keys);
  else if(key)Object.assign(data,await local.get(key));
  if(!data.resumeEnabled||!data.resumeScroll)return {ok:false,stop:true};
  if(NTPureDestination.isSelected(url,data[NTPureDestination.KEY])||!SenseResume.valid(page)||page.url!==url||await ShortcutIndex.skip(url))return {ok:false};
  if(tabId!==undefined&&SenseScroll.pendingMap(data.resumePending)[tabId]?.url===url)return {ok:false};
  if(!await SenseScroll.granted())return {ok:false,stop:true};
  const current=key?(data[key]||{}):page;
  if(JSON.stringify(current[field]??{})===JSON.stringify(value))return {ok:true};
  try{
   if(key)await local.set({[key]:{...current,[field]:value}});
   else await commit({...index,[id]:{...page,[field]:value}},{},true);
  }catch(e){
   if(!quota(e))throw e;
   // Do not evict saved pages to accommodate an optional checkpoint.
   await full();
  }
  return {ok:true};
 }
 async function clear(disableRecall){
  const {resumePages}=await read();
  const pages={};
  if(!disableRecall)for(const [id,{position,product,slot,...rest}] of Object.entries(resumePages))pages[id]=rest;
  await commit(pages,{resumeScroll:false,resumePending:null,...(disableRecall?{resumeEnabled:false,[ShortcutIndex.key]:[]}:{})});
 }
 // A confirmed deletion must never evict an unrelated saved page on quota failure.
 async function saveDeletion(pages,extra){await commit(pages,extra,false);}
 // A restore is one queued commit, with newly allocated local slots. Never
 // evict existing records on quota failure; leave the existing snapshot intact.
 async function restoreBackup(pages,extra){await commit(pages,extra,true);}
 async function pinned(url){
  if(!index)await read();
  const entry=index[SenseResume.identity(url)];
  return entry?.pinned===true&&entry.url===url;
 }
 return {pinned,read,save,saveDeletion,migrate,update,clear,restoreBackup};
})();
