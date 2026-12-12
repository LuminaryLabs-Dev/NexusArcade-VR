// M05-05C: coherent facade families. All dimensions are meters or normalized
// to the existing 1024-coordinate atlas; no new per-window meshes or lights.
import {cityRandom} from './m05-modern-city.mjs';
import {meshBounds} from './m05-hero-massing.mjs';
const family=(label,use,wall,trim,glass,sky,low,rough,pitch,opening,head,height,group,day,detail)=>Object.freeze({label,use,wall,trim,glass,sky,low,rough,pitch,opening,head,height,group,day,detail});
export const FACADE_SYSTEMS=Object.freeze({
 'blue-office':family('Blue-gray commercial curtain wall','office','#465766','#9aa9b0','#476c80','#a3bac5','#293f50',.23,2.75,.91,.105,.78,3,.29,'fins'),
 'charcoal-office':family('Charcoal premium office glazing','office','#343c43','#778188','#2e4654','#778e99','#172a35',.19,2.45,.88,.12,.76,3,.25,'fins'),
 'green-glass':family('Green-tinted architectural glass','office','#536762','#a3b4a7','#426c64','#a0bfb0','#263e3c',.25,2.65,.87,.11,.79,3,.28,'fins'),
 'precast':family('Concrete and precast construction','office','#92918b','#c3beb2','#475c6a','#8c9eaa','#303f47',.30,2.60,.60,.16,.61,2,.22,'piers'),
 'residential':family('Residential balconies and inset glazing','residential','#a39c8f','#c9c3b7','#4e6069','#92a2a9','#39494d',.29,2.85,.68,.13,.72,2,.39,'balcony'),
 'hospitality':family('Hotel and hospitality glazing','hotel','#8c8175','#c5b5a1','#565f69','#a3aeb4','#303940',.28,2.65,.72,.15,.68,1,.48,'piers'),
 'masonry':family('Stone and masonry mixed-use','residential','#8d7465','#c0aa96','#495764','#879ba6','#303c47',.31,2.55,.55,.17,.63,2,.34,'piers'),
 'retail-civic':family('Retail, civic and entertainment podiums','retail','#777c7d','#b0b0a5','#41616f','#a1b5bd','#293d46',.29,3.10,.80,.11,.75,2,.26,'piers')
});
const assigned={
 'stepped-office':'precast','corner-theater':'retail-civic','twin-residential':'residential','broadcast-crown':'charcoal-office',
 'split-top-offices':'blue-office','lantern-tower':'green-glass','rounded-corner-block':'blue-office','narrow-boutique-hotel':'hospitality',
 'glass-galleria':'retail-civic','art-deco-apartments':'masonry','black-glass-slab':'charcoal-office','brick-exchange':'masonry',
 'needle-apartments':'residential','silver-setback':'precast','courtyard-hotel':'hospitality','offset-stack':'blue-office',
 'terraced-residences':'residential','copper-cap':'green-glass','attached-twin-blocks':'residential','streetfront-row':'retail-civic',
 'parkside-flats':'residential','diagonal-glass-tower':'blue-office','recessed-office-block':'precast','cornice-house':'masonry','beacon-spire':'charcoal-office',
 'mid-rise-lot':'precast','district-glass':'green-glass','district-brick':'masonry','district-residential':'residential'
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
export function facadeSystemFor(id,type){
 return assigned[id]??({glass:'blue-office',steel:'charcoal-office',residential:'residential',stone:'precast',brick:'masonry',deco:'masonry',copper:'green-glass',theater:'retail-civic'}[type]??'precast');
}
export function facadeRecipeC(id,type,datums){
 const [base,story,bays,height]=datums;if(![base,story,bays,height].every(Number.isFinite)||story<=0||height<=base||!Number.isInteger(bays)||bays<1||bays>12)throw Error('Invalid facade datums '+id);
 const key=facadeSystemFor(id,type),style=FACADE_SYSTEMS[key],stories=Math.max(1,Math.floor((height-base)/story+.035)),windows=[];
 const occupiedFloors=Array.from({length:stories},(_,floor)=>cityRandom(id,floor,'suite floor')<.20);
 for(let floor=0;floor<stories;floor++)for(let bay=0;bay<bays;bay++){
  const suite=Math.floor(bay/style.group),s=cityRandom(id,floor,suite,'suite occupancy'),shared=cityRandom(id,floor,suite,'suite temperature'),office=style.use==='office';
  const chance=clamp(style.day+(office?(occupiedFloors[floor]?.23:-.09):style.use==='retail'&&floor<2?.14:0),.08,.72);
  const lit=s<chance,bl=cityRandom(id,floor,bay,'blind'),blind=bl<(style.use==='hotel'?.42:.29)?(.15+.65*cityRandom(id,floor,bay,'blind height')):0;
  const warmth=style.use==='residential'||style.use==='hotel'?.65:.30;
  windows.push({floor,bay,suite:floor+':'+suite,lit,blind,tint:cityRandom(id,floor,bay,'glass tint'),warm:shared<warmth,level:.46+.48*cityRandom(id,floor,suite,'suite luminance'),curtain:style.use==='hotel'||style.use==='residential'?cityRandom(id,floor,bay,'curtain'):0});
 }
 return {key,style,stories,bays,windows,litCount:windows.filter(w=>w.lit).length,suites:new Set(windows.map(w=>w.suite)).size};
}
export const facadeWindowGain=day=>.008+.992*Math.pow(1-smooth(.12,.88,clamp(day,0,1)),1.3);
export function facadeTextureBudget(size,landmarks=25,auxSize=256,districtSize=384){
 // Four existing maps per landmark, and four diffuse-only city atlases.
 // RGBA8 with a conservative 4/3 mip-chain factor. Actual allocation is
 // renderer/driver-dependent; this is a source-level upper estimate.
 const bytes=(s,count)=>Math.ceil(s*s*4*4/3)*count;
 return {maps:landmarks*4+4,bytes:bytes(size,landmarks)+bytes(auxSize,landmarks*3)+bytes(districtSize,4),size,auxSize,districtSize};
}
function appendFace(g,points,role,shade){
 const [a,b,c]=points,x=b.map((v,i)=>v-a[i]),y=c.map((v,i)=>v-a[i]),cross=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]],l=Math.hypot(...cross);if(l<1e-8)throw Error('Facade trim degenerate');
 const n=cross.map(v=>v/l),i=g[0].length/3,tex=[[.82,(role+.18)/11],[.82,(role+.82)/11],[.96,(role+.82)/11],[.96,(role+.18)/11]];
 points.forEach((v,k)=>{g[0].push(...v);g[1].push(...n);g[2].push(...tex[k]);g[3].push(shade,shade,shade);});g[4].push(i,i+1,i+2,i,i+2,i+3);
}
const mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t);
function trimBox(g,face,u0,u1,v0,v1,depth,role,shade,bounds,parts,part){
 const [a,b,c,d]=face,pt=(u,v)=>mix(mix(a,d,u),mix(b,c,u),v);
 const q=[pt(u0,v0),pt(u0,v1),pt(u1,v1),pt(u1,v0)],dx=d[0]-a[0],dz=d[2]-a[2],l=Math.hypot(dx,dz),n=[dz/l,0,-dx/l];
 const outer=q.map(v=>v.map((x,k)=>x+n[k]*depth));
 const inner=q.map(v=>v.map((x,k)=>x-n[k]*.012));
 if(outer.some(v=>v.some((x,k)=>x<bounds.min[k]-1e-6||x>bounds.max[k]+1e-6)))return false;
 // Do not bridge a neighboring tower/wing or a roof/crown interface.
 const lo=[0,1,2].map(k=>Math.min(...outer.map(v=>v[k]),...inner.map(v=>v[k]))),hi=[0,1,2].map(k=>Math.max(...outer.map(v=>v[k]),...inner.map(v=>v[k])));
 if(parts.some(p=>p!==part&&p.y0<hi[1]-.001&&p.y1>lo[1]+.001&&p.x-p.w/2<hi[0]&&p.x+p.w/2>lo[0]&&p.z-p.d/2<hi[2]&&p.z+p.d/2>lo[2]))return false;
 appendFace(g,outer,role,shade);appendFace(g,inner.slice().reverse(),role,shade*.8);
 for(let i=0;i<4;i++){const j=(i+1)%4;appendFace(g,[inner[i],inner[j],outer[j],outer[i]],role,shade*.91);}
 return true;
}
// A's solid mesh layout is stable: 8 side quads and two 8-vertex caps per
// part. Remap just those authored wall UVs; preserve crowns and slab bands.
export function refineHeroFacade(architecture,id){
 if(!architecture.hero)return {architecture,extraTriangles:0,remappedFaces:0};
 const h=architecture.hero,key=facadeSystemFor(id,architecture.profile[1]),style=FACADE_SYSTEMS[key],bounds=meshBounds(architecture.geometry.near);
 const [base,story,,height]=architecture.datums,bays=clamp(Math.round(Math.max(bounds.size[0],bounds.size[2])/style.pitch),3,12);
 const geometry=Object.fromEntries(Object.entries(architecture.geometry).map(([tier,g])=>[tier,g.map(a=>a.slice())]));let remappedFaces=0,added=0;
 for(const [tier,g] of Object.entries(geometry)){
  for(let k=0;k<h.parts.length;k++){
   const p=h.parts[k];if(p.role!=='facade'&&p.role!=='podium')continue;
   for(let i=0;i<8;i++){
    const start=k*48+i*4,face=Array.from({length:4},(_,j)=>g[0].slice((start+j)*3,(start+j+1)*3)),w=Math.hypot(face[3][0]-face[0][0],face[3][2]-face[0][2]),span=clamp(Math.round(w/style.pitch),1,bays);
    if(face.flat().length!==12||Math.abs(face[0][1]-p.y0)>1e-5||Math.abs(face[1][1]-p.y1)>1e-5)throw Error('A facade face contract mismatch '+id);
    const offset=Math.floor(cityRandom(id,k,i,'bay offset')*(bays-span+1)),u0=(12+736*offset/bays)/1024,u1=(12+736*(offset+span)/bays)/1024;
    const v0=(16+p.y0*990/height)/1024,v1=(16+p.y1*990/height)/1024;
    [u0,v0,u0,v1,u1,v1,u1,v0].forEach((v,j)=>g[2][start*2+j]=v);
    if(tier==='near')remappedFaces++;
    // Only the prominent long straight faces of upper masses get shallow
    // relief. A's silhouettes, original parcel bounds and roof pads stay fixed.
    if(tier!=='near'||p.role!=='facade'||i%2||w<2.3||p.y1-p.y0<story*2||added>=360)continue;
    const role=1,shade=style.detail==='piers'?.98:.83;
    if(style.detail==='balcony'){
     for(let y=base+story;y<p.y1-.45&&added<360;y+=story*3){
      if(y<p.y0+.45)continue;const v=(y-p.y0)/(p.y1-p.y0),dv=.15/(p.y1-p.y0);
      if(trimBox(g,face,.10,.90,v-dv,v+dv,.21,role,.88,bounds,h.parts,p))added+=12;
     }
    }else{
     const count=Math.min(3,Math.max(1,span-1)),half=(style.detail==='piers'?.12:.075)/w;
     for(let j=1;j<=count&&added<360;j++){const u=j/(count+1),v=.27/(p.y1-p.y0);
      if(trimBox(g,face,u-half,u+half,v,1-v,style.detail==='piers'?.17:.105,role,shade,bounds,h.parts,p))added+=12;
     }
    }
   }
  }
 }
 if(geometry.near[4].length/3>2500)throw Error('Facade detail budget '+id);
 return {architecture:{...architecture,datums:[base,story,bays,height],geometry},extraTriangles:added,remappedFaces};
}
