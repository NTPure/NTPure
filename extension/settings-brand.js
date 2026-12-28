/* Rebrand the existing NTPure settings control without changing its behaviour. */
globalThis.NTPureSettingsBrand=Object.freeze({
 applyIcon(doc){
  const svg=doc.getElementById('open-settings')?.querySelector?.('svg');
  if(!svg)return;
  svg.setAttribute('viewBox','0 0 100 100');
  svg.setAttribute('fill','none');
  svg.setAttribute('stroke-width','15');
  svg.setAttribute('stroke-linecap','butt');
  svg.setAttribute('stroke-linejoin','miter');
  svg.setAttribute('stroke-miterlimit','3');
  const path=doc.createElementNS('http://www.w3.org/2000/svg','path');
  path.setAttribute('d','M23 80V20L77 80V20');
  path.setAttribute('stroke','currentColor');
  svg.replaceChildren(path);
 },
 // Android touch fallback: claim only header gestures, not the scrollable content.
 bindSwipe(target,dismiss,allowTap=false){
  let touch=null;
  const find=e=>Array.from(e.changedTouches||[]).find(t=>t.identifier===touch?.id);
  target.addEventListener('touchstart',e=>{
   if(!e.isTrusted||e.touches.length!==1){touch=null;return;}
   const t=e.touches[0];touch={id:t.identifier,x:t.clientX,y:t.clientY};
   if(!allowTap&&e.cancelable)e.preventDefault();
  },{passive:false});
  target.addEventListener('touchmove',e=>{
   if(!touch||e.touches.length!==1){touch=null;return;}
   const t=find(e);if(!t)return;
   const dy=t.clientY-touch.y,dx=Math.abs(t.clientX-touch.x);
   if((!allowTap||(dy>2&&dy>dx))&&e.cancelable)e.preventDefault();
  },{passive:false});
  target.addEventListener('touchend',e=>{
   if(!touch)return;
   const t=find(e);if(!t)return;
   const dy=t.clientY-touch.y,dx=Math.abs(t.clientX-touch.x);touch=null;
   if(e.isTrusted&&dy>=64&&dy>dx*1.35){if(e.cancelable)e.preventDefault();dismiss();}
  },{passive:false});
  target.addEventListener('touchcancel',()=>{touch=null;},{passive:true});
 },
 mountSwipe(doc){
  if(doc.getElementById('ntpure-settings-swipe-style'))return;
  const nav=doc.querySelector('.settings-tabs');if(!nav)return;
  const css=doc.createElement('style');css.id='ntpure-settings-swipe-style';
  css.textContent='html,body{overscroll-behavior-y:contain}.settings-tabs{touch-action:none;overscroll-behavior-y:contain}';
  doc.head.append(css);
  this.bindSwipe(nav,()=>{
   try{
    const host=doc.defaultView.parent.document;
    if(host.getElementById('settings-sheet')?.getAttribute('aria-hidden')==='false')host.getElementById('close-settings')?.click();
   }catch{}
  },true);
 },
 // Both the top-level fallback and the settings content script may run.
 // Bind one controller per hosted document, not one per menu opening.
 mountFeatures(doc){
  const general=doc?.getElementById('page-general'),root=doc?.documentElement;
  if(!general||root.dataset.ntpureFeaturesBound==='1')return;
  root.dataset.ntpureFeaturesBound='1';
  this.mountSwipe(doc);this.applyLabels(doc);this.applyLayout(doc);
  const win=doc.defaultView,origin='chrome-extension://'+chrome.runtime.id;
  const actions=doc.querySelector('.backup .backup-actions'),backupDetails=doc.getElementById('backup-details');
  const generalTab=doc.getElementById('tab-general'),shortcutsTab=doc.getElementById('tab-shortcuts');
  const legacy=doc.getElementById('tab-sense');
  const sheet=win.parent.document.getElementById('settings-sheet');
  const hideLegacy=()=>{
   if(legacy&&!legacy.hidden)legacy.hidden=true;
   if(legacy?.getAttribute('aria-selected')==='true')generalTab?.click();
  };
  hideLegacy();
  let optional=null,backup=null,ready=false,active=false,epoch=0,loadTimer=0;
  let bookmarks=null,bookmarkTimer=0,bookmarkNeedsReveal=false;
  const bookmarkSection=doc.getElementById('bookmark-import-section'),bookmarkDetails=bookmarkSection?.querySelector('details'),bookmarkSlot=doc.getElementById('bookmark-frame-slot');
  if(bookmarkSection)bookmarkSection.hidden=false;
  function removeBookmarks(){clearTimeout(bookmarkTimer);bookmarks?.remove();bookmarks=null;}
  function syncBookmarks(){
   if(!bookmarkSlot||!bookmarkDetails)return;
   if(!isOpen()||!selected(shortcutsTab)||!bookmarkDetails.open){removeBookmarks();return;}
   if(bookmarks)return;
   const frame=doc.createElement('iframe');bookmarks=frame;frame.id='ntpure-bookmark-frame';frame.title='Import browser bookmarks';frame.referrerPolicy='no-referrer';
   Object.assign(frame.style,{display:'block',width:'100%',height:'48px',border:'0',background:'transparent',colorScheme:'inherit'});
   bookmarkNeedsReveal=true;frame.src=chrome.runtime.getURL('bookmarks.html');frame.onload=()=>send(frame,appearance());bookmarkSlot.replaceChildren(frame);
   bookmarkTimer=setTimeout(()=>{if(bookmarks===frame){removeBookmarks();bookmarkSlot.textContent='Bookmark import is unavailable. Close and reopen this section to retry.';}},10000);
  }
  bookmarkDetails?.addEventListener('toggle',syncBookmarks);
  const isOpen=()=>!sheet||sheet.getAttribute('aria-hidden')==='false';
  const selected=tab=>tab?.getAttribute('aria-selected')==='true';
  const appearance=()=>({type:'ntpure-menu-theme',theme:root.dataset.ntpureMenuTheme==='light'?'light':'dark',reduced:root.dataset.ntpureReduceEffects==='true'});
  const send=(frame,message)=>frame?.contentWindow?.postMessage(message,origin);
  const theme=()=>{const value=appearance();send(optional,value);send(backup,value);send(bookmarks,value);};
  let optionalSection=null,optionalDetails=null,optionalSlot=null,optionalTimer=0,optionalNeedsReveal=false;
  function removeOptional(){
   clearTimeout(optionalTimer);if(optional){optional.onload=null;optional.remove();}optional=null;
  }
  function syncOptional(){
   if(!optionalSection){
    optionalSection=doc.createElement('section');optionalSection.id='ntpure-optional-features';
    const template=doc.getElementById('recall-settings-template');
    if(template?.content){
     optionalSection.append(template.content.cloneNode(true));
     optionalDetails=optionalSection.querySelector('details');optionalSlot=optionalSection.querySelector('.grid-inner');
     optionalDetails.addEventListener('toggle',syncOptional);
    }else{
     const heading=doc.createElement('h2');heading.textContent='Recall settings';optionalSection.append(heading);optionalSlot=optionalSection;
    }
    const backupSection=doc.querySelector(".backup");general.insertBefore(optionalSection,backupSection?.parentNode===general?backupSection:null);
   }
   if(!isOpen()||!selected(generalTab)||(optionalDetails&&!optionalDetails.open)){removeOptional();return;}
   if(optional)return;
   const frame=doc.createElement('iframe');optional=frame;frame.title='Recall settings';frame.referrerPolicy='no-referrer';
   Object.assign(frame.style,{display:'block',width:'100%',height:'180px',border:'0',background:'transparent',colorScheme:'inherit'});
   const value=appearance();
   frame.src=chrome.runtime.getURL('dashboard.html')+'?theme='+value.theme+'&reduced='+value.reduced+'#tab';
   frame.onload=theme;optionalNeedsReveal=true;optionalSlot.replaceChildren(frame);
   optionalTimer=setTimeout(()=>{if(optional===frame){removeOptional();optionalSlot.textContent='Recall settings could not load. Close and reopen this section to retry.';}},10000);
  }
  function removeBackup(){
   clearTimeout(loadTimer);if(backup){backup.onload=null;backup.remove();}backup=null;ready=false;
   if(actions)actions.hidden=false;
  }
  function mountBackup(){
   if(backup||!actions||root.dataset.ntpureBackupBridge!=='1')return;
   backup=doc.createElement('iframe');ready=false;
   backup.id='ntpure-recall-backup';backup.title='Backup & restore';backup.referrerPolicy='no-referrer';backup.hidden=true;
   Object.assign(backup.style,{display:'block',width:'100%',height:'1px',border:'0',background:'transparent',colorScheme:'inherit'});
   backup.onload=theme;
   backup.src=chrome.runtime.getURL('backup.html');actions.before(backup);actions.hidden=true;
   // Preserve website-only backup if the optional extension frame fails to start.
   loadTimer=setTimeout(()=>{if(!ready)removeBackup();},10000);
  }
  function sync(){
   syncBookmarks();
   syncOptional();
   const next=isOpen()&&selected(generalTab)&&(!backupDetails||backupDetails.open);
   if(next===active)return;
   active=next;epoch++;
   if(active){
    mountBackup();
    send(backup,{type:'ntpure-backup-enter',epoch});
   }else if(backup){
    // Before ready, no user operation is possible. Once ready, ask the
    // extension frame to dispose drafts and finish any committed operations.
    if(!ready)removeBackup();
    else send(backup,{type:'ntpure-backup-leave',epoch});
   }
  }
  function onMessage(event){
   if(event.origin!==origin)return;
   const m=event.data;
   if(bookmarks&&event.source===bookmarks.contentWindow){
    if(m?.type==='ntpure-bookmarks-ready'){clearTimeout(bookmarkTimer);send(bookmarks,appearance());}
    else if(m?.type==='ntpure-bookmarks-height'&&Number.isFinite(m.height)&&m.height>0){bookmarks.style.height=Math.min(300,Math.max(44,Math.ceil(m.height)))+'px';if(bookmarkNeedsReveal){bookmarkNeedsReveal=false;bookmarks.closest('details[open]')?.dispatchEvent(new win.Event('ntpure-reveal-expanded',{bubbles:true}));}}
   }else if(optional&&event.source===optional.contentWindow){
    if(m?.type==='ntpure-theme-ready'){clearTimeout(optionalTimer);send(optional,appearance());}
    else if(m?.type==='ntpure-dismiss-settings')win.parent.postMessage({type:'ntpure-dismiss-settings'},doc.location.origin);
    else if(m?.type==='sense-content-height'&&Number.isFinite(m.height)&&m.height>0){
     optional.style.height=Math.min(4000,Math.max(100,Math.ceil(m.height)))+'px';
     if(m.reveal===true||optionalNeedsReveal){optionalNeedsReveal=false;optional.closest('details[open]')?.dispatchEvent(new win.Event('ntpure-reveal-expanded',{bubbles:true}));}
    }
   }else if(backup&&event.source===backup.contentWindow){
    if(m?.type==='ntpure-backup-ready'){
     clearTimeout(loadTimer);ready=true;backup.hidden=false;actions.hidden=true;send(backup,appearance());
     if(active)send(backup,{type:'ntpure-backup-enter',epoch});
     if(!active)send(backup,{type:'ntpure-backup-leave',epoch});
    }else if(m?.type==='ntpure-backup-height'&&Number.isFinite(m.height)&&m.height>0){
     backup.style.height=Math.min(2000,Math.max(48,Math.ceil(m.height)))+'px';
     if(active&&(m.reveal===true||Number.parseFloat(backup.dataset.lastHeight||'0')<m.height))backup.closest('#backup-details')?.dispatchEvent(new win.Event('ntpure-reveal-expanded',{bubbles:true}));
     backup.dataset.lastHeight=String(m.height);
    }
    else if(m?.type==='ntpure-backup-idle'&&!active&&m.epoch===epoch)removeBackup();
    else if(m?.type==='ntpure-dismiss-settings')win.parent.postMessage({type:'ntpure-dismiss-settings'},doc.location.origin);
   }
  }
  win.addEventListener('message',onMessage);
  backupDetails?.addEventListener('toggle',sync);
  const observer=new MutationObserver(sync);
  for(const tab of [generalTab,shortcutsTab])if(tab)observer.observe(tab,{attributes:true,attributeFilter:['aria-selected']});
  if(sheet)observer.observe(sheet,{attributes:true,attributeFilter:['aria-hidden']});
  const themeObserver=new MutationObserver(theme);
  themeObserver.observe(root,{attributes:true,attributeFilter:['data-ntpure-menu-theme','data-ntpure-reduce-effects']});
  const legacyObserver=legacy?new MutationObserver(hideLegacy):null;
  legacyObserver?.observe(legacy,{attributes:true,attributeFilter:['hidden','aria-selected']});
  win.addEventListener('pagehide',event=>{
   if(event.persisted)return;
   observer.disconnect();themeObserver.disconnect();legacyObserver?.disconnect();
   clearTimeout(loadTimer);removeBookmarks();removeOptional();removeBackup();win.removeEventListener('message',onMessage);
  });
  sync();
 },
 applyLayout(doc){
  // Move existing nodes, not copies: keep all hosted-page event handlers and values.
  if(doc.getElementById('ntpure-preview-layout'))return;
  const icon=doc.querySelector('.icon-choice-details[data-select="icon-style"]');
  const glass=doc.getElementById('glass-controls');
  const inner=icon?.querySelector('.grid-inner');
  const size=doc.getElementById('icon-size');
  const sizeLabel=size?.previousElementSibling;
  const hint=size?.nextElementSibling;
  const labels=doc.querySelector('.display-options .labels-row');
  const glassButton=inner?.querySelector('button[data-value="glass"]');
  if(!inner||!glassButton||!glass||!sizeLabel?.querySelector('label[for="icon-size"]')||!hint?.classList.contains('grid-layout-hint')||!labels||labels.parentNode!==size.parentNode)return;
  const glassCard=doc.createElement('div');glassCard.className='ntpure-glass-choice';
  glassButton.before(glassCard);glassCard.append(glassButton,glass);
  // The original chooser closes after a selection. Keep Glass open for its adjustments.
  icon.addEventListener('click',event=>{
   if(event.target.closest?.('button[data-value="glass"]'))icon.open=true;
  });
  const display=doc.createElement('div');display.className='ntpure-display-card';
  sizeLabel.before(display);display.append(sizeLabel,size,hint,labels);
  const css=doc.createElement('style');css.id='ntpure-preview-layout';
  css.textContent=`
#page-general>section.wallpaper-options,#page-general>section.clock-section,#page-general>section#control-colours,.ntpure-display-card{
 border:1px solid #34558c!important;border-radius:10px;background:#101827;padding:10px 12px!important;margin:0 0 9px;
}
#page-general>section.theme-presets,#page-general>section.backup,#page-general>section#ntpure-optional-features,#page-shortcuts>section.display-options,#page-shortcuts>section.shortcut-management{
 border:0!important;background:transparent;padding:0!important;margin:0 0 9px;
}
#page-general>section.theme-presets>.grid-layout-details,#page-shortcuts>.display-options>.grid-layout-details{margin:0 0 9px}
#page-shortcuts>section.display-options{margin-bottom:0}
/* Keep the complete grid disclosure on the same blue card surface. */
#page-shortcuts #grid-layout-details{
 border:1px solid #34558c;border-radius:10px;background:#101827;
}
#page-shortcuts #grid-layout-details>summary{
 border:0;border-radius:9px;background:transparent;
}
#page-shortcuts #grid-layout-details[open]>summary{
 border-bottom:1px solid #344c70;border-radius:9px 9px 0 0;
}
#page-shortcuts #grid-layout-details[open]>.grid-inner{
 border:0;border-radius:0 0 9px 9px;background:transparent;
}
#page-shortcuts #grid-layout-details .grid-choice-button:not([aria-pressed="true"]){
 background:#0d1420;
}
#page-shortcuts .ntpure-display-card>.wallpaper-dim-label{margin-top:0}
/* One typography hierarchy for all settings card titles. */
.settings-pages > [role="tabpanel"] h2,.settings-pages .setting-row strong,
.settings-pages .grid-heading b,#page-shortcuts label[for="icon-size"]{
 font-family:Arial,sans-serif;font-size:14px;font-weight:600;color:var(--ink,#f2f2f2)
}
#page-shortcuts .ntpure-display-card .labels-row{border-top:1px solid #344c70;padding-top:10px;margin-top:10px}
#page-shortcuts .ntpure-glass-choice{min-width:0}
#page-shortcuts .ntpure-glass-choice:has(#glass-controls:not([hidden])){border:1px solid #729aff;border-radius:8px;background:#1b2b49}
#page-shortcuts .ntpure-glass-choice:has(#glass-controls:not([hidden]))>button[data-value="glass"]{border:0;border-radius:7px 7px 0 0;background:transparent;font-weight:600}
#page-shortcuts #glass-controls{padding:0 11px 10px;margin:0;min-width:0}
#page-shortcuts #glass-controls .wallpaper-dim-label{margin:0 0 2px;color:#c4cddc}
#page-shortcuts #glass-controls .appearance-range{display:block;margin:5px 0 8px}
#page-shortcuts #glass-controls .colour-row{margin:0;flex-wrap:wrap;gap:6px;font-size:13px}
#page-shortcuts #glass-controls .glass-shine-fields{max-width:100%;margin-left:auto}
#page-shortcuts #glass-controls #glassShineHex{width:84px}
#page-shortcuts .shortcut-management button{margin:0;min-height:40px;font-family:Arial,sans-serif;font-size:14px;font-weight:600}
#page-general #ntpure-optional-features h2{margin:0 0 7px}
#page-general #control-colours .colour-row{flex-wrap:wrap;gap:6px}
#page-general .clock-options[hidden],#page-shortcuts #glass-controls[hidden]{display:none!important}
`;
  doc.head.append(css);
 },
 applyLabels(doc){
  // Compatibility with the published website until its 3.5 HTML is deployed.
  const themeSubtitle=doc.querySelector?.('.theme-presets > details > summary .grid-heading > small');
  if(themeSubtitle?.textContent.trim()==='Save grid and wallpaper styles')themeSubtitle.textContent='Save grids, icons & wallpaper styles';
  const themeHint=doc.querySelector?.('.theme-presets .theme-controls > .grid-layout-hint');
  if(['Themes change grid, icon, wallpaper and settings icon appearance. Clock, menus and accessibility preferences stay as they are.','Themes change grid, icon, wallpaper and settings icon appearance only.'].includes(themeHint?.textContent.trim()))themeHint.remove();
  if(!doc)return;
  const footer=doc.querySelector?.('footer');
  const siteVersion=doc.querySelector?.('meta[name="application-version"]')?.content;
  let extensionVersion='';
  try{const manifest=globalThis.chrome?.runtime?.getManifest?.();extensionVersion=manifest?.version_name||manifest?.version||'';}catch{}
  if(footer){
   const v=siteVersion||'';
   const label=v?'Version '+v:'';
   let version=footer.querySelector('span');
   if(!version){version=doc.createElement('span');footer.prepend(version);}
   version.textContent=extensionVersion&&extensionVersion!==v?[label,'Extension '+extensionVersion].filter(Boolean).join(' · '):label||version.textContent;
  }
  const colour=doc.querySelector?.('label[for="cogColor"]');
  const size=doc.querySelector?.('label[for="cogSize"]');
  if(colour)colour.textContent='Menu shortcut icon colour';
  if(size)size.textContent='Menu shortcut icon size';
  doc.getElementById('cogColorHex')?.setAttribute('aria-label','Menu shortcut icon HEX colour');
 }
});
