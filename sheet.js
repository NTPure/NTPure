"use strict";
(() => {
  const trigger = document.getElementById('open-settings');
  const panel = document.getElementById('settings-sheet');
  const backdrop = document.getElementById('sheet-backdrop');
  const closeButton = document.getElementById('close-settings');
  const frame = document.getElementById('settings-frame');
  const source = frame.dataset.src;
  const target = new URL(source, location.href);
  const LOAD_DEADLINE = 12000; // allow slow but healthy connections to finish
  let open = false, pending = false, started = false, ready = null, retried = false;
  let settleTask = 0, openTimer = 0;
  const visible = () => document.visibilityState !== 'hidden';

  function settingsDocument() {
    try {
      const url = new URL(frame.contentWindow.location.href);
      const doc = frame.contentDocument;
      if (url.origin === target.origin && url.pathname === target.pathname &&
          doc?.readyState !== 'loading' && doc?.body && doc.getElementById('tab-general')) return doc;
    } catch {}
    return null;
  }
  function initialised() {
    const doc = settingsDocument();
    return doc?.documentElement.dataset.ntpureSettingsReady === '1' ? doc : null;
  }
  function cancelSettle() { if (settleTask) cancelAnimationFrame(settleTask); settleTask=0; }
  function startFrame() {
    cancelSettle();
    started=true;ready=null;
    frame.src=source;
  }
  function setHeight(height) {
    if (!Number.isFinite(height) || height <= 0) return;
    panel.style.setProperty('--ntpam-sheet-height', Math.max(240, Math.ceil(height)+36)+'px');
  }
  function measure() {
    const doc=settingsDocument();
    if(doc?.body.offsetHeight>0)setHeight(doc.body.offsetHeight+6);
  }
  function cancelPending() {
    pending=false;
    if(openTimer)clearTimeout(openTimer);
    openTimer=0;
    trigger.removeAttribute('aria-busy');
  }
  function reveal() {
    if(open||!visible()||document.querySelector('main')?.inert||!initialised()){cancelPending();return;}
    cancelPending();measure();open=true;
    backdrop.hidden=false;panel.inert=false;panel.setAttribute('aria-hidden','false');
    trigger.setAttribute('aria-expanded','true');
    requestAnimationFrame(()=>{if(open)panel.classList.add('is-open');});
    window.NTPureLayers?.enter(panel,closeButton,closeSettings);
  }
  function closeSettings() {
    cancelPending();
    if(!open)return;
    open=false;panel.classList.remove('is-open');backdrop.hidden=true;panel.inert=true;
    panel.setAttribute('aria-hidden','true');trigger.setAttribute('aria-expanded','false');
    window.NTPureLayers?.leave(panel);
  }
  function markReady() {
    const doc=initialised();
    if(!doc||settleTask||(ready===doc&&!pending))return;
    settleTask=requestAnimationFrame(()=>{
      settleTask=requestAnimationFrame(()=>{
        settleTask=0;
        if(initialised()!==doc)return;
        ready=doc;measure();if(pending)reveal();
      });
    });
  }
  function failAttempt() {
    if(!pending)return;
    if(openTimer)clearTimeout(openTimer);
    openTimer=0;
    if(!retried){retried=true;startFrame();waitForFrame();return;}
    cancelPending();cancelSettle();started=false;ready=null;
    window.ntpNotice?.('Settings could not load. Tap Settings to retry.');
  }
  function waitForFrame() {
    if(openTimer)clearTimeout(openTimer);
    openTimer=setTimeout(()=>{
      openTimer=0;
      if(!pending)return;
      if(initialised()){ready=initialised();reveal();return;}
      failAttempt();
    },LOAD_DEADLINE);
  }
  function requestOpen() {
    if(open)return;
    if(pending){cancelPending();return;}
    const doc=initialised();
    if(ready&&doc===ready){reveal();return;}
    const lost=!!ready&&!doc;
    ready=null;pending=true;retried=false;
    trigger.setAttribute('aria-busy','true');
    if(!started||lost)startFrame();
    markReady();waitForFrame();
  }
  frame.addEventListener('load',()=>{
    const doc=initialised();
    if(open&&ready!==doc){
      // A navigated or discarded open document must not leave a blank dialog.
      closeSettings();started=!!doc;ready=null;
      if(visible())requestOpen();
      return;
    }
    if(ready&&ready!==doc){ready=null;if(!pending)started=false;}
    if(doc){markReady();return;}
    if(!pending){started=false;return;}
    // Ignore the iframe's initial about:blank event. A completed nonblank
    // document without the binding marker is an explicit failure, not slowness.
    try{if(frame.contentWindow.location.href==='about:blank')return;}catch{}
    failAttempt();
  });
  window.addEventListener('message',async event=>{
    if(event.origin!==location.origin||event.source!==frame.contentWindow||!settingsDocument())return;
    const {type}=event.data||{};
    if(type==='ntpure-settings-ready-v1'){markReady();return;}
    if(type==='ntpam-settings-height'&&Number.isFinite(event.data.height)){setHeight(event.data.height);return;}
    if(!initialised())return;
    if(type==='ntpure-adjust-wallpaper'||(type==='ntpure-preview-wallpaper'&&typeof event.data.image==='string')){
      const doc=initialised();
      let ok=false;
      try{ok=!!await window.startWallpaperAdjust?.(type==='ntpure-preview-wallpaper'?event.data.image:undefined);}catch{}
      if(initialised()!==doc)return;
      if(ok)closeSettings();
      else if(type==='ntpure-preview-wallpaper')event.source.postMessage({type:'ntpure-wallpaper-result',status:'error'},location.origin);
      else window.ntpNotice?.('Unable to adjust wallpaper.');
    }
    if(type==='ntpam-edit-shortcuts'||type==='ntpure-dismiss-settings')closeSettings();
    if(type==='ntpam-wallpaper-updated')window.applyNtpWallpaper?.();
  });
  trigger.addEventListener('click',requestOpen);
  closeButton.addEventListener('click',closeSettings);
  backdrop.addEventListener('click',closeSettings);
  document.addEventListener('pointerdown',event=>{if(pending&&!trigger.contains(event.target))cancelPending();},true);
  document.addEventListener('keydown',event=>{if(pending&&event.key==='Escape'){cancelPending();event.preventDefault();}},true);
  document.addEventListener('visibilitychange',()=>{if(visible()){if(started)markReady();}else cancelPending();});
  window.addEventListener('pagehide',()=>{cancelPending();cancelSettle();});
  window.addEventListener('pageshow',()=>{if(started)markReady();});
})();
