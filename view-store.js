/* Regular mode keeps the original storage. Extension-authorised private tabs
   use a transient, per-tab store shared only with their own settings iframe. */
(()=>{
 'use strict';
 let parentStore=null;
 try{if(parent!==window&&parent.location.origin===location.origin)parentStore=parent.NTPureViewStore;}catch{}
 
 const privateView=!!parentStore?.privateView||document.documentElement.dataset.ntpurePrivate==='true';
 if(!privateView){
  // Defer accessing localStorage so the existing error handling works even if storage is blocked.
  globalThis.NTPureViewStore={privateView:false,storage:{getItem:k=>localStorage.getItem(k),setItem:(k,v)=>{localStorage.setItem(k,v);},removeItem:k=>{localStorage.removeItem(k);}}};
  initialiseNtpPreferences(globalThis.NTPureViewStore.storage);
  return;
 }
 const owner=parentStore?.privateView?parentStore:null;
 if(owner){
  globalThis.NTPureViewStore=owner;
  document.documentElement.dataset.ntpurePrivate='true';
  return;
 }
 const values=new Map(),themes=new Map();let assets=Object.create(null);
 let state='loading',message='',configKey=null,iconKey=null,inFlight=false,timer=0,requestTimer=0,requestId=0,queued=false;
 const targets=()=>{const result=[window];try{const frame=document.getElementById('settings-frame')?.contentWindow;if(frame&&frame.location.origin===location.origin&&frame.NTPureViewStore===store)result.push(frame);}catch{}return result;};
 function notify(key=null,oldValue=null,newValue=null){
  // No writes to browser storage. Notify only the same-tab settings and home.
  setTimeout(()=>{for(const target of targets()){target.dispatchEvent(new target.StorageEvent('storage',{key,oldValue,newValue}));if(key===null||(target===window&&document.documentElement.dataset.ntpureInitialising))target.dispatchEvent(new target.Event('ntpure-private-sync'));}},0);
 }
 const storage={
  getItem:k=>values.get(k)??null,
  setItem(){throw Error('Private browsing preferences are read-only.');},
  removeItem(){throw Error('Private browsing preferences are read-only.');}
 };
 const store={privateView:true,storage,themes,get state(){return state;},get message(){return message;},markChanged(){},assetSource:key=>assets[key]};
 globalThis.NTPureViewStore=store;
 function receive(e){
  if(e.source!==window||e.origin!==location.origin||e.data?.type!=='ntpure-private-sync-result'||!inFlight||e.data.requestId!==requestId)return;
  inFlight=false;clearTimeout(timer);
  const {ok,snapshot,error,configKey:nextConfig,iconKey:nextIcons}=e.data;
  try{
   if(!ok||!snapshot||typeof nextConfig!=='string'||typeof nextIcons!=='string'||!Array.isArray(snapshot.shortcuts)||snapshot.shortcuts.length!==90||!Array.isArray(snapshot.themes))throw Error(error||'Normal preferences are unavailable.');
   state='ready';message='';
   if(configKey!==nextConfig){
    // The normal configuration changed; replace only the allowlisted private data.
    values.set('amoled-ntp-shortcuts-v2',JSON.stringify(snapshot.shortcuts));
    values.set('ntp-am-settings-v1',JSON.stringify(snapshot.preferences));
    if(snapshot.wallpaper)values.set('ntp-am-wallpaper-v1',JSON.stringify(snapshot.wallpaper));else values.delete('ntp-am-wallpaper-v1');
    values.set('ntpure-menu-theme',['light','dark','system'].includes(snapshot.menuTheme)?snapshot.menuTheme:'dark');
    values.set('ntpure-reduce-effects',String(snapshot.reduceVisualEffects===true));
    themes.clear();
    values.set('ntpure-icon-cache-v2',JSON.stringify(snapshot.iconCache||{}));assets=snapshot.assetSources||Object.create(null);
    configKey=nextConfig;iconKey=nextIcons;notify();
   }else if(iconKey!==nextIcons){
    // Icon-only changes update the private artwork without rebuilding appearance.
    const merged=snapshot.iconCache||{};
    const bounded=Object.create(null);let size=2,count=0;
    for(const [k,v] of Object.entries(merged).reverse()){const n=JSON.stringify(k).length+JSON.stringify(v).length+2;if(size+n>750000||count>=100)break;bounded[k]=v;size+=n;count++;}
    const value=JSON.stringify(bounded);
    values.set('ntpure-icon-cache-v2',value);assets=snapshot.assetSources||Object.create(null);iconKey=nextIcons;notify('ntpure-icon-cache-v2',null,value);
   }
  }catch(err){state=configKey?'ready':'unavailable';message=err.message||'Normal preferences could not be copied.';}
  if(queued){queued=false;request();}
 }
 function request(){
  if(document.hidden)return;if(inFlight){queued=true;return;}
  inFlight=true;const id=++requestId;timer=setTimeout(()=>{if(requestId!==id)return;inFlight=false;if(!configKey)state='unavailable';if(queued){queued=false;request();}},12000);
  window.postMessage({type:'ntpure-private-sync-ready',requestId},location.origin);
 }
 // Focus, visibility and back/forward cache restore are event-driven, not polling.
 // Coalesce a visibility/focus pair into one request.
 function foreground(){clearTimeout(requestTimer);if(!document.hidden)requestTimer=setTimeout(request,80);}
 window.addEventListener('message',receive);
 document.addEventListener('visibilitychange',foreground);
 window.addEventListener('focus',foreground);
 window.addEventListener('pageshow',e=>{if(e.persisted)foreground();});
 window.addEventListener('pagehide',()=>{clearTimeout(timer);clearTimeout(requestTimer);inFlight=false;queued=false;});
 request();
})();
