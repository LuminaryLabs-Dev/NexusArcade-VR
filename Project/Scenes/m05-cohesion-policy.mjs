// G: one daylight-derived grade for existing rooftop materials. No new lights or render passes.
export function cohesionAt(day,enabled=true){
 if(!enabled)return {floorGain:1,spillGain:1,signGain:1,skyMix:0};
 if(!Number.isFinite(day))throw Error('Invalid daylight for G cohesion');
 const d=Math.min(1,Math.max(0,day)),t=d*d*(3-2*d);
 return {floorGain:1-.22*t,spillGain:1-.40*t,signGain:.72+.28*t,skyMix:.35};
}
