'use strict';
(() => {
const KEY='ntp-am-wallpaper-v1';
const fileInput=document.getElementById('wallpaper-file');
const remove=document.getElementById('remove-wallpaper');
const status=document.getElementById('wallpaper-status');
function syncWallpaper(){
 let hasImage=false;
 try{const stored=JSON.parse(NTPureViewStore.storage.getItem(KEY));hasImage=typeof stored?.image==='string'&&!!stored.image;}catch{}
 document.getElementById("adjust-wallpaper").disabled=!hasImage;
}
function removeWallpaper(){try{NTPureViewStore.storage.removeItem(KEY);syncWallpaper();window.parent.postMessage({type:'ntpam-wallpaper-updated'},location.origin);settingsFeedback(status,'Background saved.');}catch{status.textContent='Unable to remove wallpaper.';}}
function openAdjustment(image){if(parent!==window){parent.postMessage({type:"ntpure-preview-wallpaper",image},location.origin);return true;}status.textContent='Open settings from your New Tab page to preview and save wallpaper.';return false;}
window.addEventListener('message',e=>{
 if(e.origin!==location.origin||e.source!==parent||e.data?.type!=='ntpure-wallpaper-result')return;
 syncWallpaper();settingsFeedback(status,e.data.status==='saved'?'Wallpaper saved.':e.data.status==='cancelled'?'Wallpaper change cancelled.':'Unable to preview this wallpaper.',e.data.status!=='error');
});
window.addEventListener("ntpure-wallpaper-restored",syncWallpaper);
window.addEventListener("storage",e=>{if(e.key===KEY||e.key===null)syncWallpaper();});
// Preserve original image bytes when storage permits; resize larger images only if needed.
fileInput.addEventListener('change',async()=>{
 const file=fileInput.files?.[0];
 fileInput.value="";
 if(!file){status.textContent='No image selected.';return;}
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)){
  status.textContent='Choose a JPG, PNG or WebP image.';return;
 }
 if(file.size>Math.floor(NTPURE_MAX_IMAGE_CHARS*3/4)-32){status.textContent='Choose an image smaller than 24 MB.';return;}
 status.textContent='Reading original photo without canvas…';
 try{
  await ntpCheckImageFile(file);
  const data=await new Promise((resolve,reject)=>{
   const reader=new FileReader();
   reader.onload=()=>resolve(reader.result);
   reader.onerror=()=>reject(new Error('Could not read selected photo.'));
   reader.readAsDataURL(file);
  });
  if(!ntpIsImageData(data))throw Error('Invalid image data.');
  // The parent decodes once inside the editor, reports failure and never
  // commits an image that cannot be displayed. Avoid a second large bitmap here.
  // Keep the original in memory until the editor explicitly saves.
  if(openAdjustment(data))status.textContent='Previewing wallpaper…';

 }catch(e){status.textContent='Upload failed: '+(e?.message||'Unable to read this photo.');}
});
remove.addEventListener('click',removeWallpaper);
syncWallpaper();
document.documentElement.dataset.ntpureWallpaperBound="true";
})();
