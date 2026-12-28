(async()=>{
 'use strict';
 if(parent===window||chrome.extension?.inIncognitoContext)return;
 const origin='https://ntpure.app',button=document.getElementById('read-bookmarks'),status=document.getElementById('bookmark-status');
 const height=()=>parent.postMessage({type:'ntpure-bookmarks-height',height:Math.ceil(document.body.offsetHeight+2)},origin);
 function notice(text){status.textContent=text;status.hidden=!text;height();}
 try{if(!(await chrome.runtime.sendMessage({type:'ntpure-bookmarks-authorise'}))?.ok)return;}catch{return;}
 window.addEventListener('message',e=>{
  if(e.source!==parent||e.origin!==origin||e.data?.type!=='ntpure-menu-theme')return;
  document.documentElement.dataset.ntpureMenuTheme=e.data.theme==='light'?'light':'dark';
  document.documentElement.dataset.ntpureReduceEffects=String(e.data.reduced===true);
 });
 button.addEventListener('click',async e=>{
  if(!e.isTrusted||button.disabled)return;
  button.disabled=true;notice('');
  try{
   // The request must start inside this trusted gesture in the extension frame.
   if(!chrome.permissions?.request||!await chrome.permissions.request({permissions:['bookmarks']})){notice('Bookmark access was not granted. Nothing changed.');return;}
   const result=await chrome.runtime.sendMessage({type:'ntpure-bookmarks-read'});
   if(!result?.ok)throw Error(result?.error||'Bookmark importing is not supported.');
   parent.postMessage({type:'ntpure-bookmarks-preview',entries:result.entries},origin);
  }catch(error){notice(error.message||'Bookmark access is unavailable.');}
  finally{button.disabled=false;}
 });
 document.body.hidden=false;parent.postMessage({type:'ntpure-bookmarks-ready'},origin);
 if(typeof ResizeObserver==='function')new ResizeObserver(height).observe(document.body);height();
})();
