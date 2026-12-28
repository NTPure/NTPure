/* Local sharing, used by both hosted and extension-owned controls. */
function ntpureDownload(blob,name){
 const url=URL.createObjectURL(blob),link=document.createElement('a');
 link.href=url;link.download=name;document.body.append(link);
 try{link.click();}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 return 'downloaded';
}
globalThis.NTPureShare=Object.freeze({
 async url(url,title){
  if(typeof navigator.share==='function'){
   try{await navigator.share({url,title});return 'shared';}
   catch(error){if(error?.name==='AbortError')return 'cancelled';}
  }
  try{await navigator.clipboard.writeText(url);return 'copied';}catch{}
  const focus=document.activeElement,field=document.createElement('textarea');
  field.value=url;field.readOnly=true;field.style.cssText='position:fixed;left:-9999px;top:0';
  // Keep the temporary control inside the active dialog if the page uses inert layers.
  (focus?.closest('[role=dialog]')||document.body).append(field);
  try{field.select();if(document.execCommand('copy'))return 'copied';}catch{}
  finally{field.remove();focus?.focus({preventScroll:true});}
  throw Error('Sharing and clipboard access are unavailable.');
 },
 download:ntpureDownload
});
