// Conservative upper bound on triangle submissions for the flat WebGL showroom.
export const WEB_TRIANGLE_TARGET=260000;
export const WEB_TRIANGLE_LIMIT=300000;
export function meshTriangleCost(mesh){
 const g=mesh.geometry,total=g?.index?.count??g?.attributes?.position?.count??0;
 if(!Number.isSafeInteger(total)||total<0)throw Error('Invalid geometry count');
 const instances=mesh.isInstancedMesh?mesh.count:1;
 if(!Number.isSafeInteger(instances)||instances<0)throw Error('Invalid instance count');
 const start=Math.max(0,g?.drawRange?.start??0),end=Math.min(total,start+(g?.drawRange?.count??Infinity));
 const draw=(m,a,b)=>{
  if(!m||m.visible===false)return 0;
  const n=Math.max(0,Math.min(end,b)-Math.max(start,a));
  const passes=m.transparent&&m.side===2&&!m.forceSinglePass?2:1;
  return Math.ceil(n/3)*passes*instances;
 };
 if(Array.isArray(mesh.material))return (g.groups??[]).reduce((sum,r)=>sum+draw(mesh.material[r.materialIndex],r.start,r.start+r.count),0);
 return draw(mesh.material,0,total);
}
export function selectWebSubmissions(entries,target=WEB_TRIANGLE_TARGET,limit=WEB_TRIANGLE_LIMIT){
 if(!Number.isSafeInteger(target)||!Number.isSafeInteger(limit)||target<0||limit<target)throw Error('Invalid web budget');
 let mandatory=0,requested=0;
 for(const e of entries){if(!Number.isSafeInteger(e.cost)||e.cost<0)throw Error('Invalid draw cost');requested+=e.cost;if(e.required)mandatory+=e.cost;}
 if(mandatory>limit)return {ok:false,mandatory,requested,submitted:0,omitted:0,chosen:new Set()};
 // No sort or distance ranking is necessary when all draws fit.
 if(requested<=Math.max(target,mandatory))return {ok:true,mandatory,requested,submitted:requested,omitted:0,chosen:new Set(entries.map(e=>e.id))};
 const chosen=new Set(),optional=[];
 for(const e of entries){if(e.required)chosen.add(e.id);else optional.push(e);}
 let submitted=mandatory;
 const ceiling=Math.max(target,mandatory);
 optional.sort((a,b)=>a.priority-b.priority||a.distance-b.distance||a.id-b.id);
 for(const e of optional)if(submitted+e.cost<=ceiling){chosen.add(e.id);submitted+=e.cost;}
 return {ok:true,mandatory,requested,submitted,omitted:requested-submitted,chosen};
}
