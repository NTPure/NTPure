// Accept only the dashboard's known views and optional appearance parameter.
function validDashboardURL(raw){
 const base=chrome.runtime.getURL('dashboard.html');
 return ['', '?theme=dark', '?theme=light', '?theme=dark&reduced=true', '?theme=dark&reduced=false', '?theme=light&reduced=true', '?theme=light&reduced=false'].some(query=>['','#settings','#tab','#recall'].some(hash=>raw===base+query+hash));
}
function authorisedDashboard(sender){
 try{
  const tab=new URL(sender.tab.url);
  return sender.id===chrome.runtime.id&&sender.frameId>0&&validDashboardURL(sender.url)&&sender.tab.incognito===false&&NTPureDestination.isHome(tab.href);
 }catch{return false;}
}
/* Authorise only extension frames inside the official, non-private NTPure page. */
chrome.runtime.onMessage.addListener((message,sender,reply)=>{
 if(message!=='sense-widget-authorise-v1')return;
 const allowed=authorisedDashboard(sender);
 reply(allowed?{allowed:true,origin:new URL(sender.tab.url).origin}:{allowed:false});
});
