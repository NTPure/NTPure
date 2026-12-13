"use strict";
// Best-effort rollback for synchronous localStorage writes. Shrink first so
// replacing a large wallpaper does not unnecessarily exhaust the quota.
const NTPURE_MAX_IMAGE_CHARS = 32 * 1024 * 1024;
const NTPURE_MAX_BACKUP_BYTES = 64 * 1024 * 1024;
const NTPURE_MAX_IMAGE_PIXELS = 50_000_000;
const NTPURE_MAX_ICON_PIXELS = 16_000_000;
const NTPURE_IMAGE_HEADER_BYTES = 1024 * 1024;
// Inspect supported image headers before asking the browser to allocate a
// decoded bitmap. Limit metadata scanning to 1 MiB, independent of file size.
function ntpImageDimensions(bytes) {
  const a=bytes, n=a.length;
  const str=(p,k)=>String.fromCharCode(...a.subarray(p,p+k));
  const u16=(p)=>a[p]*256+a[p+1];
  const u32=(p)=>a[p]*16777216+a[p+1]*65536+a[p+2]*256+a[p+3];
  const le24=(p)=>a[p]+a[p+1]*256+a[p+2]*65536;
  if(n>=24&&a[0]===137&&str(1,3)==='PNG'&&a[4]===13&&a[5]===10&&a[6]===26&&a[7]===10&&u32(8)===13&&str(12,4)==='IHDR')return [u32(16),u32(20)];
  if(n>=30&&str(0,4)==='RIFF'&&str(8,4)==='WEBP'){
    const kind=str(12,4);
    if(kind==='VP8X')return [1+le24(24),1+le24(27)];
    if(kind==='VP8 '&&a[23]===157&&a[24]===1&&a[25]===42)return [(a[26]+256*a[27])&16383,(a[28]+256*a[29])&16383];
    if(kind==='VP8L'&&a[20]===47)return [1+a[21]+((a[22]&63)<<8),1+(a[22]>>6)+(a[23]<<2)+((a[24]&15)<<10)];
  }
  if(n>=4&&a[0]===255&&a[1]===216){
    let p=2;
    while(p<n){
      if(a[p++]!==255)break;
      while(p<n&&a[p]===255)p++;
      const m=a[p++];
      if(m===217||m===218)break;
      if(m===1||(m>=208&&m<=215))continue;
      if(p+2>n)break;
      const len=u16(p);
      if(len<2||p+len>n)break;
      if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(m)&&len>=8)return [u16(p+5),u16(p+3)];
      p+=len;
    }
  }
  throw Error('Unsupported or unreadable image header.');
}
function ntpCheckDimensions(bytes,maxPixels=NTPURE_MAX_IMAGE_PIXELS){
  const [w,h]=ntpImageDimensions(bytes);
  if(!w||!h||w*h>maxPixels)throw Error('Image dimensions are too large for safe processing.');
  return [w,h];
}
async function ntpCheckImageFile(file,maxPixels=NTPURE_MAX_IMAGE_PIXELS){
  return ntpCheckDimensions(new Uint8Array(await file.slice(0,NTPURE_IMAGE_HEADER_BYTES).arrayBuffer()),maxPixels);
}
function ntpCheckImageData(data,maxPixels=NTPURE_MAX_IMAGE_PIXELS){
  if(!ntpIsImageData(data))throw Error('Invalid image data.');
  const offset=data.indexOf(',')+1;
  const prefix=atob(data.slice(offset,offset+Math.ceil(NTPURE_IMAGE_HEADER_BYTES/3)*4));
  return ntpCheckDimensions(Uint8Array.from(prefix,c=>c.charCodeAt(0)),maxPixels);
}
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
