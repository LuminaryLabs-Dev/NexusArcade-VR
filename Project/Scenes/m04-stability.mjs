// M05-00: bounded, deterministic rendering profile; M03 ignores these settings.
export function parseM04Stability(search=''){
 const p=new URLSearchParams(search),safe=p.get('safe')==='1',compat=p.get('compat')==='1';
 const requested=p.get('quality'),quality=safe?'low':(['low','balanced','high'].includes(requested)?requested:'balanced');
 const high=quality==='high',low=quality==='low';
 const sky=!safe&&!compat&&p.get('sky')!=='0',skyline=!safe&&!compat&&p.get('skyline')!=='0',atmosphere=!safe&&!compat&&p.get('atmosphere')!=='0';
 const cabinetLod=safe||compat?'reduced':(['reduced','full','dynamic'].includes(p.get('cabinetLod'))?p.get('cabinetLod'):high?'dynamic':'reduced');
 const proxyOnly=safe||compat||p.get('foliageLod')==='proxy';
 const skyHigh=sky&&(p.get('skyQuality')==='high'||(high&&p.get('skyQuality')!=='low'))&&!low;
 return Object.freeze({safe,compat,quality,sky,skyline,atmosphere,cabinetLod,proxyOnly,debug:p.get('debug')==='1',
  starFaceSize:skyHigh?1024:512,noiseFaceSize:128,skyMipmaps:skyHigh,
  antialias:!low&&!compat&&p.get('msaa')!=='0',maxDpr:low?.85:1.5,maxWidth:low?1280:2560,maxHeight:low?720:1440,
  xrScale:low?.7:1,nearSkyline:high,plantBudget:low?22000:high?80000:55000,plantNear:low?2.75:high?5.5:4.5});
}
export function desktopPixelRatio(profile,width,height,deviceDpr=1){
 const positive=(n,f)=>Number.isFinite(n)&&n>0?n:f;
 return Math.min(positive(deviceDpr,1),profile.maxDpr,profile.maxWidth/positive(width,1),profile.maxHeight/positive(height,1));
}
export function perspectiveViewRay(x,y,p00,p11,p20,p21){return [(x+p20)/p00,(y+p21)/p11,-1];}
