import importlib.util,sys,json,pathlib,math
from collections import Counter
p=pathlib.Path(__file__).resolve().parent
s=importlib.util.spec_from_file_location('cad',p/'nexus_arcade_cabinet.py'); m=importlib.util.module_from_spec(s);sys.modules[s.name]=m;s.loader.exec_module(m)
parts=m.build_parts(); check=m.validate_parts(parts); assert len(parts)==25 and check['all_shapes_valid'] and check['all_parts_positive_volume'] and not check['unexplained_collisions']
records=[]
for part in parts:
 solids=[]
 for solid in part.shape.Solids():
  v,f=solid.tessellate(.25,.15); solids.append({'vertices':[[round((x.x-340)/1000,7),round((x.y-380)/1000,7),round(x.z/1000,7)] for x in v],'faces':f,'volume':solid.Volume()})
 records.append({'name':part.name,'category':part.category,'parent':part.parent,'color':part.color,'solids':solids})
(p/'cad-meshes.json').write_text(json.dumps(records,separators=(',',':')))
(p.parent/'Validation'/'cad-recovery.json').write_text(json.dumps(check,indent=2))
print('CAD source regenerated',len(parts),'parts',sum(len(s['faces']) for r in records for s in r['solids']),'triangles; exact STEP stored separately')
