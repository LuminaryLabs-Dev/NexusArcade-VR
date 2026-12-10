import bpy, math, json, struct, base64, os, sys
from mathutils import Vector
from math import sin,cos,pi
bpy.ops.wm.read_factory_settings(use_empty=True)
OUT=os.path.dirname(os.path.abspath(__file__))
PALETTE=['#b9d5d6','#4b8a9c','#d99345','#e7c68c','#172d3b','#f1f2e8','#365a3e','#66884c','#87a45b','#4a382c','#465460','#8e9ca5','#ab824f','#d6a0a3']
materials=[]
for i,c in enumerate(PALETTE):
 m=bpy.data.materials.new('M01_'+str(i)); m.diffuse_color=tuple(int(c[j:j+2],16)/255 for j in (1,3,5))+(1,);materials.append(m)
class Mesh:
 def __init__(self):self.v=[];self.f=[];self.c=[]
 def add(self,vs,fs,col):
  off=len(self.v);self.v.extend(vs);self.f.extend(tuple(i+off for i in f) for f in fs);self.c.extend([col]*len(fs))
 def box(self,x,y,z,w,h,d,col):
  self.add([(x+a*w/2,y+b*h/2,z+c*d/2) for a,b,c in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]],[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],col)
 def ellipsoid(self,x,y,z,rx,ry,rz,col,n=8,levels=4):
  vs=[(x,y-ry,z)]+[(x+rx*sin(pi*j/levels)*cos(2*pi*i/n),y-ry*cos(pi*j/levels),z+rz*sin(pi*j/levels)*sin(2*pi*i/n)) for j in range(1,levels) for i in range(n)]+[(x,y+ry,z)]
  fs=[(0,1+i,1+(i+1)%n) for i in range(n)]
  for j in range(levels-2):
   k=1+j*n;fs.extend((k+i,k+n+i,k+n+(i+1)%n,k+(i+1)%n) for i in range(n))
  fs.extend((len(vs)-1,1+(levels-2)*n+(i+1)%n,1+(levels-2)*n+i) for i in range(n));self.add(vs,fs,col)
 def object(self,name):
  # Author in Blender Z-up; source coordinates above are browser Y-up.
  me=bpy.data.meshes.new(name);me.from_pydata([(x,-z,y) for x,y,z in self.v],[],self.f);me.update();o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o)
  for m in materials:me.materials.append(m)
  for p,c in zip(me.polygons,self.c):p.material_index=c;p.use_smooth=True
  return o
# Fish faces +X. Sculpted body cross-sections; tail membrane, dorsal/anal/pectoral fins.
f=Mesh();rings=[(-.39,.015,.016),(-.30,.075,.045),(-.17,.14,.085),(.02,.165,.105),(.19,.145,.086),(.32,.09,.055),(.40,.035,.027)];n=8
vs=[(x,ry*cos(2*pi*j/n),rz*sin(2*pi*j/n)) for x,ry,rz in rings for j in range(n)]
fs=[];cols=[]
for i in range(len(rings)-1):
 for j in range(n):fs.append((i*n+j,(i+1)*n+j,(i+1)*n+(j+1)%n,i*n+(j+1)%n));cols.append(1 if j in [0,1,6,7] else 0)
f.v=vs;f.f=fs;f.c=cols
f.f.extend([tuple(reversed(range(n))),tuple(range((len(rings)-1)*n,len(rings)*n))]);f.c.extend([1,0])
f.add([(-.34,0,0),(-.64,.18,0),(-.58,.055,.012),(-.67,0,0),(-.58,-.055,.012),(-.64,-.18,0),(-.34,0,.018)],[(0,1,2),(0,2,3),(0,3,4),(0,4,5),(6,2,1),(6,3,2),(6,4,3),(6,5,4)],2)
f.add([(-.24,.10,0),(-.10,.23,0),(.09,.19,0),(.21,.12,0),(-.04,.14,.018)],[(0,1,4),(1,2,4),(2,3,4)],2)
f.add([(-.28,-.07,0),(-.12,-.20,0),(.04,-.14,0)],[(0,1,2)],3)
for s in [-1,1]:
 f.add([(.13,-.025,s*.08),(-.05,-.12,s*.21),(-.17,-.035,s*.15)],[(0,1,2)],3)
 f.ellipsoid(.275,.038,s*.067,.037,.039,.016,5,n=6,levels=3)
 f.ellipsoid(.288,.04,s*.080,.021,.023,.008,4,n=6,levels=3)
fish=f.object('Fish_Reef')
# Folded leaves with a stem and six blades.
l=Mesh()
for i in range(6):
 a=i*2.399963;dx,dz=cos(a),sin(a);y=.08+i*.048;length=.16-(i%3)*.018;w=.055
 pts=[(0,y,0),(dx*length*.43-dz*w,y+.075,dz*length*.43+dx*w),(dx*length,y+.15,dz*length),(dx*length*.43+dz*w,y+.075,dz*length*.43-dx*w),(dx*length*.48,y+.10,dz*length*.48)]
 l.add(pts,[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],6+i%3)
l.add([(-.012,0,0),(.012,0,0),(.008,.35,0),(-.008,.35,0)],[(0,1,2,3)],6)
leaf=l.object('Hedge_LeafSprig')
b=Mesh();b.box(0,.13,0,2.4,.26,1.8,10);b.box(0,.28,0,2.26,.04,1.66,9)
for z in [-.86,.86]:b.box(0,.31,z,2.4,.09,.08,11)
for x in [-1.16,1.16]:b.box(x,.31,0,.08,.09,1.64,11)
bed=b.object('Garden_Bed')
r=Mesh();r.box(0,.87,0,2.4,.075,.085,11);r.box(0,.21,0,2.4,.055,.055,10)
for x in [-1.15,1.15]:r.box(x,.45,0,.075,.9,.075,10);r.box(x,.025,0,.15,.05,.15,11)
for i in range(5):r.box((i-2)*.38,.51,0,.033,.66,.033,10)
rail=r.object('Garden_Rail')
s=Mesh();s.box(0,0,-.035,1,.24,.07,10)
for y in [-.116,.116]:s.box(0,y,.005,1,.018,.025,12)
for x in [-.49,.49]:s.box(x,0,.005,.02,.22,.025,12)
sign=s.object('Sign_Frame')
# Bake actual Blender mesh output as compact indexed triangles and material IDs.
def encode(o):
 me=o.data;me.calc_loop_triangles();v=[];idx=[];cols=[]
 for p in me.vertices:
  x,y,z=p.co;v.extend(round(a*1000) for a in (x,z,-y))
 for t in me.loop_triangles:idx.extend(t.vertices);cols.append(me.polygons[t.polygon_index].material_index)
 return [base64.b64encode(struct.pack('<'+'h'*len(v),*v)).decode(),base64.b64encode(struct.pack('<'+'H'*len(idx),*idx)).decode(),base64.b64encode(bytes(cols)).decode()]
data={o.name:encode(o) for o in [fish,leaf,bed,rail,sign]}
for i,o in enumerate([fish,leaf,bed,rail,sign]):o.location.x=i*3
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT,'M01-Environment.blend'))
for o in [fish,leaf,bed,rail,sign]:o.location=(0,0,0);bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,o.name+'.glb'),export_format='GLB',use_selection=True)
with open(os.path.join(OUT,'m01-meshes.json'),'w') as f:json.dump({'palette':PALETTE,'meshes':data},f,separators=(',',':'))
