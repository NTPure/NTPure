"use strict";
// Best-effort rollback for synchronous localStorage writes. Shrink first so
// replacing a large wallpaper does not unnecessarily exhaust the quota.
const NTPURE_MAX_IMAGE_CHARS = 32 * 1024 * 1024;
const NTPURE_MAX_BACKUP_BYTES = 256 * 1024 * 1024;
function ntpIsImageData(value, max=NTPURE_MAX_IMAGE_CHARS) {
  if(typeof value!=='string'||value.length>max)return false;
  const header=/^data:image\/(?:jpeg|png|webp);base64,/.exec(value);
  if(!header)return false;
  const body=value.slice(header[0].length);
  return body.length>0&&body.length%4===0&&/^[A-Za-z0-9+/]+={0,2}$/.test(body);
}
function ntpWriteWithCacheRetry(storage,key,value) {
  try { storage.setItem(key,value); }
  catch(error) {
    if(error?.name!=='QuotaExceededError'&&error?.name!=='NS_ERROR_DOM_QUOTA_REACHED'&&error?.code!==22&&error?.code!==1014)throw error;
    const cache='ntpure-icon-cache-v2';
    if(key===cache||storage.getItem(cache)===null)throw error;
    storage.removeItem(cache); // disposable derived artwork only
    if(typeof window!=='undefined')window.dispatchEvent(new Event('ntpure-icon-cache-cleared'));
    storage.setItem(key,value);
  }
}
function commitNtpStorage(storage, changes) {
  const entries = changes.map(([key, value]) => ({key, value, old: storage.getItem(key)}))
    .filter(e => e.value !== e.old);
  const size = (key, value) => value === null ? 0 : key.length + value.length;
  entries.sort((a,b) => (size(a.key,a.value)-size(a.key,a.old)) - (size(b.key,b.value)-size(b.key,b.old)));
  const applied = [];
  const write = (key,value) => value === null ? storage.removeItem(key) : ntpWriteWithCacheRetry(storage,key,value);
  try {
    for (const e of entries) { write(e.key,e.value); applied.push(e); }
  } catch (error) {
    let failed = false;
    for (const e of applied.reverse()) {
      try { write(e.key,e.old); } catch { failed = true; }
    }
    if (failed) throw Error('Storage update failed and rollback was incomplete. Restore your saved backup when storage is available.');
    throw Error('Storage update failed. Previous settings restored. Free browser storage and try again.');
  }
}
