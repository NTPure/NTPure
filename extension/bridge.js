/* One website N button; private browsing data stays inside the extension iframe. */
(()=>{
 'use strict';
 if(chrome.extension?.inIncognitoContext||document.documentElement.dataset.ntpurePrivate==='true'||window.top!==window||!NTPureDestination.isHome(location.href))return;
 const main=document.querySelector('main');
 if(!main)return;
 NTPureSettingsBrand.applyIcon(document);
 const trigger=document.getElementById('open-settings');
 if(!trigger)return;
 // Touch focus may be reported as focus-visible after a programmatic focus
 // restore from an iframe. Track the actual input modality; keyboard focus stays visible.
 document.addEventListener('pointerdown',()=>{if(!trigger.hasAttribute('data-ntpure-pointer-focus'))trigger.setAttribute('data-ntpure-pointer-focus','');},true);
 document.addEventListener('keydown',()=>trigger.removeAttribute('data-ntpure-pointer-focus'),true);
 // Header-only swipe dismissal for the hosted Settings sheet. Never intercept its iframe.
 const settingsSheet=document.getElementById('settings-sheet');
 const settingsClose=document.getElementById('close-settings');
 const swipeCss=document.createElement('style');
 swipeCss.textContent=`
html:has(#settings-sheet[aria-hidden="false"]),body:has(#settings-sheet[aria-hidden="false"]),#settings-sheet[aria-hidden="false"],
html:has([data-ntpure-recall-open]),body:has([data-ntpure-recall-open]),[data-ntpure-recall-open]{overscroll-behavior-y:none}
@media(prefers-reduced-motion:no-preference){#settings-sheet{transition:transform .34s cubic-bezier(.25,.55,.3,1)}}
`;
 document.head?.append(swipeCss);
 if(settingsSheet&&settingsClose){
  const swipeZone=document.createElement('div');swipeZone.setAttribute('aria-hidden','true');
  Object.assign(swipeZone.style,{position:'absolute',top:'0',left:'0',right:'48px',height:'32px',zIndex:'2',touchAction:'none'});
  settingsSheet.append(swipeZone);
  // Native pull-to-refresh must not claim this header drag. Touch fallback
  // prevents the default gesture even on browsers cancelling Pointer Events.
  NTPureSettingsBrand.bindSwipe(swipeZone,()=>{
   if(settingsSheet.getAttribute('aria-hidden')==='false')settingsClose.click();
  });

  let swipe=null;
  swipeZone.addEventListener('pointerdown',e=>{
   if(!e.isTrusted||e.pointerType==='mouse'||swipe||settingsSheet.getAttribute('aria-hidden')!=='false')return;
   swipe={id:e.pointerId,x:e.clientX,y:e.clientY};
   try{swipeZone.setPointerCapture(e.pointerId);}catch{}
  });
  swipeZone.addEventListener('pointerup',e=>{
   if(!swipe||e.pointerId!==swipe.id)return;
   const dy=e.clientY-swipe.y,dx=Math.abs(e.clientX-swipe.x);swipe=null;
   if(e.isTrusted&&dy>=64&&dy>dx*1.35&&settingsSheet.getAttribute('aria-hidden')==='false')settingsClose.click();
  });
  for(const type of ['pointercancel','lostpointercapture'])swipeZone.addEventListener(type,e=>{if(swipe?.id===e.pointerId)swipe=null;});
 }
 const extensionOrigin='chrome-extension://'+chrome.runtime.id;
 const reduced=()=>document.documentElement.dataset.ntpureReduceEffects==='true';
 const motionAllowed=()=>!reduced()&&!(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches);
 const appearance=()=>({theme:document.documentElement.dataset.ntpureMenuTheme==='light'?'light':'dark',reduced:reduced()});
 let recall=false,direct=false,menu=null,menuItems=[],menuOldInert=false,dialog=null,dashboard=null,receiveHeight=null,resizeDashboard=null,oldInert=false,closingDialog=null,cancelOpening=null;
 function closeMenu(restoreFocus=true){
  if(!menu)return;
  menu.remove();menu=null;menuItems=[];main.inert=menuOldInert;
  if(restoreFocus)trigger.focus({preventScroll:true});
 }
 // A toolbar-origin dialog has no in-page invoking button. Restore focus to
 // non-interactive home content, not to the N control. The temporary tabindex
 // preserves keyboard traversal and is removed when focus leaves.
 function focusHome(){
  if(main.inert)return;
  const hadTabindex=main.hasAttribute('tabindex');
  if(!hadTabindex)main.setAttribute('tabindex','-1');
  main.setAttribute('data-ntpure-toolbar-return-focus','true');
  const cleanup=()=>{
   main.removeAttribute('data-ntpure-toolbar-return-focus');
   if(!hadTabindex)main.removeAttribute('tabindex');
   main.removeEventListener('blur',cleanup);
  };
  main.addEventListener('blur',cleanup,{once:true});
  main.focus({preventScroll:true});
  if(document.activeElement!==main)cleanup();
 }
 function openMenu(pointerLaunch=false){
  if(menu||dialog||!recall)return;
  menu=document.createElement('div');menu.setAttribute('data-ntpure-quick-open','true');
  Object.assign(menu.style,{position:'fixed',inset:'0',zIndex:'10020',background:'rgba(0,0,0,.24)'});
  const box=document.createElement('section');box.className='ntpure-quick-menu';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label','Open NTPure');
  Object.assign(box.style,{position:'absolute',right:'12px',bottom:'58px',width:'190px',maxWidth:'calc(100% - 24px)',maxHeight:'calc(100% - 70px)',overflowY:'auto',padding:'4px 10px',display:'grid',background:'#101114',color:'#f2f2f2',border:'1px solid #343b49',borderRadius:'12px',boxShadow:'0 6px 24px #0008',boxSizing:'border-box',font:'14px Arial,sans-serif'});
  const logos=Object.freeze({"settings": "<path d=\"M23 80V20L77 80V20\" fill=\"none\" stroke=\"#000000\" stroke-width=\"19\" stroke-linejoin=\"miter\"/><path d=\"M23 80V20L77 80V20\" fill=\"none\" stroke=\"#FFFFFF\" stroke-width=\"13\" stroke-linejoin=\"miter\"/><path d=\"M77 20V49\" fill=\"none\" stroke=\"#1755D1\" stroke-width=\"13\"/>", "recall": "<path d=\"M19 40 A34 34 0 1 1 24 76 M19 16 V40 H43\" fill=\"none\" stroke=\"#9BB6FF\" stroke-width=\"8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"});
  function add(label,view){
   const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',label);
   Object.assign(b.style,{display:'flex',alignItems:'center',gap:'10px',minHeight:'44px',width:'100%',padding:'7px 5px',border:'0',borderTop:menuItems.length?'1px solid #292e37':'0',borderRadius:'0',background:'transparent',color:'#f2f2f2',font:'inherit',textAlign:'left',cursor:'pointer',boxSizing:'border-box'});
   // Distinct compact menu symbols; the dashboard headers retain their branded logos.
   b.innerHTML='<svg width="25" height="25" viewBox="0 0 100 100" style="flex:0 0 25px;display:block" aria-hidden="true">'+logos[view]+'</svg>';
   const text=document.createElement('span');text.textContent=label;b.append(text);
   b.addEventListener('click',e=>{
    if(!e.isTrusted)return;
    closeMenu(false);
    if(view==='settings')trigger.click();
    else openToolbarView(view);
   });
   box.append(b);menuItems.push(b);
  }
  add('NTPure Settings','settings');
  if(recall)add('Recall','recall');
  menu.append(box);document.body.append(menu);
  menuOldInert=main.inert;main.inert=true;
  menu.addEventListener('click',e=>{if(e.target===menu)closeMenu();});
  // Pointer launches start at the dialog container rather than a focused row.
  // Keyboard activation still gets a visible, actionable first item.
  if(pointerLaunch){box.tabIndex=-1;box.focus({preventScroll:true});}
  else menuItems[0].focus({preventScroll:true});
 }
 // The website keeps the last selected settings tab in its existing iframe.
 // Reset it through its own tab handler before opening the native sheet.
 function selectGeneralSettings(){
  try{
   const frame=document.getElementById('settings-frame');
   const url=new URL(frame.contentWindow.location.href);
   if(url.origin!==location.origin||!NTPureDestination.isSettings(url.href))return;
   const general=frame.contentDocument?.getElementById('tab-general');
   if(general&&general.getAttribute('aria-selected')!=='true')general.click();
  }catch{} // A loading frame defaults to General; never block native settings.
 }
 // Capture the real tap before the website's own click handler. The synthetic
 // click from the Settings choice intentionally passes through to that handler.
 trigger.addEventListener('click',e=>{
  if(!e.isTrusted||!recall){selectGeneralSettings();return;}
  e.preventDefault();e.stopImmediatePropagation();
  if(direct)openToolbarView('recall');else openMenu(e.detail>0||['touch','mouse','pen'].includes(e.pointerType));
 },true);
 function closeDashboard(animated=false,restoreFocus=true){
  if(!dialog)return;
  const target=dialog;
  cancelOpening?.();cancelOpening=null;
  const finish=()=>{
   if(dialog!==target)return;
   target.remove();dialog=null;dashboard=null;receiveHeight=null;resizeDashboard=null;closingDialog=null;
   main.inert=oldInert;
   if(restoreFocus){
    if(target.getAttribute('data-ntpure-toolbar-recall')==='true')focusHome();
    else trigger.focus({preventScroll:true});
   }
  };
  if(animated&&closingDialog===target)return;
  if(animated&&motionAllowed()){
   const sheet=target.firstElementChild;
   if(sheet?.animate){
    closingDialog=target;
    const animation=sheet.animate([{transform:'translateY(0)'},{transform:'translateY(105%)'}],{duration:300,easing:'cubic-bezier(.25,.55,.3,1)',fill:'forwards'});
    animation.finished.then(finish,finish);return;
   }
  }
  finish();
 }
 function openDashboard(view,fromToolbar=false){
  if(dialog||main.inert||!recall||view!=='recall')return;
  dialog=document.createElement('div');dialog.setAttribute('data-ntpure-recall-open','true');
  if(fromToolbar)dialog.setAttribute('data-ntpure-toolbar-recall','true');
  Object.assign(dialog.style,{position:'fixed',inset:'0',zIndex:'10020',background:'rgba(0,0,0,.54)'});
  const sheet=document.createElement('section');sheet.className='ntpure-recall-sheet';
  sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true');sheet.setAttribute('aria-label','NTPure Recall');
  Object.assign(sheet.style,{position:'absolute',left:'0',right:'0',bottom:'0',margin:'auto',width:'100%',maxWidth:'1100px',height:'calc(100dvh - 2px)',maxHeight:'calc(100dvh - 2px)',visibility:'hidden',display:'flex',flexDirection:'column',boxSizing:'border-box',background:'#101114',border:'1px solid #343b49',borderRadius:'20px 20px 0 0',overflow:'hidden',boxShadow:'0 -12px 36px #0009'});
  // The in-page panel is ours to resize, unlike the browser's native extension popup.
  const handle=document.createElement('button');handle.type='button';
  handle.setAttribute('aria-label','Drag to resize, swipe down to dismiss; tap to restore automatic height or reduce');
  handle.title='Drag to resize or swipe down to dismiss';handle.innerHTML='<span aria-hidden="true"></span>';
  Object.assign(handle.style,{width:'100%',height:'28px',flex:'0 0 28px',display:'grid',placeItems:'center',border:'0',padding:'0',background:'transparent',touchAction:'none',cursor:'ns-resize'});
  const grip=handle.querySelector('span');if(grip)Object.assign(grip.style,{display:'block',width:'42px',height:'4px',borderRadius:'4px',background:'#777'});
  // Match the hosted Settings sheet cap; CSS also clamps against the live dynamic viewport.
  const full=()=>Math.max(1,Math.floor(innerHeight)-2),minimum=()=>Math.min(220,full());
  // Only the measured content height is shared; page details stay in the iframe.
  const openingDialog=dialog;
  let contentHeight=null,manualHeight=null,opened=false,openingTimer=0,retryTimer=0,attempts=0;
  const stopOpening=()=>{clearTimeout(openingTimer);clearTimeout(retryTimer);};
  function reveal(){
   if(opened||dialog!==openingDialog||closingDialog===openingDialog)return;
   opened=true;clearTimeout(openingTimer);
   sheet.style.visibility='visible';
   if(motionAllowed())
    sheet.animate?.([{transform:'translateY(100%)',opacity:0},{transform:'translateY(0)',opacity:1}],{duration:180,easing:'ease-out'});
   dashboard?.focus({preventScroll:true});
  }
  const naturalHeight=()=>contentHeight===null?full():Math.min(full(),contentHeight+30);
  function setHeight(h){sheet.style.height=Math.round(Math.max(minimum(),Math.min(full(),h)))+'px';}
  resizeDashboard=()=>setHeight(manualHeight??naturalHeight());
  receiveHeight=h=>{
   if(!Number.isFinite(h)||h<=0)return;
   clearTimeout(retryTimer);cancelOpening=null;
   contentHeight=h;
   if(manualHeight===null)resizeDashboard();
   reveal();
  };
  let resizeDrag=null,skipHandleClick=false;
  handle.addEventListener('pointerdown',e=>{
   if(!e.isTrusted||(e.pointerType==='mouse'&&e.button!==0))return;
   resizeDrag={id:e.pointerId,y:e.clientY,height:sheet.getBoundingClientRect().height,started:Date.now(),moved:false};skipHandleClick=false;
   try{handle.setPointerCapture(e.pointerId);}catch{}
  });
  handle.addEventListener('pointermove',e=>{
   if(!resizeDrag||e.pointerId!==resizeDrag.id)return;
   const dy=resizeDrag.y-e.clientY;if(Math.abs(dy)>4)resizeDrag.moved=true;
   if(resizeDrag.moved){e.preventDefault();manualHeight=Math.max(minimum(),Math.min(full(),resizeDrag.height+dy));resizeDashboard();}
  });
  const endResize=e=>{
   if(!resizeDrag||e.pointerId!==resizeDrag.id)return;
   const drag=resizeDrag;skipHandleClick=drag.moved;resizeDrag=null;
   if(e.type!=='pointerup'||!e.isTrusted||!drag.moved||e.pointerType==='mouse')return;
   const down=e.clientY-drag.y,elapsed=Date.now()-drag.started;
   // A deliberate quick downward swipe or a pull well below the minimum closes.
   if((down>=96&&elapsed<=300)||down>=Math.max(96,drag.height-minimum()+64))closeDashboard(true);
  };
  for(const event of ['pointerup','pointercancel','lostpointercapture'])handle.addEventListener(event,endResize);
  handle.addEventListener('click',e=>{
   if(!e.isTrusted)return;if(skipHandleClick){skipHandleClick=false;return;}
   if(manualHeight!==null)manualHeight=null;else manualHeight=Math.max(minimum(),sheet.getBoundingClientRect().height*.78);resizeDashboard();
  });
  const frameURL=chrome.runtime.getURL('dashboard.html')+'?theme='+appearance().theme+'&reduced='+reduced()+'#'+view;
  const loading=document.createElement('p');loading.setAttribute('role','status');loading.textContent='Opening Recall…';
  Object.assign(loading.style,{margin:'0',padding:'12px',textAlign:'center',color:'#a0aabe',font:'14px system-ui'});
  sheet.append(handle,loading);dialog.append(sheet);document.body.append(dialog);
  oldInert=main.inert;main.inert=true;
  function startFrame(){
   if(dialog!==openingDialog||closingDialog===openingDialog)return;
   attempts++;dashboard?.remove();
   const frame=document.createElement('iframe');dashboard=frame;
   frame.allow='web-share; clipboard-write';frame.title='NTPure dashboard';frame.src=frameURL;frame.referrerPolicy='no-referrer';
   Object.assign(frame.style,{width:'100%',height:'0',minHeight:'0',flex:'1 1 auto',border:'0',display:'block',colorScheme:'dark',background:'#101114'});
   frame.addEventListener('load',()=>{if(dashboard===frame&&dialog===openingDialog)frame.contentWindow?.postMessage({type:'ntpure-menu-theme',...appearance()},extensionOrigin);});
   sheet.append(frame);
   // A loaded document is not necessarily authorised or initialised. Require
   // the authenticated height message, retry once, then release the overlay.
   retryTimer=setTimeout(()=>{
    if(dialog!==openingDialog||closingDialog===openingDialog||contentHeight!==null)return;
    if(attempts===1)startFrame();
    else{closeDashboard();showShortcutError('Recall could not open. Tap N to try again.');}
   },3500);
  }
  const measure=receiveHeight;
  receiveHeight=h=>{
   if(!Number.isFinite(h)||h<=0)return;
   const first=contentHeight===null;loading.remove();measure(h);if(first)dashboard?.focus({preventScroll:true});
  };
  // Keep the opening state dismissible while an unresponsive frame is retried.
  openingTimer=setTimeout(reveal,700);cancelOpening=stopOpening;
  dialog.addEventListener('click',e=>{if(e.target===dialog)closeDashboard();});
  startFrame();
 }
 // The user explicitly selected Save as shortcut. Use the existing editor,
 // never overwrite a tile or expose other Recall entries to the host page.
 function saveRecallShortcut(message){
  let url;try{url=new URL(message.url);if(!['https:','http:'].includes(url.protocol)||url.username||url.password||!url.hostname.includes('.'))throw Error();}catch{return {error:'Invalid shortcut address.'};}
  const modal=document.getElementById('modal');
  if(!modal||!modal.hidden||document.getElementById('folder-overlay')?.hidden===false||document.getElementById('wall-adjust')?.hidden===false||settingsSheet?.getAttribute('aria-hidden')==='false')return {error:'Finish editing the current shortcut first.'};
  // RC22 hosted code knows configured capacity, including pages with no dots.
  // Event carries no browsing data, and remains compatible with the older site.
  document.dispatchEvent(new Event('ntpure-open-empty-shortcut',{cancelable:true}));
  if(modal.hidden){
   const grid=document.getElementById('shortcuts'),dots=[...document.querySelectorAll('#page-dots button')];
   let empty=grid?.querySelector('.slot.empty');
   const oldPage=dots.find(b=>b.getAttribute('aria-current')==='true');
   if(!empty)for(const dot of dots){dot.click();empty=grid?.querySelector('.slot.empty');if(empty)break;}
   if(!empty){oldPage?.click();return {error:'No empty shortcut slots. Add a page or free a slot first.'};}
   empty.click();
  }
  const title=document.getElementById('site-name'),address=document.getElementById('site-url');
  if(modal.hidden||!title||!address)return {error:'Could not open the shortcut editor.'};
  title.value=String(message.title||url.hostname).slice(0,Number(title.maxLength)>0?title.maxLength:80);
  address.value=url.href;address.dispatchEvent(new Event('input',{bubbles:true}));
  return {ok:true};
 }
 function showShortcutError(message){
  const notice=document.createElement('div');notice.setAttribute('role','status');notice.textContent=message;
  Object.assign(notice.style,{position:'fixed',bottom:'60px',left:'50%',transform:'translateX(-50%)',maxWidth:'90%',padding:'12px 16px',background:'#101827',color:'#fff',border:'1px solid #5378a8',borderRadius:'10px',zIndex:'10030',font:'14px system-ui'});
  document.body.append(notice);setTimeout(()=>notice.remove(),5000);
 }
 chrome.runtime.onMessage.addListener((m,sender,reply)=>{
  if(sender.id!==chrome.runtime.id||sender.tab)return;
  if(m?.type==='ntpure-open-panel-v2'){
   if(sender.url!==chrome.runtime.getURL('action.html')||
      !['general','shortcuts','recall'].includes(m.view)||
      !NTPureDestination.isHome(location.href)||document.hidden||main.inert||dialog||menu||
      document.body.classList.contains('shortcut-edit-mode')||
      settingsSheet?.getAttribute('aria-hidden')!=='true'||trigger.getAttribute('aria-busy')==='true'||
      (m.view==='recall'&&!recall)){
    reply({opened:false});return;
   }
   openToolbarView(m.view);
   reply({opened:!!dialog||settingsSheet.getAttribute('aria-hidden')==='false'||trigger.getAttribute('aria-busy')==='true'});
   return;
  }
  if(m?.type==='ntpure-refresh-menu'){refresh();reply({ok:true});return;}
  if(m?.type!=='ntpure-save-recall-shortcut')return;
  const result=saveRecallShortcut(m);if(!result.ok)showShortcutError(result.error);reply(result);
 });
 function onMessage(e){
  if(recallFrame&&e.source===recallFrame.contentWindow&&e.origin===extensionOrigin){
   const m=e.data;
   if(m?.type==='ntpure-theme-ready'){recallFrame.contentWindow?.postMessage({type:'ntpure-menu-theme',...appearance()},extensionOrigin);}
   else if(m?.type==='sense-content-height'&&Number.isFinite(m.height)&&m.height>0){
    clearTimeout(loadTimer);recallFrame.style.height=Math.max(190,Math.ceil(m.height)+2)+'px';
    // Dashboard reports height only after its authorised initial draw.
    recallFrame.style.visibility='visible';
   }else if(m?.type==='ntpure-recall-back')tabDoc.getElementById('tab-shortcuts').click();
   else if(m?.type==='sense-close-dashboard')settingsClose.click();
   else if(m?.type==='ntpure-save-recall-shortcut'){
    settingsClose.click();const r=saveRecallShortcut(m);if(!r.ok)showShortcutError(r.error);
   }
   return;
  }
  if(!dashboard||closingDialog===dialog||e.source!==dashboard.contentWindow||e.origin!==extensionOrigin)return;
  if(e.data?.type==='sense-close-dashboard')closeDashboard();
  else if(e.data?.type==='ntpure-swipe-close-dashboard')closeDashboard(true);
  else if(e.data?.type==='ntpure-open-settings'){closeDashboard();trigger.click();}
  else if(e.data?.type==='ntpure-save-recall-shortcut'){closeDashboard();const r=saveRecallShortcut(e.data);if(!r.ok)showShortcutError(r.error);}
  else if(e.data?.type==='sense-content-height')receiveHeight?.(e.data.height);
 }
 function sizeRecallTab(){
  if(recallFrame)recallFrame.style.maxHeight=Math.max(140,window.innerHeight-192)+'px';
 }
 function onViewportResize(){resizeDashboard?.();sizeRecallTab();}
 function onKey(e){
  if(e.key==='Escape'&&menu){e.preventDefault();closeMenu();return;}
  if(e.key==='Escape'&&dialog){e.preventDefault();closeDashboard();return;}
  if(e.key==='Tab'&&menu&&menuItems.length){
   const index=menuItems.indexOf(document.activeElement);
   if(index<0||(e.shiftKey?index===0:index===menuItems.length-1)){
    e.preventDefault();menuItems[e.shiftKey?menuItems.length-1:0].focus({preventScroll:true});
   }
  }
 }
 // Re-read local data after successful edits. Never accept URLs from a page event.
 const shortcutKey='amoled-ntp-shortcuts-v2';
 let synced=false;
 function syncShortcuts(){
  if(!recall||document.hidden||synced)return;
  try{
   const saved=JSON.parse(localStorage.getItem(shortcutKey)??'[]');
   if(!Array.isArray(saved)||saved.length>90||(saved.length&&saved.length<8))return;
   const urls=new Set();
   function add(item){
    if(typeof item?.name==='string'&&typeof item.url==='string'&&item.url.length<=4096)urls.add(item.url);
   }
   for(const item of saved){
    if(item?.type==='folder'&&Array.isArray(item.items)){
     for(const entry of item.items.slice(0,24))add(entry);
    }else add(item);
   }
   synced=true;
   chrome.runtime.sendMessage({type:'ntpure-shortcut-index',urls:[...urls]}).then(r=>{if(!r?.ok)synced=false;}).catch(()=>{synced=false;});
  }catch{synced=false;}
 }
 function shortcutsChanged(){synced=false;syncShortcuts();}
 document.addEventListener('ntpure-shortcuts-saved',shortcutsChanged);
 window.addEventListener('storage',e=>{if(e.key===shortcutKey||e.key===null)shortcutsChanged();});
 function apply(s){
  const r=s.resumeEnabled===true;
  const d=s.quickAccessMode==='recall';
  if(r!==recall||d!==direct)closeMenu();
  recall=r;direct=d;syncRecallTab();if(r)syncShortcuts();else synced=false;
  if(!recall&&dialog)closeDashboard();
  trigger.setAttribute('aria-label',recall?(direct?'Open Recall':'Open NTPure menu'):'Open settings');
  if(recall)trigger.setAttribute('aria-haspopup','dialog');else trigger.removeAttribute('aria-haspopup');
 }
 // Mirror only menu appearance into extension storage for the toolbar popup.
 let lastMenuAppearance='';
 function syncToolbarAppearance(){
  const value={...appearance(),mode:document.documentElement.dataset.ntpureMenuMode}, key=JSON.stringify(value);
  if(key===lastMenuAppearance)return;
  lastMenuAppearance=key;
  chrome.runtime.sendMessage({type:'ntpure-toolbar-theme',...value}).then(r=>{if(!r?.ok)throw Error();}).catch(()=>{if(lastMenuAppearance===key)lastMenuAppearance='';});
 }
 syncToolbarAppearance();
 let revision=0;
 function refresh(){const id=++revision;return chrome.runtime.sendMessage({type:'ntpure-menu-state'}).then(s=>{if(s?.ok&&id===revision)apply(s);}).catch(()=>{});}
 // An old embedded frame must not survive navigation or freeze a restored home.
 function resetOverlays(){releaseRecall();closeMenu(false);closeDashboard(false,false);}
 window.addEventListener('pagehide',resetOverlays);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)resetOverlays();else refresh();});
 window.addEventListener('pageshow',e=>{if(e.persisted){synced=false;resetOverlays();refresh();}});
 window.addEventListener('resize',onViewportResize);
 if(typeof MutationObserver==='function')new MutationObserver(()=>{
  syncToolbarAppearance();
  for(const frame of [dashboard,recallFrame])frame?.contentWindow?.postMessage({type:'ntpure-menu-theme',...appearance()},extensionOrigin);
  if(reduced()&&dialog){for(const animation of dialog.firstElementChild?.getAnimations?.()||[])try{animation.finish();}catch{}}
 }).observe(document.documentElement,{attributes:true,attributeFilter:['data-ntpure-menu-theme','data-ntpure-menu-mode','data-ntpure-reduce-effects']});
 window.addEventListener('message',onMessage);
 window.addEventListener('keydown',onKey);
 // Alternate presence signal for browsers that do not run content scripts in subframes.
 const settingsFrame=document.getElementById('settings-frame');
 let tabDoc=null,tabObserver=null,recallFrame=null,loadTimer=0;
 function releaseRecall(){
  clearTimeout(loadTimer);recallFrame?.remove();recallFrame=null;
 }
 function syncRecallTab(){
  if(!tabDoc)return;
  const tab=tabDoc.getElementById('tab-recall'),slot=tabDoc.getElementById('recall-frame-slot');
  if(!tab||!slot)return;
  if(!recall&&tab.getAttribute('aria-selected')==='true')tabDoc.getElementById('tab-general').click();
  if(tab.hidden===recall)tab.hidden=!recall;
  if(document.hidden||!recall||tab.getAttribute('aria-selected')!=='true'||settingsSheet.getAttribute('aria-hidden')!=='false'){
   releaseRecall();slot.replaceChildren();return;
  }
  if(recallFrame)return;
  const frame=tabDoc.createElement('iframe');recallFrame=frame;frame.allow='web-share; clipboard-write';
  sizeRecallTab();frame.title='Recall';frame.referrerPolicy='no-referrer';frame.style.height='230px';
  // Keep the themed backing visible, not the iframe's initial empty document.
  frame.style.visibility='hidden';frame.style.colorScheme=appearance().theme;
  frame.src=chrome.runtime.getURL('dashboard.html')+'?theme='+appearance().theme+'&reduced='+reduced()+'#recall';
  slot.replaceChildren(frame);
  loadTimer=setTimeout(()=>{
   if(recallFrame!==frame)return;
   releaseRecall();
   slot.textContent='Recall could not load. Switch tabs and try again.';
  },10000);
 }
 function unbindRecallTab(){tabObserver?.disconnect();tabObserver=null;releaseRecall();tabDoc=null;}
 function bindRecallTab(doc){
  if(tabDoc===doc||doc.documentElement.dataset.ntpureRecallTabs!=='1')return;
  const tab=doc.getElementById('tab-recall');if(!tab)return;
  unbindRecallTab();tabDoc=doc;
  tabObserver=new MutationObserver(syncRecallTab);
  tabObserver.observe(tab,{attributes:true,attributeFilter:['aria-selected']});
  tabObserver.observe(settingsSheet,{attributes:true,attributeFilter:['aria-hidden']});
  syncRecallTab();
 }
 if(settingsFrame){
  const reveal=()=>{
   try{
    const url=new URL(settingsFrame.contentWindow.location.href);
    if(url.origin===location.origin&&NTPureDestination.isSettings(url.href)){
     const doc=settingsFrame.contentDocument;
     if(tabDoc&&tabDoc!==doc)unbindRecallTab();
     NTPureSettingsBrand.mountFeatures(doc);bindRecallTab(doc);
    }else if(tabDoc)unbindRecallTab();
   }catch{if(tabDoc)unbindRecallTab();}
  };
  settingsFrame.addEventListener('load',reveal);reveal();
 }
 // The toolbar uses an exact, one-shot fragment on a fresh home document.
 // It avoids tabs.sendMessage to stale content scripts after extension updates.
 function openToolbarView(requested){
  const view=requested||({'#ntpure-open-general':'general','#ntpure-open-shortcuts':'shortcuts','#ntpure-open-recall':'recall'})[location.hash];
  if(!view)return;
  if(!requested)try{history.replaceState(history.state,'',location.pathname+location.search);}catch{}
  if(view==='recall'&&recall&&settingsFrame?.dataset.recallTabs!=='1'){openDashboard('recall',true);return;}
  // A toolbar launch is a synthetic click, not a local pointer activation.
  // Move initial focus to the dialog after the hosted layer opens. Keep the
  // close button's original styling and native keyboard focus indication.
  if(settingsSheet&&settingsClose){
   // Cover the home grid immediately during the first toolbar load.
   // The hosted sheet clears aria-busy on ready, cancellation and failure.
   settingsSheet.setAttribute('data-ntpure-toolbar-request','');
   let opened=false;
   const hadTabindex=settingsSheet.hasAttribute('tabindex');
   const observer=new MutationObserver(()=>{
    if(!opened&&trigger.getAttribute('aria-busy')!=='true'&&settingsSheet.getAttribute('aria-hidden')==='true'){cleanup();return;}
    if(settingsSheet.getAttribute('aria-hidden')==='false'){
     settingsSheet.removeAttribute('data-ntpure-toolbar-request');
     if(opened)return;
     opened=true;
     settingsSheet.setAttribute('data-ntpure-toolbar-dialog','');
     if(!hadTabindex)settingsSheet.tabIndex=-1;
     if(document.activeElement===settingsClose)settingsSheet.focus({preventScroll:true});
    }else if(opened){cleanup();focusHome();}
   });
   // Pointer activation must not move focus back to X just before dismissal.
   // Cancelling pointerdown's default focus does not cancel the click.
   function pointerClose(e){if(opened&&e.isPrimary&&e.button===0)e.preventDefault();}
   function cleanup(){
    observer.disconnect();clearTimeout(timeout);
    settingsClose.removeEventListener('pointerdown',pointerClose);
    window.removeEventListener('pagehide',cleanup);
    settingsSheet.removeAttribute('data-ntpure-toolbar-request');
    settingsSheet.removeAttribute('data-ntpure-toolbar-dialog');
    if(!hadTabindex)settingsSheet.removeAttribute('tabindex');
   }
   const timeout=setTimeout(()=>{if(!opened)cleanup();},27000);
   observer.observe(trigger,{attributes:true,attributeFilter:['aria-busy']});
   observer.observe(settingsSheet,{attributes:true,attributeFilter:['aria-hidden']});
   settingsClose.addEventListener('pointerdown',pointerClose);
   window.addEventListener('pagehide',cleanup,{once:true});
  }
  let selectAfterOpen=null;
  if((view==='shortcuts'||(view==='recall'&&recall))&&settingsFrame){
   let timer=0;
   function stop(){clearTimeout(timer);settingsFrame.removeEventListener('load',select);window.removeEventListener('message',ready);window.removeEventListener('pagehide',stop);}
   function select(){
    try{
     const url=new URL(settingsFrame.contentWindow.location.href),doc=settingsFrame.contentDocument;
     if(url.origin!==location.origin||!NTPureDestination.isSettings(url.href)||!doc)return;
     if(view==='recall'){
      if(doc.documentElement.dataset.ntpureTabsBound!=='true')return;
      if(doc.documentElement.dataset.ntpureRecallTabs!=='1'){
       stop();settingsClose.click();openDashboard('recall',true);return;
      }
      bindRecallTab(doc);
     }
     const tab=doc.getElementById('tab-'+view);
     if(!tab||tab.hidden||doc.documentElement.dataset.ntpureTabsBound!=='true')return;
     if(tab.getAttribute('aria-selected')!=='true')tab.click();
     if(tab.getAttribute('aria-selected')==='true')stop();
    }catch{}
   }
   function ready(e){if(e.source===settingsFrame.contentWindow&&e.origin===location.origin&&e.data?.type==='ntpure-settings-ready-v1')select();}
   settingsFrame.addEventListener('load',select);
   window.addEventListener('message',ready);
   window.addEventListener('pagehide',stop,{once:true});
   timer=setTimeout(stop,26000);selectAfterOpen=select;
  }
  // Synthetic click deliberately bypasses Quick Access mode, opening the real
  // hosted Settings sheet; Shortcuts selects the already bound tab above.
  if(settingsSheet?.getAttribute('aria-hidden')!=='false'&&trigger.getAttribute('aria-busy')!=='true')trigger.click();
  selectAfterOpen?.();
 }
 // Begin loading the lazy settings frame without waiting for Recall state.
 const stateReady=refresh();
 if(location.hash==='#ntpure-open-recall')stateReady.then(()=>openToolbarView());
 else openToolbarView();
})();
