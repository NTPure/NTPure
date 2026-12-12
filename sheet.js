"use strict";
(() => {
  const trigger = document.getElementById('open-settings');
  const panel = document.getElementById('settings-sheet');
  const backdrop = document.getElementById('sheet-backdrop');
  const closeButton = document.getElementById('close-settings');
  const frame = document.getElementById('settings-frame');
  let open = false;
  function setOpen(value) {
    if (open === value) return;
    open = value;
    if (value) {
      if (frame.dataset.src) {
        frame.src = frame.dataset.src;
        delete frame.dataset.src;
      }
      backdrop.hidden = false;
      panel.inert = false;
      panel.setAttribute('aria-hidden','false');
      requestAnimationFrame(() => { if (open) panel.classList.add('is-open'); });
      window.NTPureLayers?.enter(panel,closeButton,()=>setOpen(false));
    } else {
      panel.classList.remove('is-open');
      backdrop.hidden = true;
      panel.inert = true;
      panel.setAttribute('aria-hidden','true');
      window.NTPureLayers?.leave(panel);
    }
    trigger.setAttribute('aria-expanded',String(value));
  }
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== document.getElementById('settings-frame').contentWindow) return;
    if (event.data?.type === 'ntpure-adjust-wallpaper') {window.startWallpaperAdjust?.().then(ok=>{if(ok)setOpen(false);});}
    if (event.data?.type === 'ntpure-preview-wallpaper' && typeof event.data.image==='string') {
      window.startWallpaperAdjust?.(event.data.image).then(ok=>{
        if(ok)setOpen(false);
        else event.source.postMessage({type:'ntpure-wallpaper-result',status:'error'},location.origin);
      });
    }
    if (event.data?.type === 'ntpam-edit-shortcuts'||event.data?.type === 'ntpure-dismiss-settings') setOpen(false);
    if (event.data?.type === 'ntpam-wallpaper-updated') {
      window.applyNtpWallpaper?.();
    }
    if (event.data?.type === 'ntpure-wallpaper-dim') window.applyNtpWallpaperDarkness?.(event.data.value);
    if (event.data?.type === 'ntpam-settings-height' && Number.isFinite(event.data.height)) {
      const desired=Math.max(240,Math.ceil(event.data.height)+36);
      // CSS already caps the height against the live viewport. Keep the
      // intrinsic height so a toolbar/viewport change cannot leave a stale cap.
      panel.style.setProperty('--ntpam-sheet-height',desired+'px');
    }
  });
  trigger.addEventListener('click',() => setOpen(true));
  closeButton.addEventListener('click',() => setOpen(false));
  backdrop.addEventListener('click',() => setOpen(false));

})();
