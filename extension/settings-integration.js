(()=>{
 'use strict';
 if(chrome.extension?.inIncognitoContext||document.documentElement.dataset.ntpurePrivate==='true'||window===window.top||!NTPureDestination.isSettings(location.href))return;
 try{
  const url=new URL(window.top.location.href);
  if(url.origin!==location.origin||!NTPureDestination.isHome(url.href))return;
  NTPureSettingsBrand.mountFeatures(document);
  const root=document.documentElement;
  let last='';
  function sync(){
   const value={theme:root.dataset.ntpureMenuTheme==='light'?'light':'dark',reduced:root.dataset.ntpureReduceEffects==='true',mode:root.dataset.ntpureMenuMode};
   const key=JSON.stringify(value);if(key===last)return;last=key;
   chrome.runtime.sendMessage({type:'ntpure-toolbar-theme',...value}).then(r=>{if(!r?.ok)throw Error();}).catch(()=>{if(last===key)last='';});
  }
  sync();new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['data-ntpure-menu-theme','data-ntpure-menu-mode','data-ntpure-reduce-effects']});
 }catch{}
})();
