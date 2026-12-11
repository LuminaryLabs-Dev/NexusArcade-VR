// M05-00b: CPU-generated, world-oriented impostors from authored LOD1 geometry.
export const IMPOSTOR_ANGLES=Object.freeze([0,Math.PI/4,Math.PI/2,Math.PI*3/4]);
export const IMPOSTOR_TRIANGLES=IMPOSTOR_ANGLES.length*2;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const srgb=n=>Math.round(clamp(n<=.0031308?12.92*n:1.055*Math.pow(n,1/2.4)-.055,0,1)*255);
export function bakeFoliageAtlas(positions,colors,indices,size=128){
 if(!Number.isInteger(size)||size<16||size>256||positions.length%3||positions.length<9||colors.length!==positions.length||indices.length%3||!indices.length)throw Error('Invalid foliage source');
 const count=positions.length/3,width=size*IMPOSTOR_ANGLES.length,rgba=new Uint8Array(width*size*4);
 if(indices.some(i=>!Number.isInteger(i)||i<0||i>=count))throw Error('Invalid foliage indices');
 const avg=[0,0,0];
 for(let i=0;i<count;i++)for(let k=0;k<3;k++)avg[k]+=colors[i*3+k]/count;
 for(let i=0;i<rgba.length;i+=4)for(let k=0;k<3;k++)rgba[i+k]=srgb(avg[k]);
 const cards=[],coverage=[];
 for(let tile=0;tile<IMPOSTOR_ANGLES.length;tile++){
  const a=IMPOSTOR_ANGLES[tile],c=Math.cos(a),s=Math.sin(a);
  const u=new Float64Array(count),v=new Float64Array(count),d=new Float64Array(count);
  let loU=Infinity,hiU=-Infinity,loV=Infinity,hiV=-Infinity,loD=Infinity,hiD=-Infinity;
  for(let i=0;i<count;i++){
   const x=positions[3*i],y=positions[3*i+1],z=positions[3*i+2];
   u[i]=x*c-z*s;v[i]=y;d[i]=x*s+z*c;
   loU=Math.min(loU,u[i]);hiU=Math.max(hiU,u[i]);loV=Math.min(loV,y);hiV=Math.max(hiV,y);loD=Math.min(loD,d[i]);hiD=Math.max(hiD,d[i]);
  }
  if(!(hiU>loU&&hiV>loV))throw Error('Degenerate foliage view');
  const span=size-3;
  for(let i=0;i<count;i++){u[i]=1+(u[i]-loU)/(hiU-loU)*span;v[i]=1+(v[i]-loV)/(hiV-loV)*span;}
  const depth=new Float32Array(size*size);depth.fill(-Infinity);
  const edge=(ax,ay,bx,by,x,y)=>(bx-ax)*(y-ay)-(by-ay)*(x-ax);
  let covered=0;
  for(let t=0;t<indices.length;t+=3){
   const a0=indices[t],b=indices[t+1],e=indices[t+2],ax=u[a0],ay=v[a0],bx=u[b],by=v[b],cx=u[e],cy=v[e],area=edge(ax,ay,bx,by,cx,cy);
   if(Math.abs(area)<1e-8)continue;
   const x0=clamp(Math.floor(Math.min(ax,bx,cx)),1,size-2),x1=clamp(Math.ceil(Math.max(ax,bx,cx)),1,size-2);
   const y0=clamp(Math.floor(Math.min(ay,by,cy)),1,size-2),y1=clamp(Math.ceil(Math.max(ay,by,cy)),1,size-2);
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const w0=edge(bx,by,cx,cy,x+.5,y+.5)/area,w1=edge(cx,cy,ax,ay,x+.5,y+.5)/area,w2=1-w0-w1;
    if(w0<0||w1<0||w2<0)continue;
    const z=w0*d[a0]+w1*d[b]+w2*d[e],j=y*size+x;if(z<=depth[j])continue;
    if(depth[j]===-Infinity)covered++;depth[j]=z;
    const p=4*(y*width+tile*size+x);
    for(let k=0;k<3;k++)rgba[p+k]=srgb(w0*colors[a0*3+k]+w1*colors[b*3+k]+w2*colors[e*3+k]);
    rgba[p+3]=255;
   }
  }
  const mid=(loD+hiD)*.5,vertex=(u,y)=>[u*c+mid*s,y,-u*s+mid*c];
  cards.push({positions:[...vertex(loU,loV),...vertex(hiU,loV),...vertex(hiU,hiV),...vertex(loU,hiV)],
   uv:[(tile*size+1)/width,1/size,(tile*size+size-2)/width,1/size,(tile*size+size-2)/width,(size-2)/size,(tile*size+1)/width,(size-2)/size]});
  coverage.push(covered);
 }
 return {width,height:size,rgba,cards,coverage};
}
export function planFoliageTiers(items,budget,eyeX,eyeZ,near=4.5,far=5){
 if(!Number.isSafeInteger(budget)||budget<0||!Number.isFinite(eyeX)||!Number.isFinite(eyeZ))throw Error('Invalid foliage budget');
 let triangles=items.length*IMPOSTOR_TRIANGLES,nearCount=0;
 if(triangles>budget)throw Error('Foliage proxy floor exceeds budget');
 const tiers=new Uint8Array(items.length);tiers.fill(1);
 const choices=items.map((p,i)=>({i,d:Math.hypot(eyeX-p.x,eyeZ-p.z)})).filter(p=>p.d<(items[p.i].tier===0?far:near)).sort((a,b)=>a.d-b.d||a.i-b.i);
 for(const {i} of choices){const delta=items[i].nearTriangles-IMPOSTOR_TRIANGLES;if(!Number.isSafeInteger(delta)||delta<0)throw Error('Invalid near plant cost');if(triangles+delta>budget)continue;tiers[i]=0;triangles+=delta;nearCount++;}
 return {tiers,triangles,nearCount};
}
export function foliageCell(x,z){return Math.floor(x/10)+':'+Math.floor(z/10);}
