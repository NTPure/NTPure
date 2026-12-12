"use strict";
(() => {
  const trigger = document.getElementById('open-settings');
  const panel = document.getElementById('settings-sheet');
  const backdrop = document.getElementById('sheet-backdrop');
  const closeButton = document.getElementById('close-settings');
  const frame = document.getElementById('settings-frame');
  const source = frame.dataset.src;
  const target = new URL(source, location.href);
  let open = false, pending = false, started = false, ready = false, frameReported = false;
  let paintTask = 0, idleTask = 0, warmTimer = 0, settleTask = 0, openTimer = 0;
  const visible = () => document.visibilityState !== 'hidden';

  // Do not start the settings navigation until the initial home view has painted.
  // Run once during idle time (or a short post-paint fallback on older browsers).
  function cancelWarm() {
    if (paintTask) cancelAnimationFrame(paintTask);
    if (idleTask) window.cancelIdleCallback?.(idleTask);
    if (warmTimer) clearTimeout(warmTimer);
    paintTask = idleTask = warmTimer = 0;
  }
  function startFrame() {
    cancelWarm();
    if (started || ready) return;
    started = true;
    frameReported = false;
    frame.src = source;
    delete frame.dataset.src;
  }
  function scheduleWarm() {
    if (!visible() || started || ready || paintTask || idleTask || warmTimer) return;
    paintTask = requestAnimationFrame(() => {
      paintTask = requestAnimationFrame(() => {
        paintTask = 0;
        if (!visible() || started || ready) return;
        const warm = () => {
          idleTask = warmTimer = 0;
          if (visible()) startFrame();
        };
        if (typeof window.requestIdleCallback === 'function') idleTask = window.requestIdleCallback(warm, {timeout:800});
        else warmTimer = setTimeout(warm, 200);
      });
    });
  }

  // Only trust the expected same-origin settings document; the iframe's initial
  // about:blank load (or a failed navigation) must not mark it as ready.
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
    return doc && (frameReported || doc.readyState === 'complete') ? doc : null;
  }
  function setHeight(height) {
    if (!Number.isFinite(height) || height <= 0) return;
    panel.style.setProperty('--ntpam-sheet-height', Math.max(240, Math.ceil(height)+36)+'px');
  }
  function measure() {
    const doc = settingsDocument();
    if (doc?.body.offsetHeight > 0) setHeight(doc.body.offsetHeight+6);
  }
  function cancelPending() {
    pending = false;
    if (openTimer) clearTimeout(openTimer);
    openTimer = 0;
    trigger.removeAttribute('aria-busy');
  }
  function reveal() {
    if (open || !visible() || document.querySelector('main')?.inert) { cancelPending(); return; }
    cancelPending();
    // Resolve the current intrinsic height while the panel is still offscreen.
    measure();
    open = true;
    backdrop.hidden = false;
    panel.inert = false;
    panel.setAttribute('aria-hidden','false');
    trigger.setAttribute('aria-expanded','true');
    requestAnimationFrame(() => { if (open) panel.classList.add('is-open'); });
    window.NTPureLayers?.enter(panel,closeButton,closeSettings);
  }
  function closeSettings() {
    cancelPending();
    if (!open) return;
    open = false;
    panel.classList.remove('is-open');
    backdrop.hidden = true;
    panel.inert = true;
    panel.setAttribute('aria-hidden','true');
    trigger.setAttribute('aria-expanded','false');
    window.NTPureLayers?.leave(panel);
  }
  function markReady() {
    if (ready || settleTask || !initialised()) return;
    // The height message/load means controls are bound. Give initial layout
    // and extension integration a paint before showing the panel.
    settleTask = requestAnimationFrame(() => {
      settleTask = requestAnimationFrame(() => {
        settleTask = 0;
        if (!initialised()) return;
        ready = true;
        measure();
        if (pending) reveal();
      });
    });
  }
  function requestOpen() {
    if (open) return;
    if (pending) { cancelPending(); return; }
    if (ready && settingsDocument()) { reveal(); return; }
    ready = false;
    pending = true;
    trigger.setAttribute('aria-busy','true');
    startFrame();
    markReady();
    // If resources are slow, allow a ready same-origin document to open even
    // without a height message. A real load failure never reveals a blank card.
    openTimer = setTimeout(() => {
      openTimer = 0;
      if (!pending) return;
      if (initialised()) { ready = true; reveal(); return; }
      cancelPending();
      started = false; // explicit next tap may retry a failed navigation
      window.ntpNotice?.('Settings is taking longer than expected. Tap Settings to retry.');
    }, 3000);
  }
  frame.addEventListener('load', markReady);
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== document.getElementById('settings-frame').contentWindow) return;
    if (event.data?.type === 'ntpure-adjust-wallpaper') {window.startWallpaperAdjust?.().then(ok=>{if(ok)closeSettings();});}
    if (event.data?.type === 'ntpure-preview-wallpaper' && typeof event.data.image==='string') {
      window.startWallpaperAdjust?.(event.data.image).then(ok=>{
        if(ok)closeSettings();
        else event.source.postMessage({type:'ntpure-wallpaper-result',status:'error'},location.origin);
      });
    }
    if (event.data?.type === 'ntpam-edit-shortcuts'||event.data?.type === 'ntpure-dismiss-settings') closeSettings();
    if (event.data?.type === 'ntpam-wallpaper-updated') {
      window.applyNtpWallpaper?.();
    }
    if (event.data?.type === 'ntpure-wallpaper-dim') window.applyNtpWallpaperDarkness?.(event.data.value);
    if (event.data?.type === 'ntpam-settings-height' && Number.isFinite(event.data.height)) {
      // CSS caps against the live viewport, including mobile browser toolbars.
      setHeight(event.data.height);
      if (settingsDocument()) frameReported = true;
      markReady();
    }
  });
  trigger.addEventListener('click', requestOpen);
  closeButton.addEventListener('click', closeSettings);
  backdrop.addEventListener('click', closeSettings);
  // A cold open can be cancelled without leaving a late-opening dialog behind.
  document.addEventListener('pointerdown', event => {
    if (pending && !trigger.contains(event.target)) cancelPending();
  }, true);
  document.addEventListener('keydown', event => {
    if (pending && event.key === 'Escape') { cancelPending(); event.preventDefault(); }
  }, true);
  document.addEventListener('visibilitychange', () => {
    if (visible()) { scheduleWarm(); markReady(); }
    else { cancelWarm(); cancelPending(); }
  });
  window.addEventListener('pagehide', () => {
    cancelWarm(); cancelPending();
    if (settleTask) cancelAnimationFrame(settleTask);
    settleTask = 0;
  });
  window.addEventListener('pageshow', () => { scheduleWarm(); markReady(); });
  scheduleWarm();
})();
