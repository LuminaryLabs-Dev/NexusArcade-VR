// M04 candidate. Pure policy; no geometry, rendering or navigation side effects.
// The actual Blender-authored geometry and browser adapter must be qualified separately.
export const cycleSeconds = 720;
const tau = 2 * Math.PI;
const smooth = (a, b, x) => { const u = Math.min(1, Math.max(0, (x-a)/(b-a))); return u*u*(3-2*u); };
const lerp = (a,b,t) => a+(b-a)*t;
export function atmosphereAt(elapsedSeconds) {
  if (!Number.isFinite(elapsedSeconds)) throw new TypeError('Finite elapsed seconds required');
  const seconds = ((elapsedSeconds % cycleSeconds) + cycleSeconds) % cycleSeconds;
  const angle = seconds / cycleSeconds * tau;
  const altitude = Math.sin(angle);
  // Unit sun direction: east at dawn, west at dusk; no discontinuity at wrap.
  const sunDirection = [Math.cos(angle), altitude, 0];
  const daylight = smooth(-.12,.28,altitude);
  const direct = smooth(0,.35,altitude);
  const twilight = (1-smooth(.0,.35,Math.abs(altitude))) * smooth(-.25,-.02,altitude);
  const night = 1-smooth(-.25,-.035,altitude);
  const windows = 1-smooth(-.10,.20,altitude);
  return {seconds, sunDirection, daylight, direct, twilight, night, stars:night,
    hemisphere:lerp(.26,2.32,daylight), sunIntensity:2.07*direct,
    windowIntensity:lerp(.04,1.1,windows), rooftopLightIntensity:lerp(26,5,daylight)};
}
export function createAtmosphereClock(){
  let start=null, latest=null;
  return {sample(frameMilliseconds){
    if (!Number.isFinite(frameMilliseconds)) throw new TypeError('Finite animation timestamp required');
    if(start===null) start=frameMilliseconds;
    latest=latest===null?frameMilliseconds:Math.max(latest,frameMilliseconds);
    return atmosphereAt((latest-start)/1000);
  }};
}
// The published game entry is grounded in TheWrongFloor/main README and root index.html.
export const horrorGameUrl='https://luminarylabs-publish.github.io/TheWrongFloor/game/';
// Supply cabin bounds in world-space after Blender authoring, not from placeholder geometry.
// Entry zone is an interior subset; radius makes the whole player body fit.
export function createHorrorEntry({minX,maxX,minZ,maxZ,playerRadius=.22,dwellMs=350}={}){
  const values=[minX,maxX,minZ,maxZ,playerRadius,dwellMs];
  if(!values.every(Number.isFinite)||playerRadius<=0||dwellMs<0||maxX-minX<=2*playerRadius||maxZ-minZ<=2*playerRadius)throw new RangeError('Invalid authored elevator trigger bounds');
  let armed=false,enteredAt=null,launched=false,lastTime=-Infinity;
  const inside=(x,z)=>x>=minX+playerRadius&&x<=maxX-playerRadius&&z>=minZ+playerRadius&&z<=maxZ-playerRadius;
  return { update({x,z,nowMs,locomotion=true,visible=true}){
    if(![x,z,nowMs].every(Number.isFinite)||nowMs<lastTime)throw new RangeError('Invalid elevator sample');
    lastTime=nowMs;
    if(launched)return false;
    if(!locomotion||!visible){enteredAt=null;return false;}
    if(!inside(x,z)){armed=true;enteredAt=null;return false;}
    // Do not launch on reload or spawn inside; require observed approach from outside.
    if(!armed)return false;
    enteredAt??=nowMs;
    if(nowMs-enteredAt<dwellMs)return false;
    launched=true;return true;
  },get launched(){return launched;}};
}
// Existing cabinet models only; not a Blender-authored or collision-qualified scene.
// Do not overwrite roofCenters: they also position existing quadrant markers.
export const candidateRowRadius=8.8;
export const candidateCabinetPitch=1.13;
export function candidateCabinetRows(existing){
  if(!Array.isArray(existing)||existing.length!==15||new Set(existing.map(c=>c.id)).size!==15||existing.some(c=>typeof c.id!=='string'||typeof c.cabinetNode!=='string'||c.id==='NXA-000017'))throw new Error('Expected verified 15 cabinet identities');
  const shared={...existing[2],id:'NXA-000017',cabinetNode:'Cabinet_NXA-000017',title:'Shared library',copyFrom:existing[2].cabinetNode};
  const axes=[[1,1],[-1,-1],[1,-1],[-1,1]];
  return [...existing,shared].map((c,i)=>{
    const group=Math.floor(i/4),slot=i%4, [ax,az]=axes[group],ux=ax/Math.SQRT2,uz=az/Math.SQRT2,vx=uz,vz=-ux;
    const offset=(slot-1.5)*candidateCabinetPitch;
    const x=ux*candidateRowRadius+vx*offset,z=uz*candidateRowRadius+vz*offset;
    return {...c,group,slot:`row-${slot+1}`,position:[x,0,z],anchor:[x-ux*1.32,0,z-uz*1.32],rotation:Math.atan2(-ux,-uz)};
  });
}
