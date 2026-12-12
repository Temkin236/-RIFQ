import { PREFS_KEY } from "./keys";

/**
 * Inline script run before first paint so language direction, theme, contrast and
 * text scale are correct immediately (no flash, no layout jump for screen magnifier users).
 * Kept dependency-free; must stay in sync with applyPrefsToDocument().
 */
export const PREFS_SCRIPT = `(function(){try{
var p=JSON.parse(localStorage.getItem(${JSON.stringify(PREFS_KEY)})||"{}");
var e=document.documentElement;
var l=["en","am","ar"].indexOf(p.lang)>=0?p.lang:"en";
e.lang=l;e.dir=l==="ar"?"rtl":"ltr";
var t=p.theme==="dark"||((!p.theme||p.theme==="system")&&matchMedia("(prefers-color-scheme: dark)").matches);
e.dataset.theme=t?"dark":"light";
e.dataset.contrast=p.contrast==="high"?"high":"normal";
e.dataset.motion=p.motion==="reduce"||p.motion==="full"?p.motion:"system";
e.dataset.spacing=p.spacing==="relaxed"||p.spacing==="loose"?p.spacing:"normal";
e.dataset.targets=p.largeTargets?"large":"normal";
e.dataset.simplified=p.simplified?"true":"false";
e.dataset.effects3d=p.effects3d===false?"false":"true";
e.dataset.mode=typeof p.mode==="string"?p.mode:"read";
if(typeof p.textScale==="number")e.style.setProperty("--font-scale",String(Math.min(1.6,Math.max(0.9,p.textScale))));
if(typeof p.arabicScale==="number")e.style.setProperty("--arabic-scale",String(Math.min(2,Math.max(0.8,p.arabicScale))));
}catch(_){}})();`;
