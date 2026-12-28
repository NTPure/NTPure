/* Only consume the existing, normal-authorised display preference.
   Popup media queries can disagree with NTPure's hosted document in both
   normal and private browsing. Use its last resolved System appearance
   in either context; fall back to popup media only without a valid theme.
   Never request broader private/normal data. */
globalThis.NTPureToolbarAppearance=Object.freeze({
 create(){
  const root=document.documentElement,system=matchMedia('(prefers-color-scheme: light)');
  let value,revision=0;
  function apply(){
   const raw=value?.mode||value?.theme,mode=['system','dark','light'].includes(raw)?raw:'system';
   const effective=['dark','light'].includes(value?.theme)?value.theme:system.matches?'light':'dark';
   root.dataset.ntpureMenuTheme=mode==='system'?effective:mode;
   root.dataset.ntpureReduceEffects=String(value?.reduced===true);
  }
  const setRestricted=next=>{root.dataset.ntpureToolbarRestricted=String(next);apply();};
  if(system.addEventListener)system.addEventListener('change',apply);else system.addListener?.(apply);
  chrome.storage.onChanged?.addListener((changes,area)=>{
   if(area==='local'&&changes.ntpureToolbarAppearance){revision++;value=changes.ntpureToolbarAppearance.newValue;apply();}
  });
  return {setRestricted,async load(){
   const ticket=revision;
   try{const stored=await chrome.storage.local.get('ntpureToolbarAppearance');if(ticket===revision)value=stored.ntpureToolbarAppearance;}catch{}
   apply();
  }};
 },
 message(context){return context.incognito===true?'All NTPure menus are disabled in incognito mode.':'NTPure menus are unavailable because normal browsing cannot be verified.';}
});
