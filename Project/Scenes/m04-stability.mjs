// M05-00: bounded, deterministic rendering profile; M03 ignores these settings.
export function parseM04Stability(search=''){
 const p=new URLSearchParams(search),safe=p.get('safe')==='1';
 const requested=p.get('quality'),quality=safe?'low':(['low','balanced','high'].includes(requested)?requested:'balanced');
 const high=quality==='high',low=quality==='low';
 const sky=!safe&&p.get('sky')!=='0',skyline=!safe&&p.get('skyline')!=='0',atmosphere=!safe&&p.get('atmosphere')!=='0';
 const skyHigh=sky&&(p.get('skyQuality')==='high'||(high&&p.get('skyQuality')!=='low'))&&!low;
 return Object.freeze({safe,quality,sky,skyline,atmosphere,debug:p.get('debug')==='1',
  starFaceSize:skyHigh?1024:512,noiseFaceSize:128,skyMipmaps:skyHigh,
  antialias:high,maxDpr:high?1.5:low?.85:1,maxWidth:high?2560:low?1280:1600,maxHeight:high?1440:low?720:900,
  xrScale:high?1:low?.7:.85,nearSkyline:high});
}
export function desktopPixelRatio(profile,width,height,deviceDpr=1){
 const positive=(n,f)=>Number.isFinite(n)&&n>0?n:f;
 return Math.min(positive(deviceDpr,1),profile.maxDpr,profile.maxWidth/positive(width,1),profile.maxHeight/positive(height,1));
}
export function perspectiveViewRay(x,y,p00,p11,p20,p21){return [(x+p20)/p00,(y+p21)/p11,-1];}
