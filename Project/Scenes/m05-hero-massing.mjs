// M05-05A. Editable architectural massing recipes. Dimensions are normalized
// to each existing landmark parcel; vertical datums are meters/stories.
export const HERO_IDS=Object.freeze(['stepped-office','twin-residential','art-deco-apartments','diagonal-glass-tower','lantern-tower','narrow-boutique-hotel','broadcast-crown','corner-theater','needle-apartments','terraced-residences','split-top-offices','recessed-office-block']);
export const MASSING_LIMITS=Object.freeze({near:2500,middle:900,far:500});
// A part: [name, x, z, width, depth, base story, top story, corner cut,
// top scale, atlas role]. Story 0 starts at the top of the ground-floor podium.
const p=(name,x,z,w,d,lo,hi,ch=.12,taper=1,role='facade')=>({name,x,z,w,d,lo,hi,ch,taper,role});
const cap=(name,x,z,w,d,lo,hi,ch=.1,taper=1)=>p(name,x,z,w,d,lo,hi,ch,taper,'crown');
const catalog={
 'stepped-office':{family:'stepped-commercial',stories:15,parts:[p('lower office',-.04,0,.87,.86,0,7),p('upper setback',-.12,.04,.69,.73,7,12),p('executive floors',-.16,.02,.54,.62,12,15),cap('mechanical crown',-.16,.02,.45,.50,15,15.5)]},
 'twin-residential':{family:'paired-residential',stories:17,parts:[p('shared amenity base',0,0,.90,.89,0,2),p('east residence',.245,-.03,.44,.75,2,17,.10),p('west residence',-.245,.04,.44,.72,2,13,.10),cap('east parapet',.245,-.03,.43,.74,17,17.32),cap('west parapet',-.245,.04,.43,.71,13,13.32)]},
 'art-deco-apartments':{family:'contemporary-stone-piers',stories:16,parts:[p('apartment base',0,0,.88,.86,0,9,.06),p('central tower',0,0,.70,.68,9,14,.12),p('upper penthouses',0,-.02,.49,.52,14,16,.12),cap('stone crown',0,-.02,.42,.46,16,16.55,.16,.76)]},
 'diagonal-glass-tower':{family:'tapered-curtain-wall',stories:18,parts:[p('lobby extension',0,0,.89,.86,0,2,.20),p('tapered glazed shaft',0,0,.84,.80,2,14,.20,.83),p('angled sky floors',0,0,.69,.66,14,18,.22,.73),cap('sloping crown',0,0,.49,.47,18,18.65,.20,.61)]},
 'lantern-tower':{family:'glazed-lantern',stories:15,parts:[p('main curtain wall',0,0,.85,.85,0,11,.17),p('recessed transfer floor',0,0,.64,.67,11,12,.14),p('lantern upper floors',.025,0,.77,.76,12,15,.17),cap('lantern roof',.025,0,.70,.69,15,15.45,.17)]},
 'narrow-boutique-hotel':{family:'slender-hospitality',stories:13,parts:[p('hotel lower wing',0,0,.88,.89,0,4,.08),p('guestroom shaft',.025,-.02,.78,.72,4,12,.12),p('roof lounge',.025,-.02,.59,.61,12,13,.12),cap('elevator cap',.025,-.02,.48,.49,13,13.42,.10)]},
 'broadcast-crown':{family:'broadcast-office',stories:20,parts:[p('broadcast offices',0,0,.89,.87,0,15,.14),p('upper studios',0,0,.75,.74,15,18,.14),p('glazed observation',0,0,.58,.57,18,20,.16),cap('communications crown',0,0,.49,.48,20,20.58,.22,.70),cap('mast pedestal',0,0,.21,.20,20.58,21.02,.20),cap('broadcast mast',0,0,.043,.041,21.02,22.45,.12,.52)]},
 'corner-theater':{family:'entertainment-podium',stories:6,parts:[p('cinema auditorium',0,.025,.93,.86,0,3,.09),p('upper mixed-use wing',-.12,.07,.61,.68,3,6,.10),cap('auditorium service roof',-.12,.07,.52,.58,6,6.38,.08),cap('vertical marquee pier',.30,-.31,.15,.14,3,5.0,.04)]},
 'needle-apartments':{family:'slender-residential',stories:19,parts:[p('residential shaft',0,0,.82,.82,0,14,.13),p('upper apartments',.04,0,.71,.70,14,17,.12),p('penthouses',.04,0,.53,.56,17,19,.12),cap('terrace cap',.04,0,.44,.44,19,19.35,.10)]},
 'terraced-residences':{family:'terraced-mixed-use',stories:11,parts:[p('wide residential base',0,0,.91,.88,0,3,.07),p('garden terrace one',-.10,.04,.72,.72,3,6,.09),p('garden terrace two',-.19,.08,.52,.61,6,9,.09),p('upper terrace',-.25,.11,.37,.46,9,11,.10),cap('penthouse roof',-.25,.11,.30,.36,11,11.34,.10)]},
 'split-top-offices':{family:'split-commercial-crown',stories:15,parts:[p('office podium extension',0,0,.90,.86,0,3,.12),p('main offices',0,0,.84,.79,3,10,.16),p('west crown offices',-.20,0,.39,.68,10,15,.15,.84),p('east crown offices',.20,.03,.39,.64,10,13,.13,.86),cap('west cap',-.20,0,.31,.53,15,15.38,.15),cap('east cap',.20,.03,.31,.51,13,13.38,.15)]},
 'recessed-office-block':{family:'recessed-civic-commercial',stories:12,parts:[p('public base',0,0,.92,.84,0,3,.08),p('rear office spine',0,.19,.84,.43,3,12,.09),p('west office wing',-.28,-.10,.28,.55,3,11,.10),p('east office wing',.28,-.10,.28,.55,3,9,.10),cap('roof service band',0,.19,.67,.33,12,12.38,.10)]}
};
export function meshBounds(geometry){
 const v=geometry[0],min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<v.length;i++){const k=i%3;min[k]=Math.min(min[k],v[i]);max[k]=Math.max(max[k],v[i]);}
 return {min,max,size:max.map((x,i)=>x-min[i]),center:max.map((x,i)=>(x+min[i])/2)};
}
export function heroRanking(layout,architectures){
 const cameras=Array.from({length:8},(_,i)=>[13*Math.sin(i*Math.PI/4),1.55,13*Math.cos(i*Math.PI/4)]);
 return layout.map(site=>{
  const size=meshBounds(architectures[site.id].geometry.near).size;
  const score=Math.max(...cameras.map(([x,y,z])=>size[1]/(2*Math.hypot(x-site.x,z-site.z,y-site.y-size[1]*.5)*Math.tan(65*Math.PI/360))));
  return {id:site.id,score,baselineHeight:size[1]};
 }).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
}
function ring(x,z,w,d,ch){
 const a=w*.5,b=d*.5,c=Math.min(w,d)*ch;
 return [[x-a+c,z-b],[x+a-c,z-b],[x+a,z-b+c],[x+a,z+b-c],[x+a-c,z+b],[x-a+c,z+b],[x-a,z+b-c],[x-a,z-b+c]];
}
function normal(a,b,c){
 const x=b.map((v,i)=>v-a[i]),y=c.map((v,i)=>v-a[i]),v=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]],l=Math.hypot(...v);
 if(l<1e-8)throw Error('Degenerate massing surface');return v.map(k=>k/l);
}
function meshFor(parts,tier,height,bays){
 const pos=[],norm=[],uv=[],colors=[],index=[];
 const face=(points,tex,shade=1)=>{
  const n=normal(points[0],points[1],points[2]),off=pos.length/3;
  points.forEach((v,i)=>{pos.push(...v);norm.push(...n);uv.push(...tex[i]);colors.push(shade,shade,shade);});
  for(let j=1;j<points.length-1;j++)index.push(off,off+j,off+j+1);
 };
 const roleUV=(row,u,v)=>[(780+u*230)/1024,(row+v*.80+.10)/11];
 const solid=(part)=>{
  const {x,z,w,d,y0,y1,ch,taper,role}=part,lo=ring(x,z,w,d,ch),hi=ring(x,z,w*taper,d*taper,ch);
  for(let i=0;i<lo.length;i++){
   const j=(i+1)%lo.length,a=[lo[i][0],y0,lo[i][1]],b=[hi[i][0],y1,hi[i][1]],c=[hi[j][0],y1,hi[j][1]],e=[lo[j][0],y0,lo[j][1]];
   const wall=role==='facade'||role==='podium',length=Math.hypot(lo[i][0]-lo[j][0],lo[i][1]-lo[j][1]);
   const span=Math.max(1,Math.min(bays,Math.round(length/3.1)))/bays,u0=12/1024,u1=(12+span*736)/1024,v0=(16+y0*990/height)/1024,v1=(16+y1*990/height)/1024;
   const tex=wall?[[u0,v0],[u0,v1],[u1,v1],[u1,v0]]:[roleUV(2,0,0),roleUV(2,0,1),roleUV(2,1,1),roleUV(2,1,0)];
   face([a,b,c,e],tex,wall?.96:.88);
  }
  const top=hi.slice().reverse().map(([a,b])=>[a,y1,b]);face(top,top.map(([a,,b])=>roleUV(2,(a-x)/w+.5,(b-z)/d+.5)),.90);
  const bottom=lo.map(([a,b])=>[a,y0,b]);face(bottom,bottom.map(([a,,b])=>roleUV(1,(a-x)/w+.5,(b-z)/d+.5)),.82);
 };
 for(const part of parts)solid(part);
 if(tier!=='far')for(const part of parts){
  if(part.role!=='facade'||part.y1-part.y0<8)continue;
  // Broad slab/coping bands, not individually modeled windows. Stay within
  // the original ground footprint; preserve every major silhouette at far.
  const count=tier==='near'?Math.min(4,Math.max(2,Math.floor((part.y1-part.y0)/7))):1;
  for(let i=0;i<count;i++){
   const t=(i+1)/(count+1),y=part.y0+(part.y1-part.y0)*t,scale=1+(part.taper-1)*t;
   solid({...part,w:part.w*scale*1.025,d:part.d*scale*1.025,y0:y-.105,y1:y+.105,taper:1,role:'crown'});
  }
 }
 return [pos,norm,uv,colors,index];
}
export function buildHeroArchitecture(id,source){
 const recipe=catalog[id];if(!recipe)return null;
 const original=meshBounds(source.geometry.near),[base,story]=source.datums,w=original.size[0],d=original.size[2],cx=original.center[0],cz=original.center[2];
 const podium={name:'street-level podium',x:cx,z:cz,w,d,y0:0,y1:base,ch:.075,taper:1,role:'podium'};
 const parts=[podium,...recipe.parts.map(a=>({...a,x:cx+a.x*w,z:cz+a.z*d,w:a.w*w,d:a.d*d,y0:base+a.lo*story,y1:base+a.hi*story}))];
 const height=Math.max(...parts.map(a=>a.y1)),bays=Math.max(3,Math.min(8,Math.round(Math.max(w,d)/2.9))),datums=[base,story,bays,height];
 const geometry=Object.fromEntries(['near','middle','far'].map(t=>[t,meshFor(parts,t,height,bays)]));
 // Exposed roof sockets for the following equipment pass. Find actual usable
 // rectangles on each tapered/chamfered top, clear of any overlying part.
 const roofPads=[];
 for(const a of parts){
  const aw=a.w*a.taper,ad=a.d*a.taper,cut=Math.min(aw,ad)*a.ch;
  if(aw<1.2||ad<1.2)continue;
  const above=parts.filter(b=>b!==a&&b.y0<a.y1+.002&&b.y1>a.y1+.001);
  let pad=null;
  for(const size of [3.5,2.2,1.4,.8]){
   const w=Math.min(size,aw*.48),d=Math.min(size,ad*.48);if(w<.8||d<.8)continue;
   const mx=aw*.5-w*.5-.04,mz=ad*.5-d*.5-.04;
   const candidates=[[0,0],[-mx,0],[mx,0],[0,-mz],[0,mz],[-mx*.66,-mz*.66],[mx*.66,-mz*.66],[-mx*.66,mz*.66],[mx*.66,mz*.66]];
   for(const [ox,oz] of candidates){
    const x=a.x+ox,z=a.z+oz,dx=Math.abs(ox)+w*.5+.03,dz=Math.abs(oz)+d*.5+.03;
    if(dx>aw*.5||dz>ad*.5||dx+dz>aw*.5+ad*.5-cut)continue;
    if(above.some(b=>Math.abs(b.x-x)<(b.w+w)/2+.14&&Math.abs(b.z-z)<(b.d+d)/2+.14))continue;
    pad={name:a.name,x,z,y:a.y1,w,d};break;
   }
   if(pad)break;
  }
  if(pad)roofPads.push(pad);
 }
 return {profile:[...source.profile],datums,geometry,hero:{id,family:recipe.family,stories:recipe.stories,baselineHeight:original.size[1],height,parts,roofPads}};
}
export function chooseHeroLod(current,coverage){
 if(!Number.isFinite(coverage)||coverage<0)throw Error('Invalid projected coverage');
 if(current==='near')return coverage<.58?(coverage<.27?'far':'middle'):'near';
 if(current==='middle')return coverage>.68?'near':coverage<.27?'far':'middle';
 return coverage>.68?'near':coverage>.36?'middle':'far';
}
