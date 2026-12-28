/* Plan a bounded, explicit, read-only browser bookmark import. */
globalThis.NTPureBookmarkImport=Object.freeze({
 plan(existing,prefs,entries,dest){
  if(!Array.isArray(existing)||existing.length!==90||!Array.isArray(entries))throw Error('Invalid bookmark collection.');
  if(!dest||!['grid','new-group'].includes(dest.type))throw Error('Choose an import destination.');
  const slots=existing.map(x=>x?structuredClone(x):null),seen=new Set(),destinations=new Map();
  const urlOf=url=>{try{const u=new URL(url);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password&&u.hostname.includes('.')?u.href:null;}catch{return null;}};
  for(const slot of slots)for(const item of slot?.type==='folder'?slot.items:[slot]){const u=urlOf(item?.url);if(u)seen.add(u);}
  let pages=prefs.pageCount,added=0,duplicate=0,unsupported=0,capacity=0;
  const grouped=prefs.layoutStyle==='grouped';
  const indices=grouped?Array.from({length:90},(_,i)=>i):Array.from({length:5},(_,page)=>Array.from({length:prefs.gridColumns*prefs.gridRows},(_,i)=>page*18+i)).flat();
  const available=indices.filter(i=>slots[i]===null).length;
  let group=null,newGroup=null;
  if(grouped){
   if(dest.type==='new-group'){
    if(NTPureGroups.list(prefs.groups).length>=NTPureGroups.max)throw Error('Maximum number of groups reached.');
    newGroup=NTPureGroups.draft(dest.name,prefs.groups);
    if(!newGroup)throw Error('Enter a group name (up to 30 characters).');
    group=newGroup;
   }else{
    group=NTPureGroups.list(prefs.groups).find(g=>g.id===dest.group);
    if(!group)throw Error('Choose an available shortcut group.');
   }
  }else if(dest.type!=='grid')throw Error('Choose a Standard shortcut destination.');
  const groupData=group?NTPureGroups.id({groupId:group.id}):{};
  const free=()=>indices.find(i=>slots[i]===null)??-1;
  const reveal=i=>{if(!grouped)pages=Math.max(pages,Math.floor(i/18)+1);};
  const insert=slot=>{const i=free();if(i<0)return -1;slots[i]=slot;reveal(i);return i;};
  const count=(name)=>destinations.set(name,(destinations.get(name)||0)+1);
  const labelFor=i=>grouped?('Group: '+group.name):('Shortcut page '+(Math.floor(i/18)+1));
  for(const entry of entries){
   const url=urlOf(entry?.url);
   if(!url||url.length>4096||!Array.isArray(entry.path)||entry.path.some(x=>typeof x!=='string')||typeof entry.name!=='string'){unsupported++;continue;}
   if(seen.has(url)){duplicate++;continue;}
   const name=entry.name.trim()||new URL(url).hostname;
   if(name.length>512){unsupported++;continue;}
   const i=insert({name,url,...groupData});if(i<0){capacity++;continue;}
   count(labelFor(i));seen.add(url);added++;
  }
  return {slots,pages,added,duplicate,unsupported,capacity,available,total:entries.length,destinations:[...destinations],newGroup:added?newGroup:null};
 }
});
(()=>{
 if(typeof document==='undefined')return;
 const section=document.getElementById('bookmark-import-section');if(!section)return;
 const $=id=>document.getElementById(id),details=section.querySelector('details'),preview=$('bookmark-preview'),tree=$('bookmark-tree'),search=$('bookmark-search'),group=$('bookmark-group'),summary=$('bookmark-summary'),apply=$('bookmark-apply'),result=$('bookmark-result');
 const groupPicker=NTPureMenuDialog.picker(group),newName=$('bookmark-new-name');
 let entries=null,selection=new Set(),root=null,undo=null,folderControls=[],rows=[],previewTicket=0,planTimer=0,review=null,lastGroup="general";
 function clear(){
  groupPicker.close();clearTimeout(planTimer);previewTicket++;review=null;entries=null;root=null;selection.clear();folderControls=[];rows=[];tree.replaceChildren();newName.value="";lastGroup="general";group.replaceChildren();groupPicker.sync();
  preview.hidden=true;search.value='';summary.textContent='';apply.disabled=true;
 }
 function end(){clear();undo=null;result.hidden=true;$('bookmark-result-text').textContent='';}
 function buildTree(){
  root={name:'',children:new Map(),items:[],ids:[]};
  entries.forEach((entry,id)=>{
   let node=root;node.ids.push(id);
   for(const name of [entry.container,...entry.path].filter(Boolean)){
    if(!node.children.has(name))node.children.set(name,{name,children:new Map(),items:[],ids:[]});
    node=node.children.get(name);node.ids.push(id);
   }
   node.items.push(id);
  });
 }
 function option(select,value,label){const o=document.createElement('option');o.value=value;o.textContent=label;select.append(o);}
 function populateDestinations(){
  const p=readPreferences(),grouped=p.layoutStyle==='grouped',previous=group.value;
  $('bookmark-group-option').hidden=!grouped;
  group.replaceChildren();
  if(grouped){
   const groups=NTPureGroups.list(p.groups);
   for(const g of groups)option(group,g.id,g.name);
   option(group,'new-group','Create new group');
   group.options[group.options.length-1].disabled=groups.length>=NTPureGroups.max;
   if([...group.options].some(o=>o.value===previous&&!o.disabled))group.value=previous;
   else if(previous){option(group,'unselected','Choose a group');group.value='unselected';newName.value='';}
   else {group.value=groups.some(g=>g.id===lastGroup)?lastGroup:'general';newName.value='';}
  }
  groupPicker.sync();syncDest();
 }
 function syncDest(){
  const creating=readPreferences().layoutStyle==='grouped'&&group.value==='new-group';
  $('bookmark-new-option').hidden=!creating;
  if(!creating){newName.value='';if(group.value&&group.value!=='unselected')lastGroup=group.value;}
  changed();
 }
 function destination(p){
  return p.layoutStyle==='grouped'?{type:group.value==='new-group'?'new-group':'grid',group:group.value,name:newName.value}:{type:'grid'};
 }
 $('bookmark-new-cancel').onclick=()=>{
  group.value=[...group.options].some(o=>o.value===lastGroup&&!o.disabled)?lastGroup:'general';
  groupPicker.sync();syncDest();
 };
 document.addEventListener('ntpure-import-preferences',()=>{if(entries)populateDestinations();});
 function updateChecks(){
  for(const {box,id} of rows)box.checked=selection.has(id);
  for(const {box,node} of folderControls){let n=0;for(const id of node.ids)if(selection.has(id))n++;box.checked=n===node.ids.length&&n>0;box.indeterminate=n>0&&n<node.ids.length;}
 }
 function changed(){
  updateChecks();$('bookmark-count').textContent=selection.size+' selected of '+(entries?.length||0);
  apply.disabled=true;review=null;
  clearTimeout(planTimer);
  if(!selection.size){summary.textContent='';return;}
  // Coalesce rapid select/deselect gestures; avoid keeping any cloned plan.
  const ticket=++previewTicket;
  planTimer=setTimeout(()=>{if(ticket!==previewTicket||!entries)return;try{
   const raw=NTPureViewStore.storage.getItem(STORAGE_KEY),settingsRaw=NTPureViewStore.storage.getItem(SETTINGS_KEY),p=readPreferences(),plan=NTPureBookmarkImport.plan(readSites(raw),p,[...selection].sort((a,b)=>a-b).map(id=>entries[id]),destination(p));
   summary.textContent=describe(plan,p);review={raw,settingsRaw};apply.disabled=!plan.added;
  }catch(e){summary.textContent=e.message;apply.disabled=true;}},100);
 }
 function describe(p,prefs,complete=false){return p.added+' of '+p.total+(complete?' imported; ':' can be imported; ')+p.duplicate+' duplicates, '+p.unsupported+' unsupported, '+p.capacity+' beyond capacity. '+(complete?'Remaining slots: '+(p.available-p.added):'Available slots: '+p.available)+'.'+(p.pages>prefs.pageCount?' Shortcut pages '+(complete?'increased':'will increase')+' to '+p.pages+'.':'')+(p.destinations.length?' Destinations: '+p.destinations.map(([n,count])=>n+' ('+count+')').join(', ')+'.':'');}
 function item(id){
  const e=entries[id],label=document.createElement('label'),box=document.createElement('input'),text=document.createElement('span'),url=document.createElement('small');
  label.className='bookmark-row';box.type='checkbox';box.checked=selection.has(id);
  text.textContent=e.name||e.url;url.textContent=e.url;text.append(url);label.append(box,text);
  box.onchange=()=>{if(box.checked)selection.add(id);else selection.delete(id);changed();};rows.push({box,id});return label;
 }
 function appendPage(container,ids,start=0){
  const end=Math.min(start+100,ids.length);for(let i=start;i<end;i++)container.append(item(ids[i]));
  if(end<ids.length){const more=document.createElement('button');more.type='button';more.className='secondary';more.textContent='Show more ('+(ids.length-end)+')';more.onclick=()=>{more.remove();appendPage(container,ids,end);};container.append(more);}
 }
 function mountNode(container,node){
  const children=[...node.children.values()];
  function mountFolders(start=0){
   const end=Math.min(start+100,children.length);
   for(let i=start;i<end;i++){
    const child=children[i],d=document.createElement('details'),heading=document.createElement('summary'),box=document.createElement('input'),label=document.createElement('span'),body=document.createElement('div');
    box.type='checkbox';box.setAttribute('aria-label','Select all in '+child.name);label.textContent=child.name+' ('+child.ids.length+')';body.className='bookmark-children';heading.append(box,label);d.append(heading,body);container.append(d);
    box.addEventListener('click',e=>e.stopPropagation());
    box.onchange=()=>{for(const id of child.ids){if(box.checked)selection.add(id);else selection.delete(id);}changed();};
    folderControls.push({box,node:child});
    d.addEventListener('toggle',()=>{if(d.open&&!body.hasChildNodes()){mountNode(body,child);updateChecks();}});
   }
   if(end<children.length){const more=document.createElement('button');more.type='button';more.className='secondary';more.textContent='Show more folders ('+(children.length-end)+')';more.onclick=()=>{more.remove();mountFolders(end);updateChecks();};container.append(more);}
  }
  mountFolders();appendPage(container,node.items);
 }
 function render(){
  tree.replaceChildren();rows=[];folderControls=[];
  const q=search.value.trim().toLowerCase();
  if(q){const ids=[];entries.forEach((e,i)=>{if([e.name,e.url,e.container,...e.path].join(' ').toLowerCase().includes(q))ids.push(i);});if(ids.length)appendPage(tree,ids);else tree.textContent='No matching bookmarks.';}
  else mountNode(tree,root);
  updateChecks();
 }
 section.querySelector('#bookmark-cancel').onclick=()=>{clear();details.open=false;};
 details.addEventListener('toggle',()=>{if(!details.open)end();});
 document.addEventListener('ntpure-settings-leave',end);window.addEventListener('pagehide',end);
 $('bookmark-all').onclick=()=>{if(entries){selection=new Set(entries.map((_,i)=>i));changed();}};
 $('bookmark-none').onclick=()=>{selection.clear();changed();};
 search.oninput=()=>{if(entries)render();};
 group.onchange=syncDest;newName.oninput=changed;
 window.addEventListener('message',e=>{
  const frame=document.getElementById('ntpure-bookmark-frame');
  if(!frame||e.source!==frame.contentWindow||e.origin!=='chrome-extension://'+new URL(frame.src).host||e.data?.type!=='ntpure-bookmarks-preview'||section.hidden||section.closest('[hidden]')||!details.open||NTPureViewStore.privateView)return;
  clear();
  try{
   if(backupBusy||NTPureThemes.busy||!flushPreferences())throw Error('Settings are busy. Try again.');
   if(!Array.isArray(e.data.entries))throw Error('Invalid bookmark collection.');
   entries=e.data.entries;buildTree();populateDestinations();preview.hidden=false;render();changed();
   details.dispatchEvent(new Event('ntpure-reveal-expanded',{bubbles:true}));
  }catch(error){clear();setStatus(error.message,true);}
 });
 apply.addEventListener('click',e=>{
  if(!e.isTrusted||!entries||!selection.size||!review||apply.disabled||!details.open||NTPureViewStore.privateView)return;
  try{
   if(backupBusy||NTPureThemes.busy||!flushPreferences())throw Error('Settings are busy. Try again.');
   const raw=NTPureViewStore.storage.getItem(STORAGE_KEY),settingsRaw=NTPureViewStore.storage.getItem(SETTINGS_KEY),prefs=readPreferences();
   if(!review||review.raw!==raw||review.settingsRaw!==settingsRaw){populateDestinations();return;}
   const plan=NTPureBookmarkImport.plan(readSites(raw),prefs,[...selection].sort((a,b)=>a-b).map(id=>entries[id]),destination(prefs));
   if(!plan.added)throw Error(describe(plan,prefs));
   if(!details.open)return;
   if(NTPureViewStore.storage.getItem(STORAGE_KEY)!==raw||NTPureViewStore.storage.getItem(SETTINGS_KEY)!==settingsRaw)throw Error('Shortcuts changed. Review the selection again.');
   const changes=[[STORAGE_KEY,JSON.stringify(plan.slots)]];
   if(plan.pages!==prefs.pageCount||plan.newGroup)changes.push([SETTINGS_KEY,JSON.stringify({...prefs,pageCount:plan.pages,groups:plan.newGroup?[...prefs.groups,plan.newGroup]:prefs.groups})]);
   commitNtpStorage(NTPureViewStore.storage,changes);syncAllPreferences();
   undo={before:[[STORAGE_KEY,raw],...(changes.length>1?[[SETTINGS_KEY,settingsRaw]]:[])],after:changes};
   clear();result.hidden=false;$('bookmark-result-text').textContent=describe(plan,prefs,true)+' Original browser bookmarks are unchanged.';
   $('bookmark-undo').disabled=false;
  }catch(error){summary.textContent=error.message||'Bookmark import failed. Nothing was imported.';}
 });
 $('bookmark-undo').addEventListener('click',e=>{
  if(!e.isTrusted||!undo||NTPureViewStore.privateView)return;
  try{
   if(backupBusy||NTPureThemes.busy||!flushPreferences())throw Error('Settings are busy. Try again.');
   if(undo.after.some(([k,v])=>NTPureViewStore.storage.getItem(k)!==v))throw Error('Shortcuts changed since import. Undo is unavailable to protect your other edits.');
   commitNtpStorage(NTPureViewStore.storage,undo.before);syncAllPreferences();undo=null;$('bookmark-undo').disabled=true;$('bookmark-result-text').textContent='Latest import undone. Original browser bookmarks are unchanged.';
  }catch(error){$('bookmark-result-text').textContent=error.message;}
 });
})();
