import bpy,sys,pathlib,re,math
from mathutils import Vector,Matrix
R=pathlib.Path(__file__).resolve().parents[1];P=int(sys.argv[sys.argv.index('--')+1]);S=bpy.context.scene
roots={int(o.name[1:4]):o for o in bpy.data.objects if o.type=='EMPTY' and re.match(r'^M\d{3}_',o.name) and not re.search(r'\.\d{3}$',o.name) and o.get('asset_id')==o.name[:4]};assert set(roots)==set(range(1,63))
for c in bpy.data.collections:c.hide_viewport=False
bpy.context.view_layer.update();D=bpy.context.evaluated_depsgraph_get();old=list(S.collection.children);c=bpy.data.collections.new('Object inspection');S.collection.children.link(c)
# Construct a fixed camera-facing review array of isolated actual model geometry.
origin=Vector((8,-12,8));look=(Vector((0,0,0))-origin).to_track_quat('-Z','Y');right=look@Vector((1,0,0));up=look@Vector((0,1,0));front=look@Vector((0,0,1));
for i,root in sorted(roots.items()):
 children=[o for o in root.children_recursive if o.type in ('MESH','FONT','CURVE')];pts=[]
 for o in children:
  pts.extend(o.matrix_world@Vector(v) for v in o.bound_box)
 if not pts:continue
 cx=(min(p.dot(right) for p in pts)+max(p.dot(right) for p in pts))/2;cy=(min(p.dot(up) for p in pts)+max(p.dot(up) for p in pts))/2;cz=(min(p.dot(front) for p in pts)+max(p.dot(front) for p in pts))/2
 center=right*cx+up*cy+front*cz
 size=max(max(p.dot(right) for p in pts)-min(p.dot(right) for p in pts),max(p.dot(up) for p in pts)-min(p.dot(up) for p in pts),.0001);scale=.74/size
 col=(i-1)%8;row=(i-1)//8;target=right*(col-3.5)+up*(3.5-row+.07)
 T=Matrix.Translation(target)@Matrix.Scale(scale,4)@Matrix.Translation(-center)
 for o in children:
  x=o.copy();c.objects.link(x);x.parent=None;x.matrix_world=T@o.matrix_world;x.hide_render=False;x.hide_viewport=False;x.hide_set(False)
for q in old:q.hide_render=True;q.hide_viewport=True
camdata=bpy.data.cameras.new('FixedGrid');cam=bpy.data.objects.new('FixedGrid',camdata);c.objects.link(cam);cam.location=front*18;cam.rotation_euler=look.to_euler();camdata.type='ORTHO';camdata.ortho_scale=8.1;S.camera=cam
S.render.engine='CYCLES';S.cycles.device='CPU';S.cycles.samples=8;S.cycles.use_denoising=True;S.render.threads_mode='FIXED';S.render.threads=5;S.render.resolution_x=1600;S.render.resolution_y=1600;S.render.resolution_percentage=100
S.world.node_tree.nodes['Background'].inputs[0].default_value=(.16,.18,.21,1);S.world.node_tree.nodes['Background'].inputs[1].default_value=.45
for name,loc,power,size in [('Grid key',front*8+up*5-right*3,1800,8),('Grid fill',front*6+right*6,950,7)]:
 l=bpy.data.lights.new(name,'AREA');l.energy=power;l.shape='DISK';l.size=size;o=bpy.data.objects.new(name,l);c.objects.link(o);o.location=loc;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
S.render.filepath=str(R/'Validation'/f'asset-grid-P{P:02}-raw.png');bpy.ops.render.render(write_still=True);print('GRID_RENDER',P,len(roots),flush=True)
