(async()=>{
 const d=NTPureDestination;
 let url=d.APP;
 try{const s=await chrome.storage.local.get(d.KEY);url=d.newTab(s[d.KEY]);}catch{}
 document.getElementById('open-destination').href=url;
 location.replace(url);
})();
