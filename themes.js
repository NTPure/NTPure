'use strict';
(() => {
 const $=id=>document.getElementById(id), select=$('theme-select'), name=$('theme-name'), status=$('theme-status');
 const keys=['gridColumns','gridRows','gridBottomPosition','iconSize','showLabels','iconStyle','gapX','gapY','glassSmoke','glassShine','backgroundColor','cogColor','cogSize','wallZoom','wallX','wallY'];
 // Store large wallpaper snapshots outside the localStorage quota.
 let db, busy=false;
 const open=()=>new Promise((resolve,reject)=>{const r=indexedDB.open('ntpure-themes',1);r.onupgradeneeded=()=>r.result.createObjectStore('themes',{keyPath:'name'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
 const ready=open().then(connection=>{db=connection;});
 const run=(mode,fn)=>new Promise((resolve,reject)=>{const tx=db.transaction('themes',mode),r=fn(tx.objectStore('themes'));tx.oncomplete=()=>resolve(r?.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('Theme operation cancelled.'));});
 async function list(chosen=''){const items=await run('readonly',s=>s.getAllKeys());select.replaceChildren(new Option('Choose a saved theme',''));for(const key of items)select.add(new Option(key,key));select.value=chosen;renderChoices();}
 function renderChoices(){const box=$('theme-choices');box.replaceChildren();$('theme-selected-label').textContent=select.selectedOptions[0]?.textContent||'Choose a saved theme';for(const option of select.options){const button=document.createElement('button');button.type='button';button.className='grid-choice-button';button.textContent=option.textContent;button.setAttribute('aria-pressed',String(option.value===select.value));button.onclick=()=>{select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}));box.closest('details').open=false;};box.append(button);}}
 function message(t,error=false){settingsFeedback(status,t,!error);}
 function confirmDelete(title){
   const panel=$('theme-delete').closest('details');
   if(!panel.open||$('page-general').hidden||window.frameElement?.closest('[inert]'))return false;
   // Cover the whole Settings sheet, including its header outside the iframe.
   const host=window.frameElement?.ownerDocument||document;
   const box=host.importNode($('theme-prompt').content.firstElementChild,true);
   box.querySelector('#theme-title bdi').textContent=title;
   host.body.append(box);
   return new Promise(resolve=>{
     const dismiss=()=>box.close();
     const toggle=()=>{if(!panel.open)dismiss();};
     box.addEventListener('close',()=>{
       document.removeEventListener('ntpure-settings-leave',dismiss);
       panel.removeEventListener('toggle',toggle);
       window.removeEventListener('pagehide',dismiss);
       host.defaultView.removeEventListener('keydown',modalKeys,true);
       box.remove();
       if(panel.open&&!$('page-general').hidden&&!window.frameElement?.closest('[inert]'))
         $('theme-delete').focus({preventScroll:true});
       resolve(box.returnValue==='delete');
     },{once:true});
     box.querySelector('#theme-cancel').onclick=dismiss;
     box.querySelector('#theme-accept').onclick=()=>box.close('delete');
     box.onclick=e=>{
       if(e.target!==box)return;
       const r=box.getBoundingClientRect();
       if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss();
     };
     // Let the modal handle Escape and Tab before the sheet's capture handler.
     const modalKeys=e=>{
       if(box.open&&(e.key==='Escape'||e.key==='Tab'))e.stopPropagation();
     };
     host.defaultView.addEventListener('keydown',modalKeys,true);
     document.addEventListener('ntpure-settings-leave',dismiss);
     panel.addEventListener('toggle',toggle);
     window.addEventListener('pagehide',dismiss);
     box.showModal();
   });
 }
 function action(id,fn){$(id).onclick=async()=>{if(busy||backupBusy||!db||!flushPreferences())return;busy=true;try{await fn();}catch(e){message(e.message||'Unable to save theme.',true);}finally{busy=false;}};}
 const get=()=>run('readonly',s=>s.get(select.value));
 action('theme-save',async()=>{const n=name.value.trim();if(!n)throw Error('Enter a theme name.');if(await run('readonly',s=>s.get(n))&&!confirm('Replace this theme?'))return;const p=readPreferences(),prefs=Object.fromEntries(keys.map(k=>[k,p[k]]));const wallpaper=localStorage.getItem(WALLPAPER_KEY);await run('readwrite',s=>s.put({name:n,prefs,wallpaper}));await list(n);message('Theme saved.');});
 action('theme-apply',async()=>{const t=await get();if(!t)throw Error('Choose a theme first.');commitNtpStorage(localStorage, [[WALLPAPER_KEY,t.wallpaper||null],[SETTINGS_KEY,JSON.stringify({...readPreferences(),...t.prefs})]]);const p=readPreferences();updateColumnButtons(p.gridColumns);updateRowButtons(p.gridRows);syncPosition(p.gridBottomPosition);syncIconSize(p.iconSize);labelsToggle.checked=p.showLabels;iconStyleSelect.value=p.iconStyle;syncGlass();syncAdvanced();window.dispatchEvent(new Event('ntpure-wallpaper-restored'));message('Theme applied.');});
 action('theme-rename',async()=>{const t=await get(),n=name.value.trim();if(!t||!n)throw Error('Choose a theme and enter a new name.');if(n===t.name)return;if(await run('readonly',s=>s.get(n)))throw Error('That name is already in use.');await run('readwrite',s=>{s.delete(t.name);return s.put({...t,name:n});});await list(n);message('Theme renamed.');});
 action('theme-delete',async()=>{const t=await get();if(!t)throw Error('Choose a theme first.');if(!await confirmDelete(t.name))return;await run('readwrite',s=>s.delete(t.name));await list();name.value='';message('Theme deleted.');});
 select.onchange=()=>{name.value=select.value;renderChoices();};
 window.NTPureThemes={keys,get busy(){return busy;}, async all(){await ready;return run('readonly',s=>s.getAll());}, async replace(items){await ready;return run('readwrite',s=>{s.clear();for(const item of items)s.put(item);});}, refresh:()=>list()};
 document.documentElement.dataset.ntpureThemesBound="true";
 (async()=>{try{await ready;await list();}catch{message('Theme storage is unavailable in this browser.',true);}})();
})();
