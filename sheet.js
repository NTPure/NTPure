"use strict";
(() => {
  const trigger = document.getElementById('open-settings');
  const panel = document.getElementById('settings-sheet');
  const backdrop = document.getElementById('sheet-backdrop');
  const closeButton = document.getElementById('close-settings');
  const frame = document.getElementById('settings-frame');
  const source = frame.dataset.src;
  const target = new URL(source, location.href);
  let open = false, pending = false, started = false, ready = null, frameReported = null;
  let settleTask = 0, openTimer = 0;
  const visible = () => document.visibilityState !== 'hidden';

  // Settings are loaded on demand, then retained for fast repeat openings.
  function startFrame(retry = false) {
    if (!retry && started) return;
    if (settleTask) cancelAnimationFrame(settleTask);
    settleTask = 0;
    started = true;
    ready = frameReported = null;
    frame.src = source;
    delete frame.dataset.src;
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
    return doc && (frameReported === doc || doc.readyState === 'complete') ? doc : null;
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
    if ((ready && ready === settingsDocument()) || settleTask || !initialised()) return;
    // The height message/load means controls are bound. Give initial layout
    // and extension integration a paint before showing the panel.
    settleTask = requestAnimationFrame(() => {
      settleTask = requestAnimationFrame(() => {
        settleTask = 0;
        const doc = initialised();
        if (!doc) return;
        ready = doc;
        measure();
        if (pending) reveal();
      });
    });
  }
  function waitForFrame(retried = false) {
    openTimer = setTimeout(() => {
      openTimer = 0;
      if (!pending) return;
      const doc = initialised();
      if (doc) { ready = doc; reveal(); return; }
      if (!retried) {
        // Retry once only while this opening is still requested.
        startFrame(true);
        markReady();
        waitForFrame(true);
        return;
      }
      cancelPending();
      started = false;
      ready = frameReported = null;
      window.ntpNotice?.('Settings could not load. Tap Settings to retry.');
    }, 3000);
  }
  function requestOpen() {
    if (open) return;
    if (pending) { cancelPending(); return; }
    const doc = settingsDocument();
    if (ready && doc === ready) { reveal(); return; }
    // A previously ready frame has disappeared or navigated away. Do not
    // wait for a timeout before recovering it.
    const lost = !!ready && !doc;
    ready = null;
    pending = true;
    trigger.setAttribute('aria-busy','true');
    startFrame(lost);
    markReady();
    waitForFrame();
  }
  frame.addEventListener('load', () => {
    const doc = settingsDocument();
    if (ready && ready !== doc) {
      ready = null;
      if (!doc && !pending) started = false;
    }
    if (frameReported !== doc) frameReported = null;
    markReady();
  });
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
    if (event.data?.type === 'ntpam-settings-height' && Number.isFinite(event.data.height)) {
      // CSS caps against the live viewport, including mobile browser toolbars.
      setHeight(event.data.height);
      const doc = settingsDocument();
      if (doc) frameReported = doc;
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
    if (visible()) { if(started)markReady(); }
    else cancelPending();
  });
  window.addEventListener('pagehide', () => {
    cancelPending();
    if (settleTask) cancelAnimationFrame(settleTask);
    settleTask = 0;
  });
  window.addEventListener('pageshow', () => { if(started)markReady(); });
})();
