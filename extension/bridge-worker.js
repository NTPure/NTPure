/* Restrict local storage on every worker load. Older engines may lack this
 * optional API. Content scripts use only the same narrow messages either way.
 */
(()=>{
 'use strict';
 const local=chrome.storage.local;
 async function restrict(){
  try{await local.setAccessLevel?.({accessLevel:'TRUSTED_CONTEXTS'});}
  catch{console.warn('NTPure: this browser could not restrict local storage access.');}
 }
 restrict();
 const d=NTPureDestination;
 function official(sender,allowSettings){
  const tab=sender?.tab;
  if(sender?.id!==chrome.runtime.id||tab?.incognito!==false||!Number.isInteger(tab.id)||!d.isHome(tab.url))return false;
  const site=d.officialSite(sender.url);
  if(!site||site.origin!==new URL(tab.url).origin||(sender.origin!==undefined&&sender.origin!==site.origin))return false;
  if(sender.frameId===0)return d.isHome(sender.url);
  return allowSettings&&Number.isInteger(sender.frameId)&&sender.frameId>0&&d.isSettings(sender.url);
 }
 async function read(){
  const {resumeEnabled,quickAccessMode}=await local.get(['resumeEnabled','quickAccessMode']);
  return {ok:true,resumeEnabled:resumeEnabled===true,quickAccessMode:quickAccessMode==='recall'?'recall':'menu'};
 }
 async function appearance({theme,reduced,mode=theme}){
  if(!['light','dark'].includes(theme)||typeof reduced!=='boolean')return {ok:false};
  const current=(await local.get('ntpureToolbarAppearance')).ntpureToolbarAppearance;
  if(!['system','light','dark'].includes(mode))return {ok:false};
  if(current?.theme!==theme||current?.reduced!==reduced||current?.mode!==mode)await local.set({ntpureToolbarAppearance:{theme,reduced,mode}});
  return {ok:true};
 }
 let writing=Promise.resolve();
 chrome.runtime.onMessage.addListener((message,sender,reply)=>{
  if(message?.type==='ntpure-shortcut-index'){
   if(!official(sender,false)){reply({ok:false});return;}
   enqueue(()=>ShortcutIndex.replace(message.urls)).then(reply,()=>reply({ok:false}));return true;
  }
  const theme=message?.type==='ntpure-toolbar-theme';
  if(!theme&&message?.type!=='ntpure-menu-state')return;
  if(!official(sender,theme)){reply({ok:false});return;}
  const task=theme?(writing=writing.catch(()=>{}).then(()=>appearance(message))):read();
  task.then(reply,()=>reply({ok:false}));return true;
 });
 // No payload: the recipient re-authenticates for a two-field snapshot.
 globalThis.notifyMenuChange=async()=>{
  try{
   const tabs=await chrome.tabs.query({});
   await Promise.all(tabs.filter(t=>!t.incognito&&d.isHome(t.url)).map(async t=>{
    try{await chrome.tabs.sendMessage(t.id,{type:'ntpure-refresh-menu'},{frameId:0});}catch{}
   }));
  }catch{}
 };
})();
