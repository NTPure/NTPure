'use strict';
document.addEventListener('DOMContentLoaded', () => {
  if (!document.body.classList.contains('panel-mode')) return;
  const report = () => {
    const height = Math.ceil(document.body.offsetHeight + 6);
    window.parent.postMessage({type:'ntpam-settings-height',height}, location.origin);
  };
  if ('ResizeObserver' in window) new ResizeObserver(report).observe(document.body);
  window.addEventListener('load', report);
  document.getElementById('grid-layout-details')?.addEventListener('toggle', report);
  report();
});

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
      details.open = false;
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
  const all=[...nav.querySelectorAll('[role=tab]')],dots=[...document.querySelectorAll('.page-dots i')];
  const available=()=>all.filter(tab=>!tab.hidden);
  let active=all[0],start=null;
  function show(tab,animate=true) {
    const tabs=available();if(!tabs.includes(tab))tab=tabs[0];if(!tab)return;
    const previous=all.indexOf(active),index=tabs.indexOf(tab);active=tab;
    all.forEach((t,i)=>{
      const selected=t===tab;t.setAttribute('aria-selected',String(selected));t.tabIndex=selected?0:-1;
      const panel=document.getElementById(t.getAttribute('aria-controls'));panel.hidden=!selected;
      if(dots[i]){dots[i].hidden=t.hidden;dots[i].classList.toggle('active',selected);}
    });
    nav.style.setProperty('--tab-count',String(tabs.length));nav.style.setProperty('--tab-index',String(index));
    const panel=document.getElementById(tab.getAttribute('aria-controls'));
    if(animate&&document.documentElement.dataset.ntpureReduceEffects!=='true'&&!matchMedia('(prefers-reduced-motion: reduce)').matches)panel.animate?.([{opacity:.35,transform:`translateX(${all.indexOf(tab)>previous?22:-22}px)`},{opacity:1,transform:'translateX(0)'}],{duration:180,easing:'ease-out'});
    if(animate)window.scrollTo(0,0);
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
  area.addEventListener('touchstart',e=>{start=null;if(e.touches.length!==1||e.target.closest('input,select,button,label,summary,iframe'))return;start={x:e.touches[0].clientX,y:e.touches[0].clientY};},{passive:true});
  area.addEventListener('touchcancel',()=>start=null,{passive:true});
  area.addEventListener('touchend',e=>{if(!start)return;const dx=e.changedTouches[0].clientX-start.x,dy=e.changedTouches[0].clientY-start.y;start=null;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5){const tabs=available(),i=tabs.indexOf(active);show(tabs[Math.max(0,Math.min(tabs.length-1,i+(dx<0?1:-1)))]);}}, {passive:true});
  show(active,false);
  document.documentElement.dataset.ntpureTabsBound="true";
});

// Discover the extension through an authorised, inert extension-origin probe.
// No public-page storage access and no browsing statistics are exchanged.
document.addEventListener('DOMContentLoaded',()=>{
 const tab=document.getElementById('tab-sense'),panel=document.getElementById('page-sense'),slot=document.getElementById('sense-frame-slot');
 if(!tab||!panel||!slot||window===window.top)return;
 const origin='chrome-extension://alneclhfofpbbhjjkahmemkojoichibj';
 let dashboard=null,probe=null,status=null;
 function mount(){
  if(panel.hidden||tab.hidden||dashboard)return;
  dashboard=document.createElement('iframe');
  dashboard.title='NTPure Recall settings';dashboard.src=origin+'/dashboard.html#tab';
  dashboard.referrerPolicy='no-referrer';dashboard.style.height='340px';
  status=document.createElement('p');status.textContent='Opening Recall…';status.setAttribute('role','status');slot.append(status,dashboard);
  setTimeout(()=>{if(status)status.textContent='Recall could not connect. Check the NTPure extension is enabled and reload the New Tab page.';},8000);
 }
 function reveal(){tab.hidden=false;mount();}
 window.addEventListener('message',event=>{
  if(event.origin!==origin)return;
  if(probe&&event.source===probe.contentWindow&&event.data?.type==='sense-present-v1'){
   reveal();probe.remove();probe=null;return;
  }
  if(!dashboard||event.source!==dashboard.contentWindow)return;
  if(event.data?.type==='sense-content-height'&&Number.isFinite(event.data.height)&&event.data.height>0){dashboard.style.height=Math.min(25000,Math.max(120,Math.ceil(event.data.height)))+'px';if(status){status.remove();status=null;}}
  else if(event.data?.type==='sense-close-dashboard')document.getElementById('tab-general')?.click();
 });
 if(typeof MutationObserver==='function')new MutationObserver(mount).observe(panel,{attributes:true,attributeFilter:['hidden']});
 tab.addEventListener('click',()=>queueMicrotask(mount));
 // Existing extension/content-script detection is a fallback. This probe does
 // not rely on a script running inside the settings iframe.
 if(tab.hidden){
  probe=document.createElement('iframe');probe.title='NTPure extension detection';probe.hidden=true;
  probe.style.display='none';probe.referrerPolicy='no-referrer';probe.src=origin+'/sense-presence.html';
  document.body.append(probe);
  setTimeout(()=>{if(probe){probe.remove();probe=null;}},8000);
 }
 mount();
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
