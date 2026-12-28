/* Scroll only the existing menu viewport, and only after a user expansion. */
globalThis.NTPureReveal=(element,heading=element?.firstElementChild,viewport=null)=>{
 if(!element||!heading||!element.isConnected)return;
 requestAnimationFrame(()=>{
  if(!element.isConnected||!element.getClientRects().length||element.closest('[hidden]')||(element.matches?.('details')&&!element.open))return;
  const scroller=viewport||document.scrollingElement;
  if(!scroller)return;
  const documentScroll=scroller===document.scrollingElement;
  const bounds=documentScroll?{top:0,bottom:document.documentElement.clientHeight}:scroller.getBoundingClientRect();
  const sticky=documentScroll?document.querySelector('.recall-header-bar'):null;
  const top=Math.max(bounds.top,sticky&&getComputedStyle(sticky).position==='sticky'?sticky.getBoundingClientRect().bottom:bounds.top)+4;
  const bottom=bounds.bottom-4,box=element.getBoundingClientRect(),head=heading.getBoundingClientRect();
  if(box.bottom<=bottom)return;
  // If the entire expanded section fits, reveal its bottom. For a taller
  // section reveal the beginning while keeping the heading accessible.
  const available=bottom-top;
  const delta=box.height<=available?box.bottom-bottom:Math.max(0,head.top-top);
  // A heading already above the viewport should not prevent a short
  // expansion below the viewport from scrolling into view.

  if(delta<=0)return;
  const reduced=document.documentElement.dataset.ntpureReduceEffects==='true'||matchMedia('(prefers-reduced-motion: reduce)').matches;
  scroller.scrollBy({top:delta,behavior:reduced?'instant':'smooth'});
 });
};
