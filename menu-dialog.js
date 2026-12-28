/* Shared NTPure confirmation and select-backed disclosure, using existing menu palette. */
(()=>{
 'use strict';
 let active=null;
 function cancel(){active?.();}
 function confirm({title,message='',accept='OK',destructive=false}){
  cancel();
  const host=window.frameElement?.ownerDocument||document;
  const box=host.createElement('dialog');box.className='ntp-confirm';
  box.setAttribute('aria-labelledby','ntp-confirm-title');
  const heading=host.createElement('h2');heading.id='ntp-confirm-title';heading.textContent=title;
  const copy=host.createElement('p');copy.textContent=message;copy.hidden=!message;
  const actions=host.createElement('div');const no=host.createElement('button'),yes=host.createElement('button');
  no.type=yes.type='button';no.textContent='Cancel';no.autofocus=true;yes.textContent=accept;yes.classList.toggle('ntp-destructive',destructive);
  actions.append(no,yes);box.append(heading,copy,actions);host.body.append(box);
  const previous=document.activeElement;
  return new Promise(resolve=>{
   let settled=false;
   function finish(value){
    if(settled)return;settled=true;
    if(active===dismiss)active=null;
    document.removeEventListener('ntpure-settings-leave',dismiss);
    window.removeEventListener('pagehide',dismiss);
    if(box.open)box.close();box.remove();
    if(previous?.isConnected&&!previous.closest('[hidden],[inert]'))previous.focus({preventScroll:true});
    resolve(value);
   }
   const dismiss=()=>finish(false);active=dismiss;
   no.onclick=dismiss;yes.onclick=()=>finish(true);
   box.addEventListener('cancel',e=>{e.preventDefault();dismiss();});
   box.addEventListener('close',dismiss);
   box.onclick=e=>{if(e.target!==box)return;const r=box.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss();};
   document.addEventListener('ntpure-settings-leave',dismiss);
   window.addEventListener('pagehide',dismiss);
   try{box.showModal();}catch{dismiss();}
  });
 }
 // Keep selects as private state, using actual buttons for user interaction.
 function picker(select){
  const details=document.createElement('details');details.className='ntp-choice-picker';
  const summary=document.createElement('summary'),label=document.createElement('span'),choices=document.createElement('div');
  choices.className='ntp-choice-options';
  const aria=select.getAttribute('aria-label')||select.labels?.[0]?.textContent||'Choose option';
  summary.setAttribute('aria-label',aria);summary.append(label);details.append(summary,choices);
  select.hidden=true;select.after(details);
  function sync(){
   label.textContent=select.selectedOptions[0]?.textContent||'Choose option';
   choices.replaceChildren();
   for(const option of select.options){
    const button=document.createElement('button');button.type='button';button.textContent=option.textContent;
    button.disabled=option.disabled;button.setAttribute('aria-pressed',String(option.value===select.value));
    button.onclick=()=>{select.value=option.value;details.open=false;select.dispatchEvent(new Event('change',{bubbles:true}));summary.focus({preventScroll:true});};
    choices.append(button);
   }
   details.hidden=!select.options.length;
  }
  select.addEventListener('change',sync);
  details.addEventListener('toggle',()=>{if(details.open)details.scrollIntoView({block:'nearest'});});
  return {sync,close:()=>{details.open=false;}};
 }
 globalThis.NTPureMenuDialog={confirm,cancel,picker};
})();
