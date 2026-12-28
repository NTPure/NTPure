'use strict';
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.icon-choice-details[data-select]').forEach(details => {
    const select = document.getElementById(details.dataset.select);
    const buttons = [...details.querySelectorAll('[data-value]')];
    const sync = () => {
      details.querySelector('.selected-label').textContent = select.selectedOptions[0]?.textContent || '';
      buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.value === select.value)));
    };
    buttons.forEach(button => button.addEventListener('click', () => {
      select.value = button.dataset.value;
      select.dispatchEvent(new Event('change', {bubbles:true}));
      sync();
      details.open = button.dataset.value === 'glass' && details.contains(document.getElementById('glass-controls'));
    }));
    select.addEventListener('change', sync);
    details.addEventListener('toggle', sync);
    // Existing backup restore assigns select.value directly; keep the visible control in sync.
    const descriptor = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
    Object.defineProperty(select, 'value', {configurable:true, get(){return descriptor.get.call(this);}, set(value){descriptor.set.call(this,value);sync();}});
    sync();
  });
  document.documentElement.dataset.ntpureChoicesBound="true";
});

// General first, Shortcuts second, and Recall only when the extension is present.
document.addEventListener('DOMContentLoaded', () => {
  const nav=document.querySelector('.settings-tabs'), area=document.querySelector('.settings-pages');
  const all=[...nav.querySelectorAll('[role=tab]')];
  const available=()=>all.filter(tab=>!tab.hidden);
  let active=all[0],start=null;
  function show(tab,animate=true) {
    const tabs=available();if(!tabs.includes(tab))tab=tabs[0];if(!tab)return;
    const switched=tab!==active;
    if(switched){
      document.dispatchEvent(new Event('ntpure-settings-leave'));
      // Close settings disclosures while the panels are hidden. Never touch
      // Recall's own state or reset presentation on a same-tab observer update.
      for(const t of [active,tab]){
        if(t.id==='tab-recall')continue;
        const page=document.getElementById(t.getAttribute('aria-controls'));
        page.hidden=true;
        for(const details of page.querySelectorAll('details[open]'))details.open=false;
      }
    }
    const previous=all.indexOf(active),index=tabs.indexOf(tab);active=tab;
    all.forEach(t=>{
      const selected=t===tab;t.setAttribute('aria-selected',String(selected));t.tabIndex=selected?0:-1;
      const panel=document.getElementById(t.getAttribute('aria-controls'));panel.hidden=!selected;
    });
    nav.style.setProperty('--tab-count',String(tabs.length));nav.style.setProperty('--tab-index',String(index));
    const panel=document.getElementById(tab.getAttribute('aria-controls'));
    if(animate&&switched&&tab.id!=='tab-recall'&&document.documentElement.dataset.ntpureReduceEffects!=='true'&&!matchMedia('(prefers-reduced-motion: reduce)').matches)panel.animate?.([{opacity:.35,transform:`translateX(${all.indexOf(tab)>previous?22:-22}px)`},{opacity:1,transform:'translateX(0)'}],{duration:180,easing:'ease-out'});
    if(switched){area.scrollTo({top:0,behavior:'instant'});window.scrollTo({top:0,behavior:'instant'});}
    document.dispatchEvent(new Event('ntpure-settings-enter'));
  }
  all.forEach(tab=>{
    tab.addEventListener('click',()=>show(tab));
    tab.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
      e.preventDefault();const tabs=available(),i=tabs.indexOf(active);
      const n=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
      show(tabs[n]);tabs[n].focus();
    });
  });
  if(typeof MutationObserver==='function'){
    const observer=new MutationObserver(()=>show(active,false));
    all.forEach(tab=>observer.observe(tab,{attributes:true,attributeFilter:['hidden']}));
  }
  // Keep the browser's vertical scrolling and native editing gestures.
  function begin(e){
    start=null;
    if(e.touches.length!==1||e.target.closest('input,select,textarea,iframe,[contenteditable],label:has(input[type=range])'))return;
    start=e.touches[0];
  }
  function finish(e){
    const first=start;start=null;
    if(!first||e.touches.length)return;
    const end=e.changedTouches[0];if(end.identifier!==first.identifier)return;
    const dx=end.clientX-first.clientX,dy=end.clientY-first.clientY;
    if(Math.abs(dx)<45||Math.abs(dx)<Math.abs(dy)*1.5)return;
    if(e.cancelable)e.preventDefault();
    const tabs=available(),next=tabs[tabs.indexOf(active)+(dx<0?1:-1)];
    if(next)show(next);
  }
  for(const region of [nav,area]){
    region.addEventListener('touchstart',begin,{passive:true});
    region.addEventListener('touchcancel',()=>{start=null;},{passive:true});
    region.addEventListener('touchend',finish,{passive:false});
  }
  // Only actual clicks on collapsed native disclosures trigger auto-scroll.
  area.addEventListener('click',e=>{
    const summary=e.target.closest('summary'),details=summary?.parentElement;
    if(!e.isTrusted||!details||details.open||!details.matches('details'))return;
    requestAnimationFrame(()=>{if(details.open)NTPureReveal(details,summary,document.body.classList.contains('panel-mode')?area:null);});
  });
  area.addEventListener('ntpure-reveal-expanded',e=>{
    const panel=e.target;
    if(panel.matches('details[open],section.backup')&&!panel.closest('[hidden]'))NTPureReveal(panel,panel.firstElementChild,document.body.classList.contains('panel-mode')?area:null);
  });
  show(active,false);
  document.documentElement.dataset.ntpureTabsBound="true";
  document.documentElement.dataset.ntpureRecallTabs="1";
});

// Escape in the same-origin settings iframe dismisses its topmost disclosure,
 // or asks the verified host to close the sheet.
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||e.defaultPrevented||parent===window)return;
 const disclosure=e.target.closest?.('details[open]');
 if(disclosure){disclosure.open=false;disclosure.querySelector('summary')?.focus();}
 else parent.postMessage({type:'ntpure-dismiss-settings'},location.origin);
 e.preventDefault();
});

// Completion of HTML alone is not readiness. Every core binding must succeed.
document.addEventListener('DOMContentLoaded',()=>{
 const root=document.documentElement;
 const bound=['ntpurePreferencesBound','ntpureWallpaperBound','ntpureThemesBound','ntpureMenuBound','ntpureChoicesBound','ntpureTabsBound'];
 if(!bound.every(key=>root.dataset[key]==='true'))return;
 root.dataset.ntpureSettingsReady='1';
 if(parent!==window)parent.postMessage({type:'ntpure-settings-ready-v1'},location.origin);
});
