(async()=>{
 'use strict';
 if(parent===window||chrome.extension?.inIncognitoContext)return;
 const $=id=>document.getElementById(id),origin='https://ntpure.app',MAX_BYTES=64*1024*1024;
 const include=$('include-recall'),picker=$('scope-picker'),fileInput=$('backup-file');
 const actions=[$('export-backup'),$('choose-backup')];
 let scope='pinned',busy=false,staged=null,waiting=null,sequence=0;
 let phase='idle',revision=0,leaveEpoch=null,downloads=0;
 function releaseWhenIdle(){
  if(leaveEpoch!==null&&!busy&&!downloads)parent.postMessage({type:'ntpure-backup-idle',epoch:leaveEpoch},origin);
 }
 async function worker(type,extra={}){
  const result=await chrome.runtime.sendMessage({type,...extra});
  if(!result?.ok)throw Error(result?.error||'Recall backup is unavailable.');
  return result;
 }
 function status(text,error=false){const el=$('backup-status');el.textContent=text;el.hidden=!text;if(leaveEpoch===null)parent.postMessage({type:'ntpure-backup-site-status',message:text,error},origin);}
 function controls(){for(const button of actions)button.disabled=busy;include.disabled=busy;}
 function setBusy(value){busy=value;controls();if(!value){phase='idle';releaseWhenIdle();}}
 function syncScope(){
  $('scope-option').hidden=!include.checked||$('include-option').hidden;
  $('scope-label').textContent=scope==='pinned'?'Pinned pages only':'All Recall data';
  for(const button of picker.querySelectorAll('[data-scope]'))button.setAttribute('aria-pressed',String(button.dataset.scope===scope));
  if(!include.checked)picker.open=false;
 }
 async function state(){
  const result=await worker('ntpure-backup-state');
  $('include-option').hidden=!result.enabled;
  if(!result.enabled)include.checked=false;
  syncScope();
 }
 try{await state();}catch{return;}
 function site(type,extra={}){
  return new Promise((resolve,reject)=>{
   if(waiting){reject(Error('Backup is already running.'));return;}
   const id='backup-'+(++sequence),timer=setTimeout(()=>{waiting=null;reject(Error('The website did not respond. Check your settings before retrying.'));},90000);
   waiting={id,resolve,reject,timer};
   parent.postMessage({type,id,...extra},origin);
  });
 }
 window.addEventListener('message',e=>{
  if(e.origin!==origin||(e.source!==parent&&e.source!==top))return;
  // The top-level integration is the fallback for browsers without subframe content scripts.
  if(e.data?.type==='ntpure-menu-theme'&&['dark','light'].includes(e.data.theme)){
   document.documentElement.dataset.ntpureMenuTheme=e.data.theme;
   document.documentElement.dataset.ntpureReduceEffects=String(e.data.reduced===true);return;
  }
  if(e.data?.type==='ntpure-backup-enter'){leaveEpoch=null;return;}
  if(e.data?.type==='ntpure-backup-leave'&&Number.isSafeInteger(e.data.epoch)){
   leaveEpoch=e.data.epoch;picker.open=false;
   // Cancel only work that has not been confirmed. A worker check is read-only.
   if(phase==='reading'||phase==='staged'){revision++;clearStage();}
   else releaseWhenIdle();
   return;
  }
  if(e.source!==parent||e.data?.type!=='ntpure-backup-site-result'||!waiting||e.data.id!==waiting.id)return;
  const current=waiting;waiting=null;clearTimeout(current.timer);
  if(e.data.ok)current.resolve(e.data);else current.reject(Error(e.data.error||'Website backup failed.'));
 });
 // Only these keys leave the extension on import. In particular, the Recall
 // payload and all extension storage keys are excluded from the message.
 function siteOnly(data){
  if(!data||!['NTPure','NTP-Am'].includes(data.app)||![1,2,3,4].includes(data.backupVersion))throw Error('This is not a valid NTPure backup.');
  if(data.backupVersion===4&&(data.app!=='NTPure'||!data.recall))throw Error('Invalid Recall backup.');
  const keys=['app','backupVersion','exportedAt','shortcuts','preferences','menuTheme','reduceVisualEffects','wallpaper','themes'];
  const out=Object.fromEntries(keys.filter(key=>Object.hasOwn(data,key)).map(key=>[key,data[key]]));
  if(out.backupVersion===4)out.backupVersion=3;
  return out;
 }
 include.addEventListener('change',()=>{syncScope();});
 for(const button of picker.querySelectorAll('[data-scope]'))button.addEventListener('click',e=>{
  if(!e.isTrusted||busy)return;
  scope=button.dataset.scope;syncScope();picker.open=false;
 });
 async function exportBackup(e){
  if(!e.isTrusted||busy)return;
  const requested=include.checked&&!$('include-option').hidden,choice=scope;
  phase='exporting';setBusy(true);status('');
  try{
   const {backup}=await site('ntpure-backup-site-export');
   const data=siteOnly(backup);
   if(requested){const {recall}=await worker('ntpure-backup-export',{scope:choice});data.backupVersion=4;data.recall=recall;}
   const blob=backupBlob(data);downloads++;
   try{await NTPureShare.download(blob,backupName());status('Backup exported'+(requested?' with Recall. Keep it private.':'. Keep it somewhere safe.'));}
   finally{setTimeout(()=>{downloads--;releaseWhenIdle();},1000);}
  }catch(err){status(err.message||'Could not export backup.',true);}
  finally{setBusy(false);}
 }
 function backupName(){return 'NTPure-backup-'+new Date().toISOString().slice(0,10)+'.json';}
 function backupBlob(data){
  // Fresh timestamp, same format and contents as Export.
  data.exportedAt=new Date().toISOString();
  const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
  if(blob.size>MAX_BYTES)throw Error('Backup exceeds the 64 MiB safe import limit. Remove unused themes or choose pinned pages only.');
  return blob;
 }
 $('export-backup').addEventListener('click',exportBackup);
 $('choose-backup').addEventListener('click',e=>{if(e.isTrusted&&!busy){fileInput.value='';fileInput.click();}});
 function clearStage(){staged=null;fileInput.value='';$('restore-summary').textContent='';$('restore-confirm').hidden=true;setBusy(false);}
 fileInput.addEventListener('change',async e=>{
  const file=fileInput.files?.[0];if(!file||busy)return;
  const ticket=++revision;phase='reading';setBusy(true);status('');
  try{
   if(file.size>MAX_BYTES)throw Error('Backup exceeds the 64 MiB safe import limit.');
   const text=await file.text();if(ticket!==revision)return;
   const data=JSON.parse(text),settings=siteOnly(data);
   const recall=data.backupVersion===4?data.recall:null;
   let summary='Current shortcuts, appearance and '+(settings.backupVersion===3?'saved themes will be replaced.':'wallpaper will be replaced; saved themes will be kept.');
   if(recall){
    const info=await worker('ntpure-backup-check',{recall});if(ticket!==revision)return;
    summary+=' '+info.count+' saved Recall pages will be merged with existing pages. Existing pins are kept.';
    if(info.skipped)summary+=' '+info.skipped+' ineligible or expired entries will be skipped.';
    if(info.count&&!info.enabled)summary+=' Recall will be enabled.';
    if(info.count&&info.hasPositions&&!info.scroll)summary+=' Enable reading-position memory separately to resume positions.';
   }
   phase='staged';staged={settings,recall};$('restore-summary').textContent=summary;$('restore-confirm').hidden=false;
   $('cancel-restore').focus();
  }catch(err){if(ticket===revision){clearStage();status(err.message||'Could not read that backup file.',true);}}
 });
 $('cancel-restore').addEventListener('click',e=>{if(e.isTrusted&&staged){clearStage();status('Restore cancelled.');$('choose-backup').focus();}});
 $('accept-restore').addEventListener('click',async e=>{
  if(!e.isTrusted||!staged)return;
  phase='committing';const data=staged;staged=null;fileInput.value='';$('restore-summary').textContent='';$('restore-confirm').hidden=true;
  let settingsRestored=false;
  try{
   await site('ntpure-backup-site-restore',{backup:data.settings});settingsRestored=true;
   if(data.recall){
    const r=await worker('ntpure-backup-restore',{recall:data.recall});
    status('Backup restored. '+r.count+' eligible Recall pages merged.'+(r.skipped?' '+r.skipped+' entries skipped.':'')+(r.limited?' '+r.limited+' older recent pages exceeded the history limit.':''));
   }else status('Backup restored successfully.');
  }catch(err){status((settingsRestored?'Settings restored, but Recall was not restored: ':'')+(err.message||'Restore failed.'),true);}
  finally{try{await state();}catch{}clearStage();}
 });
 document.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  if(staged){e.preventDefault();clearStage();status('Restore cancelled.');$('choose-backup').focus();}
  else if(picker.open){e.preventDefault();picker.open=false;picker.querySelector('summary').focus();}
  else if(!busy)parent.postMessage({type:'ntpure-dismiss-settings'},origin);
 });
 chrome.storage.onChanged?.addListener((changes,area)=>{
  if(area!=='local')return;
  if('resumeEnabled' in changes)state().catch(()=>{});
 });
 // The frame is mounted only while the disclosure is open. The parent also
 // sends enter on readiness to cover the initial asynchronous authorisation.
 document.body.hidden=false;
 parent.postMessage({type:'ntpure-backup-ready'},origin);
 const height=(reveal=false)=>parent.postMessage({type:'ntpure-backup-height',height:Math.ceil(document.body.offsetHeight+2),reveal:reveal===true},origin);
 picker.addEventListener('toggle',()=>height(picker.open));
 if(typeof ResizeObserver==='function')new ResizeObserver(height).observe(document.body);
 window.addEventListener('load',height);height();
})();
