// M05-00d: desktop compatibility and native-resolution immersive Quest are distinct policies.
export function parseM04Stability(search='',userAgent=''){
 const p=new URLSearchParams(search),safe=p.get('safe')==='1',requestedPlatform=p.get('platform');
 const platform=requestedPlatform==='quest'||(requestedPlatform!=='web'&&/OculusBrowser|Meta Quest|\bQuest\b/i.test(userAgent))?'quest':'web';
 const compat=p.get('compat')==='1'||(platform==='web'&&p.get('compat')!=='0');
 const requested=p.get('quality'),quality=safe?'low':(['low','balanced','high'].includes(requested)?requested:'balanced');
 const high=quality==='high',low=quality==='low',native=platform==='quest';
 const sky=!safe&&!compat&&p.get('sky')!=='0',skyline=!safe&&!compat&&p.get('skyline')!=='0',atmosphere=!safe&&!compat&&p.get('atmosphere')!=='0';
 const atmosphereE=!safe&&p.get('atmosphere')!=='0'&&p.get('atmosphereE')!=='0'&&p.get('city')!=='legacy',analyticSky=atmosphereE&&p.get('sky')!=='0',airRefined=atmosphereE&&p.get('airgrade')!=='original';
 const cabinetLod=safe||compat?'reduced':(['reduced','full','dynamic'].includes(p.get('cabinetLod'))?p.get('cabinetLod'):high?'dynamic':'reduced');
 const proxyOnly=safe||compat||p.get('foliageLod')==='proxy';
 const skyHigh=sky&&(p.get('skyQuality')==='high'||(high&&p.get('skyQuality')!=='low'))&&!low;
 return Object.freeze({platform,safe,compat,quality,sky,skyline,atmosphere,atmosphereE,analyticSky,airRefined,cabinetLod,proxyOnly,debug:p.get('debug')==='1',
  starFaceSize:skyHigh?1024:512,noiseFaceSize:128,skyMipmaps:skyHigh,
  antialias:!low&&!compat&&p.get('msaa')!=='0',maxDpr:low?.85:native||high?1.5:1,maxWidth:low?1280:native||high?2560:1920,maxHeight:low?720:native||high?1440:1080,
  xrScale:safe?.7:1,nearSkyline:high&&!compat,plantBudget:low?22000:high?80000:55000,plantNear:low?2.75:high?5.5:4.5});
}
export function desktopPixelRatio(profile,width,height,deviceDpr=1){
 const positive=(n,f)=>Number.isFinite(n)&&n>0?n:f;
 return Math.min(positive(deviceDpr,1),profile.maxDpr,profile.maxWidth/positive(width,1),profile.maxHeight/positive(height,1));
}
export function perspectiveViewRay(x,y,p00,p11,p20,p21){return [(x+p20)/p00,(y+p21)/p11,-1];}
