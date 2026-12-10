"""M02 Blender source: native bench and sign housing, in metres. Runtime Y-up."""
import bpy, pathlib, json, struct, base64
OUT=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
PALETTE=['#735748','#3c4855','#84939d','#24313b','#b58e56']
MATS=[]
for i,h in enumerate(PALETTE):
    m=bpy.data.materials.new('M02_'+str(i));m.use_nodes=True
    c=tuple(int(h[j:j+2],16)/255 for j in (1,3,5));c=tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in c)
    p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=.69 if i==0 else .44;p.inputs['Metallic'].default_value=.0 if i==0 else .55;m.diffuse_color=(*c,1);MATS.append(m)
TRIS=[(0,i+1,i) for i in range(1,7)]+[(8,8+i,9+i) for i in range(1,7)]+[t for i in range(8) for t in [(i,(i+1)%8,(i+1)%8+8),(i,(i+1)%8+8,i+8)]]
def prism(name,parts,x,y,z,w,h,d,ch,mat):
    ch=min(ch,w*.24,h*.24);hx=w/2;hy=h/2
    outline=[(-hx+ch,-hy),(hx-ch,-hy),(hx,-hy+ch),(hx,hy-ch),(hx-ch,hy),(-hx+ch,hy),(-hx,hy-ch),(-hx,-hy+ch)]
    verts=[(x+a,-(z+b),y+c) for b in [-d/2,d/2] for a,c in outline]
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],TRIS);mesh.update();mesh.materials.append(MATS[mat]);o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o);parts.append((o,mat))
bench=[]
for i in range(5):prism('Timber seat slat %02d'%i,bench,0,.482,(i-2)*.108,1.75,.096,.101,.014,0)
for x in [-.64,.64]:
    for z in [-.178,.178]:prism('Grounded steel leg',bench,x,.228,z,.085,.408,.075,.012,1)
    prism('Floor bearing skid',bench,x,.012,0,.165,.024,.50,.009,2)
    prism('Transverse seat support',bench,x,.420,0,.14,.04,.49,.008,1)
prism('Longitudinal brace',bench,0,.165,0,1.28,.065,.070,.009,1)
sign=[]
prism('Rear mounting housing',sign,0,0,.032,1.075,1.15,.064,.027,3)
for y in [-.55,.55]:prism('Horizontal brushed rim',sign,0,y,.067,1.075,.072,.042,.014,4)
for x in [-.526,.526]:prism('Vertical brushed rim',sign,x,0,.067,.029,1.022,.042,.006,4)
MODELS={'Bench':bench,'Sign':sign}
def bake(parts):
    v=[];colors=[]
    for o,c in parts:
        me=o.data;me.calc_loop_triangles();assert [tuple(t.vertices) for t in me.loop_triangles]==TRIS
        for p in me.vertices:
            x,y,z=p.co;v.extend(round(a*10000) for a in (x,z,-y))
        colors.append(c)
    return [base64.b64encode(struct.pack('<'+'h'*len(v),*v)).decode(),colors]
raw={name:bake(parts) for name,parts in MODELS.items()}
(OUT/'m02-meshes.json').write_text(json.dumps({'palette':PALETTE,'triangles':TRIS,'meshes':raw},separators=(',',':')))
for name,parts in MODELS.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o,c in parts:o.select_set(True)
    bpy.context.view_layer.objects.active=parts[0][0]
    bpy.ops.export_scene.gltf(filepath=str(OUT/(name+'.glb')),export_format='GLB',use_selection=True)
for o,c in sign:
    for v in o.data.vertices:v.co.x*=1.45;v.co.z*=.32
    o.location=(0,.36,1.04)
bpy.context.scene.unit_settings.system='METRIC'
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'M02-Environment.blend'))
