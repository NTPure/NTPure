/* Isolated-world scroll listener. No page text, form data or network requests. */
(()=>{
 if(globalThis.__ntpureScrollInstalled||chrome.extension?.inIncognitoContext||window!==window.top)return;
 globalThis.__ntpureScrollInstalled=true;
 let enabled=true,timer=0,dirty=false,restoring=false,lastURL=location.href,lastPosition=null,restoreTimers=[],lastScroller=null,stopRestore=null,dirtySince=0;
 const QUIET_MS=500,CHECKPOINT_MS=2400;
 const root=()=>document.scrollingElement||document.documentElement;
 const pathFor=(el,previous)=>{
  // Reuse a numeric path only if it still leads to the same element.
  // Moving/replacing a container in a dynamic page recomputes the path.
  if(previous?.length){
   let n=el;
   for(let i=previous.length-1;i>=0;i--){
    const parent=n?.parentElement;
    if(!parent||parent.children[previous[i]]!==n)break;
    n=parent;
    if(i===0&&n===document.documentElement)return previous;
   }
  }
  const path=[];while(el&&el!==document.documentElement&&el.parentElement){path.unshift(Array.prototype.indexOf.call(el.parentElement.children,el));el=el.parentElement;if(path.length>40)return [];}return el===document.documentElement?path:[];
 };
 const read=el=>{
  const r=root(),inner=el&&el!==r&&el!==document&&el!==window&&el.nodeType===1&&el.scrollHeight>el.clientHeight+8?el:null;
  const path=inner?pathFor(inner,lastPosition?.path):[];
  return {x:Math.max(0,scrollX),y:Math.max(0,scrollY),path,sx:path.length?Math.max(0,inner.scrollLeft):0,sy:path.length?Math.max(0,inner.scrollTop):0};
 };
 function flush(final=false){
  clearTimeout(timer);timer=0;
  if(!enabled||restoring||!dirty||!lastPosition)return;
  dirty=false;
  chrome.runtime.sendMessage({type:'sense-scroll-position-v1',url:lastURL,position:lastPosition,final}).then(r=>{if(r?.stop)stop();}).catch(()=>{});
 }
 function scroll(e){
  if(!enabled||restoring||document.visibilityState==='hidden')return;
  if(lastURL!==location.href){lastURL=location.href;lastScroller=null;dirty=false;clearTimeout(timer);}
  const target=e.target,r=root();
  let scroller=lastScroller?.deref()||null;
  if(target?.nodeType===1&&target!==r&&target.scrollHeight>target.clientHeight+8){
   // Do not keep a detached DOM subtree alive after the scroll event.
   if(scroller!==target)lastScroller=typeof WeakRef==='function'?new WeakRef(target):null;
   scroller=target;
  }else if(target===document||target===window||target===r||scroller?.isConnected===false){
   lastScroller=null;scroller=null;
  }
  lastPosition=read(scroller);
  // Coalesce here, before waking the worker or reading the history map.
  // Checkpoint sustained scrolling and flush on hide without waiting.
  const now=Date.now();
  if(!dirty||now<dirtySince)dirtySince=now;
  dirty=true;clearTimeout(timer);
  const remaining=CHECKPOINT_MS-(now-dirtySince);
  if(remaining<=0)flush(false);else timer=setTimeout(()=>flush(false),Math.min(QUIET_MS,remaining));
 }
 const hide=()=>{if(document.visibilityState==='hidden')flush(true);};
 const pagehide=()=>flush(true);
 document.addEventListener('scroll',scroll,{capture:true,passive:true});
 document.addEventListener('visibilitychange',hide);
 window.addEventListener('pagehide',pagehide);
 function restore(pos,url){
  if(!enabled||location.href!==url||document.visibilityState==='hidden')return false;
  stopRestore?.();clearTimeout(timer);dirty=false;restoring=true;
  const events=['pointerdown','touchstart','wheel','keydown'];
  const cancel=()=>{restoreTimers.forEach(clearTimeout);restoreTimers=[];restoring=false;for(const e of events)window.removeEventListener(e,cancel,true);stopRestore=null;};
  stopRestore=cancel;
  for(const e of events)window.addEventListener(e,cancel,{capture:true,passive:true});
  const apply=()=>{
   if(!enabled||location.href!==url||document.visibilityState==='hidden'){cancel();return;}
   window.scrollTo({left:pos.x,top:pos.y,behavior:'instant'});
   if(pos.path?.length){let n=document.documentElement;for(const i of pos.path)n=n?.children[i];if(n&&n.scrollHeight>n.clientHeight)n.scrollTo({left:pos.sx,top:pos.sy,behavior:'instant'});}
  };
  apply();
  for(const ms of [250,800,1800,3500])restoreTimers.push(setTimeout(apply,ms));
  restoreTimers.push(setTimeout(cancel,3700));
  return true;
 }
 function stop(){
  enabled=false;clearTimeout(timer);stopRestore?.();lastScroller=null;lastPosition=null;
  document.removeEventListener('scroll',scroll,true);document.removeEventListener('visibilitychange',hide);
  window.removeEventListener('pagehide',pagehide);chrome.runtime.onMessage.removeListener(message);
  delete globalThis.__ntpureScrollInstalled;
 }
 function message(m,s,reply){
  if(s.id!==chrome.runtime.id||s.tab)return;
  if(m?.type==='ntpure-stop-capture'){stop();reply({ok:true});return;}
  if(m?.type==='sense-scroll-restore-v1')reply({ok:restore(m.position,m.url)});
 }
 chrome.runtime.onMessage.addListener(message);
})();
