import {atmosphereAt,cycleSeconds} from './m04-policy.mjs';
// Linear-light color palette shared by sky, distance haze and facade reflection.
// The M04 720-second solar clock remains the only time authority.
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const lerp=(a,b,t)=>a+(b-a)*t;
const mix=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
export const ATMOSPHERE_E_VIEWS=Object.freeze([['dawn',0],['day',180],['sunset',350],['blue-hour',378],['night',540]].map(Object.freeze));
export const E_DEPTH=Object.freeze({near:38,middle:125,far:320,limit:480});
export function atmosphereEAt(seconds){
 const source=atmosphereAt(seconds),alt=source.sunDirection[1],daylight=smooth(-.18,.32,alt),direct=smooth(-.025,.45,alt);
 const twilight=(1-smooth(.03,.38,Math.abs(alt)))*smooth(-.30,-.07,alt),night=1-smooth(-.30,-.055,alt);
 const warm=twilight*(.22+.78*smooth(-.19,.04,alt));
 const horizon=mix(mix([.015,.026,.052],[.52,.66,.78],daylight),[.62,.29,.145],warm*.62);
 const zenith=mix([.003,.009,.024],[.115,.315,.62],daylight);
 const ground=mix([.018,.024,.039],[.30,.35,.39],daylight);
 const sunColor=mix([1,.49,.24],[1,.94,.84],direct);
 const ambient=mix(mix([.20,.29,.52],[.73,.84,.97],daylight),[.80,.51,.35],warm*.22);
 const cloudLight=mix(mix([.055,.079,.13],[.82,.86,.91],daylight),[.76,.39,.24],warm*.46);
 const cloudShadow=mix([.022,.035,.064],[.34,.43,.53],daylight);
 return {...source,daylight,direct,twilight,night,stars:night*night,solarAltitude:alt,phase:source.seconds,
  horizon,zenith,ground,sunColor,ambient,cloudLight,cloudShadow,warm,
  hemisphere:lerp(.44,2.1,daylight)+twilight*.17,sunIntensity:2.25*direct,
  rooftopLightIntensity:lerp(21,5.5,daylight),
  windowIntensity:lerp(1.10,.035,smooth(-.18,.32,alt)),
  hazeStrength:lerp(.60,.78,daylight),hazeWarm:warm*.24};
}
export function depthHazeE(distance,daylight){
 if(!Number.isFinite(distance)||!Number.isFinite(daylight))throw Error('Invalid atmospheric distance');
 const d=Math.max(0,distance),day=clamp(daylight);
 return (smooth(E_DEPTH.near,E_DEPTH.middle,d)*.11+smooth(E_DEPTH.middle,E_DEPTH.far,d)*.61+smooth(E_DEPTH.far,E_DEPTH.limit,d)*.22)*lerp(.60,.78,day);
}
export function depthBand(distance){return distance<E_DEPTH.middle?'foreground':distance<E_DEPTH.far?'middle':'far';}
export function phaseName(seconds){
 const t=((seconds%cycleSeconds)+cycleSeconds)%cycleSeconds;
 return t<32||t>=688?'dawn':t<320?'day':t<365?'sunset':t<410||t>=655?'blue-hour':'night';
}
