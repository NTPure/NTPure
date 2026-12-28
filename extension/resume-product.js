/* Optional product variant capture, using existing reading-position permission.
   Only selected colour/size labels on product pages; no page text, free-text form
   inputs, images, price/account details or network requests. */
(()=>{
 if(globalThis.__ntpureProductInstalled||chrome.extension?.inIncognitoContext||window!==window.top)return;
 globalThis.__ntpureProductInstalled=true;
 let enabled=true,timers=[],last='';
 const clean=v=>{const s=String(v||'').trim().replace(/\s+/g,' ');return s.length<=48&&/^[\p{L}\p{N} .&/+()-]+$/u.test(s)?s:'';};
 function kind(e){
  const field=e.closest('fieldset,[role="radiogroup"],[data-option-name],.product-form__input,.variant-picker__option');
  const hint=[e.getAttribute('name'),e.getAttribute('aria-label'),e.getAttribute('data-option-name'),field?.getAttribute('aria-label'),field?.getAttribute('data-option-name'),field?.querySelector('legend')?.textContent].filter(Boolean).join(' ');
  if(/\b(colou?r)\b|options\[colou?r\]/i.test(hint))return 'colour';
  if(/\bsize\b|options\[size\]/i.test(hint))return 'size';
  return '';
 }
 function isProduct(){return /(?:\/products?\/|\/dp\/|\/item\/|\/p\/)/i.test(location.pathname)||!!document.querySelector('[itemtype$="/Product"],meta[property="og:type"][content="product"]');}
 function read(){
  if(!isProduct())return null;
  const out={};
  for(const e of document.querySelectorAll('select,input[type="radio"]:checked,[role="radio"][aria-checked="true"],button[aria-pressed="true"],[data-option-value][aria-selected="true"]')){
   const k=kind(e);if(!k||out[k])continue;
   const label=e.tagName==='SELECT'?e.selectedOptions?.[0]?.textContent:
    e.getAttribute('data-option-value')||e.getAttribute('data-value')||e.labels?.[0]?.textContent||e.getAttribute('aria-label')||e.value||e.textContent;
   const value=clean(label?.replace(/^\s*(?:colou?r|size)\s*:\s*/i,''));
   if(value&&!/^(?:select|choose|please select)(?:\s|$)/i.test(value))out[k]=value;
  }
  // Amazon's explicit selected-value labels, including its inline twister.
  if(/(?:^|\.)amazon\.(?:co\.uk|com|de|fr|it|es|ca|com\.au|co\.jp|in|nl|se|pl|com\.be|com\.mx|com\.br|sg|ae|sa|com\.tr)$/i.test(location.hostname||'')){
   for(const [k,selectors] of Object.entries({
    colour:['#variation_color_name .selection','#inline-twister-expanded-dimension-text-color_name','#inline-twister-expanded-dimension-text-colour_name'],
    size:['#variation_size_name .selection','#inline-twister-expanded-dimension-text-size_name']
   })){
    for(const selector of selectors){
     const value=clean(document.querySelector(selector)?.textContent?.replace(/^\s*(?:colou?r|size)\s*:\s*/i,''));
     if(value&&!/^(?:select|choose|please select)(?:\s|$)/i.test(value)){out[k]=value;break;}
    }
   }
  }
  return out;
 }
 function report(){
  if(!enabled||document.visibilityState==='hidden')return;
  const product=read();if(!product)return;
  const url=location.href,signature=JSON.stringify([url,product]);if(last===signature)return;
  chrome.runtime.sendMessage({type:'sense-product-v1',url,product}).then(r=>{if(r?.stop)stop();else if(r?.ok)last=signature;}).catch(()=>{});
 }
 function schedule(){
  timers.forEach(clearTimeout);
  timers=[];if(!enabled||!isProduct())return;
  timers=[setTimeout(report,250),setTimeout(report,1000)];
 }
 function visible(){if(document.visibilityState==='visible'){last='';schedule();}}
 function message(m,s){
  if(s.id===chrome.runtime.id&&!s.tab&&m?.type==='ntpure-stop-capture')stop();
 }
 function stop(){
  enabled=false;timers.forEach(clearTimeout);
  document.removeEventListener('change',schedule,true);document.removeEventListener('click',schedule,true);
  document.removeEventListener('visibilitychange',visible);window.removeEventListener('popstate',schedule);
  chrome.runtime.onMessage.removeListener(message);delete globalThis.__ntpureProductInstalled;
 }
 document.addEventListener('change',schedule,true);document.addEventListener('click',schedule,true);
 document.addEventListener('visibilitychange',visible);window.addEventListener('popstate',schedule);
 chrome.runtime.onMessage.addListener(message);schedule();
})();
