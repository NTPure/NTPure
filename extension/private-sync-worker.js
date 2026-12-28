/* Event-driven normal-to-private copy. No persistent snapshot and no private data input. */
chrome.runtime.onMessage.addListener((m,sender,reply)=>{
 if(m?.type!=='ntpure-private-preferences')return;
 const allowed=sender.id===chrome.runtime.id&&sender.frameId===0&&sender.tab?.incognito===true&&NTPureDestination.isHome(sender.url)&&NTPureDestination.isHome(sender.tab.url);
 if(!allowed){reply({ok:false,error:'Private preference synchronisation is unavailable.'});return;}
 (async()=>{
  try{
   const tabs=(await chrome.tabs.query({url:[NTPureDestination.APP+'*']})).filter(t=>t.incognito===false&&Number.isInteger(t.id)&&NTPureDestination.isHome(t.url));
   // Prefer a visible/recent normal home tab; never open one automatically.
   tabs.sort((a,b)=>Number(b.active)-Number(a.active)||(b.lastAccessed||0)-(a.lastAccessed||0));
   let lastError=null;
   for(const tab of tabs){
    try{
     const result=await chrome.tabs.sendMessage(tab.id,{type:'ntpure-read-normal-preferences'},{frameId:0});
     // A navigation may have replaced the source while the request was in flight.
     const verified=await chrome.tabs.get(tab.id);
     if(verified.incognito!==false||!NTPureDestination.isHome(verified.url))continue;
     if(result?.ok){reply(result);return;}
     if(result?.error)lastError=result.error;
    }catch{}
   }
   reply({ok:false,error:lastError||'Open NTPure in a normal tab, then return to this private tab.'});
  }catch{reply({ok:false,error:'Your browser does not support private preference synchronisation.'});}
 })();return true;
});
