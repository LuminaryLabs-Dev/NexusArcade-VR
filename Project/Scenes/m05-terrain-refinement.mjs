// E2: preserve D's authoritative ground datum for every urban parcel/road.
// Grade only the outer basin into a rolling landscape; no collision changes.
export const TERRAIN_E_AXIS=Object.freeze([-690,-620,-550,-490,-440,-400,-365,-330,-280,-230,-180,-130,-80,-26,0,55,110,160,210,260,310,365,400,440,490,550,620,690]);
const clamp=(x)=>Math.max(0,Math.min(1,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;
export function terrainHeightE(x,z,groundY){
 const r=Math.hypot(x,z),outer=smooth(450,580,r),roll=Math.sin(x*.012+z*.006)*4.4+Math.cos(z*.016-x*.003)*3.0+Math.sin((x-z)*.021)*1.55;
 const base=groundY(z);
 return mix(base,-39+roll,outer);
}
export function terrainToneE(x,z){
 const radius=Math.hypot(x,z),edge=smooth(240,470,radius),outer=smooth(365,550,radius);
 const grain=.5+.5*Math.sin(x*.020+z*.013)*Math.cos(z*.018-x*.009);
 // Broad low-frequency urban-earth/vegetation areas, never a sharp band or
 // noisy microtexture. Return sRGB triplets for conversion by Three.
 const city=[.40,.415,.382],field=[.45+.09*grain,.48+.075*grain,.34+.08*grain],ridge=[.49+.07*grain,.48+.045*grain,.375+.065*grain];
 return city.map((v,i)=>mix(mix(v,field[i],edge*.78),ridge[i],outer*.58));
}
export function terrainMeshE(groundY){
 const axis=TERRAIN_E_AXIS,p=[],c=[],indices=[],n=axis.length;
 for(const z of axis)for(const x of axis){p.push(x,terrainHeightE(x,z,groundY),z);c.push(...terrainToneE(x,z));}
 for(let j=1;j<n;j++)for(let i=1;i<n;i++){const a=(j-1)*n+i-1,b=j*n+i-1;indices.push(a,b,a+1,a+1,b,b+1);}
 return {p,c,indices,triangles:indices.length/3,extent:axis.at(-1)};
}
