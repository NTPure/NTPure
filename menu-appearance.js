/* Local menu preference only — never changes the wallpaper or shortcut appearance. */
(()=>{
 'use strict';
 const root=document.documentElement,key='ntpure-menu-theme',effectsKey='ntpure-reduce-effects';
 if(root.dataset.ntpureMenuReady)return;
 root.dataset.ntpureMenuReady='true';
 function read(){try{return localStorage.getItem(key)==='light'?'light':'dark';}catch{return 'dark';}}
 function apply(){
  const theme=read();root.dataset.ntpureMenuTheme=theme;
  let reduced=false;try{reduced=localStorage.getItem(effectsKey)==='true';}catch{}
  root.dataset.ntpureReduceEffects=String(reduced);
  const toggle=document.getElementById('reduce-visual-effects');if(toggle)toggle.checked=reduced;
  for(const b of document.querySelectorAll('[data-menu-theme-choice]'))b.setAttribute('aria-pressed',String(b.dataset.menuThemeChoice===theme));
  // Only send the display preference to the known Recall settings frame.
  const frame=document.querySelector('#ntpure-optional-features iframe');
  if(frame?.contentWindow)frame.contentWindow.postMessage({type:'ntpure-menu-theme',theme,reduced},'chrome-extension://alneclhfofpbbhjjkahmemkojoichibj');
 }
 function mount(){
  const controls=document.getElementById('control-colours');
  if(controls){
   root.dataset.ntpureSettings='true';
   if(!document.getElementById('menu-theme-choice')){
    const row=document.createElement('div');row.id='menu-theme-choice';row.className='menu-theme-choice';
    row.innerHTML='<div id="menu-theme-label" class="wallpaper-dim-label">Menu appearance</div><div class="grid-choice" role="group" aria-labelledby="menu-theme-label"><button type="button" class="grid-choice-button" data-menu-theme-choice="dark">Dark</button><button type="button" class="grid-choice-button" data-menu-theme-choice="light">Light</button></div>';
    controls.append(row);
    row.addEventListener('click',event=>{
     const b=event.target.closest('[data-menu-theme-choice]');if(!b)return;
     try{if(localStorage.getItem(key)!==b.dataset.menuThemeChoice)localStorage.setItem(key,b.dataset.menuThemeChoice);apply();}catch{apply();document.getElementById('status')?.replaceChildren('Unable to save menu appearance.');}
    });
   }
   if(!document.getElementById('reduce-visual-effects')){
    const row=document.createElement('div');row.className='setting-row reduce-effects-row';
    row.innerHTML='<div><strong>Reduce visual effects</strong><small>Solid backdrops, flat controls and reduced motion</small></div><label class="switch"><input id="reduce-visual-effects" type="checkbox" aria-label="Reduce visual effects"><span></span></label>';
    controls.append(row);
    row.querySelector('input').addEventListener('change',event=>{try{const value=String(event.target.checked);if(localStorage.getItem(effectsKey)!==value)localStorage.setItem(effectsKey,value);}catch{document.getElementById('status')?.replaceChildren('Unable to save visual effects preference.');}apply();});
   }
  }
  apply();
  root.dataset.ntpureMenuBound="true";
 }
 apply();
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
 window.addEventListener('storage',e=>{if(e.key===key||e.key===effectsKey||e.key===null)apply();});
 window.addEventListener('ntpure-menu-theme-restored',apply);
})();
