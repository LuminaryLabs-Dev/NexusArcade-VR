// Shared deterministic policy; no renderer or browser globals required.
export const FLOOR_CYCLE_SECONDS=300,FLOOR_FADE_SECONDS=12;
export const FLOOR_SHADER_IDS=Object.freeze([34,37,263,736]);
// The arcade inlay is a single flush annulus: tank exclusion at 3.08m,
// outside edge at 10.70m, inside the garden-rail centerline at 10.85m.
export const GLASS_FLOOR=Object.freeze({innerRadius:3.08,outerRadius:10.70,rimWidth:.11,minEdgeAA:.008,maxEdgeAA:.035,parallaxDepth:.065});
export function glassFloorMasks(radius,edgeAA=.012){
 if(!Number.isFinite(radius)||!Number.isFinite(edgeAA))throw Error('Invalid glass floor sample');
 const {innerRadius:i,outerRadius:o,rimWidth:w,minEdgeAA:min,maxEdgeAA:max}=GLASS_FLOOR;
 const a=Math.max(min,Math.min(max,edgeAA)),s=(lo,hi,x)=>{const t=Math.max(0,Math.min(1,(x-lo)/(hi-lo)));return t*t*(3-2*t);};
 const coverage=s(i,i+a,radius)*(1-s(o-a,o,radius));
 const glass=s(i+w,i+w+a,radius)*(1-s(o-w-a,o-w,radius));
 return {coverage,glass,rim:Math.max(0,coverage-glass)};
}
export function floorTimeline(seconds,count=FLOOR_SHADER_IDS.length){
 if(!Number.isFinite(seconds)||!Number.isSafeInteger(count)||count<2)throw Error('Invalid shader timeline');
 const t=Math.max(0,seconds),slot=Math.floor(t/FLOOR_CYCLE_SECONDS),phase=t%FLOOR_CYCLE_SECONDS;
 const x=Math.max(0,Math.min(1,(phase-(FLOOR_CYCLE_SECONDS-FLOOR_FADE_SECONDS))/FLOOR_FADE_SECONDS));
 return {current:slot%count,next:(slot+1)%count,blend:x*x*(3-2*x),phase};
}
const signTypes={
 'NXA-000001':['ACTION RPG','#f06a8d'],'NXA-000002':['ARTILLERY','#70d7fa'],'NXA-000003':['STEALTH','#ffe072'],'NXA-000004':['PUZZLE','#a692ff'],
 'NXA-000005':['ROGUELITE','#eb79c0'],'NXA-000006':['FIGHTER','#ff9461'],'NXA-000007':['SHOOTER','#6cf3e3'],'NXA-000008':['DRIVING','#ffbe6e'],
 'NXA-000009':['SURVIVAL','#6daaff'],'NXA-000010':['HORROR','#ff526d'],'NXA-000011':['ROUTING','#7ec5ff'],'NXA-000013':['ADVENTURE','#e6a377'],
 'NXA-000014':['MUSIC','#ec83f6'],'NXA-000015':['TIME MGMT','#ffc88a'],'NXA-000016':['FLIGHT RESCUE','#81e9d1'],'NXA-000017':['ALL GAMES','#d1eaff']
};
export function genreSign(c){const [genre,color]=signTypes[c.id]??['ARCADE','#86eaff'];return {id:c.id,title:c.id==='NXA-000017'?'NEXUS LIBRARY':c.title,genre,color};}
export function signPlacement(c){const [x,,z]=c.position,yaw=c.rotation;return {x:x-Math.sin(yaw)*.28,y:2.55,z:z-Math.cos(yaw)*.28,yaw};}
export function visualProfile(search='',platform='web',quality='balanced',safe=false){
 const p=new URLSearchParams(search),all=!safe&&p.get('features')!=='0',quest=platform==='quest',low=quality==='low';
 const floor=all&&p.get('floor')!=='0';
 return Object.freeze({signs:all&&p.get('signs')!=='0',floor,grate:floor&&p.get('grate')!=='0',clouds:all&&p.get('clouds')!=='0',
 floorSize:low?256:quest?512:384,floorHz:low?8:quest?15:12,
 cloudBanks:low?2:quest?4:3,cloudSlices:low?4:quest?8:5});
}
export function cloudBankAt(index,seconds){
 const phase=index*2.3999632297+seconds*(.0032+index*.00035),radius=35+index*11,rx=13+index*2.8;
 return {x:Math.cos(phase)*radius,z:Math.sin(phase)*radius,y:4+index*2+1.2*Math.sin(seconds*.011+index),rx,ry:4.6+index*.55};
}
const smooth=(a,b,v)=>{const u=Math.max(0,Math.min(1,(v-a)/(b-a)));return u*u*(3-2*u);};
// Encode the height and a conservative soft footprint of solid city objects.
// The roof exclusion is separately analytic in the volume shader.
export function bakeCloudObstacles(bounds,size=128,extent=128,heightRange=[-48,64]){
 const [heightMin,heightMax]=heightRange,heightSpan=heightMax-heightMin;if(!Number.isFinite(heightMin)||!Number.isFinite(heightMax)||heightSpan<=0)throw Error('Invalid cloud height range');
 if(!Number.isInteger(size)||size<8||size>256||!(extent>0))throw Error('Invalid obstacle map dimensions');
 const rgba=new Uint8Array(size*size*4),margin=3;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const px=((x+.5)/size*2-1)*extent,pz=((y+.5)/size*2-1)*extent;
  let top=heightMin,opacity=0;
  for(const b of bounds){
   if(!Array.isArray(b.min)||!Array.isArray(b.max)||b.min.length!==3||b.max.length!==3||!b.min.every(Number.isFinite)||!b.max.every(Number.isFinite))continue;
   const dx=Math.max(b.min[0]-px,px-b.max[0],0),dz=Math.max(b.min[2]-pz,pz-b.max[2],0),d=Math.hypot(dx,dz);
   if(d>=margin)continue;top=Math.max(top,b.max[1]);opacity=Math.max(opacity,1-smooth(0,margin,d));
  }
  const i=4*(y*size+x);rgba[i]=Math.round(Math.max(0,Math.min(1,(top-heightMin)/heightSpan))*255);rgba[i+1]=Math.round(opacity*255);rgba[i+2]=0;rgba[i+3]=255;
 }
 return {size,extent,rgba,heightMin,heightSpan};
}
export function cloudNoise(size=64){
 const data=new Uint8Array(size*size*4);
 const hash=(x,y,n)=>{let h=Math.imul((x%n+n)%n+1,374761393)^Math.imul((y%n+n)%n+1,668265263);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;};
 const noise=(x,y,n)=>{const ix=Math.floor(x),iy=Math.floor(y),u=smooth(0,1,x-ix),v=smooth(0,1,y-iy);const a=hash(ix,iy,n)*(1-u)+hash(ix+1,iy,n)*u,b=hash(ix,iy+1,n)*(1-u)+hash(ix+1,iy+1,n)*u;return a*(1-v)+b*v;};
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const n=.60*noise(x*4/size,y*4/size,4)+.28*noise(x*8/size+2,y*8/size+3,8)+.12*noise(x*16/size+4,y*16/size+1,16);const i=4*(y*size+x);data[i]=data[i+1]=data[i+2]=Math.round(n*255);data[i+3]=255;}
 return data;
}
