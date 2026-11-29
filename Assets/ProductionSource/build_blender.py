import bpy, math, json, sys, os, pathlib, bmesh
from mathutils import Vector
from math import pi,sin,cos
ROOT=pathlib.Path(__file__).resolve().parents[1]
ARGS=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
P=int(ARGS[0]) if ARGS else 1
MODE=ARGS[1] if len(ARGS)>1 else 'cabinet'
S=bpy.context.scene
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene
S.unit_settings.system='METRIC';S.unit_settings.scale_length=1
S.render.engine='CYCLES';S.cycles.device='CPU';S.cycles.samples=16 if P<3 else 32;S.cycles.use_denoising=True
S.render.threads_mode='FIXED';S.render.threads=5
S.render.resolution_x=960;S.render.resolution_y=960;S.render.resolution_percentage=100
S.render.image_settings.file_format='PNG';S.view_settings.view_transform='AgX';S.world=bpy.data.worlds.new('Studio world');S.world.use_nodes=True;S.world.node_tree.nodes['Background'].inputs[0].default_value=(.12,.15,.21,1);S.world.node_tree.nodes['Background'].inputs[1].default_value=.22
M={};C={};asset_roots={}
def coll(name,parent=None):
 c=bpy.data.collections.new(name);(parent.children if parent else S.collection.children).link(c);return c
cab=coll('Cabinet');env=coll('Showroom');studio=coll('Review rig')
def put(o,c):
 for q in list(o.users_collection):q.objects.unlink(o)
 c.objects.link(o);return o
def empty(name,c,loc=(0,0,0)):
 o=bpy.data.objects.new(name,None);c.objects.link(o);o.location=loc;return o
def mat(name,color,metal=0,rough=.5,emission=0):
 a=bpy.data.materials.new(name);a.diffuse_color=(*color,1);a.use_nodes=True;bs=a.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*color,1);bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough
 if emission:bs.inputs['Emission Color'].default_value=(*color,1);bs.inputs['Emission Strength'].default_value=emission
 M[name]=a;return a
def texmat(name,path,emission=0,rough=.35):
 a=mat(name,(.9,.9,.9),0,rough,emission);nt=a.node_tree;bs=nt.nodes.get('Principled BSDF');im=nt.nodes.new('ShaderNodeTexImage');im.image=bpy.data.images.load(str(path),check_existing=True);im.image.pack();nt.links.new(im.outputs['Color'],bs.inputs['Base Color']);
 if emission:nt.links.new(im.outputs['Color'],bs.inputs['Emission Color'])
 return a
black=mat('Satin graphite',(.013,.017,.022),.18,.43);edge=mat('Black edge polymer',(.012,.015,.018),0,.48);gold=mat('Brushed champagne brass',(.50,.29,.085),.88,.36);steel=mat('Brushed steel',(.36,.39,.43),.88,.24);rubber=mat('Rubber',(.018,.021,.025),0,.72);dark=mat('Recesses',(.006,.009,.012),0,.7);door=mat('Service panel',(.038,.043,.05),.32,.43);glass=mat('Optical screen coating',(.025,.036,.05),.15,.13);light=mat('Warm diffusing lens',(.94,.72,.39),0,.28,3);cool=mat('Cabinet status cyan',(.10,.65,.75),0,.3,1.7);floor=mat('Charcoal porcelain',(.025,.031,.04),.18,.22);grout=mat('Floor joints',(.018,.021,.026),0,.82);wall=mat('Graphite acoustic laminate',(.026,.031,.039),0,.63);ceiling=mat('Ceiling graphite',(.07,.072,.077),0,.7);leather=mat('Cognac leather',(.19,.075,.033),0,.47);plant=mat('Foliage',(.065,.23,.095),0,.52);soil=mat('Soil',(.05,.028,.018),0,.9);cream=mat('Ivory type',(.83,.77,.62),.1,.4);red=mat('A ruby',(.55,.035,.026),.15,.26);green=mat('B emerald',(.035,.38,.115),.12,.25);blue=mat('X sapphire',(.026,.13,.51),.12,.25);yellow=mat('Y amber',(.86,.49,.035),.12,.25)
if P>=2:
 for a,scale,strength in [(black,180,.13),(door,160,.13),(wall,70,.20),(floor,45,.10),(leather,110,.22),(gold,150,.10)]:
  nt=a.node_tree;bs=nt.nodes.get('Principled BSDF');n=nt.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=scale;n.inputs['Detail'].default_value=2;tc=nt.nodes.new('ShaderNodeTexCoord');nt.links.new(tc.outputs['Generated'],n.inputs['Vector']);r=nt.nodes.new('ShaderNodeMapRange');rough=bs.inputs['Roughness'].default_value;r.inputs['To Min'].default_value=max(0,rough-strength/2);r.inputs['To Max'].default_value=min(1,rough+strength/2);nt.links.new(n.outputs['Fac'],r.inputs['Value']);nt.links.new(r.outputs['Result'],bs.inputs['Roughness'])
def mesh(name,vs,fs,material,c,root=None,bevel=0,clean=False):
 me=bpy.data.meshes.new(name);me.from_pydata(vs,[],fs);me.update();o=bpy.data.objects.new(name,me);c.objects.link(o)
 if clean:
  bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.000001);bmesh.ops.dissolve_limit(bm,angle_limit=.0005,verts=list(bm.verts),edges=list(bm.edges),use_dissolve_boundaries=False);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(me);bm.free();me.update()
 if material:o.data.materials.append(material)
 if root:o.parent=root
 if bevel:
  b=o.modifiers.new('Manufactured edge radius','BEVEL');b.width=bevel;b.segments=3 if P==2 else 2 if P==3 else 1;b.limit_method='ANGLE';b.angle_limit=.35;b.harden_normals=True
  n=o.modifiers.new('Weighted normals','WEIGHTED_NORMAL');n.keep_sharp=True
 return o
def prim(name,kind,loc,dims,material,c,root=None,bevel=0,rot=None):
 if kind=='box':bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.dimensions=dims;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 elif kind=='cyl':bpy.ops.mesh.primitive_cylinder_add(vertices=32 if P==2 and MODE=='cabinet' else 16,radius=1,depth=1,location=loc);o=bpy.context.object;o.dimensions=dims;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 elif kind=='sphere':bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,radius=1,location=loc);o=bpy.context.object;o.dimensions=dims;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 elif kind=='torus':bpy.ops.mesh.primitive_torus_add(major_segments=40 if P==2 and MODE=='cabinet' else 24,minor_segments=10 if P==2 and MODE=='cabinet' else 6,major_radius=dims[0],minor_radius=dims[1],location=loc);o=bpy.context.object
 o.name=name;put(o,c);o.data.materials.append(material)
 if root:o.parent=root
 if rot:o.rotation_euler=rot
 if kind!='box':
  for f in o.data.polygons:f.use_smooth=True
 if bevel:
  b=o.modifiers.new('Edge radii','BEVEL');b.width=bevel;b.segments=3 if P==2 else 2;b.limit_method='ANGLE';n=o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
 return o
def box(n,l,d,m,c,root=None,b=.002,rot=None):return prim(n,'box',l,d,m,c,root,b if P>=2 else 0,rot)
def cyl(n,l,d,m,c,root=None,rot=None):return prim(n,'cyl',l,d,m,c,root,.0005 if P==2 and MODE=='cabinet' else 0,rot)
def sphere(n,l,d,m,c,root=None,rot=None):return prim(n,'sphere',l,d,m,c,root,0,rot)
def line(n,a,b,r,m,c,root=None):
 v=Vector(b)-Vector(a);o=cyl(n,(Vector(a)+Vector(b))/2,(2*r,2*r,v.length),m,c,root);o.rotation_mode='QUATERNION';o.rotation_quaternion=v.to_track_quat('Z','Y');return o
def root_asset(i,name,c):
 r=empty(f'M{i:03}_{name}',c);r['asset_id']=f'M{i:03}';r['production_pass']=P;asset_roots[i]=r;return r
def quad(n,points,m,c,root=None):
 o=mesh(n,points,[(0,1,2,3)],m,c,root);uv=o.data.uv_layers.new(name='UVMap');coords=[(0,0),(1,0),(1,1),(0,1)];
 for f in o.data.polygons:
  for k in f.loop_indices:uv.data[k].uv=coords[o.data.loops[k].vertex_index]
 return o
def text_obj(n,text,loc,size,m,c,root=None,rot=(pi/2,0,0),align='CENTER',extrude=.001):
 cv=bpy.data.curves.new(n,'FONT');cv.body=text;cv.align_x=align;cv.align_y='CENTER';cv.size=size;cv.extrude=extrude;cv.bevel_depth=.0005 if P>=2 else 0;o=bpy.data.objects.new(n,cv);c.objects.link(o);o.location=loc;o.rotation_euler=rot;o.data.materials.append(m)
 if root:o.parent=root
 return o
records=json.loads((ROOT/'source/cad-meshes.json').read_text());games=json.loads((ROOT/'source/games.json').read_text());art={}
for g in games:
 for k in ('screen','marquee','side'):art[(g['id'],k)]=texmat(g['id']+' '+k,ROOT/'Assets/GameArtwork'/g['id']/(k+'.png'),2.4 if k=='screen' else 1.4 if k=='marquee' else 0)
materials={'panel':black,'door':door,'structure':steel,'bezel':gold,'screen':glass,'marquee':gold,'foot':rubber,'control':steel};controlm={'button_a':red,'button_b':green,'button_x':blue,'button_y':yellow}
cabroot=empty('NexusArcadeCabinet',cab)
# actual source has 25 parts, 38 solids. Retain parts, preserve geometry; parent pivots localized to their real moving pieces.
for i,r in enumerate(records,1):
 root=root_asset(i,r['name'],cab);root.parent=cabroot;root['source_part']=r['name'];root['source_parent']=r['parent'];root['source']='CadQuery 2.8 tessellation of hash-matched original Python'
 for k,s in enumerate(r['solids']):
  m=materials[r['category']];m=controlm.get(r['name'],m) if k else (steel if r['name'].startswith('button_') else m)
  if r['name']=='joystick':m=[rubber,steel,red][k] if k<3 else steel
  if r['category']=='foot':m=rubber if k==0 else steel
  b=.0009 if r['category'] in ('panel','door','bezel','marquee') and P>=2 else 0
  o=mesh(r['name']+f'__{k:02}',s['vertices'],s['faces'],m,cab,root,b,clean=True)
  if r['category'] in ('control','foot'):
   for f in o.data.polygons:f.use_smooth=len(f.vertices)<5
# display plane derived from exact CAD front face (y,z); UV correct front.
quad('LiveScreen',[(-.26,-.1215,1.17),(.26,-.1215,1.17),(.26,-.0515,1.45),(-.26,-.0515,1.45)],art[(games[2]['id'],'screen')],cab,asset_roots[15]);
quad('MarqueeArtwork',[(-.30,-.216,1.585),(.30,-.216,1.585),(.30,-.196,1.680),(-.30,-.196,1.680)],art[(games[2]['id'],'marquee')],cab,asset_roots[16]);
# side graphic inset on front-lower body as smaller badge rather than obscure silhouette
quad('SideArtwork_L',[(-.341,.26,.34),(-.341,-.19,.34),(-.341,-.19,.91),(-.341,.26,.91)],art[(games[2]['id'],'side')],cab,cabroot)
quad('SideArtwork_R',[(.341,-.19,.34),(.341,.26,.34),(.341,.26,.91),(.341,-.19,.91)],art[(games[2]['id'],'side')],cab,cabroot)
if P>=2 or MODE=='showroom':
 # 10 detail families. Glass is a perimeter lip so the gameplay image stays readable.
 r=root_asset(26,'ProtectiveDisplayGlass',cab);r.parent=cabroot
 for x in [-.263,.263]:line('Glass edge',(x,-.123,1.17),(x,-.053,1.45),.0015,glass,cab,r)
 for y,z in [(-.123,1.17),(-.053,1.45)]:line('Glass edge',(-.263,y,z),(.263,y,z),.0015,glass,cab,r)
 r=root_asset(27,'BrushedGoldTrim',cab);r.parent=cabroot
 prof=[(0,25),(760,25),(760,1750),(260,1750),(175,1690),(170,1580),(275,1520),(335,1270),(255,1120),(55,1060),(25,980),(0,930)]
 for x in [-.332,.332]:
  for a,b in zip(prof,prof[1:]+prof[:1]):line('Edge inlay',(x,(a[0]-380)/1000,a[1]/1000),(x,(b[0]-380)/1000,b[1]/1000),.0016,gold,cab,r)
 r=root_asset(28,'PerforatedSpeakerGrille',cab);r.parent=cabroot
 for x in [-.185,.185]:
  box('Grille plate',(x,-.378,.84),(.19,.006,.065),dark,cab,r,.001)
  if P<3 and not (P==2 and MODE=='showroom'):
   for j in range(4 if P==1 else 6):
    for k in range(10 if P==1 else 14):
     o=cyl('Perforation detail',(x+(k-(4.5 if P==1 else 6.5))*.012,-.382,.84+(j-(1.5 if P==1 else 2.5))*.009),(.0038,.0038,.002),steel,cab,r,(pi/2,0,0));o.modifiers.clear()
  else:
   gm=texmat('Speaker grille perforation',ROOT/'source/grille.png',0,.48) if 'Speaker grille perforation' not in M else M['Speaker grille perforation'];quad('Grille perforation map',[(x-.09,-.3825,.811),(x+.09,-.3825,.811),(x+.09,-.3825,.869),(x-.09,-.3825,.869)],gm,cab,r)
 r=root_asset(29,'VentAssembly',cab);r.parent=cabroot
 for z in [.98,1.07]:
  for k in range(12):box('Vent louver',((109+k*40+11-340)/1000,.385,z+.005),(.022,.007,.003),steel,cab,r,.0005)
 r=root_asset(30,'RecessedDoorHandle',cab);r.parent=cabroot
 for y,z in [(-.38,.50),(.38,.59)]:box('Handle recess',(0,y,z),(.10,.007,.035),dark,cab,r,.003);box('Handle grip',(0,y+(-.005 if y<0 else .005),z-.004),(.078,.009,.008),steel,cab,r,.001)
 r=root_asset(31,'SecurityLock',cab);r.parent=cabroot
 for y,z in [(-.381,.275),(.381,.21)]:cyl('Lock barrel',(.075,y,z),(.024,.024,.009),steel,cab,r,(pi/2,0,0));box('Key slot',(.075,y+(-.006 if y<0 else .006),z),(.012,.002,.003),dark,cab,r,.0004)
 r=root_asset(32,'ConcealedDoorHinge',cab);r.parent=cabroot
 for y,x,z in [(-.37,-.13,.29),(-.37,-.13,.49),(.37,-.17,.26),(.37,-.17,.55)]:box('Hinge leaf',(x,y,z),(.035,.01,.05),steel,cab,r,.001);cyl('Hinge pin',(x-.014,y,z),(.009,.009,.056),steel,cab,r)
 r=root_asset(33,'PanelFastenerSet',cab);r.parent=cabroot
 for x in [-.307,.307]:
  for z in [.13,.90,1.69]:cyl('Screw head',(x,-.382 if z<1 else -.20,z),(.009,.009,.003),steel,cab,r,(pi/2,0,0))
 r=root_asset(34,'JoystickDustGaiter',cab);r.parent=cabroot
 for k in range(4):prim('Gaiter fold','torus',(-.165,-.255,1.084+k*.005),(.021-k*.002,.003,0),rubber,cab,r)
 r=root_asset(35,'ElectricalInputSocket',cab);r.parent=cabroot;box('IEC housing',(.19,.384,.145),(.052,.013,.032),dark,cab,r,.002)
 for x in [.178,.19,.202]:box('Socket contact',(x,.392,.145),(.003,.003,.009),steel,cab,r,.0003)
# pivot control and door pieces using vertex translation and parent placement; keep world rest shape unchanged
for i in [6,8,17,18,19,20,21]:
 r=asset_roots[i]; children=list(r.children)
 if i==17:loc=Vector((-.165,-.255,1.079))
 elif i==6:loc=Vector((-.128,-.371,.222))
 elif i==8:loc=Vector((-.168,.364,.182))
 else:
  coords=[v.co.copy() for o in children if o.type=='MESH' for v in o.data.vertices];loc=sum(coords,Vector())/len(coords);loc.z=min(v.z for v in coords)+.005
 r.location=loc
 for o in children:
  if o.type=='MESH':
   for v in o.data.vertices:v.co-=loc
 r['rest_pivot_m']=list(loc)
# make original screen/controls identifiable
for i in [15,17,18,19,20,21]:asset_roots[i]['interaction_role']={15:'screen',17:'joystick',18:'X',19:'Y',20:'A',21:'B'}[i]
# shared environment source assets built in a separate library collection. Instances are placed by transforms.
lib=coll('Environment asset library');lib.hide_render=True;lib.hide_viewport=True
if MODE=='showroom':
 # independent roots in local coordinates; instance children linked to scene, not source library
 def er(i,n):return root_asset(i,n,lib)
 def bx(r,n,l,d,m,b=.01):return box(n,l,d,m,lib,r,b)
 def cy(r,n,l,d,m,rot=None):return cyl(n,l,d,m,lib,r,rot)
 # 36–42
 r=er(36,'ModularWallPanel');bx(r,'Wall backing',(0,0,1.65),(1.98,.16,3.3),wall);bx(r,'Brass reveal',(.95,-.095,1.65),(.015,.012,3.25),gold,.002);bx(r,'Base trim',(0,-.09,.12),(1.98,.025,.12),dark)
 r=er(37,'ArchitecturalWallCorner');bx(r,'Corner column',(0,0,1.65),(.24,.24,3.3),black);bx(r,'Inset brass',(0,-.126,1.65),(.04,.012,3.24),gold)
 r=er(38,'DecorativeFeatureWall');bx(r,'Feature backing',(0,0,1.65),(3.8,.19,3.3),black);[(bx(r,'Rib',(k*.24,-.12,1.65),(.14,.06,3.2),wall,.006)) for k in range(-7,8)];bx(r,'Feature band',(0,-.17,2.6),(3.6,.015,.045),gold)
 r=er(39,'RecessedDisplayAlcove');bx(r,'Alcove back',(0,0,1.4),(1.25,.12,2.8),wall);[bx(r,'Alcove side',(x,-.25,1.4),(.08,.55,2.8),black) for x in [-.62,.62]];bx(r,'Alcove header',(0,-.25,2.72),(1.25,.55,.12),black);bx(r,'Alcove light',(0,-.46,2.645),(1.08,.04,.018),light)
 r=er(40,'PolishedFloorModule');bx(r,'Porcelain tile',(0,0,-.026),(1.986,1.986,.052),floor,.003)
 r=er(41,'ArchitecturalCeilingModule');bx(r,'Acoustic ceiling tile',(0,0,0),(1.97,1.97,.075),ceiling,.002);[bx(r,'Ceiling seam',(x,0,-.05),(.014,1.99,.012),dark) for x in [-.98,.98]]
 r=er(42,'RaisedDisplayPlatform');bx(r,'Island platform',(0,0,.025),(1.34,1.30,.05),black,.015);bx(r,'Brass fascia',(0,-.651,.027),(1.3,.008,.019),gold,.003)
 # 43–46
 r=er(43,'RecessedCeilingSpotlight');cy(r,'Housing',(0,0,0),(.16,.16,.05),black);cy(r,'Lens',(0,0,-.028),(.11,.11,.015),light)
 r=er(44,'LinearWallLight');bx(r,'Strip housing',(0,0,0),(.05,.06,1.8),black,.01);bx(r,'Diffuser',(0,-.035,0),(.025,.009,1.74),light,.004)
 r=er(45,'SuspendedPendantLight');cy(r,'Suspension',(0,0,.28),(.013,.013,.56),steel);cy(r,'Shade',(0,0,-.025),(.44,.44,.065),gold);cy(r,'Diffuser',(0,0,-.067),(.37,.37,.024),light)
 r=er(46,'FloorAccentLight');bx(r,'Fixture',(0,0,.008),(.84,.032,.016),black,.003);bx(r,'Lens',(0,0,.019),(.78,.018,.005),light,.002)
 # 47–49
 r=er(47,'AdjustableArcadeStool');cy(r,'Base',(0,0,.035),(.42,.42,.045),black);cy(r,'Stem',(0,0,.33),(.065,.065,.56),steel);prim('Foot ring','torus',(0,0,.23),(.17,.012,0),gold,lib,r);cy(r,'Padded seat',(0,0,.62),(.36,.36,.11),leather)
 r=er(48,'LuxuryLoungeBench');bx(r,'Frame',(0,0,.20),(1.65,.58,.34),black,.035);bx(r,'Seat',(0,0,.44),(1.68,.63,.17),leather,.06);bx(r,'Back',(0,.25,.68),(1.68,.16,.40),leather,.04)
 r=er(49,'CompactSideTable');cy(r,'Base',(0,0,.03),(.40,.40,.035),black);cy(r,'Pedestal',(0,0,.26),(.085,.085,.48),gold);cy(r,'Stone top',(0,0,.54),(.48,.48,.06),floor)
 # 50–52
 r=er(50,'ShowroomEntranceFrame');[bx(r,'Upright',(x,0,1.25),(.12,.20,2.5),gold) for x in [-1.05,1.05]];bx(r,'Lintel',(0,0,2.5),(2.22,.20,.12),gold)
 r=er(51,'GlassEntranceDoor');[bx(r,'Door stile',(x,0,1.2),(.045,.04,2.4),steel) for x in [-.49,.49]];[bx(r,'Door rail',(0,0,z),(1.0,.04,.045),steel) for z in [.04,2.37]];line('Pull handle',(.38,-.07,.95),(.38,-.07,1.29),.012,gold,lib,r)
 r=er(52,'ArcadeReceptionCounter');bx(r,'Counter body',(0,0,.53),(1.6,.64,1.06),black,.055);bx(r,'Stone worktop',(0,0,1.08),(1.72,.75,.07),floor,.024);bx(r,'Brass toe kick',(0,-.33,.09),(1.48,.015,.045),gold)
 # 53–56
 r=er(53,'NexusArcadeLogo');text_obj('Logo letters','NEXUS ARCADE',(0,0,0),.26,gold,lib,r,extrude=.009)
 r=er(54,'GameCategorySign');bx(r,'Plaque',(0,0,0),(.92,.045,.23),black,.012);text_obj('Sign','ARCADE',(0,-.025,0),.12,cream,lib,r)
 r=er(55,'DirectionalWayfindingSign');bx(r,'Sign plate',(0,0,0),(.74,.055,.22),black,.012);text_obj('Wayfinding','PLAY  →',(0,-.03,0),.105,cream,lib,r)
 r=er(56,'DigitalLeaderboardDisplay');bx(r,'Display body',(0,0,0),(1.1,.11,.62),black,.02);bx(r,'Display bezel',(0,-.06,0),(1.02,.018,.54),gold,.01);quad('Leaderboard screen',[(-.49,-.073,-.25),(.49,-.073,-.25),(.49,-.073,.25),(-.49,-.073,.25)],art[(games[2]['id'],'screen')],lib,r)
 # 57–62
 r=er(57,'IndoorPlanterPot');cy(r,'Pot body',(0,0,.23),(.43,.43,.46),wall);cy(r,'Soil',(0,0,.457),(.385,.385,.018),soil);prim('Pot rim','torus',(0,0,.46),(.205,.013,0),gold,lib,r)
 r=er(58,'ArchitecturalIndoorPlant');
 for k in range(17):
  a=k*2.399;z=.32+(k%5)*.14;rr=.12+(k%4)*.04;tip=(cos(a)*rr,sin(a)*rr,z);line('Stem',(0,0,0),tip,.004,plant,lib,r);o=sphere('Leaf',tip,(.10,.26,.025),plant,lib,r,(.45*cos(a),.35*sin(a),a))
 r=er(59,'FramedGamePoster');bx(r,'Poster frame',(0,0,0),(.65,.045,.88),gold,.008);quad('Poster face',[(-.30,-.027,-.41),(.30,-.027,-.41),(.30,-.027,.41),(-.30,-.027,.41)],art[(games[4]['id'],'side')],lib,r)
 r=er(60,'RetroGameCartridge');bx(r,'Cartridge body',(0,0,.052),(.105,.023,.104),black,.007);bx(r,'Label',(0,-.014,.061),(.082,.003,.061),gold,.002)
 r=er(61,'DecorativeArcadeTrophy');cy(r,'Base',(0,0,.035),(.18,.18,.07),black);cy(r,'Stem',(0,0,.12),(.04,.04,.11),gold);sphere('Cup',(0,0,.21),(.13,.13,.15),gold,lib,r);[prim('Handle','torus',(x,0,.21),(.054,.008,0),gold,lib,r,rot=(pi/2,0,0)) for x in [-.065,.065]]
 r=er(62,'VelvetQueueBarrier');
 for x in [-.52,.52]:cy(r,'Base',(x,0,.028),(.28,.28,.05),black);cy(r,'Post',(x,0,.49),(.045,.045,.94),gold);sphere('Finial',(x,0,.98),(.09,.09,.09),gold,lib,r)
 for k in range(16):
  x1=-.52+k*1.04/16;x2=-.52+(k+1)*1.04/16;line('Velvet rope',(x1,0,.89-.15*sin((x1+.52)*pi/1.04)),(x2,0,.89-.15*sin((x2+.52)*pi/1.04)),.018,red,lib,r)
 def instance(r,n,loc=(0,0,0),angle=0,c=env):
  out=empty(n,c,loc);out.rotation_euler.z=angle;out['asset_id']=r.get('asset_id','cabinet');
  def clone(src,parent):
   ob=src.copy();c.objects.link(ob);ob.parent=parent;ob.matrix_parent_inverse.identity();ob.hide_viewport=False;ob.hide_render=False
   for ch in src.children:clone(ch,ob)
   return ob
  for ch in r.children:clone(ch,out)
  return out
 def place(i,n,l,angle=0):return instance(asset_roots[i],n,l,angle)
 # 14 x10 room. Front at y=-5. rear wall cabinets face negative y.
 for x in range(-6,7,2):
  for y in range(-4,5,2):place(40,f'Floor_{x}_{y}',(x,y,0));place(41,f'Ceiling_{x}_{y}',(x,y,3.3))
 # ground backing fills joints
 box('Floor substrate',(0,0,-.075),(14,10,.10),grout,env)
 for x in range(-6,7,2):place(36,f'Rear_wall_{x}',(x,5,0));
 for y in range(-4,5,2):place(36,f'Left_wall_{y}',(-7,y,0),pi/2);place(36,f'Right_wall_{y}',(7,y,0),-pi/2)
 for x in [-6,-4,4,6]:place(36,f'Front_wall_{x}',(x,-5,0),pi)
 for x in [-6.9,6.9]:
  for y in [-4.9,4.9]:place(37,f'Corner_{x}_{y}',(x,y,0))
 place(38,'Feature wall', (0,5.10,0));place(50,'Entrance',(0,-4.92,0),pi)
 for x in [-1.05,1.05]:place(51,f'Open entrance door {x}',(x,-4.93,0),pi/2)
 place(52,'Reception',(4.8,-3.7,0));place(53,'Nexus marquee',(0,4.15,2.99));place(54,'Left category',(-6.87,0,2.67),pi/2);place(55,'Entrance directions',(-3,-4.7,2.5),pi);place(56,'Leaderboard',(5.6,-4.8,1.85),pi)
 for x in [-5.5,5.5]:place(57,'Planter'+str(x),(x,-3.8,0));place(58,'Plant'+str(x),(x,-3.8,.46));
 place(48,'Lounge bench',(-3,-3.9,0),pi);place(49,'Lounge table',(-3,-2.9,0));place(59,'Game poster',(-6.86,-3.7,2.0),pi/2);place(60,'Cartridge',(4.6,-3.7,1.12));place(61,'Trophy',(5.2,-3.7,1.12));place(62,'Queue barrier',(3.2,-2.8,0))
 positions=[(x,4.14,0) for x in [-4,-2,0,2,4]]+[(-6.20,y,pi/2) for y in [-2.1,-.2,1.7,3.55]]+[(6.20,y,-pi/2) for y in [-2.1,-.2,1.7,3.55]]+[(-1.55,.35,0),(1.55,.35,0)]
 layout=[]
 for n,(g,(x,y,a)) in enumerate(zip(games,positions)):
  z=.05 if n>=13 else 0
  if n>=13:place(42,'Island platform '+g['id'],(x,y,0),a)
  inst=instance(cabroot,'Cabinet_'+g['id'],(x,y,z),a);inst['game_id']=g['id'];inst['title']=g['title']
  for ob in inst.children_recursive:
   if ob.type=='MESH':
    for k in ['LiveScreen','MarqueeArtwork','SideArtwork']:
     if ob.name.startswith(k):
      ob.material_slots[0].link='OBJECT';ob.material_slots[0].material=art[(g['id'],'screen' if k=='LiveScreen' else 'marquee' if k=='MarqueeArtwork' else 'side')]
  # support adjacent player position, stool not in every aisle
  f=Vector((sin(a),-cos(a),0)); anchor=[x+f.x*.85,y+f.y*.85,z];layout.append({'id':g['id'],'title':g['title'],'position_m':[x,y,z],'rotation_z':a,'interaction_anchor_m':anchor})
  if n in [0,2,4,13,14]:place(47,'Stool_'+g['id'],(x+f.x*.91+cos(a)*.52,y+f.y*.91+sin(a)*.52,0),a)
  if n<5:place(39,'Alcove_'+g['id'],(x,4.80,0))
 for x in [-5,-2.5,0,2.5,5]:
  for y in [-3,0,3]:place(43,f'Spot_{x}_{y}',(x,y,3.21));
 for y in [-3,-1,1,3]:place(44,'Left strip '+str(y),(-6.89,y,1.65),pi/2);place(44,'Right strip '+str(y),(6.89,y,1.65),-pi/2)
 for x in [-1.55,1.55]:place(45,'Pendant'+str(x),(x,.35,2.83));place(46,'Island light'+str(x),(x,.99,.003))
 cab.hide_render=True;cab.hide_viewport=True
 (ROOT/'source/showroom-layout.json').write_text(json.dumps({'units':'m','axes':'Blender Z-up, front -Y','room':[14,10,3.3],'cabinets':layout,'spawn':[0,-3.4,0]},indent=2))
# Render and export helpers
 def dummy():pass

def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
def area(name,loc,target,power,color,size):
 l=bpy.data.lights.new(name,'AREA');l.energy=power;l.color=color;l.shape='DISK';l.size=size;o=bpy.data.objects.new(name,l);studio.objects.link(o);o.location=loc;aim(o,target);return o
def camera(loc,target,lens):
 d=bpy.data.cameras.new('ReviewCamera');o=bpy.data.objects.new('ReviewCamera',d);studio.objects.link(o);o.location=loc;aim(o,target);d.lens=lens;S.camera=o;return o
if MODE=='cabinet':
 box('Studio floor',(0,0,-.055),(200,200,.10),floor,studio,0);area('Large softbox',(-2,-3,4),(0,0,.95),370,(1,.88,.74),3);area('Fill',(2,-1,2.2),(0,0,1.1),180,(.70,.82,1),2);area('Rim',(.5,2,3),(0,0,.95),420,(1,.72,.4),2);camera((2.65,-3.9,2.35),(0,0,.89),66)
 out=ROOT/'Assets/Cabinet/Assembly';
else:
 S.render.resolution_x=960 if P<3 else 1280;S.render.resolution_y=540 if P<3 else 720;S.cycles.samples=8 if P<3 else 16;S.world.node_tree.nodes['Background'].inputs[1].default_value=.12
 for x in [-4,0,4]:
  for y in [-3,0,3]:area('Ceiling soft pools',(x,y,3.10),(x,y,0),105,(1,.83,.65),1.4)
 for x in [-4,-2,0,2,4]:area('Backwall cabinet key',(x,3.15,2.70),(x,4.15,1.13),55,(1,.83,.61),.8)
 for x,sgn in [(-5.6,-1),(5.6,1)]:
  for y in [-2,0,2]:area('Sidewall key',(x,y,2.72),(sgn*6.2,y,1.14),37,(.66,.8,1),.72)
 area('Front fill',(0,-4,2.8),(0,1,1.2),290,(.68,.8,1),3.5)
 camera((0,-4.1,1.62),(0,2.7,1.35),23)
 out=ROOT/'Assets/Showroom'
(out/'Passes').mkdir(parents=True,exist_ok=True);(out/'Exports').mkdir(exist_ok=True)
S.render.filepath=str(out/'Passes'/f'P{P:02}.png');bpy.ops.wm.save_as_mainfile(filepath=str(out/'Passes'/f'P{P:02}.blend'),compress=True);bpy.ops.render.render(write_still=True)
# export only actual visible asset content, no review lights/camera/floor. cabinet separate glb, showroom entire placed mesh as candidate
if P==3:
 bpy.ops.object.select_all(action='DESELECT');c=cab if MODE=='cabinet' else env
 for o in c.all_objects:o.select_set(True)
 bpy.ops.export_scene.gltf(filepath=str(out/'Exports'/('cabinet.glb' if MODE=='cabinet' else 'showroom.glb')),export_format='GLB',use_selection=True,export_apply=True,export_animations=False)
# evidence: count actual authored asset IDs, evaluated triangulation and named scene membership
D=bpy.context.evaluated_depsgraph_get();counts={}
for i,r in asset_roots.items():
 n=0
 for o in r.children_recursive:
  if o.type=='MESH':
   ev=o.evaluated_get(D);me=ev.to_mesh();me.calc_loop_triangles();n+=len(me.loop_triangles);ev.to_mesh_clear()
 counts[f'M{i:03}']={'name':r.name,'triangles':n,'pass':P}
(ROOT/'Validation'/f'{MODE}-P{P:02}.json').write_text(json.dumps({'blender':bpy.app.version_string,'pass':P,'mode':MODE,'asset_count':len(counts),'assets':counts,'render':str(S.render.filepath),'note':'candidate generation evidence; artistic per-model review not implied'},indent=2))
print('PRODUCTION RESULT',MODE,P,len(counts),sum(x['triangles'] for x in counts.values()),flush=True)
