"use strict";
const STORAGE_KEY = "amoled-ntp-shortcuts-v2";
const SETTINGS_KEY = "ntp-am-settings-v1";
const WALLPAPER_KEY = "ntp-am-wallpaper-v1";
const TOTAL_SLOTS = 90;
const showClock = document.getElementById("show-clock");
const backupInput = document.getElementById("backup-file");
const status = document.getElementById("status");

function readPreferences() {
  return normalizeNtpPreferences({...initialNtpPreferences(NTPureViewStore.storage).prefs,...pendingPrefs});
}
// Coalesce range/color events to one write per animation frame; keep the latest
// draft available to controls and flush before export, hide or a discrete change.
let pendingPrefs={}, preferenceFrame=0;
function flushPreferences(){
  if(preferenceFrame)cancelAnimationFrame(preferenceFrame);preferenceFrame=0;
  const changes=pendingPrefs;pendingPrefs={};
  if(!Object.keys(changes).length)return true;
  try{
    const before=readPreferences(),next=normalizeNtpPreferences({...before,...changes});
    if(JSON.stringify(before)!==JSON.stringify(next))ntpWriteWithCacheRetry(NTPureViewStore.storage,SETTINGS_KEY,JSON.stringify(next));
    if(Object.keys(changes).some(k=>["layoutStyle","groups","gridColumns","gridRows","pageCount"].includes(k)))document.dispatchEvent(new Event("ntpure-import-preferences"));
    setStatus("Display preference saved.");return true;
  }catch{
    syncAllPreferences();setStatus("Unable to save preference. Free browser storage and try again.",true);return false;
  }
}
function savePreference(key,value,continuous=false){
  pendingPrefs[key]=value;
  if(continuous){if(!preferenceFrame)preferenceFrame=requestAnimationFrame(flushPreferences);return true;}
  return flushPreferences();
}
window.addEventListener("pagehide",flushPreferences);
document.addEventListener("visibilitychange",()=>{if(document.hidden)flushPreferences();});
// Use the former page indicator space for all temporary confirmations.
let feedbackFade,feedbackEnd,feedbackText='';
function resetFeedback(){
  clearTimeout(feedbackFade);clearTimeout(feedbackEnd);
  status.classList.remove('fading');
  if(status.textContent===feedbackText)status.textContent='';
  feedbackText='';
}
function settingsFeedback(node,text,temporary=true){
  node.textContent=temporary?'':text;
  if(temporary&&text)setStatus(text);
}
function showFeedback(text,temporary){
  resetFeedback();
  status.textContent=text;
  if(!temporary||!text)return;
  feedbackText=text;
  feedbackFade=setTimeout(()=>{
    if(status.textContent===text)status.classList.add('fading');
  },2820);
  feedbackEnd=setTimeout(resetFeedback,3000);
}
function clearSettingsFeedback(){
  flushPreferences();
  resetFeedback();
}
document.addEventListener('ntpure-settings-leave',clearSettingsFeedback);
function setStatus(message, isError = false) {
  showFeedback(message,!isError);
  status.classList.toggle("error", isError);
  const general=document.getElementById("general-status");if(general){general.hidden=!isError;general.textContent=isError?message:"";}
}
showClock.checked = readPreferences().showClock;
function syncClockOptions(){document.getElementById('clock-options').hidden=!showClock.checked;}
showClock.addEventListener("change", () => {savePreference("showClock", showClock.checked);syncClockOptions();});
syncClockOptions();
const columnButtons = [...document.querySelectorAll("[data-columns]")];
function updateColumnButtons(value) {
  columnButtons.forEach(button => {
    const selected = Number(button.dataset.columns) === Number(value);
    button.setAttribute("aria-pressed", String(selected));
  });
}
const rowButtons = [...document.querySelectorAll('[data-rows]')];
function updateRowButtons(value) { rowButtons.forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.rows)===Number(value)))); }
updateRowButtons(readPreferences().gridRows);
rowButtons.forEach(b=>b.addEventListener('click',()=>{const value=Number(b.dataset.rows);if(savePreference('gridRows',value))updateRowButtons(value);}));
const positionSlider=document.getElementById('grid-position');
const positionOutput=document.getElementById('grid-position-value');
function syncPosition(value){positionSlider.value=value;positionOutput.textContent=value===80?'Bottom':value<45?'Higher':'Raised';}
syncPosition(readPreferences().gridBottomPosition);
positionSlider.addEventListener('input',()=>{syncPosition(Number(positionSlider.value));savePreference('gridBottomPosition',Number(positionSlider.value),true);});
const iconSizeSelect = document.getElementById("icon-size");
const labelsToggle = document.getElementById("show-labels");
const iconStyleSelect = document.getElementById("icon-style");
iconStyleSelect.value = readPreferences().iconStyle;
iconStyleSelect.addEventListener("change", () => savePreference("iconStyle", iconStyleSelect.value));
updateColumnButtons(readPreferences().gridColumns);
function syncIconSize(value){iconSizeSelect.value=value;document.getElementById("icon-size-out").textContent=value+" px";}
syncIconSize(readPreferences().iconSize);
labelsToggle.checked = readPreferences().showLabels;
columnButtons.forEach(button => button.addEventListener("click", () => {
  const columns = Number(button.dataset.columns);
  if(savePreference("gridColumns", columns))updateColumnButtons(columns);
}));
iconSizeSelect.addEventListener("input", () => {const n=Number(iconSizeSelect.value);syncIconSize(n);savePreference("iconSize",n,true);});
labelsToggle.addEventListener("change", () => savePreference("showLabels", labelsToggle.checked));
function readSites(raw = NTPureViewStore.storage.getItem(STORAGE_KEY)) {
  if (raw === null) return Array(TOTAL_SLOTS).fill(null);
  // Only a missing key represents a fresh installation. Never export a failed read as an empty grid.
  try {
    const data = JSON.parse(raw);
    if (Array.isArray(data) && data.length >= 8 && data.length <= TOTAL_SLOTS) return data.concat(Array(TOTAL_SLOTS - data.length).fill(null));
  } catch {}
  throw Error("Existing shortcuts could not be read safely. Nothing changed.");
}
let backupBusy=false;
async function buildBackup() {
  const backup = { app: "NTPure", backupVersion: 3, exportedAt: new Date().toISOString(), shortcuts: readSites(), preferences: readPreferences(), menuTheme: document.documentElement.dataset.ntpureMenuMode||"dark", reduceVisualEffects: NTPureViewStore.storage.getItem("ntpure-reduce-effects")==="true", wallpaper: JSON.parse(NTPureViewStore.storage.getItem(WALLPAPER_KEY) || "null") };
  backup.themes = await NTPureThemes.all();
  // Refuse oversized exports before building one large formatted JSON string.
  let estimate=0;
  for(const value of [backup.shortcuts,backup.preferences,backup.wallpaper,...backup.themes]){
    estimate+=JSON.stringify(value).length;
    if(estimate>NTPURE_MAX_BACKUP_BYTES)throw Error("Backup is too large. Remove unused saved themes before exporting.");
  }
  return backup;
}
function backupBlob(data){
 data.exportedAt=new Date().toISOString();
 const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
 if(blob.size>NTPURE_MAX_BACKUP_BYTES)throw Error('Backup is too large to restore safely. Remove unused saved themes before exporting.');
 return blob;
}
function backupName(){return 'NTPure-backup-'+new Date().toISOString().slice(0,10)+'.json';}
async function exportBackup() {
 if(backupBusy||NTPureThemes.busy||!flushPreferences())return;
 backupBusy=true;
 try{
  await NTPureShare.download(backupBlob(await buildBackup()),backupName());
  setStatus('Backup exported. Keep it somewhere safe.');
 }catch(err){setStatus(err.message||'Unable to export backup.',true);}
 finally{backupBusy=false;}
}
document.getElementById('export-backup').addEventListener('click',exportBackup);
document.getElementById('choose-backup').addEventListener('click',()=>{backupInput.value='';backupInput.click();});
function validateBackup(data) {
  if (!data || !["NTPure", "NTP-Am"].includes(data.app) || ![1,2,3].includes(data.backupVersion) || !Array.isArray(data.shortcuts) || (data.shortcuts.length<8||data.shortcuts.length>90)) throw new Error("This is not a valid NTPure or NTP-Am backup.");
  const validateSite = (site, allowFolder=true) => {
    if (site === null) return null;
    if(allowFolder && site?.type === "folder" && typeof site.name === "string" && Array.isArray(site.items) && site.items.length<=24 && site.items.every(x=>x && x.type!=="folder")) return {type:"folder",name:site.name.slice(0,512),...NTPureGroups.id(site),items:site.items.map(x=>validateSite(x,false))};
    if (!site || typeof site.name !== "string" || typeof site.url !== "string") throw new Error("The backup contains an invalid shortcut.");
    const url = new URL(site.url);
    if (!["http:", "https:"].includes(url.protocol) || !url.hostname.includes(".")) throw new Error("The backup contains an invalid website address.");
    const custom = {};
    if (site.iconData !== undefined) {
      if (!ntpIsImageData(site.iconData,150000)) throw new Error("Invalid uploaded icon in backup.");
      custom.iconData = site.iconData;
    } else if (site.iconUrl !== undefined) {
      if (typeof site.iconUrl !== "string") throw new Error("Invalid icon URL in backup.");
      const imageUrl = new URL(site.iconUrl);
      if (imageUrl.protocol !== "https:") throw new Error("Icon URLs must use HTTPS.");
      custom.iconUrl = imageUrl.href;
    }
    return { name: site.name.slice(0, 512), url: url.href, ...custom, ...NTPureGroups.id(site), ...(["kiwi","google","website"].includes(site.iconSource)?{iconSource:site.iconSource}:{}), ...(/^#[0-9a-f]{6}$/i.test(site.tileColor||"")?{tileColor:site.tileColor}:{}) };
  };
  const shortcuts=data.shortcuts.map(x=>validateSite(x));
  while (shortcuts.length < TOTAL_SLOTS) shortcuts.push(null);
  const preferences = normalizeNtpPreferences(data.preferences);
  function validateWallpaper(w) {
    if(w==null)return null;
    if (typeof w !== 'object' || !ntpIsImageData(w.image) || !Number.isFinite(Number(w.darkness)) || Number(w.darkness)<0 || Number(w.darkness)>90) throw new Error('Invalid wallpaper in backup.');
    return {image:w.image,darkness:Number(w.darkness)};
  }
  const wallpaper=validateWallpaper(data.wallpaper);
  let themes;
  if(data.backupVersion===3){
    if(!Array.isArray(data.themes))throw Error("Invalid themes in backup.");
    const names=new Set();
    themes=data.themes.map(t=>{
      if(!t || typeof t.name!=="string" || !t.name.trim() || t.name.length>40 || names.has(t.name) || !t.prefs || typeof t.prefs!=="object" || Array.isArray(t.prefs))throw Error("Invalid saved theme in backup.");
      names.add(t.name);
      const prefs=normalizeNtpPreferences(t.prefs);
      const w=validateWallpaper(t.wallpaper===null?null:JSON.parse(t.wallpaper));
      return {name:t.name,prefs:Object.fromEntries(NTPureThemes.keys.map(k=>[k,prefs[k]])),wallpaper:w?JSON.stringify(w):null};
    });
  }
  return { shortcuts, preferences, wallpaper, themes };
}
// Decode sequentially (not all images in parallel) before replacing user data.
async function validateBackupImages(restored){
  const seen=new Set();
  async function image(data,maxPixels=NTPURE_MAX_IMAGE_PIXELS){
    if(!data)return;
    ntpCheckImageData(data,maxPixels);
    if(seen.has(data))return;seen.add(data);
    const img=new Image();
    try{
      img.src=data;
      await img.decode();
      if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>maxPixels)throw Error();
    }catch{throw Error("Backup contains an unreadable or oversized image.");}
    finally{img.removeAttribute("src");}
  }
  await image(restored.wallpaper?.image);
  for(const theme of restored.themes||[])await image(theme.wallpaper?JSON.parse(theme.wallpaper).image:null);
  for(const site of restored.shortcuts)for(const item of site?.type==="folder"?site.items:[site])await image(item?.iconData,NTPURE_MAX_ICON_PIXELS);
}
async function restoreBackupData(data,ask=true){
  if(data?.backupVersion===4)throw Error("This backup includes Recall. Open NTPure with a compatible extension in a normal tab to restore it.");
    const restored = validateBackup(data);
    await validateBackupImages(restored);
    if (ask && !await NTPureMenuDialog.confirm({title:'Restore this NTPure backup?',message:'Your current shortcuts, preferences and wallpaper will be replaced.'+(restored.themes!==undefined?' Your saved themes will also be replaced.':' Existing saved themes will be kept.'),accept:'Restore'})) { setStatus("Restore cancelled."); return false; }
    const changes = [[STORAGE_KEY, JSON.stringify(restored.shortcuts)],
      [SETTINGS_KEY, JSON.stringify(restored.preferences)],
      [WALLPAPER_KEY, restored.wallpaper ? JSON.stringify(restored.wallpaper) : null]];
    if (["light","dark","system"].includes(data.menuTheme)) changes.push(["ntpure-menu-theme", data.menuTheme]);
    if (typeof data.reduceVisualEffects === "boolean") changes.push(["ntpure-reduce-effects", String(data.reduceVisualEffects)]);
    const previous=changes.map(([key])=>[key,NTPureViewStore.storage.getItem(key)]);
    commitNtpStorage(NTPureViewStore.storage, changes);
    if(restored.themes!==undefined){
      try{await NTPureThemes.replace(restored.themes);}catch(err){
        try{commitNtpStorage(NTPureViewStore.storage,previous);}catch{throw Error("Theme restore failed and settings rollback could not be completed.");}
        throw Error("Theme restore failed. Previous configuration restored.");
      }
      try{await NTPureThemes.refresh();}catch{}
    }
    window.dispatchEvent(new Event("ntpure-menu-theme-restored"));
    showClock.checked = restored.preferences.showClock;
    updateColumnButtons(restored.preferences.gridColumns);
    updateRowButtons(restored.preferences.gridRows);
    syncPosition(restored.preferences.gridBottomPosition);
    syncIconSize(restored.preferences.iconSize);
    labelsToggle.checked = restored.preferences.showLabels;
    iconStyleSelect.value = restored.preferences.iconStyle;
    syncGlass(); syncAdvanced(); syncGroups(); window.dispatchEvent(new Event("ntpure-wallpaper-restored")); if(ask)setStatus("Backup restored successfully.");
    return true;
}
backupInput.addEventListener("change", async () => {
  const file = backupInput.files && backupInput.files[0];
  if(!file||backupBusy||NTPureThemes.busy||!flushPreferences())return;
  backupBusy=true;
  try{
    if(file.size>NTPURE_MAX_BACKUP_BYTES)throw Error("Backup exceeds the 64 MiB safe import limit.");
    await restoreBackupData(JSON.parse(await file.text()));
  }catch(err){setStatus(err.message||"Could not read that backup file.",true);}
  finally{backupBusy=false;}
});
// A privileged extension frame handles the combined file. Only the normal
// website configuration is exchanged here, never the Recall section.
document.documentElement.dataset.ntpureBackupBridge='1';
window.addEventListener('message', async event=>{
  const frame=document.getElementById('ntpure-recall-backup');
  if(!frame||event.source!==frame.contentWindow||!event.origin.startsWith('chrome-extension://')||
     event.origin!=='chrome-extension://'+new URL(frame.src).host)return;
  const m=event.data;
  if(m?.type==='ntpure-backup-site-status'&&typeof m.message==='string'&&m.message.length<=500){setStatus(m.message,m.error===true);return;}
  if(!m||!['ntpure-backup-site-export','ntpure-backup-site-restore'].includes(m.type)||typeof m.id!=='string'||m.id.length>100)return;
  const reply=value=>event.source.postMessage({type:'ntpure-backup-site-result',id:m.id,...value},event.origin);
  if(backupBusy||NTPureThemes.busy||!flushPreferences()){reply({ok:false,error:'Settings are busy. Please try again.'});return;}
  backupBusy=true;
  try{
    if(m.type==='ntpure-backup-site-export')reply({ok:true,backup:await buildBackup()});
    else{
      await restoreBackupData(m.backup,false);
      reply({ok:true});
    }
  }catch(err){setStatus(err.message||'Backup failed.',true);reply({ok:false,error:err.message||'Backup failed.'});}
  finally{backupBusy=false;}
});
 
// Switch the parent New Tab Page into shortcut editing mode.
document.getElementById('edit-shortcuts').addEventListener('click', () => {
  if (window.parent !== window) {
    window.parent.postMessage({type:'ntpam-edit-shortcuts'}, location.origin);
    clearSettingsFeedback();
  } else {
    setStatus('Open Settings from the New Tab Page to organise shortcuts.', true);
  }
});

function syncAdvanced(){const prefs=readPreferences(); for(const key of ["pageCount", "gapX", "gapY", "clockSize", "backgroundColor", "clockColor"]){const el=document.getElementById(key);el.value=prefs[key];const out=document.getElementById(key+"-out");if(out)out.textContent=el.value;}syncClockOptions();syncCog();}
syncAdvanced();
for(const key of ["pageCount", "gapX", "gapY", "clockSize", "backgroundColor", "clockColor"]){const el=document.getElementById(key);el.addEventListener("input",()=>{const out=document.getElementById(key+"-out");if(out)out.textContent=el.value;savePreference(key,el.type==="range"?Number(el.value):el.value,true);});}

document.getElementById("adjust-wallpaper").onclick=()=>{if(parent!==window)parent.postMessage({type:"ntpure-adjust-wallpaper"},location.origin);else setStatus("Open settings from your New Tab page to adjust wallpaper.");};

function syncGlass(){const p=readPreferences();document.getElementById('glass-controls').hidden=p.iconStyle!=='glass';document.getElementById('glassSmoke').value=p.glassSmoke;document.getElementById('glassSmoke-out').textContent=p.glassSmoke+'%';document.getElementById('glassShine').value=p.glassShine;const hex=document.getElementById('glassShineHex');hex.value=p.glassShine.toUpperCase();hex.removeAttribute('aria-invalid');}
iconStyleSelect.addEventListener('change',syncGlass);syncGlass();
for(const key of ['glassSmoke','glassShine'])document.getElementById(key).addEventListener('input',e=>{savePreference(key,key==='glassSmoke'?Number(e.target.value):e.target.value,true);syncGlass();});

const glassHex = document.getElementById('glassShineHex');
function applyGlassHex(){
  const value=glassHex.value.trim();
  if(!/^#?[0-9a-f]{6}$/i.test(value)){glassHex.setAttribute('aria-invalid','true');return false;}
  const colour=('#'+value.replace(/^#/,'')).toLowerCase();
  glassHex.removeAttribute('aria-invalid');
  document.getElementById('glassShine').value=colour;
  if(readPreferences().glassShine.toLowerCase()!==colour)savePreference('glassShine',colour);
  return true;
}
glassHex.addEventListener('input',applyGlassHex);
glassHex.addEventListener('blur',()=>{applyGlassHex();syncGlass();});
glassHex.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();glassHex.blur();}});

function syncCog(){const prefs=readPreferences();document.getElementById('cogSize').value=prefs.cogSize;document.getElementById('cogSize-out').textContent=prefs.cogSize+' px';const colour=prefs.cogColor;document.getElementById('cogColor').value=colour;const hex=document.getElementById('cogColorHex');hex.value=colour.toUpperCase();hex.removeAttribute('aria-invalid');}
document.getElementById('cogColor').addEventListener('input',e=>{savePreference('cogColor',e.target.value,true);syncCog();});
const cogHex=document.getElementById('cogColorHex');
function applyCogHex(){const value=cogHex.value.trim();if(!/^#?[0-9a-f]{6}$/i.test(value)){cogHex.setAttribute('aria-invalid','true');return false;}const colour=('#'+value.replace(/^#/,'')).toLowerCase();if(readPreferences().cogColor.toLowerCase()!==colour)savePreference('cogColor',colour);syncCog();return true;}
cogHex.addEventListener('input',()=>{if(/^#?[0-9a-f]{6}$/i.test(cogHex.value.trim()))applyCogHex();else cogHex.removeAttribute('aria-invalid');});
cogHex.addEventListener('change',applyCogHex);cogHex.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();if(applyCogHex())cogHex.blur();}});

document.getElementById('cogSize').addEventListener('input',e=>{const n=Number(e.target.value);document.getElementById('cogSize-out').textContent=n+' px';savePreference('cogSize',n,true);});

const layoutButtons=[...document.querySelectorAll("[data-layout]")];
const groupList=document.getElementById("group-list");
const newGroup=document.getElementById("new-group-name");
const addGroup=document.getElementById("add-group");
function syncGroups(){
  const prefs=readPreferences(), grouped=prefs.layoutStyle==="grouped";
  layoutButtons.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.layout===prefs.layoutStyle)));
  document.getElementById("group-options").hidden=!grouped;
  document.getElementById("standard-layout-controls").hidden=grouped;
  document.getElementById("standard-layout-hint").hidden=grouped;
  groupList.replaceChildren();
  const groups=prefs.groups;
  const general=document.createElement("p");general.textContent="General (default group)";groupList.append(general);
  groups.forEach((g,i)=>{
    const row=document.createElement("div");row.className="group-setting-row";
    const name=document.createElement("input");name.value=g.name;name.maxLength=30;name.setAttribute("aria-label","Name of "+g.name);
    name.onchange=()=>{const next=readPreferences().groups;const item=next.find(x=>x.id===g.id);if(item&&name.value.trim()){item.name=name.value.trim();savePreference("groups",next);}syncGroups();};
    row.append(name);
    function button(label,aria,disabled,fn){const b=document.createElement("button");b.type="button";b.className="grid-choice-button";b.textContent=label;b.setAttribute("aria-label",aria);b.disabled=disabled;b.onclick=fn;row.append(b);}
    function move(delta){const next=readPreferences().groups,k=next.findIndex(x=>x.id===g.id);if(k<0||!next[k+delta])return;[next[k],next[k+delta]]=[next[k+delta],next[k]];savePreference("groups",next);syncGroups();}
    button("↑","Move "+g.name+" up",i===0,()=>move(-1));
    button("↓","Move "+g.name+" down",i===groups.length-1,()=>move(1));
    button("×","Remove group "+g.name,false,async()=>{if(!await NTPureMenuDialog.confirm({title:"Remove group?",message:"Remove "+g.name+"? Its shortcuts will remain in General.",accept:"Remove",destructive:true}))return;savePreference("groups",readPreferences().groups.filter(x=>x.id!==g.id));syncGroups();});
    groupList.append(row);
  });
  addGroup.disabled=groups.length>=NTPureGroups.max-1;
}
layoutButtons.forEach(b=>b.onclick=()=>{savePreference("layoutStyle",b.dataset.layout);syncGroups();});
addGroup.onclick=()=>{const groups=readPreferences().groups,draft=NTPureGroups.draft(newGroup.value,groups);if(!draft)return;groups.push(draft);savePreference("groups",groups);newGroup.value="";syncGroups();};
newGroup.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();addGroup.click();}});
syncGroups();
function syncAllPreferences(){
  const p=readPreferences();
  showClock.checked=p.showClock;updateColumnButtons(p.gridColumns);updateRowButtons(p.gridRows);
  syncPosition(p.gridBottomPosition);syncIconSize(p.iconSize);labelsToggle.checked=p.showLabels;
  iconStyleSelect.value=p.iconStyle;syncGlass();syncAdvanced();syncGroups();
}
window.addEventListener("storage",e=>{if(e.key===SETTINGS_KEY||e.key===null){syncAllPreferences();}if(e.key===SETTINGS_KEY||e.key===STORAGE_KEY||e.key===null)document.dispatchEvent(new Event("ntpure-import-preferences"));});
document.addEventListener("change",e=>{if(e.target.matches?.('input[type="range"],input[type="color"]'))flushPreferences();});

// Only publish readiness after all core Settings handlers are installed.
document.documentElement.dataset.ntpurePreferencesBound="true";

