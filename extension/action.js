(async()=>{
 'use strict';
 // A full-width sheet needs no outline. Allow for CSS pixel rounding.
 function updateFrame(){
  const available=window.screen.availWidth||window.screen.width;
  document.documentElement.classList.toggle('floating-frame',innerWidth>0&&innerWidth+2<available);
 }
 updateFrame();
 window.addEventListener('resize',updateFrame);
 const ids=['general','shortcuts','recall','details'];
 const nodes=Object.fromEntries(ids.map(id=>[id,document.getElementById(id)]));
 const status=document.getElementById('status');
 const manifest=chrome.runtime.getManifest();
 document.getElementById('version').textContent='Version '+(manifest.version_name||manifest.version);
 const say=message=>{status.textContent=message;status.hidden=!message;};
 const d=NTPureDestination;
 const modes=[...document.querySelectorAll('input[name=destination-mode]')],panel=document.getElementById('destination-panel'),custom=document.getElementById('custom-url'),save=document.getElementById('save-destination');
 const form=document.getElementById('destination-form');
 const trigger=document.getElementById('destination-trigger'),choices=document.getElementById('destination-choices'),valueLabel=document.getElementById('destination-value');
 const labels={app:'NTPure.app',custom:'Custom URL'};
 function setDropdown(open,focus=false){
  choices.hidden=!open;trigger.setAttribute('aria-expanded',String(open));
  if(focus)trigger.focus({preventScroll:true});
 }
 trigger.addEventListener('click',()=>{if(enabled&&!busy)setDropdown(choices.hidden);});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!choices.hidden){e.preventDefault();e.stopPropagation();setDropdown(false,true);}});
 document.addEventListener('pointerdown',e=>{if(!choices.hidden&&!choices.contains(e.target)&&!trigger.contains(e.target))setDropdown(false);});
 let destination=d.normalize(),enabled=false,recall=false,busy=false,openingDetails=false;
 const selectedMode=()=>modes.find(node=>node.checked)?.value||destination.mode;
 const selectMode=value=>modes.forEach(node=>{node.checked=node.value===value;});
 const pending=()=>selectedMode()!==destination.mode||(selectedMode()==='custom'&&custom.value.trim()!==destination.custom);
 const refreshDestination=()=>{
  const value=selectedMode(),isCustom=value==='custom',dirty=pending();
  custom.hidden=!isCustom;custom.disabled=!enabled||busy||!isCustom;custom.required=isCustom;
  document.getElementById('custom-label').hidden=!isCustom;
  document.getElementById('custom-note').hidden=!isCustom;
  valueLabel.textContent=labels[value];trigger.disabled=!enabled||busy;
  panel.disabled=!enabled||busy;save.hidden=!dirty;save.disabled=!enabled||busy||!dirty;
 };
 for(const node of modes){
  node.addEventListener('change',()=>{say('');refreshDestination();});
  node.addEventListener('click',()=>{if(enabled&&!busy)setDropdown(false,true);});
 }
 custom.addEventListener('input',()=>{say('');refreshDestination();});
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(!e.isTrusted||!enabled||busy||!pending())return;
  if(!await confirmContext())return;
  if(busy||!enabled||!pending())return;
  const value=selectedMode();
  const address=value==='custom'?d.customURL(custom.value):'';
  if(value==='custom'&&!address){say('Enter a valid HTTP or HTTPS website address without login credentials.');return;}
  if(!['app','custom'].includes(value))return;
  const next=d.normalize({mode:value,custom:address});
  busy=true;sync();say('');
  try{await chrome.storage.local.set({[d.KEY]:next});destination=next;custom.value=next.custom;say('New tab page saved.');selectMode(next.mode);}
  catch{say('Could not save the new tab page. Please try again.');}
  finally{busy=false;sync();}
 });
 const sync=()=>{ids.forEach(id=>{nodes[id].disabled=busy||!enabled||(id==='recall'&&!recall);});refreshDestination();};
 let activeTab;
 const main=document.querySelector('main');
 const appearance=NTPureToolbarAppearance.create();
 const reveal=()=>{document.documentElement.dataset.ntpureToolbarReady='true';};
 function restrict(context={}){
  enabled=false;
  // An outgoing details popup must close, not repaint as a restricted sheet.
  if(openingDetails){window.close();return;}
  setDropdown(false);form.hidden=main.hidden=nodes.details.hidden=true;
  appearance.setRestricted(true);sync();say(NTPureToolbarAppearance.message(context));reveal();
 }
 async function confirmContext(){
  const context=await NTPureManagement.context(),tab=context.tab;
  if(!tab||activeTab&&tab.id!==activeTab.id){restrict(context);return false;}
  activeTab=tab;return true;
 }
 try{
  // Resolve the allowlisted appearance before exposing even the status.
  // Management data stays behind the original normal-context guard.
  await appearance.load();
  if(!await confirmContext())return;
  const stored=await chrome.storage.local.get(['resumeEnabled',d.KEY]).catch(()=>({}));
  if(!await confirmContext())return;
  appearance.setRestricted(false);
  destination=d.normalize(stored[d.KEY]);selectMode(destination.mode);custom.value=destination.custom;
  recall=stored.resumeEnabled===true;
  enabled=true;form.hidden=main.hidden=nodes.details.hidden=false;sync();reveal();
 }catch{restrict();return;}
 chrome.tabs.onActivated?.addListener(()=>{if(enabled)confirmContext();});
 chrome.windows?.onFocusChanged?.addListener(()=>{if(enabled)confirmContext();});
 const manager='chrome://extensions/';
 for(const id of ids)nodes[id].addEventListener('click',async e=>{
  if(!e.isTrusted||!enabled||busy||nodes[id].disabled)return;
  if(!await confirmContext())return;
  if(!enabled||busy||nodes[id].disabled)return;
  busy=true;say('');
  try{
   if(id==='details'){
    openingDetails=true;
    try{await chrome.tabs.create({url:manager+'?id='+chrome.runtime.id,windowId:activeTab.windowId,active:true});}
    catch{
     openingDetails=false;
     if(!await confirmContext())return;
     if(!enabled){restrict();return;}
     openingDetails=true;
     await chrome.tabs.create({url:manager,windowId:activeTab.windowId,active:true});
    }
   }else{
    // An idle home can open its own panel without repainting the page.
    // Older bridges, busy editors and other websites keep the fresh-tab path.
    let opened=false;
    if(Number.isInteger(activeTab?.id)&&d.isHome(activeTab.url)){
     try{
      const result=await chrome.tabs.sendMessage(activeTab.id,
       {type:'ntpure-open-panel-v2',view:id},{frameId:0});
      opened=result?.opened===true;
     }catch{}
    }
    if(!opened){if(!await confirmContext())return;await chrome.tabs.create({url:d.APP+'#ntpure-open-'+id,windowId:activeTab.windowId,active:true});}
   }
   window.close();
  }catch{
   if(openingDetails){openingDetails=false;if(!await confirmContext())return;
     if(!enabled){restrict();return;}}
   say('Could not open this view. Please try again.');
  }
  finally{busy=false;sync();}
 });
})();
