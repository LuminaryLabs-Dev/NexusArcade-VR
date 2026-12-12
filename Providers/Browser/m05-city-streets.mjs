import * as T from 'three';
import {roadStrip,cityRandom} from '../../Project/Scenes/m05-modern-city.mjs';
export function mountModernStreets(parent,roads,groundY){
 const layers={sidewalk:{p:[],c:[],i:[],y:.13,color:0x767a79},asphalt:{p:[],c:[],i:[],y:.153,color:0x343b42},paint:{p:[],c:[],i:[],y:.176,color:0xc2c0aa}};
 const append=(layer,vertices,indices,tint)=>{const a=layers[layer],offset=a.p.length/3,base=new T.Color(a.color).multiplyScalar(tint);for(const [x,z] of vertices){a.p.push(x,groundY(z)+a.y,z);a.c.push(base.r,base.g,base.b);}a.i.push(...indices.map(i=>i+offset));};
 const quad=(layer,a,b,w,tint)=>append(layer,roadStrip(a,b,w),[0,1,2,0,2,3],tint);
 const nodes=new Map(),node=(p,w)=>{const k=p.join(',');if(!nodes.has(k))nodes.set(k,{p,w,count:0});const n=nodes.get(k);n.w=Math.max(n.w,w);n.count++;};
 let dashCount=0,crosswalks=0;
 for(const r of roads){
  const tint=.90+.16*cityRandom(r.key,'asphalt'),dx=r.b[0]-r.a[0],dz=r.b[1]-r.a[1],l=Math.hypot(dx,dz),ux=dx/l,uz=dz/l;
  quad('sidewalk',r.a,r.b,r.width+2.0,.92+.12*cityRandom(r.key,'curb'));quad('asphalt',r.a,r.b,r.width,tint);node(r.a,r.width);node(r.b,r.width);
  const p=t=>[r.a[0]+ux*t,r.a[1]+uz*t];
  for(let at=6;at<l-7;at+=7.2){quad('paint',p(at),p(Math.min(at+2.7,l-5)),.115,.85);dashCount++;}
  if(l>23&&cityRandom(r.key,'crosswalk')<.26){const nx=-uz,nz=ux;
   for(const end of [5,l-5]){const center=p(end);for(let k=-2;k<=2;k++){const x=center[0]+nx*k*.78,z=center[1]+nz*k*.78;quad('paint',[x-ux*.72,z-uz*.72],[x+ux*.72,z+uz*.72],.42,.94);}crosswalks++;}
  }
 }
 // Close shared-corner joints with small road patches, not isolated box roads.
 for(const n of nodes.values())if(n.count>=2){
  for(const [layer,rad,tint] of [['sidewalk',n.w*.5+1,.98],['asphalt',n.w*.5,.97]]){
   const points=[n.p];for(let i=0;i<8;i++){const a=i*Math.PI/4;points.push([n.p[0]+Math.cos(a)*rad,n.p[1]+Math.sin(a)*rad]);}
   const ix=[];for(let i=0;i<8;i++)ix.push(0,1+i,1+(i+1)%8);append(layer,points,ix,tint);
  }
 }
 let triangles=0;
 for(const [name,d] of Object.entries(layers)){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(d.p,3));g.setAttribute('color',new T.Float32BufferAttribute(d.c,3));g.setIndex(d.i);g.computeBoundingSphere();const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));m.name='M05 irregular grid '+name;m.userData.budgetPriority=1;parent.add(m);triangles+=d.i.length/3;}
 return {segments:roads.length,junctions:nodes.size,dashCount,crosswalks,triangles,draws:3};
}
