(async()=>{
'use strict';
const embedded=document.body.dataset.embedded==='true';
const featuresOnly=embedded&&location.hash==='#tab';
const standaloneView=embedded&&location.hash==='#recall'?'recall':null;
const inSettings=standaloneView&&parent!==top;
if(inSettings)document.body.dataset.recallTab='true';
if(standaloneView)document.body.dataset.standaloneView=standaloneView;
if(featuresOnly){document.documentElement.dataset.featuresOnly='true';document.body.dataset.tab='true';}
if(!embedded){
 const context=await NTPureManagement.context(),tab=context.tab;
 let denied=false;
 const restrict=async context=>{
  if(denied)return;denied=true;
  document.body.hidden=true;document.body.textContent=NTPureToolbarAppearance.message(context);
  const appearance=NTPureToolbarAppearance.create();appearance.setRestricted(true);await appearance.load();document.body.hidden=false;
 };
 if(!tab){await restrict(context);return;}
 document.body.hidden=false;
 const verify=async()=>{const current=await NTPureManagement.context();if(current.tab?.id!==tab.id)await restrict(current);};
 chrome.tabs.onActivated?.addListener(verify);chrome.windows?.onFocusChanged?.addListener(verify);
}
if(embedded){
 if(parent===window)return;
 try{const r=await chrome.runtime.sendMessage('sense-widget-authorise-v1');if(r?.allowed!==true||r.origin!=='https://ntpure.app')return;globalThis.ntpureDashboardOrigin=r.origin;}catch{return;}
 const appearance=new URLSearchParams(location.search);
 const applyTheme=(theme,reduced)=>{document.documentElement.dataset.ntpureMenuTheme=theme==='light'?'light':'dark';if(typeof reduced==='boolean')document.documentElement.dataset.ntpureReduceEffects=String(reduced);};
 applyTheme(appearance.get('theme'),appearance.get('reduced')==='true');
 window.addEventListener('message',e=>{
  // Settings may be mounted by the home bridge (top) or settings (parent).
  // Only accept display preferences from the authorised NTPure origin.
  if((e.source===parent||((featuresOnly||inSettings)&&e.source===top))&&e.origin===globalThis.ntpureDashboardOrigin&&e.data?.type==='ntpure-menu-theme'&&['dark','light'].includes(e.data.theme))applyTheme(e.data.theme,e.data.reduced);
 });
 // The parent's load event can precede async authorisation. Ask again
 // once our authenticated listener is ready, including on a cold worker.
 if(featuresOnly||inSettings)(inSettings?top:parent).postMessage({type:'ntpure-theme-ready'},globalThis.ntpureDashboardOrigin);
 document.body.hidden=false;
 const close=()=>(inSettings?top:parent).postMessage({type:'sense-close-dashboard'},globalThis.ntpureDashboardOrigin);
 document.getElementById('close-dashboard').addEventListener('click',close);
 if(inSettings){
  let start=null;
  document.addEventListener('touchstart',e=>{
   start=e.touches.length===1&&!e.target.closest('input,textarea,select')?e.touches[0]:null;
  },{passive:true});
  document.addEventListener('touchcancel',()=>{start=null;},{passive:true});
  document.addEventListener('touchend',e=>{
   const first=start;start=null;if(!first||e.touches.length)return;
   const end=e.changedTouches[0],dx=end.clientX-first.clientX;
   if(end.identifier!==first.identifier||dx<45||dx<Math.abs(end.clientY-first.clientY)*1.5)return;
   if(e.cancelable)e.preventDefault();
   top.postMessage({type:'ntpure-recall-back'},globalThis.ntpureDashboardOrigin);
  },{passive:false});
 }else if(standaloneView){
  const header=document.querySelector('header');
  if(header)NTPureSettingsBrand.bindSwipe(header,()=>parent.postMessage({type:'ntpure-swipe-close-dashboard'},globalThis.ntpureDashboardOrigin));
 }
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();if(featuresOnly)parent.postMessage({type:'ntpure-dismiss-settings'},globalThis.ntpureDashboardOrigin);else close();}});
}else if(parent!==window)return;
const $=id=>document.getElementById(id);
let currentView='settings',recallAvailable=false,drawRevision=0,savingQuickAccess=false;
async function draw(){
 const revision=++drawRevision;
 const settingsOnly=featuresOnly||currentView==='settings';
 const {resumeEnabled,resumePages,resumeScroll,quickAccessMode}=await chrome.storage.local.get(settingsOnly?['resumeEnabled','resumeScroll','quickAccessMode']:['resumeEnabled','resumePages','resumeScroll','quickAccessMode']);
 const pages=!settingsOnly&&resumeScroll?await SenseResume.withDetails(resumePages):resumePages;
 if(revision!==drawRevision)return;
 recallAvailable=resumeEnabled===true;$('show-recall').hidden=!recallAvailable;
 if(!standaloneView&&!recallAvailable&&currentView==='recall')renderView('settings');
 $('quick-access-option').hidden=!recallAvailable;
 const mode=quickAccessMode==='recall'?'recall':'menu';
 $('quick-access-label').textContent=mode==='recall'?'Open Recall directly':'Show menu';
 for(const choice of ['menu','recall']){const button=$('quick-'+choice);button.setAttribute('aria-pressed',String(choice===mode));button.disabled=!recallAvailable||savingQuickAccess;}
 if(!recallAvailable)$('quick-access-option').open=false;
 const cog=$('recall-settings');if(cog)cog.hidden=!(standaloneView&&recallAvailable&&quickAccessMode==='recall');
 if(currentView==='settings')syncRecallSettings(resumeEnabled,resumeScroll);
 else drawRecall(resumeEnabled,pages,resumeScroll,redraw);
}
const redraw=()=>draw().catch(()=>{});
 async function drawStorageWarning(){
  try{const storage=chrome.storage.session?.get?chrome.storage.session:chrome.storage.local;const warning=(await storage.get('recallStorageWarning'))?.recallStorageWarning||'';
   const node=$('recall-storage-warning');if(node){node.textContent=warning;node.hidden=!warning;}
  }catch{}
 }
 drawStorageWarning();
chrome.storage.onChanged.addListener((changes,area)=>{
 if((area==='local'||area==='session')&&'recallStorageWarning' in changes){drawStorageWarning();return;}
 if(area!=='local')return;
 if('resumeEnabled' in changes||'resumeScroll' in changes||'quickAccessMode' in changes||(currentView==='recall'&&('resumePages' in changes||Object.keys(changes).some(k=>k.startsWith(SenseResume.detailPrefix)))))redraw();
});
for(const mode of ['menu','recall'])$('quick-'+mode).addEventListener('click',async e=>{
 if(!e.isTrusted||!recallAvailable||savingQuickAccess)return;
 savingQuickAccess=true;
 for(const choice of ['menu','recall'])$('quick-'+choice).disabled=true;
 try{const r=await chrome.runtime.sendMessage({type:'ntpure-set-quick-access',mode});if(!r?.ok)throw Error('Could not save');$('quick-access-error').hidden=true;$('quick-access-option').open=false;}
 catch{$('quick-access-error').textContent='Could not save Quick Access. Please try again.';$('quick-access-error').hidden=false;}
 finally{savingQuickAccess=false;redraw();}
});
$('recall-settings')?.addEventListener('click',e=>{if(e.isTrusted&&standaloneView)parent.postMessage({type:'ntpure-open-settings'},globalThis.ntpureDashboardOrigin);});
$('smart-enabled').addEventListener('change',e=>{if(e.isTrusted){const enabled=e.target.checked;e.target.disabled=true;chrome.runtime.sendMessage({type:'sense-set-resume',enabled}).then(r=>{if(!r?.ok)throw Error(r?.error||'No worker response');$('resume-setting-error').hidden=true;}).catch(()=>{$('resume-setting-error').textContent='Could not change Recall. Please try again.';$('resume-setting-error').hidden=false;}).finally(()=>{e.target.disabled=false;draw();});}});
$('scroll-enabled').addEventListener('change',async e=>{
 if(!e.isTrusted)return;
 const target=e.target,wanted=target.checked;target.disabled=true;
 try{
  if(wanted){
   if(!chrome.permissions?.request)throw Error('Browser does not support website permission requests');
   const allowed=await chrome.permissions.request({permissions:['scripting'],origins:['https://*/*','http://*/*']});
   if(!allowed)throw Error('Website access was not granted');
  }
  const r=await chrome.runtime.sendMessage({type:'sense-set-scroll',enabled:wanted});
  if(!r?.ok)throw Error(r?.error||'Could not change reading-position memory');
  $('scroll-setting-error').hidden=true;
 }catch(err){$('scroll-setting-error').textContent=err.message||'Reading-position memory unavailable';$('scroll-setting-error').hidden=false;}
 finally{target.disabled=false;draw();}
});
function renderView(view){
 if(standaloneView)view=standaloneView;
 else{
  if(view==='recall'&&!recallAvailable)view='settings';
 }
 if(currentView==='recall'&&view!=='recall')resetRecallGroups();
 currentView=view;
 for(const v of ['recall','settings']){$(v+'-view').hidden=v!==view;$('show-'+v).setAttribute('aria-pressed',String(v===view));}
 $('brand-icon').src=view==='settings'?'icons/header-ntpure.svg':'icons/recall.svg';
 $('brand-suffix').textContent=view==='recall'?'-Recall':'';
 window.scrollTo(0,0);
}
function showView(view){renderView(view);return draw().catch(()=>{});}
for(const v of ['recall','settings'])$('show-'+v).addEventListener('click',()=>showView(v));
if(featuresOnly){$('close-dashboard').hidden=true;showView('settings');}
else if(!embedded||location.hash==='#settings')showView('settings');
else if(standaloneView)await showView('recall');
else{const {resumeEnabled}=await chrome.storage.local.get('resumeEnabled');recallAvailable=resumeEnabled===true;showView(recallAvailable?'recall':'settings');}
// Embedded views are on the excluded NTPure home page. They already read
// saved history directly and must not trigger an extra background collection.
if(!embedded)chrome.runtime.sendMessage('refresh').catch(()=>{});
if(embedded){
 let lastHeight=0;
 const reportHeight=(reveal=false)=>{
  const height=Math.ceil(document.body.getBoundingClientRect?.().height || document.body.offsetHeight);
  if(height>0&&(height!==lastHeight||reveal===true)){
   lastHeight=height;
   (inSettings?top:parent).postMessage({type:'sense-content-height',height,reveal:reveal===true},globalThis.ntpureDashboardOrigin);
  }
 };
 if(typeof ResizeObserver==='function')new ResizeObserver(reportHeight).observe(document.body);
 else if(typeof MutationObserver==='function')new MutationObserver(reportHeight).observe(document.body,{subtree:true,childList:true,attributes:true,characterData:true});
 window.addEventListener('resize',reportHeight);
 $('quick-access-option').addEventListener('toggle',()=>reportHeight($('quick-access-option').open));
 reportHeight();
}
})();
