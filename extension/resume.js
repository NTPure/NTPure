/* Optional, bounded recent-page memory. Only called for regular active tabs. */
globalThis.SenseResume=(()=>{
 const MAX_AGE=14*86400000,MAX_PAGES=200,MAX_URL=4096;
 const safeHost=h=>typeof h==='string'&&/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(h)&&h.length<=253;
 const key=host=>host.toLowerCase().replace(/^www\./,'');
 // Match explicit credential and account-verification routes, not arbitrary
 // words within articles or opaque IDs in otherwise legitimate page URLs.
 const normalizedKey=value=>value.toLowerCase().replace(/[-_.\s]/g,'');
 const verificationRoutes=new Set(['verifyemail','emailverify','emailverification','confirmemail','emailconfirm','emailconfirmation','verifyaccount','accountverify','accountverification','confirmaccount','accountconfirm','accountconfirmation','activateaccount','accountactivation','verifyidentity','identityverification','resetpassword','passwordreset','forgotpassword','recoverpassword','magiclink','onetimelink','otp','onetimepassword','twofactor','twofactorauthentication','2fa','mfa','accountregister','accountregistration','registeraccount','createaccount','accountcreate']);
 const verificationKeys=new Set(['verification','verificationcode','verifycode','confirmationcode','confirmcode','activationcode','emailcode','otp','onetimepassword','magiclink','magiclinkcode','2facode','mfacode']);
 function sensitiveKey(k){
  return /(?:token|password|passwd|secret|session|credential|authorization|assertion|api[_-]?key|^code$|^state$|^samlresponse$|^sig(?:nature)?$)/i.test(k)||verificationKeys.has(normalizedKey(k));
 }
 function verificationPath(path){
  const parts=path.split('/').filter(Boolean).map(part=>normalizedKey(part.replace(/\.(?:html?|php|aspx?|jsp)$/i,'')));
  return parts.some((part,i)=>verificationRoutes.has(part)||(i+1<parts.length&&verificationRoutes.has(part+parts[i+1])));
 }
 function sensitivePath(path){
  return /(?:^|\/)(?:log[-_]?in|sign[-_]?in|sign[-_]?up|oauth2?|authorize|auth|checkout|payments?|password|reset-password|callback)(?:\/|\.|$)/i.test(path)||verificationPath(path);
 }
 function pageURL(raw){
  if(typeof raw!=='string'||raw.length>MAX_URL)return null;
  try{
   const u=new URL(raw);
   if(!['http:','https:'].includes(u.protocol)||u.username||u.password||!safeHost(u.hostname))return null;
   if(['ntpure.app','www.ntpure.app'].includes(u.hostname))return null;
   // A home shortcut is not a resume target. Keep the meaningful page instead.
   if(u.pathname==='/'&&!u.search&&!u.hash)return null;
   // Avoid common log-in, payment and credential-bearing destinations.
   if(sensitivePath(decodeURIComponent(u.pathname)))return null;
   for(const k of u.searchParams.keys())if(sensitiveKey(k))return null;
   const hash=decodeURIComponent(u.hash);
   // Single-page apps can put the route after # or #!. Inspect the decoded
   // path, not arbitrary query values; preserve the original URL for reopening.
   if(hash&&sensitivePath(hash.slice(1).replace(/^!/,'').split(/[?&#]/,1)[0].replace(/;[^/]*/g,'')))return null;
   if(/(?:token|password|secret|session|credential|authorization|code)=/i.test(hash))return null;
   for(const match of hash.matchAll(/(?:^|[?#&;])([^=&#;?]+)=/g))if(sensitiveKey(match[1]))return null;
   return u;
  }catch{return null;}
 }
 // Ignore only well-known campaign identifiers; preserve variant, size, colour,
 // fragments, functional query parameters and the original address for reopening.
 function legacyIdentityURL(u){
  let remove;
  for(const k of u.searchParams.keys())if(/^(utm_[a-z0-9_]+|fbclid|gclid|dclid|msclkid|gbraid|wbraid)$/i.test(k))(remove??=[]).push(k);
  if(remove)for(const k of remove)u.searchParams.delete(k);
  return u.href;
 }
 // Amazon product ASIN identifies the selected catalogue item. Only remove
 // known presentation/share parameters on explicit product URLs.
 function amazonProduct(u){
  if(!u||!/(?:^|\.)amazon\.(?:co\.uk|com|de|fr|it|es|ca|com\.au|co\.jp|in|nl|se|pl|com\.be|com\.mx|com\.br|sg|ae|sa|com\.tr)$/i.test(u.hostname))return '';
  return u.pathname.match(/(?:\/dp\/|\/gp\/product\/)([A-Z0-9]{10})(?:\/|$)/i)?.[1].toUpperCase()||'';
 }
 function canonicalIdentity(u,old){
  // Only explicit Facebook video IDs; never infer identity from opaque share tokens.
  if(/^(?:www\.|m\.|mbasic\.|web\.)?facebook\.com$/i.test(u.hostname)&&!u.hash){
   const reel=u.pathname.match(/^\/reels?\/(\d+)\/?$/i),video=u.pathname.match(/^\/(?:[^/]+\/)?videos\/(\d+)\/?$/i);
   const watch=/^\/watch\/?$/i.test(u.pathname)||u.pathname==='/video.php';
   const id=reel?.[1]||video?.[1]||(watch?u.searchParams.get('v'):'');
   if(id&&/^\d+$/.test(id)&&[...u.searchParams.keys()].every(k=>/^(?:v|mibextid|ref|refsrc|rdid|__tn__|__cft__\[0\]|sfnsn)$/i.test(k))&&u.searchParams.getAll('v').every(value=>value===id))return 'https://www.facebook.com/watch/?v='+id;
  }
  const asin=amazonProduct(u);if(!asin)return old;
  u.pathname='/dp/'+asin;
  for(const k of [...u.searchParams.keys()])if(/^(?:lv|psc|th|newPreview|social_share|channelId|plpRedirect|ref_|ref|tag|linkCode|creative|creativeASIN|ascsubtag)$/i.test(k))u.searchParams.delete(k);
  return u.href;
 }
 function identity(raw){
  const u=pageURL(raw);if(!u)return null;
  return canonicalIdentity(u,legacyIdentityURL(u));
 }
 function variantText(value){
  if(typeof value!=='string')return '';
  const s=value.trim().replace(/\s+/g,' ');
  return s.length<=48&&/^[\p{L}\p{N} .&/+()-]+$/u.test(s)?s:'';
 }
 function product(raw){
  const u=pageURL(raw);if(!u)return {};
  let colour='',size='';
  for(const [k,v] of u.searchParams){
   if(/^(color|colour|selectedcolor|selectedcolour)$/i.test(k)&&/\p{L}/u.test(v))colour=variantText(v);
   if(/^(size|selectedsize)$/i.test(k))size=variantText(v);
  }
  return {colour,size};
 }
 function cleanProduct(p){
  const colour=variantText(p?.colour),size=variantText(p?.size);
  return {...(colour?{colour}:{}),...(size?{size}:{})};
 }
 function fresh(entry,now){return !!entry&&Number.isFinite(entry.at)&&(entry.pinned===true||(entry.at<=now+60000&&now-entry.at<MAX_AGE));}
 function valid(entry,now=Date.now()){return fresh(entry,now)&&!!pageURL(entry.url);}
 // Pins are exempt from both expiry and the ordinary history cap.
 function cap(pages){const out={};let count=0;for(const [id,p] of Object.entries(pages)){if(p.pinned===true||count<MAX_PAGES){out[id]=p;if(p.pinned!==true)count++;}}return out;}
 function prune(pages,now=Date.now()){
  const out={};let last=Infinity,ordered=true;
  for(let [k,p] of Object.entries(pages||{})){
   if(!fresh(p,now))continue;
   const u=pageURL(p.url);if(!u)continue;
   const host=key(u.hostname),legacy=legacyIdentityURL(u),id=canonicalIdentity(u,legacy);
   // RC21 accepted a conflicting repeated Facebook v parameter. Recover its
   // original stored URL under the conservative new identity, not the old key.
   const oldWatch=k==='https://www.facebook.com/watch/?v='+u.searchParams.get('v')&&/^(?:www\.|m\.|mbasic\.|web\.)?facebook\.com$/i.test(u.hostname)&&u.searchParams.getAll('v').length>1;
   if(k!==p.url&&k!==id&&k!==legacy&&host!==k&&!oldWatch)continue;
   if(p.pinned===true&&p.at>now+60000)p={...p,at:now};
   if(p.at>last)ordered=false;last=p.at;
   const old=out[id];if(!old){out[id]=p;continue;}
   const [newer,older]=p.at>old.at?[p,old]:[old,p];
   out[id]={...newer,...(older.pinned===true?{pinned:true}:{}),...(!newer.title&&older.title?{title:older.title}:{}),...(!newer.position&&older.position?{position:older.position}:{}),...(!newer.product&&older.product?{product:older.product}:{})};
   if(p.at>old.at)ordered=false;
  }
  return cap(ordered?out:Object.fromEntries(Object.entries(out).sort((a,b)=>b[1].at-a[1].at)));
 }
 function rememberPruned(pages,tab,now=Date.now()){
  const u=pageURL(tab?.url),url=u?.href,id=u&&tab.incognito===false?canonicalIdentity(u,legacyIdentityURL(u)):null;
  const prev=id&&Object.hasOwn(pages,id)&&(pages[id].pinned===true||now-pages[id].at<MAX_AGE)?pages[id]:null;
  const update=id&&(!prev||prev.at<=now);
  const title=update?((tab.status==='complete'&&typeof tab.title==='string'?tab.title.trim().slice(0,160):'')||prev?.title||''):'';
  const entry=update?{url,title,at:now,...(prev?.pinned===true?{pinned:true}:{}),...(detailKey(prev)?{slot:prev.slot}:{}),...(prev?.position?{position:prev.position}:{}),...(prev?.product?{product:prev.product}:{})}:null;
  const out={};let inserted=false;
  for(const [k,p] of Object.entries(pages)){
   // A queued older navigation must not discard a newer stored visit.
   if(!p||!Number.isFinite(p.at)||(p.pinned!==true&&now-p.at>=MAX_AGE))continue;
   if(update&&!inserted&&(p.at<now||k===id)){out[id]=entry;inserted=true;}
   if(update&&k===id)continue;out[k]=p;
  }
  if(update&&!inserted)out[id]=entry;
  return cap(out);
 }
 // Both maps come from the same storage snapshot. Compare shared entries
 // directly; serialise only entries that actually changed.
 function samePages(a,b){
  const keys=Object.keys(a),other=Object.keys(b);
  if(keys.length!==other.length)return false;
  for(let i=0;i<keys.length;i++){
   const k=keys[i];if(k!==other[i])return false;
   if(a[k]!==b[k]&&JSON.stringify(a[k])!==JSON.stringify(b[k]))return false;
  }
  return true;
 }
 function suggestions(pages,now=Date.now()){
  return Object.values(prune(pages,now))
   .map(p=>{const host=pageURL(p.url).hostname;return {host,label:key(host),...p};});
 }
 function label(entry,title=displayTitle(entry)){
  const variant={...product(entry.url),...cleanProduct(entry.product)};
  const normalize=s=>s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const normTitle=normalize(title),colour=variant.colour&&normalize(variant.colour),size=variant.size&&normalize('Size '+variant.size);
  const leadingColour=colour&&(normTitle===colour||normTitle.startsWith(colour+' '));
  const existingSize=size&&(' '+normTitle+' ').includes(' '+size+' ');
  const prefix=[!leadingColour&&variant.colour,!existingSize&&variant.size&&'Size '+variant.size].filter(Boolean).join(' · ');
  if(prefix)return prefix+' — '+title;
  if(variant.colour||variant.size)return title;
  try{const u=new URL(entry.url),v=u.searchParams.get('variant');if(v&&/^[a-z0-9_-]{1,48}$/i.test(v))return (opaquePart(v)?'Selected variant':'Variant '+v)+' — '+title;}catch{}
  return title;
 }
 // Display-only cleanup: preserve the stored title and navigation URL.
 function tidyTitle(title,u){
  if(!u)return title;
  const host=key(u.hostname);
  const facebook=/(^|\.)facebook\.com$/.test(host),reddit=/(^|\.)reddit\.com$/.test(host);
  if(facebook||reddit){
   title=title.replace(/\s+[-|·–—]\s+(?:Facebook|Reddit)$/i,'');
   if(facebook)title=title.replace(/\s+(?:#[\p{L}\p{N}_]+\s*)+$/u,'').trim()||title;
   if(reddit){const user=u.pathname.match(/^\/(?:user|u)\/([^/]+)/i);if(user&&title.includes('(u/'+user[1]+')'))title='u/'+user[1];}
  }
  if(/(^|\.)pahe\.[a-z.]+$/.test(host))title=title.replace(/(\(\d{4}\))\s+(?:WEB[- .]?DL|WEBRip|BluRay|HDRip|HDTV)\b.*$/i,'$1');
  if(/(^|\.)bbc\.(?:co\.uk|com)$/.test(host))title=title.replace(/\s*[-–—]\s*BBC(?: Sport| News)?$/i,'').replace(/^Football\s*[-–—]\s*latest news today, results.*$/i,'Football news & results');
  if(host==='github.com'){
   const parts=u.pathname.split('/').filter(Boolean);
   const owner=parts[0],repo=parts[1];
   title=title.replace(/\s+[·|–—]\s+GitHub$/i,'');
   if(owner&&repo){
    const full=owner+'/'+repo;
    const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    const ref=escape(full);
    if(parts[2]==='issues'&&parts.length===3&&/^Issues\s+·\s+/i.test(title))return repo+' issues';
    if(/^Deleting\s+/i.test(title))title=title.replace(new RegExp('^Deleting '+ref+'(?=\\s|$)','i'),'Deleting '+repo);
    else if(/^Upload files\s+·\s+/i.test(title))title=title.replace(new RegExp('^Upload files\\s+·\\s+'+ref+'$','i'),'Upload files — '+repo);
    else if(parts[2]==='issues'&&/^\d+$/.test(parts[3]||''))title=title.replace(new RegExp('\\s+·\\s+Issue #'+parts[3]+'\\s+·\\s+'+ref+'$','i'),' · #'+parts[3]);
    else if(parts[2]==='tree'||parts[2]==='blob')title=title.replace(new RegExp('\\s+·\\s+'+ref+'$','i'),'').replace(/\s+at\s+main$/i,'');
    else if(parts.length===2&&title.toLowerCase().startsWith(full.toLowerCase()+':'))title=repo;
   }
  }
  return stripBrand(title,u);
 }
 // Display-only keys: never use these to merge, rewrite or reopen URLs.
 const displayKey=value=>String(value||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const brandKey=value=>displayKey(String(value||'').replace(/^www\./i,'').replace(/^the\s+/i,''));
 function brandMatches(text,u){
  if(!u)return false;
  const host=key(u.hostname),parts=host.split('.');
  const compound=parts.length>2&&/^(co|org|ac|gov|net|com|edu)$/.test(parts.at(-2))&&parts.at(-1).length===2;
  const domain=parts.slice(compound?-3:-2).join('.');
  const friendly=typeof name==='function'?name(host):parts.at(compound?-3:-2);
  const candidate=brandKey(text);
  return !!candidate&&[host,domain,friendly].some(v=>v&&brandKey(v)===candidate);
 }
 function stripBrand(title,u){
  // Only trim delimiter-separated segments exactly matching the current site's
  // own brand/domain. Never strip a meaningful sentence or another brand.
  let result=title;
  const separator=/\s*(?:[|·–—])\s*|\s+-\s+/u;
  while(true){
   const first=result.match(separator);
   if(!first||!brandMatches(result.slice(0,first.index),u))break;
   const rest=result.slice(first.index+first[0].length).trim();
   if(!rest)break;result=rest;
  }
  while(true){
   const separations=[...result.matchAll(/\s*(?:[|·–—])\s*|\s+-\s+/gu)],last=separations.at(-1);
   if(!last||!brandMatches(result.slice(last.index+last[0].length),u))break;
   const rest=result.slice(0,last.index).trim();
   if(!rest)break;result=rest;
  }
  // A generic breadcrumb carries no extra information when the neighbouring
  // URL explicitly confirms both the page and its category.
  const pieces=result.split(separator),parts=u.pathname.split('/').filter(Boolean);
  if(pieces.length===2&&parts.length>=2){
   const section=formatPart(parts.at(-2)),page=formatPart(parts.at(-1));
   if(/^(games|news|products|shop|articles|pages|posts)$/i.test(pieces[1])&&displayKey(pieces[1])===displayKey(section)&&displayKey(pieces[0])===displayKey(page))result=pieces[0];
  }
  return result;
 }
 const uuidPattern=/^[0-9a-f]{8}[-_ ][0-9a-f]{4}[-_ ][0-9a-f]{4}[-_ ][0-9a-f]{4}[-_ ][0-9a-f]{12}$/i;
 function opaquePart(value){
  const s=String(value||'').trim();
  return uuidPattern.test(s)||/^\d{8,}$/.test(s)||/^[0-9a-f]{12,}$/i.test(s)||/^[A-Z]{10,}$/.test(s)||
   (/^[a-z0-9_-]{16,}$/i.test(s)&&!/[-_]/.test(s)&&/[a-z]/i.test(s)&&/\d/.test(s))||
   (/^[A-Za-z0-9_-]{20,}$/.test(s)&&/[A-Z]/.test(s)&&/[a-z]/.test(s)&&/\d/.test(s))||
   /^[A-Za-z0-9_-]{24,}\.[A-Za-z0-9_-]{12,}(?:\.[A-Za-z0-9_-]+)?$/.test(s);
 }
 function decodedPart(value){try{return decodeURIComponent(value||'').trim();}catch{return '';}}
 function formatPart(raw){
  let part=decodedPart(raw);
  if(!part||opaquePart(part)||/^\d+$/.test(part))return '';
  // A human-readable slug followed by a UUID may still contain useful words.
  part=part.replace(/[-_][0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,'');
  if(!part||opaquePart(part)||/[@%?#=&\/\u0000-\u001f\u007f]/u.test(part))return '';
  part=part.replace(/\.(?:html?|php|aspx?|jsp)$/i,'').replace(/[_-]+/g,' ').replace(/([a-z\d])([A-Z])/g,'$1 $2').replace(/\s+/g,' ').trim();
  if(!part||!/^([\p{L}\p{N} .&()+’']+)$/u.test(part)||/^(index|home|default)$/i.test(part))return '';
  return part.replace(/^\p{L}/u,c=>c.toUpperCase());
 }
 function shorten(title,max=58){
  if(title.length<=max)return title;
  const cut=title.slice(0,max-3),space=cut.lastIndexOf(' ');
  return cut.slice(0,space>=Math.floor(max/2)?space:max-3).trim()+'…';
 }
 // A browser-supplied readable title is preferred. Generic titles and raw
 // URL/path/ID titles fall back to safe, local route labels instead.
 function displayTitle(entry){
  const u=pageURL(entry.url);
  if(!u)return 'Last visited page';
  const asin=amazonProduct(u);
  let title=typeof entry.title==='string'?entry.title.trim().replace(/\s+/g,' '):'';
  if(!title||title===u.pathname||title===entry.url||/^(?:https?:\/\/|\/|(?:www\.)?[a-z0-9.-]+\.[a-z]{2,}\/)/i.test(title)||uuidPattern.test(title)||(/^\S+$/.test(title)&&opaquePart(title)&&/\d/.test(title)))return asin?'Product '+asin:fallback(entry);
  if(asin)title=title.replace(/^Amazon\.[^:]+:\s*/i,'').replace(/\s*[:|–—-]\s*Amazon\.[^|]+$/i,'');
  title=tidyTitle(title,u)||title;
  if(brandMatches(title,u)||/^(untitled|new tab|loading(?:…|\.\.\.)?|home)$/i.test(title))return asin?'Product '+asin:fallback(entry);
  return title;
 }
 function compactTitle(entry){
  const title=displayTitle(entry);
  if(title.length<=58)return title;
  const first=title.split(/\s+[|–—]\s+/)[0];
  return first.length>=20&&first.length<=57?first+'…':shorten(title);
 }
 function compactLabel(entry){return label(entry,compactTitle(entry));}
 function queryHint(u){
  const hints=[];
  for(const [key,label,max] of [['page','Page',7],['draw','Draw',7],['year','Year',4]]){
   const values=u.searchParams.getAll(key);
   if(values.length===1&&/^\d+$/.test(values[0])&&values[0].length<=max&&Number(values[0])>0&&(key!=='year'||/^\d{4}$/.test(values[0])))hints.push(label+' '+values[0]);
  }
  const dates=u.searchParams.getAll('date');
  if(dates.length===1&&/^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/.test(dates[0]))hints.push(dates[0]);
  return hints.join(' · ');
 }
 function distinguish(entry,knownLabel){
  try{
   const u=pageURL(entry.url);if(!u)return '';
   const asin=amazonProduct(u);if(asin)return 'Product '+asin;
   const variant=u.searchParams.get('variant');
   if(variant&&/^[a-z0-9_-]{1,48}$/i.test(variant)&&!opaquePart(variant))return 'Variant '+variant;
   const query=queryHint(u);if(query)return query;
   const parts=u.pathname.split('/').filter(Boolean),last=parts.at(-1)||'';
   if(key(u.hostname)==='github.com'&&/^\d{1,8}$/.test(last)){
    if((knownLabel??compactLabel(entry)).includes('#'+last))return '';
    if(parts.at(-2)==='issues')return 'Issue #'+last;
    if(parts.at(-2)==='pull')return 'Pull request #'+last;
   }
   let segment=formatPart(u.pathname.split('/').filter(Boolean).at(-1));
   // Do not repeat the visible title as its own description.
   const label=knownLabel??compactLabel(entry);
   if(displayKey(segment)===displayKey(label))segment='';
   return shorten(segment,36);
  }catch{return '';}
 }
 function fallback(entry){
  try{
   const u=pageURL(entry.url);if(!u)return 'Last visited page';
   const host=key(u.hostname),parts=u.pathname.split('/').filter(Boolean),last=parts.at(-1)||'';
   if(/(^|\.)facebook\.com$/.test(host)){if(/^\/share\/r\//.test(u.pathname))return 'Shared reel';if(/^\/share\/v\//.test(u.pathname))return 'Shared video';if(/^\/reels?\//.test(u.pathname))return 'Reel';if(parts.includes('posts'))return 'Facebook post';}
   if(/(^|\.)reddit\.com$/.test(host)){const sub=u.pathname.match(/^\/r\/([^/]+)\/comments\//);if(sub)return 'r/'+sub[1]+' discussion';if(/^\/(?:message|inbox)(?:\/|$)/.test(u.pathname))return 'Inbox';}
   if(host==='github.com'&&/^\d+$/.test(last)){if(parts.at(-2)==='issues')return 'Issue #'+last;if(parts.at(-2)==='pull')return 'Pull request #'+last;}
   const formatted=formatPart(last);
   if(formatted)return shorten(formatted);
   if((/^(?:www\.)?perplexity\.ai$/.test(host)&&/^(?:search|thread|chat)$/.test(parts[0]||''))||
      (/^(?:chatgpt\.com|chat\.openai\.com)$/.test(host)&&parts.includes('c'))||
      (host==='claude.ai'&&parts[0]==='chat'))return 'Conversation';
   const categories={article:'Article',articles:'Article',post:'Post',posts:'Post',video:'Video',videos:'Video',product:'Product',products:'Product',document:'Document',documents:'Document'};
   const category=parts.at(-2);
   return Object.hasOwn(categories,category)?categories[category]:'Last visited page';
  }catch{return 'Last visited page';}
 }
 const detailPrefix='recallDetail:';
 function detailKey(page){return Number.isSafeInteger(page?.slot)&&page.slot>0?detailPrefix+page.slot:null;}
 async function withDetails(pages={}){
  const keys=Object.values(pages).map(detailKey).filter(Boolean);
  if(!keys.length)return pages;
  const details=await chrome.storage.local.get(keys);
  return Object.fromEntries(Object.entries(pages).map(([id,page])=>{
   const data=details[detailKey(page)];
   return [id,data?{...page,position:data.position,product:data.product}:page];
  }));
 }
 return {hostKey:key,detailKey,detailPrefix,withDetails,rememberPruned,samePages,prune,suggestions,valid,pageURL,label,identity,cleanProduct,fallback,distinguish,compactLabel,displayKey};
})();
