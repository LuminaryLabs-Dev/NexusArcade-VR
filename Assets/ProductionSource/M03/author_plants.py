"""M03: deterministic node-based botanical growth in native Blender.
Visual developmental proxies, not a scientific plant physiology solver.
Both representations use one persistent graph of shoot ancestry and organs.
blender -b --python author_plants.py -- --out DIR [--sample] [--render]
"""
import argparse,bpy,math,random,json,pathlib,sys,gzip,hashlib
from mathutils import Vector as V
from math import sin,cos,pi,sqrt
p=argparse.ArgumentParser();p.add_argument('--out',type=pathlib.Path,required=True);p.add_argument('--sample',action='store_true');p.add_argument('--render',action='store_true');A=p.parse_args(sys.argv[sys.argv.index('--')+1:]);O=A.out;O.mkdir(parents=True,exist_ok=True)
UP=V((0,0,1));G=pi*(3-sqrt(5));TAU=2*pi
# ID, architecture, mature height/spread, shoots, leaf length/width ratio, outline, pigments, reproductive habit/pigment.
S=[
('boxwood','shrub',.60,.62,7,.073,.56,'oval','42642e','79a04b','none','ffffff'),
('japanese_holly','shrub',.78,.56,6,.083,.40,'serrate','254e35','63934d','none','ffffff'),
('dwarf_juniper','conifer',.46,.82,7,.050,.14,'needle','365f54','92ac82','none','ffffff'),
('dwarf_pittosporum','shrub',.72,.67,6,.124,.40,'spoon','3a682d','b2bc6a','none','ffffff'),
('dwarf_yew','conifer',.82,.55,6,.071,.16,'needle','234f3b','628253','none','ffffff'),
('hosta','rosette',.42,.78,23,.29,.63,'heart','326441','b0c878','none','ffffff'),
('heuchera','rosette',.39,.59,26,.19,.74,'lobed','703d57','b68797','none','ffffff'),
('bergenia','rosette',.41,.66,23,.25,.65,'round','456b3c','8a9f51','cluster','d87398'),
('japanese_aralia','rosette',.76,.86,20,.36,.88,'palmate','326b40','74a95a','none','ffffff'),
('cast_iron_plant','rosette',.68,.56,26,.44,.23,'lance','254f36','589058','none','ffffff'),
('lavender','flower',.62,.52,16,.13,.22,'lance','637f6b','aac0a0','spike','9571c5'),
('salvia','flower',.71,.56,12,.135,.37,'serrate','3f723d','8ba95e','spike','6850b9'),
('hydrangea','flower',.65,.77,10,.17,.56,'serrate','347342','85b65e','cluster','c5a6dc'),
('geranium','flower',.42,.65,14,.135,.72,'lobed','426b32','90a958','umbel','e65e72'),
('chrysanthemum','flower',.52,.58,14,.11,.51,'lobed','3d743c','7ba44b','daisy','e6ae37'),
('japanese_forest_grass','grass',.40,.77,70,.52,.062,'blade','91b843','d6db76','none','ffffff'),
('blue_fescue','grass',.34,.51,96,.38,.033,'blade','527e8c','a8b5b3','none','ffffff'),
('fountain_grass','grass',.68,.80,65,.62,.048,'blade','57843c','b0ba6b','plume','bea58a'),
('sword_fern','fern',.54,.82,19,.57,.13,'lance','347139','85a75c','none','ffffff'),
('maidenhair_fern','fern',.43,.65,20,.44,.15,'fan','438243','96bc69','none','ffffff')]
def unit(v):return v.normalized() if v.length>1e-8 else UP.copy()
def basis(d):
 d=unit(d);u=unit(d.cross(UP if abs(d.z)<.92 else V((0,1,0))));return u,unit(d.cross(u))
def col(h):
 c=[int(h[i:i+2],16)/255 for i in (0,2,4)];return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c)
def mix(a,b,t):return tuple(x*(1-t)+y*t for x,y in zip(a,b))
def jv(v):return [round(float(x),7) for x in v]
class Growth:
 def __init__(self,s,seed):self.s=s;self.seed=seed;self.R=random.Random(seed);self.nodes=[];self.axes=[];self.organs=[];self.blooms=[];self.cells={};self.history=[]
 def key(self,p):return tuple(math.floor(x/.058) for x in p)
 def node(self,p,parent,axis,age,radius):
  i=len(self.nodes);self.nodes.append((p.copy(),parent,axis,age,radius));self.cells.setdefault(self.key(p),[]).append(i);return i
 def spawn(self,j,d,L,r,order,n,bend):self.axes.append(dict(ns=[j],d=unit(d),initial=unit(d),L=L,r=r,order=order,n=n,bend=bend,age=0,resource=1.))
 def crowd(self,p,i,t):
  k=self.key(p);v=V((0,0,0));n=0
  for x in (-1,0,1):
   for y in (-1,0,1):
    for z in (-1,0,1):
     for j in self.cells.get((k[0]+x,k[1]+y,k[2]+z),[]):
      q,_,a,age,_=self.nodes[j];d=p-q;dist=d.length
      if a!=i and age<t and .007<dist<.044:v+=d.normalized()*(1-dist/.044);n+=1
  return v,n
 def run(self):
  id,kind,h,w,nshoot,L,ratio,shape,c1,c2,bloom,fc=self.s;R=self.R;root=self.node(V((0,0,0)),-1,-1,0,.01)
  for i in range(nshoot):
   a=i*G+R.uniform(-.2,.2);r=V((cos(a),sin(a),0));woody=kind in ('shrub','conifer')
   if woody:d=r*(.77 if id=='dwarf_juniper' else .43)+UP*.9;l=h*R.uniform(.67,1.02);rad=.010;n=9;b=.16
   elif kind=='rosette':d=r*R.uniform(.45,.95)+UP*.68;l=h*R.uniform(.27,.78);rad=.004;n=7;b=.37
   elif kind=='flower':d=r*R.uniform(.22,.67)+UP*.92;l=h*R.uniform(.60,.95);rad=.0047;n=9;b=.17
   else:d=r*R.uniform(.27,.58)+UP*.93;l=L*R.uniform(.72,1.15);rad=.0025;n=12;b=1.0 if kind=='grass' else .80
   self.spawn(root,d,l,rad,0,n,b)
  for t in range(1,36):
   born=[];active=0
   for i,a in enumerate(self.axes[:]):
    k=a['age'];n=a['n'];
    if k>=n:continue
    active+=1;old=a['ns'][-1];p=self.nodes[old][0];d=a['d'];f=(k+1)/n;push,count=self.crowd(p+d*.025,i,t);a['resource']=max(.64,1-count*.024)
    rad=unit(V((a['initial'].x,a['initial'].y,.001)));jitter=V((R.uniform(-.10,.10),R.uniform(-.10,.10),R.uniform(-.055,.055)))
    # Light and directional growth, gravity-like arching, crowd avoidance and resource-dependent extension.
    d=unit(d+V((.009,-.006,.065 if kind not in ('grass','fern') else .013))+rad*a['bend']*.24-UP*a['bend']*.22*f+push*.045+jitter)
    if kind in ('grass','fern'):d=unit(d-UP*.28*f*f)
    q=p+d*(a['L']/n*a['resource']);q.z=max(.0,q.z);idx=self.node(q,old,i,t,a['r']*max(.12,(1-f)**.66));a['ns'].append(idx);a['age']+=1;a['d']=d
    if woody and a['order']<2 and k in ((2,4,6) if a['order']==0 else (2,)):
     u,v=basis(d);angle=i*G+k*G;direction=unit(d*.42+(u*cos(angle)+v*sin(angle))*.82+UP*.12);l=a['L']*(.49 if a['order']==0 else .43)*R.uniform(.82,1.14)*(1-.30*f);born.append((idx,direction,l,a['r']*.53,a['order']+1,5 if a['order']==0 else 3,.23))
    if kind=='flower' and id in ('hydrangea','geranium','chrysanthemum') and a['order']==0 and k in (3,):
     u,v=basis(d);born.append((idx,unit(d*.63+(u*cos(i*G)+v*sin(i*G))*.7),h*.23,.0024,1,4,.20))
   for b in born:self.spawn(*b)
   self.history.append([t,len(self.nodes),len(self.axes),active,len(born)])
   if not active:break
  # The organs grow from nodes of the completed supporting axes, never from scattered free points.
  for i,a in enumerate(self.axes):
   ns=a['ns'];n=len(ns)-1
   for k,j in enumerate(ns[1:],1):
    p=self.nodes[j][0];d=unit(p-self.nodes[ns[k-1]][0]);u,v=basis(d)
    if kind in ('shrub','conifer') and (a['order']>0 or k>n*.55):
     count=2 if kind=='shrub' else 3
     if id=='dwarf_pittosporum' and k==n:count=4
     for m in range(count):
      az=k*G+i*.38+m*TAU/count;di=unit((u*cos(az)+v*sin(az))*.83+d*.61+UP*.13);self.organs.append((j,di,L*R.uniform(.75,1.20),ratio,shape,R.random()))
    elif kind=='rosette' and k==n:
     rad=unit(V((p.x,p.y,.03)));di=unit(rad*.92+UP*(.85 if id=='cast_iron_plant' else .33));self.organs.append((j,di,L*R.uniform(.79,1.17),ratio,shape,R.random()))
    elif kind=='flower' and k<n and k%2==0:
     for m in range(2):
      az=k*G+i*.41+m*pi;di=unit((u*cos(az)+v*sin(az))*.88+d*.20+UP*.20);self.organs.append((j,di,L*R.uniform(.80,1.18)*(1-.32*k/n),ratio,shape,R.random()))
    elif kind=='fern' and k>1:
     factor=sin(pi*(k-.55)/n)**.65
     for m in (-1,1):
      di=unit(V((-d.y,d.x,.10))*m+d*.27);self.organs.append((j,di,L*(.23 if id=='sword_fern' else .14)*factor*R.uniform(.86,1.14),.36 if id=='sword_fern' else .88,'lance' if id=='sword_fern' else 'fan',R.random()))
   if bloom!='none' and kind=='flower' and (a['order']==0 or (id=='hydrangea' and i%2==0)):self.blooms.append((ns[-1],d,bloom,R.uniform(.83,1.16)))
   if id=='bergenia' and i%6==0:self.blooms.append((ns[-1],UP,'cluster',.57))
   if id=='fountain_grass' and i%6==0:self.blooms.append((ns[-1],d,'plume',R.uniform(.8,1.18)))
  return self
 def serial(self):return dict(id=self.s[0],seed=self.seed,history=self.history,nodes=[[jv(p),parent,axis,age,r] for p,parent,axis,age,r in self.nodes],axes=[dict(nodes=a['ns'],order=a['order'],resource=a['resource']) for a in self.axes],organs=[[j,jv(d),l,r,s,t] for j,d,l,r,s,t in self.organs],blooms=[[j,jv(d),s,k] for j,d,s,k in self.blooms])
class Surface:
 def __init__(self):self.v=[];self.f=[];self.c=[]
 def vtx(self,p,c):self.v.append(tuple(p));self.c.append(c);return len(self.v)-1
 def quad(self,a,b,c,d):self.f.extend([(a,b,c),(a,c,d)])
 def tube(self,points,radii,sides,c):
  if len(points)<2:return
  start=len(self.v)
  for k,p in enumerate(points):
   d=unit(points[min(k+1,len(points)-1)]-points[max(k-1,0)]);u,v=basis(d)
   for j in range(sides):
    a=j*TAU/sides;self.vtx(p+(u*cos(a)+v*sin(a))*radii[k],mix(c,(.08,.055,.027),.20*(1-cos(a))))
  for k in range(len(points)-1):
   for j in range(sides):
    a=start+k*sides+j;b=start+k*sides+(j+1)%sides;self.quad(a,b,b+sides,a+sides)
  self.f.extend((start,start+j+1,start+j) for j in range(1,sides-1));end=start+(len(points)-1)*sides;self.f.extend((end,end+j,end+j+1) for j in range(1,sides-1))
 def leaf(self,p,d,L,ratio,shape,c1,c2,tint,detail,petal=False):
  d=unit(d);side=unit(d.cross(UP)) if abs(d.z)<.96 else V((1,0,0));normal=unit(side.cross(d));normal=normal if normal.z>=0 else -normal
  nu,nv=(6,3) if detail else (3,1)
  if shape in ('heart','round','lobed','palmate'):nu,nv=(12,8) if detail else (4,2)
  if shape=='lobed_flower':nu,nv=(7,5) if detail else (3,1)
  if shape in ('needle','blade'):nu,nv=(6,2) if detail else (2,1)
  if petal:nu,nv=(3,2) if detail else (2,1)
  start=len(self.v);bend=.24 if shape in ('lance','blade','needle') else .10
  for i in range(nu+1):
   t=i/nu
   if shape=='spoon':width=max(.022,sin(pi*t)**.65*(.48+.75*t))
   elif shape=='heart':width=max(.026,sin(pi*t**.70)**.74)
   elif shape=='round':width=max(.035,sin(pi*t)**.52)
   elif shape=='fan':width=max(.02,sin(pi*t*.80)**.74*(.58+.58*t))*(1-.54*max(0,(t-.85)/.15))
   elif shape in ('blade','needle'):width=max(.025,(1-t)**.68*(.65+.35*sin(pi*t)))
   else:width=max(.018,sin(pi*t)**(.72 if shape=='oval' else .94))
   if shape in ('lobed','palmate','lobed_flower'):width*=.70+.30*cos((t-.1)*pi*(7 if shape=='palmate' else 5))**2
   if shape=='serrate':width*=1 if i%2==0 else .81
   for j in range(nv+1):
    u=j/nv*2-1;e=abs(u);v=p+d*(L*t)+side*(u*L*ratio*width*.5)+normal*(L*(.075*sin(pi*t)-bend*t*t-.06*e**1.7*width));
    if petal:v+=normal*(L*.12*t*t)
    vein=(.14*(1-e)**7+.08*max(0,cos(t*38-e*5))**9) if detail and not petal else 0
    self.vtx(v,mix(c1,c2,max(0,min(1,.06+.34*tint+.18*t+vein+.07*e))))
  for i in range(nu):
   for j in range(nv):
    a=start+i*(nv+1)+j;self.quad(a,a+1,a+nv+2,a+nv+1)
 def flower(self,p,d,kind,s,c,detail):
  u,v=basis(d);gold=col('d8b54e');dark=mix(c,col('482f32'),.42);stem=col('6e8551')
  def fl(o,n,r,k):
   a,b=basis(n)
   for i in range(k):
    q=i*TAU/k;self.leaf(o,unit(a*cos(q)+b*sin(q)+n*.29),r,.65,'spoon',c,mix(c,(.85,.77,.65),.29),.38,detail,True)
   self.tube([o,o+n*r*.15],[r*.17,r*.16],6 if detail else 4,gold)
  if kind=='spike':
   h=.19*s;self.tube([p,p+d*h],[.0035,.0009],6 if detail else 4,stem);count=10 if detail else 6
   for k in range(count):
    q=k*G;n=unit(u*cos(q)+v*sin(q)+d*.40);fl(p+d*h*(k+.4)/count,n,.036*s*(1-.38*k/count),3 if detail else 2)
  elif kind in ('cluster','umbel'):
   count=(12 if kind=='cluster' else 6) if detail else (4 if kind=='cluster' else 3);R=(.080 if kind=='cluster' else .065)*s
   for k in range(count):
    q=k*G;r=R*sqrt((k+.5)/count);o=p+u*cos(q)*r+v*sin(q)*r+d*(R*.78*(1-r/R)+.015);n=unit(d+u*cos(q)*.30+v*sin(q)*.30);self.tube([p,o],[.0017,.0008],4,stem);fl(o,n,R*.30,4 if kind=='cluster' else 5)
  elif kind=='daisy':
   for row,num in enumerate([12,9,6] if detail else [7,4]):
    for k in range(num):
     q=(k+.35*row)*TAU/num;self.leaf(p+d*.004*row,unit(u*cos(q)+v*sin(q)+d*(.12+row*.25)),.063*s*(1-.22*row),.31,'lance',c,gold,.43,detail,True)
   self.tube([p,p+d*.009*s],[.015*s,.012*s],10 if detail else 6,dark)
  elif kind=='plume':
   h=.19*s;self.tube([p,p+d*h],[.003,.0012],5 if detail else 4,dark);n=28 if detail else 12
   for k in range(n):
    f=(k+.5)/n;q=k*G;r=.053*s*sin(pi*f)**.7;self.leaf(p+d*h*f,unit(u*cos(q)+v*sin(q)+d*.45),r,.16,'needle',c,mix(c,(.8,.7,.49),.32),.3,detail)
 def blade(self,ps,width,c1,c2,detail):
  if not detail:ps=ps[::3]+([ps[-1]] if ps[-1]!=ps[::3][-1] else [])
  nv=4 if detail else 2;start=len(self.v)
  for k,p in enumerate(ps):
   t=k/(len(ps)-1);d=unit(ps[min(k+1,len(ps)-1)]-ps[max(0,k-1)]);side=unit(d.cross(UP));normal=unit(side.cross(d));w=width*max(.02,(1-t)**.75)
   for j in range(nv+1):
    u=j/nv*2-1;self.vtx(p+side*(u*w*.5)+normal*(w*.23*(1-abs(u))),mix(c1,c2,.15+.52*t+.1*(1-abs(u))))
  for k in range(len(ps)-1):
   for j in range(nv):
    a=start+k*(nv+1)+j;self.quad(a,a+1,a+nv+2,a+nv+1)
def build(g,level):
 detail=level==0;id,kind,h,w,nshoot,L,ratio,shape,c1,c2,bloom,fc=g.s;C=col(c1);D=col(c2);stem=col('586941' if kind in ('shrub','conifer') else '6a873e');s=Surface();ends={a['ns'][-1] for a in g.axes};selected=[]
 for i,organ in enumerate(g.organs):
  j,d,l,r,shape,tint=organ
  if not detail and kind in ('shrub','conifer','fern') and i%4!=0 and j not in ends:continue
  if not detail and kind=='flower' and i%2:continue
  selected.append(organ)
 anchor={j for j,*_ in selected}|{a['ns'][0] for a in g.axes}|{j for j,*_ in g.blooms}
 for i,a in enumerate(g.axes):
  ns=a['ns'];ps=[g.nodes[j][0] for j in ns];radii=[a['r']]+[g.nodes[j][4] for j in ns[1:]]
  if kind=='grass':
   if detail or i%2==0 or i==max(range(len(g.axes)),key=lambda k:max(g.nodes[j][0].z for j in g.axes[k]['ns'])):s.blade(ps,L*ratio,C,D,detail)
  else:
   if not detail:
    idx=[k for k,j in enumerate(ns) if k%3==0 or j in anchor or k==len(ns)-1];ps=[ps[k] for k in idx];radii=[radii[k] for k in idx]
   s.tube(ps,radii,7 if detail else 3,stem)
 for j,d,l,r,shape,tint in selected:
  p=g.nodes[j][0];s.leaf(p,d,l,r,'lobed_flower' if kind=='flower' and shape=='lobed' else shape,C,D,tint,detail)
  if detail and kind in ('rosette','flower'):s.tube([p,p+d*min(l*.12,.018)],[.0024,.0013],5,stem)
 for i,(j,d,k,scale) in enumerate(g.blooms):
  if detail or i%2==0 or j==max(g.blooms,key=lambda q:g.nodes[q[0]][0].z)[0]:s.flower(g.nodes[j][0],d,k,scale,col(fc),detail)
 return s

def make_mat():
 m=bpy.data.materials.new('M03 botanical pigment');m.use_nodes=True;m.use_backface_culling=False;n=m.node_tree.nodes;p=n.get('Principled BSDF');p.inputs['Roughness'].default_value=.70;p.inputs['Metallic'].default_value=0;c=n.new('ShaderNodeVertexColor');c.layer_name='BotanicalColor';m.node_tree.links.new(c.outputs['Color'],p.inputs['Base Color']);return m
def obj(name,s,mat):
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(s.v,[],s.f);mesh.update();o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o);mesh.materials.append(mat)
 a=mesh.color_attributes.new(name='BotanicalColor',type='FLOAT_COLOR',domain='POINT');a.data.foreach_set('color',[x for c in s.c for x in (*c,1.)]);mesh.color_attributes.active_color=a
 for p in mesh.polygons:p.use_smooth=True
 return o
def bounds(v):return [[min(p[k] for p in v) for k in range(3)],[max(p[k] for p in v) for k in range(3)]]
def export(objs,path):
 bpy.ops.object.select_all(action='DESELECT')
 for o in objs:o.select_set(True)
 bpy.context.view_layer.objects.active=objs[0];bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',use_selection=True,export_animations=False,export_materials='EXPORT')
def render(objs,rows,cols,path):
 for i,o in enumerate(objs):o.location=((i%cols-(cols-1)/2)*1.22,(rows-1-i//cols-(rows-1)/2)*1.35,0)
 bpy.ops.mesh.primitive_plane_add(size=50,location=(0,0,-.01));plane=bpy.context.object;m=bpy.data.materials.new('Review ground');m.use_nodes=True;m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.075,.092,.10,1);m.diffuse_color=(.075,.092,.10,1);plane.data.materials.append(m)
 scene=bpy.context.scene;scene.world=bpy.data.worlds.new("Review World");scene.world.use_nodes=True;scene.world.node_tree.nodes.get('Background').inputs['Color'].default_value=(.45,.5,.58,1);scene.world.node_tree.nodes.get('Background').inputs['Strength'].default_value=.25
 for pos,energy,size in [((0,-4,7),1300,7),((4,3,6),850,6),((-4,1,4),500,5)]:
  bpy.ops.object.light_add(type='AREA',location=pos);l=bpy.context.object;l.data.energy=energy;l.data.shape='DISK';l.data.size=size;l.rotation_euler=(V((0,0,0))-l.location).to_track_quat('-Z','Y').to_euler()
 bpy.ops.object.camera_add(location=(0,-8,10));cam=bpy.context.object;cam.rotation_euler=(V((0,0,.23))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=max(cols*1.22,rows*1.35*.88)+.30;scene.camera=cam
 scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=16;scene.cycles.use_denoising=True;scene.render.resolution_x=cols*280;scene.render.resolution_y=max(410,rows*300);scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.filepath=str(path);scene.view_settings.view_transform='AgX';bpy.ops.render.render(write_still=True)

bpy.ops.wm.read_factory_settings(use_empty=True);bpy.context.scene.unit_settings.system='METRIC';mat=make_mat();records=[];graphs=[];groups=[[],[],[],[]];high=[];allobjs=[]
indices=[0,5,10,15,18] if A.sample else list(range(20))
for i in indices:
 spec=S[i];g=Growth(spec,23031+i*139).run();graphs.append(g.serial());surfs=[build(g,0),build(g,1)];b0=bounds(surfs[0].v)
 z0=min(0,b0[0][2]) if b0[0][2]>-.015 else -.004;sz=spec[2]/max(.01,b0[1][2]-z0);xy=spec[3]/max(.01,b0[1][0]-b0[0][0],b0[1][1]-b0[0][1]);objects=[];stats=[]
 for level,s in enumerate(surfs):
  s.v=[(p[0]*xy,p[1]*xy,max(0,(p[2]-z0)*sz)) for p in s.v];o=obj(f'plant__{spec[0]}__LOD{level}',s,mat);objects.append(o);allobjs.append(o);stats.append(dict(lod=level,vertices=len(s.v),triangles=len(s.f),bounds=bounds(s.v)))
 groups[i//5].extend(objects);high.append(objects[0]);records.append(dict(id=spec[0],kind=spec[1],height=spec[2],spread=spec[3],seed=g.seed,nodes=len(g.nodes),axes=len(g.axes),organs=len(g.organs),flowers=len(g.blooms),lods=stats));print('PLANT',spec[0],len(g.nodes),len(g.axes),[x['triangles'] for x in stats],flush=True)
for i,objs in enumerate(groups):
 if not objs:continue
 p=O/f'botanical-{i}.glb';export(objs,p)
 with (O/f'botanical-{i}.glb.gz').open('wb') as dst:
  with gzip.GzipFile(filename='',fileobj=dst,mode='wb',compresslevel=9,mtime=0) as f:f.write(p.read_bytes())
(O/'growth-state.json').write_text(json.dumps(graphs,separators=(',',':')));(O/'plant-manifest.json').write_text(json.dumps(records,indent=2))
for i,o in enumerate(allobjs):o.location=((i//2%5)*1.25,(i//2//5)*1.25+(i%2)*6,0)
bpy.ops.wm.save_as_mainfile(filepath=str(O/('M03-Sample.blend' if A.sample else 'M03-Botanical.blend')))
if A.render:
 for o in allobjs:o.hide_render=True
 for o in high:o.hide_render=False
 render(high,1 if A.sample else 4,5,O/'botanical-review.png')
print('M03_BOTANICAL_COMPLETE',len(records),len(allobjs),flush=True)
