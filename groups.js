"use strict";
// Shared validation for layout preferences and backups, without background work.
const NTPureGroups = Object.freeze({
  max: 12,
  clean(value) {
    const result = [], seen = new Set(["general"]);
    for (const g of Array.isArray(value) ? value.slice(0, 11) : []) {
      if (!g || typeof g.id !== "string" || !/^g-[a-z0-9]{1,48}$/.test(g.id) || seen.has(g.id) || typeof g.name !== "string" || !g.name.trim()) continue;
      seen.add(g.id);
      result.push({id:g.id, name:g.name.trim().slice(0,30)});
    }
    return result;
  },
  // Prepare a group without persisting it. Both the normal settings control
  // and the bookmark importer use the existing name and group limits.
  draft(value, groups) {
    const name=String(value??"").trim(), existing=this.clean(groups);
    if(!name||name.length>30||existing.length>=this.max-1)return null;
    const id="g-"+Date.now().toString(36)+Math.random().toString(36).slice(2,10);
    if(existing.some(g=>g.id===id))return null;
    return {id,name};
  },
  list(value) { return [{id:"general",name:"General"}, ...this.clean(value)]; },
  id(site) { return typeof site?.groupId === "string" && /^g-[a-z0-9]{1,48}$/.test(site.groupId) ? {groupId:site.groupId} : {}; },
  groupOf(site, groups) { return this.list(groups).some(g=>g.id===site?.groupId) ? site.groupId : "general"; }
});
