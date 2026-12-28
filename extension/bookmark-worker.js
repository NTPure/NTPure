/* Read only, after a user grants the optional bookmarks permission. */
function ntpureBookmarkSender(sender){
 return sender.id===chrome.runtime.id&&sender.frameId>0&&sender.url===chrome.runtime.getURL('bookmarks.html')&&sender.tab?.incognito===false&&NTPureDestination.isHome(sender.tab.url);
}
function ntpureFlattenBookmarks(tree){
 const entries=[],stack=[...tree].reverse().map(node=>({node,path:[],depth:0,container:""}));
 let count=0,size=0;
 while(stack.length){
  const {node,path,depth,container}=stack.pop();
  if(++count>50000)throw Error('Bookmark collection is too large to preview safely. Nothing was imported.');
  if(typeof node.url==='string'){
   const entry={name:node.title||'',url:node.url,path,container};
   size+=JSON.stringify(entry).length;if(size>8*1024*1024)throw Error('Bookmark collection is too large to preview safely. Nothing was imported.');
   entries.push(entry);
  }else if(Array.isArray(node.children)){
   // Root nodes do not represent a named folder; preserve all other path components.
   const collection=depth===1?(node.title||"Bookmarks"):container;
   const next=depth<=1||!node.title?path:[...path,node.title];
   if(depth>256)throw Error("Bookmark folder nesting exceeds the safe preview limit. Nothing was imported.");
   for(let i=node.children.length-1;i>=0;i--)stack.push({node:node.children[i],path:next,depth:depth+1,container:collection});
  }
 }
 return entries;
}
chrome.runtime.onMessage.addListener((m,sender,reply)=>{
 if(!['ntpure-bookmarks-authorise','ntpure-bookmarks-read'].includes(m?.type))return;
 if(!ntpureBookmarkSender(sender)){reply({ok:false,error:'Bookmark import is available only in normal NTPure tabs.'});return;}
 if(m.type==='ntpure-bookmarks-authorise'){reply({ok:true});return;}
 (async()=>{
  try{
   if(!chrome.bookmarks?.getTree||!await chrome.permissions.contains({permissions:['bookmarks']}))throw Error('Bookmark permission or browser support is unavailable.');
   const entries=ntpureFlattenBookmarks(await chrome.bookmarks.getTree());
   if(JSON.stringify(entries).length>8*1024*1024)throw Error('Bookmark collection is too large to preview safely. Nothing was imported.');
   reply({ok:true,entries});
  }catch(error){reply({ok:false,error:error.message||'Your browser could not read bookmarks.'});}
 })();return true;
});
