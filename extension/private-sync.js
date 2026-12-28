/* Runs at document_start on the official home only. No polling or background writes. */
(()=>{
 'use strict';
 const isHome=NTPureDestination.isHome(location.href),isSettings=NTPureDestination.isSettings(location.href);
 const privateContext=chrome.extension?.inIncognitoContext===true;
 if(isSettings){
  // Direct navigation to the web settings route is not a private management entry point.
  if(privateContext){
   const mark=()=>{if(!document.documentElement)return false;document.documentElement.dataset.ntpurePrivate='true';return true;};
   if(!mark()){const observer=new MutationObserver(()=>{if(mark())observer.disconnect();});observer.observe(document,{childList:true});}
   location.replace(NTPureDestination.APP);
  }
  return;
 }
 if(window!==top||!isHome)return;
 chrome.runtime.onMessage.addListener((m,sender,reply)=>{
  if(m?.type==='ntpure-management-context'&&sender.id===chrome.runtime.id&&!sender.tab)reply({normal:chrome.extension?.inIncognitoContext===false,visible:document.visibilityState==='visible'});
 });
 if(privateContext){
  const mark=()=>{if(!document.documentElement)return false;document.documentElement.dataset.ntpurePrivate='true';document.documentElement.dataset.ntpureInitialising='true';return true;};
  if(!mark()){const observer=new MutationObserver(()=>{if(mark())observer.disconnect();});observer.observe(document,{childList:true});}
  let inFlight=false;
  window.addEventListener('message',async e=>{
   if(e.source!==window||e.origin!==location.origin||e.data?.type!=='ntpure-private-sync-ready'||!Number.isSafeInteger(e.data.requestId))return;
   const requestId=e.data.requestId;
   if(inFlight){window.postMessage({type:'ntpure-private-sync-result',requestId,ok:false,error:'Preference copy already in progress.'},location.origin);return;}
   inFlight=true;
   try{
    const result=await chrome.runtime.sendMessage({type:'ntpure-private-preferences'});
    window.postMessage({type:'ntpure-private-sync-result',...result,requestId},location.origin);
   }catch{window.postMessage({type:'ntpure-private-sync-result',requestId,ok:false,error:'Private preference synchronisation is unavailable.'},location.origin);}
   finally{inFlight=false;}
  });
  return;
 }
 // The normal tab receives only an internal message from its own extension worker.
 // Return exclusively the preference fields below. Never read Recall or browsing data.
 const MAX_CHARS=8*1024*1024;
 const read=key=>JSON.parse(localStorage.getItem(key)||'null');
 const image=(v,max=MAX_CHARS)=>typeof v==='string'&&v.length<=max&&/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(v);
 const wallpaper=w=>w&&image(w.image)&&Number.isFinite(Number(w.darkness??35))&&Number(w.darkness??35)>=0&&Number(w.darkness??35)<=90?{image:w.image,darkness:Number(w.darkness??35)}:null;
 const site=(s,folder=true)=>{
  if(!s)return null;
  if(folder&&s.type==='folder'&&typeof s.name==='string'&&Array.isArray(s.items))return {type:'folder',name:s.name.slice(0,512),...NTPureGroups.id(s),items:s.items.slice(0,24).map(x=>site(x,false)).filter(Boolean)};
  try{
   const u=new URL(s.url);
   if(typeof s.name!=='string'||!['http:','https:'].includes(u.protocol)||u.username||u.password)return null;
   const out={name:s.name.slice(0,512),url:u.href,...NTPureGroups.id(s)};
   if(image(s.iconData,MAX_CHARS))out.iconData=s.iconData;
   else if(typeof s.iconUrl==='string'){try{const icon=new URL(s.iconUrl);if(icon.protocol==='https:'&&!icon.username&&!icon.password)out.iconUrl=icon.href;}catch{}}
   if(['kiwi','google','website','legacy'].includes(s.iconSource))out.iconSource=s.iconSource;
   if(/^#[0-9a-f]{6}$/i.test(s.tileColor||''))out.tileColor=s.tileColor;
   return out;
  }catch{return null;}
 };

 chrome.runtime.onMessage.addListener((m,sender,reply)=>{
  if(m?.type!=='ntpure-read-normal-preferences'||sender.id!==chrome.runtime.id||sender.tab)return;
  if(chrome.extension?.inIncognitoContext!==false){reply({ok:false,error:'Normal browsing context could not be verified.'});return;}
  (async()=>{
   try{
    const raw=read('amoled-ntp-shortcuts-v2'),wall=read('ntp-am-wallpaper-v1');
    const shortcuts=Array.isArray(raw)?raw.slice(0,90).map(x=>site(x)):[];while(shortcuts.length<90)shortcuts.push(null);
    const preferences=initialNtpPreferences(localStorage).prefs;
    // Saved theme library is not needed by the read-only view; the selected theme is already applied to preferences and wallpaper.
    if(wall&&!wallpaper(wall))throw Error('Wallpaper cannot be mirrored safely. Normal settings are unchanged.');
    const snapshot={shortcuts,preferences,wallpaper:wallpaper(wall),themes:[],menuTheme:['system','light','dark'].includes(localStorage.getItem('ntpure-menu-theme'))?localStorage.getItem('ntpure-menu-theme'):'dark',reduceVisualEffects:localStorage.getItem('ntpure-reduce-effects')==='true'};
    // Only cached artwork referenced by allowed saved shortcuts/folder items can cross.
    const cache=read('ntpure-icon-cache-v2')||{},iconCache=Object.create(null),wanted=new Set(),allowed=new Map(),assetSources=Object.create(null);
    for(const item of shortcuts.flatMap(s=>s?.type==='folder'?s.items:[s]))if(item&&!item.iconData&&!item.iconUrl){
     const url=new URL(item.url),host=url.hostname,key=host+'|'+(item.iconSource||'favicon');
     wanted.add(key);
     const set=allowed.get(key)||new Set();
     set.add(url.origin+'/favicon.ico');
     set.add('https://logos.kiwibrowser.com/'+encodeURIComponent(host.replace(/^www\./i,'')));
     set.add('https://www.google.com/s2/favicons?domain='+encodeURIComponent(host)+'&sz=128');
     if(/(^|\.)bbc\.(co\.uk|com)$/.test(host))set.add(new URL('./images/bbc-icon.svg',location.href).href);
     if(/(^|\.)greasyfork\.org$/.test(host))set.add(new URL('./images/greasyfork.svg',location.href).href);
     allowed.set(key,set);
    }
    const allowedSource=(key,src)=>{
     if(typeof src!=='string'||src.length>2048)return false;
     for(const url of allowed.get(key)||[]){
      if(src===url)return true;
      const prefix=url+(url.includes('?')?'&':'?')+'ntpure_refresh=';
      if(src.startsWith(prefix)&&/^\d{1,16}$/.test(src.slice(prefix.length)))return true;
     }
     return false;
    };
    // Some correctly displayed favicons cannot be copied through a canvas (CORS).
    // Preserve their exact normal source, without reading a private tab or private history.
    for(const img of (typeof document==='undefined'?[]:document.querySelectorAll('#shortcuts img[data-ntpure-icon-key]'))){
     const key=img.dataset.ntpureIconKey,src=img.currentSrc||img.src;
     if(img.complete&&img.naturalWidth>=16&&img.naturalHeight>=16&&allowedSource(key,src))assetSources[key]=src;
    }
    let chars=0;
    for(const key of [...wanted].sort()){
     const value=cache[key];if(!value||!Number.isFinite(value.score))continue;
     const entry={score:value.score};
     if(image(value.src,45000)){entry.src=value.src;if(value.verified===true)entry.verified=true;}
     if(allowedSource(key,value.url)){
       entry.url=value.url;
       if(value.verified===true)entry.verified=true;
       if(value.checkedRaw===true)entry.checkedRaw=true;
     }
     if(!entry.src&&!entry.url)continue;
     chars+=key.length+JSON.stringify(entry).length+2;if(chars>750000)break;
     iconCache[key]=entry;
    }
    // Compare the normal configuration independently of asynchronously cached artwork.
    const hash=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),v=>v.toString(16).padStart(2,'0')).join('');
    const serial=JSON.stringify(snapshot);
    if(serial.length+chars>MAX_CHARS)throw Error('Normal preferences exceed the 8 MiB private-copy limit. Nothing was copied.');
    const configKey=await hash(serial),iconKey=await hash(JSON.stringify({iconCache,assetSources}));
    reply({ok:true,snapshot:{...snapshot,iconCache,assetSources},configKey,iconKey});
   }catch(error){reply({ok:false,error:error.message||'Normal preferences could not be read.'});}
  })();return true;
 });
})();
