/* Spanning popups may run outside the private context; require a positively
   identified normal active tab, not merely the absence of incognito=true. */
globalThis.NTPureManagement=Object.freeze({
 async context(){
  try{
   if(chrome.extension?.inIncognitoContext===true)return {incognito:true};
   const [current,focused,active]=await Promise.all([
    chrome.tabs.query({active:true,currentWindow:true}),
    chrome.tabs.query({active:true,lastFocusedWindow:true}),
    chrome.tabs.query({active:true})
   ]);
   if(current.length!==1||focused.length!==1)return {};
   const tab=current[0],last=focused[0];
   if(!Number.isInteger(tab.id)||!Number.isInteger(tab.windowId)||tab.id!==last.id||tab.windowId!==last.windowId)return {};
   if(tab.incognito===true&&last.incognito===true){
    const actual=await chrome.tabs.get(tab.id);
    return actual.incognito===true&&actual.active===true&&actual.windowId===tab.windowId?{incognito:true}:{};
   }
   if(tab.incognito!==false||last.incognito!==false)return {};
   if(active.some(t=>t.incognito===true&&t.windowId===tab.windowId))return {};
   if(chrome.windows?.getLastFocused){
    const win=await chrome.windows.getLastFocused();
    if(win.id!==tab.windowId||win.incognito===true||win.focused===false)return {};
   }else if(active.some(t=>t.incognito===true))return {};
   const actual=await chrome.tabs.get(tab.id);
   if(actual.incognito!==false||actual.active!==true||actual.windowId!==tab.windowId)return {};
   // On the official home, cross-check the document_start context that
   // also selects the existing private preference mirror.
   if(globalThis.NTPureDestination?.isHome(actual.url)){
    const result=await chrome.tabs.sendMessage(actual.id,{type:'ntpure-management-context'},{frameId:0});
    if(result?.normal!==true||(active.some(t=>t.incognito===true)&&result.visible===false))return {};
   }
   return {tab:actual};
  }catch{return {};}
 },
 async normalTab(){return (await this.context()).tab||null;}
});
