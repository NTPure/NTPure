'use strict';
(() => {
const KEY='ntp-am-wallpaper-v1';
const fileInput=document.getElementById('wallpaper-file');
const remove=document.getElementById('remove-wallpaper');
const status=document.getElementById('wallpaper-status');
let state={image:'',darkness:35};
try {const stored=JSON.parse(localStorage.getItem(KEY));if(stored && typeof stored==='object')state={image:typeof stored.image==='string'?stored.image:'',darkness:Number.isFinite(Number(stored.darkness))?Math.max(0,Math.min(90,Number(stored.darkness))):35};}catch{}
const update=()=>{document.getElementById("adjust-wallpaper").disabled=!state.image;};
function persist(next) {try {if(next.image)ntpWriteWithCacheRetry(localStorage,KEY,JSON.stringify(next));else localStorage.removeItem(KEY);state=next;window.parent.postMessage({type:'ntpam-wallpaper-updated'},location.origin);status.textContent='Background saved.';return true;}catch{status.textContent='Not enough browser storage. Try a smaller wallpaper or export a backup.';return false;}}
function openAdjustment(image){if(parent!==window){parent.postMessage({type:"ntpure-preview-wallpaper",image},location.origin);return true;}status.textContent='Open settings from your New Tab page to preview and save wallpaper.';return false;}
window.addEventListener('message',e=>{
 if(e.origin!==location.origin||e.source!==parent||e.data?.type!=='ntpure-wallpaper-result')return;
 syncWallpaper();status.textContent=e.data.status==='saved'?'Wallpaper saved.':e.data.status==='cancelled'?'Wallpaper change cancelled.':'Unable to preview this wallpaper.';
});
function syncWallpaper(){try{state=JSON.parse(localStorage.getItem(KEY))||{image:"",darkness:35};}catch{}update();}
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
  const data=await new Promise((resolve,reject)=>{
   const reader=new FileReader();
   reader.onload=()=>resolve(reader.result);
   reader.onerror=()=>reject(new Error('Could not read selected photo.'));
   reader.readAsDataURL(file);
  });
  if(!ntpIsImageData(data))throw Error('Invalid image data.');
  // Check decoding in an actual image element before touching saved storage.
  const dimensions=await new Promise((resolve,reject)=>{
   const test=new Image();
   test.onload=()=>resolve([test.naturalWidth,test.naturalHeight]);
   test.onerror=()=>reject(new Error('The original photo could not be displayed.'));
   test.src=data;
  });
  if(!dimensions[0]||!dimensions[1]||dimensions[0]*dimensions[1]>100000000)throw Error('Photo has no visible dimensions.');
  // Keep the original in memory until the editor explicitly saves.
  if(openAdjustment(data))status.textContent='Previewing wallpaper…';

 }catch(e){status.textContent='Upload failed: '+(e?.message||'Unable to read this photo.');}
});
remove.addEventListener('click' ,()=>{if(persist({...state,image:''}))update();});
update();
})();
