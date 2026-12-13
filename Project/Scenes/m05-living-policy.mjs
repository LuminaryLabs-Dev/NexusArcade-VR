// F: bounded, deterministic urban motion on D's connected road graph.
import {cityRandom,pointSegmentDistance} from './m05-modern-city.mjs';
export const LIVING_LIMITS=Object.freeze({webCars:36,fullCars:56,webRoutes:12,fullRoutes:18,webBeacons:6,fullBeacons:8,signs:4,aircraft:1,triangles:5500,nearHz:30,farHz:12});
const len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const dir=(a,b)=>{const l=len(a,b);return [(b[0]-a[0])/l,(b[1]-a[1])/l];};
const add=(p,u,s)=>[p[0]+u[0]*s,p[1]+u[1]*s];
const right=u=>[u[1],-u[0]];
const smooth=x=>{const v=clamp(x,0,1);return v*v*(3-2*v);};
const mod=(x,n)=>((x%n)+n)%n;
export function livingProfile(search='',platform='web',safe=false){
 const p=new URLSearchParams(search),active=!safe&&p.get('living')!=='0'&&p.get('city')!=='legacy'&&p.get('urban')!=='0';
 return Object.freeze({active,traffic:active&&p.get('traffic')!=='0',windows:active&&p.get('windows')!=='0'&&p.get('facades')!=='0',beacons:active&&p.get('beacons')!=='0',signs:active&&p.get('citysigns')!=='0',aircraft:active&&p.get('aircraft')!=='0',compat:platform==='web'});
}
function polyline(nodes,edges){
 const points=[],starts=[],ends=[];
 const append=p=>{if(!points.length||len(points.at(-1),p)>.0001)points.push(p);};
 for(let i=0;i<nodes.length;i++){
  const a=nodes[i],b=nodes[(i+1)%nodes.length],u=dir(a,b),l=len(a,b),trim=Math.min(4.8,l*.28),offset=Math.min(1.20,edges[i].width*.24);
  starts.push({p:add(add(a,u,trim),right(u),offset),u,trim});
  ends.push({p:add(add(b,u,-trim),right(u),offset),u,trim});
 }
 for(let i=0;i<nodes.length;i++){
  const start=starts[i],end=ends[i],next=starts[(i+1)%nodes.length];append(start.p);
  const straight=Math.max(1,Math.ceil(len(start.p,end.p)/1.1));for(let k=1;k<=straight;k++)append(mix(start.p,end.p,k/straight));
  const a=end.p,d=next.p,b=add(a,end.u,end.trim*.78),c=add(d,next.u,-next.trim*.78);
  for(let k=1;k<=12;k++){const t=k/12,s=1-t;append([s*s*s*a[0]+3*s*s*t*b[0]+3*s*t*t*c[0]+t*t*t*d[0],s*s*s*a[1]+3*s*s*t*b[1]+3*s*t*t*c[1]+t*t*t*d[1]]);}
 }
 if(len(points[0],points.at(-1))<.001)points.pop();
 const lengths=[0];for(let i=0;i<points.length;i++)lengths.push(lengths.at(-1)+len(points[i],points[(i+1)%points.length]));
 return {points,lengths,length:lengths.at(-1)};
}
export function routePoint(route,distance,out=[0,0]){
 const d=mod(distance,route.length),ls=route.lengths;let lo=0,hi=ls.length-1;while(hi-lo>1){const mid=(lo+hi)>>1;if(ls[mid]<=d)lo=mid;else hi=mid;}
 const a=route.points[lo],b=route.points[(lo+1)%route.points.length],t=(d-ls[lo])/(ls[lo+1]-ls[lo]);
 out[0]=a[0]+(b[0]-a[0])*t;out[1]=a[1]+(b[1]-a[1])*t;return out;
}
export function routePose(route,distance,out={x:0,z:0,yaw:0},p=[0,0],a=[0,0],b=[0,0]){
 routePoint(route,distance,p);routePoint(route,distance-.7,a);routePoint(route,distance+.7,b);
 out.x=p[0];out.z=p[1];out.yaw=Math.atan2(b[0]-a[0],b[1]-a[1]);return out;
}
function cycleClear(route,roads){
 const nearby=roads.filter(r=>route.points.some(p=>pointSegmentDistance(p,r.a,r.b)<r.width/2+5));
 const p={};for(let d=0;d<route.length;d+=.9){routePose(route,d,p);const sx=Math.sin(p.yaw),cz=Math.cos(p.yaw);
  for(const [w,l] of [[-.83,-1.66],[-.83,1.66],[.83,-1.66],[.83,1.66],[0,0]]){
   const q=[p.x+cz*w+sx*l,p.z-sx*w+cz*l];
   if(!nearby.some(e=>pointSegmentDistance(q,e.a,e.b)<=e.width*.5-.10))return false;
  }
 }return true;
}
export function buildTrafficRoutes(graph,compat=true){
 const nodes=new Map(graph.nodes.map(n=>[n.id,n.p])),edges=graph.edges.filter(e=>e.kind!=='service'&&e.width>=5.5&&len(e.a,e.b)>=6&&Math.max(Math.hypot(...e.a),Math.hypot(...e.b))<285);
 const adj=new Map();for(const e of edges){for(const [a,b] of [[e.from,e.to],[e.to,e.from]]){if(!adj.has(a))adj.set(a,[]);adj.get(a).push({next:b,e});}}
 for(const list of adj.values())list.sort((a,b)=>a.e.key.localeCompare(b.e.key));
 const candidates=[],seen=new Set();
 for(const edge of edges){
  // Shortest alternate path creates a closed, non-U-turn neighborhood loop.
  const queue=[edge.to],prev=new Map([[edge.to,null]]);for(let j=0;j<queue.length&&!prev.has(edge.from);j++)for(const step of adj.get(queue[j])??[]){if(step.e===edge||prev.has(step.next))continue;prev.set(step.next,{node:queue[j],edge:step.e});queue.push(step.next);}
  if(!prev.has(edge.from))continue;
  const revNodes=[edge.from],revEdges=[];let k=edge.from;while(k!==edge.to){const p=prev.get(k);revEdges.push(p.edge);k=p.node;revNodes.push(k);}
  const ids=[edge.from,...revNodes.slice(1).reverse()],es=[edge,...revEdges.reverse()];
  if(ids.length<3||ids.length>11||ids.length!==es.length)continue;
  const key=es.map(e=>e.key).sort().join('|');if(seen.has(key))continue;seen.add(key);
  const ps=ids.map(id=>nodes.get(id));if(ps.some((p,i)=>{const u=dir(ps[(i+ps.length-1)%ps.length],p),v=dir(p,ps[(i+1)%ps.length]);return u[0]*v[0]+u[1]*v[1]<-.72;}))continue;
  const route=polyline(ps,es);if(route.length<65||route.length>250||!cycleClear(route,graph.edges))continue;
  const center=ps.reduce((a,p)=>[a[0]+p[0]/ps.length,a[1]+p[1]/ps.length],[0,0]),radius=Math.hypot(...center),sector=Math.floor(mod(Math.atan2(center[1],center[0])+Math.PI,Math.PI*2)*4/Math.PI);
  candidates.push({...route,id:'route:'+edge.key,edgeKeys:es.map(e=>e.key),nodeIds:ids,center,radius,sector,score:radius+cityRandom(key,'F loop rank')*65});
 }
 candidates.sort((a,b)=>a.score-b.score||a.id.localeCompare(b.id));
 const out=[],used=new Set(),limit=compat?LIVING_LIMITS.webRoutes:LIVING_LIMITS.fullRoutes,carCap=compat?LIVING_LIMITS.webCars:LIVING_LIMITS.fullCars;
 const fit=r=>!r.nodeIds.some(id=>used.has(id))&&!out.some(q=>q.points.some(p=>r.points.some(v=>len(p,v)<5.2)));
 let cars=0;
 const addRoute=r=>{if(out.length>=limit||cars+2>carCap||!fit(r))return false;const count=Math.min(4,Math.max(2,Math.floor(r.length/37)),carCap-cars);const speed=5.0+cityRandom(r.id,'F speed')*3.0;out.push({...r,count,speed,offset:cityRandom(r.id,'F phase')*r.length});r.nodeIds.forEach(id=>used.add(id));cars+=count;return true;};
 for(let pass=0;pass<2;pass++)for(let sector=0;sector<8;sector++){const r=candidates.find(r=>r.sector===sector&&fit(r));if(r)addRoute(r);}
 for(const r of candidates)if(out.length<limit)addRoute(r);
 return out;
}
export function trafficDistance(route,index,time){return route.offset+route.length*index/route.count+time*route.speed;}
export function windowSuiteState(id,suite,use,initial,time){
 const interval=use==='office'?240:use==='hotel'?210:use==='retail'?270:180;
 const first=90+cityRandom(id,suite,'F first occupancy')*180;
 if(time<first)return initial;
 const epoch=Math.floor((time-first)/interval);
 const chance=use==='hotel'?.48:use==='residential'?.39:use==='retail'?.26:.26;
 return cityRandom(id,suite,epoch,'F occupied')<chance;
}
export function activityLight(day){return .035+.965*(1-smooth((clamp(day,0,1)-.12)/.70));}
export function beaconPulse(seconds,index){const phase=mod(seconds+index*.93,5.2+index*.15);return smooth(phase/.14)*(1-smooth((phase-.46)/.32));}
export function aircraftAt(seconds,index=0,out={x:0,y:0,z:0,yaw:0}){
 const a=seconds*.009+index*2.1,r=252+index*18;out.x=Math.sin(a)*r;out.z=Math.cos(a)*r;out.y=112+6*Math.sin(a*.5);out.yaw=Math.atan2(Math.cos(a),-Math.sin(a));return out;
}
