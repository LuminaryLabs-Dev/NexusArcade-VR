// World-space architectural grate and bounded optical underlight policy.
export const GRATE=Object.freeze({height:.025,pitch:.24,barWidth:.045,spokes:192,segments:160,glow:.18,spill:.24,spillHeight:1.65});
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const fract=x=>x-Math.floor(x);
export function gratePattern(x,z,glass,footprint=.002){
 if(![x,z,footprint].every(Number.isFinite)||footprint<0)throw Error('Invalid grate sample');
 const r=Math.hypot(x,z),i=glass.innerRadius,o=glass.outerRadius,w=glass.rimWidth;
 if(r<i||r>o)return {inside:false,frame:0,metal:0,edge:0,unresolved:0};
 const half=GRATE.barWidth*.5,aa=Math.max(.001,Math.min(half*.9,footprint*.5)),arc=Math.max(r,.001)*2*Math.PI/GRATE.spokes;
 const ring=Math.abs(fract(r/GRATE.pitch+.5)-.5)*GRATE.pitch;
 const spoke=Math.abs(fract(Math.atan2(z,x)*GRATE.spokes/(2*Math.PI)+.5)-.5)*arc;
 const d=Math.min(ring,spoke),frame=1-smooth(w-aa,w+aa,Math.min(r-i,o-r));
 const metal=Math.max(frame,1-smooth(half-aa,half+aa,d));
 return {inside:true,frame,metal,edge:(1-frame)*smooth(half*.35,half,d)*(1-smooth(half,half+aa,d)),unresolved:smooth(.035,.12,footprint)};
}
export function underlightSignal(rgb,ready=1){
 if(rgb.length!==3||!rgb.every(Number.isFinite)||!Number.isFinite(ready))throw Error('Invalid underlight signal');
 const linear=rgb.map(x=>Math.pow(Math.max(0,Math.min(1,x)),2.2));
 const luma=linear[0]*.2126+linear[1]*.7152+linear[2]*.0722;
 const gain=GRATE.glow*(.32+.68*smooth(0,.6,luma))*Math.max(0,Math.min(1,ready));
 return {linear,luma,emission:linear.map(x=>x*gain)};
}
