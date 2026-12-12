"use strict";
// Shared preference normalization for settings, backup and new tab.
function normalizeNtpPreferences(saved) {
  saved = saved && typeof saved === "object" ? saved : {};
  return {
    layoutStyle:saved.layoutStyle==="grouped"?"grouped":"standard",
    groups:NTPureGroups.clean(saved.groups),
    showClock: typeof saved.showClock === "boolean" ? saved.showClock : true,
    gridColumns: [4,5,6].includes(Number(saved.gridColumns)) ? Number(saved.gridColumns) : 4,
    gridRows: [1,2,3].includes(Number(saved.gridRows)) ? Number(saved.gridRows) : 2,
    gridBottomPosition: Number.isFinite(Number(saved.gridBottomPosition)) && Number(saved.gridBottomPosition)>=25 && Number(saved.gridBottomPosition)<=80 ? Number(saved.gridBottomPosition) : 80,
    iconSize: ((Object.hasOwn({small:38,medium:46,large:56},saved.iconSize)?{small:38,medium:46,large:56}[saved.iconSize]:0) || (Number(saved.iconSize)>=30 && Number(saved.iconSize)<=90 ? Number(saved.iconSize) : 46)),
    showLabels: typeof saved.showLabels === "boolean" ? saved.showLabels : true,
    glassSmoke: Math.max(0,Math.min(70,Number(saved.glassSmoke??25)||0)),
    glassShine: /^#[0-9a-f]{6}$/i.test(saved.glassShine||"") ? saved.glassShine : "#dce3eb",
    iconStyle: saved.iconStyle === "tiles" ? "adaptive" : ["floating","glass","adaptive"].includes(saved.iconStyle) ? saved.iconStyle : "floating",
pageCount: Number.isFinite(Number(saved.pageCount)) ? Math.max(1,Math.min(5,Math.round(Number(saved.pageCount)))) : 1,
gapX: Number.isFinite(Number(saved.gapX)) ? Math.max(0,Math.min(20,Math.round(Number(saved.gapX)))) : 4,
gapY: Number.isFinite(Number(saved.gapY)) ? Math.max(0,Math.min(40,Math.round(Number(saved.gapY)))) : 18,
clockSize: Number.isFinite(Number(saved.clockSize)) ? Math.max(24,Math.min(80,Math.round(Number(saved.clockSize)))) : 48,
wallZoom: Number.isFinite(Number(saved.wallZoom)) ? Math.max(0.000001,Math.min(300,Number(saved.wallZoom))) : 100,
wallX: Number.isFinite(Number(saved.wallX)) ? Math.max(0,Math.min(100,Number(saved.wallX))) : 50,
wallY: Number.isFinite(Number(saved.wallY)) ? Math.max(0,Math.min(100,Number(saved.wallY))) : 50,
backgroundColor: /^#[0-9a-f]{6}$/i.test(saved.backgroundColor || "") ? saved.backgroundColor : "#000000",
clockColor: /^#[0-9a-f]{6}$/i.test(saved.clockColor || "") ? saved.clockColor : "#ffffff",
cogSize: Number.isFinite(Number(saved.cogSize)) ? Math.max(12,Math.min(32,Math.round(Number(saved.cogSize)))) : 12,
cogColor: /^#[0-9a-f]{6}$/i.test(saved.cogColor || "") ? saved.cogColor : "#a0a0a0"
  };
}
