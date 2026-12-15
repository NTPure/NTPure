
"use strict";

const STORAGE_KEY = "amoled-ntp-shortcuts-v2";
const TOTAL_SLOTS = 18;
// One focus/layer stack for the hosted modal surfaces. Nested transitions
// (Settings -> wallpaper / edit) do not prematurely re-enable the home grid.
const ntpLayers=[];
let mainWasInert=false;
const ntpMain=document.querySelector('main');
function enterNtpLayer(el,focus,escape){
 if(ntpLayers.some(x=>x.el===el))return;
 const previous=document.activeElement;
 if(!ntpLayers.length){mainWasInert=ntpMain.inert;ntpMain.inert=true;}
 ntpLayers.push({el,previous,escape});
 focus?.focus({preventScroll:true});
}
function leaveNtpLayer(el){
 const i=ntpLayers.findIndex(x=>x.el===el);if(i<0)return;
 const top=i===ntpLayers.length-1,{previous}=ntpLayers.splice(i,1)[0];
 if(!ntpLayers.length)ntpMain.inert=mainWasInert;
 if(top){
  const next=ntpLayers.at(-1);
  if(previous?.isConnected&&!previous.closest('[hidden],[inert]')&&(!next||next.el.contains(previous)))previous.focus({preventScroll:true});
  else if(next)next.el.querySelector('button:not([hidden]):not(:disabled)')?.focus({preventScroll:true});
  else {
   const index=previous?.dataset?.index;
   const replacement=index!=null?[...document.querySelectorAll('#shortcuts .slot[data-index]')].find(slot=>slot.dataset.index===index):null;
   (replacement||document.getElementById('open-settings'))?.focus({preventScroll:true});
  }
 }
}
window.NTPureLayers={enter:enterNtpLayer,leave:leaveNtpLayer};
document.addEventListener('keydown',e=>{
 const top=ntpLayers.at(-1);if(!top)return;
 if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();top.escape?.();return;}
 if(e.key!=='Tab')return;
 const focusable=[...top.el.querySelectorAll('button,input,select,textarea,a[href],summary,iframe,[tabindex]')].filter(el=>el.tabIndex>=0&&!el.disabled&&!el.closest('[hidden],[inert]')&&el.getClientRects().length);
 if(!focusable.length)return;
 const idx=focusable.indexOf(document.activeElement);
 if(idx<0||(e.shiftKey?idx===0:idx===focusable.length-1)){e.preventDefault();focusable[e.shiftKey?focusable.length-1:0].focus({preventScroll:true});}
},true);
function ntpNotice(message){
 const old=document.getElementById('ntpure-local-notice');old?.remove();
 const node=document.createElement('p');node.id='ntpure-local-notice';node.setAttribute('role','status');node.textContent=message;
 document.body.append(node);setTimeout(()=>node.remove(),6000);
}

const shortcuts = document.getElementById("shortcuts");
const modal = document.getElementById("modal");
const form = document.getElementById("shortcut-form");
const nameInput = document.getElementById("site-name");
const urlInput = document.getElementById("site-url");
const title = document.getElementById("modal-title");
const error = document.getElementById("form-error");
const removeButton = document.getElementById("remove-shortcut");
const iconSource = document.getElementById("icon-source");
const iconUpload = document.getElementById("icon-upload");

const iconPreview = document.getElementById("icon-preview");
let uploadedIcon = "", iconUploadRevision=0;
const providerChoices = ["kiwi","google","website"];
let legacyIcon = "";
function validIconUrl(value) { try { const u = new URL(value); return u.protocol === "https:" && u.hostname ? u.href : ""; } catch { return ""; } }
const tileAuto=document.getElementById("tile-auto"), tileColor=document.getElementById("tile-color");
tileAuto.addEventListener("change",()=>tileColor.disabled=tileAuto.checked);
function tileChoice(site){return /^#[0-9a-f]{6}$/i.test(site?.tileColor||"")?{tileColor:site.tileColor}:{};}
function iconChoice(site) {
  if (site?.iconData && /^data:image\/(png|jpeg|webp);base64,/.test(site.iconData)) return {iconData:site.iconData};
  if (site?.iconUrl && validIconUrl(site.iconUrl)) return {iconUrl:validIconUrl(site.iconUrl)};
  return providerChoices.includes(site?.iconSource) ? {iconSource:site.iconSource} : {};
}
function updateIconEditor() {
  const source=iconSource.value;
  iconTokens.delete(iconPreview);iconPreview.onload=null;
  document.getElementById("icon-upload-wrap").hidden = source !== "upload";
  document.getElementById("refresh-icon").hidden=source==="upload";
  iconPreview.onerror=null;
  if(source==="upload" || source==="legacy") {
    const preview=source==="upload"?uploadedIcon:legacyIcon;
    iconPreview.hidden=!preview; if(preview)iconPreview.src=preview;else iconPreview.removeAttribute("src"); return;
  }
  try { const url=new URL(normaliseUrl(urlInput.value)); iconPreview.hidden=false; loadWebsiteIcon(iconPreview,url,()=>{iconPreview.hidden=true;},false,source); }
  catch {iconPreview.hidden=true;iconPreview.removeAttribute("src");}

}
iconSource.addEventListener("change",()=>{iconUploadRevision++;updateIconEditor();});
// Mirror the real select in a compact dropdown to avoid Android's full-screen picker.
const iconSourceTrigger=document.getElementById("icon-source-trigger");
const iconSourceMenu=document.getElementById("icon-source-menu");
const iconSourcePicker=document.getElementById("icon-source-picker");
function syncIconSourcePicker() {
  iconSourceTrigger.textContent=iconSource.selectedOptions[0]?.textContent || "Automatic";
  iconSourceTrigger.setAttribute("aria-label","Shortcut icon: "+iconSourceTrigger.textContent);
  iconSourceMenu.querySelectorAll("button").forEach(button=>{
    button.setAttribute("aria-selected",String(button.dataset.source===iconSource.value));
  });
}
function closeIconSourcePicker() {
  iconSourceMenu.hidden=true;
  iconSourceTrigger.setAttribute("aria-expanded","false");
}
iconSourceTrigger.addEventListener("click",()=>{
  const open=iconSourceMenu.hidden;
  if(open)shortcutGroupPicker.close();
  iconSourceMenu.hidden=!open;
  iconSourceTrigger.setAttribute("aria-expanded",String(open));
});
iconSourceMenu.querySelectorAll("button").forEach(button=>button.addEventListener("click",()=>{
  iconSource.value=button.dataset.source;
  iconSource.dispatchEvent(new Event("change",{bubbles:true}));
  closeIconSourcePicker();
  iconSourceTrigger.focus();
}));
document.addEventListener("pointerdown",event=>{if(!iconSourcePicker.contains(event.target))closeIconSourcePicker();});

iconSource.addEventListener("change",syncIconSourcePicker);
syncIconSourcePicker();
document.getElementById("refresh-icon").addEventListener("click",()=>{try{const url=new URL(normaliseUrl(urlInput.value));iconVersions.delete(url.hostname);iconVersions.set(url.hostname,Date.now());if(iconVersions.size>200)iconVersions.delete(iconVersions.keys().next().value);if(iconSource.value==="legacy"){updateIconEditor();return;}iconPreview.hidden=false;loadWebsiteIcon(iconPreview,url,()=>{iconPreview.hidden=true;},true,iconSource.value);}catch{}});
urlInput.addEventListener("input", () => { if(iconSource.value !== "upload") updateIconEditor(); });
iconUpload.addEventListener("change", async () => {
  const file = iconUpload.files?.[0]; if (!file) return;
  const revision=++iconUploadRevision;
  if (!['image/png','image/jpeg','image/webp'].includes(file.type) || file.size > 5*1024*1024) { error.textContent = "Choose a PNG, JPG or WebP smaller than 5 MB."; return; }
  let bitmap, canvas;
  try {
    await ntpCheckImageFile(file,NTPURE_MAX_ICON_PIXELS);
    if(revision!==iconUploadRevision||modal.hidden||iconSource.value!=='upload')return;
    bitmap = await createImageBitmap(file);
    canvas = document.createElement('canvas'); canvas.width=96; canvas.height=96;
    const ctx = canvas.getContext('2d');
    const ratio = Math.min(96/bitmap.width,96/bitmap.height);
    ctx.drawImage(bitmap,(96-bitmap.width*ratio)/2,(96-bitmap.height*ratio)/2,bitmap.width*ratio,bitmap.height*ratio);
    if(revision!==iconUploadRevision||modal.hidden||iconSource.value!=='upload')return;
    uploadedIcon = canvas.toDataURL('image/png');
    error.textContent = ""; updateIconEditor();
  } catch { if(revision===iconUploadRevision&&!modal.hidden)error.textContent = "This image could not be processed."; }
  finally { bitmap?.close?.(); if(canvas)canvas.width=canvas.height=0; }
});

let sites = Array(TOTAL_SLOTS).fill(null);
let allSites=Array(90).fill(null), activePage=0, lastSitesRaw=null;
let editingIndex = null;
let editMode = false;
let highlightedTarget = null;


function positionEditModeBar() {
  if(preferences.layoutStyle==="grouped")return;
  const bar=document.getElementById('edit-mode-bar');
  const grid=document.getElementById('shortcuts');
  if(bar.hidden || !grid) return;
  const rect=grid.getBoundingClientRect();
  const height=bar.getBoundingClientRect().height;
  // Keep the prompt near the first row, with room for the phone status area.
  bar.style.setProperty('--edit-prompt-top',Math.max(42,Math.round(rect.top-height-12))+'px');
}
function setEditMode(enabled) {
  editMode = Boolean(enabled);
  document.body.classList.toggle('shortcut-edit-mode', editMode);
  const bar = document.getElementById('edit-mode-bar');
  bar.hidden = !editMode;
  render();
  if(editMode) { positionEditModeBar(); requestAnimationFrame(positionEditModeBar); }
}
window.addEventListener('message', event => {
  if (event.origin !== location.origin || event.source !== document.getElementById('settings-frame').contentWindow) return;
  if (event.data?.type === 'ntpam-edit-shortcuts') setEditMode(true);
});
document.getElementById('finish-editing').addEventListener('click', () => setEditMode(false));

function loadSites() {
  try {
    const raw=localStorage.getItem(STORAGE_KEY);
    const saved=JSON.parse(raw);
    lastSitesRaw=raw;
    if(raw===null){allSites=Array(90).fill(null);sites=allSites.slice(activePage*18,activePage*18+18);return;}

    if (Array.isArray(saved) && saved.length >= 8 && saved.length <= 90) {
      const cleanSite = (site, allowFolder=true) => {
        if(allowFolder && site?.type==="folder" && typeof site.name==="string" && Array.isArray(site.items)) return {type:"folder",name:site.name.slice(0,30),...NTPureGroups.id(site),items:site.items.slice(0,24).map(x=>cleanSite(x,false)).filter(Boolean)};
        if (!site || typeof site.name !== "string" ||
            typeof site.url !== "string") return null;

        try {
          const url = new URL(site.url);
          if (!["https:", "http:"].includes(url.protocol)) return null;

          return { name: site.name, url: url.href, ...iconChoice(site), ...tileChoice(site), ...NTPureGroups.id(site) };
        } catch {
          return null;
        }
      };
      allSites = saved.map(x=>cleanSite(x));
      allSites = allSites.concat(Array(90 - allSites.length).fill(null));
      sites=allSites.slice(activePage*18,activePage*18+18);
    }
  } catch {}
}

function saveSites() {
  allSites.splice(activePage*18,18,...sites);
  const serialized = JSON.stringify(allSites);
  const current=localStorage.getItem(STORAGE_KEY);
  if(current!==lastSitesRaw&&current!==serialized)throw Error("Shortcuts changed in another tab. Reopen the editor.");
  if(current!==serialized)ntpWriteWithCacheRetry(localStorage,STORAGE_KEY,serialized);
  lastSitesRaw=serialized;
}

function normaliseUrl(value) {
  let address = value.trim();

  if (!/^https?:\/\//i.test(address)) {
    address = "https://" + address;
  }

  const url = new URL(address);

  if (!["https:", "http:"].includes(url.protocol) ||
      !url.hostname.includes(".")) {
    throw new Error("Invalid URL");
  }

  return url.href;
}

function fillGroupSelect(select, site, fallback="general") {
  select.replaceChildren(...NTPureGroups.list(preferences.groups).map(g=>new Option(g.name,g.id)));
  select.value=site ? NTPureGroups.groupOf(site,preferences.groups) : fallback;
  if(select===shortcutGroup)shortcutGroupPicker.build();else if(select===folderGroupSelect)folderGroupPicker.build();
}
// Group pickers: same trigger/menu pattern as the icon picker. The hidden native select stays the source of truth.
function createGroupPicker(select, trigger, menu, picker) {
  function sync() {
    const text=select.selectedOptions[0]?.textContent||"General";
    let label=trigger.firstElementChild;
    if(!label){label=document.createElement("span");trigger.append(label);}
    if(label.textContent!==text)label.textContent=text;
    trigger.setAttribute("aria-label","Shortcut group: "+text);
    for(const button of menu.children)button.setAttribute("aria-selected",String(button.dataset.value===select.value));
  }
  function close() {
    menu.hidden=true;
    trigger.setAttribute("aria-expanded","false");
  }
  function build() {
    menu.replaceChildren(...Array.from(select.options,option=>{
      const button=document.createElement("button");
      button.type="button";button.setAttribute("role","option");button.dataset.value=option.value;button.textContent=option.textContent;
      return button;
    }));
    close();sync();
  }
  trigger.addEventListener("click",()=>{
    const open=menu.hidden;
    menu.hidden=!open;
    trigger.setAttribute("aria-expanded",String(open));
    if(open&&select===shortcutGroup)closeIconSourcePicker();
  });
  // One delegated listener; rebuilt buttons need no new listeners.
  menu.addEventListener("click",event=>{
    const button=event.target.closest("button");
    if(!button)return;
    select.value=button.dataset.value;
    sync();close();trigger.focus();
    select.dispatchEvent(new Event("change",{bubbles:true}));
  });
  document.addEventListener("pointerdown",event=>{if(!picker.contains(event.target))close();});
  return {build,close,menu,trigger};
}
const shortcutGroup=document.getElementById("shortcut-group");
const shortcutGroupPicker=createGroupPicker(shortcutGroup,document.getElementById("shortcut-group-trigger"),document.getElementById("shortcut-group-menu"),document.getElementById("shortcut-group-picker"));
const folderGroupSelect=document.getElementById("folder-group");
const folderGroupPicker=createGroupPicker(folderGroupSelect,document.getElementById("folder-group-trigger"),document.getElementById("folder-group-menu"),document.getElementById("folder-group-picker"));
let pendingGroup="general";
function openGroupedItem(absolute, group="general") {
  activePage=Math.floor(absolute/18);
  sites=allSites.slice(activePage*18,activePage*18+18);
  pendingGroup=group;
  openModal(absolute%18);
}
function openModal(index = null) {
  editingIndex = index;iconUploadRevision++;
  error.textContent = "";

  const site = index === null ? null : sites[index];
  if(site?.type==="folder"){editingIndex=null;openFolder(index,true);return;}
  document.getElementById("add-type").hidden=!!site || index===null;
  selectAddType(false);
  document.getElementById("shortcut-group-wrap").hidden=preferences.layoutStyle!=="grouped";
  fillGroupSelect(document.getElementById("shortcut-group"),site,pendingGroup);

  title.textContent = site ? "Edit shortcut" : index===null ? "Add shortcut" : "Add to grid";
  nameInput.value = site ? site.name : "";
  urlInput.value = site ? site.url : "";

  removeButton.hidden = !site;
  tileAuto.checked=!site?.tileColor; tileColor.value=site?.tileColor||"#25262b"; tileColor.disabled=tileAuto.checked;
  document.querySelector(".adaptive-editor").hidden=preferences.iconStyle!=="adaptive";
  uploadedIcon = site?.iconData || "";
  iconUpload.value = "";

  legacyIcon=site?.iconUrl||"";
  iconSource.querySelector('[value="legacy"]').hidden=!legacyIcon;
  iconSourceMenu.querySelector('[data-source="legacy"]').hidden=!legacyIcon;
  iconSource.value = site?.iconData ? "upload" : legacyIcon ? "legacy" : providerChoices.includes(site?.iconSource)?site.iconSource:"favicon";
  syncIconSourcePicker();
  closeIconSourcePicker();
  updateIconEditor();
  modal.hidden = false;

  enterNtpLayer(modal,document.getElementById('close-modal'),()=>{
    if(!shortcutGroupPicker.menu.hidden){shortcutGroupPicker.close();shortcutGroupPicker.trigger.focus();}else if(!iconSourceMenu.hidden){closeIconSourcePicker();iconSourceTrigger.focus();}else closeModal();
  });
  if(site || index===null) setTimeout(() => {if(!modal.hidden)nameInput.focus();}, 50);
}

function selectAddType(folder) {
  form.hidden=folder;
  document.getElementById('folder-create-form').hidden=!folder;
  document.getElementById('type-shortcut').setAttribute('aria-pressed',String(!folder));
  document.getElementById('type-folder').setAttribute('aria-pressed',String(folder));
  document.getElementById('folder-create-error').textContent='';
}
document.getElementById('type-shortcut').onclick=()=>selectAddType(false);
document.getElementById('type-folder').onclick=()=>selectAddType(true);
document.getElementById('folder-create-cancel').onclick=()=>closeModal();
function closeModal() {
  if(modal.hidden)return;
  iconUploadRevision++;iconTokens.delete(iconPreview);iconPreview.onerror=null;iconPreview.removeAttribute("src");
  document.getElementById('folder-create-form').reset();
  selectAddType(false);
  modal.hidden = true;
  form.reset();
  error.textContent = "";
  editingIndex = null;leaveNtpLayer(modal);
}

document.getElementById("close-modal")
  .addEventListener("click", closeModal);

document.getElementById("cancel-modal")
  .addEventListener("click", closeModal);

modal.addEventListener("click", event => {
  if (event.target === modal) closeModal();
});



form.addEventListener("submit", event => {
  event.preventDefault();
  error.textContent = "";

  const name = nameInput.value.trim();

  if (!name) {
    error.textContent = "Please enter a name.";
    return;
  }

  let url;

  try {
    url = normaliseUrl(urlInput.value);
  } catch {
    error.textContent = "Please enter a valid website URL.";
    return;
  }

  const index = editingIndex !== null
    ? editingIndex
    : sites.findIndex((site, i) => i < preferences.gridColumns * preferences.gridRows && site === null);

  if (index < 0) {
    error.textContent = "All visible shortcut slots are full.";
    return;
  }

  let custom = {};
  if (iconSource.value === "upload") {
    if (!uploadedIcon) { error.textContent = "Choose an image or switch to Website favicon."; return; }
    custom = {iconData:uploadedIcon};
  }
  if (iconSource.value === "legacy" && legacyIcon) custom={iconUrl:legacyIcon};
  if(providerChoices.includes(iconSource.value)) custom={iconSource:iconSource.value};
  const groupId=preferences.layoutStyle==="grouped"?document.getElementById("shortcut-group").value:sites[index]?.groupId;
  const previous=sites[index];
  sites[index] = { name, url, ...custom, ...(!tileAuto.checked?{tileColor:tileColor.value}:{}), ...NTPureGroups.id({groupId}) };
  try{saveSites();}catch(err){sites[index]=previous;allSites.splice(activePage*18,18,...sites);error.textContent=err?.message?.startsWith("Shortcuts changed")?err.message:"Unable to save shortcut. Storage may be full.";return;}
  render();
  closeModal();
});

removeButton.addEventListener("click", () => {
  if (editingIndex === null) return;

  const previous=sites[editingIndex];
  sites[editingIndex] = null;
  try{saveSites();}catch(err){sites[editingIndex]=previous;allSites.splice(activePage*18,18,...sites);error.textContent=err?.message?.startsWith("Shortcuts changed")?err.message:"Unable to remove shortcut.";return;}
  render();
  closeModal();
});

// Prefer tile artwork, with Google as a fallback. No privileged requests.
const iconVersions = new Map();
const slotIconKeys=new WeakMap();
function remoteFavicon(host) { return 'https://logos.kiwibrowser.com/' + encodeURIComponent(host.replace(/^www\./i,'')); }
// Persistent, bounded icon cache, independent of application updates.
const ICON_CACHE_KEY='ntpure-icon-cache-v2';
const ICON_CACHE_LIMIT=750000;
let iconCache=Object.create(null), iconCacheSizes=new Map(), iconCacheSize=2;
function removeCachedIcon(key){
 if(!iconCacheSizes.has(key))return;
 iconCacheSize-=iconCacheSizes.get(key);iconCacheSizes.delete(key);delete iconCache[key];
}
function storeCachedIcon(key,value){
 removeCachedIcon(key);
 const size=JSON.stringify(key).length+JSON.stringify(value).length+2;
 iconCache[key]=value;iconCacheSizes.set(key,size);iconCacheSize+=size;
}
function trimIconCache(){
 while(iconCacheSizes.size>100||iconCacheSize>ICON_CACHE_LIMIT)removeCachedIcon(iconCacheSizes.keys().next().value);
}
try {const saved=JSON.parse(localStorage.getItem(ICON_CACHE_KEY)||'{}');for(const [key,value] of Object.entries(saved||{}))if(ntpIsImageData(value?.src,45000)&&Number.isFinite(value.score)){storeCachedIcon(key,value);trimIconCache();}}catch{}
const iconJobs=new Map(), iconTokens=new WeakMap();
const iconRetryAfter=new Map();
function deferIconProbe(key){
  iconRetryAfter.delete(key);
  iconRetryAfter.set(key,Date.now()+60000);
  while(iconRetryAfter.size>100)iconRetryAfter.delete(iconRetryAfter.keys().next().value);
}
let iconCacheTimer;
function flushIconCache(){
 clearTimeout(iconCacheTimer);iconCacheTimer=null;
 while(true){
  try{const data=JSON.stringify(iconCache);if(localStorage.getItem(ICON_CACHE_KEY)!==data)localStorage.setItem(ICON_CACHE_KEY,data);return;}
  catch(e){
   if(e?.name!=='QuotaExceededError'&&e?.name!=='NS_ERROR_DOM_QUOTA_REACHED'&&e?.code!==22&&e?.code!==1014)return;
   if(!iconCacheSizes.size)return;
   removeCachedIcon(iconCacheSizes.keys().next().value);
  }
 }
}
function clearMemoryIconCache(){clearTimeout(iconCacheTimer);iconCacheTimer=null;iconCache=Object.create(null);iconCacheSizes.clear();iconCacheSize=2;}
window.addEventListener('ntpure-icon-cache-cleared',clearMemoryIconCache);
window.addEventListener('storage',e=>{if((e.key===ICON_CACHE_KEY&&e.newValue===null)||e.key===null)clearMemoryIconCache();});
function scheduleIconFlush(){if(!iconCacheTimer)iconCacheTimer=setTimeout(flushIconCache,1200);}
window.addEventListener("pagehide",()=>{if(iconCacheTimer)flushIconCache();});
function touchIcon(key){const value=iconCache[key];if(value){const size=iconCacheSizes.get(key);delete iconCache[key];iconCache[key]=value;iconCacheSizes.delete(key);iconCacheSizes.set(key,size);}return value;}
function saveIcon(key,value){storeCachedIcon(key,value);trimIconCache();scheduleIconFlush();}
function probeIcon(src){return new Promise(resolve=>{
  const im=new Image(); im.crossOrigin='anonymous';
  let done=false;const finish=value=>{if(done)return;done=true;clearTimeout(timer);im.onload=im.onerror=null;im.removeAttribute('src');resolve(value);};
  const timer=setTimeout(()=>finish(null),2500);
  im.onerror=()=>finish(null);
  im.onload=()=>{let c;try{
    if(im.naturalWidth<16||im.naturalHeight<16)return finish(null);
    c=document.createElement('canvas');const scale=Math.min(1,128/Math.max(im.naturalWidth,im.naturalHeight));
    c.width=Math.max(1,Math.round(im.naturalWidth*scale));c.height=Math.max(1,Math.round(im.naturalHeight*scale));
    c.getContext('2d').drawImage(im,0,0,c.width,c.height);
    const data=c.toDataURL('image/png');finish(data.length>45000?null:{src:data,score:Math.min(im.naturalWidth,im.naturalHeight)});
  }catch{finish(null);}finally{if(c)c.width=c.height=0;}};im.src=src;
});}
async function findBestIcon(urls){
  let best=null;
  for(const src of urls){
    const candidate=await probeIcon(src);
    if(candidate&&(!best||candidate.score>best.score))best=candidate;
    if(best&&best.score>=128)break;
  }
  return best;
}
// Defer startup-only quality work until the initial rendering has had a chance to paint.
let startupIconQueue = [];
function afterInitialRender(task) {
  if (startupIconQueue) startupIconQueue.push(task); else task();
}
function releaseStartupIcons() {
  const tasks = startupIconQueue;
  startupIconQueue = null;
  for (const task of tasks || []) task();
}
function loadWebsiteIcon(img,url,failed,refresh=false,source='favicon'){
  const host=url.hostname,key=host+'|'+source,token={};iconTokens.set(img,token);
  const kiwi=remoteFavicon(host),google='https://www.google.com/s2/favicons?domain='+encodeURIComponent(host)+'&sz=128',website=url.origin+'/favicon.ico';
  const bbc=/(^|\.)bbc\.(co\.uk|com)$/.test(host),ns=/(^|\.)nsandi\.com$/.test(host);
  let urls=source==='kiwi'?[kiwi]:source==='google'?[google]:source==='website'?[website]:bbc?['./images/bbc-icon.svg',google,kiwi,website]:ns?[google,kiwi,website]:[kiwi,google,website];
  if(/(^|\.)greasyfork\.org$/.test(host)&&source==='favicon')urls.unshift('./images/greasyfork.svg');
  const cached=ns&&source==='favicon'?null:touchIcon(key);
  if(!refresh&&cached?.src){img.onerror=failed||null;img.src=cached.src;return;}
  if(refresh){iconRetryAfter.delete(key);removeCachedIcon(key);scheduleIconFlush();}
  if(refresh)urls=urls.map(u=>u+(u.includes('?')?'&':'?')+'ntpure_refresh='+Date.now());
  let i=0;img.onerror=()=>{if(iconTokens.get(img)!==token)return;if(++i<urls.length)img.src=urls[i];else failed?.();};img.src=urls[0];
  // Local overrides are already fast and do not need remote probing.
  if(urls[0].startsWith('./'))return;
  if(ns&&source==='favicon')return; // Preserve v2.4 Google-first identity; do not rank unrelated artwork.
  const improve = () => {
  if(iconTokens.get(img)!==token)return;
  if(!refresh&&!iconJobs.has(key)&&(iconRetryAfter.get(key)||0)>Date.now())return;
  if(!iconJobs.has(key)||refresh){
    const job=findBestIcon(urls).then(best=>{if(iconJobs.get(key)!==job)return null;if(best){iconRetryAfter.delete(key);saveIcon(key,best);}else deferIconProbe(key);return best;});iconJobs.set(key,job);
    job.finally(()=>{if(iconJobs.get(key)===job)iconJobs.delete(key);});
  }
  iconJobs.get(key).then(best=>{if(best&&img.isConnected&&iconTokens.get(img)===token){img.onerror=failed||null;img.hidden=false;delete img.parentElement?.dataset.fallback;img.src=best.src;}});
  };
  if(refresh || !startupIconQueue)improve();else afterInitialRender(()=>{if(img.isConnected)improve();});
}
// Full Tiles: brand defaults work even when remote pixel access is blocked.
const tileAnalysisCache = new Map();
function rememberTileAnalysis(key,job){
  tileAnalysisCache.delete(key);tileAnalysisCache.set(key,job);
  let size=0;for(const k of tileAnalysisCache.keys())size+=k.length;
  while(tileAnalysisCache.size>80||size>200000){const oldest=tileAnalysisCache.keys().next().value;size-=oldest.length;tileAnalysisCache.delete(oldest);}
}
function tileBrand(host) {
  const matches = domain => host === domain || host.endsWith('.' + domain);
  if (matches('reddit.com')) return {bg:'#ff4500', full:true};
  if (matches('bbc.co.uk') || matches('bbc.com')) return {bg:'#ffffff', full:false};
  if (matches('pahe.in') || matches('pahe.ph') || matches('pahe.li') || matches('pahe.ink') || matches('pahe.me')) return {bg:'#ffffff', full:false};
  if (matches('greasyfork.org')) return {bg:'#000000', full:true};
  if (matches('mobilism.org')) return {bg:'#000000', full:true};
  return null;
}
function analyseTileImage(image) {
  const c=document.createElement('canvas'); c.width=c.height=48;
  const ctx=c.getContext('2d',{willReadFrequently:true});
  let d;try{ctx.drawImage(image,0,0,48,48);d=ctx.getImageData(0,0,48,48).data;}finally{c.width=c.height=0;}
  let opaque=0, light=0, dark=0; const edges=new Map(), colors=new Map();
  for(let y=0;y<48;y++)for(let x=0;x<48;x++){
    const i=(y*48+x)*4;if(d[i+3]<240)continue;opaque++;
    const lum=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2];
    if(lum>185)light++; if(lum<75)dark++;
    const k=[d[i],d[i+1],d[i+2]].map(v=>Math.min(255,Math.round(v/8)*8)).join(',');
    colors.set(k,(colors.get(k)||0)+1);
    if(x<4||x>43||y<4||y>43)edges.set(k,(edges.get(k)||0)+1);
  }
  const most=map=>{let best;for(const pair of map)if(!best||pair[1]>best[1])best=pair;return best;};
  const edge=most(edges),dominant=most(colors);
  if(edge&&edge[1]>180)return {bg:'rgb('+edge[0]+')',full:true};
  if(opaque>1200&&dominant&&dominant[1]>opaque*.55&&dominant[0].split(',').map(Number).some((v,i,a)=>Math.max(...a)-Math.min(...a)>65))return {bg:'rgb('+dominant[0]+')',full:true};
  return {bg:light>dark*2?'#25262b':'#ffffff',full:opaque>2150};
}
function adaptTile(tile,img,site){
  tile.classList.add('adaptive-tile');
  const brand=site.iconData||site.iconUrl?null:tileBrand(new URL(site.url).hostname);
  function apply(result){
    const bg=site.tileColor||result.bg;
    tile.style.setProperty('--adaptive-bg',bg);
    const rgb=bg.startsWith('#') ? (bg.length===7 ? bg.slice(1).match(/../g).map(v=>parseInt(v,16)) : []) : (bg.match(/\d+/g)||[]).map(Number);
    tile.classList.toggle('dark-tile',rgb.length===3 && Math.max(...rgb)<=40);
    img.classList.toggle('tile-inset',!result.full);
  }
  const fallback=brand||{bg:'#ffffff',full:true};
  apply(fallback);
  function loaded(){
    if(brand)return;
    const key=img.currentSrc||img.src;
    if(!key)return;
    if(!tileAnalysisCache.has(key)){
      const job=new Promise(resolve=>{
        if(site.iconData){try{resolve(analyseTileImage(img));}catch{resolve(fallback);}return;}
        const probe=new Image();probe.crossOrigin='anonymous';
        let done=false;const finish=result=>{if(done)return;done=true;clearTimeout(timer);probe.onload=probe.onerror=null;probe.removeAttribute('src');resolve(result);};
        const timer=setTimeout(()=>finish(fallback),2500);
        probe.onload=()=>{try{finish(analyseTileImage(probe));}catch{finish(fallback);}};
        probe.onerror=()=>finish(fallback);probe.src=key;
      });
      rememberTileAnalysis(key,job);
    }
    tileAnalysisCache.get(key).then(result=>{if((img.currentSrc||img.src)===key)apply(result);});
  }
  img.addEventListener('load',loaded);if(img.complete&&img.naturalWidth)loaded();
}

function makeIcon(site) {
  const icon = document.createElement("div");
  icon.className = "icon";
  if(site.type==="folder"){icon.classList.add("folder-icon");for(const item of site.items.slice(0,4)){const mini=makeIcon(item);mini.classList.add("folder-mini");icon.append(mini);}if(!site.items.length)icon.textContent="▦";return icon;}
  const img = document.createElement("img");
  const host = new URL(site.url).hostname;
  img.alt = "";
  img.decoding = "async";
  img.loading = "eager";
  img.fetchPriority = "auto";
  img.onerror = () => {
    img.hidden=true;
    icon.dataset.fallback=site.name.charAt(0).toUpperCase();
  };
  icon.appendChild(img);
  // Favicon artwork uses a bounded local cache and guarded asynchronous updates.
  if (site.iconData || site.iconUrl) img.src = site.iconData || site.iconUrl;
  else loadWebsiteIcon(img,new URL(site.url),img.onerror,false,site.iconSource);
  if(preferences.iconStyle==="adaptive") adaptTile(icon,img,site);
  if(preferences.iconStyle==='glass'){
    const brand=tileBrand(host);if(brand)icon.style.setProperty('--glass-bg',brand.bg);
    const loaded=()=>{if(brand)return;const key=img.currentSrc||img.src;if(!key)return;
      let job=tileAnalysisCache.get(key);if(!job){try{job=Promise.resolve(analyseTileImage(img));rememberTileAnalysis(key,job);}catch{return;}}
      job.then(result=>{if((img.currentSrc||img.src)===key)icon.style.setProperty('--glass-bg',result.bg);});};
    img.addEventListener('load',loaded);if(img.complete&&img.naturalWidth)loaded();
  }
  return icon;
}

function findFreeShortcut(){
 const capacity=preferences.gridColumns*preferences.gridRows;
 const pages=[activePage,...Array.from({length:preferences.pageCount},(_,i)=>i).filter(i=>i!==activePage)];
 for(const p of pages){
  if(p>=preferences.pageCount)continue;
  const i=allSites.findIndex((site,k)=>!site&&Math.floor(k/18)===p&&k%18<capacity);
  if(i>=0)return i;
 }
 return preferences.layoutStyle==='grouped'?allSites.indexOf(null):-1;
}
// Shared icon reuse for standard and grouped layouts. Folders are always rebuilt.
function collectPreviousIcons(){
 const icons=new Map();
 for(const slot of shortcuts.querySelectorAll(".slot[data-site-url]")){
  const icon=slot.querySelector(".icon"),key=slot.dataset.siteUrl+"|"+(slotIconKeys.get(slot)||"");
  if(icon&&!icons.has(key))icons.set(key,icon);
 }
 return icons;
}
function appendShortcutIcon(slot,site,previousIcons){
 if(site.type==="folder"){slot.append(makeIcon(site));return;}
 slot.dataset.siteUrl=site.url;
 const iconKey=(site.iconData||site.iconUrl||"")+"|"+(site.tileColor||"")+"|"+(site.iconSource||"")+"|"+preferences.iconStyle+"|"+(iconVersions.get(new URL(site.url).hostname)||"");
 slotIconKeys.set(slot,iconKey);
 const key=site.url+"|"+iconKey;
 slot.append(previousIcons.get(key)||makeIcon(site));previousIcons.delete(key);
}
function renderGrouped() {
  const scroll=window.scrollY;
  const previousIcons=collectPreviousIcons();
  const groups=NTPureGroups.list(preferences.groups);
  const entries=new Map(groups.map(g=>[g.id,[]]));
  allSites.forEach((site,i)=>{if(site)entries.get(NTPureGroups.groupOf(site,preferences.groups)).push([site,i]);});
  const fragment=document.createDocumentFragment();
  const firstFree=()=>findFreeShortcut();
  const canAdd=firstFree()>=0;
  for(const group of groups){
    const items=entries.get(group.id);
    if(!items.length && !editMode && groups.length>1 && group.id==="general")continue;
    const section=document.createElement("section");section.className="shortcut-group";
    const heading=document.createElement("h2");heading.textContent=group.name;section.append(heading);
    const grid=document.createElement("div");grid.className="group-grid";
    for(const [site,i] of items){
      const slot=document.createElement("button");slot.type="button";slot.className="slot";slot.dataset.index=String(i);
      slot.setAttribute("aria-label",site.name);
      appendShortcutIcon(slot,site,previousIcons);
      const label=document.createElement("span");label.className="label";label.textContent=site.name;slot.append(label);
      slot.onclick=()=>{if(editMode||site.type==="folder"){activePage=Math.floor(i/18);sites=allSites.slice(activePage*18,activePage*18+18);if(site.type==="folder")openFolder(i%18,editMode);else openGroupedItem(i,group.id);}else location.assign(site.url);};
      slot.oncontextmenu=e=>{e.preventDefault();openGroupedItem(i,group.id);};
      grid.append(slot);
    }
    if(canAdd){
      const add=document.createElement("button");add.type="button";add.className="slot empty";add.setAttribute("aria-label","Add shortcut to "+group.name);
      const icon=document.createElement("div");icon.className="icon";icon.textContent="+";
      const label=document.createElement("span");label.className="label";label.textContent="Add";
      add.append(icon,label);
      add.onclick=()=>{const i=firstFree();if(i>=0)openGroupedItem(i,group.id);};grid.append(add);
    }
    section.append(grid);fragment.append(section);
  }
  shortcuts.replaceChildren(fragment);if(scroll)window.scrollTo(0,scroll);
}
function render() {
  renderDots();
  if(preferences.layoutStyle==="grouped"){renderGrouped();return;}
  // Keep already-loaded icon elements when rebuilding the grid.
  // Moving an existing image node avoids resetting its loading state.
  const previousIcons=collectPreviousIcons();
  const fragment = document.createDocumentFragment();

  for (let i = 0; i < preferences.gridColumns * preferences.gridRows; i++) {
    const site = sites[i];
    const slot = document.createElement("div");
    slot.className = "slot";
    slot.dataset.index = String(i);
    slot.tabIndex = 0;
    slot.setAttribute("role","button");
    slot.setAttribute("aria-label",site?.name || "Add shortcut");
    slot.addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();if(!event.repeat)slot.click();}});

    const label = document.createElement("span");
    label.className = "label";

    if (!site) {
      slot.classList.add("empty");

      const icon = document.createElement("div");
      icon.className = "icon";
      icon.textContent = "+";

      label.textContent = "Add shortcut";
      slot.append(icon, label);

      slot.addEventListener("click", () => openModal(i));
    } else {
      appendShortcutIcon(slot,site,previousIcons);

      label.textContent = site.name;
      slot.appendChild(label);

      // Hold to drag. The editor never opens from a stationary hold.
      let pointerId = null;
      let holdTimer = null;
      let startX = 0, startY = 0;
      let armed = false, moving = false, suppressClick = false;
      let targetIndex = null;
      let suppressionTimer = null;
      let originRect = null;
      let slotRects = null;
      let liveTarget = null;
      let lastX = 0, lastY = 0;
      let animationFrame = null;
      let mergeTimer = null, mergeTarget = null, mergeReady = false;
      function clearMerge(){clearTimeout(mergeTimer);mergeTimer=null;mergeTarget=null;mergeReady=false;highlight(null);}
      function trackTarget(index,x,y){
        const r=slotRects?.[index], dest=sites[index];
        const eligible=index!==null&&index!==i&&site.type!=="folder"&&dest&&(dest.type!=="folder"||dest.items.length<24)&&r&&Math.abs(x-r.left-r.width/2)<r.width*.32&&Math.abs(y-r.top-r.height/2)<r.height*.32;
        if(!eligible){clearMerge();setLiveTarget(index===i?null:index);return;}
        if(mergeTarget===index)return;
        clearMerge();mergeTarget=index;setLiveTarget(null);
        mergeTimer=setTimeout(()=>{if(moving&&mergeTarget===index){mergeReady=true;highlight(index);}},550);
      }

      function updateLivePosition() {
        animationFrame = null;
        if (!moving || !originRect) return;
        slot.style.transform = `translate3d(${lastX - startX}px, ${lastY - startY}px, 0) scale(1.05)`;
      }
      function setLiveTarget(index) {
        if (liveTarget === index) return;
        if (liveTarget !== null) {
          const old = shortcuts.children[liveTarget];
          if (old) { old.style.transform = ""; old.classList.remove("slot-displaced"); }
        }
        liveTarget = index;
        if (index !== null && index !== i && slotRects) {
          const target = shortcuts.children[index];
          if (target) {
            const dx = originRect.left - slotRects[index].left;
            const dy = originRect.top - slotRects[index].top;
            target.classList.add("slot-displaced");
            target.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
          }
        }
      }
      function findLiveTarget(x, y) {
        if (!slotRects) return null;
        const bounds = shortcuts.getBoundingClientRect();
        if (x < bounds.left || x > bounds.right || y < bounds.top || y > bounds.bottom) return null;
        let best = null, distance = Infinity;
        for (let j = 0; j < slotRects.length; j++) {
          const rect = slotRects[j];
          const d = Math.hypot(x - (rect.left + rect.width / 2), y - (rect.top + rect.height / 2));
          if (d < distance) { distance = d; best = j; }
        }
        return best;
      }

      function highlight(index) {
        const next = index !== i ? index : null;
        if (highlightedTarget === next) return;
        if (highlightedTarget !== null) {
          const previous = shortcuts.children[highlightedTarget];
          if (previous) previous.classList.remove("drag-over");
        }
        highlightedTarget = next;
        if (next !== null) {
          const target = shortcuts.children[next];
          if (target) target.classList.add("drag-over");
        }
      }
      function resetGesture(cancelled = false) {
        clearTimeout(holdTimer);
        if (pointerId === null) return;
        const wasDrag = armed || moving;
        const destination = targetIndex;
        const merge = mergeReady && mergeTarget === destination;
        clearMerge();
        const changed = moving && !cancelled && destination !== null && destination !== i;
        if (animationFrame !== null) cancelAnimationFrame(animationFrame);
        animationFrame = null;
        setLiveTarget(null);
        slot.style.transform = "";
        slot.classList.remove("drag-ready", "dragging");
        if (wasDrag) {
          suppressClick = true;
          clearTimeout(suppressionTimer);
          suppressionTimer = setTimeout(() => { suppressClick = false; }, 700);
        }
        pointerId = null;
        armed = moving = false;
        originRect = slotRects = null;
        liveTarget = null;
        highlight(null);
        if (changed) {
          const before=JSON.stringify(sites);
          if(merge && sites[i]?.type!=="folder" && sites[destination]){
            const dest=sites[destination];
            if(dest.type==="folder" && dest.items.length<24){dest.items.push(sites[i]);sites[i]=null;}
            else if(dest.type!=="folder"){sites[destination]={type:"folder",name:"Folder",...NTPureGroups.id(dest),items:[dest,sites[i]]};sites[i]=null;}
          }else [sites[i], sites[destination]] = [sites[destination], sites[i]];
          try{saveSites();}catch(err){sites=JSON.parse(before);allSites.splice(activePage*18,18,...sites);if(err?.message?.startsWith("Shortcuts changed")){loadSites();ntpNotice(err.message);}else alert("Unable to save changes. Storage may be full.");}
          render();
        }
      }
      slot.addEventListener("pointerdown", event => {
        if (editMode || event.button !== 0 || pointerId !== null || !modal.hidden) return;
        pointerId = event.pointerId;
        // Keep touch events directed to the shortcut throughout the hold and drag.
        try { slot.setPointerCapture(event.pointerId); } catch {}
        startX = event.clientX;
        startY = event.clientY;
        targetIndex = null;
        originRect = slotRects = null;
        liveTarget = null;
        armed = moving = false;
        clearTimeout(holdTimer);
        // Leave ordinary taps uncaptured so the browser can handle them naturally.
        holdTimer = setTimeout(() => {
          if (pointerId !== event.pointerId) return;
          armed = true;
                  slotRects = Array.from(shortcuts.children, el => el.getBoundingClientRect());
          originRect = slotRects[i];
          slot.classList.add("drag-ready");
        }, 450);
      });
      slot.addEventListener("pointermove", event => {
        if (pointerId !== event.pointerId) return;
        const distance = Math.hypot(event.clientX - startX, event.clientY - startY);
        if (!armed) {
          if (distance > 12) resetGesture(true);
          return;
        }
        if (distance > 9) {
          moving = true;
          slot.classList.remove("drag-ready");
          slot.classList.add("dragging");
        }
        if (moving) {
          event.preventDefault();
          lastX = event.clientX;
          lastY = event.clientY;
          if (animationFrame === null) animationFrame = requestAnimationFrame(updateLivePosition);
          targetIndex = findLiveTarget(event.clientX, event.clientY);
          trackTarget(targetIndex,event.clientX,event.clientY);
        }
      });
      slot.addEventListener("pointerup", event => {
        if (pointerId === event.pointerId) resetGesture(false);
      });
      slot.addEventListener("pointercancel", event => {
        if (pointerId === event.pointerId) resetGesture(true);
      });
      slot.addEventListener("lostpointercapture", event => {
        if (pointerId === event.pointerId) resetGesture(true);
      });
      slot.addEventListener("contextmenu", event => {
        event.preventDefault();
        // A touch long-press may synthesize a context menu: never open Edit for it.
        if (event.pointerType === "touch" || pointerId !== null) return;
        if (modal.hidden) openModal(i);
      });
      slot.addEventListener("click", event => {
        if (suppressClick || !modal.hidden) {
          event.preventDefault();
          return;
        }
        if (editMode) {
          event.preventDefault();
          openModal(i);
          return;
        }
        // Navigate on the first tap; no 350ms double-tap wait.
        if(site.type==="folder")openFolder(i,false);else window.location.assign(site.url);
      });
    }

    fragment.appendChild(slot);
  }
  highlightedTarget = null;
  shortcuts.replaceChildren(fragment);
}


// Clock/date preference and settings
const SETTINGS_KEY = "ntp-am-settings-v1";
const clockPanel = document.getElementById("clock-panel");
const clockTime = document.getElementById("clock-time");
const clockDate = document.getElementById("clock-date");

let preferences = { showClock: true, gridColumns: 4, gridRows: 2, gridBottomPosition: 80, iconSize: "medium", showLabels: true, iconStyle: "floating" };

function loadPreferences() {
  const oldLayout = `${preferences.layoutStyle}|${JSON.stringify(preferences.groups)}|${activePage}|${preferences.gridColumns}|${preferences.gridRows}|${preferences.iconStyle}`;
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {}; } catch {}
  Object.assign(preferences, normalizeNtpPreferences(saved));
  if(preferences.layoutStyle!=="grouped"&&activePage>=preferences.pageCount){activePage=0;sites=allSites.slice(0,18);}
  applyClockVisibility();
  scheduleClock();
  applyShortcutAppearance();
  if(document.getElementById("wall-adjust").hidden)applyWallpaper();
  const newLayout = `${preferences.layoutStyle}|${JSON.stringify(preferences.groups)}|${activePage}|${preferences.gridColumns}|${preferences.gridRows}|${preferences.iconStyle}`;
  if(oldLayout!==newLayout||!shortcuts.children.length)render();else renderDots();
}
function applyShortcutAppearance() {
  document.documentElement.style.setProperty("--ntp-bg",preferences.backgroundColor);
  document.documentElement.style.setProperty("--ntp-cog",preferences.cogColor);
  document.documentElement.style.setProperty("--ntp-cog-size",preferences.cogSize+"px");
  shortcuts.style.setProperty("--gap-x",preferences.gapX+"px");
  shortcuts.style.setProperty("--gap-y",preferences.gapY+"px");
  clockTime.style.fontSize=preferences.clockSize+"px"; clockPanel.style.color=preferences.clockColor; clockTime.style.color=preferences.clockColor; clockDate.style.color=preferences.clockColor;
  shortcuts.style.setProperty("--grid-columns", String(preferences.gridColumns));
  shortcuts.style.setProperty("--grid-lift", String((80 - preferences.gridBottomPosition) * 0.5) + "vh");
  shortcuts.style.setProperty("--chosen-icon",preferences.iconSize+"px");
  const wideWidth=24+preferences.gridColumns*Math.max(100,preferences.iconSize+36)+(preferences.gridColumns-1)*preferences.gapX;
  shortcuts.style.setProperty("--wide-grid-width",wideWidth+"px");
  shortcuts.style.setProperty("--wide-group-width",Math.max(520,Math.min(900,wideWidth))+"px");
  document.documentElement.style.setProperty("--landscape-clock-size",preferences.clockSize+"px");
  shortcuts.dataset.iconStyle = preferences.iconStyle;
  document.body.classList.toggle("grouped-layout",preferences.layoutStyle==="grouped");
  shortcuts.style.setProperty("--glass-smoke",preferences.glassSmoke/100);
  shortcuts.style.setProperty("--glass-shine",preferences.glassShine);
  shortcuts.classList.toggle("hide-labels", !preferences.showLabels);
}


function applyClockVisibility() {
  clockPanel.hidden = !preferences.showClock;
}

const timeFormatter = new Intl.DateTimeFormat(undefined, {
  hour: "2-digit", minute: "2-digit", hourCycle: "h23"
});
const dateFormatter = new Intl.DateTimeFormat(undefined, {
  weekday: "long", day: "numeric", month: "long", year: "numeric"
});
let lastClockMinute = "";
let clockTimer = null;
function updateClock() {
  if (!preferences.showClock || document.hidden) return;
  const now = new Date();
  const minute = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${now.getHours()}-${now.getMinutes()}`;
  if (minute === lastClockMinute) return;
  lastClockMinute = minute;
  clockTime.textContent = timeFormatter.format(now);
  clockDate.textContent = dateFormatter.format(now);
}
function scheduleClock() {
  clearTimeout(clockTimer);
  if (!preferences.showClock || document.hidden) return;
  updateClock();
  // Align updates with the minute boundary instead of formatting every 15 seconds.
  clockTimer = setTimeout(scheduleClock, 60000 - Date.now() % 60000 + 30);
}
document.addEventListener("visibilitychange", scheduleClock);


// Render the wallpaper as a genuine image, independently of CSS background painting.
const WALLPAPER_KEY = "ntp-am-wallpaper-v1";
let lastWallpaperRaw, lastWallpaperValue={};
function readWallpaper(){try{const raw=localStorage.getItem(WALLPAPER_KEY);if(raw!==lastWallpaperRaw){lastWallpaperValue=JSON.parse(raw)||{};lastWallpaperRaw=raw;}return lastWallpaperValue;}catch{return {};}}
function applyWallpaper(preview = null) {
  const layer = document.getElementById("wallpaper-layer");
  if (!layer) return;
  let wallpaper = {};
  wallpaper = preview || readWallpaper();
  const source = typeof wallpaper.image === "string" && /^data:image\/(jpeg|png|webp);base64,/.test(wallpaper.image) ? wallpaper.image : "";
  let photo = document.getElementById("ntpure-wallpaper-photo");
  if (!photo) {
    photo = document.createElement("img");
    photo.id = "ntpure-wallpaper-photo";
    photo.alt = "";
    photo.setAttribute("aria-hidden", "true");
    photo.decoding = "async";
    photo.addEventListener("load",()=>paintWallpaperCrop(photo,preferences));
    layer.appendChild(photo);
  }
  let shade = document.getElementById("ntpure-wallpaper-shade");
  if (!shade) {
    shade = document.createElement("div");
    shade.id = "ntpure-wallpaper-shade";
    layer.appendChild(shade);
  }
  paintWallpaperCrop(photo,preferences);
  if (source) {
    if (photo.getAttribute("src") !== source) photo.src = source;
    photo.style.display = "block";
    shade.style.display = "block";
    const darkness = Math.min(90, Math.max(0, Number(wallpaper.darkness ?? 35) || 0)) / 100;
    shade.style.backgroundColor = `rgba(0,0,0,${darkness})`;
  } else {
    photo.removeAttribute("src");
    photo.style.display = "none";
    shade.style.display = "none";
  }
  layer.style.backgroundImage = "none";
}
window.applyNtpWallpaper = applyWallpaper;
window.applyNtpWallpaperDarkness = value => {const shade=document.getElementById("ntpure-wallpaper-shade");if(shade&&Number.isFinite(value))shade.style.backgroundColor=`rgba(0,0,0,${Math.max(0,Math.min(90,value))/100})`;};
window.addEventListener("storage", event => {
  if(event.key === STORAGE_KEY||event.key===null){
    const changed=event.newValue!==lastSitesRaw||event.key===null;
    if(changed){
      const editing=!modal.hidden||!document.getElementById('folder-overlay').hidden;
      if(!modal.hidden)closeModal();window.closeNtpFolder?.();
      loadSites();render();if(editing)ntpNotice('Shortcuts changed in another tab. Reopen the editor to continue.');
    }
  }
  if ((event.key === WALLPAPER_KEY||event.key===null)&&document.getElementById("wall-adjust").hidden) applyWallpaper();
  if (event.key === SETTINGS_KEY||event.key===null) {
    let saved={};try{saved=JSON.parse(localStorage.getItem(SETTINGS_KEY)||'{}');}catch{}
    const next=normalizeNtpPreferences(saved);
    if(['layoutStyle','pageCount','gridColumns','gridRows'].some(k=>next[k]!==preferences[k])||JSON.stringify(next.groups)!==JSON.stringify(preferences.groups)){
      const editing=!modal.hidden||!document.getElementById('folder-overlay').hidden;
      if(!modal.hidden)closeModal();window.closeNtpFolder?.();if(editing)ntpNotice('Grid layout changed. Reopen the editor to continue.');
    }
    loadPreferences();
  }
});


function renderDots(){
  const nav=document.getElementById('page-dots');
  if(preferences.layoutStyle==='grouped'){nav.hidden=true;nav.replaceChildren();return;}
  const populated=Array.from({length:preferences.pageCount},(_,i)=>i).filter(i=>(i===activePage?sites:allSites.slice(i*18,i*18+18)).some(Boolean));
  nav.hidden=populated.length<=1;
  nav.replaceChildren();
  if(nav.hidden)return;
  for(const i of populated){const b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Page '+(i+1));b.setAttribute('aria-current',String(i===activePage));b.onclick=()=>switchPage(i);nav.append(b);}
}
// A content script may request the same empty editor as a normal tap.
 // Never place a shortcut over an existing entry, even on a wholly empty page.
document.addEventListener('ntpure-open-empty-shortcut',e=>{
 if(!modal.hidden||!document.getElementById('folder-overlay').hidden||!document.getElementById('wall-adjust').hidden||document.getElementById('settings-sheet').getAttribute('aria-hidden')==='false')return;
 const absolute=findFreeShortcut();if(absolute<0)return;
 if(preferences.layoutStyle==='grouped')openGroupedItem(absolute,'general');
 else {switchPage(Math.floor(absolute/18));pendingGroup='general';openModal(absolute%18);}
 e.preventDefault();
});
function switchPage(i){if(preferences.layoutStyle==='grouped'||i<0||i>=preferences.pageCount||i===activePage||!modal.hidden)return;activePage=i;sites=allSites.slice(i*18,i*18+18);render();if(editMode)positionEditModeBar();}
let swipe=null;let swipeBlock=0;
document.querySelector('main').addEventListener('pointerdown',e=>{if(preferences.layoutStyle!=='grouped'&&e.pointerType==='touch'&&!e.target.closest('button')&&!editMode)swipe={x:e.clientX,y:e.clientY,t:performance.now(),id:e.pointerId};});
document.querySelector('main').addEventListener('pointerup',e=>{if(!swipe||swipe.id!==e.pointerId)return;const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;if(performance.now()-swipe.t<430&&Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5&&preferences.pageCount>1){swipeBlock=performance.now()+500;switchPage(activePage+(dx<0?1:-1));}swipe=null;},true);
document.querySelector('main').addEventListener('pointercancel',()=>swipe=null);
document.querySelector('main').addEventListener('click',e=>{if(performance.now()<swipeBlock){e.preventDefault();e.stopImmediatePropagation();}},true);
loadSites();
loadPreferences();
initFolders();
// Two animation frames allow an initial paint; timer also covers hidden tabs.
const startupIconTimer = setTimeout(releaseStartupIcons, 250);
requestAnimationFrame(()=>requestAnimationFrame(()=>{clearTimeout(startupIconTimer);releaseStartupIcons();}));

window.addEventListener('resize',()=>{if(editMode)positionEditModeBar();});
if('ResizeObserver' in window) new ResizeObserver(()=>{if(editMode)positionEditModeBar();}).observe(document.getElementById('shortcuts'));

// Optional local diagnostic: append ?perf=1 to the page URL and view the console.
if (new URLSearchParams(location.search).has('perf')) {
  const measure = () => {
    const nav = performance.getEntriesByType('navigation')[0];
    console.info('[NTPure performance]', {
      domReadyMs: Math.round(nav?.domContentLoadedEventEnd ?? 0),
      loadMs: Math.round(nav?.loadEventEnd ?? 0),
      shortcuts: document.querySelectorAll('#shortcuts .slot').length,
      wallpaperEnabled: Boolean(document.getElementById("ntpure-wallpaper-photo")?.getAttribute("src"))
    });
  };
  window.addEventListener('load', () => setTimeout(measure, 0), {once:true});
  document.getElementById('shortcuts').addEventListener('click', event => {
    const slot = event.target.closest('.slot[data-site-url]');
    if (slot) console.info('[NTPure performance] Shortcut click dispatched', performance.now().toFixed(1), slot.dataset.siteUrl);
  }, {capture:true});
}

function wallpaperGeometry(photo,p){
 const w=photo.parentElement.clientWidth,h=photo.parentElement.clientHeight;
 const iw=photo.naturalWidth,ih=photo.naturalHeight;if(!iw||!ih||!w||!h)return null;
 const cover=Math.max(w/iw,h/ih),fit=Math.min(w/iw,h/ih);
 const scale=Math.max(fit,cover*p.wallZoom/100),width=iw*scale,height=ih*scale;
 return {w,h,width,height,x:(w-width)*p.wallX/100,y:(h-height)*p.wallY/100,min:100*fit/cover};
}
function paintWallpaperCrop(photo,p){
 if(!photo)return;const g=wallpaperGeometry(photo,p);if(!g)return;
 for(const [k,v] of Object.entries({width:g.width+'px',height:g.height+'px',left:g.x+'px',top:g.y+'px',right:'auto',bottom:'auto',transform:'none','object-fit':'fill'}))photo.style.setProperty(k,v,'important');
}
(()=>{
 const overlay=document.getElementById('wall-adjust'),points=new Map();let draft,base;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const photo=()=>document.getElementById('ntpure-wallpaper-photo');
 const range=document.getElementById('wall-zoom'),dim=document.getElementById('wall-dim'),dimOut=document.getElementById('wall-dim-out');
 let draftDarkness=35, pendingImage=null, starting=false, wallpaperRevision=null,cropRevision=null;
 const paint=()=>{paintWallpaperCrop(photo(),draft);range.value=draft.wallZoom;dim.value=draftDarkness;dimOut.textContent=draftDarkness+'%';window.applyNtpWallpaperDarkness(draftDarkness);};
 function snapshot(){const a=[...points.values()];if(!a.length)return;const g=wallpaperGeometry(photo(),draft);if(!g)return;const x=a.length===2?(a[0].x+a[1].x)/2:a[0].x,y=a.length===2?(a[0].y+a[1].y)/2:a[0].y;base={...draft,g,x,y,dist:a.length===2?Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y):0};}
 function move(){if(!base)return;const a=[...points.values()];if(!a.length)return;const x=a.length===2?(a[0].x+a[1].x)/2:a[0].x,y=a.length===2?(a[0].y+a[1].y)/2:a[0].y,dist=a.length===2?Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y):0;
 draft.wallZoom=clamp(base.wallZoom*(base.dist&&dist?dist/base.dist:1),base.g.min,300);const g=wallpaperGeometry(photo(),draft);if(!g)return;
 const left=x-(base.x-base.g.x)*g.width/base.g.width,top=y-(base.y-base.g.y)*g.height/base.g.height;
 draft.wallX=Math.abs(g.w-g.width)<0.01?50:clamp(left/(g.w-g.width)*100,0,100);draft.wallY=Math.abs(g.h-g.height)<0.01?50:clamp(top/(g.h-g.height)*100,0,100);paint();}
 window.startWallpaperAdjust=async(image=null)=>{
  if(starting||!overlay.hidden)return false;
  if(image!==null&&!ntpIsImageData(image))return false;
  starting=true;
  try{
   const saved=readWallpaper();
   if(image!==null)ntpCheckImageData(image);
   pendingImage=image;wallpaperRevision=localStorage.getItem(WALLPAPER_KEY);cropRevision=[preferences.wallZoom,preferences.wallX,preferences.wallY];
   draftDarkness=clamp(Number(saved.darkness??35)||0,0,90);
   applyWallpaper(image===null?null:{image,darkness:draftDarkness});
   const img=photo();if(!img?.getAttribute('src'))throw Error('No wallpaper');
   try{await img.decode();}catch{if(!img.naturalWidth)throw Error('Image unavailable');}
   if(img.naturalWidth*img.naturalHeight>NTPURE_MAX_IMAGE_PIXELS)throw Error('Image is too large');
   draft={wallZoom:preferences.wallZoom,wallX:preferences.wallX,wallY:preferences.wallY};
   const g=wallpaperGeometry(img,draft);if(!g)throw Error('Image unavailable');
   draft.wallZoom=clamp(draft.wallZoom,g.min,300);range.min=g.min;points.clear();base=null;overlay.hidden=false;
   paint();document.getElementById('wall-adjust-error').textContent='';enterNtpLayer(overlay,document.getElementById('wall-cancel'),()=>close());return true;
  }catch{pendingImage=null;draft=null;wallpaperRevision=null;cropRevision=null;points.clear();base=null;applyWallpaper();return false;}finally{starting=false;}
 };
 // Touch events with non-passive handlers prevent native browser pinch/scroll.
 function touches(e){if(e.target.closest('.wall-adjust-tools'))return;e.preventDefault();points.clear();for(const t of Array.from(e.touches).slice(0,2))points.set(t.identifier,{x:t.clientX,y:t.clientY});if(e.type==='touchmove')move();else snapshot();}
 for(const type of ['touchstart','touchmove','touchend','touchcancel'])overlay.addEventListener(type,touches,{passive:false});
 overlay.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||e.target.closest('.wall-adjust-tools'))return;overlay.setPointerCapture(e.pointerId);points.set(e.pointerId,{x:e.clientX,y:e.clientY});snapshot();});
 overlay.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||!points.has(e.pointerId))return;points.set(e.pointerId,{x:e.clientX,y:e.clientY});move();});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])overlay.addEventListener(type,e=>{if(e.pointerType!=='touch'&&points.delete(e.pointerId))snapshot();});
 range.oninput=()=>{if(draft){draft.wallZoom=Number(range.value);paint();}};
 dim.oninput=()=>{if(draft){draftDarkness=clamp(Number(dim.value),0,90);dimOut.textContent=draftDarkness+'%';window.applyNtpWallpaperDarkness(draftDarkness);}};
 function close(saved=false){
  const wasUpload=pendingImage!==null;
  overlay.hidden=true;points.clear();base=null;draft=null;pendingImage=null;wallpaperRevision=null;cropRevision=null;applyWallpaper();leaveNtpLayer(overlay);
  if(wasUpload)document.getElementById('settings-frame')?.contentWindow?.postMessage({type:'ntpure-wallpaper-result',status:saved?'saved':'cancelled'},location.origin);
 }
 // Write the original image first; downsample only if the browser quota rejects it.
 function persistNewWallpaper(wallpaper){
  try{ntpWriteWithCacheRetry(localStorage,WALLPAPER_KEY,JSON.stringify(wallpaper));return;}catch{}
  const img=photo();
  for(const max of [1920,1280,960,640]){
   const ratio=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));
   const canvas=document.createElement('canvas');
   canvas.width=Math.max(1,Math.round(img.naturalWidth*ratio));canvas.height=Math.max(1,Math.round(img.naturalHeight*ratio));
   let resized;try{const ctx=canvas.getContext('2d');if(!ctx)break;
   ctx.drawImage(img,0,0,canvas.width,canvas.height);
   resized=canvas.toDataURL('image/jpeg',0.85);}finally{canvas.width=canvas.height=0;}
   if(!resized.startsWith('data:image/jpeg;base64,'))break;
   try{ntpWriteWithCacheRetry(localStorage,WALLPAPER_KEY,JSON.stringify({...wallpaper,image:resized}));return;}catch{}
  }
  throw Error('Not enough storage for wallpaper');
 }
 document.getElementById('wall-cancel').onclick=()=>close();
 document.getElementById('wall-reset').onclick=()=>{draft={wallZoom:100,wallX:50,wallY:50};draftDarkness=35;paint();};
 document.getElementById('wall-fit').onclick=()=>{draft={wallZoom:Number(range.min),wallX:50,wallY:50};paint();};
 document.getElementById('wall-save').onclick=()=>{
  if(!draft)return;
  try{
   const raw=localStorage.getItem(SETTINGS_KEY),saved=JSON.parse(raw||'{}'),wallpaper=readWallpaper();
   if(pendingImage===null&&!wallpaper.image)throw Error('Wallpaper unavailable');
   const current = normalizeNtpPreferences(saved);
   if(localStorage.getItem(WALLPAPER_KEY)!==wallpaperRevision||[current.wallZoom,current.wallX,current.wallY].some((v,i)=>v!==cropRevision[i]))throw Error('Wallpaper changed in another tab. Cancel and reopen adjustment.');
   const cropChanged = Object.keys(draft).some(key => current[key] !== draft[key]);
   if(cropChanged)ntpWriteWithCacheRetry(localStorage,SETTINGS_KEY,JSON.stringify({...saved,...draft}));
   try{if(pendingImage!==null)persistNewWallpaper({image:pendingImage,darkness:draftDarkness});else if(Number(wallpaper.darkness??35)!==draftDarkness)ntpWriteWithCacheRetry(localStorage,WALLPAPER_KEY,JSON.stringify({...wallpaper,darkness:draftDarkness}));}
   catch(e){if(cropChanged){if(raw===null)localStorage.removeItem(SETTINGS_KEY);else localStorage.setItem(SETTINGS_KEY,raw);}throw e;}
   Object.assign(preferences,draft);close(true);
  }catch(err){document.getElementById('wall-adjust-error').textContent=err?.message?.startsWith('Wallpaper changed')?err.message:'Unable to save wallpaper adjustment.';}
 };

 window.addEventListener('resize',()=>{if(!overlay.hidden&&draft){const g=wallpaperGeometry(photo(),draft);if(g){range.min=g.min;draft.wallZoom=Math.max(g.min,draft.wallZoom);paint();}}else paintWallpaperCrop(photo(),preferences);});
})();

function initFolders(){
 const $=id=>document.getElementById(id), overlay=$('folder-overlay');let index=-1, managing=false;
 const current=()=>sites[index];
 const folderDragCleanups=new Set();
 function clearFolderRows(){
  for(const cancel of folderDragCleanups)cancel();
  folderDragCleanups.clear();$('folder-items').replaceChildren();$('folder-pick').replaceChildren();
 }
 function closeFolder(){if(!overlay.hidden){overlay.hidden=true;clearFolderRows();index=-1;leaveNtpLayer(overlay);}}
 window.closeNtpFolder=closeFolder;
 function commit(){try{saveSites();render();return true;}catch(e){$('folder-status').textContent='Changes could not be saved. Storage may be full.';const conflict=e?.message?.startsWith('Shortcuts changed');loadSites();render();if(conflict){closeFolder();ntpNotice(e.message);}return false;}}
 function inFolderGroup(item,f){
   if(preferences.layoutStyle!=='grouped')return item;
   const next={...item};delete next.groupId;return Object.assign(next,NTPureGroups.id(f));
 }
 function collapseFolder(f){if(f.items.length<=1)sites[index]=f.items.length?inFolderGroup(f.items[0],f):null;}
 function freeSlots(){return sites.map((x,k)=>!x&&(preferences.layoutStyle==='grouped'||k<preferences.gridColumns*preferences.gridRows)?k:-1).filter(k=>k>=0);}
 function dissolveFolder(){
   const f=current();if(f?.type!=='folder')return;
   const free=freeSlots(),needed=Math.max(0,f.items.length-1);
   if(free.length<needed){$('folder-status').textContent=`Free ${needed-free.length} more grid slot(s) to dissolve this folder. No shortcuts have been changed.`;return;}
   const items=f.items.map(item=>inFolderGroup(item,f));
   sites[index]=items[0]||null;items.slice(1).forEach((item,j)=>{sites[free[j]]=item;});
   if(commit())closeFolder();else refresh();
 }
 function bindFolderDrag(b,row,j){
   let id=null,timer=null,suppressTimer=null,armed=false,drag=false,ghost=null,x0=0,y0=0,marked=null;
   const panel=overlay.querySelector('.folder-panel');
   function clearMark(){if(marked)marked.classList.remove('folder-drop-target');marked=null;}
   folderDragCleanups.add(()=>{
    clearTimeout(timer);clearTimeout(suppressTimer);
    const captured=id;id=null;armed=drag=false;clearMark();ghost?.remove();ghost=null;
    if(captured!==null)try{b.releasePointerCapture(captured);}catch{}
    overlay.classList.remove('folder-drag-out');row.classList.remove('folder-drop-target');
   });
   function target(x,y){
     const r=panel.getBoundingClientRect();
     if(x<r.left||x>r.right||y<r.top||y>r.bottom){
       overlay.classList.add('folder-drag-out');
       if(preferences.layoutStyle==='grouped')return null;
       return Array.from(shortcuts.children).find(el=>{const q=el.getBoundingClientRect();return !sites[Number(el.dataset.index)]&&x>=q.left&&x<=q.right&&y>=q.top&&y<=q.bottom;})||null;
     }
     overlay.classList.remove('folder-drag-out');
     return Array.from($('folder-items').children).find(el=>{const q=el.getBoundingClientRect();return x>=q.left&&x<=q.right&&y>=q.top&&y<=q.bottom;})||null;
   }
   function finish(e,cancel){if(id!==e.pointerId)return;clearTimeout(timer);const was=armed;const dest=drag&&!cancel?target(e.clientX,e.clientY):null;id=null;armed=drag=false;clearMark();ghost?.remove();ghost=null;overlay.classList.remove('folder-drag-out');row.classList.remove('folder-drop-target');if(was){b.dataset.suppress='1';clearTimeout(suppressTimer);suppressTimer=setTimeout(()=>delete b.dataset.suppress,700);}if(!dest)return;const f=current();if(!f?.items[j])return;const before=JSON.stringify(sites);if(dest.classList.contains('slot')){const k=Number(dest.dataset.index);if(sites[k])return;sites[k]=inFolderGroup(f.items.splice(j,1)[0],f);collapseFolder(f);}else{const k=Array.from($('folder-items').children).indexOf(dest);if(k<0||k===j)return;f.items.splice(k,0,f.items.splice(j,1)[0]);}try{saveSites();render();refresh();if(dest.classList.contains('slot'))closeFolder();}catch(err){sites=JSON.parse(before);allSites.splice(activePage*18,18,...sites);if(err?.message?.startsWith('Shortcuts changed')){loadSites();closeFolder();render();ntpNotice(err.message);}else{render();refresh();$('folder-status').textContent='Unable to save changes.';}}}
   b.addEventListener('pointerdown',e=>{if(id!==null||e.button!==0)return;id=e.pointerId;x0=e.clientX;y0=e.clientY;try{b.setPointerCapture(id);}catch{}timer=setTimeout(()=>{armed=true;row.classList.add('folder-drop-target');},450);});
   b.addEventListener('pointermove',e=>{if(id!==e.pointerId)return;const d=Math.hypot(e.clientX-x0,e.clientY-y0);if(!armed){if(d>12)finish(e,true);return;}if(d>9&&!drag){drag=true;ghost=b.firstElementChild.cloneNode(true);ghost.classList.add('folder-drag-ghost');document.body.append(ghost);row.classList.remove('folder-drop-target');}if(!drag)return;e.preventDefault();ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';clearMark();marked=target(e.clientX,e.clientY);marked?.classList.add('folder-drop-target');});
   b.addEventListener('pointerup',e=>finish(e,false));for(const type of ['pointercancel','lostpointercapture'])b.addEventListener(type,e=>finish(e,true));b.addEventListener('contextmenu',e=>e.preventDefault());
 }
 function refresh(){if(overlay.hidden)return;const f=current();if(!f||f.type!=='folder'){closeFolder();return;} $('folder-title').textContent=f.name;$('folder-name').value=f.name;$('folder-group-wrap').hidden=preferences.layoutStyle!=='grouped';fillGroupSelect($('folder-group'),f);$('folder-tools').hidden=!managing;$('folder-edit').hidden=managing;$('folder-delete').textContent=f.items.length?'Dissolve folder':'Remove empty folder';clearFolderRows();const list=$('folder-items');f.items.forEach((item,j)=>{const row=document.createElement('div');row.className='folder-item';const b=document.createElement('button');b.type='button';b.append(makeIcon(item),document.createTextNode(item.name));b.onclick=()=>{if(!b.dataset.suppress)location.assign(item.url);};bindFolderDrag(b,row,j);row.append(b);if(managing){const out=document.createElement('button');out.textContent='Move out';out.onclick=()=>{if(f.items.length===1){dissolveFolder();return;}const dest=freeSlots()[0]??-1;if(dest<0){$('folder-status').textContent='Make an empty grid slot first.';return;}sites[dest]=inFolderGroup(f.items.splice(j,1)[0],f);collapseFolder(f);commit();refresh();};row.append(out);const del=document.createElement('button');del.textContent='Remove';del.onclick=()=>{if(confirm('Remove '+item.name+'?')){f.items.splice(j,1);collapseFolder(f);commit();refresh();}};row.append(del);}list.append(row);});const pick=$('folder-pick');pick.replaceChildren();sites.forEach((x,k)=>{if(x&&x.type!=='folder'){const o=document.createElement('option');o.value=k;o.textContent=x.name;pick.append(o);}});$('folder-move').disabled=!pick.options.length||f.items.length>=24;$('folder-add').disabled=f.items.length>=24;}
 window.openFolder=(i,edit)=>{index=i;managing=edit;overlay.hidden=false;enterNtpLayer(overlay,$('folder-close'),()=>{if(!folderGroupPicker.menu.hidden){folderGroupPicker.close();folderGroupPicker.trigger.focus();}else closeFolder();});$('folder-status').textContent='';$('folder-new-name').value='';$('folder-new-url').value='';refresh();};
 $('folder-create-form').onsubmit=e=>{e.preventDefault();const i=editingIndex,name=$('new-folder-name').value.trim();if(i===null||sites[i])return;if(!name){$('folder-create-error').textContent='Enter a folder name.';return;}sites[i]={type:'folder',name,items:[],...NTPureGroups.id({groupId:preferences.layoutStyle==='grouped'?pendingGroup:null})};if(commit()){closeModal();window.openFolder(i,false);}else $('folder-create-error').textContent='Unable to save folder.';};
 $('folder-close').onclick=closeFolder;overlay.onclick=e=>{if(e.target===overlay)closeFolder();};$('folder-edit').onclick=()=>{managing=true;refresh();};
 $('folder-group').onchange=()=>{const f=current();if(!f)return;delete f.groupId;Object.assign(f,NTPureGroups.id({groupId:$('folder-group').value}));commit();refresh();};
 $('folder-rename').onclick=()=>{const name=$('folder-name').value.trim();if(name){current().name=name;commit();refresh();}};
 $('folder-move').onclick=()=>{const k=Number($('folder-pick').value),x=sites[k];if(!x||x.type==='folder'||current().items.length>=24)return;current().items.push(x);sites[k]=null;commit();refresh();};
 $('folder-add').onclick=()=>{try{const name=$('folder-new-name').value.trim();if(!name)throw Error();const url=normaliseUrl($('folder-new-url').value);if(current().items.length>=24)return;current().items.push({name,url});commit();$('folder-new-name').value='';$('folder-new-url').value='';refresh();}catch{$('folder-status').textContent='Enter a name and valid website URL.';}};
 $('folder-delete').onclick=dissolveFolder;
}
