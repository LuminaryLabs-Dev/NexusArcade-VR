// Baked from the native M02 Blender meshes; millimetre/10 coordinates, shared closed prism topology.
import * as T from 'three';
const data={"palette":["#735748","#3c4855","#84939d","#24313b","#b58e56"],"triangles":[[0,2,1],[0,3,2],[0,4,3],[0,5,4],[0,6,5],[0,7,6],[8,9,10],[8,10,11],[8,11,12],[8,12,13],[8,13,14],[8,14,15],[0,1,9],[0,9,8],[1,2,10],[1,10,9],[2,3,11],[2,11,10],[3,4,12],[3,12,11],[4,5,13],[4,13,12],[5,6,14],[5,14,13],[6,7,15],[6,15,14],[7,0,8],[7,8,15]],"meshes":{"Bench":["Xt70EJf1oiH0EJf1LiKAEZf1LiIoFJf1oiG0FJf1Xt60FJf10t0oFJf10t2AEZf1Xt70EIn5oiH0EIn5LiKAEYn5LiIoFIn5oiG0FIn5Xt60FIn50t0oFIn50t2AEYn5Xt70EM/5oiH0EM/5LiKAEc/5LiIoFM/5oiG0FM/5Xt60FM/50t0oFM/50t2AEc/5Xt70EMH9oiH0EMH9LiKAEcH9LiIoFMH9oiG0FMH9Xt60FMH90t0oFMH90t2AEcH9Xt70EAf+oiH0EAf+LiKAEQf+LiIoFAf+oiG0FAf+Xt60FAf+0t0oFAf+0t2AEQf+Xt70EPkBoiH0EPkBLiKAEfkBLiIoFPkBoiG0FPkBXt60FPkB0t0oFPkB0t2AEfkBXt70ED8CoiH0ED8CLiKAET8CLiIoFD8CoiG0FD8CXt60FD8C0t0oFD8C0t2AET8CXt70EDEGoiH0EDEGLiKAETEGLiIoFDEGoiG0FDEGXt60FDEG0t0oFDEG0t2AETEGXt70EHcGoiH0EHcGLiKAEXcGLiIoFHcGoiG0FHcGXt60FHcG0t0oFHcG0t2AEXcGXt70EGkKoiH0EGkKLiKAEWkKLiIoFGkKoiG0FGkKXt60FGkK0t0oFGkK0t2AEWkKz+XwAJX3MejwAJX3qehoAZX3qehoEJX3MejgEJX3z+XgEJX3V+VoEJX3V+VoAZX3z+XwAIP6MejwAIP6qehoAYP6qehoEIP6MejgEIP6z+XgEIP6V+VoEIP6V+VoAYP6z+XwAH0FMejwAH0FqehoAX0FqehoEH0FMejgEH0Fz+XgEH0FV+VoEH0FV+VoAX0Fz+XwAGsIMejwAGsIqehoAWsIqehoEGsIMejgEGsIz+XgEGsIV+VoEGsIV+VoAWsIAeQAADz2/+kAADz2Oeo6ADz2Oeq2ADz2/+nwADz2AeTwADz2x+O2ADz2x+M6ADz2AeQAAMQJ/+kAAMQJOeo6AMQJOeq2AMQJ/+nwAMQJAeTwAMQJx+O2AMQJx+M6AMQJlOSgD272bOmgD272vOnwD272vOngEG72bOkwEW72lOQwEW72ROTgEG72ROTwD272lOSgD5IJbOmgD5IJvOnwD5IJvOngEJIJbOkwEZIJlOQwEZIJROTgEJIJROTwD5IJzxfwAJX3MRrwAJX3qRpoAZX3qRpoEJX3MRrgEJX3zxfgEJX3VxdoEJX3VxdoAZX3zxfwAIP6MRrwAIP6qRpoAYP6qRpoEIP6MRrgEIP6zxfgEIP6VxdoEIP6VxdoAYP6zxfwAH0FMRrwAH0FqRpoAX0FqRpoEH0FMRrgEH0FzxfgEH0FVxdoEH0FVxdoAX0FzxfwAGsIMRrwAGsIqRpoAWsIqRpoEGsIMRrgEGsIzxfgEGsIVxdoEGsIVxdoAWsIARYAADz2/xsAADz2ORw6ADz2ORy2ADz2/xvwADz2ARbwADz2xxW2ADz2xxU6ADz2ARYAAMQJ/xsAAMQJORw6AMQJORy2AMQJ/xvwAMQJARbwAMQJxxW2AMQJxxU6AMQJlBagD272bBugD272vBvwD272vBvgEG72bBswEW72lBYwEW72RBbgEG72RBbwD272lBagD5IJbBugD5IJvBvwD5IJvBvgEJIJbBswEZIJlBYwEZIJRBbgEJIJRBbwD5IJWuctBaL+phgtBaL+ABmHBaL+ABldB6L+phi3B6L+Wue3B6L+AOddB6L+AOeHBaL+WuctBV4BphgtBV4BABmHBV4BABldB14Bphi3B14BWue3B14BAOddB14BAOeHBV4B",[0,0,0,0,0,1,1,2,1,1,1,2,1,1]],"Sign":["D+yK6QAA8ROK6QAA/xSY6gAA/xRoFQAA8RN2FgAAD+x2FgAAAetoFQAAAeuY6gAAD+yK6YAC8ROK6YAC/xSY6oAC/xRoFYAC8RN2FoACD+x2FoACAetoFYACAeuY6oACjesc6cwBcxQc6cwB/xSo6cwB/xRg68wBcxTs68wBjevs68wBAetg68wBAeuo6cwBjesc6XADcxQc6XAD/xSo6XAD/xRg63ADcxTs63ADjevs63ADAetg63ADAeuo6XADjesUFMwBcxQUFMwB/xSgFMwB/xRYFswBcxTkFswBjevkFswBAetYFswBAeugFMwBjesUFHADcxQUFHAD/xSgFHAD/xRYFnADcxTkFnADjevkFnADAetYFnADAeugFHADH+sK7MwByesK7MwBBexG7MwBBey6E8wByev2E8wBH+v2E8wB4+q6E8wB4+pG7MwBH+sK7HADyesK7HADBexG7HADBey6E3ADyev2E3ADH+v2E3AD4+q6E3AD4+pG7HADNxQK7MwB4RQK7MwBHRVG7MwBHRW6E8wB4RT2E8wBNxT2E8wB+xO6E8wB+xNG7MwBNxQK7HAD4RQK7HADHRVG7HADHRW6E3AD4RT2E3ADNxT2E3AD+xO6E3AD+xNG7HAD",[3,4,4,4,4]]}};
const materials=data.palette.map((color,i)=>new T.MeshStandardMaterial({color,roughness:i===0?.69:.44,metalness:i===0?0:.55}));
const cached=new Map();
function parts(name){
 if(cached.has(name))return cached.get(name);
 const [encoded,colors]=data.meshes[name],bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)),view=new DataView(bytes.buffer),byColor=new Map();
 if(bytes.length!==colors.length*16*6)throw Error('Invalid Blender mesh data: '+name);
 for(let i=0;i<colors.length;i++){
  const col=colors[i];if(!byColor.has(col))byColor.set(col,[]);
  const pos=byColor.get(col);
  for(const tri of data.triangles)for(const n of tri)for(let j=0;j<3;j++)pos.push(view.getInt16((i*48+n*3+j)*2,true)*.0001);
 }
 const result=[...byColor].map(([col,pos])=>{const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));geometry.computeVertexNormals();geometry.computeBoundingBox();return {geometry,material:materials[col]};});
 cached.set(name,result);return result;
}
function assembly(name){
 const group=new T.Group();group.name='M02 '+name;
 for(const {geometry,material} of parts(name))group.add(new T.Mesh(geometry,material));
 return group;
}
export function addGroundedBench(parent,x,z,yaw){
 const b=assembly('Bench');b.position.set(x,.001,z);b.rotation.y=yaw;parent.add(b);return b;
}
// Artwork is recessed 16 mm from the front rim, with a clear opening on all four edges.
export function addMountedSign(parent,x,y,z,yaw,width,height,artwork){
 const mount=new T.Group();mount.name='M02 mounted sign';mount.position.set(x,y,z);mount.rotation.y=yaw;parent.add(mount);
 const frame=assembly('Sign');frame.scale.set(width,height,1);mount.add(frame);
 const face=new T.Mesh(new T.PlaneGeometry(width,height),artwork);face.position.z=.072;face.name='Sign artwork';mount.add(face);
 return mount;
}
