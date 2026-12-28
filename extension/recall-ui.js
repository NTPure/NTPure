const recallExpandedGroups=new Set();
let closeActiveRecallMenu=null,closeRecallConfirmation=null;
const recallBulkPending=new Set();
globalThis.resetRecallGroups=()=>{
 recallExpandedGroups.clear();closeRecallConfirmation?.();closeActiveRecallMenu?.();
};
globalThis.syncRecallSettings=(resumeEnabled,resumeScroll)=>{
 const $=id=>document.getElementById(id);
 $('smart-option').hidden=false;$('smart-enabled').checked=resumeEnabled===true;
 $('scroll-option').hidden=resumeEnabled!==true;$('scroll-enabled').checked=resumeScroll===true;$('scroll-enabled').disabled=resumeEnabled!==true;
 $('scroll-help').textContent='Optional website access to save reading position and selected product colour/size. No article text is collected.';
 $('smart-enabled').disabled=false;
};
globalThis.drawRecall=(resumeEnabled,resumePages={},resumeScroll=false,redraw=()=>{})=>{
 const $=id=>document.getElementById(id);
 const all=SenseResume.suggestions(resumePages);
 const pinned=all.filter(p=>p.pinned===true);
 const grouped=new Map();
 for(const p of all)if(!p.pinned){if(!grouped.has(p.label))grouped.set(p.label,{host:p.label,pages:[]});grouped.get(p.label).pages.push(p);}
 const groups=[...grouped.values()];
 const hostNames=new Map();
 for(const p of all){const key=name(p.label),hosts=hostNames.get(key)||new Set();hosts.add(p.label);hostNames.set(key,hosts);}
 const displayName=host=>hostNames.get(name(host))?.size>1?name(host)+' · '+host:name(host);
 const focusNodes=new Map();
 const focusKey=document.activeElement?.getAttribute?.('data-recall-focus');
 const hasPosition=item=>!!(resumeScroll&&item.position&&(item.position.y>0||item.position.sy>0));
 function positionIcon(){
  const mark=document.createElement('img');mark.className='resume-position';mark.src='icons/reading-position.svg';mark.alt='';mark.title='Reading position saved';mark.setAttribute('aria-hidden','true');return mark;
 }
 syncRecallSettings(resumeEnabled,resumeScroll);
 $('smart-panel').hidden=resumeEnabled!==true;
 $('recall-off').hidden=resumeEnabled===true;
 $('smart-heading').hidden=!(groups.length||pinned.length)||$('smart-panel').hidden;
 $('smart-context').textContent=pinned.length?'Pinned first · most recent':'Most recent first';
 const cards=$('smart-sites'),legend=$('position-key');
 if($('smart-panel').hidden)recallExpandedGroups.clear();
 const expandableHosts=new Set(groups.filter(g=>g.pages.length>1).map(g=>g.host));
 for(const host of recallExpandedGroups)if(!expandableHosts.has(host))recallExpandedGroups.delete(host);
 legend.hidden=$('smart-panel').hidden||!(pinned.some(hasPosition)||groups.some(g=>(g.pages.length===1||recallExpandedGroups.has(g.host))&&g.pages.some(hasPosition)));
 closeRecallConfirmation?.();closeActiveRecallMenu?.();cards.replaceChildren();
 const bindFocus=(node,key)=>{node.setAttribute('data-recall-focus',key);focusNodes.set(key,node);};
 function pageButton(item,grouped=false,hint='',knownCompact){
  const b=document.createElement('button');b.type='button';b.className='smart-site'+(grouped?' recall-child':'');
  const compact=knownCompact??SenseResume.compactLabel(item),detail=SenseResume.label(item),description=hint?detail+' · '+hint:detail;b.title=description;
  const site=document.createElement('strong'),subtitle=document.createElement('small');
  site.className='recall-page-heading';
  const title=document.createElement('span');title.className='recall-label';title.textContent=grouped?compact:displayName(item.label);
  site.append(title);subtitle.textContent=grouped?hint:compact;
  const saved=hasPosition(item);
  if(saved)site.append(positionIcon());
  b.append(site);if(subtitle.textContent)b.append(subtitle);
  b.setAttribute('aria-label','Resume '+displayName(item.label)+': '+description+(saved?' (reading position saved)':''));
  b.onclick=async e=>{
   if(!e.isTrusted||!SenseResume.valid(item))return;
   try{const r=await chrome.runtime.sendMessage({type:'sense-resume-open',url:item.url});if(!r?.ok)throw Error(r?.error||'Could not open page');$('smart-error').hidden=true;}
   catch{$('smart-error').textContent='Could not open this page.';$('smart-error').hidden=false;}
  };
  const wrap=document.createElement('div');wrap.className='recall-page-card'+(item.pinned?' recall-pinned':'');
  const more=document.createElement('button');more.type='button';more.className='recall-more';more.textContent='⋮';
  more.setAttribute('aria-label','Actions for '+description);more.setAttribute('aria-expanded','false');
  bindFocus(b,'page:'+SenseResume.identity(item.url));bindFocus(more,'more:'+SenseResume.identity(item.url));
  let menu=null;
  more.onclick=e=>{
   if(!e.isTrusted)return;
   if(menu){closeActiveRecallMenu?.();return;}
   closeActiveRecallMenu?.();closeRecallConfirmation?.();
   menu=document.createElement('div');menu.className='recall-action-menu';more.setAttribute('aria-expanded','true');wrap.classList.add('recall-action-active');
   const openedMenu=menu;
   for(const [action,label] of [[item.pinned?'unpin':'pin',item.pinned?'Unpin':'Pin'],['shortcut','Save as shortcut'],['share','Share'],['remove','Remove from Recall']]){
    const choice=document.createElement('button');choice.type='button';choice.textContent=label;choice.setAttribute('data-recall-focus','more:'+SenseResume.identity(item.url));
    choice.onclick=async ev=>{
     if(!ev.isTrusted||choice.disabled)return;
     if(action==='share'){
      choice.disabled=true;
      try{const result=await NTPureShare.url(item.url,item.title||detail);
       if(result==='copied'){$('smart-context').textContent='Link copied to clipboard.';$('smart-error').hidden=true;}
       else $('smart-error').hidden=true;
       closeActiveRecallMenu?.();
      }catch(err){$('smart-error').textContent=err.message;$('smart-error').hidden=false;}
      finally{choice.disabled=false;}
      return;
     }
     if(action==='remove'){
      closeActiveRecallMenu?.();closeRecallConfirmation?.();
      const box=document.createElement('div');box.className='recall-group-confirm recall-single-confirm';box.setAttribute('role','group');box.setAttribute('aria-label','Remove this page from Recall?');
      const heading=document.createElement('strong'),message=document.createElement('p');
      heading.textContent='Remove this page from Recall?';message.textContent='Browser history is kept.';
      const cancel=document.createElement('button'),ok=document.createElement('button');
      cancel.type=ok.type='button';cancel.textContent='Cancel';ok.textContent='Remove';box.append(heading,message,cancel,ok);wrap.append(box);
      const controller=new AbortController();
      const dismiss=(focus=false)=>{controller.abort();box.remove();if(closeRecallConfirmation===dismiss)closeRecallConfirmation=null;if(focus)more.focus({preventScroll:true});};
      closeRecallConfirmation=dismiss;cancel.onclick=()=>dismiss(true);
      document.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();dismiss(true);}},{capture:true,signal:controller.signal});
      ok.onclick=async e=>{
       if(!e.isTrusted||ok.disabled)return;
       ok.disabled=true;cancel.disabled=true;
       try{const r=await chrome.runtime.sendMessage({type:'ntpure-recall-action',action:'remove',url:item.url});if(!r?.ok)throw Error(r?.error||'Could not remove page.');$('smart-error').hidden=true;dismiss();}
       catch(err){$('smart-error').textContent=err.message||'Could not remove page.';$('smart-error').hidden=false;ok.disabled=false;cancel.disabled=false;}
      };
      cancel.focus({preventScroll:true});NTPureReveal(wrap,b);
      return;
     }
     choice.disabled=true;
     try{const r=await chrome.runtime.sendMessage({type:'ntpure-recall-action',action,url:item.url});if(!r?.ok)throw Error(r?.error||'Could not complete action');
      if(r.shortcut&&globalThis.ntpureDashboardOrigin)(document.body.dataset.recallTab==='true'?window.top:parent).postMessage(r.shortcut,globalThis.ntpureDashboardOrigin);
      $('smart-error').hidden=true;if(menu===openedMenu)closeActiveRecallMenu?.();
     }catch(err){$('smart-error').textContent=err.message||'Could not complete action.';$('smart-error').hidden=false;choice.disabled=false;}
    };
    menu.append(choice);
   }
   document.body.append(menu);
   const anchor=more.getBoundingClientRect(),card=wrap.getBoundingClientRect();
   const header=document.querySelector('.recall-header-bar');
   const topEdge=Math.max(6,header&&getComputedStyle(header).position==='sticky'?header.getBoundingClientRect().bottom+4:6);
   const bottomEdge=document.documentElement.clientHeight-6;
   const width=Math.min(Math.max(card.width,190),document.documentElement.clientWidth-12);
   menu.style.width=width+'px';menu.style.maxHeight=Math.max(0,bottomEdge-topEdge)+'px';
   const height=menu.getBoundingClientRect().height;
   const below=bottomEdge-anchor.bottom-4,above=anchor.top-topEdge-4;
   const top=below>=height?anchor.bottom+4:above>=height?anchor.top-height-4:Math.max(topEdge,Math.min(anchor.bottom+4,bottomEdge-height));
   menu.style.left=Math.max(6,Math.min(card.left,document.documentElement.clientWidth-width-6))+'px';
   menu.style.top=top+'px';
   const listeners=new AbortController(),signal=listeners.signal;
   const dismiss=()=>closeActiveRecallMenu?.();
   closeActiveRecallMenu=()=>{listeners.abort();menu?.remove();menu=null;wrap.classList.remove('recall-action-active');more.setAttribute('aria-expanded','false');closeActiveRecallMenu=null;};
   document.addEventListener('pointerdown',ev=>{if(!openedMenu.contains(ev.target)&&!more.contains(ev.target))dismiss();},{capture:true,signal});
   document.addEventListener('scroll',ev=>{if(!openedMenu.contains(ev.target))dismiss();},{capture:true,passive:true,signal});
   window.addEventListener('resize',dismiss,{signal});
   document.addEventListener('keydown',ev=>{if(ev.key==='Escape'){ev.stopImmediatePropagation();ev.preventDefault();dismiss();more.focus();}},{capture:true,signal});
   if(e.detail===0)menu.querySelector('button')?.focus();
  };
  if(item.pinned){const pin=document.createElement('span');pin.className='recall-pin';pin.textContent='Pinned';pin.setAttribute('aria-hidden','true');site.append(pin);}
  wrap.append(b,more);return wrap;
 }
 if(!$('smart-panel').hidden){
  if(!groups.length&&!pinned.length){const p=document.createElement('p');p.className='muted resume-empty';p.textContent='Open a page on a website to start building your Recall list.';cards.append(p);}
  // Fill an otherwise empty half-row without dropping or reordering recent sites.
  let unpaired=null;
  const appendCard=(card,full=false)=>{
   if(full){
    if(unpaired)unpaired.className+=' recall-unpaired';
    unpaired=null;
   }else unpaired=unpaired?null:card;
   cards.append(card);
  };
  for(const item of pinned)appendCard(pageButton(item));
  for(const group of groups){
   const {host,pages}=group;
   if(pages.length===1){appendCard(pageButton(pages[0]));continue;}
   const expanded=recallExpandedGroups.has(host),wrap=document.createElement('div');wrap.className='recall-group'+(expanded?' recall-group-open':'');
   const b=document.createElement('button');b.type='button';b.className='smart-site recall-group-toggle';
   const title=document.createElement('strong'),label=document.createElement('span'),arrow=document.createElementNS('http://www.w3.org/2000/svg','svg'),sub=document.createElement('small');
   title.className='recall-group-heading';label.className='recall-label';label.textContent=displayName(host);arrow.setAttribute('class','recall-chevron');arrow.setAttribute('viewBox','0 0 24 24');arrow.setAttribute('aria-hidden','true');arrow.setAttribute('focusable','false');const chevronPath=document.createElementNS('http://www.w3.org/2000/svg','path');chevronPath.setAttribute('d','m6 9 6 6 6-6');arrow.append(chevronPath);title.append(label,arrow);
   sub.textContent=pages.length+' pages';b.append(title,sub);b.setAttribute('aria-expanded',String(expanded));b.setAttribute('aria-label',displayName(host)+', '+pages.length+' pages');
   bindFocus(b,'group:'+host);
   b.onclick=e=>{
    if(expanded)recallExpandedGroups.delete(host);else recallExpandedGroups.add(host);
    drawRecall(resumeEnabled,resumePages,resumeScroll,redraw);
    if(e.isTrusted&&!expanded){const heading=Array.from(cards.querySelectorAll('.recall-group-toggle')).find(node=>node.getAttribute('data-recall-focus')==='group:'+host);NTPureReveal(heading?.closest('.recall-group'),heading);}
   };
   if(!expanded)wrap.append(b);
   else{
    const header=document.createElement('div');header.className='recall-group-head';header.append(b);
    const remove=document.createElement('button');remove.type='button';remove.className='recall-group-delete';
    remove.textContent='Delete all';remove.setAttribute('aria-label','Delete all unpinned pages from '+displayName(host));
    remove.disabled=recallBulkPending.has(host);bindFocus(remove,'delete:'+host);header.append(remove);wrap.append(header);
    remove.onclick=event=>{
     if(!event.isTrusted||recallBulkPending.has(host))return;
     closeActiveRecallMenu?.();closeRecallConfirmation?.();
     const confirmBox=document.createElement('div');confirmBox.className='recall-group-confirm';confirmBox.setAttribute('role','group');confirmBox.setAttribute('aria-label','Confirm removal');
     const message=document.createElement('p');message.textContent='Delete '+pages.length+' saved pages from '+displayName(host)+'? Pinned pages and browser history are kept.';
     const cancel=document.createElement('button'),ok=document.createElement('button');
     cancel.type=ok.type='button';cancel.textContent='Cancel';ok.textContent='Delete all';
     confirmBox.append(message,cancel,ok);header.after(confirmBox);remove.hidden=true;
     const controller=new AbortController();
     const dismiss=(focus=false)=>{controller.abort();confirmBox.remove();remove.hidden=false;closeRecallConfirmation=null;if(focus)remove.focus({preventScroll:true});};
     closeRecallConfirmation=dismiss;
     cancel.onclick=()=>dismiss(true);
     document.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();dismiss(true);}},{capture:true,signal:controller.signal});
     ok.onclick=async e=>{
      if(!e.isTrusted||recallBulkPending.has(host))return;
      recallBulkPending.add(host);dismiss();remove.disabled=true;
      try{
       const result=await chrome.runtime.sendMessage({type:'ntpure-recall-remove-group',host,urls:pages.map(p=>p.url)});
       if(!result?.ok)throw Error(result?.error||'Could not remove pages.');
       $('smart-error').hidden=true;
      }catch(error){$('smart-error').textContent=error.message||'Could not remove pages.';$('smart-error').hidden=false;}
      finally{recallBulkPending.delete(host);remove.disabled=false;redraw();}
     };
     cancel.focus({preventScroll:true});
    };
   }
   if(expanded){const list=document.createElement('div');list.className='recall-group-list';
    const labels=pages.map(SenseResume.compactLabel),hints=pages.map((item,i)=>SenseResume.distinguish(item,labels[i]));
    const buckets=new Map(),labelKeys=labels.map(SenseResume.displayKey),hintKeys=hints.map(SenseResume.displayKey);
    for(let i=0;i<labels.length;i++){
     const key=labelKeys[i],bucket=buckets.get(key)||{count:0,seen:0,hints:new Map()};
     bucket.count++;bucket.hints.set(hintKeys[i],(bucket.hints.get(hintKeys[i])||0)+1);buckets.set(key,bucket);
    }
    for(const [i,item] of pages.entries()){
     const bucket=buckets.get(labelKeys[i]),ordinal=++bucket.seen;
     let hint='';
     if(bucket.count>1){
      // A unique safe route/query description wins; only number saved pages
      // when their available metadata cannot tell them apart.
      const unique=hints[i]&&bucket.hints.get(hintKeys[i])===1;
      hint=unique?hints[i]:[bucket.hints.size>1?hints[i]:'','Saved page '+ordinal].filter(Boolean).join(' · ');
     }
     list.append(pageButton(item,true,hint,labels[i]));
    }
    wrap.append(list);
   }
   appendCard(wrap,expanded);
  }
  if(unpaired)unpaired.className+=' recall-unpaired';
 }
 if(focusKey)focusNodes.get(focusKey)?.focus({preventScroll:true});
};
