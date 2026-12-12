import * as T from 'three';
import {bakeCloudObstacles,cloudNoise,cloudBankAt} from '../../Project/Scenes/m05-visual-policy.mjs';
export function createCloudBanks(parent,bounds,profile,dynamic,enhanced=false,refined=false){
 const group=new T.Group();group.name='M05 drifting volumetric cloud banks';group.userData.triangleCategory='decoration';parent.add(group);
 const field=bakeCloudObstacles(bounds,128,128,enhanced?[-48,96]:[-48,64]),obstacle=new T.DataTexture(field.rgba,field.size,field.size),noise=new T.DataTexture(cloudNoise(),64,64);
 for(const tex of [obstacle,noise]){tex.minFilter=T.LinearFilter;tex.magFilter=T.LinearFilter;tex.generateMipmaps=false;tex.needsUpdate=true;}noise.wrapS=noise.wrapT=T.RepeatWrapping;
 const geometry=new T.PlaneGeometry(2,2),banks=[],eye=new T.Vector3(),center=new T.Vector3(),dir=new T.Vector3(),orient=new T.Matrix4(),up=new T.Vector3(0,1,0),q=new T.Quaternion(),lastPos=new T.Vector3();let last=-Infinity,seconds=0;
 for(let i=0;i<profile.cloudBanks;i++){
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,side:T.FrontSide,forceSinglePass:true,toneMapped:false,
   uniforms:{uNoise:{value:noise},uSolid:{value:obstacle},uExtent:{value:field.extent},uHeightMin:{value:field.heightMin},uHeightSpan:{value:field.heightSpan},uAirCloudLight:{value:new T.Color()},uAirCloudShadow:{value:new T.Color()},uAirActive:{value:0},uAirRefined:{value:refined?1:0},uCenter:{value:new T.Vector3()},uRadius:{value:new T.Vector3(1,1,1)},uClock:{value:0},uDay:{value:.65},uSlice:{value:1/profile.cloudSlices}},
   vertexShader:'varying vec3 vCloudWorld;void main(){vec4 world=modelMatrix*vec4(position,1.);vCloudWorld=world.xyz;gl_Position=projectionMatrix*viewMatrix*world;}',
   fragmentShader:`uniform sampler2D uNoise,uSolid;uniform vec3 uCenter,uRadius;uniform float uExtent,uClock,uDay,uSlice,uHeightMin,uHeightSpan,uAirActive,uAirRefined;uniform vec3 uAirCloudLight,uAirCloudShadow;varying vec3 vCloudWorld;
void main(){
 vec3 p=vCloudWorld,q=(p-uCenter)/uRadius;float envelope=1.-smoothstep(.42,1.0,dot(q,q));
 float roofFade=smoothstep(21.,26.,length(p.xz));
 vec2 mapUV=p.xz/(2.*uExtent)+.5;vec2 solid=texture2D(uSolid,clamp(mapUV,0.,1.)).rg;
 float top=solid.r*uHeightSpan+uHeightMin;float avoid=1.-solid.g*(1.-smoothstep(top,top+3.5,p.y));
 vec2 drift=vec2(uClock*.008,-uClock*.004);
 float n=texture2D(uNoise,p.xz*.037+vec2(p.y*.041,-p.y*.033)+drift).r;
 float m=texture2D(uNoise,p.xz*.086+vec2(-p.y*.061,p.y*.052)+drift*.37).r;
 float density=envelope*roofFade*avoid*smoothstep(.30,.72,.70*n+.30*m);
 float alpha=1.-exp(-density*mix(3.0,1.85,uAirRefined)*uSlice);
 if(alpha<.008)discard;
 vec3 shadow=mix(vec3(.075,.105,.18),vec3(.32,.40,.52),uDay);
 vec3 light=mix(vec3(.19,.26,.39),vec3(.79,.85,.90),uDay);
 shadow=mix(shadow,uAirCloudShadow,uAirActive);light=mix(light,uAirCloudLight,uAirActive);
 vec3 color=mix(shadow,light,clamp(.52+.33*q.y+.26*n,0.,1.));
 gl_FragColor=vec4(color,alpha);
 #include <colorspace_fragment>
}`});
  const slices=[];for(let j=0;j<profile.cloudSlices;j++){const mesh=new T.Mesh(geometry,material);mesh.name='M05 density slice '+i+'-'+j;group.add(mesh);dynamic.add(mesh);slices.push(mesh);}
  banks.push({material,slices});
 }
 const bankState=(i,time)=>{const s=cloudBankAt(i,time);if(refined){s.x*=1.35;s.z*=1.35;s.y+=5.2+i*.8;s.rx*=1.12;}return s;};
 function update(now,time,view,day,air=null){
  if(!view)return;seconds=time;view.getWorldPosition(eye);
  // Quantized orientation refresh; no geometry, texture, or material allocation in the frame loop.
  const refresh=now-last>=100||eye.distanceToSquared(lastPos)>.25;
  if(!refresh)return;last=now;lastPos.copy(eye);
  for(let i=0;i<banks.length;i++){
   const b=banks[i],s=bankState(i,time);center.set(s.x,s.y,s.z);dir.copy(eye).sub(center).normalize();if(dir.lengthSq()<.1)dir.set(0,0,1);
   orient.lookAt(eye,center,up);q.setFromRotationMatrix(orient);
   const dy=dir.y,flat=Math.sqrt(Math.max(0,1-dy*dy)),height=Math.hypot(s.ry*flat,s.rx*dy),depth=Math.hypot(s.rx*flat,s.ry*dy);
   const u=b.material.uniforms;u.uCenter.value.copy(center);u.uRadius.value.set(s.rx,s.ry,s.rx);u.uClock.value=time;u.uDay.value=day;u.uAirActive.value=air?1:0;if(air){const a=air.uAirCloudLight.value,b=air.uAirCloudShadow.value;u.uAirCloudLight.value.setRGB(a.x,a.y,a.z);u.uAirCloudShadow.value.setRGB(b.x,b.y,b.z);}
   for(let j=0;j<b.slices.length;j++){const m=b.slices[j],offset=((j+.5)/b.slices.length*2-1)*depth;m.position.copy(center).addScaledVector(dir,offset);m.quaternion.copy(q);m.scale.set(s.rx*1.04,height*1.04,1);}
  }
 }
 return {update,evidence:()=>({banks:banks.length,slicesPerBank:profile.cloudSlices,triangles:banks.length*profile.cloudSlices*2,obstacleCount:bounds.length,obstacleMapSize:field.size,heightRange:[field.heightMin,field.heightMin+field.heightSpan],enhanced,refined,depthTest:true,seconds,positions:banks.map((_,i)=>bankState(i,seconds))}),dispose(){geometry.dispose();obstacle.dispose();noise.dispose();for(const b of banks)b.material.dispose();}};
}
