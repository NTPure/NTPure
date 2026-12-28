/* Shared destination validation. Only the official NTPure host gets integration. */
globalThis.NTPureDestination=(()=>{
 'use strict';
 const APP='https://ntpure.app/';
 const KEY='ntpureDestination';
 function officialSite(raw){
  try{const u=new URL(raw);if(u.username||u.password)return null;
   if(u.origin==='https://ntpure.app')return {origin:u.origin,base:APP,path:'/'};
  }catch{}return null;
 }
 function isHome(raw){const site=officialSite(raw);if(!site)return false;const u=new URL(raw);return u.pathname===site.path||u.pathname===site.path+'index.html';}
 function isSettings(raw){const site=officialSite(raw);return !!site&&new URL(raw).pathname===site.path+'settings.html';}
 function customURL(value){
  if(typeof value!=='string'||value.length>4096||!/^https?:\/\//i.test(value.trim()))return null;
  try{const u=new URL(value.trim());return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password&&u.hostname?u.href:null;}catch{return null;}
 }
 function normalize(value){
  if(value?.mode==='custom'){
   const custom=customURL(value.custom);
   if(custom)return {mode:'custom',official:'app',custom};
  }
  return {mode:'app',official:'app',custom:''};
 }
 function newTab(value){return normalize(value).custom||APP;}
 function isSelected(raw,value){try{return new URL(raw).href===newTab(value);}catch{return false;}}
 return Object.freeze({APP,KEY,officialSite,isHome,isSettings,customURL,normalize,newTab,isSelected});
})();
